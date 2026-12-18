#!/usr/bin/env node
/* global fetch, WebSocket */
// Reference capture for PVUE-2. Evidence provenance only: it is NOT repo tooling, is not wired into
// package.json and is not run by CI. It drives headless Chrome over the DevTools protocol (Node 22
// built-ins only, no dependencies) against the LIVE site and writes:
//   docs/migration/screenshots/*.png            real renders (full page + viewport states)
//   docs/migration/screenshots/manifest.json    file, bytes, sha256, capture time
//   docs/migration/capture/probe-results.json   DOM/computed-style/behavior probes
// Usage: node docs/migration/capture/capture.mjs [--url https://kenneth.masings.com/] [--out docs/migration]
// Chrome: CHROME_BIN, else ~/.cache/ms-playwright/chromium_headless_shell-*/**/chrome-headless-shell.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import console from "node:console";
import { Buffer } from "node:buffer";
import { setTimeout, clearTimeout } from "node:timers";

const arg = (name, fallback) => {
    const i = process.argv.indexOf(`--${name}`);
    return i > -1 ? process.argv[i + 1] : fallback;
};
const URL_LIVE = arg("url", "https://kenneth.masings.com/");
const OUT = path.resolve(arg("out", "docs/migration"));
const SHOTS = path.join(OUT, "screenshots");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findChrome() {
    if (process.env.CHROME_BIN) return process.env.CHROME_BIN;
    const root = path.join(os.homedir(), ".cache", "ms-playwright");
    const stack = fs.existsSync(root) ? [root] : [];
    while (stack.length) {
        const dir = stack.pop();
        for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
            const p = path.join(dir, e.name);
            if (e.isDirectory()) stack.push(p);
            else if (e.name === "chrome-headless-shell") return p;
        }
    }
    throw new Error("No Chrome found: set CHROME_BIN");
}

async function launch() {
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), "pvue2-chrome-"));
    const port = 9300 + Math.floor(Math.random() * 500);
    const proc = spawn(
        findChrome(),
        [
            `--remote-debugging-port=${port}`,
            `--user-data-dir=${profile}`,
            "--no-first-run",
            "--disable-gpu",
            "--hide-scrollbars",
            "--no-sandbox",
            "about:blank",
        ],
        { stdio: "ignore", detached: false },
    );
    let targets;
    for (let i = 0; i < 50; i++) {
        try {
            targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
            break;
        } catch {
            await sleep(200);
        }
    }
    if (!targets) {
        proc.kill();
        throw new Error("Chrome DevTools did not come up");
    }
    const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
    const page = targets.find((t) => t.type === "page");
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
        ws.onopen = res;
        ws.onerror = rej;
    });
    let id = 0;
    const pending = new Map();
    const listeners = new Set();
    ws.onmessage = (m) => {
        const msg = JSON.parse(m.data);
        if (msg.id && pending.has(msg.id)) {
            const { res, rej } = pending.get(msg.id);
            pending.delete(msg.id);
            if (msg.error) rej(new Error(`${msg.error.message}`));
            else res(msg.result);
        } else if (msg.method) listeners.forEach((l) => l(msg));
    };
    const send = (method, params = {}) =>
        new Promise((res, rej) => {
            const i = ++id;
            pending.set(i, { res, rej });
            ws.send(JSON.stringify({ id: i, method, params }));
        });
    const close = () => {
        try {
            ws.close();
        } catch {
            /* already closed */
        }
        proc.once("exit", () => {
            // Chrome may still be flushing its profile for a moment after SIGTERM.
            fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
        });
        proc.kill("SIGTERM");
    };
    return { send, listeners, close, version: version.Browser };
}

let chromeRef;
async function main() {
    fs.mkdirSync(SHOTS, { recursive: true });
    const chrome = (chromeRef = await launch());
    const { send } = chrome;
    const evalJs = async (expression) => {
        const r = await send("Runtime.evaluate", {
            expression,
            awaitPromise: true,
            returnByValue: true,
        });
        if (r.exceptionDetails)
            throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
        return r.result.value;
    };
    const setViewport = async (width, height, mobile) => {
        await send("Emulation.setDeviceMetricsOverride", {
            width,
            height,
            deviceScaleFactor: 1,
            mobile,
        });
        await send("Emulation.setTouchEmulationEnabled", { enabled: mobile });
    };
    const navigate = async (url, fresh = true) => {
        // A fragment-only change on the same document fires no load event: leave the page first.
        if (fresh) {
            await send("Page.navigate", { url: "about:blank" });
            await sleep(200);
        }
        const loaded = new Promise((res, rej) => {
            const timer = setTimeout(() => rej(new Error(`load timeout: ${url}`)), 45000);
            const l = (m) => {
                if (m.method === "Page.loadEventFired") {
                    clearTimeout(timer);
                    chrome.listeners.delete(l);
                    res();
                }
            };
            chrome.listeners.add(l);
        });
        await send("Page.navigate", { url });
        await loaded;
        await evalJs("document.fonts.ready.then(() => true)");
        await sleep(800);
    };
    const frames = () =>
        evalJs("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))");
    const scrollToY = async (y) => {
        // The page sets scroll-behavior: smooth; "instant" bypasses it so reads are deterministic.
        await evalJs(`window.scrollTo({ top: ${y}, behavior: "instant" })`);
        await frames();
        await sleep(150);
    };
    const key = async (k, code, vk, modifiers = 0) => {
        const base = { key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers };
        await send("Input.dispatchKeyEvent", { type: "keyDown", ...base });
        await send("Input.dispatchKeyEvent", { type: "keyUp", ...base });
        await sleep(150);
    };
    const shots = [];
    const shoot = async (name, { full }) => {
        let clip;
        if (full) {
            // Scroll once through the page so loading="lazy" images are fetched before the capture.
            const h = await evalJs("document.documentElement.scrollHeight");
            const vh = await evalJs("innerHeight");
            for (let y = 0; y < h; y += vh) await scrollToY(y);
            await scrollToY(0);
            await sleep(500);
            const m = await send("Page.getLayoutMetrics");
            clip = {
                x: 0,
                y: 0,
                width: Math.ceil(m.cssContentSize.width),
                height: Math.ceil(m.cssContentSize.height),
                scale: 1,
            };
        }
        const r = await send("Page.captureScreenshot", {
            format: "png",
            captureBeyondViewport: !!full,
            ...(clip ? { clip } : {}),
        });
        const buf = Buffer.from(r.data, "base64");
        const file = path.join(SHOTS, name);
        fs.writeFileSync(file, buf);
        shots.push({
            file: name,
            bytes: buf.length,
            sha256: createHash("sha256").update(buf).digest("hex"),
            capturedUtc: new Date().toISOString(),
        });
    };

    await send("Page.enable");
    await send("Runtime.enable");
    const probe = {
        capturedUtc: new Date().toISOString(),
        url: URL_LIVE,
        browser: chrome.version,
        node: process.version,
    };

    // ---------- Static inventory (DOM as rendered on live) ----------
    await setViewport(1440, 900, false);
    await navigate(URL_LIVE);
    probe.page = await evalJs(`(() => {
        const meta = (sel, attr) => document.querySelector(sel)?.getAttribute(attr) ?? null;
        return {
            title: document.title,
            lang: document.documentElement.lang,
            description: meta('meta[name="description"]', "content"),
            themeColor: meta('meta[name="theme-color"]', "content"),
            canonical: meta('link[rel="canonical"]', "href"),
            og: Object.fromEntries([...document.querySelectorAll('meta[property^="og:"]')].map((m) => [m.getAttribute("property"), m.content])),
            twitterCard: meta('meta[name="twitter:card"]', "content"),
            icon: meta('link[rel="icon"]', "href"),
            appleTouchIcon: meta('link[rel="apple-touch-icon"]', "href"),
            stylesheets: [...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => l.getAttribute("href")),
            scripts: [...document.querySelectorAll("script[src]")].map((s) => s.getAttribute("src") + (s.defer ? " (defer)" : "")),
            fontsLoaded: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family + " " + f.weight + " " + f.style),
            fontsNotLoaded: [...document.fonts].filter((f) => f.status !== "loaded").map((f) => f.family + " " + f.weight + " " + f.status),
        };
    })()`);
    probe.landmarks = await evalJs(`(() => {
        const row = (el) => ({
            tag: el.tagName.toLowerCase(), id: el.id || null,
            classes: [...el.classList].join(" "),
            labelledby: el.getAttribute("aria-labelledby"),
            heading: el.querySelector("h1,h2")?.textContent.trim().replace(/\\s+/g, " ") ?? null,
        });
        return {
            sectionsWithId: [...document.querySelectorAll("section[id], footer[id], main[id]")].map(row),
            headings: [...document.querySelectorAll("h1,h2,h3,h4")].map((h) => h.tagName.toLowerCase() + ": " + h.textContent.trim().replace(/\\s+/g, " ")),
            navs: [...document.querySelectorAll("nav")].map((n) => ({
                label: n.getAttribute("aria-label"),
                links: [...n.querySelectorAll("a")].map((a) => a.getAttribute("href") + " | " + a.textContent.trim().replace(/\\s+/g, " ")),
            })),
            skipLink: document.querySelector(".skip-link")?.getAttribute("href"),
        };
    })()`);
    probe.links = await evalJs(`[...document.querySelectorAll("a[href]")].map((a) => ({
        href: a.getAttribute("href"),
        text: a.textContent.trim().replace(/\\s+/g, " "),
        ariaLabel: a.getAttribute("aria-label"),
        target: a.getAttribute("target"),
        rel: a.getAttribute("rel"),
        zone: a.closest("dialog") ? "mobile-dialog" : a.closest(".mobile-header") ? "mobile-header" : a.closest(".hero") ? "hero" : a.closest(".rail") ? "rail" : a.closest("main") ? "main" : a.closest("footer") ? "footer" : "other",
    }))`);
    probe.cards = await evalJs(`[...document.querySelectorAll("article.project")].map((a, i) => {
        const video = a.querySelector("video");
        const img = a.querySelector(".project-media img");
        return {
            order: i + 1,
            variant: a.classList.contains("featured") ? "featured" : "row:" + a.parentElement.className,
            group: [...(a.classList.contains("featured") ? [a] : [a.parentElement])].map((n) => n.previousElementSibling?.classList.contains("work-group") ? n.previousElementSibling.textContent.trim() : null)[0],
            meta: a.querySelector(".meta").textContent.replace(/\\u00a0/g, " ").trim(),
            title: a.querySelector("h3").textContent.trim(),
            description: a.querySelector(".description").textContent.trim().replace(/\\s+/g, " "),
            delivery: a.querySelector(".delivery")?.textContent.trim().replace(/\\s+/g, " ") ?? null,
            chips: [...a.querySelectorAll(".chips li")].map((c) => c.textContent.trim()),
            status: a.querySelector(".project-footer .status").textContent.trim(),
            links: [...a.querySelectorAll(".project-links a")].map((l) => ({ href: l.getAttribute("href"), ariaLabel: l.getAttribute("aria-label"), icon: l.querySelector("img").getAttribute("src") })),
            media: video ? { type: "video", poster: video.getAttribute("poster"), src: video.querySelector("source").getAttribute("src"), width: video.getAttribute("width"), height: video.getAttribute("height"), attrs: ["autoplay", "muted", "loop", "playsinline"].filter((n) => video.hasAttribute(n)), preload: video.getAttribute("preload"), ariaHidden: video.getAttribute("aria-hidden") } : { type: "image", src: img.getAttribute("src"), alt: img.getAttribute("alt"), width: img.getAttribute("width"), height: img.getAttribute("height"), loading: img.getAttribute("loading") },
        };
    })`);
    probe.toolbelt = await evalJs(`[...document.querySelectorAll("#toolbelt .tool-group")].map((g) => ({
        group: g.querySelector("h3").textContent.trim(),
        tools: [...g.querySelectorAll("li")].map((li) => ({ name: li.querySelector("span").textContent.trim(), icon: li.querySelector("img").getAttribute("src"), wordmark: li.querySelector("img").classList.contains("wordmark") })),
    }))`);
    probe.counts = await evalJs(`({
        sectionsWithId: document.querySelectorAll("section[id], footer[id]").length,
        navSections: new Set([...document.querySelectorAll(".rail nav a")].map((a) => a.hash)).size,
        projectCards: document.querySelectorAll("article.project").length,
        videos: document.querySelectorAll("video").length,
        anchors: document.querySelectorAll("a[href]").length,
        externalAnchors: document.querySelectorAll('a[target="_blank"]').length,
        mailto: document.querySelectorAll('a[href^="mailto:"]').length,
        images: document.querySelectorAll("img").length,
        timelineItems: document.querySelectorAll("#story .timeline li").length,
        workflowDesktopNodes: document.querySelectorAll(".workflow-desktop .node").length,
        workflowMobileSteps: document.querySelectorAll(".workflow-mobile .mobile-step").length,
        toolTiles: document.querySelectorAll(".tech-tile").length,
    })`);

    // ---------- Visibility per breakpoint (computed style, not guessed) ----------
    const hiddenProbe = `(() => {
        const skip = new Set(["SCRIPT", "STYLE", "LINK", "META", "TITLE", "HEAD", "BR", "WBR"]);
        const out = [];
        for (const el of document.body.querySelectorAll("*")) {
            if (skip.has(el.tagName) || el.closest("svg") && el.tagName !== "svg") continue;
            const cs = getComputedStyle(el);
            const reason = cs.display === "none" ? "display:none" : cs.visibility === "hidden" ? "visibility:hidden" : null;
            if (!reason) continue;
            // Report only the topmost hidden element so children are not listed repeatedly.
            if (el.parentElement && el.parentElement !== document.body) {
                const pcs = getComputedStyle(el.parentElement);
                if (pcs.display === "none" || pcs.visibility === "hidden") continue;
            }
            out.push({ in: el.parentElement.tagName.toLowerCase() + (el.parentElement.id ? "#" + el.parentElement.id : "") + (el.parentElement.classList.length ? "." + [...el.parentElement.classList].join(".") : ""), el: el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (el.classList.length ? "." + [...el.classList].join(".") : ""), reason, text: el.textContent.trim().replace(/\\s+/g, " ").slice(0, 60) });
        }
        const cards = [...document.querySelectorAll("article.project")].map((a) => {
            const r = a.getBoundingClientRect();
            const cs = getComputedStyle(a);
            return { title: a.querySelector("h3").textContent.trim(), display: cs.display, visibility: cs.visibility, width: Math.round(r.width), height: Math.round(r.height), left: Math.round(r.left), top: Math.round(r.top + window.scrollY) };
        });
        const show = (sel) => { const e = document.querySelector(sel); if (!e) return null; const cs = getComputedStyle(e); return { display: cs.display, visibility: cs.visibility }; };
        return {
            hiddenTopLevel: out, cards,
            zones: {
                mobileHeader: show(".mobile-header"), heroTopNav: show(".hero-top nav"), heroResume: show(".hero-top .primary"),
                rail: show(".rail"), mobileMenuDialog: show("#mobile-menu"), workflowDesktop: show(".workflow-desktop"),
                workflowMobile: show(".workflow-mobile"), workflowLaneLabels: show(".workflow-lane-labels"), srOnlySteps: show("ol.sr-only"),
            },
            horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        };
    })()`;
    probe.breakpoints = {};
    for (const [w, h, mobile] of [
        [390, 844, true],
        [768, 1024, true],
        [1023, 800, false],
        [1024, 800, false],
        [1440, 900, false],
    ]) {
        await setViewport(w, h, mobile);
        await navigate(URL_LIVE);
        probe.breakpoints[`${w}x${h}`] = await evalJs(hiddenProbe);
    }

    // ---------- Desktop: screenshots, scroll highlighting, footer CTA ----------
    await setViewport(1440, 900, false);
    await navigate(URL_LIVE);
    await shoot("desktop-1440x900-full.png", { full: true });
    const scrollRead = `(() => {
        const cur = [...document.querySelectorAll(".rail nav a")].filter((a) => a.getAttribute("aria-current")).map((a) => a.hash + "=" + a.getAttribute("aria-current"));
        const rail = document.querySelector(".rail .primary");
        const foot = document.querySelector(".footer .primary").getBoundingClientRect();
        return {
            scrollY: Math.round(window.scrollY), ariaCurrent: cur,
            railCtaVisibility: getComputedStyle(rail).visibility, railCtaInlineVisibility: rail.style.visibility,
            railCtaTabIndex: rail.tabIndex,
            footerButtonInViewport: foot.top < innerHeight && foot.bottom > 0,
            sectionTopsInViewport: Object.fromEntries(["story", "work", "how-i-work", "toolbelt", "contact"].map((id) => [id, Math.round(document.getElementById(id).getBoundingClientRect().top)])),
        };
    })()`;
    probe.scrollHighlight = { viewport: "1440x900", lineAt: "35% of innerHeight = 315px", steps: [] };
    await scrollToY(0);
    probe.scrollHighlight.steps.push({ at: "top (scrollY 0)", ...(await evalJs(scrollRead)) });
    for (const id of ["story", "work", "how-i-work", "toolbelt", "contact"]) {
        // Put the section top exactly 100px below the viewport top (above the 315px line).
        const y = await evalJs(`Math.max(0, Math.round(document.getElementById("${id}").getBoundingClientRect().top + window.scrollY - 100))`);
        await scrollToY(y);
        probe.scrollHighlight.steps.push({ at: `#${id} top at 100px`, ...(await evalJs(scrollRead)) });
        if (id === "work") await shoot("desktop-1440x900-rail-work.png", { full: false });
    }
    // Just below the line vs just above it, for the first/last boundary
    const boundary = await evalJs(`Math.round(document.getElementById("work").getBoundingClientRect().top + window.scrollY - innerHeight * 0.35)`);
    await scrollToY(boundary + 6);
    probe.scrollHighlight.steps.push({ at: "#work top 6px ABOVE the 35% line", ...(await evalJs(scrollRead)) });
    await scrollToY(boundary - 6);
    probe.scrollHighlight.steps.push({ at: "#work top 6px BELOW the 35% line", ...(await evalJs(scrollRead)) });
    await scrollToY(100000);
    probe.footerCta = { viewport: "1440x900", bottom: await evalJs(scrollRead) };
    await shoot("desktop-1440x900-footer-cta.png", { full: false });
    // Sweep: find the scroll position where the rail CTA hides
    probe.footerCta.sweep = [];
    const maxY = await evalJs("document.documentElement.scrollHeight - innerHeight");
    for (let y = Math.max(0, maxY - 900); y <= maxY; y += 100) {
        await scrollToY(y);
        const r = await evalJs(scrollRead);
        probe.footerCta.sweep.push({ scrollY: r.scrollY, railCtaVisibility: r.railCtaVisibility, railCtaTabIndex: r.railCtaTabIndex, footerButtonInViewport: r.footerButtonInViewport });
    }

    // ---------- Hash navigation / skip link ----------
    probe.hashNavigation = {};
    await setViewport(1440, 900, false);
    for (const h of ["#story", "#work", "#how-i-work", "#toolbelt", "#contact"]) {
        await navigate(URL_LIVE + h);
        await sleep(1200); // smooth scroll
        probe.hashNavigation[h] = await evalJs(`({ hash: location.hash, targetTop: Math.round(document.querySelector("${h}").getBoundingClientRect().top), scrollY: Math.round(window.scrollY) })`);
    }
    await navigate(URL_LIVE);
    await key("Tab", "Tab", 9);
    probe.skipLink = await evalJs(`(() => { const a = document.activeElement; const r = a.getBoundingClientRect(); const cs = getComputedStyle(a); return { focused: a.className + " " + a.getAttribute("href"), text: a.textContent.trim(), top: Math.round(r.top), left: Math.round(r.left), width: Math.round(r.width), height: Math.round(r.height), position: cs.position }; })()`);
    await key("Enter", "Enter", 13);
    await sleep(500);
    probe.skipLink.afterEnter = await evalJs(`({ hash: location.hash, activeElement: document.activeElement.tagName + "#" + document.activeElement.id })`);

    // ---------- Mobile: full-page shot, dialog behavior ----------
    await setViewport(390, 844, true);
    await navigate(URL_LIVE);
    await shoot("mobile-390x844-full.png", { full: true });
    await scrollToY(0);
    const dlg = `(() => { const d = document.querySelector("#mobile-menu"); const t = document.querySelector("#menu-toggle"); const a = document.activeElement; return { dialogOpen: d.open, ariaExpanded: t.getAttribute("aria-expanded"), bodyMenuOpen: document.body.classList.contains("menu-open"), activeElement: a.tagName.toLowerCase() + (a.id ? "#" + a.id : "") + (a.getAttribute("href") ? "[href=" + a.getAttribute("href") + "]" : ""), scrollY: Math.round(window.scrollY) }; })()`;
    const d = (probe.mobileDialog = { viewport: "390x844 (mobile emulation)" });
    d.before = await evalJs(dlg);
    d.focusable = await evalJs(`[...document.querySelectorAll("#mobile-menu a[href], #mobile-menu button")].map((e) => (e.id ? "#" + e.id : e.getAttribute("href")))`);
    await evalJs(`document.querySelector("#menu-toggle").click()`);
    await sleep(300);
    d.afterOpen = await evalJs(dlg);
    await shoot("mobile-390x844-menu-open.png", { full: false });
    // Tab order from the close button
    d.tabSequence = [];
    for (let i = 0; i < d.focusable.length + 1; i++) {
        await key("Tab", "Tab", 9);
        d.tabSequence.push((await evalJs(dlg)).activeElement);
    }
    d.afterShiftTabFromFirst = null;
    await evalJs(`document.querySelector("#menu-close").focus()`);
    await key("Tab", "Tab", 9, 8); // Shift+Tab on first focusable
    d.afterShiftTabFromFirst = (await evalJs(dlg)).activeElement;
    await key("Escape", "Escape", 27);
    d.afterEscape = await evalJs(dlg);
    // Close button
    await evalJs(`document.querySelector("#menu-toggle").click()`);
    await sleep(200);
    await evalJs(`document.querySelector("#menu-close").click()`);
    await sleep(200);
    d.afterCloseButton = await evalJs(dlg);
    // Link click closes and navigates
    await evalJs(`document.querySelector("#menu-toggle").click()`);
    await sleep(200);
    await evalJs(`document.querySelector('#mobile-menu nav a[href="#work"]').click()`);
    await sleep(1200);
    d.afterLinkClick = { ...(await evalJs(dlg)), hash: await evalJs("location.hash"), workTop: await evalJs(`Math.round(document.getElementById("work").getBoundingClientRect().top)`) };
    // Viewport grows to >= 1024 while open
    await scrollToY(0);
    await evalJs(`document.querySelector("#menu-toggle").click()`);
    await sleep(200);
    d.beforeResize = await evalJs(dlg);
    await setViewport(1440, 900, false);
    await sleep(500);
    d.afterResizeTo1440 = await evalJs(dlg);

    // ---------- Reduced motion ----------
    await setViewport(390, 844, true);
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
    await navigate(URL_LIVE);
    const vids = `[...document.querySelectorAll("video")].map((v) => { const s = v.querySelector("source"); return { poster: v.getAttribute("poster").split("/").pop(), autoplayAttr: v.hasAttribute("autoplay"), sourceSrc: s.getAttribute("src"), sourceDataSrc: s.dataset.src ?? null, paused: v.paused, readyState: v.readyState, networkState: v.networkState, currentSrc: v.currentSrc ? v.currentSrc.split("/").pop() : "", error: v.error ? v.error.code : null }; })`;
    probe.reducedMotion = { viewport: "390x844 (mobile emulation)", motionAllowed: await evalJs(vids) };
    await evalJs(`document.getElementById("work").scrollIntoView({ behavior: "instant" })`);
    await sleep(800);
    probe.reducedMotion.motionAllowedPlaying = await evalJs(`[...document.querySelectorAll("video")].map((v) => ({ poster: v.getAttribute("poster").split("/").pop(), paused: v.paused, currentTime: Math.round(v.currentTime * 100) / 100 }))`);
    probe.reducedMotion.cssBlock = "site.css @media (prefers-reduced-motion: reduce) { scroll-behavior: auto ... }";
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await navigate(URL_LIVE);
    probe.reducedMotion.reduce = await evalJs(vids);
    probe.reducedMotion.scrollBehavior = await evalJs(`getComputedStyle(document.documentElement).scrollBehavior`);
    probe.reducedMotion.posterVisible = await evalJs(`[...document.querySelectorAll("video")].map((v) => { const r = v.getBoundingClientRect(); const cs = getComputedStyle(v); return { poster: v.getAttribute("poster").split("/").pop(), width: Math.round(r.width), height: Math.round(r.height), display: cs.display, visibility: cs.visibility }; })`);
    probe.reducedMotion.animatedElements = await evalJs(`[...document.querySelectorAll("body *")].filter((e) => { const cs = getComputedStyle(e); return (cs.animationName !== "none" && parseFloat(cs.animationDuration) > 0.01) || parseFloat(cs.transitionDuration) > 0.01; }).length`);
    await evalJs(`document.getElementById("work").scrollIntoView({ behavior: "instant" })`);
    await sleep(1500);
    await shoot("mobile-390x844-reduced-motion-work.png", { full: false });
    // Switch back at runtime: the change listener restores sources
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
    await sleep(1500);
    probe.reducedMotion.restoredAfterChange = await evalJs(vids);
    await send("Emulation.setEmulatedMedia", { features: [] });

    // Normal-motion desktop: are the per-width animations/videos present
    probe.normalMotionDesktopVideos = null;
    await setViewport(1440, 900, false);
    await navigate(URL_LIVE);
    probe.normalMotionDesktopVideos = await evalJs(vids);

    fs.writeFileSync(path.join(SHOTS, "manifest.json"), JSON.stringify(shots, null, 2) + "\n");
    fs.writeFileSync(path.join(OUT, "capture", "probe-results.json"), JSON.stringify(probe, null, 2) + "\n");
    chrome.close();
    console.log(`wrote ${shots.length} screenshots and probe-results.json (${chrome.version})`);
    process.exit(0);
}

main().catch((e) => {
    console.error(e);
    chromeRef?.close();
    process.exit(1);
});

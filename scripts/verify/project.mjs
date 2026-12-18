// verify project layer for portfolio-vue: builds the app, serves the production build with
// `vite preview`, and drives it in headless Chrome. Core and CLI come unchanged from the
// Hermes skill `verify-core` (version 1); only this file is project specific.
//
// Commands: up, doctor, down, go, shot, text, eval, reset (generic) + flow, fit (here).
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import {
    VerifyError,
    freePort,
    isAlive,
    sleep,
    sourceRevision,
    waitForHttp,
    widths,
} from "./core.mjs";

// Section anchors that exist in the shell, in page order (main > four sections, then footer).
export const ANCHORS = ["story", "work", "how-i-work", "toolbelt", "contact"];
const TITLE = "Kenneth Masing: Full-Stack & AI Engineer";
// "Hollow Hall" is a published Work card since PVUE-8, so it no longer marks the starter.
const STARTER_TEXT = /Count:|Add One|About/;

// ---------- build record: what is in dist/, not only which source built it ----------

const buildFile = (root) => join(root, ".verify", "build.json");
const pendingFile = (root) => join(root, ".verify", "pending.json");

export function distDigest(root) {
    const dist = join(root, "dist");
    if (!existsSync(dist)) return null;
    const hash = createHash("sha256");
    const walk = (dir) => {
        for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
            a.name.localeCompare(b.name),
        )) {
            const path = join(dir, entry.name);
            if (entry.isDirectory()) walk(path);
            else hash.update(relative(dist, path)).update("\0").update(readFileSync(path));
        }
    };
    walk(dist);
    return hash.digest("hex");
}

function readBuildRecord(root) {
    return existsSync(buildFile(root)) ? JSON.parse(readFileSync(buildFile(root), "utf8")) : null;
}

// ---------- cleanup of what startApp started, until `up` exits 0 ----------

function killGroup(pid) {
    if (!isAlive(pid)) return;
    try {
        process.kill(-pid, "SIGTERM");
    } catch {
        try {
            process.kill(pid, "SIGTERM");
        } catch {
            // already gone
        }
    }
}

// The core starts Chrome after startApp returns and saves state later. Until `up` exits 0
// every recorded group is stopped on a non-zero exit, SIGINT or SIGTERM.
function guardUp(root) {
    const cleanup = () => {
        const pids = [];
        if (existsSync(pendingFile(root)))
            pids.push(...JSON.parse(readFileSync(pendingFile(root), "utf8")).pids);
        const state = join(root, ".verify", "state.json");
        if (existsSync(state)) {
            for (const p of Object.values(JSON.parse(readFileSync(state, "utf8")).processes ?? {}))
                pids.push(p.pid);
        }
        pids.forEach(killGroup);
        rmSync(pendingFile(root), { force: true });
        rmSync(state, { force: true });
    };
    process.once("exit", (code) => {
        if (code === 0) rmSync(pendingFile(root), { force: true });
        else cleanup();
    });
    for (const [signal, code] of [
        ["SIGINT", 130],
        ["SIGTERM", 143],
    ]) {
        process.once(signal, () => {
            cleanup();
            process.exit(code);
        });
    }
}

// ---------- page helpers ----------

async function settle(page) {
    await page.until(`document.querySelector("#main")`, "the app to render");
    await page.run(`document.fonts.ready.then(() => true)`);
    await sleep(200);
}

// Navigates by URL (the app has no router and no in-memory state, so a load is fine).
async function go(page, path) {
    const origin = await page.run("location.origin");
    if (!origin || origin === "null")
        throw new VerifyError("The page is not on the app.", "Run `reset`.");
    await page.navigate(new URL(path, origin).href);
    await settle(page);
    return {
        path: await page.run("location.pathname + location.search"),
        hash: await page.run("location.hash"),
        h1: await page.run(`document.querySelector("h1")?.innerText ?? null`),
    };
}

const check = (name, ok, detail) => ({
    check: name,
    ok: Boolean(ok),
    ...(detail ? { detail } : {}),
});

// Facts about the shell the flows and doctor both read.
const SHELL_FACTS = `(() => ({
    title: document.title,
    main: Boolean(document.querySelector("main#main")),
    order: [...document.querySelectorAll("main#main > section[id], body footer[id]")].map((e) => e.id),
    headings: [...document.querySelectorAll("h2")].map((e) => e.textContent.trim()),
    text: document.body.innerText,
    skip: document.querySelector("a.skip-link")?.getAttribute("href") ?? null,
    overflow: document.documentElement.scrollWidth - window.innerWidth,
}))()`;

function shellChecks(f) {
    return [
        check("title is the portfolio title", f.title === TITLE, f.title),
        check("main#main present", f.main),
        check(
            "anchors in order",
            JSON.stringify(f.order) === JSON.stringify(ANCHORS),
            f.order.join(","),
        ),
        check("skip link targets #main", f.skip === "#main", String(f.skip)),
        check("no starter text", !STARTER_TEXT.test(f.text)),
    ];
}

// ---------- scroll and CTA measurements (PVUE-11) ----------
// One implementation for the `nav` flow and for docs/migration/capture/nav-compare.mjs, so the build and
// the live reference (the read-only source served locally) are measured by the same code.

const NAV_IDS = ["top", ...ANCHORS];

// Waits until scrollY has not moved for 8 frames (or 4 s), then returns it.
const SCROLL_STABLE = `new Promise((done) => {
    let last = -1, same = 0;
    const start = Date.now();
    (function frame() {
        same = scrollY === last ? same + 1 : 0;
        last = scrollY;
        if (same >= 8 || Date.now() - start > 4000) done(Math.round(scrollY));
        else requestAnimationFrame(frame);
    })();
})`;

const NAV_READ = `(() => {
    const ids = ${JSON.stringify(NAV_IDS)};
    const top = (id) => Math.round(document.getElementById(id).getBoundingClientRect().top * 10) / 10;
    return {
        scrollY: Math.round(scrollY),
        maxScroll: document.documentElement.scrollHeight - innerHeight,
        hash: location.hash,
        tops: Object.fromEntries(ids.map((id) => [id, top(id)])),
    };
})()`;

// Scroll sweeps run inside the page: instant scrolls (the page has scroll-behavior: smooth) and two frames
// per step so the scroll listener has run before anything is read.
const NAV_SWEEPS = `(async () => {
    const ids = ${JSON.stringify(NAV_IDS)};
    const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const links = [...document.querySelectorAll(".rail nav a")];
    const rail = document.querySelector(".rail .primary");
    const footerCta = document.querySelector(".footer .primary");
    const displayed = getComputedStyle(document.querySelector(".rail")).display !== "none";
    const maxScroll = () => document.documentElement.scrollHeight - innerHeight;
    const to = async (y) => {
        scrollTo({ top: y, behavior: "instant" });
        await frames();
    };
    const state = () => {
        const f = footerCta.getBoundingClientRect();
        return {
            scrollY: Math.round(scrollY),
            current: links.filter((a) => a.getAttribute("aria-current") === "true").map((a) => a.getAttribute("href")),
            currentAttributes: links.filter((a) => a.hasAttribute("aria-current")).length,
            otherCurrent: document.querySelectorAll('[aria-current]:not(.rail nav a)').length,
            ctaInline: rail.style.visibility,
            ctaComputed: getComputedStyle(rail).visibility,
            ctaTabIndex: rail.tabIndex,
            footerCtaInView: f.top < innerHeight && f.bottom > 0,
            footerCtaTabIndex: footerCta.tabIndex,
        };
    };
    await to(0);
    const pageTops = Object.fromEntries(ids.map((id) => [id, Math.round((document.getElementById(id).getBoundingClientRect().top + scrollY) * 10) / 10]));
    const line = innerHeight * 0.35;
    const out = { innerHeight, line, maxScroll: maxScroll(), displayed, pageTops, current: [], sweep: [] };

    await to(0);
    out.current.push({ at: "top (scrollY 0)", ...state() });
    for (const id of ${JSON.stringify(ANCHORS)}) {
        await to(Math.min(pageTops[id] - 100, maxScroll()));
        out.current.push({ at: "#" + id + " top at 100px", ...state() });
    }
    // Boundary pair around Work: top 6px above the line, then 6px below it.
    await to(pageTops.work - (line - 6));
    out.current.push({ at: "#work top 6px above the line", ...state() });
    await to(pageTops.work - (line + 6));
    out.current.push({ at: "#work top 6px below the line", ...state() });
    await to(maxScroll());
    out.current.push({ at: "bottom of the page", ...state() });

    // Footer CTA sweep in steps of 100px, ending at the bottom; focus is tried on the rail CTA at every step.
    const steps = [];
    for (let y = 0; y < maxScroll(); y += 100) steps.push(y);
    steps.push(maxScroll());
    for (const y of steps) {
        await to(y);
        const s = state();
        let focusable = null;
        if (displayed) {
            const before = document.activeElement;
            rail.focus({ preventScroll: true });
            focusable = document.activeElement === rail;
            if (focusable) rail.blur();
            else if (before && before !== document.activeElement) before.focus({ preventScroll: true });
        }
        out.sweep.push({
            scrollY: s.scrollY,
            ctaInline: s.ctaInline,
            ctaComputed: s.ctaComputed,
            ctaTabIndex: s.ctaTabIndex,
            footerCtaInView: s.footerCtaInView,
            footerCtaTabIndex: s.footerCtaTabIndex,
            focusable,
        });
    }
    await to(0);
    return out;
})()`;

// Direct hash loads, `location.hash` assignment and (when the rail is shown) rail link clicks, plus the sweeps.
// `origin` is the site root (the build, or the source served read-only); every load is a real load.
export async function measureNav(page, origin, { settleFn = settle } = {}) {
    const load = async (path) => {
        await page.navigate("about:blank");
        await page.navigate(new URL(path, origin).href);
        await settleFn(page);
    };
    const read = async () => {
        await page.run(SCROLL_STABLE);
        return page.run(NAV_READ);
    };
    await load("/");
    const sweeps = await page.run(NAV_SWEEPS);
    const out = { ...sweeps, hashLoad: {}, setHash: {}, railClick: {} };
    for (const id of NAV_IDS) {
        await load(`/#${id}`);
        out.hashLoad[id] = await read();
    }
    for (const id of NAV_IDS) {
        await load("/");
        await page.run(`location.hash = ${JSON.stringify(id)}`);
        out.setHash[id] = await read();
    }
    if (out.displayed) {
        for (const id of ANCHORS) {
            await load("/");
            await page.run(`document.querySelector('.rail nav a[href="#${id}"]').click()`);
            out.railClick[id] = await read();
        }
    }
    return out;
}

// Where a hash target should land: its page top minus the scroll padding, clamped to the scrollable range.
function expectedTop(data, id, padding) {
    const wanted = data.pageTops[id] - padding;
    const y = Math.min(Math.max(wanted, 0), data.maxScroll);
    return data.pageTops[id] - y;
}

// Describes the focused element: "button#id", or `a[href="..."]`.
const MENU_STATE = `(() => {
    const d = document.querySelector("#mobile-menu");
    const a = document.activeElement;
    const describe = (el) =>
        el.tagName === "A"
            ? 'a[href="' + el.getAttribute("href") + '"]'
            : el.tagName.toLowerCase() + (el.id ? "#" + el.id : "");
    return {
        open: d.open,
        expanded: document.querySelector("#menu-toggle").getAttribute("aria-expanded"),
        menuOpen: document.body.classList.contains("menu-open"),
        bodyOverflow: getComputedStyle(document.body).overflow,
        active: describe(a),
        inside: d.contains(a),
        focusable: d.querySelectorAll("a[href], button").length,
    };
})()`;
const menuState = (page) => page.run(MENU_STATE);

// A real mouse click at the centre of the element (not element.click()).
async function mouseClick(page, selector) {
    const point = await page.run(`(() => {
        const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    })()`);
    for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) {
        await page.send("Input.dispatchMouseEvent", {
            type,
            ...point,
            button: type === "mouseMoved" ? "none" : "left",
            clickCount: type === "mouseMoved" ? 0 : 1,
        });
    }
    await sleep(150);
}

const KEYS = { Tab: ["Tab", 9], Escape: ["Escape", 27] };

// A real key press through the browser's input pipeline (CDP Input.dispatchKeyEvent).
async function pressKey(page, name, { shift = false } = {}) {
    const [code, keyCode] = KEYS[name];
    const base = { key: name, code, windowsVirtualKeyCode: keyCode, modifiers: shift ? 8 : 0 };
    await page.send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...base });
    await page.send("Input.dispatchKeyEvent", { type: "keyUp", ...base });
    await sleep(120);
}

// ---------- visual parity (PVUE-14) ----------

// Page side of the parity checks: plain data about the current viewport, no verdicts. The verdicts are the pure
// helpers below, so they can be tested on fixtures and the same code judges the build and the live site.
export const PARITY_COLLECT = `(() => {
    const vw = innerWidth;
    const vh = innerHeight;
    const shown = (el) => {
        const s = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return s.display !== "none" && s.visibility !== "hidden" && parseFloat(s.opacity) > 0 &&
            r.width > 1 && r.height > 1 && !el.closest("[inert]");
    };
    const name = (el) => {
        const cls = typeof el.className === "string" ? el.className.trim().split(/\\s+/).filter(Boolean).slice(0, 2) : [];
        return el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + cls.map((c) => "." + c).join("");
    };
    const dialog = document.querySelector("dialog[open]");
    const scope = dialog ?? document;
    const text = [...scope.querySelectorAll("*")].filter((el) => {
        if (!(el instanceof HTMLElement) || el === document.body || el === document.documentElement) return false;
        if (!el.textContent.trim()) return false;
        const s = getComputedStyle(el);
        return (s.overflowX !== "visible" || s.overflowY !== "visible" || s.textOverflow === "ellipsis") && shown(el);
    }).map((el) => {
        const s = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return {
            sel: name(el), text: el.textContent.trim().slice(0, 40),
            overflowX: s.overflowX, overflowY: s.overflowY, textOverflow: s.textOverflow,
            scrollWidth: el.scrollWidth, clientWidth: el.clientWidth,
            scrollHeight: el.scrollHeight, clientHeight: el.clientHeight,
            width: Math.round(r.width), height: Math.round(r.height),
        };
    });
    const nodes = [...scope.querySelectorAll('a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])')]
        .filter((el) => {
            if (!shown(el)) return false;
            const r = el.getBoundingClientRect();
            return r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw;
        });
    const controls = nodes.map((el, id) => {
        const r = el.getBoundingClientRect();
        return {
            id, sel: name(el) + (el.getAttribute("href") ? '[href="' + el.getAttribute("href") + '"]' : ""),
            x: Math.round(r.x * 10) / 10, y: Math.round(r.y * 10) / 10,
            w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10,
            ancestors: nodes.flatMap((o, i) => (i !== id && o.contains(el) ? [i] : [])),
        };
    });
    return { vw, vh, scrollY: Math.round(scrollY), overflow: document.documentElement.scrollWidth - vw, text, controls };
})()`;

// Text that is cut off: a box that hides its overflow while its content is wider or taller than the box.
export function findClippedText(items) {
    const hides = (v) => v === "hidden" || v === "clip";
    const found = [];
    for (const i of items) {
        const x = hides(i.overflowX) && i.scrollWidth > i.clientWidth + 1;
        const y = hides(i.overflowY) && i.scrollHeight > i.clientHeight + 1;
        if (x || y) {
            found.push({
                sel: i.sel,
                text: i.text,
                reason: [
                    x && `content ${i.scrollWidth}px wide in a ${i.clientWidth}px box`,
                    y && `content ${i.scrollHeight}px tall in a ${i.clientHeight}px box`,
                ]
                    .filter(Boolean)
                    .join("; "),
            });
        }
    }
    return found;
}

// Controls whose boxes intersect by more than `min` px both ways. A control inside another one (ancestor and
// descendant, listed in `ancestors` by id) is not an overlap.
export function findOverlaps(controls, { min = 2 } = {}) {
    const found = [];
    for (let i = 0; i < controls.length; i++) {
        for (let j = i + 1; j < controls.length; j++) {
            const a = controls[i];
            const b = controls[j];
            if (a.ancestors?.includes(b.id) || b.ancestors?.includes(a.id)) continue;
            const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
            const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
            if (w > min && h > min) {
                found.push({ a: a.sel, b: b.sel, width: Math.round(w), height: Math.round(h) });
            }
        }
    }
    return found;
}

// Short desktop viewports: all under the 850px-high rule in site.css.
export const SHORT_VIEWPORTS = { 1024: 600, 1280: 700, 1600: 720 };
// Mobile menu open: portrait, a short portrait and landscape.
export const MENU_VIEWPORTS = [
    [390, 844],
    [390, 500],
    [844, 390],
];

// Scrolls without smooth behaviour and waits two frames, so sticky and observed state has settled.
const jump = (page, y) =>
    page.run(`(async () => {
        scrollTo({ top: ${y}, behavior: "instant" });
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        await new Promise((r) => setTimeout(r, 120));
        return Math.round(scrollY);
    })()`);

const PAGE_TOPS = `(() => {
    const tops = { top: 0 };
    for (const id of ${JSON.stringify(ANCHORS)}) tops[id] = Math.round(document.getElementById(id).getBoundingClientRect().top + scrollY);
    tops.bottom = document.documentElement.scrollHeight - innerHeight;
    return tops;
})()`;

// Collects the facts at the top of every section and the page bottom of the current viewport.
// `sweep` returns one row per scroll position; `merge` folds them into one verdict.
export async function sweepParity(page) {
    const tops = await page.run(PAGE_TOPS);
    const rows = [];
    for (const [at, y] of Object.entries(tops)) {
        await jump(page, y);
        const data = await page.run(PARITY_COLLECT);
        rows.push({
            at,
            scrollY: data.scrollY,
            overflow: data.overflow,
            clipped: findClippedText(data.text),
            overlaps: findOverlaps(data.controls),
            controls: data.controls.length,
        });
    }
    await jump(page, 0);
    return rows;
}

const unique = (rows, pick) =>
    [...new Set(rows.flatMap(pick).map((o) => JSON.stringify(o)))].map((s) => JSON.parse(s));

// Mobile menu open at one viewport size: fits, scrolls to every link, body locked, close reachable.
export async function measureMenuOpen(page) {
    await page.run(`document.querySelector("#menu-toggle").click()`);
    await page.until(`document.querySelector("#mobile-menu").open`, "the dialog to open");
    await sleep(150);
    const data = await page.run(PARITY_COLLECT);
    const facts = await page.run(`(async () => {
        const d = document.querySelector("#mobile-menu");
        const dr = d.getBoundingClientRect();
        const close = document.querySelector("#menu-close").getBoundingClientRect();
        const links = [];
        for (const a of d.querySelectorAll("a[href]")) {
            a.scrollIntoView({ block: "nearest" });
            await new Promise((r) => requestAnimationFrame(r));
            const r = a.getBoundingClientRect();
            const inside = r.top >= dr.top - 1 && r.bottom <= dr.bottom + 1 && r.left >= -1 && r.right <= innerWidth + 1;
            links.push({ href: a.getAttribute("href"), inside });
        }
        d.scrollTop = 0;
        return {
            dialog: { x: dr.x, y: dr.y, w: dr.width, h: dr.height },
            scrollHeight: d.scrollHeight, clientHeight: d.clientHeight, overflowY: getComputedStyle(d).overflowY,
            bodyOverflow: getComputedStyle(document.body).overflow,
            closeInView: close.top >= 0 && close.bottom <= innerHeight && close.left >= 0 && close.right <= innerWidth,
            links,
        };
    })()`);
    return {
        ...facts,
        overflow: data.overflow,
        clipped: findClippedText(data.text),
        overlaps: findOverlaps(data.controls),
    };
}

// ---------- flows ----------

const flows = {
    shell: {
        about: "Home at /: portfolio title, main#main, five anchors in order, no starter text.",
        async run(page, { shot }) {
            const where = await go(page, "/");
            const facts = await page.run(SHELL_FACTS);
            const steps = [
                check("path is /", where.path === "/", where.path),
                ...shellChecks(facts),
            ];
            const file = await shot("shell");
            return { steps, files: [file] };
        },
    },
    anchors: {
        about: "Opens /#story, /#work, /#how-i-work, /#toolbelt, /#contact: hash kept, target exists.",
        async run(page, { shot }) {
            const steps = [];
            let file;
            for (const id of ANCHORS) {
                const where = await go(page, `/#${id}`);
                const target = await page.run(
                    `Boolean(document.getElementById(${JSON.stringify(id)}))`,
                );
                steps.push(
                    check(
                        `/#${id} keeps its hash on /`,
                        where.path === "/" && where.hash === `#${id}`,
                        `${where.path}${where.hash}`,
                    ),
                    check(`#${id} exists`, target),
                );
                file = await shot(`anchor-${id}`);
            }
            return { steps, files: [file] };
        },
    },
    assets: {
        about: "Tokens, fonts and static assets (PVUE-4): computed styles, HTTP 200 for every public file, request hosts.",
        async run(page, { shot, root }) {
            await go(page, "/");
            const steps = [];

            // Tokens and global styles, read from the browser.
            const css = await page.run(`(() => {
                const root = getComputedStyle(document.documentElement);
                const body = getComputedStyle(document.body);
                const probe = document.createElement("div");
                probe.className = "mode-deep";
                document.body.append(probe);
                const deep = getComputedStyle(probe).getPropertyValue("--color-background").trim();
                probe.remove();
                return {
                    primary: root.getPropertyValue("--color-primary").trim(),
                    text: root.getPropertyValue("--color-text").trim(),
                    bodyBackground: body.backgroundColor,
                    bodyFont: body.fontFamily,
                    deep,
                };
            })()`);
            steps.push(
                check("--color-primary is #f2d378", css.primary === "#f2d378", css.primary),
                check("--color-text is #14304f", css.text === "#14304f", css.text),
                check(
                    "body background is rgb(233, 239, 245)",
                    css.bodyBackground === "rgb(233, 239, 245)",
                    css.bodyBackground,
                ),
                check(
                    "body font starts with Instrument Sans",
                    css.bodyFont.startsWith('"Instrument Sans"'),
                    css.bodyFont,
                ),
                check(".mode-deep background is #173b6c", css.deep === "#173b6c", css.deep),
            );

            // Fonts: force each family to load, then read what the browser has.
            const fonts = await page.run(`(async () => {
                const wanted = [
                    ["400", "Gloock"],
                    ["400", "Instrument Sans"],
                    ["600", "Instrument Sans"],
                    ["700", "Instrument Sans"],
                    ["400", "JetBrains Mono"],
                    ["400", "Silkscreen"],
                ];
                const out = [];
                for (const [weight, family] of wanted) {
                    const faces = await document.fonts.load(weight + ' 16px "' + family + '"');
                    out.push({ face: weight + " " + family, loaded: faces.length > 0 &&
                        document.fonts.check(weight + ' 16px "' + family + '"') });
                }
                return out;
            })()`);
            for (const f of fonts) {
                steps.push(check(`font loaded: ${f.face}`, f.loaded));
            }

            // Every file under public/ is served as itself (status, type, byte length).
            const publicDir = join(root, "public");
            const files = [];
            const walk = (dir) => {
                for (const entry of readdirSync(dir, { withFileTypes: true })) {
                    const path = join(dir, entry.name);
                    if (entry.isDirectory()) walk(path);
                    else
                        files.push({
                            url: "/" + relative(publicDir, path),
                            bytes: readFileSync(path).length,
                        });
                }
            };
            walk(publicDir);
            const served = await page.run(`(async () => {
                const out = [];
                for (const f of ${JSON.stringify(files)}) {
                    const res = await fetch(f.url, { cache: "no-store" });
                    const body = await res.arrayBuffer();
                    out.push({ url: f.url, expected: f.bytes, status: res.status,
                        type: res.headers.get("content-type"), bytes: body.byteLength });
                }
                return out;
            })()`);
            const bad = served.filter(
                (s) =>
                    s.status !== 200 || /text\/html/.test(s.type ?? "") || s.bytes !== s.expected,
            );
            steps.push(
                check(
                    `${served.length} public files served with HTTP 200, own type and size`,
                    served.length === files.length && files.length === 49 && bad.length === 0,
                    bad.length ? JSON.stringify(bad) : `${served.length} files`,
                ),
            );

            // Posters decode as images.
            const posters = await page.run(`(async () => {
                const out = {};
                for (const name of ["altmobility", "hiraya", "hollow-hall", "kisetsu-spa", "staging-hub"]) {
                    const img = new Image();
                    img.src = "/assets/media/" + name + "-poster.jpg";
                    await img.decode();
                    out[name] = [img.naturalWidth, img.naturalHeight];
                }
                return out;
            })()`);
            steps.push(
                check(
                    "five posters decode (560 wide, 364 high, hiraya 307 high)",
                    Object.entries(posters).every(
                        ([n, [w, h]]) => w === 560 && h === (n === "hiraya" ? 307 : 364),
                    ),
                    JSON.stringify(posters),
                ),
            );

            // Request hosts after load: the preview origin and the font services only.
            const hosts = await page.run(`[...new Set(performance.getEntriesByType("resource")
                .map((e) => new URL(e.name).host))]`);
            const origin = new URL(await page.run("location.origin")).host;
            const allowed = [origin, "fonts.googleapis.com", "fonts.gstatic.com"];
            steps.push(
                check(
                    "request hosts are the preview origin and the Google font services",
                    hosts.every((h) => allowed.includes(h)) &&
                        !hosts.includes("kenneth.masings.com"),
                    hosts.join(", "),
                ),
            );

            const file = await shot("assets");
            return { steps, files: [file] };
        },
    },
    layout: {
        about: "Shared layout (PVUE-6): header, dialog, top bar, rail, footer per breakpoint, links, labels, no overflow; dialog opened at <1024.",
        async run(page, { shot, width }) {
            await go(page, "/");
            const steps = [];
            const f = await page.run(`(() => {
                const display = (sel) => {
                    const el = document.querySelector(sel);
                    return el ? getComputedStyle(el).display : null;
                };
                const rect = (sel) => {
                    const r = document.querySelector(sel)?.getBoundingClientRect();
                    return r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null;
                };
                const hashes = [...new Set([...document.querySelectorAll("a[href^='#']")]
                    .map((a) => a.getAttribute("href")))];
                const toggle = document.querySelector("#menu-toggle");
                return {
                    header: display("header.mobile-header"),
                    rail: display("aside.rail"),
                    topBar: display(".hero-top"),
                    footer: display("footer#contact"),
                    railRect: rect("aside.rail"),
                    mainRect: rect("main#main"),
                    missing: hashes.filter((h) => !document.querySelector(h)),
                    hashCount: hashes.length,
                    navs: [...document.querySelectorAll("nav")].map((n) => n.getAttribute("aria-label")),
                    toggle: toggle && {
                        label: toggle.getAttribute("aria-label"),
                        expanded: toggle.getAttribute("aria-expanded"),
                        controls: toggle.getAttribute("aria-controls"),
                    },
                    close: document.querySelector("#menu-close")?.getAttribute("aria-label") ?? null,
                    landmarks: ["header.mobile-header", "aside", "main", "footer", "dialog"].map(
                        (t) => document.querySelectorAll(t).length),
                    hrefs: [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")),
                    badBlank: [...document.querySelectorAll("a[target=_blank]")]
                        .filter((a) => a.getAttribute("rel") !== "noopener").length,
                    overflow: document.documentElement.scrollWidth - window.innerWidth,
                };
            })()`);
            const desktop = width >= 1024;
            steps.push(
                check(
                    `header ${desktop ? "hidden" : "shown"} at ${width}`,
                    desktop ? f.header === "none" : f.header !== "none",
                    f.header,
                ),
                check(
                    `rail and top bar ${desktop ? "shown" : "hidden"} at ${width}`,
                    desktop
                        ? f.rail !== "none" && f.topBar !== "none"
                        : f.rail === "none" && f.topBar === "none",
                    `rail ${f.rail}, top bar ${f.topBar}`,
                ),
                check("footer present", f.footer !== null && f.footer !== "none", f.footer),
                check(
                    "five landmarks: header, aside, main, footer, dialog",
                    JSON.stringify(f.landmarks) === "[1,1,1,1,1]",
                    f.landmarks.join(","),
                ),
                check(
                    "three nav labels",
                    JSON.stringify(f.navs) ===
                        JSON.stringify([
                            "Mobile navigation",
                            "Primary navigation",
                            "Section navigation",
                        ]),
                    f.navs.join(" | "),
                ),
                check(
                    "toggle labelled, collapsed, controls #mobile-menu",
                    f.toggle?.label === "Open navigation menu" &&
                        f.toggle.expanded === "false" &&
                        f.toggle.controls === "mobile-menu" &&
                        f.close === "Close navigation menu",
                    JSON.stringify([f.toggle, f.close]),
                ),
                check(
                    `every #href has a target (${f.hashCount} distinct)`,
                    f.missing.length === 0,
                    f.missing.join(","),
                ),
                check("target=_blank always has rel=noopener", f.badBlank === 0),
                check(
                    "no horizontal overflow",
                    f.overflow <= 0,
                    `scrollWidth - innerWidth = ${f.overflow}`,
                ),
            );
            if (desktop) {
                steps.push(
                    check(
                        "rail sits left of main",
                        f.railRect && f.mainRect && f.railRect.x + f.railRect.w <= f.mainRect.x + 1,
                        JSON.stringify([f.railRect, f.mainRect]),
                    ),
                );
            }
            steps.push({ check: "href list (for diffing)", ok: true, detail: f.hrefs.join(" ") });
            const files = [await shot(`layout-${width}`)];

            if (!desktop) {
                // Open the dialog the way PVUE-12 will; this flow does not wire the toggle.
                await page.run(`document.querySelector("#mobile-menu").showModal()`);
                const open = await page.run(`(() => {
                    const d = document.querySelector("#mobile-menu");
                    return {
                        open: d.open,
                        display: getComputedStyle(d).display,
                        overflow: document.documentElement.scrollWidth - window.innerWidth,
                        scroll: d.scrollWidth - d.clientWidth,
                    };
                })()`);
                steps.push(
                    check(
                        "dialog opens",
                        open.open && open.display !== "none",
                        JSON.stringify(open),
                    ),
                    check(
                        "no horizontal overflow with dialog open",
                        open.overflow <= 0 && open.scroll <= 0,
                        JSON.stringify(open),
                    ),
                );
                files.push(await shot(`layout-menu-open-${width}`));
                await page.run(`document.querySelector("#mobile-menu").close()`);
            }
            return { steps, files };
        },
    },
    "hero-story": {
        about: "Hero and Story (PVUE-7): copy, links, title block, timeline, experience, chibi per width, no overflow.",
        async run(page, { shot, width }) {
            await go(page, "/");
            const steps = [];
            const f = await page.run(`(async () => {
                const squash = (el) => el.textContent.replace(/\\s+/g, " ").trim();
                const all = (sel, root = document) => [...root.querySelectorAll(sel)];
                const style = (el, prop) => getComputedStyle(el)[prop];
                const h1 = document.querySelector("#top h1#hero-heading");
                const statement = document.querySelector("#top .hero-statement");
                const label = document.querySelector("#top .hero-licence p.label");
                const years = label?.querySelector(".hero-years");
                const resumes = all("#top a[href='cv.pdf']").map((a) => ({
                    text: a.textContent.trim(),
                    inTopBar: Boolean(a.closest(".hero-top")),
                    target: a.getAttribute("target"),
                    rel: a.getAttribute("rel"),
                    display: style(a, "display"),
                    visible: a.getClientRects().length > 0,
                }));
                const dimension = document.querySelector("#top .dimension");
                const block = all("#top dl.title-block > div").map((d) => ({
                    dt: d.querySelector("dt").textContent,
                    dd: d.querySelector("dd").textContent,
                    br: d.querySelectorAll("dd br").length,
                }));
                const timeline = all("#story ol.timeline > li").map((li) => [
                    li.querySelector(".year").textContent,
                    li.querySelector("h3").textContent,
                    li.querySelector("p").textContent,
                ]);
                const article = document.querySelector("#story article.experience");
                const cols = all(".experience-cols > div", article).map((d) => ({
                    heading: d.querySelector("h4").textContent,
                    items: d.querySelectorAll("li").length,
                }));
                const after = getComputedStyle(h1, "::after");
                const chibi = {
                    content: after.content,
                    display: after.display,
                    image: after.backgroundImage,
                    width: after.width,
                    height: after.height,
                };
                const res = await fetch("/assets/media/kenneth-chibi.png", { cache: "no-store" });
                const type = res.headers.get("content-type");
                const bytes = (await res.arrayBuffer()).byteLength;
                return {
                    ids: ["top", "hero-heading", "story", "story-heading", "experience-theoria"]
                        .filter((id) => !document.getElementById(id)),
                    h1: h1.innerHTML,
                    statement: squash(statement),
                    statementFont: style(statement.querySelector("span"), "fontFamily"),
                    label: squash(label),
                    years: years?.textContent,
                    resumes,
                    dimension: dimension && {
                        aria: dimension.getAttribute("aria-hidden"),
                        display: style(dimension, "display"),
                    },
                    block,
                    timeline,
                    experience: {
                        labelledby: article.getAttribute("aria-labelledby"),
                        label: article.querySelector(".experience-head .label").textContent,
                        title: article.querySelector("h3").textContent,
                        subtitle: article.querySelector("h3 + p").textContent,
                        cols,
                    },
                    storyLinks: all("#story a[href]").length,
                    storyHeading: document.querySelector("#story > h2.label")?.textContent,
                    chibi,
                    chibiFile: { status: res.status, type, bytes },
                    overflow: document.documentElement.scrollWidth - window.innerWidth,
                };
            })()`);
            const resumeShown = (r) => r.visible && r.display !== "none";
            const topBar = f.resumes.find((r) => r.inTopBar);
            const licence = f.resumes.find((r) => !r.inTopBar);
            const wantTop = width >= 1024;
            const wantLicence = width <= 767;
            steps.push(
                check("published ids present", f.ids.length === 0, f.ids.join(",")),
                check("h1 is I drew / buildings.", f.h1 === "I drew<br>buildings.", f.h1),
                check(
                    "statement reads Now I build SOFTWARE",
                    f.statement === "Now I build SOFTWARE",
                    f.statement,
                ),
                check(
                    "SOFTWARE is set in Silkscreen",
                    f.statementFont.startsWith("Silkscreen"),
                    f.statementFont,
                ),
                check(
                    "label and years line",
                    f.label ===
                        "Licensed architect turned full-stack & AI engineer5+ yrs shipping production software" &&
                        f.years === "5+ yrs shipping production software",
                    f.label,
                ),
                check(
                    "two Resume links: top bar and licence block, new tab, noopener",
                    f.resumes.length === 2 &&
                        Boolean(topBar) &&
                        Boolean(licence) &&
                        f.resumes.every(
                            (r) =>
                                r.text === "Resume" &&
                                r.target === "_blank" &&
                                r.rel === "noopener",
                        ),
                    JSON.stringify(f.resumes),
                ),
                check(
                    `top-bar Resume ${wantTop ? "shown" : "hidden"} at ${width}`,
                    Boolean(topBar) && resumeShown(topBar) === wantTop,
                    JSON.stringify(topBar),
                ),
                check(
                    `licence Resume ${wantLicence ? "shown" : "hidden"} at ${width}`,
                    Boolean(licence) && resumeShown(licence) === wantLicence,
                    JSON.stringify(licence),
                ),
                check(
                    `.dimension is aria-hidden and ${width <= 767 ? "hidden" : "shown"} at ${width}`,
                    f.dimension?.aria === "true" &&
                        (f.dimension.display === "none") === width <= 767,
                    JSON.stringify(f.dimension),
                ),
                check(
                    "title block: four pairs, location on two lines",
                    JSON.stringify(f.block) ===
                        JSON.stringify([
                            { dt: "Drawn", dd: "2015 · PRC", br: 0 },
                            { dt: "Built", dd: "2026 · TS + AI", br: 0 },
                            { dt: "Sheet", dd: "01 / 05", br: 0 },
                            {
                                dt: "Location",
                                dd: "Metro Manila, PHUTC+8 · Remote / Hybrid",
                                br: 1,
                            },
                        ]),
                    JSON.stringify(f.block),
                ),
                check("story heading", f.storyHeading === "Story", f.storyHeading),
                check(
                    "timeline: five rows in order, U+2019 in Masing’s",
                    JSON.stringify(f.timeline) ===
                        JSON.stringify([
                            ["2013", "BS Architecture, UST", "Top of class"],
                            ["2015", "Licensed architect", "PRC"],
                            ["2019", "Zuitt bootcamp", "Full-stack"],
                            ["2021", "Theoria Medical", "Developer to tech lead"],
                            ["2026", "Masing\u2019s + Agentic Loop", "Platform + AI agents"],
                        ]),
                    JSON.stringify(f.timeline),
                ),
                check(
                    "experience heading, label, subtitle",
                    f.experience.labelledby === "experience-theoria" &&
                        f.experience.label === "Experience · 2021 \u2013 2025" &&
                        f.experience.title === "Theoria Medical" &&
                        f.experience.subtitle ===
                            "Developer to tech lead · ChartEasy, a clinical charting web app",
                    JSON.stringify(f.experience),
                ),
                check(
                    "experience columns Led 3, Shipped 2, Ran 2",
                    JSON.stringify(f.experience.cols) ===
                        JSON.stringify([
                            { heading: "Led", items: 3 },
                            { heading: "Shipped", items: 2 },
                            { heading: "Ran", items: 2 },
                        ]),
                    JSON.stringify(f.experience.cols),
                ),
                check("story has no links", f.storyLinks === 0, String(f.storyLinks)),
            );
            const chibiOn = width >= 1024;
            steps.push(
                check(
                    `chibi sprite ${chibiOn ? "drawn" : "absent"} at ${width}`,
                    chibiOn
                        ? f.chibi.content !== "none" &&
                              f.chibi.image.includes("/assets/media/kenneth-chibi.png") &&
                              f.chibi.display !== "none"
                        : f.chibi.content === "none" || f.chibi.content === "normal",
                    JSON.stringify(f.chibi),
                ),
                check(
                    "chibi PNG served as image/png",
                    f.chibiFile.status === 200 &&
                        /image\/png/.test(f.chibiFile.type ?? "") &&
                        f.chibiFile.bytes > 0,
                    JSON.stringify(f.chibiFile),
                ),
                check(
                    "no horizontal overflow",
                    f.overflow <= 0,
                    `scrollWidth - innerWidth = ${f.overflow}`,
                ),
            );
            const files = [await shot("hero")];
            await page.run(`document.querySelector("#story").scrollIntoView()`);
            files.push(await shot("story"));
            return { steps, files };
        },
    },
    work: {
        about: "Work (PVUE-8): six cards in order, 13 links, posters and MP4s served, reduced-motion emulation, grid and footers per width.",
        async run(page, { shot, width }) {
            await go(page, "/");
            const steps = [];
            const f = await page.run(`(async () => {
                const all = (sel, root = document) => [...root.querySelectorAll(sel)];
                const work = document.querySelector("#work");
                const cards = all("article.project", work);
                const rect = (el) => {
                    const r = el.getBoundingClientRect();
                    return { x: Math.round(r.x), top: Math.round(r.top + scrollY),
                        w: Math.round(r.width), h: Math.round(r.height),
                        bottom: Math.round(r.bottom + scrollY) };
                };
                const media = cards.map((c) => c.querySelector(".project-media > video, .project-media > img"));
                const videos = all("video", work);
                const heads = [];
                const urls = [
                    ...videos.map((v) => v.getAttribute("poster")),
                    ...videos.map((v) => v.querySelector("source").getAttribute("src")),
                    "assets/media/agentic-loop-diagram.webp",
                    "assets/media/agentic-loop-diagram-full.png",
                ];
                for (const url of urls) {
                    const res = await fetch("/" + url, { cache: "no-store" });
                    const body = await res.arrayBuffer();
                    heads.push({ url, status: res.status, type: res.headers.get("content-type"), bytes: body.byteLength });
                }
                const decoded = [];
                for (const v of videos) {
                    const img = new Image();
                    img.src = v.poster;
                    await img.decode();
                    decoded.push({ poster: v.poster.split("/").pop(), w: img.naturalWidth,
                        h: img.naturalHeight, current: v.currentSrc !== undefined });
                }
                return {
                    section: { id: work?.id, labelledby: work?.getAttribute("aria-labelledby"),
                        h2: work?.querySelector("h2#work-heading")?.textContent,
                        meta: work?.querySelector(".section-top > p.meta")?.textContent,
                        children: all(":scope > *", work).map((e) => e.tagName.toLowerCase() + "." + [...e.classList].join(".")),
                        groups: all("p.work-group", work).map((p) => p.textContent) },
                    cards: cards.map((c) => ({
                        display: getComputedStyle(c).display,
                        visible: c.getClientRects().length > 0,
                        featured: c.classList.contains("featured"),
                        meta: c.querySelector(".meta").textContent,
                        title: c.querySelector("h3").textContent,
                        description: c.querySelector(".description").textContent.trim(),
                        delivery: c.querySelector(".delivery")?.textContent ?? null,
                        chips: all("ul.chips > li", c).map((li) => li.textContent),
                        status: c.querySelector(".project-footer > p.status").textContent,
                        box: rect(c),
                        footer: rect(c.querySelector(".project-footer")),
                        links: rect(c.querySelector(".project-links")),
                        linksInFooter: Boolean(c.querySelector(".project-footer > .project-links")),
                    })),
                    links: all("a.link-tile", work).map((a) => ({
                        label: a.getAttribute("aria-label"), href: a.getAttribute("href"),
                        target: a.getAttribute("target"), rel: a.getAttribute("rel"),
                        icon: a.querySelector("img").getAttribute("src"),
                        alt: a.querySelector("img").getAttribute("alt"),
                        size: [a.querySelector("img").width, a.querySelector("img").height],
                    })),
                    media: media.map((m) => ({
                        tag: m.tagName.toLowerCase(), width: m.getAttribute("width"),
                        height: m.getAttribute("height"), alt: m.getAttribute("alt"),
                        loading: m.getAttribute("loading"),
                        poster: m.getAttribute("poster"),
                        src: m.querySelector?.("source")?.getAttribute("src") ?? m.getAttribute("src"),
                        type: m.querySelector?.("source")?.getAttribute("type") ?? null,
                        attrs: m.tagName === "VIDEO"
                            ? ["autoplay", "muted", "loop", "playsinline"].filter((a) => m.hasAttribute(a))
                            : null,
                        preload: m.getAttribute("preload"), ariaHidden: m.getAttribute("aria-hidden"),
                        muted: m.muted,
                    })),
                    heads, decoded,
                    sections: all("article.project", work).length,
                    hiddenAttr: all("[hidden]", work).length,
                    overflow: document.documentElement.scrollWidth - window.innerWidth,
                };
            })()`);

            const names = [
                "Masing's Business Platform",
                "Agentic Loop",
                "Hollow Hall",
                "Kisetsu Spa",
                "Hiraya",
                "AltMobility",
            ];
            steps.push(
                check(
                    "section id, labelledby, h2, meta, child order",
                    f.section.id === "work" &&
                        f.section.labelledby === "work-heading" &&
                        f.section.h2 === "Selected work" &&
                        f.section.meta === "98 ticketed PRs shipped" &&
                        JSON.stringify(f.section.children) ===
                            JSON.stringify([
                                "div.section-top",
                                "article.project.featured",
                                "p.label.work-group",
                                "div.project-row.two",
                                "p.label.work-group",
                                "div.project-row.three",
                            ]) &&
                        JSON.stringify(f.section.groups) ===
                            JSON.stringify(["In progress", "Client & early work"]),
                    JSON.stringify(f.section),
                ),
                check(
                    "six cards in order with published text",
                    JSON.stringify(f.cards.map((c) => c.title)) === JSON.stringify(names) &&
                        JSON.stringify(f.cards.map((c) => c.meta)) ===
                            JSON.stringify([
                                "_01 \u00a0 2026 \u2013 now",
                                "_02 \u00a0 2026",
                                "_03 \u00a0 2026",
                                "_04 \u00a0 2026",
                                "_05 \u00a0 2026",
                                "_06 \u00a0 2019",
                            ]) &&
                        JSON.stringify(f.cards.map((c) => c.status)) ===
                            JSON.stringify([
                                "Live in 3 branches",
                                "In progress",
                                "Build ongoing",
                                "Live",
                                "Live",
                                "Live",
                            ]) &&
                        JSON.stringify(f.cards.map((c) => c.chips.join(", "))) ===
                            JSON.stringify([
                                "Next.js, GraphQL, Terraform",
                                "LangGraph, Claude API, Postgres",
                                "Vue.js, Express, TypeScript",
                                "HTML, CSS, Figma",
                                "HTML, CSS, Bootstrap 5",
                                "HTML, Sass, Bootstrap",
                            ]) &&
                        f.cards[0].delivery === "6 DAYSPOS MVP to production" &&
                        f.cards.slice(1).every((c) => c.delivery === null) &&
                        f.cards[0].description ===
                            "Staff app, GraphQL API and booking site, deployed per client with one command." &&
                        f.cards[3].description ===
                            "Client site built from the owner's Figma design.",
                    JSON.stringify(f.cards.map((c) => [c.title, c.meta, c.status])),
                ),
                check(
                    "all six cards displayed, none hidden",
                    f.cards.length === 6 &&
                        f.sections === 6 &&
                        f.hiddenAttr === 0 &&
                        f.cards.every((c) => c.display !== "none" && c.visible),
                    f.cards.map((c) => c.display).join(","),
                ),
                check(
                    "13 links: label, href, target, rel, icon",
                    f.links.length === 13 &&
                        f.links.every(
                            (l) =>
                                l.target === "_blank" &&
                                l.rel === "noopener" &&
                                l.alt === "" &&
                                l.size[0] === 24 &&
                                l.size[1] === 24,
                        ) &&
                        JSON.stringify(f.links.map((l) => l.href)) ===
                            JSON.stringify([
                                "https://staging-hub.masings.com/",
                                "assets/media/agentic-loop-diagram-full.png",
                                "https://www.figma.com/design/Slqy7eXUPG4SayBfH5s7z7",
                                "https://hollowhall.masings.com/",
                                "https://github.com/kennmasing-zuitt/hollow-hall-client",
                                "https://github.com/kennmasing-zuitt/event-booking-system-server",
                                "https://kisetsuspa.masings.com/",
                                "https://github.com/kennmasing-zuitt/kisetsuspa-web",
                                "https://www.figma.com/design/rdM885pLqrH995q4N2ArD2",
                                "https://airline-booking-system.masings.com/",
                                "https://github.com/kennmasing-zuitt/airline-booking-system",
                                "https://altmobility.masings.com/",
                                "https://github.com/kennmasing-zuitt/b40-capstone1-revamp",
                            ]) &&
                        JSON.stringify(f.links.map((l) => l.label)) ===
                            JSON.stringify([
                                "Inspect demo (login on request): Masing's Business Platform",
                                "Full diagram: Agentic Loop",
                                "Figma design: Hollow Hall",
                                "Inspect demo: Hollow Hall",
                                "Client source code: Hollow Hall",
                                "Server source code: Hollow Hall",
                                "Inspect demo: Kisetsu Spa",
                                "Source code: Kisetsu Spa",
                                "Figma design: Hiraya",
                                "Inspect demo: Hiraya",
                                "Source code: Hiraya",
                                "Inspect demo: AltMobility",
                                "Source code: AltMobility",
                            ]),
                    JSON.stringify(f.links.map((l) => [l.label, l.href])),
                ),
            );

            // Media: attributes, then what the server returns for each file.
            const posters = ["staging-hub", "hollow-hall", "kisetsu-spa", "hiraya", "altmobility"];
            const videoMedia = f.media.filter((m) => m.tag === "video");
            steps.push(
                check(
                    "poster and source per card, video attributes",
                    videoMedia.length === 5 &&
                        videoMedia.every(
                            (m, i) =>
                                m.poster === `assets/media/${posters[i]}-poster.jpg` &&
                                m.src === `assets/media/${posters[i]}.mp4` &&
                                m.type === "video/mp4" &&
                                m.attrs.join() === "autoplay,muted,loop,playsinline" &&
                                m.preload === "metadata" &&
                                m.ariaHidden === "true" &&
                                m.width === "560" &&
                                m.height === (posters[i] === "hiraya" ? "307" : "364"),
                        ) &&
                        f.media[1].tag === "img" &&
                        f.media[1].src === "assets/media/agentic-loop-diagram.webp" &&
                        f.media[1].alt === "Agentic Loop multi-agent architecture diagram" &&
                        f.media[1].width === "1600" &&
                        f.media[1].height === "1000" &&
                        f.media[1].loading === "lazy",
                    JSON.stringify(f.media),
                ),
                check(
                    "posters 200 image/jpeg, MP4s 200 video/mp4, webp and full PNG 200",
                    f.heads.length === 12 &&
                        f.heads.every((h, i) => {
                            const want =
                                i < 5
                                    ? "image/jpeg"
                                    : i < 10
                                      ? "video/mp4"
                                      : i === 10
                                        ? "image/webp"
                                        : "image/png";
                            return h.status === 200 && h.type === want && h.bytes > 0;
                        }),
                    JSON.stringify(f.heads.map((h) => [h.url, h.status, h.type, h.bytes])),
                ),
                check(
                    "poster decoded (non-zero size, expected file)",
                    f.decoded.length === 5 &&
                        f.decoded.every(
                            (d, i) =>
                                d.poster === `${posters[i]}-poster.jpg` && d.w === 560 && d.h > 0,
                        ),
                    JSON.stringify(f.decoded),
                ),
            );

            // Grid per width (content-inventory.md, "Hidden and visible cards").
            const want = {
                390: {
                    w: [350, 350, 350, 350, 350, 350],
                    x: [20, 20, 20, 20, 20, 20],
                    first: "flex",
                },
                768: {
                    w: [688, 332, 332, 213, 213, 213],
                    x: [40, 40, 396, 40, 277, 515],
                    first: "grid",
                },
                1024: {
                    w: [680, 328, 328, 330, 330, 330],
                    x: [312, 312, 664, 312, 662, 312],
                    first: "grid",
                },
                1440: {
                    w: [960, 468, 468, 304, 304, 304],
                    x: [400, 400, 892, 400, 728, 1056],
                    first: "grid",
                },
            }[width];
            if (want) {
                steps.push(
                    check(
                        `card widths and left offsets at ${width}`,
                        JSON.stringify(f.cards.map((c) => c.box.w)) === JSON.stringify(want.w) &&
                            JSON.stringify(f.cards.map((c) => c.box.x)) === JSON.stringify(want.x),
                        JSON.stringify(f.cards.map((c) => [c.box.w, c.box.x])),
                    ),
                    check(
                        `card display at ${width}: ${want.first} then flex`,
                        f.cards[0].display === want.first &&
                            f.cards.slice(1).every((c) => c.display === "flex"),
                        f.cards.map((c) => c.display).join(","),
                    ),
                );
            }
            const rows = new Map();
            for (const c of f.cards) rows.set(c.box.top, [...(rows.get(c.box.top) ?? []), c]);
            steps.push(
                check(
                    "cards in one row have equal height and aligned footers",
                    [...rows.values()].every(
                        (row) =>
                            row.every((c) => c.box.h === row[0].box.h) &&
                            row.every((c) => c.footer.bottom === row[0].footer.bottom),
                    ),
                    JSON.stringify(
                        [...rows.values()].map((r) => r.map((c) => [c.box.h, c.footer.bottom])),
                    ),
                ),
                check(
                    "each .project-links is inside its footer and card",
                    f.cards.every(
                        (c) =>
                            c.linksInFooter &&
                            c.links.top >= c.footer.top &&
                            c.links.bottom <= c.footer.bottom &&
                            c.links.x >= c.box.x &&
                            c.links.x + c.links.w <= c.box.x + c.box.w &&
                            c.footer.bottom <= c.box.bottom,
                    ),
                ),
                check(
                    "no horizontal overflow",
                    f.overflow <= 0,
                    `scrollWidth - innerWidth = ${f.overflow}`,
                ),
            );

            // Reduced motion: the poster boxes stay, CSS turns animation off (the data-src
            // script behaviour is PVUE-12, flow dialog-media).
            await page.send("Emulation.setEmulatedMedia", {
                features: [{ name: "prefers-reduced-motion", value: "reduce" }],
            });
            const rm = await page.run(`(() => ({
                matches: matchMedia("(prefers-reduced-motion: reduce)").matches,
                scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
                boxes: [...document.querySelectorAll("#work .project-media")].map((m) => {
                    const r = m.getBoundingClientRect();
                    return { display: getComputedStyle(m).display, visibility: getComputedStyle(m).visibility,
                        w: Math.round(r.width), h: Math.round(r.height) };
                }),
                posters: [...document.querySelectorAll("#work video")].map((v) => v.getAttribute("poster")),
            }))()`);
            steps.push(
                check(
                    "reduced motion emulation: posters stay displayed, scroll-behavior auto",
                    rm.matches &&
                        rm.scrollBehavior === "auto" &&
                        rm.posters.length === 5 &&
                        rm.boxes.length === 6 &&
                        rm.boxes.every(
                            (b) =>
                                b.display !== "none" &&
                                b.visibility === "visible" &&
                                b.w > 0 &&
                                b.h > 0,
                        ),
                    JSON.stringify(rm),
                ),
            );
            const files = [];
            await page.run(`document.querySelector("#work").scrollIntoView()`);
            files.push(await shot("work"));
            await page.send("Emulation.setEmulatedMedia", { features: [] });
            return { steps, files };
        },
    },
    "how-toolbelt": {
        about: "How I work and Toolbelt (PVUE-9): eleven steps, connector, phases, stats, sr list, mobile list vs svg per width, label overlap, 24 tools and icons, anchors.",
        async run(page, { shot, width }) {
            await go(page, "/");
            const steps = [];
            const f = await page.run(`(async () => {
                const all = (sel, root = document) => [...root.querySelectorAll(sel)];
                const how = document.querySelector("#how-i-work");
                const tb = document.querySelector("#toolbelt");
                const svg = how.querySelector("svg.workflow-desktop");
                const list = how.querySelector("ol.workflow-mobile");
                const rect = (el) => {
                    const r = el.getBoundingClientRect();
                    return { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom };
                };
                const hit = (a, b) => a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b;
                const visible = (el) => getComputedStyle(el).display !== "none" && el.getClientRects().length > 0;
                const labels = all("text.step-label", svg);
                const labelBoxes = labels.map(rect);
                const nodeBoxes = all("circle.node", svg).map(rect);
                const overlaps = [];
                labelBoxes.forEach((a, i) => {
                    labelBoxes.forEach((b, j) => { if (j > i && visible(svg) && hit(a, b)) overlaps.push("label " + (i + 1) + "/" + (j + 1)); });
                    nodeBoxes.forEach((n, j) => { if (visible(svg) && hit(a, n)) overlaps.push("label " + (i + 1) + "/node " + (j + 1)); });
                });
                // Connector segments (client coordinates through the svg's own matrix) against the label boxes.
                const m = svg.getScreenCTM();
                const pt = (x, y) => ({ x: m.a * x + m.e, y: m.d * y + m.f });
                const nodes = all("circle.node", svg).map((c) => [+c.getAttribute("cx"), +c.getAttribute("cy")]);
                const crossings = [];
                for (let i = 0; i + 1 < nodes.length; i++) {
                    for (let t = 0; t <= 1; t += 0.01) {
                        const p = pt(nodes[i][0] + (nodes[i + 1][0] - nodes[i][0]) * t, nodes[i][1] + (nodes[i + 1][1] - nodes[i][1]) * t);
                        labelBoxes.forEach((b, j) => {
                            if (visible(svg) && p.x > b.x && p.x < b.r && p.y > b.y && p.y < b.b) crossings.push("segment " + (i + 1) + "-" + (i + 2) + " label " + (j + 1));
                        });
                    }
                }
                const mobile = all("li", list);
                const mobileBoxes = mobile.map(rect);
                const before = getComputedStyle(list, "::before");
                const rows = (ul) => new Set(all(":scope > li", ul).map((li) => Math.round(li.getBoundingClientRect().top))).size;
                const groups = all(".tool-group", tb);
                const iconUrls = all("img", tb).map((i) => i.getAttribute("src"));
                const heads = [];
                for (const url of [...new Set(iconUrls)]) {
                    const res = await fetch("/" + url, { cache: "no-store" });
                    const body = await res.arrayBuffer();
                    heads.push({ url, status: res.status, type: res.headers.get("content-type"), bytes: body.byteLength });
                }
                const decoded = [];
                // The tiles are loading=lazy: read the published attributes first, then switch to eager so a tile
                // below the fold loads and decode() can settle.
                for (const img of all("img", tb)) {
                    const attrs = [img.getAttribute("alt"), img.getAttribute("width"), img.getAttribute("height"), img.getAttribute("loading")];
                    img.loading = "eager";
                    await img.decode().catch(() => {});
                    decoded.push({ src: img.getAttribute("src"), attrs, complete: img.complete, w: img.naturalWidth, h: img.naturalHeight });
                }
                const fontOf = (sel) => { const e = how.querySelector(sel); return e ? getComputedStyle(e).fontSize : null; };
                return {
                    stepsCount: all("circle.node", svg).length,
                    path: all("path.workflow-path", svg).map((p) => p.getAttribute("d")),
                    nums: all("text.node-number", svg).map((t) => t.textContent),
                    labelText: labels.map((l) => all("tspan", l).map((t) => t.textContent).join(" ")),
                    phases: all("text.phase", svg).map((t) => t.textContent),
                    phaseSub: all("text.phase-sub", svg).map((t) => t.textContent),
                    stats: all(".workflow-stats > p", how).map((p) => p.textContent),
                    sr: all("ol.sr-only > li", how).map((l) => l.textContent),
                    anchors: { how: how.id, tb: tb.id, hasHow: all('a[href="#how-i-work"]').length, hasTb: all('a[href="#toolbelt"]').length },
                    svgDisplay: getComputedStyle(svg).display, svgVisible: visible(svg),
                    listDisplay: getComputedStyle(list).display, listVisible: visible(list),
                    srOnlyHidden: all("ol.sr-only", how).every((o) => o.getBoundingClientRect().width <= 1 && o.getBoundingClientRect().height <= 1),
                    laneLabels: all(".workflow-lane-labels > span", how).map((s) => s.textContent),
                    laneLabelsDisplay: getComputedStyle(how.querySelector(".workflow-lane-labels")).display,
                    overlaps, crossings,
                    fonts: { label: fontOf("text.step-label"), phase: fontOf("text.phase"), sub: fontOf("text.phase-sub"), mobileLabel: fontOf(".mobile-step .label") },
                    svgBox: rect(svg), svgWidthScale: m.a,
                    mobile: { count: mobile.length, boxes: mobileBoxes, listBox: rect(list),
                        before: { content: before.content, position: before.position, top: before.top, bottom: before.bottom, left: before.left, border: before.borderLeftWidth } },
                    viewport: innerWidth,
                    tb: {
                        groups: groups.map((g) => ({ h3: g.querySelector("h3").textContent, names: all("ul > li > span", g).map((s) => s.textContent),
                            icons: all("ul > li img", g).map((i) => i.getAttribute("src")), rows: rows(g.querySelector("ul")),
                            clipped: all("ul > li > span", g).filter((s) => s.scrollWidth > s.clientWidth + 1).map((s) => s.textContent),
                            tilesInside: all("ul > li", g).every((li) => li.getBoundingClientRect().right <= innerWidth + 0.5 && li.getBoundingClientRect().left >= -0.5) })),
                        heads, decoded, total: all("li", tb).length,
                    },
                    overflow: document.documentElement.scrollWidth - innerWidth,
                };
            })()`);

            const GATES = [
                "Message the AI in Slack",
                "AI opens the Jira ticket",
                "AI recaps the plan",
                "Human approval: I approve",
                "AI codes + tests",
                "Second model reviews",
                "Human approval: Merge on my approval",
                "Human approval: Deploy on my go",
                "Documentation",
                "AI handover",
                "Repeat",
            ];
            steps.push(
                check(
                    "eleven steps, connector path, phases, stats, sr list",
                    f.stepsCount === 11 &&
                        JSON.stringify(f.nums) ===
                            JSON.stringify([
                                "01",
                                "02",
                                "03",
                                "04",
                                "05",
                                "06",
                                "07",
                                "08",
                                "09",
                                "10",
                                "11",
                            ]) &&
                        JSON.stringify(f.labelText) ===
                            JSON.stringify([
                                "Message the AI in Slack",
                                "AI opens the Jira ticket",
                                "AI recaps the plan",
                                "I approve",
                                "AI codes + tests",
                                "Second model reviews",
                                "Merge on my approval",
                                "Deploy on my go",
                                "Documentation",
                                "AI handover",
                                "Repeat",
                            ]) &&
                        JSON.stringify(f.path) ===
                            JSON.stringify([
                                "M116 92 L194 262 L272 262 L350 92 L428 262 L506 262 L584 177 L662 177 L740 262 L818 262 L896 262",
                                "M92 365v16m0 -8H372m0 -8v16",
                                "M404 365v16m0 -8H606m0 -8v16",
                                "M638 365v16m0 -8H918m0 -8v16",
                            ]) &&
                        JSON.stringify(f.phases) === JSON.stringify(["PLAN", "BUILD", "SHIP"]) &&
                        JSON.stringify(f.phaseSub) ===
                            JSON.stringify([
                                "Scope before any code",
                                "Code, then a second opinion",
                                "Release and hand over",
                            ]) &&
                        JSON.stringify(f.stats) ===
                            JSON.stringify(["98Ticketed PRs", "3Approval gates", "2AI models"]) &&
                        JSON.stringify(f.sr) === JSON.stringify(GATES) &&
                        f.srOnlyHidden,
                    JSON.stringify({ path: f.path[0], sr: f.sr }),
                ),
                check(
                    "section ids kept; nav links resolve to #how-i-work and #toolbelt",
                    f.anchors.how === "how-i-work" &&
                        f.anchors.tb === "toolbelt" &&
                        f.anchors.hasHow > 0 &&
                        f.anchors.hasTb > 0,
                    JSON.stringify(f.anchors),
                ),
            );

            // svg from 768 up, mobile list below (site.css, max-width 767px).
            const wide = width >= 768;
            steps.push(
                check(
                    `at ${width}: ${wide ? "svg shown, mobile list hidden" : "mobile list shown, svg hidden"}`,
                    wide
                        ? f.svgVisible && !f.listVisible && f.laneLabelsDisplay === "none"
                        : !f.svgVisible &&
                              f.listVisible &&
                              f.listDisplay === "flex" &&
                              f.laneLabelsDisplay === "flex",
                    JSON.stringify({
                        svg: f.svgDisplay,
                        list: f.listDisplay,
                        lanes: f.laneLabelsDisplay,
                    }),
                ),
            );
            if (wide) {
                steps.push(
                    check(
                        "no step label overlaps another label or a node, no connector crosses a label",
                        f.overlaps.length === 0 && f.crossings.length === 0,
                        JSON.stringify({
                            overlaps: f.overlaps,
                            crossings: f.crossings.slice(0, 5),
                            fonts: f.fonts,
                            scale: f.svgWidthScale,
                        }),
                    ),
                );
            } else {
                const boxes = f.mobile.boxes;
                const rowsApart = boxes.every((b, i) => i === 0 || b.y >= boxes[i - 1].b - 0.5);
                // The centre line is `.workflow-mobile:before` (top 12px, bottom 30px of the list box).
                const lineTop = parseFloat(f.mobile.before.top);
                const lineBottom = f.mobile.listBox.h - parseFloat(f.mobile.before.bottom);
                steps.push(
                    check(
                        "mobile: 14 rows inside the viewport, none overlapping, centre line spans the list",
                        f.mobile.count === 14 &&
                            boxes.every((b) => b.x >= -0.5 && b.r <= f.viewport + 0.5) &&
                            rowsApart &&
                            f.mobile.before.content === '""' &&
                            f.mobile.before.position === "absolute" &&
                            f.mobile.before.border === "2px" &&
                            lineTop <= boxes[0].y - f.mobile.listBox.y + boxes[0].h / 2 &&
                            lineBottom >= boxes[boxes.length - 1].y - f.mobile.listBox.y &&
                            JSON.stringify(f.laneLabels) === JSON.stringify(["ME", "AI"]),
                        JSON.stringify({
                            before: f.mobile.before,
                            list: f.mobile.listBox,
                            fonts: f.fonts,
                        }),
                    ),
                );
            }

            const g = f.tb.groups;
            steps.push(
                check(
                    "24 tools in 4 groups with names and icons",
                    f.tb.total === 24 &&
                        JSON.stringify(g.map((x) => x.h3)) ===
                            JSON.stringify([
                                "Frontend",
                                "Backend & Data",
                                "Cloud & DevOps",
                                "AI & Automation",
                            ]) &&
                        JSON.stringify(g.map((x) => x.names)) ===
                            JSON.stringify([
                                ["Next.js", "React", "Vue.js", "TypeScript", "Tailwind", "Figma"],
                                ["Node.js", "Express", "GraphQL", "REST", "MongoDB", "PostgreSQL"],
                                [
                                    "DigitalOcean",
                                    "GCP",
                                    "Terraform",
                                    "Docker",
                                    "Nginx",
                                    "GitHub Actions",
                                ],
                                ["Python", "LangGraph", "Claude", "Codex", "Slack", "Jira"],
                            ]) &&
                        g.every(
                            (x) =>
                                x.icons.length === 6 &&
                                x.icons.every((i) => i.startsWith("assets/icons/")),
                        ),
                    JSON.stringify(g.map((x) => x.icons)),
                ),
                check(
                    "every icon 200 image/svg+xml and decoded",
                    f.tb.heads.length === 24 &&
                        f.tb.heads.every(
                            (h) => h.status === 200 && h.type === "image/svg+xml" && h.bytes > 0,
                        ) &&
                        f.tb.decoded.length === 24 &&
                        f.tb.decoded.every(
                            (d) =>
                                d.complete &&
                                d.w > 0 &&
                                d.h > 0 &&
                                JSON.stringify(d.attrs) ===
                                    JSON.stringify(["", "48", "48", "lazy"]),
                        ),
                    JSON.stringify(f.tb.heads.map((h) => [h.url, h.status, h.type])),
                ),
                check(
                    `tool tiles at ${width}: inside the viewport, names not clipped${width >= 1440 ? ", one row of six per group" : ""}`,
                    g.every(
                        (x) =>
                            x.clipped.length === 0 &&
                            x.tilesInside &&
                            (width < 1440 || x.rows === 1),
                    ),
                    JSON.stringify(g.map((x) => ({ rows: x.rows, clipped: x.clipped }))),
                ),
                check(
                    "no horizontal overflow",
                    f.overflow <= 0,
                    `scrollWidth - innerWidth = ${f.overflow}`,
                ),
            );

            const files = [];
            // behavior "instant": the page's smooth scroll would otherwise leave the shot mid-scroll.
            const bring = (sel, block) =>
                page.run(
                    `document.querySelector(${JSON.stringify(sel)}).scrollIntoView({ behavior: "instant", block: ${JSON.stringify(block)} })`,
                );
            await bring("#how-i-work", "start");
            files.push(await shot("how"));
            await bring(
                wide ? "#how-i-work .workflow-desktop" : "#how-i-work .workflow-mobile",
                "center",
            );
            files.push(await shot("workflow"));
            await bring("#toolbelt", "start");
            files.push(await shot("toolbelt"));
            return { steps, files };
        },
    },
    nav: {
        about: "Scroll and CTA wiring (PVUE-11): hash targets with header clearance, rail aria-current at section offsets, rail CTA hidden while the footer CTA shows, resize.",
        async run(page, { shot, width }) {
            const steps = [];
            const files = [];
            const origin = await page.run("location.origin");
            const padding = width < 1024 ? 84 : 0;
            const data = await measureNav(page, origin);

            // AC1: every hash target, three ways in.
            for (const [method, byId] of [
                ["direct load", data.hashLoad],
                ["location.hash", data.setHash],
                ["rail link click", data.railClick],
            ]) {
                for (const [id, got] of Object.entries(byId)) {
                    const want = expectedTop(data, id, padding);
                    const top = got.tops[id];
                    steps.push(
                        check(
                            `${method} #${id}: top ${want}px +-2 (scroll padding ${padding}px)`,
                            Math.abs(top - want) <= 2 && got.hash === `#${id}`,
                            `top ${top}, scrollY ${got.scrollY}/${got.maxScroll}, hash ${got.hash}`,
                        ),
                    );
                    if (width < 1024 && got.scrollY > 0 && got.scrollY < got.maxScroll - 1) {
                        steps.push(
                            check(
                                `${method} #${id}: below the 64px header`,
                                top >= 64,
                                `top ${top}`,
                            ),
                        );
                    }
                }
            }
            if (!data.displayed) {
                steps.push(check("rail hidden below 1024px, so no rail clicks", width < 1024));
            }

            // AC2: one current rail link, the last section whose top is at or above 35% of the viewport.
            const wanted = (row) => {
                let id = ANCHORS[0];
                for (const a of ANCHORS) {
                    if (data.pageTops[a] - row.scrollY <= data.line) id = a;
                }
                return `#${id}`;
            };
            for (const row of data.current) {
                steps.push(
                    check(
                        `current at ${row.at} (scrollY ${row.scrollY}): ${wanted(row)}`,
                        row.current.length === 1 &&
                            row.current[0] === wanted(row) &&
                            row.currentAttributes === 1 &&
                            row.otherCurrent === 0,
                        `${row.current.join(",")}, ${row.currentAttributes} attributes`,
                    ),
                );
            }
            const rowAt = (at) => data.current.find((r) => r.at === at);
            steps.push(
                check(
                    "scrollY 0 starts on Story",
                    rowAt("top (scrollY 0)").current[0] === "#story",
                ),
                check(
                    "6px above the line is Work, 6px below is Story",
                    rowAt("#work top 6px above the line").current[0] === "#work" &&
                        rowAt("#work top 6px below the line").current[0] === "#story",
                ),
            );

            // AC3: rail CTA hidden (and out of keyboard order) exactly while the footer CTA intersects the viewport.
            let hiddenSteps = 0;
            let shownSteps = 0;
            const badSweep = [];
            for (const row of data.sweep) {
                const hidden = row.ctaInline === "hidden";
                if (hidden) hiddenSteps++;
                else shownSteps++;
                const good = hidden
                    ? row.footerCtaInView &&
                      row.ctaComputed === "hidden" &&
                      row.ctaTabIndex === -1 &&
                      row.footerCtaTabIndex === 0 &&
                      row.focusable !== true
                    : !row.footerCtaInView &&
                      row.ctaComputed === "visible" &&
                      row.ctaTabIndex === 0 &&
                      row.focusable !== false;
                if (!good) badSweep.push(row.scrollY);
            }
            steps.push(
                check(
                    `rail CTA state matches the footer CTA at all ${data.sweep.length} scroll steps`,
                    badSweep.length === 0,
                    badSweep.length ? `wrong at scrollY ${badSweep.join(",")}` : undefined,
                ),
                check(
                    "sweep saw both states",
                    hiddenSteps > 0 && shownSteps > 0,
                    `${hiddenSteps} hidden, ${shownSteps} visible`,
                ),
            );

            // Shots.
            await go(page, "/#work");
            await page.run(SCROLL_STABLE); // the fragment scroll is smooth
            files.push(await shot("nav-hash-work"));
            await go(page, "/#contact");
            await page.run(SCROLL_STABLE); // the fragment scroll is smooth
            files.push(await shot("nav-hash-contact"));

            if (data.displayed) {
                // AC4: aria-current follows the page across a width change 1440 -> 390 -> 1440.
                await go(page, "/");
                const currentNow = () =>
                    page.run(`(() => {
                        const line = innerHeight * 0.35;
                        let want = "#story";
                        for (const id of ${JSON.stringify(ANCHORS)}) {
                            if (document.getElementById(id).getBoundingClientRect().top <= line) want = "#" + id;
                        }
                        return {
                            want,
                            got: [...document.querySelectorAll(".rail nav a[aria-current]")].map((a) => a.getAttribute("href")),
                        };
                    })()`);
                const instant = (y) =>
                    page.run(`(async () => {
                        scrollTo({ top: ${y}, behavior: "instant" });
                        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
                    })()`);
                await instant(data.pageTops.work - 100);
                const resize = [["at 1440", await currentNow()]];
                await page.setWidth(390);
                await page.run(SCROLL_STABLE);
                resize.push(["at 390", await currentNow()]);
                await page.setWidth(width);
                await page.run(SCROLL_STABLE);
                resize.push(["back at 1440", await currentNow()]);
                for (const [at, r] of resize) {
                    steps.push(
                        check(
                            `aria-current after resize, ${at}: ${r.want}`,
                            r.got.length === 1 && r.got[0] === r.want,
                            `current ${r.got.join(",")}`,
                        ),
                    );
                }

                await instant(data.pageTops.work - 100);
                files.push(await shot("nav-rail-work"));
                await instant(data.maxScroll);
                files.push(await shot("nav-footer-cta"));
            }
            return { steps, files };
        },
    },
    "dialog-media": {
        about: "Mobile menu keyboard and reduced-motion media (PVUE-12): open/close, Escape, Tab wrap, scroll lock, resize to desktop, poster-only videos, runtime preference changes.",
        async run(page, { shot, width }) {
            const mobile = width < 1024;
            const steps = [];
            const files = [];
            const REDUCE = [{ name: "prefers-reduced-motion", value: "reduce" }];
            try {
                await page.send("Emulation.setEmulatedMedia", { features: [] });
                await go(page, "/");

                if (!mobile) {
                    const f = await page.run(`(() => ({
                        toggle: document.querySelector("#menu-toggle").getClientRects().length,
                        header: getComputedStyle(document.querySelector(".mobile-header")).display,
                        dialogOpen: document.querySelector("#mobile-menu").open,
                    }))()`);
                    steps.push(
                        check(
                            "D13 desktop: mobile header and toggle not rendered, dialog closed",
                            f.toggle === 0 && f.header === "none" && !f.dialogOpen,
                            JSON.stringify(f),
                        ),
                    );
                } else {
                    const closed = await menuState(page);
                    steps.push(
                        check(
                            "D1 closed: dialog closed, aria-expanded false, no menu-open",
                            !closed.open && closed.expanded === "false" && !closed.menuOpen,
                            JSON.stringify(closed),
                        ),
                    );

                    // D2, D3, D4, D6: a real mouse click on the toggle.
                    await mouseClick(page, "#menu-toggle");
                    await page.until(
                        `document.querySelector("#mobile-menu").open`,
                        "the dialog to open",
                    );
                    const opened = await menuState(page);
                    steps.push(
                        check(
                            "D2 click opens the modal dialog: open, aria-expanded true, menu-open",
                            opened.open && opened.expanded === "true" && opened.menuOpen,
                            JSON.stringify(opened),
                        ),
                        check(
                            "D3 focus moves to #menu-close",
                            opened.active === "button#menu-close",
                            opened.active,
                        ),
                        check(
                            "D4 background scroll locked: body overflow hidden while open",
                            opened.bodyOverflow === "hidden",
                            opened.bodyOverflow,
                        ),
                        check(
                            "D6 eleven focusable items",
                            opened.focusable === 11,
                            String(opened.focusable),
                        ),
                    );
                    files.push(await shot("dialog-open"));

                    // D7: twelve real Tab presses from #menu-close; focus never leaves the dialog.
                    const tabs = [];
                    for (let i = 0; i < 12; i += 1) {
                        await pressKey(page, "Tab");
                        tabs.push(await menuState(page));
                    }
                    const seq = tabs.map((s) => s.active);
                    const hrefs = seq.map((a) => a.replace(/^a\[href="(.*)"\]$/, "$1"));
                    steps.push(
                        check(
                            "D7 Tab x12: five section links, CTA, cv.pdf, three externals, wraps to #menu-close, then the first link",
                            JSON.stringify(hrefs.slice(0, 6)) ===
                                JSON.stringify([
                                    "#story",
                                    "#work",
                                    "#how-i-work",
                                    "#toolbelt",
                                    "#contact",
                                    "#contact",
                                ]) &&
                                hrefs[6] === "cv.pdf" &&
                                hrefs[9].startsWith("mailto:") &&
                                hrefs[10] === "button#menu-close" &&
                                hrefs[11] === "#story",
                            seq.join(" | "),
                        ),
                        check(
                            "D7 focus stayed inside #mobile-menu on all 12 presses",
                            tabs.every((s) => s.inside),
                            tabs.map((s) => s.inside).join(","),
                        ),
                    );

                    // D8: Shift+Tab on the first item wraps to the last.
                    await page.run(`document.querySelector("#menu-close").focus()`);
                    await pressKey(page, "Tab", { shift: true });
                    const back = await menuState(page);
                    steps.push(
                        check(
                            "D8 Shift+Tab from #menu-close wraps to the last link (mailto)",
                            back.active.startsWith('a[href="mailto:') && back.inside,
                            back.active,
                        ),
                    );

                    // D9, D12: real Escape.
                    await pressKey(page, "Escape");
                    await page.until(
                        `!document.querySelector("#mobile-menu").open`,
                        "Escape to close",
                    );
                    const esc = await menuState(page);
                    steps.push(
                        check(
                            "D9 Escape closes: aria-expanded false, no menu-open, focus on the toggle",
                            !esc.open &&
                                esc.expanded === "false" &&
                                !esc.menuOpen &&
                                esc.active === "button#menu-toggle",
                            JSON.stringify(esc),
                        ),
                        check(
                            "D4 scroll unlocked after close",
                            esc.bodyOverflow !== "hidden",
                            esc.bodyOverflow,
                        ),
                    );
                    files.push(await shot("dialog-after-escape"));

                    // D10: close button, real click.
                    await mouseClick(page, "#menu-toggle");
                    await page.until(`document.querySelector("#mobile-menu").open`, "reopen");
                    await mouseClick(page, "#menu-close");
                    await page.until(
                        `!document.querySelector("#mobile-menu").open`,
                        "close button",
                    );
                    const closeBtn = await menuState(page);
                    steps.push(
                        check(
                            "D10 close button: same end state as Escape",
                            !closeBtn.open &&
                                closeBtn.expanded === "false" &&
                                !closeBtn.menuOpen &&
                                closeBtn.active === "button#menu-toggle",
                            JSON.stringify(closeBtn),
                        ),
                    );

                    // D11: a link closes the dialog and navigates.
                    await mouseClick(page, "#menu-toggle");
                    await page.until(`document.querySelector("#mobile-menu").open`, "reopen");
                    await mouseClick(page, '#mobile-menu nav a[href="#work"]');
                    await page.until(
                        `!document.querySelector("#mobile-menu").open`,
                        "link to close",
                    );
                    await page.run(SCROLL_STABLE);
                    const nav = await page.run(`(() => ({
                        hash: location.hash,
                        top: Math.round(document.querySelector("#work").getBoundingClientRect().top),
                    }))()`);
                    const link = await menuState(page);
                    steps.push(
                        check(
                            "D11 link click closes the dialog, goes to #work, focus on the toggle",
                            !link.open &&
                                link.expanded === "false" &&
                                !link.menuOpen &&
                                link.active === "button#menu-toggle" &&
                                nav.hash === "#work" &&
                                Math.abs(nav.top - 84) <= 1,
                            JSON.stringify({ ...link, ...nav }),
                        ),
                    );

                    // D13: opening at 390 then widening to 1440 closes the dialog.
                    await mouseClick(page, "#menu-toggle");
                    await page.until(`document.querySelector("#mobile-menu").open`, "reopen");
                    await page.setWidth(1440);
                    await page.until(
                        `!document.querySelector("#mobile-menu").open`,
                        "desktop width to close",
                    );
                    const wide = await menuState(page);
                    steps.push(
                        check(
                            "D13 resize 390 to 1440 closes the open dialog",
                            !wide.open && wide.expanded === "false" && !wide.menuOpen,
                            JSON.stringify(wide),
                        ),
                    );
                    await page.setWidth(width);
                    await go(page, "/");
                }

                // R1: motion allowed.
                const attrs = `[...document.querySelectorAll("#work video")].map((v) => {
                    const s = v.querySelector("source");
                    return {
                        autoplay: v.hasAttribute("autoplay"),
                        muted: v.hasAttribute("muted"),
                        loop: v.loop,
                        inline: v.hasAttribute("playsinline"),
                        poster: Boolean(v.getAttribute("poster")),
                        src: s.getAttribute("src"),
                        dataSrc: s.getAttribute("data-src"),
                        networkState: v.networkState,
                        readyState: v.readyState,
                        paused: v.paused,
                        top: v.getBoundingClientRect().top,
                        bottom: v.getBoundingClientRect().bottom,
                    };
                })`;
                const allowed = await page.run(attrs);
                steps.push(
                    check(
                        "R1 motion allowed: 5 of 5 keep autoplay, muted, loop, playsinline, poster and source[src], no data-src",
                        allowed.length === 5 &&
                            allowed.every(
                                (v) =>
                                    v.autoplay &&
                                    v.muted &&
                                    v.loop &&
                                    v.inline &&
                                    v.poster &&
                                    v.src &&
                                    !v.dataSrc,
                            ),
                        JSON.stringify(
                            allowed.map((v) => [v.autoplay, v.muted, v.loop, v.inline, v.src]),
                        ),
                    ),
                );
                await page.run(`document.querySelector("#work").scrollIntoView()`);
                const inView = `(() => {
                    const v = [...document.querySelectorAll("#work video")].find((el) => {
                        const r = el.getBoundingClientRect();
                        return r.top >= 0 && r.bottom <= innerHeight;
                    }) ?? document.querySelector("#work video");
                    return v;
                })()`;
                await page.until(`${inView}.paused === false`, "the in-view video to play");
                steps.push(
                    check(
                        "R1 the in-view video is playing (offscreen ones stay paused in headless Chrome)",
                        true,
                    ),
                );
                files.push(await shot("motion-allowed-work"));

                // R2, R3 at runtime: reduce without reload.
                await page.send("Emulation.setEmulatedMedia", { features: REDUCE });
                await page.until(
                    `[...document.querySelectorAll("#work video")].every((v) => !v.hasAttribute("autoplay") && !v.querySelector("source").hasAttribute("src"))`,
                    "runtime reduce to update the videos",
                );
                const runtimeReduced = await page.run(attrs);
                steps.push(
                    check(
                        "R2/R3 reduce at runtime: 5 of 5 without autoplay and source[src], data-src set, paused, no media loaded",
                        runtimeReduced.length === 5 &&
                            runtimeReduced.every(
                                (v) =>
                                    !v.autoplay &&
                                    v.src === null &&
                                    /\.mp4$/.test(v.dataSrc ?? "") &&
                                    v.paused &&
                                    v.networkState === 3 &&
                                    v.readyState === 0,
                            ),
                        JSON.stringify(
                            runtimeReduced.map((v) => [
                                v.autoplay,
                                v.src,
                                v.networkState,
                                v.readyState,
                                v.paused,
                            ]),
                        ),
                    ),
                );

                // R6: allow again at runtime.
                await page.send("Emulation.setEmulatedMedia", { features: [] });
                await page.until(
                    `[...document.querySelectorAll("#work video")].every((v) => v.hasAttribute("autoplay") && v.querySelector("source").hasAttribute("src"))`,
                    "runtime allow to restore the videos",
                );
                await page.until(`${inView}.paused === false`, "the in-view video to play again");
                const restored = await page.run(attrs);
                steps.push(
                    check(
                        "R6 allow again at runtime: autoplay and source[src] restored on 5 of 5, in-view video playing",
                        restored.length === 5 &&
                            restored.every((v) => v.autoplay && v.src && !v.dataSrc),
                        JSON.stringify(restored.map((v) => [v.autoplay, v.src, v.paused])),
                    ),
                );

                // R2, R3 at load: reduce before the page loads; nothing may request an MP4.
                await page.send("Emulation.setEmulatedMedia", { features: REDUCE });
                // A real reload: a hash-only navigation would keep the document and its media state.
                await page.send("Page.reload");
                await sleep(300);
                await settle(page);
                await page.run(`document.querySelector("#work").scrollIntoView()`);
                await sleep(1000);
                const loaded = await page.run(`(() => ({
                    videos: ${attrs},
                    mp4: performance.getEntriesByType("resource").filter((e) => /\\.mp4/.test(e.name)).length,
                    posters: [...document.querySelectorAll("#work .project-media")].map((m) => {
                        const r = m.getBoundingClientRect();
                        return getComputedStyle(m).display !== "none" && r.width > 0 && r.height > 0;
                    }),
                }))()`);
                steps.push(
                    check(
                        "R2/R3 reduce at load: 5 of 5 no autoplay, no source[src], data-src set, networkState 3, readyState 0, paused",
                        loaded.videos.length === 5 &&
                            loaded.videos.every(
                                (v) =>
                                    !v.autoplay &&
                                    v.poster &&
                                    v.src === null &&
                                    /\.mp4$/.test(v.dataSrc ?? "") &&
                                    v.networkState === 3 &&
                                    v.readyState === 0 &&
                                    v.paused,
                            ),
                        JSON.stringify(
                            loaded.videos.map((v) => [
                                v.autoplay,
                                v.src,
                                v.networkState,
                                v.readyState,
                            ]),
                        ),
                    ),
                    check(
                        "R3 no .mp4 request in the resource timing list",
                        loaded.mp4 === 0,
                        String(loaded.mp4),
                    ),
                    check(
                        "R4 poster boxes stay displayed",
                        loaded.posters.length === 6 && loaded.posters.every(Boolean),
                        loaded.posters.join(","),
                    ),
                );
                files.push(await shot("reduced-motion-work"));
            } finally {
                await page.send("Emulation.setEmulatedMedia", { features: [] });
            }
            return { steps, files };
        },
    },
    parity: {
        about: "Visual parity (PVUE-14): no overflow, clipped text or overlapping controls at every section top and the page bottom; short desktop viewports (1024x600, 1280x700, 1600x720); mobile menu open (390x844, 390x500, 844x390).",
        async run(page, { shot, width }) {
            const steps = [];
            const files = [];
            const notes = [];
            const short = (list) =>
                JSON.stringify(list.slice(0, 4)) +
                (list.length > 4 ? ` +${list.length - 4} more` : "");
            const judge = (label, rows) => {
                const clipped = unique(rows, (r) => r.clipped);
                const overlaps = unique(rows, (r) => r.overlaps.map((o) => ({ at: r.at, ...o })));
                steps.push(
                    check(
                        `${label}: no horizontal overflow at ${rows.length} scroll positions`,
                        rows.every((r) => r.overflow <= 0),
                        rows.map((r) => r.overflow).join(","),
                    ),
                    check(`${label}: no clipped text`, clipped.length === 0, short(clipped)),
                    check(
                        `${label}: no overlapping controls`,
                        overlaps.length === 0,
                        short(overlaps),
                    ),
                );
            };
            await go(page, "/");
            judge(`P1 ${width}x${await page.run("innerHeight")}`, await sweepParity(page));
            files.push(await shot("parity"));

            const h = SHORT_VIEWPORTS[width];
            if (h) {
                await page.setWidth(width, h);
                await go(page, "/");
                const rows = await sweepParity(page);
                judge(`P2 short ${width}x${h}`, rows);
                // The rail is sticky and does not scroll: with the story at the top of the viewport, how far its
                // lowest control is from the viewport bottom. A finding is reported in `notes`, not failed, because
                // the live site has the same rail (docs/migration/visual-parity.md compares the two).
                await jump(
                    page,
                    await page.run(
                        `Math.round(document.getElementById("story").getBoundingClientRect().top + scrollY)`,
                    ),
                );
                const rail = await page.run(`(() => {
                    const items = [...document.querySelectorAll(".rail a, .rail button")].filter((el) => {
                        const s = getComputedStyle(el);
                        return s.visibility !== "hidden" && el.getBoundingClientRect().width > 1;
                    });
                    return { lowest: Math.round(Math.max(...items.map((el) => el.getBoundingClientRect().bottom))), vh: innerHeight };
                })()`);
                notes.push({
                    view: `${width}x${h}`,
                    rail: "lowest rail control bottom vs viewport height, story at top",
                    lowest: rail.lowest,
                    viewport: rail.vh,
                    fits: rail.lowest <= rail.vh,
                });
                await jump(page, 0);
                files.push(await shot(`parity-short-top-h${h}`));
                await jump(
                    page,
                    await page.run("document.documentElement.scrollHeight - innerHeight"),
                );
                files.push(await shot(`parity-short-bottom-h${h}`));
                await page.setWidth(width);
            }

            if (width < 1024) {
                for (const [w, vh] of MENU_VIEWPORTS) {
                    await page.setWidth(w, vh);
                    await go(page, "/");
                    const m = await measureMenuOpen(page);
                    const label = `P3 menu open ${w}x${vh}`;
                    const scrolls = m.scrollHeight > m.clientHeight;
                    steps.push(
                        check(
                            `${label}: no horizontal overflow`,
                            m.overflow <= 0,
                            String(m.overflow),
                        ),
                        check(
                            `${label}: dialog fills the viewport`,
                            Math.abs(m.dialog.h - vh) <= 1 && Math.abs(m.dialog.w - w) <= 1,
                            JSON.stringify(m.dialog),
                        ),
                        check(
                            `${label}: content fits, or the dialog scrolls (${m.scrollHeight}/${m.clientHeight}, overflow-y ${m.overflowY})`,
                            !scrolls || m.overflowY === "auto" || m.overflowY === "scroll",
                        ),
                        check(
                            `${label}: every link reachable inside the dialog`,
                            m.links.length > 0 && m.links.every((l) => l.inside),
                            JSON.stringify(m.links.filter((l) => !l.inside)),
                        ),
                        check(
                            `${label}: body scroll locked`,
                            m.bodyOverflow === "hidden",
                            m.bodyOverflow,
                        ),
                        check(`${label}: close button inside the viewport`, m.closeInView),
                        check(
                            `${label}: no clipped text`,
                            m.clipped.length === 0,
                            short(m.clipped),
                        ),
                        check(
                            `${label}: no overlapping controls`,
                            m.overlaps.length === 0,
                            short(m.overlaps),
                        ),
                    );
                    files.push(await shot(`parity-menu-open-${w}x${vh}`));
                    await page.run(`document.querySelector("#menu-close").click()`);
                    await page.until(
                        `!document.querySelector("#mobile-menu").open`,
                        "the dialog to close",
                    );
                }
                await page.setWidth(width);
            }
            return { steps, files, notes };
        },
    },
    "unknown-url": {
        about: "Opens /does-not-exist and /about#work: replaced with / (known hash kept), shell still shown.",
        async run(page, { shot }) {
            const steps = [];
            await go(page, "/does-not-exist");
            await page.until(`location.pathname === "/"`, "the unknown path to be replaced");
            steps.push(
                check(
                    "/does-not-exist -> /",
                    await page.run(`location.pathname === "/" && location.hash === ""`),
                ),
            );
            steps.push(
                check(
                    "shell still shown",
                    await page.run(`Boolean(document.querySelector("#story"))`),
                ),
            );
            await go(page, "/about#work");
            await page.until(`location.pathname === "/"`, "/about to be replaced");
            steps.push(
                check(
                    "/about#work -> /#work",
                    await page.run(`location.pathname + location.hash === "/#work"`),
                    await page.run("location.pathname + location.hash"),
                ),
            );
            steps.push(
                check("no About page", await page.run(`!/About/.test(document.body.innerText)`)),
            );
            const file = await shot("unknown-url");
            return { steps, files: [file] };
        },
    },
};

async function flowCommand(args, { withPage, root, rel }) {
    if (args.list) {
        return {
            ok: true,
            flows: Object.entries(flows).map(([name, f]) => ({ name, about: f.about })),
        };
    }
    const name = args._[0];
    const flow = flows[name];
    if (!flow) throw new VerifyError(`Unknown flow "${name}".`, "Run `flow --list`.");
    return withPage(async (page, state) => {
        const dir = join(root, state.evidence);
        mkdirSync(dir, { recursive: true });
        const results = [];
        for (const width of widths(args.width, "390,1440")) {
            await page.setWidth(width);
            const shot = async (label) => {
                await settle(page);
                const [file] = await page.screenshot(join(dir, `${label}-${width}.png`));
                return rel(file);
            };
            const result = await flow.run(page, { shot, width, root });
            results.push({ width, ok: result.steps.every((s) => s.ok), ...result });
        }
        const failures = page.consoleErrors.length;
        return {
            ok: results.every((r) => r.ok) && failures === 0,
            flow: name,
            results,
        };
    });
}

// `fit wide`: no horizontal overflow at 1440 and 1920, and every anchor target exists.
async function fitCommand(args, { withPage }) {
    if (args._[0] !== "wide") throw new VerifyError("Unknown fit.", "Use `fit wide`.");
    return withPage(async (page) => {
        const checks = [];
        for (const width of [1440, 1920]) {
            await page.setWidth(width);
            await go(page, "/");
            const f = await page.run(SHELL_FACTS);
            checks.push(
                check(
                    `no horizontal overflow at ${width}`,
                    f.overflow <= 0,
                    `scrollWidth - innerWidth = ${f.overflow}`,
                ),
            );
            checks.push(
                check(
                    `anchors in order at ${width}`,
                    JSON.stringify(f.order) === JSON.stringify(ANCHORS),
                    f.order.join(","),
                ),
            );
        }
        return { ok: checks.every((c) => c.ok), checks };
    });
}

export default {
    name: "portfolio-vue",
    defaultWidths: "390,1440",
    settle,
    go,

    async startApp(instance, args) {
        const root = instance.root;
        mkdirSync(join(root, ".verify"), { recursive: true });
        guardUp(root);
        let revision;
        if (args["no-build"]) {
            const record = readBuildRecord(root);
            const digest = distDigest(root);
            if (!record || !digest) {
                throw new VerifyError(
                    "No verified build to reuse.",
                    "Run `up` without --no-build.",
                );
            }
            if (record.digest !== digest) {
                throw new VerifyError(
                    "dist/ is not the build `up` made (its files changed since).",
                    "Run `up` without --no-build.",
                );
            }
            revision = record.revision;
        } else {
            revision = sourceRevision(root);
            try {
                execFileSync("npm", ["run", "build"], { cwd: root, stdio: "pipe" });
            } catch (err) {
                throw new VerifyError(
                    `build failed: ${String(err.stdout ?? err.message).slice(-600)}`,
                    "Fix the build, then `up` again.",
                );
            }
            writeFileSync(
                buildFile(root),
                JSON.stringify({ revision, digest: distDigest(root) }, null, 2) + "\n",
            );
        }
        const port = await freePort();
        const proc = instance.start("app", join(root, "node_modules", ".bin", "vite"), [
            "preview",
            "--host",
            "127.0.0.1",
            "--port",
            String(port),
            "--strictPort",
        ]);
        writeFileSync(pendingFile(root), JSON.stringify({ pids: [proc.pid] }) + "\n");
        const base = `http://127.0.0.1:${port}/`;
        await waitForHttp(base, "the app");
        return { ...proc, base, revision };
    },

    async doctor(page) {
        const facts = await page.run(SHELL_FACTS);
        const checks = shellChecks(facts);
        const root = join(import.meta.dirname, "..", "..");
        const record = readBuildRecord(root);
        checks.push(
            check(
                "dist/ matches the build `up` made",
                record && record.digest === distDigest(root),
                record ? undefined : "no build record",
            ),
        );
        return { checks };
    },

    help: [
        "flow --list                        list flows (shell, anchors, assets, layout, hero-story, work, how-toolbelt, nav, dialog-media, parity, unknown-url)",
        "flow <name> [--width 390,1440]     run a flow at each width; screenshots go to the evidence folder",
        "fit wide                           no horizontal overflow at 1440 and 1920, anchors present",
    ],

    commands: {
        flow: flowCommand,
        fit: fitCommand,
    },
};

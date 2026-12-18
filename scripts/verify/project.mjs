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
            // script behaviour is PVUE-12).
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
        "flow --list                        list flows (shell, anchors, assets, layout, hero-story, work, unknown-url)",
        "flow <name> [--width 390,1440]     run a flow at each width; screenshots go to the evidence folder",
        "fit wide                           no horizontal overflow at 1440 and 1920, anchors present",
    ],

    commands: {
        flow: flowCommand,
        fit: fitCommand,
    },
};

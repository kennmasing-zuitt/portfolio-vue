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
const STARTER_TEXT = /Hollow Hall|Count:|Add One|About/;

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
        "flow --list                        list flows (shell, anchors, assets, layout, hero-story, unknown-url)",
        "flow <name> [--width 390,1440]     run a flow at each width; screenshots go to the evidence folder",
        "fit wide                           no horizontal overflow at 1440 and 1920, anchors present",
    ],

    commands: {
        flow: flowCommand,
        fit: fitCommand,
    },
};

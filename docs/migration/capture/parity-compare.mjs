#!/usr/bin/env node
/* global URL, document, window, location, getComputedStyle, fetch, Image, requestAnimationFrame, setTimeout, scrollTo, scrollX, scrollY, innerWidth, innerHeight */
// Visual parity comparison for PVUE-14. Evidence provenance only: not repo tooling, not run by CI.
// Drives the Chrome that `npm run verify -- up` started (read from .verify/state.json) over the live site
// (GET requests only) and the production build, with the same viewport, same emulation and same clips:
//   full-<w>-build.png, full-<w>-live.png   full page (the live file is written only when its bytes differ from the build's)
//                                    full page at 390, 1024, 1280 and 1600 (prefers-reduced-motion: reduce, so the
//                                    videos show their posters)
//   diff-<w>-<section>.png           pixel diff of a section clip, only when more than THRESHOLD of it changed
//   short-<w>x<h>-<top|story|bottom>-build.png, menu-<w>x<h>-build.png (and -live.png when different)   AC3 viewports
//   pixel-diff.json                  one row per width x section (7 sections, plus the rail from 1024) + full page
//   parity-live-vs-local.json        element geometry/font/color/spacing, fonts, images, posters, navigation, cards,
//                                    footer, metadata, content, autoplay and the AC3 checks, live vs build
//   manifest.json                    file, bytes, sha256, UTC time of every file here
// Usage: npm run verify -- up --label <name>
//        node docs/migration/capture/parity-compare.mjs [--out <dir>] [--live https://kenneth.masings.com]
//             [--widths 390,1024,1280,1600] [--baseline <dir of an earlier run>]
// Exit code 1 when a row differs and is not listed in parity-known-differences.json.
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import console from "node:console";
import { createHash } from "node:crypto";
import { Buffer } from "node:buffer";
import { connectPage, sleep } from "../../../scripts/verify/core.mjs";
import { MENU_VIEWPORTS, SHORT_VIEWPORTS, measureMenuOpen, sweepParity } from "../../../scripts/verify/project.mjs";

const arg = (name, fallback) => {
    const i = process.argv.indexOf(`--${name}`);
    return i > -1 ? process.argv[i + 1] : fallback;
};
const ROOT = path.resolve(import.meta.dirname, "..", "..", "..");
const OUT = path.resolve(arg("out", path.join(ROOT, "docs/migration/screenshots/pvue-14")));
const LIVE = arg("live", "https://kenneth.masings.com").replace(/\/?$/, "/");
const WIDTHS = arg("widths", "390,1024,1280,1600").split(",").map(Number);
const BASELINE = arg("baseline", "");
const KNOWN_FILE = path.join(import.meta.dirname, "parity-known-differences.json");
const TOLERANCE = 8; // per channel, out of 255
const THRESHOLD = 0.005; // a diff image is saved when more than 0.5% of a clip changed
const STRIP = 4000; // tall pages are captured in strips of at most this many CSS pixels
const REDUCE = [{ name: "prefers-reduced-motion", value: "reduce" }];

// ---------- code that runs inside the page (serialised with toString) ----------

// Loads lazy media: fonts, a walk down the page, every image, then back to the top.
async function prepare() {
    const wait = (ms) => new Promise((done) => setTimeout(done, ms));
    await document.fonts.ready;
    const height = document.documentElement.scrollHeight;
    for (let y = 0; y < height; y += Math.round(innerHeight * 0.8)) {
        scrollTo({ top: y, behavior: "instant" });
        await wait(120);
    }
    scrollTo({ top: height, behavior: "instant" });
    await wait(200);
    for (const img of document.images) {
        if (!img.complete) await new Promise((done) => { img.onload = img.onerror = done; setTimeout(done, 5000); });
    }
    scrollTo({ top: 0, behavior: "instant" });
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    await wait(400);
    return { height, scrollY: Math.round(scrollY) };
}

// Document-space boxes of the clips.
function collectRects() {
    const box = (el) => {
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.x + scrollX), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) };
    };
    const shown = (el) => el && el.getBoundingClientRect().width > 0;
    const bar = [document.querySelector(".hero-top"), document.querySelector(".mobile-header")].find(shown);
    const rects = {
        topbar: bar && box(bar),
        top: box(document.querySelector("#top")),
        story: box(document.querySelector("#story")),
        work: box(document.querySelector("#work")),
        "how-i-work": box(document.querySelector("#how-i-work")),
        toolbelt: box(document.querySelector("#toolbelt")),
        contact: box(document.querySelector("#contact")),
    };
    const rail = document.querySelector(".rail-inner");
    if (shown(rail)) rects.rail = box(rail);
    return {
        rects,
        page: { w: Math.max(innerWidth, document.documentElement.scrollWidth), h: document.documentElement.scrollHeight },
    };
}

// Everything that is compared by value, as category -> key -> string.
async function collectFacts() {
    const ORIGIN = location.origin;
    // URLs are compared resolved, with the page origin and the published origin both written as ORIGIN.
    const norm = (u) => (u == null ? u : String(u).split(ORIGIN).join("ORIGIN").split("https://kenneth.masings.com").join("ORIGIN"));
    const resolve = (u) => (u == null ? u : norm(new URL(u, location.href).href));
    const squash = (s) => s.replace(/\s+/g, " ").trim();
    const r1 = (n) => Math.round(n * 10) / 10;
    const cats = { box: {}, font: {}, color: {}, spacing: {}, content: {}, fonts: {}, images: {}, posters: {}, navigation: {}, cards: {}, footer: {}, metadata: {} };
    const ROOTS = [
        ["mobile-header", ".mobile-header"], ["top", "#top"], ["story", "#story"], ["work", "#work"],
        ["how-i-work", "#how-i-work"], ["toolbelt", "#toolbelt"], ["contact", "#contact"], ["rail", ".rail"],
    ];
    const pathOf = (el, root) => {
        const parts = [];
        for (let n = el; n && n !== root; n = n.parentElement) {
            const same = [...n.parentElement.children].filter((c) => c.tagName === n.tagName);
            parts.unshift(n.tagName.toLowerCase() + (same.length > 1 ? ":" + (same.indexOf(n) + 1) : ""));
        }
        return parts.join(" > ");
    };
    for (const [name, selector] of ROOTS) {
        const root = document.querySelector(selector);
        if (!root) { cats.box[name] = "missing"; continue; }
        const base = root.getBoundingClientRect();
        // Whitespace is removed: the source pretty-prints between elements, Vue condenses it, and a hidden
        // section (display none) reports textContent with that whitespace. Layout and pixels are compared separately.
        cats.content[name] = (root.innerText ?? "").replace(/\s+/g, "");
        for (const el of [root, ...root.querySelectorAll("*")]) {
            if (el.tagName === "SCRIPT" || el.tagName === "STYLE") continue;
            const key = name + " " + (el === root ? "(root)" : pathOf(el, root));
            const s = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            cats.box[key] = [r1(r.x - base.x), r1(r.y - base.y), r1(r.width), r1(r.height), s.display, s.position, s.visibility, s.opacity, s.overflowX + "/" + s.overflowY, s.transform].join(" | ");
            cats.font[key] = [s.fontFamily, s.fontSize, s.fontWeight, s.fontStyle, s.lineHeight, s.letterSpacing, s.textTransform, s.textAlign, s.textDecorationLine, s.whiteSpace].join(" | ");
            cats.color[key] = [s.color, s.backgroundColor, norm(s.backgroundImage), s.borderTopColor, s.borderRightColor, s.borderBottomColor, s.borderLeftColor, s.borderRadius, s.boxShadow, s.textShadow, s.webkitTextStrokeColor, s.webkitTextStrokeWidth, s.outlineColor].join(" | ");
            cats.spacing[key] = [s.padding, s.margin, s.gap, s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth].join(" | ");
        }
    }
    cats.fonts.faces = JSON.stringify([...document.fonts].map((f) => [f.family, f.weight, f.style, f.status]).sort());
    cats.fonts.families = JSON.stringify([...new Set([...document.querySelectorAll("body *")].map((el) => getComputedStyle(el).fontFamily))].sort());

    const media = [...document.querySelectorAll("img, video")];
    for (const [i, m] of media.entries()) {
        const r = m.getBoundingClientRect();
        cats.images[m.tagName.toLowerCase() + "[" + i + "] " + norm(m.getAttribute("src") ?? m.querySelector("source")?.getAttribute("src") ?? "")] = JSON.stringify({
            // currentSrc is not compared: after the reduced-motion script removes the source it is stale on live
            // for some videos and empty for others (timing), so the source attributes and load state are compared.
            source: [norm(m.querySelector("source")?.getAttribute("src") ?? null), norm(m.querySelector("source")?.getAttribute("data-src") ?? null)],
            networkState: m.tagName === "VIDEO" ? m.networkState : null, readyState: m.tagName === "VIDEO" ? m.readyState : null,
            poster: norm(m.getAttribute("poster")), alt: m.getAttribute("alt"),
            natural: m.tagName === "IMG" ? [m.naturalWidth, m.naturalHeight] : [m.videoWidth, m.videoHeight],
            complete: m.tagName === "IMG" ? m.complete : null, paused: m.tagName === "VIDEO" ? m.paused : null,
            attrs: ["autoplay", "muted", "loop", "playsinline", "controls", "preload", "loading", "aria-hidden", "width", "height"].map((a) => a + "=" + m.getAttribute(a)),
            size: [r1(r.width), r1(r.height)],
        });
    }
    for (const v of document.querySelectorAll("video[poster]")) {
        const url = new URL(v.getAttribute("poster"), location.href).href;
        const res = await fetch(url, { method: "GET", cache: "force-cache" });
        const bytes = (await res.arrayBuffer()).byteLength;
        const probe = await new Promise((done) => { const i = new Image(); i.onload = () => done([i.naturalWidth, i.naturalHeight]); i.onerror = () => done(null); i.src = url; });
        cats.posters[norm(url)] = JSON.stringify({ status: res.status, type: res.headers.get("content-type"), bytes, decoded: probe });
    }

    const link = (a) => [squash(a.textContent), norm(a.getAttribute("href")), a.getAttribute("aria-label"), a.getAttribute("aria-current"), a.getAttribute("target"), a.getAttribute("rel"), a.tabIndex];
    for (const [i, nav] of [...document.querySelectorAll("nav")].entries()) {
        cats.navigation["nav " + (nav.getAttribute("aria-label") ?? i)] = JSON.stringify([...nav.querySelectorAll("a")].map(link));
    }
    cats.navigation["anchor order"] = JSON.stringify([...document.querySelectorAll("[id]")].map((e) => e.id));
    cats.navigation["skip link"] = JSON.stringify(document.querySelector(".skip-link") && link(document.querySelector(".skip-link")));
    for (const sel of ["#menu-toggle", "#mobile-menu", "#menu-close"]) {
        const el = document.querySelector(sel);
        cats.navigation["attributes " + sel] = JSON.stringify(el ? [...el.attributes].map((a) => a.name + "=" + a.value).sort() : null);
    }

    const projects = [...document.querySelectorAll(".project")];
    for (const [i, p] of projects.entries()) {
        cats.cards["card[" + i + "]"] = JSON.stringify({
            title: squash(p.querySelector("h3")?.textContent ?? ""), classes: p.className, row: p.parentElement.className,
            hidden: [p.hidden, p.getAttribute("aria-hidden"), getComputedStyle(p).display === "none"],
            links: [...p.querySelectorAll("a")].map((a) => norm(a.getAttribute("href"))), media: [...p.querySelectorAll(".project-media > *")].map((m) => m.tagName),
        });
    }
    for (const [i, row] of [...document.querySelectorAll(".project-row")].entries()) {
        cats.cards["row[" + i + "]"] = JSON.stringify([row.className, [...row.children].map((c) => squash(c.querySelector("h3")?.textContent ?? ""))]);
    }

    const footer = document.querySelector("footer#contact");
    cats.footer.text = squash(footer.innerText);
    cats.footer.links = JSON.stringify([...footer.querySelectorAll("a")].map(link));
    const cta = document.querySelector(".rail .primary");
    cats.footer["rail CTA at top"] = JSON.stringify(cta && [getComputedStyle(cta).visibility, cta.tabIndex, cta.getAttribute("aria-hidden"), cta.className]);

    const attr = (el, a) => el.getAttribute(a);
    cats.metadata.title = document.title;
    cats.metadata.lang = document.documentElement.lang;
    cats.metadata.meta = JSON.stringify([...document.querySelectorAll("head meta")].map((m) => [attr(m, "name"), attr(m, "property"), attr(m, "charset")?.toLowerCase() ?? null, norm(attr(m, "content"))]).sort());
    cats.metadata.links = JSON.stringify([...document.querySelectorAll("head link[rel]")].map((l) => [attr(l, "rel"), resolve(attr(l, "href")), attr(l, "type"), attr(l, "sizes")]).filter((l) => !/stylesheet|modulepreload|preload/.test(l[0])).sort());
    cats.metadata["jsonld"] = JSON.stringify([...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent.replace(/\s+/g, " ")));
    return cats;
}

// Videos without the reduced-motion emulation: does each one play once it is in view?
async function autoplayState() {
    const out = [];
    for (const [i, v] of [...document.querySelectorAll("video")].entries()) {
        v.scrollIntoView({ block: "center", behavior: "instant" });
        await new Promise((done) => setTimeout(done, 900));
        out.push(["video[" + i + "]", !v.paused]);
    }
    return out;
}

// Pixel code in a blank page: strips -> canvases -> banded diff.
function installPixel() {
    const px = (window.__px = { strips: {}, canvas: {} });
    const load = (b64) => new Promise((done, fail) => { const i = new Image(); i.onload = () => done(i); i.onerror = fail; i.src = "data:image/png;base64," + b64; });
    px.put = (side, index, b64) => ((px.strips[side] ??= [])[index] = b64, true);
    px.stitch = async (side, width, height) => {
        const c = document.createElement("canvas");
        c.width = width; c.height = height;
        const g = c.getContext("2d", { willReadFrequently: true });
        let y = 0;
        for (const b64 of px.strips[side]) {
            const img = await load(b64);
            g.drawImage(img, 0, y);
            y += img.naturalHeight;
        }
        px.canvas[side] = c;
        px.strips[side] = [];
        return { width: c.width, height: c.height, drawn: y };
    };
    px.png = (side) => px.canvas[side].toDataURL("image/png").split(",")[1];
    // a and b are { x, y, w, h } in each side's own canvas; the compared region is the common top-left part.
    px.diff = (a, b, tolerance, wantImage) => {
        const w = Math.min(a.w, b.w);
        const h = Math.min(a.h, b.h);
        const ga = px.canvas.live.getContext("2d", { willReadFrequently: true });
        const gb = px.canvas.build.getContext("2d", { willReadFrequently: true });
        let changed = 0, x0 = w, y0 = h, x1 = -1, y1 = -1;
        const out = wantImage ? document.createElement("canvas") : null;
        const go = out && out.getContext("2d");
        if (out) { out.width = w; out.height = h; }
        for (let y = 0; y < h; y += 400) {
            const bh = Math.min(400, h - y);
            const da = ga.getImageData(a.x, a.y + y, w, bh).data;
            const db = gb.getImageData(b.x, b.y + y, w, bh).data;
            const band = out ? go.createImageData(w, bh) : null;
            for (let i = 0; i < da.length; i += 4) {
                const hit = Math.abs(da[i] - db[i]) > tolerance || Math.abs(da[i + 1] - db[i + 1]) > tolerance || Math.abs(da[i + 2] - db[i + 2]) > tolerance;
                if (hit) {
                    changed++;
                    const p = i / 4;
                    const px_ = p % w, py_ = y + Math.floor(p / w);
                    if (px_ < x0) x0 = px_;
                    if (px_ > x1) x1 = px_;
                    if (py_ < y0) y0 = py_;
                    if (py_ > y1) y1 = py_;
                }
                if (band) {
                    const grey = 255 - Math.round((255 - (db[i] + db[i + 1] + db[i + 2]) / 3) * 0.25);
                    band.data[i] = hit ? 255 : grey; band.data[i + 1] = hit ? 0 : grey; band.data[i + 2] = hit ? 0 : grey; band.data[i + 3] = 255;
                }
            }
            if (band) go.putImageData(band, 0, y);
        }
        return {
            compared: { w, h }, changedPixels: changed, ratio: w * h ? changed / (w * h) : 0,
            bbox: changed ? { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } : null,
            image: out && changed ? out.toDataURL("image/png").split(",")[1] : null,
        };
    };
    return true;
}

// ---------- node side ----------

// manifest.json lists every other file in the folder (flow-parity.json is copied in by hand, see visual-parity.md).
function writeManifest(when) {
    const list = fs
        .readdirSync(OUT)
        .filter((f) => f !== "manifest.json")
        .sort()
        .map((f) => {
            const buf = fs.readFileSync(path.join(OUT, f));
            return { file: f, bytes: buf.length, sha256: createHash("sha256").update(buf).digest("hex"), time: fs.statSync(path.join(OUT, f)).mtime.toISOString() };
        });
    fs.writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify({ date: when, files: list }, null, 2) + "\n");
}
if (process.argv.includes("--manifest-only")) {
    writeManifest(new Date().toISOString());
    process.exit(0);
}

const state = JSON.parse(fs.readFileSync(path.join(ROOT, ".verify", "state.json"), "utf8"));
const SIDES = { live: LIVE, build: state.base };
const page = await connectPage(state);
const call = (fn) => page.run(`(${fn.toString()})()`);
const sha = (buf) => createHash("sha256").update(buf).digest("hex");
const known = fs.existsSync(KNOWN_FILE) ? JSON.parse(fs.readFileSync(KNOWN_FILE, "utf8")) : [];
fs.mkdirSync(OUT, { recursive: true });
const date = new Date().toISOString();
const files = [];
const write = (name, data) => {
    fs.writeFileSync(path.join(OUT, name), data);
    files.push(name);
};

const open = async (side, width, height) => {
    await page.setWidth(width, height);
    await page.navigate(SIDES[side]);
    await page.run(`document.fonts.ready.then(() => true)`);
};
const shotStrips = async (size) => {
    const strips = [];
    for (let y = 0; y < size.h; y += STRIP) {
        const part = await page.send("Page.captureScreenshot", {
            format: "png",
            captureBeyondViewport: true,
            clip: { x: 0, y, width: size.w, height: Math.min(STRIP, size.h - y), scale: 1 },
        });
        strips.push(part.data);
    }
    return strips;
};
const viewportShot = async () => [(await page.send("Page.captureScreenshot", { format: "png" })).data];

// Facts, rects, strips and layout checks of one side at one width.
const capture = async (side, width) => {
    await page.send("Emulation.setEmulatedMedia", { features: REDUCE });
    await open(side, width);
    const prep = await call(prepare);
    const { rects, page: size } = await call(collectRects);
    const facts = await call(collectFacts);
    const strips = await shotStrips(size);
    const layout = await sweepParity(page);
    await page.send("Emulation.setEmulatedMedia", { features: [] });
    await open(side, width);
    await sleep(500);
    const autoplay = await call(autoplayState);
    return { side, width, prep, rects, size, facts, strips, layout, autoplay };
};

// Loads strips of both sides into a blank page and diffs.
const toBlank = async () => {
    await page.navigate("about:blank");
    await call(installPixel);
};
const loadSide = async (side, strips, w, h) => {
    for (const [i, b64] of strips.entries()) await page.run(`window.__px.put(${JSON.stringify(side)}, ${i}, ${JSON.stringify(b64)})`);
    return page.run(`window.__px.stitch(${JSON.stringify(side)}, ${w}, ${h})`);
};
const diffRegion = (a, b, wantImage) => page.run(`window.__px.diff(${JSON.stringify(a)}, ${JSON.stringify(b)}, ${TOLERANCE}, ${wantImage})`);
const pngOf = (side) => page.run(`window.__px.png(${JSON.stringify(side)})`);

// Writes `<stem>-build.png`, and `<stem>-live.png` only when it is not byte-identical to the build image
// (identical PNG bytes mean identical pixels; the shared hash is recorded in pixel-diff.json `identicalImages`).
const identicalImages = [];
const writePair = async (stem) => {
    const live = Buffer.from(await pngOf("live"), "base64");
    const build = Buffer.from(await pngOf("build"), "base64");
    write(`${stem}-build.png`, build);
    if (sha(live) === sha(build)) identicalImages.push({ image: `${stem}-build.png`, liveSha256: sha(live), buildSha256: sha(build) });
    else write(`${stem}-live.png`, live);
};

const out = {
    date,
    live: LIVE,
    build: state.base,
    revision: state.revision,
    fetchedWith: "GET only; one Chrome, one profile, deviceScaleFactor 1; prefers-reduced-motion: reduce for pixels and geometry, none for autoplay",
    tolerance: `${TOLERANCE}/255 per channel`,
    threshold: THRESHOLD,
    rows: [],
    controls: [],
};
const parity = { date, live: LIVE, build: state.base, revision: state.revision, widths: {}, differences: [] };
const unexplained = [];
const SECTIONS = ["topbar", "top", "story", "work", "how-i-work", "toolbelt", "contact", "rail"];

// A difference is "explained" only by an entry in parity-known-differences.json: { id, cause, status }.
// Every difference, explained or not, is listed with status "pending approval" until Kenneth approves it.
const record = (entry) => {
    const hit = known.find((k) => k.category === entry.category && (!k.key || entry.key.startsWith(k.key)) && (!k.width || k.width === entry.width));
    const row = { ...entry, cause: hit?.cause ?? "unexplained", status: hit?.status ?? "pending approval", explained: Boolean(hit) };
    parity.differences.push(row);
    if (!hit) unexplained.push(row);
};

try {
    for (const width of WIDTHS) {
        const live = await capture("live", width);
        const build = await capture("build", width);

        // --- pixels
        await toBlank();
        const [lw, lh] = [live.size.w, live.size.h];
        const [bw, bh] = [build.size.w, build.size.h];
        await loadSide("live", live.strips, lw, lh);
        await loadSide("build", build.strips, bw, bh);
        await writePair(`full-${width}`);
        const clips = [...SECTIONS.map((s) => [s, live.rects[s], build.rects[s]]), ["full", { x: 0, y: 0, w: lw, h: lh }, { x: 0, y: 0, w: bw, h: bh }]];
        for (const [name, a, b] of clips) {
            if (!a && !b) continue;
            if (!a || !b) {
                out.rows.push({ width, section: name, live: a ?? null, build: b ?? null, changedPixels: null, ratio: null, present: { live: Boolean(a), build: Boolean(b) } });
                record({ width, category: "pixels", key: name, live: a ?? "absent", build: b ?? "absent" });
                continue;
            }
            const first = await diffRegion(a, b, false);
            const over = first.ratio > THRESHOLD;
            const d = over ? await diffRegion(a, b, true) : first;
            const row = {
                width, section: name, live: a, build: b, compared: d.compared,
                heightDelta: b.h - a.h, widthDelta: b.w - a.w,
                changedPixels: d.changedPixels, ratio: Number(d.ratio.toFixed(6)), bbox: d.bbox,
                overThreshold: over, diffImage: null,
            };
            if (over && d.image) {
                row.diffImage = `diff-${width}-${name}.png`;
                write(row.diffImage, Buffer.from(d.image, "base64"));
            }
            out.rows.push(row);
            if (over || a.h !== b.h || a.w !== b.w) {
                record({ width, category: "pixels", key: name, live: `${a.w}x${a.h}`, build: `${b.w}x${b.h}`, ratio: row.ratio, changedPixels: row.changedPixels, bbox: row.bbox, diffImage: row.diffImage });
            }
        }

        // Negative control: two different sections of the same size must differ, or a 0% result proves nothing.
        const cA = { x: 0, y: live.rects.top.y, w: Math.min(live.rects.top.w, build.rects.story.w), h: Math.min(live.rects.top.h, build.rects.story.h) };
        const cB = { ...cA, y: build.rects.story.y };
        const control = await diffRegion(cA, cB, false);
        out.controls.push({ width, compared: "live #top vs build #story", changedPixels: control.changedPixels, ratio: Number(control.ratio.toFixed(6)), detects: control.ratio > 0.05 });
        if (control.ratio <= 0.05) record({ width, category: "pixels", key: "negative control", live: "#top", build: "#story", ratio: control.ratio });

        // A 1px shift of the same text-heavy clip must also register (small layout drift is the likely regression).
        const w0 = live.rects.work;
        const shift = await diffRegion({ x: w0.x, y: w0.y, w: w0.w, h: w0.h - 2 }, { x: build.rects.work.x, y: build.rects.work.y + 1, w: w0.w, h: w0.h - 2 }, false);
        out.controls.push({ width, compared: "live #work vs build #work shifted 1px down", changedPixels: shift.changedPixels, ratio: Number(shift.ratio.toFixed(6)), detects: shift.ratio > 0.001 });
        if (shift.ratio <= 0.001) record({ width, category: "pixels", key: "negative control (1px shift)", live: "#work", build: "#work+1px", ratio: shift.ratio });

        // --- values
        const cats = {};
        for (const cat of Object.keys(live.facts)) {
            const keys = [...new Set([...Object.keys(live.facts[cat]), ...Object.keys(build.facts[cat])])];
            const bad = keys.filter((k) => live.facts[cat][k] !== build.facts[cat][k]);
            cats[cat] = { checked: keys.length, same: keys.length - bad.length, differing: bad.length };
            for (const k of bad) record({ width, category: cat, key: k, live: live.facts[cat][k] ?? "absent", build: build.facts[cat][k] ?? "absent" });
        }
        const auto = { live: JSON.stringify(live.autoplay), build: JSON.stringify(build.autoplay) };
        cats.autoplay = { checked: live.autoplay.length, same: auto.live === auto.build ? live.autoplay.length : 0, differing: auto.live === auto.build ? 0 : 1, live: live.autoplay, build: build.autoplay };
        if (auto.live !== auto.build) record({ width, category: "autoplay", key: "videos", live: auto.live, build: auto.build });
        const verdict = (rows) => ({
            positions: rows.length,
            maxOverflow: Math.max(...rows.map((r) => r.overflow)),
            clipped: [...new Set(rows.flatMap((r) => r.clipped.map((c) => JSON.stringify(c))))].map((s) => JSON.parse(s)),
            overlaps: [...new Set(rows.flatMap((r) => r.overlaps.map((o) => JSON.stringify(o))))].map((s) => JSON.parse(s)),
        });
        const layout = { live: verdict(live.layout), build: verdict(build.layout) };
        if (JSON.stringify(layout.live) !== JSON.stringify(layout.build)) record({ width, category: "layout", key: "overflow/clipped/overlaps", live: layout.live, build: layout.build });
        parity.widths[width] = {
            sizes: { live: live.size, build: build.size },
            rects: { live: live.rects, build: build.rects },
            categories: cats,
            samples: {
                fontFaces: JSON.parse(build.facts.fonts.faces),
                fontFamilies: JSON.parse(build.facts.fonts.families),
                posters: Object.fromEntries(Object.entries(build.facts.posters).map(([k, v]) => [k, JSON.parse(v)])),
                cards: Object.entries(build.facts.cards).filter(([k]) => k.startsWith("card")).map(([, v]) => JSON.parse(v).title),
                navigation: Object.fromEntries(Object.entries(build.facts.navigation).filter(([k]) => k.startsWith("nav ")).map(([k, v]) => [k, JSON.parse(v)])),
                footerLinks: JSON.parse(build.facts.footer.links),
                railCta: JSON.parse(build.facts.footer["rail CTA at top"]),
            },
            layout,
        };
        const bad = Object.entries(cats).filter(([, c]) => c.differing).map(([k, c]) => `${k}:${c.differing}`);
        const worst = out.rows.filter((r) => r.width === width && r.ratio != null).sort((a, b) => b.ratio - a.ratio)[0];
        console.log(`${width}: page ${lw}x${lh} live, ${bw}x${bh} build; value diffs ${bad.join(" ") || "none"}; worst clip ${worst?.section} ${(worst?.ratio * 100).toFixed(3)}%`);
    }

    // --- AC3 viewports: short desktop and mobile menu open, live and build, pixels and checks
    parity.viewports = {};
    const states = [];
    for (const width of WIDTHS) if (SHORT_VIEWPORTS[width]) states.push({ kind: "short", w: width, h: SHORT_VIEWPORTS[width] });
    if (WIDTHS.includes(390)) for (const [w, h] of MENU_VIEWPORTS) states.push({ kind: "menu", w, h });
    for (const st of states) {
        const label = `${st.kind}-${st.w}x${st.h}`;
        const shots = {};
        const checks = {};
        for (const side of ["live", "build"]) {
            await page.send("Emulation.setEmulatedMedia", { features: REDUCE });
            await open(side, st.w, st.h);
            if (st.kind === "short") {
                await call(prepare);
                const tops = await page.run(`(() => ({ top: 0, story: Math.round(document.getElementById("story").getBoundingClientRect().top + scrollY), bottom: document.documentElement.scrollHeight - innerHeight }))()`);
                const rows = await sweepParity(page);
                checks[side] = { positions: rows.length, maxOverflow: Math.max(...rows.map((r) => r.overflow)), clipped: rows.flatMap((r) => r.clipped), overlaps: rows.flatMap((r) => r.overlaps.map((o) => ({ at: r.at, ...o }))) };
                for (const [at, y] of Object.entries(tops)) {
                    await page.run(`(async () => { scrollTo({ top: ${y}, behavior: "instant" }); await new Promise((r) => setTimeout(r, 500)); })()`);
                    shots[`${at}-${side}`] = await viewportShot();
                }
                checks[side].rail = await page.run(`(() => {
                    scrollTo({ top: ${tops.story}, behavior: "instant" });
                    const items = [...document.querySelectorAll(".rail a, .rail button")].filter((el) => getComputedStyle(el).visibility !== "hidden" && el.getBoundingClientRect().width > 1);
                    return Math.round(Math.max(...items.map((el) => el.getBoundingClientRect().bottom)));
                })()`);
            } else {
                const m = await measureMenuOpen(page);
                checks[side] = { overflow: m.overflow, dialog: m.dialog, scrollHeight: m.scrollHeight, clientHeight: m.clientHeight, links: m.links, bodyOverflow: m.bodyOverflow, closeInView: m.closeInView, clipped: m.clipped, overlaps: m.overlaps };
                await sleep(400);
                shots[`open-${side}`] = await viewportShot();
            }
        }
        await page.send("Emulation.setEmulatedMedia", { features: [] });
        await toBlank();
        const diffs = {};
        const names = Object.keys(shots).filter((k) => k.endsWith("-live")).map((k) => k.replace(/-live$/, ""));
        for (const name of names) {
            for (const side of ["live", "build"]) await loadSide(side, shots[`${name}-${side}`], st.w, st.h);
            const box = { x: 0, y: 0, w: st.w, h: st.h };
            const first = await diffRegion(box, box, false);
            const over = first.ratio > THRESHOLD;
            const d = over ? await diffRegion(box, box, true) : first;
            const stem = st.kind === "short" ? `short-${st.w}x${st.h}-${name}` : `menu-${st.w}x${st.h}`;
            await writePair(stem);
            diffs[name] = { changedPixels: d.changedPixels, ratio: Number(d.ratio.toFixed(6)), bbox: d.bbox, overThreshold: over, diffImage: null };
            if (over && d.image) {
                diffs[name].diffImage = `diff-${stem}.png`;
                write(diffs[name].diffImage, Buffer.from(d.image, "base64"));
            }
            out.rows.push({ width: st.w, section: `${st.kind}-${st.w}x${st.h}-${name}`, viewport: [st.w, st.h], ...diffs[name] });
            if (over) record({ width: st.w, category: "pixels", key: `${st.kind}-${st.w}x${st.h}-${name}`, live: "viewport", build: "viewport", ratio: diffs[name].ratio, changedPixels: d.changedPixels, bbox: d.bbox, diffImage: diffs[name].diffImage });
        }
        parity.viewports[label] = { checks, pixels: diffs };
        if (JSON.stringify({ ...checks.live, rail: 0 }) !== JSON.stringify({ ...checks.build, rail: 0 }) || checks.live.rail !== checks.build.rail) {
            record({ width: st.w, category: "layout", key: label, live: checks.live, build: checks.build });
        }
        console.log(`${label}: ${Object.entries(diffs).map(([k, v]) => `${k} ${(v.ratio * 100).toFixed(3)}%`).join(", ")}`);
    }
} finally {
    page.close();
}

parity.counts = {
    pixelRows: out.rows.length,
    differences: parity.differences.length,
    unexplained: unexplained.length,
    checkedValues: Object.values(parity.widths).reduce((n, w) => n + Object.values(w.categories).reduce((m, c) => m + c.checked, 0), 0),
};
out.counts = parity.counts;
out.identicalImages = identicalImages;
write("pixel-diff.json", JSON.stringify(out, null, 2) + "\n");
write("parity-live-vs-local.json", JSON.stringify(parity, null, 2) + "\n");

if (BASELINE) {
    // Reproducibility: the same run twice; changed-pixel ratios and page sizes must agree within 0.1%.
    const before = JSON.parse(fs.readFileSync(path.join(BASELINE, "pixel-diff.json"), "utf8"));
    const index = new Map(before.rows.map((r) => [`${r.width}|${r.section}`, r]));
    const rows = out.rows.map((r) => {
        const b = index.get(`${r.width}|${r.section}`);
        return { width: r.width, section: r.section, ratio: r.ratio, baselineRatio: b?.ratio ?? null, delta: b ? Number(Math.abs(r.ratio - b.ratio).toFixed(6)) : null, sizeSame: b ? JSON.stringify(r.live) === JSON.stringify(b.live) && JSON.stringify(r.build) === JSON.stringify(b.build) : null };
    });
    const repro = { date, baseline: before.date, tolerance: 0.001, rows, withinTolerance: rows.every((r) => r.delta != null && r.delta <= 0.001) };
    write("reproducibility.json", JSON.stringify(repro, null, 2) + "\n");
    console.log(`reproducibility: ${repro.withinTolerance ? "within 0.1%" : "OUTSIDE 0.1%"} (${rows.length} rows)`);
}

writeManifest(date);
const manifest = JSON.parse(fs.readFileSync(path.join(OUT, "manifest.json"), "utf8")).files;
console.log(`${out.rows.length} pixel rows, ${parity.counts.checkedValues} values checked, ${parity.counts.differences} differences, ${parity.counts.unexplained} unexplained; ${manifest.length} files, ${(manifest.reduce((n, f) => n + f.bytes, 0) / 1048576).toFixed(1)} MiB`);
process.exit(unexplained.length ? 1 : 0);

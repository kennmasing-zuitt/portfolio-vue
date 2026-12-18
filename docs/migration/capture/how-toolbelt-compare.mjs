#!/usr/bin/env node
// How I work and Toolbelt comparison for PVUE-9. Evidence provenance only: not repo tooling, not run by CI.
// Serves <source>/site read-only on a loopback port, then drives the Chrome that `npm run verify -- up`
// started (read from .verify/state.json) to compare #how-i-work and #toolbelt of the source with the production build:
//   text-diff.json            normalized text, tag/class outline and link list of #how-i-work and #toolbelt, source vs build
//   geometry-live-vs-local.json  box, display, font, color and padding of the listed selectors at 4 widths
// Usage: npm run verify -- up --label <name>
//        node docs/migration/capture/how-toolbelt-compare.mjs [--source ../portfolio-vue-source] [--out <dir>]
// Exit code 1 when any text, outline or geometry value differs (expected differences are listed in the JSON).
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import process from "node:process";
import { URL } from "node:url";
import console from "node:console";
import { execFileSync } from "node:child_process";
import { connectPage, sleep } from "../../../scripts/verify/core.mjs";

const arg = (name, fallback) => {
    const i = process.argv.indexOf(`--${name}`);
    return i > -1 ? process.argv[i + 1] : fallback;
};
const ROOT = path.resolve(import.meta.dirname, "..", "..", "..");
const SOURCE = path.resolve(arg("source", path.join(ROOT, "..", "portfolio-vue-source")));
const OUT = path.resolve(arg("out", path.join(ROOT, "docs/migration/screenshots/pvue-9")));
const WIDTHS = [390, 768, 1024, 1440];
const TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css",
    ".js": "text/javascript",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".woff2": "font/woff2",
    ".pdf": "application/pdf",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
};

// Selectors per section; boxes are measured relative to that section's own top-left corner.
const SELECTORS = {
    "#how-i-work": [
        "#how-i-work",
        ".blueprint-grid",
        ".section-top",
        ".section-top .label",
        ".section-top .meta",
        "h2",
        ".how-statement",
        ".how-statement span",
        ".workflow-desktop",
        ".lane",
        ".lane-name",
        ".workflow-path",
        ".node-shadow",
        ".node",
        ".node-number",
        ".step-label",
        ".step-label tspan",
        ".phase",
        ".phase-sub",
        ".workflow-lane-labels",
        ".workflow-lane-labels span",
        ".workflow-mobile",
        ".mobile-phase",
        ".mobile-step",
        ".step-circle",
        ".step-copy",
        ".step-copy .label",
        ".sr-only",
        ".sr-only li",
        ".workflow-stats",
        ".workflow-stats p",
        ".workflow-stats strong",
        ".workflow-stats .label",
    ],
    "#toolbelt": [
        "#toolbelt",
        "h2",
        ".tool-group",
        ".tool-group h3",
        ".tool-group ul",
        ".tool-group li",
        ".tech-tile",
        ".tech-tile img",
        ".tech-tile img.wordmark",
        ".tool-group li > span",
    ],
};

const serve = () =>
    new Promise((resolve) => {
        const site = path.join(SOURCE, "site");
        const server = http.createServer((req, res) => {
            const url = new URL(req.url, "http://x");
            let file = path.join(site, decodeURIComponent(url.pathname));
            if (file.endsWith(path.sep)) file += "index.html";
            if (!file.startsWith(site) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
                res.writeHead(404).end("not found");
                return;
            }
            res.writeHead(200, {
                "content-type": TYPES[path.extname(file)] ?? "application/octet-stream",
            });
            fs.createReadStream(file).pipe(res);
        });
        server.listen(0, "127.0.0.1", () => resolve(server));
    });

const MEASURE = (sections) => `(() => {
    const squash = (s) => s.replace(/\\s+/g, " ").trim();
    const outline = (el) => {
        const out = [];
        const walk = (node) => {
            if (node.nodeType === 3) {
                if (node.textContent.trim()) out.push("#text");
                return;
            }
            if (node.nodeType !== 1) return;
            out.push(node.tagName.toLowerCase() + (node.id ? "#" + node.id : "") +
                (node.className && typeof node.className === "string" ? "." + node.className.trim().split(/\\s+/).join(".") : ""));
            [...node.childNodes].forEach(walk);
            out.push("/");
        };
        walk(el);
        return out;
    };
    const sections = ${JSON.stringify(sections)};
    const result = { text: {}, chars: {}, outline: {}, geometry: {}, links: {}, media: {} };
    for (const [id, selectors] of Object.entries(sections)) {
        const section = document.querySelector(id);
        const base = section.getBoundingClientRect();
        // Rendered text per width (innerText), and the characters of textContent with all whitespace removed:
        // the source pretty-prints whitespace between elements, Vue's compiler condenses it (layout is the same).
        result.text[id] = squash(section.innerText);
        result.chars[id] = section.textContent.replace(/\\s+/g, "");
        result.outline[id] = outline(section);
        for (const selector of selectors) {
            const found = [...section.querySelectorAll(selector), ...(section.matches(selector) ? [section] : [])];
            if (!found.length) { result.geometry[id + " " + selector] = null; continue; }
            found.forEach((el, i) => {
                const r = el.getBoundingClientRect();
                const s = getComputedStyle(el);
                result.geometry[id + " " + selector + " [" + i + "]"] = {
                    x: Math.round((r.x - base.x) * 10) / 10,
                    y: Math.round((r.y - base.y) * 10) / 10,
                    w: Math.round(r.width * 10) / 10,
                    h: Math.round(r.height * 10) / 10,
                    display: s.display,
                    position: s.position,
                    font: [s.fontFamily, s.fontSize, s.fontWeight, s.lineHeight, s.letterSpacing].join(" | "),
                    color: s.color,
                    background: s.backgroundColor,
                    padding: s.padding,
                    margin: s.margin,
                };
            });
        }
        // [href, aria-label, text] of every link (the published sections have none), and the attributes of every img.
        result.links[id] = [...section.querySelectorAll("a")].map((a) => [
            a.getAttribute("href"), a.getAttribute("aria-label"), a.textContent.trim(),
        ]);
        result.media[id] = [...section.querySelectorAll("img")].map((m) => [
            m.tagName, m.getAttribute("src"), m.getAttribute("width"), m.getAttribute("height"),
            m.getAttribute("alt"), m.getAttribute("loading"), m.getAttribute("class"),
        ]);
    }
    return result;
})()`;

const state = JSON.parse(fs.readFileSync(path.join(ROOT, ".verify", "state.json"), "utf8"));
const server = await serve();
const sourceBase = `http://127.0.0.1:${server.address().port}/`;
const page = await connectPage(state);
const git = (...a) => execFileSync("git", ["-C", SOURCE, ...a], { encoding: "utf8" }).trim();

const measure = async (base, width) => {
    await page.setWidth(width);
    await page.navigate(base);
    await page.run(`document.fonts.ready.then(() => true)`);
    await sleep(500);
    return page.run(MEASURE(SELECTORS));
};

const out = {
    sourceCommit: git("rev-parse", "HEAD"),
    sourceStatus: git("status", "--porcelain") || "clean",
    build: state.base,
    revision: state.revision,
    note: "'source' is portfolio-revamp/site served on loopback (identical to live per docs/migration/reference-snapshot.md); no request is made to kenneth.masings.com.",
    widths: {},
};
const textDiff = { sourceCommit: out.sourceCommit, sections: {} };
let differences = 0;
const rect = (g) => g && { x: g.x, y: g.y, w: g.w, h: g.h };

try {
    for (const width of WIDTHS) {
        const src = await measure(sourceBase, width);
        const app = await measure(state.base, width);
        const rows = [];
        for (const key of Object.keys(src.geometry)) {
            const a = src.geometry[key];
            const b = app.geometry[key];
            const same = JSON.stringify(a) === JSON.stringify(b);
            if (!same) differences++;
            rows.push({ selector: key, same, source: a, build: b });
        }
        out.widths[width] = rows;
        for (const id of Object.keys(SELECTORS)) {
            const textSame = src.text[id] === app.text[id];
            const charsSame = src.chars[id] === app.chars[id];
            const outlineSame = JSON.stringify(src.outline[id]) === JSON.stringify(app.outline[id]);
            const linksSame = JSON.stringify(src.links[id]) === JSON.stringify(app.links[id]);
            const mediaSame = JSON.stringify(src.media[id]) === JSON.stringify(app.media[id]);
            if (!linksSame) differences++;
            if (!mediaSame) differences++;
            if (!textSame) differences++;
            if (!charsSame) differences++;
            if (!outlineSame) differences++;
            textDiff.sections[id] ??= { widths: {} };
            textDiff.sections[id].widths[width] = {
                renderedTextSame: textSame,
                charactersSame: charsSame,
                outlineSame,
                linksSame,
                mediaSame,
                linkCount: src.links[id].length,
                renderedTextLength: src.text[id].length,
                characters: src.chars[id].length,
                outlineLength: src.outline[id].length,
                ...(textSame ? {} : { source: src.text[id], build: app.text[id] }),
                ...(charsSame ? {} : { sourceChars: src.chars[id], buildChars: app.chars[id] }),
                ...(linksSame ? {} : { sourceLinks: src.links[id], buildLinks: app.links[id] }),
                ...(mediaSame ? {} : { sourceMedia: src.media[id], buildMedia: app.media[id] }),
                ...(outlineSame ? {} : { sourceOutline: src.outline[id], buildOutline: app.outline[id] }),
            };
        }
        const bad = rows.filter((r) => !r.same);
        console.log(`${width}: ${rows.length - bad.length}/${rows.length} selectors identical`);
        for (const r of bad) {
            console.log("  DIFF", r.selector, JSON.stringify(rect(r.source)), JSON.stringify(rect(r.build)));
        }
    }
} finally {
    page.close();
    server.close();
}

fs.mkdirSync(OUT, { recursive: true });
out.differences = differences;
fs.writeFileSync(path.join(OUT, "geometry-live-vs-local.json"), JSON.stringify(out, null, 2) + "\n");
fs.writeFileSync(path.join(OUT, "text-diff.json"), JSON.stringify(textDiff, null, 2) + "\n");
console.log(JSON.stringify(textDiff.sections, null, 0));
console.log(`differences: ${differences}`);
process.exit(differences ? 1 : 0);

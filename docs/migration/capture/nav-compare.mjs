#!/usr/bin/env node
// Scroll and CTA comparison for PVUE-11. Evidence provenance only: not repo tooling, not run by CI.
// Serves <source>/site read-only on a loopback port (identical to live per docs/migration/reference-snapshot.md),
// then drives the Chrome that `npm run verify -- up` started (read from .verify/state.json) with the SAME
// measurement code as the `nav` flow (`measureNav` in scripts/verify/project.mjs) against the source and the
// production build, at 390x844 and 1440x900:
//   geometry-live-vs-local.json   hash targets (direct load, location.hash, rail click), aria-current at section
//                                 offsets, and the rail CTA sweep: source value, build value, same or not
//   live-rail-work-1440.png, live-footer-cta-1440.png   the source at the same scroll offsets as the build shots
// Usage: npm run verify -- up --label <name>
//        node docs/migration/capture/nav-compare.mjs [--source ../portfolio-vue-source] [--out <dir>]
// Exit code 1 when any compared value differs.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import process from "node:process";
import { URL } from "node:url";
import console from "node:console";
import { execFileSync } from "node:child_process";
import { connectPage, sleep } from "../../../scripts/verify/core.mjs";
import { measureNav } from "../../../scripts/verify/project.mjs";

const arg = (name, fallback) => {
    const i = process.argv.indexOf(`--${name}`);
    return i > -1 ? process.argv[i + 1] : fallback;
};
const ROOT = path.resolve(import.meta.dirname, "..", "..", "..");
const SOURCE = path.resolve(arg("source", path.join(ROOT, "..", "portfolio-vue-source")));
const OUT = path.resolve(arg("out", path.join(ROOT, "docs/migration/screenshots/pvue-11")));
const WIDTHS = [390, 1440];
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

// The source has no `.verify` app shell, but it has main#main and the same fonts, so the flow's settle works.
const settle = async (page) => {
    await page.until(`document.querySelector("#main")`, "the page to render");
    await page.run(`document.fonts.ready.then(() => true)`);
    await sleep(200);
};

const state = JSON.parse(fs.readFileSync(path.join(ROOT, ".verify", "state.json"), "utf8"));
const server = await serve();
const sourceBase = `http://127.0.0.1:${server.address().port}/`;
const page = await connectPage(state);
const git = (...a) => execFileSync("git", [...a], { encoding: "utf8" }).trim();

// Rows to compare, reduced to what the behavior defines (the measurement also carries the page tops).
const rows = (data) => {
    const out = {};
    for (const method of ["hashLoad", "setHash", "railClick"]) {
        for (const [id, r] of Object.entries(data[method])) {
            out[`${method} #${id}`] = { scrollY: r.scrollY, top: r.tops[id], hash: r.hash };
        }
    }
    for (const r of data.current) {
        out[`current ${r.at}`] = {
            scrollY: r.scrollY,
            current: r.current,
            currentAttributes: r.currentAttributes,
            ctaInline: r.ctaInline,
            ctaTabIndex: r.ctaTabIndex,
        };
    }
    for (const r of data.sweep) {
        out[`sweep ${r.scrollY}`] = {
            ctaInline: r.ctaInline,
            ctaComputed: r.ctaComputed,
            ctaTabIndex: r.ctaTabIndex,
            footerCtaInView: r.footerCtaInView,
            footerCtaTabIndex: r.footerCtaTabIndex,
            focusable: r.focusable,
        };
    }
    out.layout = { pageTops: data.pageTops, maxScroll: data.maxScroll, displayed: data.displayed };
    return out;
};

const out = {
    sourceCommit: git("-C", SOURCE, "rev-parse", "HEAD"),
    sourceStatus: git("-C", SOURCE, "status", "--porcelain") || "clean",
    build: state.base,
    revision: state.revision,
    note: "'source' is portfolio-revamp/site served on loopback (identical to live per docs/migration/reference-snapshot.md); no request is made to kenneth.masings.com.",
    widths: {},
};
let differences = 0;

try {
    for (const width of WIDTHS) {
        await page.setWidth(width);
        const src = rows(await measureNav(page, sourceBase, { settleFn: settle }));
        const app = rows(await measureNav(page, state.base));
        const table = [];
        for (const key of Object.keys(src)) {
            const same = JSON.stringify(src[key]) === JSON.stringify(app[key]);
            if (!same) differences++;
            table.push({ row: key, same, source: src[key], build: app[key] });
        }
        for (const key of Object.keys(app)) {
            if (!(key in src)) {
                differences++;
                table.push({ row: key, same: false, source: null, build: app[key] });
            }
        }
        out.widths[width] = table;
        const bad = table.filter((r) => !r.same);
        console.log(`${width}: ${table.length - bad.length}/${table.length} rows identical`);
        for (const r of bad) {
            console.log("  DIFF", r.row, JSON.stringify(r.source), JSON.stringify(r.build));
        }
    }

    // The source at the offsets of the build shots (1440x900): Work top at 100px, then the page bottom.
    await page.setWidth(1440);
    await page.navigate(sourceBase);
    await settle(page);
    fs.mkdirSync(OUT, { recursive: true });
    const jump = (expr) =>
        page.run(`(async () => {
            const y = ${expr};
            scrollTo({ top: y, behavior: "instant" });
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        })()`);
    await jump(`document.getElementById("work").getBoundingClientRect().top + scrollY - 100`);
    await page.screenshot(path.join(OUT, "live-rail-work-1440.png"));
    await jump(`document.documentElement.scrollHeight - innerHeight`);
    await page.screenshot(path.join(OUT, "live-footer-cta-1440.png"));
} finally {
    page.close();
    server.close();
}

fs.mkdirSync(OUT, { recursive: true });
out.differences = differences;
fs.writeFileSync(path.join(OUT, "geometry-live-vs-local.json"), JSON.stringify(out, null, 2) + "\n");
console.log(`differences: ${differences}`);
process.exit(differences ? 1 : 0);

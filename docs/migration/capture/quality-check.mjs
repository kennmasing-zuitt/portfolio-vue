#!/usr/bin/env node
/* global fetch, AbortSignal, URL */
// Quality proof evidence for PVUE-15. Provenance only: not repo tooling, not run by CI. Built-ins only; it serves nothing.
// Reads the output of `npm run verify -- flow quality --width 390,1440` (flow-quality.json in the output folder),
// then writes next to it:
//   meta.json     head of the build per width vs the head of https://kenneth.masings.com/ (GET, date recorded)
//   links.json    every external link: request status, final URL, date, class; plus the in-page link results
//   a11y.json     keyboard stops, focus shots, dialog, headings, image alts, reduced motion, per width
//   errors.json   page errors, failed local requests, hosts, dist scan, per width
//   focus-*.png, dialog-open-*.png, reduced-motion-work-*.png   copied from the verify evidence folder
//   manifest.json file, bytes, sha256, UTC time of every file in the folder
// Usage: npm run verify -- up --label pvue-15
//        npm run -s verify -- flow quality --width 390,1440 > docs/migration/screenshots/pvue-15/flow-quality.json
//        node docs/migration/capture/quality-check.mjs [--out <dir>] [--live https://kenneth.masings.com] [--evidence <dir>]
//        node docs/migration/capture/quality-check.mjs --manifest-only     rewrite only manifest.json (after the command logs)
// Exit code 1 when a build head field differs from live (other than the equivalent icon paths), or an external link is classified broken.
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import console from "node:console";
import { createHash } from "node:crypto";
import { classifyExternal } from "../../../scripts/verify/project.mjs";

const arg = (name, fallback) => {
    const i = process.argv.indexOf(`--${name}`);
    return i > -1 ? process.argv[i + 1] : fallback;
};
const ROOT = path.resolve(import.meta.dirname, "..", "..", "..");
const OUT = path.resolve(arg("out", path.join(ROOT, "docs/migration/screenshots/pvue-15")));
const LIVE = arg("live", "https://kenneth.masings.com").replace(/\/?$/, "/");
const EVIDENCE = path.resolve(arg("evidence", path.join(ROOT, ".verify/evidence/pvue-15")));
const BROWSER_UA =
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";
const TIMEOUT = 15000;
const date = new Date().toISOString();

const write = (name, value) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(value, null, 2) + "\n");
// ---------- manifest ----------

function writeManifest() {
    const files = fs
        .readdirSync(OUT)
        .filter((n) => n !== "manifest.json")
        .sort()
        .map((file) => {
            const buf = fs.readFileSync(path.join(OUT, file));
            return {
                file,
                bytes: buf.length,
                sha256: createHash("sha256").update(buf).digest("hex"),
                time: fs.statSync(path.join(OUT, file)).mtime.toISOString(),
            };
        });
    write("manifest.json", { date: new Date().toISOString(), files });
    return files;
}

if (process.argv.includes("--manifest-only")) {
    const files = writeManifest();
    console.log(`manifest: ${files.length} files`);
    process.exit(0);
}

const flow = JSON.parse(fs.readFileSync(path.join(OUT, "flow-quality.json"), "utf8"));
if (!flow.results?.length) throw new Error("flow-quality.json has no results; run the quality flow first.");

// ---------- head of a page, parsed from raw HTML ----------

const decode = (v) => v.replaceAll("&amp;", "&").replaceAll("&quot;", '"').replaceAll("&#39;", "'");
function attrsOf(tag) {
    const out = {};
    for (const m of tag.matchAll(/([\w:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g)) out[m[1]] = decode(m[3] ?? m[4]);
    return out;
}
function headOf(html) {
    const head = html.slice(0, html.search(/<\/head>/i) > 0 ? html.search(/<\/head>/i) : html.length);
    const tags = [...head.matchAll(/<(meta|link)\b[^>]*>/gi)].map((m) => ({ tag: m[1].toLowerCase(), ...attrsOf(m[0]) }));
    const meta = (key, value) => tags.find((t) => t.tag === "meta" && t[key] === value)?.content ?? null;
    const link = (rel) => tags.find((t) => t.tag === "link" && t.rel === rel);
    return {
        lang: /<html[^>]*\blang="([^"]*)"/i.exec(html)?.[1] ?? null,
        title: decode(/<title>([\s\S]*?)<\/title>/i.exec(head)?.[1] ?? "").trim() || null,
        description: meta("name", "description"),
        canonical: link("canonical")?.href ?? null,
        ogType: meta("property", "og:type"),
        ogTitle: meta("property", "og:title"),
        ogDescription: meta("property", "og:description"),
        ogUrl: meta("property", "og:url"),
        ogImage: meta("property", "og:image"),
        twitterCard: meta("name", "twitter:card"),
        themeColor: meta("name", "theme-color"),
        icon: link("icon")?.href ?? null,
        iconType: link("icon")?.type ?? null,
        appleTouchIcon: link("apple-touch-icon")?.href ?? null,
        metaNames: tags.filter((t) => t.tag === "meta" && (t.name || t.property)).map((t) => t.name ?? t.property),
    };
}

async function request(url, { method = "GET", ua = null } = {}) {
    const started = Date.now();
    try {
        const res = await fetch(url, {
            method,
            redirect: "follow",
            signal: AbortSignal.timeout(TIMEOUT),
            headers: ua ? { "user-agent": ua, accept: "text/html,*/*" } : { accept: "text/html,*/*" },
        });
        if (method === "GET") await res.arrayBuffer();
        return {
            method,
            ua: ua ? "browser" : "node",
            status: res.status,
            finalUrl: res.url,
            server: res.headers.get("server"),
            ms: Date.now() - started,
        };
    } catch (err) {
        const timedOut = err?.name === "TimeoutError" || err?.name === "AbortError";
        return { method, ua: ua ? "browser" : "node", status: null, error: String(err?.cause?.code ?? err?.message ?? err), timedOut, ms: Date.now() - started };
    }
}

// ---------- A: metadata, build vs live ----------

const liveRes = await fetch(LIVE, { headers: { accept: "text/html" } });
const liveHtml = await liveRes.text();
const live = headOf(liveHtml);
const FIELDS = Object.keys(live).filter((k) => k !== "metaNames");
const meta = { date, liveUrl: LIVE, liveStatus: liveRes.status, live, widths: {}, differences: [] };
for (const r of flow.results) {
    const build = r.data.meta.head;
    // icon and apple-touch-icon: live writes "favicon.svg", index.html writes "/favicon.svg"; both resolve to the
    // same URL at the site root, so that is listed as an equivalent difference and does not fail the run.
    const resolves = (v) => (v ? new URL(v, LIVE).href : null);
    const rows = FIELDS.map((field) => {
        const same = (build[field] ?? null) === (live[field] ?? null);
        const equivalent = !same && ["icon", "appleTouchIcon"].includes(field) && resolves(build[field]) === resolves(live[field]);
        return { field, build: build[field] ?? null, live: live[field] ?? null, same, equivalent };
    });
    const names = { build: [...build.metaNames].sort(), live: [...live.metaNames].sort() };
    meta.widths[r.width] = { ok: r.data.meta.checks.every((c) => c.ok), ogImage: r.data.meta.ogImage, rows, metaNames: names, sameMetaNames: JSON.stringify(names.build) === JSON.stringify(names.live) };
    for (const row of rows.filter((x) => !x.same)) meta.differences.push({ width: r.width, ...row });
    if (!meta.widths[r.width].sameMetaNames) meta.differences.push({ width: r.width, field: "metaNames", build: names.build, live: names.live });
}
write("meta.json", meta);

// ---------- B: external links ----------

const anchors = flow.results[0].data.links.anchors;
const liveLinks = new Set([...liveHtml.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)].map((m) => decode(m[1])));
const external = [...new Set(anchors.filter((a) => /^https?:/i.test(a.href)).map((a) => a.href))];
const rows = [];
for (const href of external) {
    const attempts = [];
    let result = await request(href, { method: "HEAD" });
    attempts.push(result);
    let verdict = classifyExternal(result);
    if (verdict !== "ok") {
        result = await request(href, { method: "GET" });
        attempts.push(result);
        verdict = classifyExternal(result);
    }
    if (verdict !== "ok") {
        // A block or "not found" for a script says little: ask again like a browser, twice.
        for (let i = 0; i < 2 && verdict !== "ok"; i++) {
            result = await request(href, { method: "GET", ua: BROWSER_UA });
            attempts.push(result);
            verdict = classifyExternal(result);
        }
    }
    const onLive = liveLinks.has(href);
    let label = verdict;
    if (verdict === "blocked-needs-check") label = onLive ? "blocked-by-service" : "needs-manual-check";
    if (verdict === "broken" && onLive) label = "broken-same-as-live";
    rows.push({ href, class: label, status: result.status, finalUrl: result.finalUrl ?? null, linkedOnLive: onLive, date: new Date().toISOString(), attempts });
    console.log(`${label.padEnd(20)} ${String(result.status ?? result.error).padEnd(6)} ${href}`);
}
const pages = flow.results.map((r) => {
    const d = r.data.links;
    return {
        width: r.width,
        anchors: d.anchors.length,
        differencesFromLiveTable: d.differences,
        sectionLinkClicks: d.clicks,
        files: d.files,
        images: d.media.images.length,
        imageProblems: d.media.images.filter((i) => i.status !== 200 || (i.rendered && i.width === 0)).length,
        videos: d.media.videos,
    };
});
const links = {
    date,
    mailto: [...new Set(anchors.filter((a) => a.href.startsWith("mailto:")).map((a) => a.href))],
    external: rows,
    counts: rows.reduce((n, r) => ({ ...n, [r.class]: (n[r.class] ?? 0) + 1 }), {}),
    pages,
};
write("links.json", links);

// ---------- C, D: accessibility and errors ----------

write("a11y.json", { date, widths: Object.fromEntries(flow.results.map((r) => [r.width, r.data.a11y])) });
write("errors.json", { date, widths: Object.fromEntries(flow.results.map((r) => [r.width, r.data.errors])) });

// ---------- screenshots from the verify evidence folder ----------

const copied = [];
if (fs.existsSync(EVIDENCE)) {
    for (const f of fs.readdirSync(EVIDENCE).filter((n) => /^(focus-.*|dialog-open|reduced-motion-work)-\d+\.png$/.test(n))) {
        fs.copyFileSync(path.join(EVIDENCE, f), path.join(OUT, f));
        copied.push(f);
    }
}

const files = writeManifest();
const real = meta.differences.filter((d) => !d.equivalent);
const broken = rows.filter((r) => r.class === "broken" || r.class === "broken-same-as-live" || r.class === "needs-manual-check");
console.log(`${meta.differences.length} head differences from live (${real.length} not equivalent); ${rows.length} external links ${JSON.stringify(links.counts)}; ${copied.length} screenshots; ${files.length} files`);
process.exit(real.length || broken.length ? 1 : 0);

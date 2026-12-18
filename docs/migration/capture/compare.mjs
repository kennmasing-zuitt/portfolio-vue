#!/usr/bin/env node
/* global fetch */
// Live-vs-source comparison for PVUE-2. Evidence provenance only: not repo tooling, not run by CI.
// Fetches every file under <source>/site from the live origin and compares byte size and sha256.
// Usage: node docs/migration/capture/compare.mjs [--source <portfolio-revamp clone>] [--live https://kenneth.masings.com]
//        [--out docs/migration/capture/live-vs-source.json]
// Exit code 1 when any file differs or is not HTTP 200.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import console from "node:console";
import { Buffer } from "node:buffer";

const arg = (name, fallback) => {
    const i = process.argv.indexOf(`--${name}`);
    return i > -1 ? process.argv[i + 1] : fallback;
};
const SOURCE = path.resolve(arg("source", "../portfolio-vue-source"));
const LIVE = arg("live", "https://kenneth.masings.com").replace(/\/$/, "");
const OUT = path.resolve(arg("out", "docs/migration/capture/live-vs-source.json"));
const sha = (buf) => createHash("sha256").update(buf).digest("hex");
const git = (...a) => execFileSync("git", ["-C", SOURCE, ...a], { encoding: "utf8" }).trim();

const walk = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const p = path.join(dir, e.name);
        return e.isDirectory() ? walk(p) : [p];
    });

const siteDir = path.join(SOURCE, "site");
const files = walk(siteDir)
    .map((p) => path.relative(siteDir, p).split(path.sep).join("/"))
    .sort();

const rows = [];
for (const f of files) {
    const src = fs.readFileSync(path.join(siteDir, f));
    const url = f === "index.html" ? `${LIVE}/` : `${LIVE}/${f}`;
    const res = await fetch(url);
    const live = Buffer.from(await res.arrayBuffer());
    rows.push({
        path: f,
        url,
        http: res.status,
        liveBytes: live.length,
        sourceBytes: src.length,
        liveSha256: sha(live),
        sourceSha256: sha(src),
        match: res.status === 200 && sha(live) === sha(src),
    });
}

const result = {
    capturedUtc: new Date().toISOString(),
    live: LIVE,
    source: {
        remote: git("remote", "get-url", "origin"),
        branch: git("rev-parse", "--abbrev-ref", "HEAD"),
        head: git("rev-parse", "HEAD"),
        originMain: git("rev-parse", "origin/main"),
        commitDate: git("log", "-1", "--format=%cI"),
        subject: git("log", "-1", "--format=%s"),
        porcelain: git("status", "--porcelain"),
    },
    fileCount: rows.length,
    matching: rows.filter((r) => r.match).length,
    differing: rows.filter((r) => !r.match).map((r) => r.path),
    files: rows,
};
fs.writeFileSync(OUT, JSON.stringify(result, null, 2) + "\n");
console.log(
    `${result.matching}/${result.fileCount} files identical (live vs source ${result.source.head.slice(0, 7)}); differing: ${result.differing.join(", ") || "none"}`,
);
process.exit(result.differing.length ? 1 : 0);

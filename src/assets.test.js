import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");
const snapshot = JSON.parse(
    readFileSync(join(root, "docs", "migration", "reference-snapshot.json"), "utf8"),
);

// Live files that do not belong in public/: the two stylesheets live in src/styles/, the page is
// index.html, behavior is PVUE-11, and CNAME is deployment.
const NOT_PUBLIC = new Set([
    "CNAME",
    "index.html",
    "assets/js/site.js",
    "assets/css/site.css",
    "assets/css/tokens.css",
]);
const expected = snapshot.files.filter((f) => !NOT_PUBLIC.has(f.path));

const sha256 = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");

function walk(dir) {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const path = join(dir, entry.name);
        return entry.isDirectory() ? walk(path) : [path];
    });
}

describe("static assets", () => {
    it("expects 49 public files from the PVUE-2 snapshot", () => {
        expect(snapshot.files).toHaveLength(54);
        expect(expected).toHaveLength(49);
    });

    it("keeps every live asset at its live path with identical bytes", () => {
        for (const f of expected) {
            const file = join(root, "public", f.path);
            expect(existsSync(file), f.path).toBe(true);
            expect(sha256(file), f.path).toBe(f.liveSha256);
        }
    });

    it("has nothing in public/ outside the live inventory", () => {
        const known = new Set(expected.map((f) => f.path));
        const found = walk(join(root, "public")).map((f) =>
            relative(join(root, "public"), f).split("\\").join("/"),
        );
        expect(found.filter((p) => !known.has(p))).toEqual([]);
        expect(found).toHaveLength(known.size);
    });

    it("has the five video and poster pairs, résumé, favicon and touch icon", () => {
        const media = join(root, "public", "assets", "media");
        const videos = readdirSync(media).filter((n) => n.endsWith(".mp4"));
        expect(videos).toHaveLength(5);
        for (const video of videos) {
            const poster = video.replace(/\.mp4$/, "-poster.jpg");
            expect(existsSync(join(media, poster)), poster).toBe(true);
        }
        for (const name of ["cv.pdf", "favicon.svg", "apple-touch-icon.png"]) {
            expect(existsSync(join(root, "public", name)), name).toBe(true);
        }
    });

    it("does not carry deployment files", () => {
        expect(existsSync(join(root, "public", "CNAME"))).toBe(false);
        expect(existsSync(join(root, "CNAME"))).toBe(false);
        const workflows = join(root, ".github", "workflows");
        const names = existsSync(workflows) ? readdirSync(workflows) : [];
        expect(names.filter((n) => /pages|deploy|release/i.test(n))).toEqual([]);
    });
});

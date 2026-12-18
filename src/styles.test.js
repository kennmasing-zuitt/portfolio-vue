import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const snapshot = JSON.parse(read("docs", "migration", "reference-snapshot.json"));
const live = (path) => snapshot.files.find((f) => f.path === path).liveSha256;

const tokens = read("src", "styles", "tokens.css");
const site = read("src", "styles", "site.css");

describe("tokens.css", () => {
    it("is byte-identical to the live file", () => {
        expect(sha256(tokens)).toBe(live("assets/css/tokens.css"));
    });

    it("has 90 custom properties: 70 root, 10 deep, 10 mid", () => {
        const block = (selector) => {
            const start = tokens.indexOf(`${selector} {`);
            return tokens.slice(start, tokens.indexOf("}", start));
        };
        const count = (css) => (css.match(/^\s*--[\w-]+:/gm) ?? []).length;
        expect(count(block(":root"))).toBe(70);
        expect(count(block(".mode-deep"))).toBe(10);
        expect(count(block(".mode-mid"))).toBe(10);
        expect(count(tokens)).toBe(90);
    });

    it("keeps the weights 400, 600 and 700", () => {
        const weights = new Set(
            [...tokens.matchAll(/--font-weight-[\w-]+:\s*(\d+)/g)].map((m) => m[1]),
        );
        expect([...weights].sort()).toEqual(["400", "600", "700"]);
    });
});

describe("site.css", () => {
    it("differs from the live file only in the two chibi url() paths", () => {
        const restored = site.replaceAll("/assets/media/kenneth-chibi", "../media/kenneth-chibi");
        expect(sha256(restored)).toBe(live("assets/css/site.css"));
        expect(site.match(/\/assets\/media\/kenneth-chibi/g)).toHaveLength(2);
    });

    it("keeps all 20 media blocks", () => {
        expect(site.match(/@media/g)).toHaveLength(20);
    });
});

describe("stylesheets and page head", () => {
    it("have no framework, @import or absolute URL", () => {
        for (const css of [tokens, site]) {
            expect(css).not.toMatch(/bootstrap/i);
            expect(css).not.toContain("@import");
            expect(css).not.toMatch(/https?:\/\//);
        }
    });

    it("only reference files that exist in public/", () => {
        const urls = [...site.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)].map((m) => m[1]);
        expect(urls.length).toBeGreaterThan(0);
        for (const url of urls) {
            if (url.startsWith("data:") || url.startsWith("#")) continue;
            expect(url.startsWith("/"), url).toBe(true);
            expect(existsSync(join(root, "public", url)), url).toBe(true);
        }
    });

    it("imports tokens before site, once, from main.js", () => {
        const main = read("src", "main.js");
        const t = main.indexOf('import "./styles/tokens.css"');
        const s = main.indexOf('import "./styles/site.css"');
        expect(t).toBeGreaterThan(-1);
        expect(s).toBeGreaterThan(t);
        expect(main.match(/\.css"/g)).toHaveLength(2);
    });

    it("keeps the live Google Fonts link and local icons in index.html", () => {
        const html = read("index.html");
        expect(html).toContain('<link rel="preconnect" href="https://fonts.googleapis.com" />');
        expect(html).toContain(
            '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
        );
        expect(html).toContain(
            "https://fonts.googleapis.com/css2?family=Gloock&family=Instrument+Sans:wght@400;600;700&family=JetBrains+Mono:wght@400&family=Silkscreen&display=swap",
        );
        expect(html).toContain('rel="icon" href="/favicon.svg"');
        expect(html).toContain('rel="apple-touch-icon" href="/apple-touch-icon.png"');
    });

    it("loads no page resource from the old site (metadata URLs excepted)", () => {
        const html = read("index.html");
        const lines = html.split("\n").filter((l) => l.includes("kenneth.masings.com"));
        for (const line of lines) {
            expect(line).toMatch(/rel="canonical"|property="og:url"|property="og:image"/);
        }
        expect(html).not.toMatch(/(src|poster)="https?:\/\/kenneth/);
    });
});

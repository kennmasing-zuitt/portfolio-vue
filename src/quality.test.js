import { createHash } from "node:crypto";
import {
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    readdirSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
    ANCHORS,
    EXPECTED_META,
    FONT_HOSTS,
    checkMeta,
    classifyExternal,
    compareLinks,
    headingOutline,
    judgeRequests,
    parseExpectedLinks,
    scanDist,
} from "../scripts/verify/project.mjs";

// PVUE-15: the pure helpers of the `quality` flow, and the committed evidence in docs/migration/screenshots/pvue-15.
// Nothing here renders or touches the network; re-run the flow and quality-check.mjs to refresh the evidence.
const root = resolve(import.meta.dirname, "..");
const evidence = join(root, "docs", "migration", "screenshots", "pvue-15");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");
const json = (name) => JSON.parse(readFileSync(join(evidence, name), "utf8"));
const failing = (checks) => checks.filter((c) => !c.ok).map((c) => c.check);
const WIDTHS = ["390", "1440"];

const liveHead = () => ({
    ...EXPECTED_META,
    iconType: "image/svg+xml",
    headUrls: [
        EXPECTED_META.canonical,
        EXPECTED_META.ogUrl,
        EXPECTED_META.ogImage,
        "https://fonts.googleapis.com",
        "https://fonts.gstatic.com",
        "https://fonts.googleapis.com/css2?family=Gloock&display=swap",
    ],
});

describe("checkMeta", () => {
    it("accepts the live head values", () => {
        expect(failing(checkMeta(liveHead()))).toEqual([]);
    });

    it("keeps the values in index.html equal to the live ones in assets-inventory.md", () => {
        const doc = read("docs", "migration", "assets-inventory.md");
        for (const key of [
            "title",
            "description",
            "ogDescription",
            "canonical",
            "ogImage",
            "ogUrl",
        ]) {
            expect(doc, key).toContain(EXPECTED_META[key]);
        }
        const html = read("index.html");
        expect(html).toContain(`href="${EXPECTED_META.canonical}"`);
        expect(html).toContain(`content="${EXPECTED_META.ogImage}"`);
        expect(html).toContain(EXPECTED_META.description);
    });

    it("rejects a wrong title", () => {
        expect(failing(checkMeta({ ...liveHead(), title: "Portfolio" })).join()).toContain("title");
    });

    it("rejects a missing canonical", () => {
        expect(failing(checkMeta({ ...liveHead(), canonical: null })).length).toBeGreaterThan(0);
    });

    it("rejects a canonical that is not https://kenneth.masings.com/", () => {
        for (const canonical of [
            "https://kenneth.masings.com",
            "https://example.com/",
            "http://kenneth.masings.com/",
        ]) {
            expect(
                failing(checkMeta({ ...liveHead(), canonical })).length,
                canonical,
            ).toBeGreaterThan(0);
        }
    });

    it("rejects an og:image on another host", () => {
        const ogImage = "https://cdn.example.com/assets/media/og-image.jpg";
        const head = { ...liveHead(), ogImage, headUrls: [ogImage] };
        expect(failing(checkMeta(head)).join()).toMatch(/ogImage/);
    });

    it("rejects localhost, *.pages.dev and github.io URLs in the head", () => {
        for (const url of [
            "http://localhost:5173/",
            "http://127.0.0.1:4173/assets/media/og-image.jpg",
            "https://portfolio.pages.dev/",
            "https://kennmasing-zuitt.github.io/portfolio-vue/",
        ]) {
            const head = { ...liveHead(), headUrls: [...liveHead().headUrls, url] };
            expect(failing(checkMeta(head)).join(), url).toContain("every absolute URL");
        }
    });

    it("allows only the Google font services besides the live host", () => {
        expect(FONT_HOSTS).toEqual(["fonts.googleapis.com", "fonts.gstatic.com"]);
    });
});

describe("classifyExternal", () => {
    it("maps 2xx and 3xx to ok", () => {
        for (const status of [200, 204, 301, 302, 399]) {
            expect(classifyExternal({ status })).toBe("ok");
        }
    });

    it("maps a block, rate limit, timeout or error to blocked-needs-check, never broken", () => {
        for (const status of [401, 403, 405, 429, 999, 500, 503]) {
            expect(classifyExternal({ status }), String(status)).toBe("blocked-needs-check");
        }
        expect(classifyExternal({ timedOut: true })).toBe("blocked-needs-check");
        expect(classifyExternal({ error: "ENOTFOUND" })).toBe("blocked-needs-check");
        expect(classifyExternal({})).toBe("blocked-needs-check");
    });

    it("maps 404 and 410 to broken", () => {
        expect(classifyExternal({ status: 404 })).toBe("broken");
        expect(classifyExternal({ status: 410 })).toBe("broken");
    });
});

describe("headingOutline", () => {
    const h = (...levels) => levels.map((level, i) => ({ level, text: `heading ${i}` }));

    it("accepts one h1 and no skipped level", () => {
        expect(headingOutline(h(1, 2, 3, 3, 2, 3, 4, 2)).ok).toBe(true);
    });

    it("flags a missing h1", () => {
        expect(headingOutline(h(2, 3)).problems.join()).toContain("no h1");
    });

    it("flags two h1", () => {
        expect(headingOutline(h(1, 2, 1)).problems.join()).toContain("2 h1");
    });

    it("flags a skipped level", () => {
        expect(headingOutline(h(1, 2, 4)).problems.join()).toContain("h2 is followed by h4");
        expect(headingOutline(h(1, 3)).ok).toBe(false);
    });

    it("flags a first heading that is not h1", () => {
        expect(headingOutline(h(2, 1)).problems.join()).toContain("first heading");
    });
});

describe("link table", () => {
    const expected = parseExpectedLinks(read("docs", "migration", "content-inventory.md"));

    it("parses the 50 anchors of the live page from content-inventory.md", () => {
        expect(expected).toHaveLength(50);
        expect(expected.filter((r) => r.target === "_blank")).toHaveLength(26);
        expect(expected.filter((r) => r.href.startsWith("mailto:"))).toHaveLength(3);
        expect(expected.filter((r) => r.href === "cv.pdf")).toHaveLength(5);
        for (const id of ANCHORS)
            expect(
                expected.some((r) => r.href === `#${id}`),
                id,
            ).toBe(true);
    });

    it("compareLinks accepts the same table and reports a changed href, target, rel and count", () => {
        expect(compareLinks(expected, expected)).toEqual([]);
        const copy = (patch) => expected.map((r, i) => (i === 8 ? { ...r, ...patch } : r));
        expect(compareLinks(copy({ href: "cv-new.pdf" }), expected).join()).toContain("href");
        expect(compareLinks(copy({ target: null }), expected).join()).toContain("target");
        expect(compareLinks(copy({ rel: null }), expected).join()).toContain("rel");
        expect(compareLinks(expected.slice(1), expected).join()).toContain("49 links");
    });
});

describe("judgeRequests", () => {
    const origin = "http://127.0.0.1:4173";
    const ok = { url: `${origin}/assets/a.js`, status: 200, failed: null };

    it("passes local 200 and 206 and the font hosts", () => {
        const v = judgeRequests(
            [
                ok,
                { url: `${origin}/v.mp4`, status: 206, failed: null },
                { url: "https://fonts.gstatic.com/x.woff2", status: 200, failed: null },
            ],
            origin,
        );
        expect(v.failed).toEqual([]);
        expect(v.stray).toEqual([]);
    });

    it("reports a local 404, a local network failure and a stray host", () => {
        const v = judgeRequests(
            [
                ok,
                { url: `${origin}/missing.png`, status: 404, failed: null },
                { url: `${origin}/b.js`, status: null, failed: "net::ERR_CONNECTION_RESET" },
                { url: "https://kenneth.masings.com/assets/x.png", status: 200, failed: null },
            ],
            origin,
        );
        expect(v.failed).toHaveLength(2);
        expect(v.stray).toEqual(["kenneth.masings.com"]);
    });

    it("does not count a request canceled by a navigation as a failure", () => {
        const v = judgeRequests(
            [{ url: `${origin}/v.mp4`, status: null, failed: "canceled: net::ERR_ABORTED" }],
            origin,
        );
        expect(v.failed).toEqual([]);
        expect(v.canceled).toHaveLength(1);
    });
});

describe("scanDist", () => {
    const make = (extra) => {
        const dir = mkdtempSync(join(tmpdir(), "quality-"));
        for (const [file, text] of Object.entries({
            "public/cv.pdf": "pdf",
            "dist/cv.pdf": "pdf",
            "dist/index.html": "<html></html>",
            "dist/assets/index-abc123.js": "console.log(1)",
            ...extra,
        })) {
            mkdirSync(join(dir, file, ".."), { recursive: true });
            writeFileSync(join(dir, file), text);
        }
        return dir;
    };

    it("accepts index.html, the hashed bundle and public copies", () => {
        const scan = scanDist(make({}));
        expect(scan.unexpected).toEqual([]);
        expect(scan.starter).toEqual([]);
    });

    it("reports an extra page and starter text", () => {
        const scan = scanDist(
            make({ "dist/about.html": "<html></html>", "dist/assets/index-zzz.js": "Add One" }),
        );
        expect(scan.unexpected).toEqual(["about.html"]);
        expect(scan.starter).toEqual(["assets/index-zzz.js"]);
    });

    it("does not treat the published Bootstrap tech chips as starter text", () => {
        const scan = scanDist(
            make({ "dist/assets/index-abc123.js": 'chips:["HTML","Bootstrap 5"]' }),
        );
        expect(scan.starter).toEqual([]);
    });
});

describe("source hygiene", () => {
    it("index.html has no localhost, preview host or starter text", () => {
        expect(read("index.html")).not.toMatch(
            /localhost|127\.0\.0\.1|pages\.dev|github\.io|Hello Vue|Add One/,
        );
    });

    it("has exactly one workflow, ci.yml, and no CNAME or base path", () => {
        expect(readdirSync(join(root, ".github", "workflows"))).toEqual(["ci.yml"]);
        expect(existsSync(join(root, "CNAME"))).toBe(false);
        expect(existsSync(join(root, "public", "CNAME"))).toBe(false);
        expect(read("vite.config.js")).not.toMatch(/\bbase\s*:/);
    });
});

describe("committed evidence (pvue-15)", () => {
    const LOGS = ["npm-ci.txt", "lint.txt", "format-check.txt", "test.txt", "build.txt"];
    const doc = read("docs", "migration", "quality-proof.md");

    it("quality-proof.md names every acceptance criterion and the known gaps", () => {
        for (const id of ["AC1", "AC2", "AC3", "AC4", "AC5", "AC6"]) expect(doc, id).toContain(id);
        expect(doc).toMatch(/^## Known gaps/m);
        expect(doc).toMatch(/^## Re-running/m);
    });

    it("quality-proof.md links only to evidence files that exist", () => {
        const links = [...doc.matchAll(/screenshots\/pvue-15\/([\w.\-/]+\.(?:png|json|txt))/g)].map(
            (m) => m[1],
        );
        expect(links.length).toBeGreaterThan(0);
        for (const file of links) expect(existsSync(join(evidence, file)), file).toBe(true);
    });

    it("has a log for each of the five commands; the four others record exit 0", () => {
        for (const name of LOGS) expect(existsSync(join(evidence, name)), name).toBe(true);
        // test.txt is written by the run that reads this file, so its own exit code is checked by the PR run, not here.
        for (const name of LOGS.filter((n) => n !== "test.txt")) {
            expect(readFileSync(join(evidence, name), "utf8").trimEnd(), name).toMatch(/exit=0$/);
        }
    });

    it("manifest matches the files on disk (bytes and sha256; the command logs are rewritten by each run)", () => {
        const manifest = json("manifest.json");
        const onDisk = readdirSync(evidence).filter((f) => f !== "manifest.json");
        expect(manifest.files.map((f) => f.file).sort()).toEqual(onDisk.sort());
        for (const f of manifest.files.filter((x) => !LOGS.includes(x.file))) {
            const bytes = readFileSync(join(evidence, f.file));
            expect(bytes.length, `${f.file} bytes`).toBe(f.bytes);
            expect(createHash("sha256").update(bytes).digest("hex"), `${f.file} sha256`).toBe(
                f.sha256,
            );
        }
    });

    it("every flow and the fit and doctor outputs report ok", () => {
        for (const name of [
            "doctor",
            "fit-wide",
            "flow-quality",
            "flow-dialog-media",
            "flow-assets",
            "flow-unknown-url",
            "flow-anchors",
        ]) {
            expect(json(`${name}.json`).ok, name).toBe(true);
        }
        for (const r of json("flow-quality.json").results) {
            expect(
                r.steps.filter((s) => !s.ok),
                `quality at ${r.width}`,
            ).toEqual([]);
        }
    });

    it("links.json has no broken row and every blocked row was re-checked, not guessed", () => {
        const links = json("links.json");
        expect(links.external.length).toBeGreaterThan(0);
        for (const row of links.external) {
            expect(["ok", "blocked-by-service"], row.href).toContain(row.class);
            if (row.class === "blocked-by-service") {
                expect(row.linkedOnLive, row.href).toBe(true);
                expect(row.attempts.length, row.href).toBeGreaterThanOrEqual(3);
                expect(
                    row.attempts.some((a) => a.ua === "browser"),
                    row.href,
                ).toBe(true);
            }
        }
        for (const page of links.pages) {
            expect(page.differencesFromLiveTable).toEqual([]);
            expect(page.imageProblems).toBe(0);
            expect(page.files.cv.status).toBe(200);
        }
    });

    it("meta.json differs from the live head only by equivalent icon paths", () => {
        const meta = json("meta.json");
        expect(meta.liveStatus).toBe(200);
        for (const d of meta.differences) expect(d.equivalent, d.field).toBe(true);
        for (const width of WIDTHS) {
            expect(meta.widths[width].ok).toBe(true);
            expect(meta.widths[width].ogImage.size).toEqual([1200, 630]);
        }
    });

    it("errors.json has zero page errors, failed local requests, stray hosts and starter files", () => {
        const errors = json("errors.json");
        for (const width of WIDTHS) {
            const e = errors.widths[width];
            expect(e.pageErrors, width).toEqual([]);
            expect(e.failedLocal, width).toEqual([]);
            expect(e.strayHosts, width).toEqual([]);
            expect(e.externalFailed, width).toEqual([]);
            expect(e.dist.unexpected, width).toEqual([]);
            expect(e.dist.starter, width).toEqual([]);
            expect(e.requests, width).toBeGreaterThan(0);
        }
    });

    it("a11y.json records the keyboard stops, dialog, headings, alts and reduced motion", () => {
        const a11y = json("a11y.json");
        for (const width of WIDTHS) {
            const a = a11y.widths[width];
            expect(a.keyboard.length, width).toBeGreaterThanOrEqual(20);
            expect(a.keyboard[0].href, width).toBe("#main");
            expect(a.outline.ok, width).toBe(true);
            expect(a.images.exceptions, width).toEqual([]);
            expect(
                a.reducedMotion.reduce.every((v) => v.paused && !v.autoplay && !v.src),
                width,
            ).toBe(true);
            expect(
                a.reducedMotion.noPreference.some((v) => !v.paused),
                width,
            ).toBe(true);
            expect(a.focusShots.length, width).toBe(2);
            for (const shot of a.focusShots) {
                expect(shot.inViewport, `${width} ${shot.label} in viewport`).toBe(true);
                expect(existsSync(join(evidence, shot.file.split("/").pop())), shot.file).toBe(
                    true,
                );
            }
        }
        expect(a11y.widths[390].dialog.closed.active).toBe("menu-toggle");
    });
});

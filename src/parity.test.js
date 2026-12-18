import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import project, {
    MENU_VIEWPORTS,
    SHORT_VIEWPORTS,
    findClippedText,
    findOverlaps,
} from "../scripts/verify/project.mjs";

// PVUE-14 checks the committed evidence (docs/migration/screenshots/pvue-14) and the pure helpers of the
// `parity` flow. Nothing here renders or touches the network; re-render with parity-compare.mjs.
const root = resolve(import.meta.dirname, "..");
const evidence = join(root, "docs", "migration", "screenshots", "pvue-14");
const doc = readFileSync(join(root, "docs", "migration", "visual-parity.md"), "utf8");
const json = (name) => JSON.parse(readFileSync(join(evidence, name), "utf8"));
const WIDTHS = [390, 1024, 1280, 1600];
const SECTIONS = ["topbar", "top", "story", "work", "how-i-work", "toolbelt", "contact"];
const IDS = ["top", "story", "work", "how-i-work", "toolbelt", "contact"];

describe("visual-parity.md", () => {
    it("lists the four widths and every section id", () => {
        for (const width of WIDTHS) expect(doc).toContain(String(width));
        for (const id of IDS) expect(doc).toContain(`#${id}`);
    });

    it("has the short-height, menu-open, re-running and differences sections", () => {
        expect(doc).toMatch(/^## Differences for Kenneth/m);
        expect(doc).toMatch(/^## Re-running/m);
        for (const [w, h] of Object.entries(SHORT_VIEWPORTS)) expect(doc).toContain(`${w}x${h}`);
        for (const [w, h] of MENU_VIEWPORTS) expect(doc).toContain(`${w}x${h}`);
    });

    it("links only to evidence files that exist", () => {
        const links = [...doc.matchAll(/screenshots\/pvue-14\/([\w.\-/]+\.(?:png|json))/g)].map(
            (m) => m[1],
        );
        expect(links.length).toBeGreaterThan(0);
        for (const file of links) expect(existsSync(join(evidence, file)), file).toBe(true);
    });
});

describe("evidence manifest", () => {
    const manifest = json("manifest.json");
    const sha256 = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");

    it("matches the files on disk (bytes and sha256)", () => {
        expect(manifest.files.length).toBeGreaterThan(0);
        for (const f of manifest.files) {
            const file = join(evidence, f.file);
            expect(existsSync(file), f.file).toBe(true);
            const bytes = readFileSync(file);
            expect(bytes.length, `${f.file} bytes`).toBe(f.bytes);
            expect(sha256(file), `${f.file} sha256`).toBe(f.sha256);
            expect(Number.isNaN(Date.parse(f.time))).toBe(false);
        }
    });

    it("lists every file of the folder except itself", () => {
        const onDisk = readdirSync(evidence).filter((f) => f !== "manifest.json");
        expect(manifest.files.map((f) => f.file).sort()).toEqual(onDisk.sort());
    });
});

describe("pixel-diff.json", () => {
    const pixel = json("pixel-diff.json");

    it("has a row for every section at every width, plus the full page and the rail from 1024", () => {
        for (const width of WIDTHS) {
            const rows = pixel.rows.filter((r) => r.width === width);
            for (const section of [...SECTIONS, "full"]) {
                const row = rows.find((r) => r.section === section);
                expect(row, `${width} ${section}`).toBeTruthy();
                expect(typeof row.ratio).toBe("number");
            }
            const rail = rows.find((r) => r.section === "rail");
            expect(Boolean(rail), `${width} rail`).toBe(width >= 1024);
        }
    });

    it("has the short-height and menu-open viewport rows", () => {
        for (const [w, h] of Object.entries(SHORT_VIEWPORTS)) {
            for (const at of ["top", "story", "bottom"]) {
                expect(pixel.rows.some((r) => r.section === `short-${w}x${h}-${at}`)).toBe(true);
            }
        }
        for (const [w, h] of MENU_VIEWPORTS) {
            expect(pixel.rows.some((r) => r.section === `menu-${w}x${h}-open`)).toBe(true);
        }
    });

    it("saves a diff image for every row over the threshold, and the image exists", () => {
        for (const row of pixel.rows) {
            expect(row.overThreshold).toBe(row.ratio > pixel.threshold);
            if (row.overThreshold) expect(existsSync(join(evidence, row.diffImage))).toBe(true);
        }
    });

    it("has negative controls that prove the diff can detect a change", () => {
        expect(pixel.controls.length).toBe(WIDTHS.length * 2);
        for (const control of pixel.controls) expect(control.detects, control.compared).toBe(true);
    });

    it("records which live images are byte-identical to the build image, with matching hashes", () => {
        const sha = new Map(json("manifest.json").files.map((f) => [f.file, f.sha256]));
        for (const i of pixel.identicalImages) {
            expect(i.liveSha256).toBe(i.buildSha256);
            expect(sha.get(i.image)).toBe(i.buildSha256);
        }
        // A live image is stored only when it differs from the build image.
        const identical = new Set(pixel.identicalImages.map((i) => i.image));
        for (const f of sha.keys()) {
            if (f.endsWith("-live.png"))
                expect(identical.has(f.replace("-live.png", "-build.png"))).toBe(false);
        }
    });
});

describe("parity-live-vs-local.json", () => {
    const parity = json("parity-live-vs-local.json");
    const CATEGORIES = [
        "box",
        "font",
        "color",
        "spacing",
        "content",
        "fonts",
        "images",
        "posters",
        "navigation",
        "cards",
        "footer",
        "metadata",
        "autoplay",
    ];

    it("has every category checked at every width", () => {
        for (const width of WIDTHS) {
            const entry = parity.widths[width];
            expect(entry, String(width)).toBeTruthy();
            for (const cat of CATEGORIES) {
                expect(entry.categories[cat].checked, `${width} ${cat}`).toBeGreaterThan(0);
            }
            expect(entry.layout.build.maxOverflow).toBeLessThanOrEqual(0);
        }
    });

    it("loads all five posters on the build, and the same fonts on both sides", () => {
        for (const width of WIDTHS) {
            const posters = Object.values(parity.widths[width].samples.posters);
            expect(posters.length).toBe(5);
            for (const p of posters) expect(p.status).toBe(200);
            expect(parity.widths[width].categories.fonts.differing).toBe(0);
        }
    });

    it("gives every difference a cause and an approval status, and leaves none unexplained", () => {
        expect(parity.counts.differences).toBe(parity.differences.length);
        for (const d of parity.differences) {
            expect(d.status, d.key).toBe("pending approval");
            expect(d.cause.length).toBeGreaterThan(10);
            expect(d.cause).not.toBe("unexplained");
        }
        expect(parity.counts.unexplained).toBe(0);
    });

    it("lists every difference in the doc's Differences for Kenneth section", () => {
        const section = doc.split(/^## Differences for Kenneth/m)[1].split(/^## /m)[0];
        if (parity.differences.length === 0) {
            expect(section).toMatch(/none found/i);
            expect(section).toContain(String(parity.counts.checkedValues));
        }
        for (const d of parity.differences) expect(section).toContain(d.key);
    });
});

describe("verify layer", () => {
    it("registers the parity flow and names it in the help and AGENTS.md", async () => {
        const listed = await project.commands.flow({ list: true }, {});
        expect(listed.flows.map((f) => f.name)).toContain("parity");
        expect(project.help.join("\n")).toContain("parity");
        expect(readFileSync(join(root, "AGENTS.md"), "utf8")).toMatch(/flows:.*\bparity\b/);
    });
});

describe("findClippedText", () => {
    const box = {
        overflowX: "visible",
        overflowY: "visible",
        scrollWidth: 100,
        clientWidth: 100,
        scrollHeight: 20,
        clientHeight: 20,
    };

    it("passes boxes that fit and boxes that scroll or overflow visibly", () => {
        expect(
            findClippedText([
                { sel: "p.fits", text: "a", ...box, overflowX: "hidden" },
                { sel: "div.scrolls", text: "b", ...box, overflowX: "auto", scrollWidth: 300 },
                { sel: "span.visible", text: "c", ...box, scrollWidth: 300 },
            ]),
        ).toEqual([]);
    });

    it("reports a box that hides content wider or taller than itself, with a reason", () => {
        const found = findClippedText([
            { sel: "p.wide", text: "wide", ...box, overflowX: "hidden", scrollWidth: 140 },
            { sel: "p.tall", text: "tall", ...box, overflowY: "clip", scrollHeight: 60 },
            { sel: "p.fits", text: "ok", ...box, overflowX: "hidden", scrollWidth: 101 },
        ]);
        expect(found.map((f) => f.sel)).toEqual(["p.wide", "p.tall"]);
        expect(found[0].reason).toContain("140px wide in a 100px box");
        expect(found[1].reason).toContain("60px tall in a 20px box");
    });
});

describe("findOverlaps", () => {
    const control = (id, sel, x, y, w, h, ancestors = []) => ({ id, sel, x, y, w, h, ancestors });

    it("passes controls that are apart, touching, or share only an edge sliver", () => {
        expect(
            findOverlaps([
                control(0, "a.one", 0, 0, 100, 40),
                control(1, "a.two", 120, 0, 100, 40),
                control(2, "a.touch", 0, 40, 100, 40),
                control(3, "a.sliver", 0, 78, 100, 40),
            ]),
        ).toEqual([]);
    });

    it("reports two controls whose boxes intersect", () => {
        expect(
            findOverlaps([
                control(0, "a.one", 0, 0, 100, 40),
                control(1, "button.two", 60, 10, 100, 40),
            ]),
        ).toEqual([{ a: "a.one", b: "button.two", width: 40, height: 30 }]);
    });

    it("skips an ancestor and its descendant", () => {
        expect(
            findOverlaps([
                control(0, "a.card", 0, 0, 200, 200),
                control(1, "button.inside", 10, 10, 50, 20, [0]),
            ]),
        ).toEqual([]);
    });
});

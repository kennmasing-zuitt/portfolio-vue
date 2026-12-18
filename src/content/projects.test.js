import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { WORK } from "./projects.js";

const publicDir = resolve(import.meta.dirname, "..", "..", "public");
const projects = [WORK.featured, ...WORK.groups.flatMap((g) => g.projects)];
const links = projects.flatMap((p) => p.links);

const strings = (value) =>
    typeof value === "string"
        ? [value]
        : value && typeof value === "object"
          ? Object.values(value).flatMap(strings)
          : [];

describe("work data", () => {
    it("has six projects in the published order with unique ids", () => {
        expect(projects.map((p) => p.title)).toEqual([
            "Masing's Business Platform",
            "Agentic Loop",
            "Hollow Hall",
            "Kisetsu Spa",
            "Hiraya",
            "AltMobility",
        ]);
        expect(new Set(projects.map((p) => p.id)).size).toBe(6);
        expect(WORK.groups.map((g) => [g.label, g.row, g.projects.length])).toEqual([
            ["In progress", "two", 2],
            ["Client & early work", "three", 3],
        ]);
    });

    it("numbers the cards _01 to _06 and gives each three chips", () => {
        expect(projects.map((p) => p.number)).toEqual(["_01", "_02", "_03", "_04", "_05", "_06"]);
        for (const p of projects) expect(p.chips, p.title).toHaveLength(3);
    });

    it("only the first card has a delivery block", () => {
        expect(projects.map((p) => p.delivery)).toEqual([
            { strong: "6 DAYS", label: "POS MVP to production" },
            null,
            null,
            null,
            null,
            null,
        ]);
    });

    it("has no empty or padded strings", () => {
        for (const text of strings(WORK)) {
            expect(text.trim(), JSON.stringify(text)).not.toBe("");
            expect(text, JSON.stringify(text)).toBe(text.trim());
        }
    });

    it("points every media, poster and icon at a file under public/", () => {
        for (const p of projects) {
            const files = [p.media.src, ...(p.media.poster ? [p.media.poster] : [])];
            for (const file of [...files, ...p.links.map((l) => l.icon)]) {
                expect(existsSync(join(publicDir, file)), `${p.title}: ${file}`).toBe(true);
            }
            for (const l of p.links) {
                if (!l.href.startsWith("https://")) {
                    expect(existsSync(join(publicDir, l.href)), l.href).toBe(true);
                }
            }
        }
    });

    it("uses https for every external link", () => {
        for (const l of links) {
            if (/^[a-z]+:/i.test(l.href)) expect(l.href).toMatch(/^https:\/\//);
            else expect(l.href).toMatch(/^assets\//);
        }
    });

    it("has exactly 13 links in the published order", () => {
        expect(links.map((l) => [l.label, l.href, l.icon])).toEqual([
            [
                "Inspect demo (login on request): Masing's Business Platform",
                "https://staging-hub.masings.com/",
                "assets/icons/ms-open-in-new.svg",
            ],
            [
                "Full diagram: Agentic Loop",
                "assets/media/agentic-loop-diagram-full.png",
                "assets/icons/ms-open-in-new.svg",
            ],
            [
                "Figma design: Hollow Hall",
                "https://www.figma.com/design/Slqy7eXUPG4SayBfH5s7z7",
                "assets/icons/figma.svg",
            ],
            [
                "Inspect demo: Hollow Hall",
                "https://hollowhall.masings.com/",
                "assets/icons/ms-open-in-new.svg",
            ],
            [
                "Client source code: Hollow Hall",
                "https://github.com/kennmasing-zuitt/hollow-hall-client",
                "assets/icons/ms-code.svg",
            ],
            [
                "Server source code: Hollow Hall",
                "https://github.com/kennmasing-zuitt/event-booking-system-server",
                "assets/icons/ms-dns.svg",
            ],
            [
                "Inspect demo: Kisetsu Spa",
                "https://kisetsuspa.masings.com/",
                "assets/icons/ms-open-in-new.svg",
            ],
            [
                "Source code: Kisetsu Spa",
                "https://github.com/kennmasing-zuitt/kisetsuspa-web",
                "assets/icons/ms-code.svg",
            ],
            [
                "Figma design: Hiraya",
                "https://www.figma.com/design/rdM885pLqrH995q4N2ArD2",
                "assets/icons/figma.svg",
            ],
            [
                "Inspect demo: Hiraya",
                "https://airline-booking-system.masings.com/",
                "assets/icons/ms-open-in-new.svg",
            ],
            [
                "Source code: Hiraya",
                "https://github.com/kennmasing-zuitt/airline-booking-system",
                "assets/icons/ms-code.svg",
            ],
            [
                "Inspect demo: AltMobility",
                "https://altmobility.masings.com/",
                "assets/icons/ms-open-in-new.svg",
            ],
            [
                "Source code: AltMobility",
                "https://github.com/kennmasing-zuitt/b40-capstone1-revamp",
                "assets/icons/ms-code.svg",
            ],
        ]);
    });
});

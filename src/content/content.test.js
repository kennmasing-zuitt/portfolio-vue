import { describe, expect, it } from "vitest";
import { HERO } from "./hero.js";
import { EXPERIENCE, TIMELINE } from "./story.js";

const strings = (value) =>
    typeof value === "string"
        ? [value]
        : Object.values(value ?? {}).flatMap((v) =>
              typeof v === "object" ? strings(v) : strings(v),
          );

describe("content data", () => {
    it("has the published shapes", () => {
        expect(TIMELINE).toHaveLength(5);
        expect(EXPERIENCE.columns).toHaveLength(3);
        expect(HERO.titleBlock).toHaveLength(4);
        expect(EXPERIENCE.columns.map((c) => c.items.length)).toEqual([3, 2, 2]);
    });

    it("has no empty or padded strings", () => {
        for (const text of [...strings(HERO), ...strings(TIMELINE), ...strings(EXPERIENCE)]) {
            expect(text.trim(), JSON.stringify(text)).not.toBe("");
            if (text !== HERO.statement) expect(text, JSON.stringify(text)).toBe(text.trim());
        }
    });

    it("has unique years and unique keys", () => {
        const years = TIMELINE.map((t) => t.year);
        expect(new Set(years).size).toBe(years.length);
        expect(years).toEqual([...years].sort());
        const labels = HERO.titleBlock.map((r) => r.label);
        expect(new Set(labels).size).toBe(labels.length);
        const headings = EXPERIENCE.columns.map((c) => c.heading);
        expect(new Set(headings).size).toBe(headings.length);
    });
});

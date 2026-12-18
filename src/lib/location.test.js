import { describe, expect, it } from "vitest";
import { normalizeLocation } from "./location.js";

describe("normalizeLocation", () => {
    it("keeps the root path", () => {
        expect(normalizeLocation("/", "")).toBeNull();
        expect(normalizeLocation("/", "#story")).toBeNull();
    });

    it("leaves an unknown hash on the root untouched", () => {
        expect(normalizeLocation("/", "#nope")).toBeNull();
    });

    it("folds unknown paths back to the root", () => {
        expect(normalizeLocation("/about", "")).toBe("/");
        expect(normalizeLocation("/foo/bar", "")).toBe("/");
        expect(normalizeLocation("/index.html", "")).toBe("/");
    });

    it("keeps a hash that names a published section", () => {
        expect(normalizeLocation("/about", "#work")).toBe("/#work");
        expect(normalizeLocation("/index.html", "#how-i-work")).toBe("/#how-i-work");
    });

    it("drops a hash that names no section when the path is rewritten", () => {
        expect(normalizeLocation("/about", "#nope")).toBe("/");
    });
});

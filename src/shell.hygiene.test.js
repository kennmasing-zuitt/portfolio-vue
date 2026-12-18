import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");

function walk(dir) {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const path = join(dir, entry.name);
        return entry.isDirectory() ? walk(path) : [path];
    });
}

// Tests name the forbidden words, so only app files are scanned.
const files = walk(join(root, "src")).filter((f) => !f.endsWith(".test.js"));
const read = (f) => readFileSync(f, "utf8");

describe("shell hygiene", () => {
    it("has no raw-HTML rendering", () => {
        for (const file of files) {
            expect(read(file), file).not.toMatch(/v-html|innerHTML|insertAdjacentHTML/);
        }
    });

    it("imports none of the starter libraries", () => {
        for (const file of files) {
            expect(read(file), file).not.toMatch(/bootstrap|pinia|axios|vue-router|notyf/);
        }
        const pkg = JSON.parse(read(join(root, "package.json")));
        const all = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
        for (const name of [
            "bootstrap",
            "bootstrap-icons",
            "pinia",
            "axios",
            "vue-router",
            "notyf",
        ]) {
            expect(all).not.toContain(name);
        }
    });

    it("has no Hollow Hall branding in app files", () => {
        // src/content/projects.js holds the published "Hollow Hall" Work card (PVUE-8).
        const published = join(root, "src", "content", "projects.js");
        for (const file of [...files, join(root, "index.html"), join(root, "package.json")]) {
            if (file === published) continue;
            expect(read(file), file).not.toMatch(/hollow hall/i);
        }
    });

    it("finds the section targets through template refs, not the document", () => {
        for (const file of ["App.vue", join("composables", "useSectionNav.js")]) {
            expect(read(join(root, "src", file)), file).not.toMatch(
                /document\.(querySelector|getElementById)/,
            );
        }
    });

    it("has the portfolio title, not the starter title", () => {
        const html = read(join(root, "index.html"));
        expect(html).not.toContain("vue-js-boilerplate");
        expect(html).toContain("<title>Kenneth Masing: Full-Stack &amp; AI Engineer</title>");
    });
});

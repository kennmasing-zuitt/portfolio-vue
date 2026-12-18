import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// PVUE-16: the handoff docs must stay true. Plain file reads only: nothing renders and nothing touches the network.
const root = resolve(import.meta.dirname, "..");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");
const flat = (text) => text.replace(/\s+/g, " ").toLowerCase();

const DOCS = [
    "README.md",
    "docs/handoff/content-and-assets.md",
    "docs/handoff/publishing.md",
    "docs/handoff/evidence.md",
];
const pkg = JSON.parse(read("package.json"));

describe("README commands", () => {
    const readme = read("README.md");

    it("documents the scripts a contributor needs, and each exists in package.json", () => {
        const needed = ["dev", "build", "preview", "lint", "format:check", "verify"];
        for (const name of needed) {
            expect(pkg.scripts[name], `package.json script ${name}`).toBeTypeOf("string");
            expect(readme, `README names npm run ${name}`).toContain(`npm run ${name}`);
        }
        expect(pkg.scripts.test).toBeTypeOf("string");
        expect(readme).toContain("npm test");
        expect(readme).toContain("npm ci");
    });

    it("names no npm script that package.json does not have", () => {
        for (const doc of DOCS) {
            for (const [, name] of read(doc).matchAll(/npm run ([\w:-]+)/g)) {
                expect(pkg.scripts[name], `${doc}: npm run ${name}`).toBeTypeOf("string");
            }
        }
    });

    it("lists the same verify flows as AGENTS.md", () => {
        const fromReadme = /Flows: ([a-z, -]+)\./i
            .exec(readme.replace(/\s+/g, " "))?.[1]
            .split(", ");
        const fromAgents = /flow --list\s+flows: ([a-z, -]+)\n/
            .exec(read("AGENTS.md"))?.[1]
            .split(", ");
        expect(fromAgents?.length).toBeGreaterThan(5);
        expect(fromReadme).toEqual(fromAgents);
    });

    it("names the portfolio, the live site, the source repository and Node 22", () => {
        expect(readme).toContain("https://kenneth.masings.com");
        expect(readme).toContain("kennmasing-zuitt/portfolio-revamp");
        expect(readme).toContain("Node 22");
    });
});

describe("handoff paths", () => {
    it("every repository path named in backticks exists", () => {
        for (const doc of DOCS) {
            const paths = [...read(doc).matchAll(/`((?:src|public|docs|scripts)\/[^`\s*<>|]*)`/g)];
            expect(paths.length, doc).toBeGreaterThan(0);
            for (const [, path] of paths) {
                expect(existsSync(join(root, path)), `${doc}: ${path}`).toBe(true);
            }
        }
    });

    it("every relative Markdown link in the handoff docs resolves", () => {
        for (const doc of DOCS.filter((d) => d.startsWith("docs/"))) {
            for (const [, href] of read(doc).matchAll(/\]\(([^)\s]+)\)/g)) {
                if (/^(https?:|mailto:|#)/.test(href)) continue;
                const target = resolve(root, dirname(doc), href.split("#")[0]);
                expect(existsSync(target), `${doc}: ${href}`).toBe(true);
            }
        }
    });

    it("the migration index lists the handoff docs", () => {
        const index = read("docs/migration/README.md");
        for (const file of ["content-and-assets.md", "publishing.md", "evidence.md"]) {
            expect(index).toContain(`docs/handoff/${file}`);
        }
    });
});

describe("content-and-assets.md", () => {
    const doc = read("docs/handoff/content-and-assets.md");

    it("covers project content, résumé, preview media and design tokens", () => {
        for (const text of [
            "src/content/projects.js",
            "public/cv.pdf",
            "src/shell/siteLinks.js",
            "public/assets/media/",
            "src/styles/tokens.css",
        ]) {
            expect(doc, text).toContain(text);
        }
    });

    it("documents the real résumé link and file", () => {
        expect(read("src/shell/siteLinks.js")).toContain('CV_HREF = "cv.pdf"');
        expect(existsSync(join(root, "public", "cv.pdf"))).toBe(true);
    });
});

describe("publishing.md", () => {
    const doc = read("docs/handoff/publishing.md");

    it("has the required sections", () => {
        for (const heading of [
            "## Base path",
            "## Hosting and fallback",
            "## Cutover checklist",
            "## Rollback checklist",
        ]) {
            expect(doc, heading).toContain(heading);
        }
    });

    it("describes the config it documents: no base set, and the guard that folds paths to /", () => {
        expect(read("vite.config.js")).not.toMatch(/\bbase\s*:/);
        expect(read("src/lib/location.js")).toContain("return `/${keep}`");
    });

    it("leaves every cutover and rollback step unchecked", () => {
        expect(doc).toMatch(/- \[ \] /);
        expect(doc).not.toMatch(/- \[[xX]\] /);
    });
});

describe("no-change statement and scope", () => {
    const statement =
        "no dns record, custom domain, existing github pages source or production deployment was changed";

    it("evidence.md and publishing.md state that nothing live was changed", () => {
        expect(flat(read("docs/handoff/evidence.md"))).toContain(statement);
        expect(flat(read("docs/handoff/publishing.md"))).toContain(statement);
    });

    it("evidence.md links the parity and quality proofs", () => {
        const doc = read("docs/handoff/evidence.md");
        expect(doc).toContain("visual-parity.md");
        expect(doc).toContain("quality-proof.md");
        expect(doc).toContain("reference-snapshot.md");
    });

    it("has no deployment workflow and no CNAME", () => {
        expect(readdirSync(join(root, ".github", "workflows"))).toEqual(["ci.yml"]);
        const ci = read(".github/workflows/ci.yml");
        expect(ci).toMatch(/^on:\n\s+pull_request:\s*$/m);
        expect(ci).not.toMatch(/^\s*(push|workflow_dispatch|schedule|release):/m);
        expect(ci).not.toMatch(/pages|deploy/i);
        expect(existsSync(join(root, "CNAME"))).toBe(false);
        expect(existsSync(join(root, "public", "CNAME"))).toBe(false);
    });
});

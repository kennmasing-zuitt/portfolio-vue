import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import HowIWorkSection from "./HowIWorkSection.vue";
import ToolbeltSection from "./ToolbeltSection.vue";
import { PHASES, STATS, STEPS, WORKFLOW_PATH } from "../content/workflow.js";
import { TOOLBELT } from "../content/toolbelt.js";

enableAutoUnmount(afterEach);

const mountHow = () => mount(HowIWorkSection, { attachTo: document.body });
const mountToolbelt = () => mount(ToolbeltSection, { attachTo: document.body });
const text = (el) => el.textContent;
const all = (sel, root = document) => [...root.querySelectorAll(sel)];

describe("HowIWorkSection", () => {
    it("keeps the published section id, classes, labelling, heading, label and meta", () => {
        const wrapper = mountHow();
        const section = document.querySelector("section#how-i-work");
        expect(section.className).toBe("how-i-work mode-mid blueprint");
        expect(section.getAttribute("aria-labelledby")).toBe("how-heading");
        expect(wrapper.vm.root).toBe(section);
        expect(
            [...section.children].map(
                (el) => el.tagName.toLowerCase() + "." + el.getAttribute("class"),
            ),
        ).toEqual([
            "div.blueprint-grid",
            "div.section-top",
            "h2.hollow",
            "p.how-statement",
            "svg.workflow-desktop",
            "div.workflow-lane-labels label",
            "ol.workflow-mobile",
            "ol.sr-only",
            "div.workflow-stats",
        ]);
        expect(section.querySelector(".blueprint-grid").getAttribute("aria-hidden")).toBe("true");
        expect(text(section.querySelector(".section-top > p.label"))).toBe("How I work");
        expect(text(section.querySelector(".section-top > p.meta"))).toBe("Sheet 03 / 05");
        expect(text(section.querySelector("h2#how-heading"))).toBe("AI does the legwork.");
        expect(text(section.querySelector("p.how-statement"))).toBe("I make the CALLS");
        expect(text(section.querySelector("p.how-statement > span"))).toBe("CALLS");
    });

    it("renders the diagram svg with its published accessible name", () => {
        mountHow();
        const svg = document.querySelector("svg.workflow-desktop");
        expect(svg.getAttribute("viewBox")).toBe("0 0 960 445");
        expect(svg.getAttribute("role")).toBe("img");
        expect(svg.getAttribute("aria-labelledby")).toBe("workflow-title workflow-desc");
        expect(text(svg.querySelector("title#workflow-title"))).toBe(
            "Two lanes: human decisions and AI legwork",
        );
        expect(text(svg.querySelector("desc#workflow-desc"))).toBe(
            "Eleven steps from Slack request to handover. Human approval gates at plan, merge and deploy.",
        );
        expect(all("rect.lane", svg).map((r) => r.getAttribute("y"))).toEqual(["20", "190"]);
        expect(all("text.lane-name", svg).map(text)).toEqual(["ME", "AI"]);
    });

    it("draws eleven nodes in order with kind, number and label lines", () => {
        mountHow();
        const svg = document.querySelector("svg.workflow-desktop");
        const nodes = all("circle.node", svg);
        expect(nodes).toHaveLength(11);
        expect(all("circle.node-shadow", svg)).toHaveLength(11);
        expect(nodes.map((n) => n.getAttribute("class").replace("node ", ""))).toEqual([
            "me",
            "ai",
            "ai",
            "gate",
            "ai",
            "ai",
            "gate",
            "gate",
            "ai",
            "ai",
            "loop",
        ]);
        expect(nodes.map((n) => [n.getAttribute("cx"), n.getAttribute("cy")])).toEqual([
            ["116", "92"],
            ["194", "262"],
            ["272", "262"],
            ["350", "92"],
            ["428", "262"],
            ["506", "262"],
            ["584", "177"],
            ["662", "177"],
            ["740", "262"],
            ["818", "262"],
            ["896", "262"],
        ]);
        // The shadow sits 4 right and 4 down of each node, as published.
        expect(
            all("circle.node-shadow", svg).map((n) => [n.getAttribute("cx"), n.getAttribute("cy")]),
        ).toEqual([
            ["120", "96"],
            ["198", "266"],
            ["276", "266"],
            ["354", "96"],
            ["432", "266"],
            ["510", "266"],
            ["588", "181"],
            ["666", "181"],
            ["744", "266"],
            ["822", "266"],
            ["900", "266"],
        ]);
        expect(
            all("text.node-number", svg).map((t) => [
                t.getAttribute("class"),
                text(t),
                t.getAttribute("x"),
                t.getAttribute("y"),
            ]),
        ).toEqual([
            ["node-number me-text", "01", "116", "97"],
            ["node-number ai-text", "02", "194", "267"],
            ["node-number ai-text", "03", "272", "267"],
            ["node-number gate-text", "04", "350", "97"],
            ["node-number ai-text", "05", "428", "267"],
            ["node-number ai-text", "06", "506", "267"],
            ["node-number gate-text", "07", "584", "182"],
            ["node-number gate-text", "08", "662", "182"],
            ["node-number ai-text", "09", "740", "267"],
            ["node-number ai-text", "10", "818", "267"],
            ["node-number loop-text", "11", "896", "267"],
        ]);
        const labels = all("text.step-label", svg);
        expect(
            labels.map((l) => [
                l.getAttribute("class"),
                l.getAttribute("x"),
                l.getAttribute("y"),
                all("tspan", l).map((t) => [text(t), t.getAttribute("x"), t.getAttribute("dy")]),
            ]),
        ).toEqual([
            [
                "step-label",
                "116",
                "39",
                [
                    ["Message the", "116", "0"],
                    ["AI in Slack", "116", "17"],
                ],
            ],
            [
                "step-label",
                "194",
                "306",
                [
                    ["AI opens the", "194", "0"],
                    ["Jira ticket", "194", "17"],
                ],
            ],
            [
                "step-label",
                "272",
                "306",
                [
                    ["AI recaps the", "272", "0"],
                    ["plan", "272", "17"],
                ],
            ],
            ["step-label", "350", "39", [["I approve", "350", "0"]]],
            [
                "step-label",
                "428",
                "306",
                [
                    ["AI codes +", "428", "0"],
                    ["tests", "428", "17"],
                ],
            ],
            [
                "step-label step-06-two",
                "506",
                "306",
                [
                    ["Second model", "506", "0"],
                    ["reviews", "506", "17"],
                ],
            ],
            [
                "step-label",
                "584",
                "124",
                [
                    ["Merge on my", "584", "0"],
                    ["approval", "584", "17"],
                ],
            ],
            [
                "step-label",
                "662",
                "124",
                [
                    ["Deploy on my", "662", "0"],
                    ["go", "662", "17"],
                ],
            ],
            ["step-label", "740", "306", [["Documentation", "740", "0"]]],
            ["step-label", "818", "226", [["AI handover", "818", "0"]]],
            ["step-label", "896", "306", [["Repeat", "896", "0"]]],
        ]);
    });

    it("draws the published connector path and the three phase brackets", () => {
        mountHow();
        const svg = document.querySelector("svg.workflow-desktop");
        const paths = all("path.workflow-path", svg).map((p) => p.getAttribute("d"));
        expect(paths).toEqual([
            "M116 92 L194 262 L272 262 L350 92 L428 262 L506 262 L584 177 L662 177 L740 262 L818 262 L896 262",
            "M92 365v16m0 -8H372m0 -8v16",
            "M404 365v16m0 -8H606m0 -8v16",
            "M638 365v16m0 -8H918m0 -8v16",
        ]);
        expect(WORKFLOW_PATH).toBe(paths[0]);
        expect(
            all("text.phase", svg).map((t) => [text(t), t.getAttribute("x"), t.getAttribute("y")]),
        ).toEqual([
            ["PLAN", "92", "397"],
            ["BUILD", "404", "397"],
            ["SHIP", "638", "397"],
        ]);
        expect(
            all("text.phase-sub", svg).map((t) => [
                text(t),
                t.getAttribute("x"),
                t.getAttribute("y"),
            ]),
        ).toEqual([
            ["Scope before any code", "92", "421"],
            ["Code, then a second opinion", "404", "421"],
            ["Release and hand over", "638", "421"],
        ]);
    });

    it("renders the mobile list: three phase headings and eleven steps with tags", () => {
        mountHow();
        const list = document.querySelector("ol.workflow-mobile");
        expect(list.getAttribute("aria-hidden")).toBe("true");
        const items = [...list.children];
        expect(items).toHaveLength(14);
        expect(items.every((li) => li.tagName === "LI")).toBe(true);
        expect(
            items.map((li) =>
                li.classList.contains("mobile-phase")
                    ? [li.className, text(li)]
                    : [
                          li.className,
                          text(li.querySelector(".step-circle")),
                          text(li.querySelector(".step-copy > .label")),
                          text(li.querySelector(".step-copy")),
                      ],
            ),
        ).toEqual([
            ["mobile-phase label", "Plan"],
            ["mobile-step me human", "01", "ME", "MEMessage the AI in Slack"],
            ["mobile-step ai machine", "02", "AI", "AIAI opens the Jira ticket"],
            ["mobile-step ai machine", "03", "AI", "AIAI recaps the plan"],
            ["mobile-step gate human", "04", "ME", "MEI approve"],
            ["mobile-phase label", "Build"],
            ["mobile-step ai machine", "05", "AI", "AIAI codes + tests"],
            ["mobile-step ai machine", "06", "AI", "AISecond model reviews"],
            ["mobile-step gate shared", "07", "ME + AI", "ME + AIMerge on my approval"],
            ["mobile-phase label", "Ship"],
            ["mobile-step gate shared", "08", "ME + AI", "ME + AIDeploy on my go"],
            ["mobile-step ai machine", "09", "AI", "AIDocumentation"],
            ["mobile-step ai machine", "10", "AI", "AIAI handover"],
            ["mobile-step loop machine", "11", "LOOP", "LOOPRepeat"],
        ]);
        expect(all(".workflow-lane-labels > span").map(text)).toEqual(["ME", "AI"]);
    });

    it("gives screen readers the eleven steps, gates prefixed", () => {
        mountHow();
        expect(all("ol.sr-only > li").map(text)).toEqual([
            "Message the AI in Slack",
            "AI opens the Jira ticket",
            "AI recaps the plan",
            "Human approval: I approve",
            "AI codes + tests",
            "Second model reviews",
            "Human approval: Merge on my approval",
            "Human approval: Deploy on my go",
            "Documentation",
            "AI handover",
            "Repeat",
        ]);
    });

    it("shows the three stats", () => {
        mountHow();
        expect(
            all(".workflow-stats > p").map((p) => [
                text(p.querySelector("strong")),
                text(p.querySelector("span.label")),
            ]),
        ).toEqual([
            ["98", "Ticketed PRs"],
            ["3", "Approval gates"],
            ["2", "AI models"],
        ]);
    });

    it("has no links and no planned or live wording that live does not publish", () => {
        mountHow();
        const section = document.querySelector("#how-i-work");
        expect(section.querySelectorAll("a")).toHaveLength(0);
        expect(section.textContent).not.toMatch(/planned|coming soon|\blive\b/i);
    });

    it("keeps data keys unique and the connector derived from one step list", () => {
        const unique = (list) => new Set(list).size === list.length;
        expect(unique(STEPS.map((s) => s.id))).toBe(true);
        expect(unique(STEPS.map((s) => s.num))).toBe(true);
        expect(unique(PHASES.map((p) => p.id))).toBe(true);
        expect(unique(STATS.map((s) => s.label))).toBe(true);
        expect(STEPS.map((s) => s.num)).toEqual(
            Array.from({ length: 11 }, (_, i) => String(i + 1).padStart(2, "0")),
        );
        for (const phase of PHASES) expect(STEPS.some((s) => s.id === phase.firstStep)).toBe(true);
    });
});

describe("ToolbeltSection", () => {
    it("keeps the published section id, classes, labelling and heading", () => {
        const wrapper = mountToolbelt();
        const section = document.querySelector("section#toolbelt");
        expect(section.className).toBe("section toolbelt");
        expect(section.getAttribute("aria-labelledby")).toBe("toolbelt-heading");
        expect(wrapper.vm.root).toBe(section);
        const h2 = section.querySelector("h2#toolbelt-heading");
        expect(h2.className).toBe("label");
        expect(text(h2)).toBe("Toolbelt");
        expect(section.querySelector(".section-top")).toBeNull();
        expect([...section.children].map((el) => el.className)).toEqual([
            "label",
            "tool-group",
            "tool-group",
            "tool-group",
            "tool-group",
        ]);
    });

    it("lists four groups of six tools in the published order", () => {
        mountToolbelt();
        const groups = all("#toolbelt .tool-group");
        expect(groups.map((g) => text(g.querySelector("h3")))).toEqual([
            "Frontend",
            "Backend & Data",
            "Cloud & DevOps",
            "AI & Automation",
        ]);
        expect(groups.map((g) => all("ul > li > span", g).map(text))).toEqual([
            ["Next.js", "React", "Vue.js", "TypeScript", "Tailwind", "Figma"],
            ["Node.js", "Express", "GraphQL", "REST", "MongoDB", "PostgreSQL"],
            ["DigitalOcean", "GCP", "Terraform", "Docker", "Nginx", "GitHub Actions"],
            ["Python", "LangGraph", "Claude", "Codex", "Slack", "Jira"],
        ]);
        expect(all("#toolbelt li")).toHaveLength(24);
    });

    it("renders each tile as the published img, with the name beside the tile", () => {
        mountToolbelt();
        const lis = all("#toolbelt .tool-group li");
        expect(
            lis.map((li) => li.querySelector(":scope > .tech-tile > img").getAttribute("src")),
        ).toEqual([
            "assets/icons/nextjs-icon.svg",
            "assets/icons/react.svg",
            "assets/icons/vue.svg",
            "assets/icons/typescript-icon.svg",
            "assets/icons/tailwindcss-icon.svg",
            "assets/icons/figma.svg",
            "assets/icons/nodejs-icon.svg",
            "assets/icons/express.svg",
            "assets/icons/graphql.svg",
            "assets/icons/ms-api.svg",
            "assets/icons/mongodb-icon.svg",
            "assets/icons/postgresql.svg",
            "assets/icons/digital-ocean.svg",
            "assets/icons/google-cloud.svg",
            "assets/icons/terraform-icon.svg",
            "assets/icons/docker-icon.svg",
            "assets/icons/nginx.svg",
            "assets/icons/github-actions.svg",
            "assets/icons/python.svg",
            "assets/icons/si-langgraph.svg",
            "assets/icons/claude-icon.svg",
            "assets/icons/openai-icon.svg",
            "assets/icons/slack-icon.svg",
            "assets/icons/jira.svg",
        ]);
        for (const li of lis) {
            const img = li.querySelector("img");
            expect(img.getAttribute("alt")).toBe("");
            expect(img.getAttribute("width")).toBe("48");
            expect(img.getAttribute("height")).toBe("48");
            expect(img.getAttribute("loading")).toBe("lazy");
            expect(li.querySelector(":scope > span")).not.toBeNull();
        }
        expect(
            lis
                .filter((li) => li.querySelector("img.wordmark"))
                .map((li) => text(li.querySelector("span"))),
        ).toEqual(["Express", "Nginx"]);
    });

    it("breaks DigitalOcean at the published <wbr>", () => {
        mountToolbelt();
        const span = all("#toolbelt li > span").find((s) => text(s) === "DigitalOcean");
        expect(span.innerHTML).toBe("Digital<wbr>Ocean");
    });

    it("points every icon at a file that exists in public/", () => {
        const icons = TOOLBELT.groups.flatMap((g) => g.tools.map((t) => t.icon));
        expect(icons).toHaveLength(24);
        for (const icon of icons) {
            expect(existsSync(join(import.meta.dirname, "..", "..", "public", icon)), icon).toBe(
                true,
            );
        }
    });

    it("has unique group and tool keys and one markup per list item", () => {
        const unique = (list) => new Set(list).size === list.length;
        const tools = TOOLBELT.groups.flatMap((g) => g.tools);
        expect(unique(TOOLBELT.groups.map((g) => g.id))).toBe(true);
        expect(unique(tools.map((t) => t.id))).toBe(true);
        const source = readFileSync(join(import.meta.dirname, "ToolbeltSection.vue"), "utf8");
        expect(source.match(/<li\b/g)).toHaveLength(1);
        expect(source.match(/v-for=/g)).toHaveLength(2);
    });
});

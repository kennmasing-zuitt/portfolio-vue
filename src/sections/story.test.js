import { afterEach, describe, expect, it } from "vitest";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import StorySection from "./StorySection.vue";

enableAutoUnmount(afterEach);

const squash = (el) => el.textContent.replace(/\s+/g, " ").trim();

describe("StorySection", () => {
    it("keeps the published section id, class and heading", () => {
        const wrapper = mount(StorySection, { attachTo: document.body });
        const section = document.querySelector("section#story");
        expect(section.className).toBe("section story");
        expect(section.getAttribute("aria-labelledby")).toBe("story-heading");
        const h2 = section.querySelector("h2#story-heading");
        expect(h2.className).toBe("label");
        expect(h2.textContent).toBe("Story");
        expect(wrapper.vm.root).toBe(section);
        expect([...section.children].map((el) => el.tagName)).toEqual(["H2", "OL", "ARTICLE"]);
    });

    it("renders the five timeline rows in order, with the typographic apostrophe", () => {
        mount(StorySection, { attachTo: document.body });
        const rows = [...document.querySelectorAll("ol.timeline > li")].map((li) => [
            li.querySelector("span.year").textContent,
            li.querySelector("div > h3").textContent,
            li.querySelector("div > p").textContent,
        ]);
        expect(rows).toEqual([
            ["2013", "BS Architecture, UST", "Top of class"],
            ["2015", "Licensed architect", "PRC"],
            ["2019", "Zuitt bootcamp", "Full-stack"],
            ["2021", "Theoria Medical", "Developer to tech lead"],
            ["2026", "Masing\u2019s + Agentic Loop", "Platform + AI agents"],
        ]);
        expect(rows[4][1]).toContain("\u2019");
        expect(rows[4][1]).not.toContain("'");
    });

    it("renders the Theoria Medical experience card", () => {
        mount(StorySection, { attachTo: document.body });
        const article = document.querySelector("article.experience");
        expect(article.getAttribute("aria-labelledby")).toBe("experience-theoria");
        const head = article.querySelector("header.experience-head");
        expect(head.querySelector("p.label").textContent).toBe("Experience · 2021 \u2013 2025");
        const h3 = head.querySelector("h3#experience-theoria");
        expect(h3.textContent).toBe("Theoria Medical");
        expect(head.querySelector("h3 + p").textContent).toBe(
            "Developer to tech lead · ChartEasy, a clinical charting web app",
        );
        const cols = [...article.querySelectorAll(".experience-cols > div")].map((div) => [
            div.querySelector("h4.label").textContent,
            [...div.querySelectorAll("ul > li")].map(squash),
        ]);
        expect(cols).toEqual([
            [
                "Led",
                [
                    "A team of 5 full-stack developers.",
                    "Sprint planning with the technical project manager: upcoming features, ticket requirements, assignments and progress.",
                    "Guidance on an ICD-10 code cache: LLM suggestions are stored, so repeat lookups skip the model call.",
                ],
            ],
            [
                "Shipped",
                [
                    "wRVU metrics for 500+ providers at 100+ US facilities: each sees their patient encounters and the wRVU that sets their pay.",
                    "Provider clinical dashboard: the day's schedule, encounters and chronic care encounters by status.",
                ],
            ],
            [
                "Ran",
                [
                    "Production release at the end of every 2-week sprint.",
                    "On-call for production outages.",
                ],
            ],
        ]);
    });

    it("uses h2 > h3 > h4 heading levels, and has no links", () => {
        mount(StorySection, { attachTo: document.body });
        const levels = [...document.querySelectorAll("#story h2, #story h3, #story h4")].map(
            (h) => h.tagName,
        );
        expect(levels).toEqual(["H2", "H3", "H3", "H3", "H3", "H3", "H3", "H4", "H4", "H4"]);
        expect(document.querySelectorAll("#story a")).toHaveLength(0);
        expect(document.querySelectorAll("#story img")).toHaveLength(0);
    });

    it("leaves no DOM behind after unmount", () => {
        const wrapper = mount(StorySection, { attachTo: document.body });
        wrapper.unmount();
        expect(document.getElementById("story")).toBeNull();
    });
});

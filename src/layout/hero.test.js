import { afterEach, describe, expect, it } from "vitest";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import HeroSection from "./HeroSection.vue";

enableAutoUnmount(afterEach);

const mountHero = () => mount(HeroSection, { attachTo: document.body });
const squash = (el) => el.textContent.replace(/\s+/g, " ").trim();

describe("HeroSection", () => {
    it("keeps the published ids, landmark label and decorative grid", () => {
        const wrapper = mountHero();
        const section = document.querySelector("section#top");
        expect(section.className).toBe("hero mode-deep blueprint");
        expect(section.getAttribute("aria-labelledby")).toBe("hero-heading");
        const grid = section.querySelector(".blueprint-grid");
        expect(grid.getAttribute("aria-hidden")).toBe("true");
        expect(section.querySelector(".hero-top")).not.toBeNull();
        expect(wrapper.vm.root).toBe(section);
    });

    it("renders the heading and the statement with SOFTWARE in its own span", () => {
        mountHero();
        const h1 = document.querySelector("h1#hero-heading");
        expect(h1.className).toBe("hollow");
        expect(h1.innerHTML).toBe("I drew<br>buildings.");
        const statement = document.querySelector(".hero-body > p.hero-statement");
        expect(squash(statement)).toBe("Now I build SOFTWARE");
        expect(statement.querySelector("span").textContent).toBe("SOFTWARE");
    });

    it("renders the label, years line, dimension rule and the second Resume link", () => {
        mountHero();
        const licence = document.querySelector(".hero-bottom > .hero-licence");
        const label = licence.querySelector("p.label");
        expect(label.innerHTML).toBe(
            'Licensed architect turned full-stack &amp; AI engineer<br><span class="hero-years">5+ yrs shipping production software</span>',
        );
        expect(label.querySelector("br")).not.toBeNull();
        expect(label.querySelector("span.hero-years").textContent).toBe(
            "5+ yrs shipping production software",
        );
        expect(licence.querySelector(".dimension").getAttribute("aria-hidden")).toBe("true");
        const resume = licence.querySelector("a.primary.label");
        expect(resume.textContent).toBe("Resume");
        expect(resume.getAttribute("href")).toBe("cv.pdf");
        expect(resume.getAttribute("target")).toBe("_blank");
        expect(resume.getAttribute("rel")).toBe("noopener");
        const resumes = [...document.querySelectorAll("#top a[href='cv.pdf']")];
        expect(resumes).toHaveLength(2);
        for (const a of resumes) expect(a.textContent).toBe("Resume");
    });

    it("renders the title block as four dt/dd pairs, with the location on two lines", () => {
        mountHero();
        const block = document.querySelector(".hero-bottom > dl.title-block");
        const rows = [...block.children];
        expect(rows.every((row) => row.tagName === "DIV")).toBe(true);
        expect(
            rows.map((row) => [
                row.querySelector("dt").textContent,
                row.querySelector("dt").className,
                row.querySelector("dd").textContent,
            ]),
        ).toEqual([
            ["Drawn", "label", "2015 · PRC"],
            ["Built", "label", "2026 · TS + AI"],
            ["Sheet", "label", "01 / 05"],
            ["Location", "label", "Metro Manila, PH" + "UTC+8 · Remote / Hybrid"],
        ]);
        expect(rows[3].querySelector("dd").innerHTML).toBe(
            "Metro Manila, PH<br>UTC+8 · Remote / Hybrid",
        );
        expect(rows[0].querySelector("dd").querySelector("br")).toBeNull();
    });

    it("leaves no DOM behind after unmount", () => {
        const wrapper = mountHero();
        wrapper.unmount();
        expect(document.getElementById("top")).toBeNull();
    });
});

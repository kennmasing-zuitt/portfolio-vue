import { afterEach, describe, expect, it } from "vitest";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import App from "../App.vue";
import MobileHeader from "./MobileHeader.vue";
import SideRail from "./SideRail.vue";

enableAutoUnmount(afterEach);

afterEach(() => {
    window.history.replaceState(null, "", "/");
});

const mountApp = () => mount(App, { attachTo: document.body });

// [text, href, target, rel] as published on the live page (docs/migration/content-inventory.md).
const EXT = ["_blank", "noopener"];
const NONE = [null, null];
const GITHUB = ["https://github.com/kennmasing-zuitt", ...EXT];
const LINKEDIN = ["https://www.linkedin.com/in/kennmasing", ...EXT];
const CV = ["cv.pdf", ...EXT];
const MAIL = ["mailto:kennethmasing@gmail.com", ...NONE];

const sectionRows = (numbered) =>
    [
        ["Story", "#story"],
        ["Work", "#work"],
        ["How I work", "#how-i-work"],
        ["Toolbelt", "#toolbelt"],
        ["Contact", "#contact"],
    ].map(([label, href], i) => [numbered ? `0${i + 1}${label}` : label, href, ...NONE]);

const TABLES = {
    "header.mobile-header": [["Kenneth Masing", "#top", ...NONE]],
    "dialog#mobile-menu": [
        ...sectionRows(true),
        ["Let's build", "#contact", ...NONE],
        ["Download CV (PDF)", ...CV],
        ["GitHub", ...GITHUB],
        ["LinkedIn", ...LINKEDIN],
        ["Email", ...MAIL],
    ],
    "section#top": [
        ["Kenneth Masing", "#top", ...NONE],
        ...sectionRows(false),
        ["Resume", ...CV],
        ["Resume", ...CV],
    ],
    "aside.rail": [
        ["KennethMarvinMasing", "#top", ...NONE],
        ...sectionRows(true),
        ["Let's build", "#contact", ...NONE],
        ["Download CV (PDF)", ...CV],
        ["GitHub", ...GITHUB],
        ["LinkedIn", ...LINKEDIN],
        ["Email", ...MAIL],
    ],
    "footer#contact": [
        ["Email me", ...MAIL],
        ["GitHub", ...GITHUB],
        ["LinkedIn", ...LINKEDIN],
        ["CV (PDF)", ...CV],
        ["FIGMA ↗", "https://www.figma.com/design/vBz92oszjc6LmBYQ8lDVmv", ...EXT],
        ["GitHub ↗", "https://github.com/kennmasing-zuitt/portfolio-revamp", ...EXT],
    ],
};

const rows = (root) =>
    [...root.querySelectorAll("a[href]")].map((a) => [
        a.textContent.replace(/\s+/g, " ").trim(),
        a.getAttribute("href"),
        a.getAttribute("target"),
        a.getAttribute("rel"),
    ]);

describe("shared layout landmarks", () => {
    it("renders the shell in live DOM order, dialog closed", () => {
        const wrapper = mountApp();
        const order = [...document.body.firstElementChild.children]
            .filter((el) =>
                el.matches("a.skip-link, header, dialog, section, div.body-layout, footer"),
            )
            .map((el) => el.tagName.toLowerCase() + (el.id ? `#${el.id}` : ""));
        expect(order).toEqual([
            "a",
            "header",
            "dialog#mobile-menu",
            "section#top",
            "div",
            "footer#contact",
        ]);
        const layout = document.querySelector("div.body-layout");
        expect([...layout.children].map((el) => el.tagName.toLowerCase())).toEqual([
            "aside",
            "main",
        ]);
        expect(layout.querySelector("aside.rail")).not.toBeNull();
        expect(layout.querySelector("main#main")).not.toBeNull();
        expect(document.querySelector("#mobile-menu").hasAttribute("open")).toBe(false);
        expect(
            [...document.querySelectorAll("nav")].map((n) => n.getAttribute("aria-label")),
        ).toEqual(["Mobile navigation", "Primary navigation", "Section navigation"]);
        wrapper.unmount();
    });

    it("keeps the section landmarks labelled by their headings", () => {
        const wrapper = mountApp();
        for (const [selector, heading] of [
            ["section#top", "hero-heading"],
            ["footer#contact", "contact-heading"],
        ]) {
            const el = document.querySelector(selector);
            expect(el.getAttribute("aria-labelledby")).toBe(heading);
            expect(document.getElementById(heading)).not.toBeNull();
        }
        expect(document.querySelector("h1#hero-heading").textContent).toBe("I drew" + "buildings.");
        wrapper.unmount();
    });
});

describe("shared layout links", () => {
    it("matches the published link table in every region", () => {
        const wrapper = mountApp();
        for (const [selector, table] of Object.entries(TABLES)) {
            expect(rows(document.querySelector(selector)), selector).toEqual(table);
        }
        wrapper.unmount();
    });

    it("never opens a new tab without rel=noopener, and counts contact links", () => {
        const wrapper = mountApp();
        const shell = [...document.querySelectorAll("a[href]")];
        for (const a of shell.filter((el) => el.getAttribute("target") === "_blank")) {
            expect(a.getAttribute("rel"), a.textContent).toBe("noopener");
        }
        expect(shell.filter((a) => a.getAttribute("href").startsWith("mailto:"))).toHaveLength(3);
        expect(shell.filter((a) => a.getAttribute("href") === "cv.pdf")).toHaveLength(5);
        wrapper.unmount();
    });

    it("resolves every #href to an element, with the published section ids", () => {
        const wrapper = mountApp();
        const hashes = new Set(
            [...document.querySelectorAll("a[href^='#']")].map((a) => a.getAttribute("href")),
        );
        for (const hash of hashes) {
            expect(document.querySelector(hash), hash).not.toBeNull();
        }
        for (const id of ["top", "story", "work", "how-i-work", "toolbelt", "contact", "main"]) {
            expect(document.getElementById(id), id).not.toBeNull();
        }
        expect(document.getElementById("menu-toggle")).not.toBeNull();
        expect(document.getElementById("menu-close")).not.toBeNull();
        wrapper.unmount();
    });
});

describe("shared layout controls", () => {
    it("labels the toggle, the close button, the title links and the decorative icons", () => {
        const wrapper = mountApp();
        const toggle = document.getElementById("menu-toggle");
        expect(toggle.getAttribute("aria-label")).toBe("Open navigation menu");
        expect(toggle.getAttribute("aria-controls")).toBe("mobile-menu");
        expect(toggle.getAttribute("aria-expanded")).toBe("false");
        expect(toggle.querySelector("span").getAttribute("aria-hidden")).toBe("true");
        expect(document.getElementById("menu-close").getAttribute("aria-label")).toBe(
            "Close navigation menu",
        );
        expect(
            [...document.querySelectorAll("a.title-link")].map((a) => a.getAttribute("aria-label")),
        ).toEqual([
            "Figma design file (opens in a new tab)",
            "Portfolio source on GitHub (opens in a new tab)",
        ]);
        // The Work section's images are covered by work.test.js (one has a published alt text).
        const shellImages = [...document.querySelectorAll("img")].filter(
            (i) => !i.closest("#work"),
        );
        for (const img of shellImages) {
            expect(img.getAttribute("alt"), img.getAttribute("src")).toBe("");
        }
        const sizes = shellImages.map((i) => i.getAttribute("width"));
        expect(sizes.filter((w) => w === "24")).toHaveLength(6);
        expect(sizes.filter((w) => w === "16")).toHaveLength(1);
        for (const grid of document.querySelectorAll(".blueprint-grid")) {
            expect(grid.getAttribute("aria-hidden")).toBe("true");
        }
        wrapper.unmount();
    });

    it("keeps the published rail, dialog and footer copy", () => {
        const wrapper = mountApp();
        const rail = document.querySelector("aside.rail");
        expect(rail.querySelector(".role").textContent).toBe("Full-stack & AI engineer");
        expect(rail.querySelector(".status").textContent).toBe("Open for work");
        expect(rail.querySelector(".coordinates").innerHTML).toBe(
            "Metro Manila, PH<br>UTC+8 · Remote / Hybrid",
        );
        expect(document.querySelector("#mobile-menu .small").textContent).toBe(
            "Licensed architect, PRC 2015",
        );
        const pairs = [...document.querySelectorAll("footer#contact dl.title-block > div")].map(
            (d) => [
                d.querySelector("dt").textContent,
                d.querySelector("dd").textContent.replace(/\s+/g, " ").trim(),
            ],
        );
        expect(pairs).toEqual([
            ["Drawn by", "K. M. Masing"],
            ["Sheet", "05 / 05"],
            ["Updated", "2026-12-01"],
            ["Scale", "1 : 1"],
            ["Location", "Metro Manila, PH" + "UTC+8 · Remote / Hybrid"],
            ["©", "2026"],
            ["Drawings", "FIGMA ↗"],
            ["Source", "GitHub ↗"],
        ]);
        expect(document.querySelector("footer#contact h2").textContent).toBe("Let's build.");
        wrapper.unmount();
    });
});

describe("state hooks and refs", () => {
    it("MobileHeader binds expanded to aria-expanded and emits toggle", async () => {
        const wrapper = mount(MobileHeader);
        const button = wrapper.get("#menu-toggle");
        expect(button.attributes("aria-expanded")).toBe("false");
        await button.trigger("click");
        expect(wrapper.emitted("toggle")).toHaveLength(1);
        await wrapper.setProps({ expanded: true });
        expect(button.attributes("aria-expanded")).toBe("true");
        expect(wrapper.vm.toggleButton).toBe(button.element);
        wrapper.unmount();
    });

    it("SideRail marks only the current link and can hide the CTA", async () => {
        const wrapper = mount(SideRail);
        expect(wrapper.findAll("[aria-current]")).toHaveLength(0);
        const cta = wrapper.get("a.primary");
        expect(cta.attributes("style")).toBeUndefined();
        expect(cta.attributes("tabindex")).toBeUndefined();

        await wrapper.setProps({ current: "work" });
        const current = wrapper.findAll("[aria-current]");
        expect(current).toHaveLength(1);
        expect(current[0].attributes("href")).toBe("#work");
        expect(current[0].attributes("aria-current")).toBe("true");

        await wrapper.setProps({ ctaHidden: true });
        expect(cta.attributes("style")).toContain("visibility: hidden");
        expect(cta.attributes("tabindex")).toBe("-1");

        expect(wrapper.vm.root).toBe(wrapper.element);
        expect(wrapper.vm.cta).toBe(cta.element);
        expect(wrapper.vm.links).toHaveLength(5);
        wrapper.unmount();
    });

    it("exposes the dialog, hero and footer refs, and unmounts cleanly", () => {
        const wrapper = mountApp();
        const refs = wrapper.findComponent({ name: "MobileMenu" }).vm;
        expect(refs.dialog).toBe(document.getElementById("mobile-menu"));
        expect(refs.closeButton).toBe(document.getElementById("menu-close"));
        expect(refs.links()).toHaveLength(10);
        expect(wrapper.findComponent({ name: "SiteFooter" }).vm.cta.textContent).toBe("Email me");
        expect(wrapper.findComponent({ name: "HeroSection" }).vm.root).toBe(
            document.getElementById("top"),
        );
        expect(wrapper.findComponent({ name: "TopBar" }).vm.root.className).toBe("hero-top");
        wrapper.unmount();
        expect(document.body.querySelector("#mobile-menu")).toBeNull();
    });
});

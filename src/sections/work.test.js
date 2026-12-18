import { afterEach, describe, expect, it } from "vitest";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import WorkSection from "./WorkSection.vue";

enableAutoUnmount(afterEach);

const squash = (el) => el.textContent.replace(/\s+/g, " ").trim();
const mountWork = (props = {}) => mount(WorkSection, { attachTo: document.body, props });
const cards = () => [...document.querySelectorAll("#work article.project")];

describe("WorkSection", () => {
    it("keeps the published section id, class, heading and meta", () => {
        const wrapper = mountWork();
        const section = document.querySelector("section#work");
        expect(section.className).toBe("section work");
        expect(section.getAttribute("aria-labelledby")).toBe("work-heading");
        expect(wrapper.vm.root).toBe(section);
        const top = section.querySelector("div.section-top");
        expect(top.querySelector("h2#work-heading.label").textContent).toBe("Selected work");
        expect(top.querySelector("p.meta").textContent).toBe("98 ticketed PRs shipped");
    });

    it("keeps the published child order and group labels", () => {
        mountWork();
        const section = document.querySelector("#work");
        expect(
            [...section.children].map(
                (el) => el.tagName.toLowerCase() + "." + [...el.classList].join("."),
            ),
        ).toEqual([
            "div.section-top",
            "article.project.featured",
            "p.label.work-group",
            "div.project-row.two",
            "p.label.work-group",
            "div.project-row.three",
        ]);
        expect([...section.querySelectorAll("p.work-group")].map((p) => p.textContent)).toEqual([
            "In progress",
            "Client & early work",
        ]);
        expect(section.querySelectorAll(".project-row.two > article")).toHaveLength(2);
        expect(section.querySelectorAll(".project-row.three > article")).toHaveLength(3);
        expect(cards()).toHaveLength(6);
    });

    it("renders titles, metas, descriptions, chips and statuses as published", () => {
        mountWork();
        const rows = cards().map((card) => [
            card.querySelector(".meta").textContent,
            card.querySelector("h3").textContent,
            card.querySelector(".description").textContent,
            [...card.querySelectorAll("ul.chips > li")].map((li) => li.textContent),
            card.querySelector(".project-footer > p.status").textContent,
        ]);
        expect(rows).toEqual([
            [
                "_01 \u00a0 2026 \u2013 now",
                "Masing's Business Platform",
                "Staff app, GraphQL API and booking site, deployed per client with one command.",
                ["Next.js", "GraphQL", "Terraform"],
                "Live in 3 branches",
            ],
            [
                "_02 \u00a0 2026",
                "Agentic Loop",
                "An AI software factory: Slack request in, reviewed pull request out, with a human approval at each gate. Private repo.",
                ["LangGraph", "Claude API", "Postgres"],
                "In progress",
            ],
            [
                "_03 \u00a0 2026",
                "Hollow Hall",
                "Event booking app with events, VIP tickets, checkout and an admin area. Runs on demo data until the Express API ships.",
                ["Vue.js", "Express", "TypeScript"],
                "Build ongoing",
            ],
            [
                "_04 \u00a0 2026",
                "Kisetsu Spa",
                "Client site built from the owner's Figma design.",
                ["HTML", "CSS", "Figma"],
                "Live",
            ],
            [
                "_05 \u00a0 2026",
                "Hiraya",
                "Booking site for a made-up Philippine airline.",
                ["HTML", "CSS", "Bootstrap 5"],
                "Live",
            ],
            [
                "_06 \u00a0 2019",
                "AltMobility",
                "Static site for a Filipino commuter advocacy group.",
                ["HTML", "Sass", "Bootstrap"],
                "Live",
            ],
        ]);
        // Straight apostrophes, as on live (unlike Story).
        expect(document.querySelector("#work").textContent).not.toContain("\u2019");
    });

    it("renders the delivery block on the featured card only", () => {
        mountWork();
        const blocks = document.querySelectorAll("#work .delivery");
        expect(blocks).toHaveLength(1);
        expect(blocks[0].closest("article").classList.contains("featured")).toBe(true);
        expect(blocks[0].querySelector("strong").textContent).toBe("6 DAYS");
        expect(blocks[0].querySelector("span.label").textContent).toBe("POS MVP to production");
    });

    it("renders 13 links with label, href, new tab, noopener and a 24px decorative icon", () => {
        mountWork();
        const rows = [...document.querySelectorAll("#work a.link-tile")].map((a) => {
            const img = a.querySelector("img");
            return {
                label: a.getAttribute("aria-label"),
                href: a.getAttribute("href"),
                target: a.getAttribute("target"),
                rel: a.getAttribute("rel"),
                icon: img.getAttribute("src"),
                alt: img.getAttribute("alt"),
                size: [img.getAttribute("width"), img.getAttribute("height")],
                inFooter: Boolean(a.closest(".project-footer > .project-links")),
            };
        });
        expect(rows).toHaveLength(13);
        for (const r of rows) {
            expect(r.target, r.label).toBe("_blank");
            expect(r.rel, r.label).toBe("noopener");
            expect(r.alt, r.label).toBe("");
            expect(r.size, r.label).toEqual(["24", "24"]);
            expect(r.inFooter, r.label).toBe(true);
        }
        expect(rows.map((r) => [r.label, r.href, r.icon])).toEqual([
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

    it("renders each MP4 preview with its poster, as live's markup does before its script runs", () => {
        mountWork();
        const media = cards().map((card) =>
            card.querySelector(".project-media > video, .project-media > img"),
        );
        expect(media.map((el) => el.tagName)).toEqual([
            "VIDEO",
            "IMG",
            "VIDEO",
            "VIDEO",
            "VIDEO",
            "VIDEO",
        ]);
        const videos = media.filter((el) => el.tagName === "VIDEO");
        expect(
            videos.map((v) => [
                v.getAttribute("poster"),
                v.querySelector("source").getAttribute("src"),
                v.getAttribute("width"),
                v.getAttribute("height"),
            ]),
        ).toEqual([
            ["assets/media/staging-hub-poster.jpg", "assets/media/staging-hub.mp4", "560", "364"],
            ["assets/media/hollow-hall-poster.jpg", "assets/media/hollow-hall.mp4", "560", "364"],
            ["assets/media/kisetsu-spa-poster.jpg", "assets/media/kisetsu-spa.mp4", "560", "364"],
            ["assets/media/hiraya-poster.jpg", "assets/media/hiraya.mp4", "560", "307"],
            ["assets/media/altmobility-poster.jpg", "assets/media/altmobility.mp4", "560", "364"],
        ]);
        for (const v of videos) {
            for (const name of ["autoplay", "muted", "loop", "playsinline"]) {
                expect(v.hasAttribute(name), name).toBe(true);
            }
            expect(v.getAttribute("preload")).toBe("metadata");
            expect(v.getAttribute("aria-hidden")).toBe("true");
            expect(v.muted).toBe(true);
            expect(v.querySelectorAll("source")).toHaveLength(1);
            expect(v.querySelector("source").getAttribute("type")).toBe("video/mp4");
            expect(v.querySelector("source").hasAttribute("data-src")).toBe(false);
        }
    });

    it("keeps the Agentic Loop card as a lazy image with the published alt", () => {
        mountWork();
        const img = cards()[1].querySelector(".project-media > img");
        expect(img.getAttribute("src")).toBe("assets/media/agentic-loop-diagram.webp");
        expect(img.getAttribute("alt")).toBe("Agentic Loop multi-agent architecture diagram");
        expect([img.getAttribute("width"), img.getAttribute("height")]).toEqual(["1600", "1000"]);
        expect(img.getAttribute("loading")).toBe("lazy");
    });

    it("posterOnly renders live's reduced-motion end state: no autoplay, data-src, poster kept", () => {
        mountWork({ posterOnly: true });
        const videos = [...document.querySelectorAll("#work video")];
        expect(videos).toHaveLength(5);
        for (const v of videos) {
            expect(v.hasAttribute("autoplay")).toBe(false);
            expect(v.getAttribute("poster")).toMatch(/^assets\/media\/.+-poster\.jpg$/);
            const source = v.querySelector("source");
            expect(source.hasAttribute("src")).toBe(false);
            expect(source.getAttribute("data-src")).toMatch(/^assets\/media\/.+\.mp4$/);
            expect(source.getAttribute("type")).toBe("video/mp4");
        }
    });

    it("videos() returns the five videos in DOM order", () => {
        const wrapper = mountWork();
        const list = wrapper.vm.videos();
        expect(list).toHaveLength(5);
        expect(list).toEqual([...document.querySelectorAll("#work video")]);
        expect(list.map((v) => v.getAttribute("poster"))[3]).toBe("assets/media/hiraya-poster.jpg");
    });

    it("adds no stats or extra text beyond the published copy", () => {
        mountWork();
        const text = squash(document.querySelector("#work"));
        expect(text.startsWith("Selected work98 ticketed PRs shipped_01 2026 – nowMasing's")).toBe(
            true,
        );
        expect(document.querySelectorAll("#work h3")).toHaveLength(6);
        expect(document.querySelectorAll("#work [hidden]")).toHaveLength(0);
    });

    it("leaves no DOM behind after unmount", () => {
        const wrapper = mountWork();
        wrapper.unmount();
        expect(document.getElementById("work")).toBeNull();
        expect(document.querySelectorAll("video")).toHaveLength(0);
    });
});

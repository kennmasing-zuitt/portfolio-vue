import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";
import App from "../App.vue";
import { activeSectionId, isFooterCtaVisible } from "./useSectionNav.js";

const IDS = ["story", "work", "how-i-work", "toolbelt", "contact"];
const LINE = 315; // 0.35 * 900

const rect = (top, bottom = top + 100) => ({ top, bottom, left: 0, right: 0, width: 0, height: 0 });

// Records every observer the app creates; `trigger` runs the callback like the browser would.
const observers = [];
class CapturingObserver {
    constructor(callback, options) {
        this.callback = callback;
        this.options = options;
        this.targets = [];
        this.disconnect = vi.fn();
        observers.push(this);
    }
    observe(el) {
        this.targets.push(el);
    }
    unobserve() {}
}

// Page layout the mocked rects read: each section top and the footer CTA rect.
const layout = { tops: {}, cta: rect(5000) };

function placeSections(tops) {
    layout.tops = { ...tops };
}
function scrollTo(y) {
    // A fixed page: story at 700, work 1600+..., relative to the viewport top = pageTop - y.
    const pageTops = { story: 700, work: 1722, "how-i-work": 3536, toolbelt: 4436, contact: 5398 };
    placeSections(Object.fromEntries(IDS.map((id) => [id, pageTops[id] - y])));
}

let scrollSpy;
let unscrollSpy;
let wrapper;

beforeEach(() => {
    observers.length = 0;
    vi.stubGlobal("IntersectionObserver", CapturingObserver);
    window.innerHeight = 900;
    layout.cta = rect(5000);
    scrollTo(0);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function () {
        if (this.matches?.("footer .primary")) return layout.cta;
        if (this.id in layout.tops) return rect(layout.tops[this.id]);
        return rect(0);
    });
    scrollSpy = vi.spyOn(window, "addEventListener");
    unscrollSpy = vi.spyOn(window, "removeEventListener");
});

afterEach(() => {
    wrapper?.unmount();
    wrapper = null;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

const mountApp = () => (wrapper = mount(App, { attachTo: document.body }));
const currentIds = () =>
    [...document.querySelectorAll(".rail nav a")]
        .filter((a) => a.getAttribute("aria-current") === "true")
        .map((a) => a.hash.slice(1));
const railCta = () => document.querySelector(".rail .primary");
const footerCta = () => document.querySelector("footer .primary");
const scrollListeners = () => scrollSpy.mock.calls.filter(([type]) => type === "scroll");
const fire = (y) => {
    scrollTo(y);
    window.dispatchEvent(new Event("scroll"));
};

describe("activeSectionId", () => {
    const at = (...tops) => IDS.map((id, i) => ({ id, top: tops[i] }));

    it("defaults to the first section when none is at or above the line", () => {
        expect(activeSectionId(at(700, 1700, 3500, 4400, 5400), LINE)).toBe("story");
        expect(activeSectionId([], LINE)).toBeNull();
    });

    it("picks the last section whose top is at or above the line", () => {
        expect(activeSectionId(at(-900, 100, 3000, 4000, 5000), LINE)).toBe("work");
        expect(activeSectionId(at(-900, -800, -100, 100, 5000), LINE)).toBe("toolbelt");
        expect(activeSectionId(at(-900, -800, -100, 100, 200), LINE)).toBe("contact");
    });

    it("treats the line itself as above, one pixel more as below (boundary)", () => {
        expect(activeSectionId(at(-500, 315, 3000, 4000, 5000), LINE)).toBe("work");
        expect(activeSectionId(at(-500, 316, 3000, 4000, 5000), LINE)).toBe("story");
        expect(activeSectionId(at(-500, 314, 3000, 4000, 5000), LINE)).toBe("work");
    });
});

describe("isFooterCtaVisible", () => {
    it("is true only while the rect intersects the viewport", () => {
        expect(isFooterCtaVisible(rect(899, 940), 900)).toBe(true);
        expect(isFooterCtaVisible(rect(10, 1), 900)).toBe(true);
        expect(isFooterCtaVisible(rect(900, 940), 900)).toBe(false);
        expect(isFooterCtaVisible(rect(-40, 0), 900)).toBe(false);
        expect(isFooterCtaVisible(rect(-40, 1), 900)).toBe(true);
    });
});

describe("useSectionNav in App", () => {
    it("registers nothing until the app is mounted", async () => {
        expect(observers).toHaveLength(0);
        expect(scrollListeners()).toHaveLength(0);
        mountApp();
        expect(observers).toHaveLength(1);
        expect(scrollListeners()).toHaveLength(1);
    });

    it("observes the five sections in order with the live options", () => {
        mountApp();
        const [observer] = observers;
        expect(observer.options).toEqual({ rootMargin: "-10% 0px -55% 0px", threshold: [0, 1] });
        expect(observer.targets.map((el) => el.id)).toEqual(IDS);
        expect(observer.targets[4]).toBe(document.querySelector("footer#contact"));
        const [, , options] = scrollListeners()[0];
        expect(options).toEqual({ passive: true });
    });

    it("marks Story current at mount and no other rail link", () => {
        mountApp();
        return wrapper.vm.$nextTick().then(() => {
            expect(currentIds()).toEqual(["story"]);
            expect(
                document.querySelector('.rail nav a[href="#story"]').getAttribute("aria-current"),
            ).toBe("true");
        });
    });

    it("follows the scroll position, one link at a time", async () => {
        mountApp();
        const steps = [
            [0, "story"],
            [800, "story"],
            [1622, "work"],
            [3436, "how-i-work"],
            [4336, "toolbelt"],
            [5058, "toolbelt"], // contact top is at 340px, below the line
        ];
        for (const [y, id] of steps) {
            fire(y);
            await wrapper.vm.$nextTick();
            expect(currentIds(), `scrollY ${y}`).toEqual([id]);
        }
        fire(5100); // contact top 298px
        await wrapper.vm.$nextTick();
        expect(currentIds()).toEqual(["contact"]);
    });

    it("switches exactly at the line (6px pair around Work)", async () => {
        mountApp();
        fire(1722 - LINE + 6); // work top 6px above the line
        await wrapper.vm.$nextTick();
        expect(currentIds()).toEqual(["work"]);
        fire(1722 - LINE - 6); // 6px below
        await wrapper.vm.$nextTick();
        expect(currentIds()).toEqual(["story"]);
    });

    it("updates from the observer callback too, and never marks other links", async () => {
        mountApp();
        scrollTo(3436);
        observers[0].callback([], observers[0]);
        await wrapper.vm.$nextTick();
        expect(currentIds()).toEqual(["how-i-work"]);
        expect(document.querySelectorAll('[aria-current="true"]')).toHaveLength(1);
        expect(
            document.querySelectorAll(".hero-top [aria-current], #mobile-menu [aria-current]"),
        ).toHaveLength(0);
    });

    it("hides the rail CTA and drops it from keyboard order while the footer CTA is visible", async () => {
        mountApp();
        await wrapper.vm.$nextTick();
        expect(railCta().style.visibility).toBe("");
        expect(railCta().hasAttribute("tabindex")).toBe(false);

        layout.cta = rect(500, 540);
        window.dispatchEvent(new Event("scroll"));
        await wrapper.vm.$nextTick();
        expect(railCta().style.visibility).toBe("hidden");
        expect(railCta().getAttribute("tabindex")).toBe("-1");
        expect(footerCta().style.visibility).toBe("");
        expect(footerCta().hasAttribute("tabindex")).toBe(false);

        layout.cta = rect(1200, 1240);
        window.dispatchEvent(new Event("scroll"));
        await wrapper.vm.$nextTick();
        expect(railCta().style.visibility).toBe("");
        expect(railCta().hasAttribute("tabindex")).toBe(false);
    });

    it("counts a footer CTA exactly at the viewport edges as not visible", async () => {
        mountApp();
        for (const edge of [rect(900, 940), rect(-40, 0)]) {
            layout.cta = edge;
            window.dispatchEvent(new Event("scroll"));
            await wrapper.vm.$nextTick();
            expect(railCta().style.visibility, JSON.stringify(edge)).toBe("");
        }
    });

    it("disconnects the observer and removes the scroll listener on unmount", async () => {
        mountApp();
        const [, , options] = scrollListeners()[0];
        const handler = scrollListeners()[0][1];
        wrapper.unmount();
        wrapper = null;
        expect(observers[0].disconnect).toHaveBeenCalledTimes(1);
        expect(unscrollSpy).toHaveBeenCalledWith("scroll", handler, options);

        const rectCalls = Element.prototype.getBoundingClientRect.mock.calls.length;
        expect(() => window.dispatchEvent(new Event("scroll"))).not.toThrow();
        expect(Element.prototype.getBoundingClientRect.mock.calls.length).toBe(rectCalls);
    });
});

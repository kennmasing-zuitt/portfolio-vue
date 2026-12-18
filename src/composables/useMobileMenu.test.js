import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";
import App from "../App.vue";
import { installDialog, installMatchMedia } from "../test/helpers.js";

const DESKTOP = "(min-width: 1024px)";
let media;
let dialogApi;
let wrapper;

const $ = (selector) => document.querySelector(selector);
const toggle = () => $("#menu-toggle");
const dialog = () => $("#mobile-menu");
const focusables = () => [...dialog().querySelectorAll("a[href], button")];
const press = (target, init) =>
    target.dispatchEvent(
        new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init }),
    );

beforeEach(() => {
    media = installMatchMedia();
    dialogApi = installDialog(vi);
    wrapper = mount(App, { attachTo: document.body });
});

afterEach(() => {
    wrapper.unmount();
    media.restore();
    dialogApi.restore();
    document.body.classList.remove("menu-open");
});

const open = async () => {
    toggle().click();
    await wrapper.vm.$nextTick();
};

describe("mobile menu open and close (AC1)", () => {
    it("starts closed with aria-expanded false", () => {
        expect(toggle().getAttribute("aria-expanded")).toBe("false");
        expect(dialog().open).toBe(false);
        expect(dialogApi.showModal).not.toHaveBeenCalled();
    });

    it("opens as a modal, sets aria-expanded and menu-open, and focuses the close button", async () => {
        await open();
        expect(dialogApi.showModal).toHaveBeenCalledTimes(1);
        expect(dialog().open).toBe(true);
        expect(toggle().getAttribute("aria-expanded")).toBe("true");
        expect(document.body.classList.contains("menu-open")).toBe(true);
        expect(document.activeElement).toBe($("#menu-close"));
    });

    it("opens from the keyboard: Enter and Space on a button are a native click", async () => {
        // A browser turns Enter/Space on a focused <button> into a click; jsdom does not, so the click is the proof.
        toggle().focus();
        expect(document.activeElement).toBe(toggle());
        await open();
        expect(dialog().open).toBe(true);
    });

    it("does not call showModal again while open", async () => {
        await open();
        toggle().click();
        expect(dialogApi.showModal).toHaveBeenCalledTimes(1);
    });

    async function expectClosedAndRestored() {
        await wrapper.vm.$nextTick();
        expect(dialog().open).toBe(false);
        expect(toggle().getAttribute("aria-expanded")).toBe("false");
        expect(document.body.classList.contains("menu-open")).toBe(false);
        expect(document.activeElement).toBe(toggle());
    }

    it("closes with the close button", async () => {
        await open();
        $("#menu-close").click();
        await expectClosedAndRestored();
    });

    it("closes on Escape (cancel, then close)", async () => {
        await open();
        dialogApi.escape(dialog());
        await expectClosedAndRestored();
    });

    it("closes on every link click, including the CV and socials", async () => {
        const links = [...dialog().querySelectorAll("a[href]")];
        expect(links.length).toBeGreaterThan(8);
        for (const link of links) {
            // Stop the jsdom navigation attempt for external links; the dialog handler runs first on the dialog.
            link.addEventListener("click", (event) => event.preventDefault());
            await open();
            link.click();
            await expectClosedAndRestored();
        }
    });

    it("focuses the toggle with preventScroll", async () => {
        const focus = vi.spyOn(toggle(), "focus");
        await open();
        $("#menu-close").click();
        expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    });

    it("ignores clicks on non-link, non-button content", async () => {
        await open();
        $("#mobile-menu .role").click();
        expect(dialog().open).toBe(true);
    });
});

describe("focus containment, scroll lock and desktop (AC2)", () => {
    it("Tab on the last item wraps to the first", async () => {
        await open();
        const items = focusables();
        const last = items.at(-1);
        last.focus();
        const event = press(last, { key: "Tab" });
        expect(event).toBe(false);
        expect(document.activeElement).toBe(items[0]);
    });

    it("Shift+Tab on the first item wraps to the last", async () => {
        await open();
        const items = focusables();
        items[0].focus();
        const event = press(items[0], { key: "Tab", shiftKey: true });
        expect(event).toBe(false);
        expect(document.activeElement).toBe(items.at(-1));
    });

    it("leaves Tab in the middle, other keys and the wrong modifier alone", async () => {
        await open();
        const items = focusables();
        items[2].focus();
        expect(press(items[2], { key: "Tab" })).toBe(true);
        expect(press(items[2], { key: "Tab", shiftKey: true })).toBe(true);
        items.at(-1).focus();
        expect(press(items.at(-1), { key: "Tab", shiftKey: true })).toBe(true);
        expect(press(items.at(-1), { key: "Enter" })).toBe(true);
        items[0].focus();
        expect(press(items[0], { key: "Tab" })).toBe(true);
        expect(document.activeElement).toBe(items[0]);
    });

    it("keeps menu-open from open to close", async () => {
        expect(document.body.classList.contains("menu-open")).toBe(false);
        await open();
        expect(document.body.classList.contains("menu-open")).toBe(true);
        $("#menu-close").click();
        expect(document.body.classList.contains("menu-open")).toBe(false);
    });

    it("closes an open menu when the viewport becomes desktop", async () => {
        await open();
        media.set(DESKTOP, true);
        expect(dialog().open).toBe(false);
        await wrapper.vm.$nextTick();
        expect(toggle().getAttribute("aria-expanded")).toBe("false");
        expect(document.body.classList.contains("menu-open")).toBe(false);
    });

    it("does nothing on a desktop change while closed, or when going back to mobile", async () => {
        media.set(DESKTOP, true);
        expect(dialogApi.close).not.toHaveBeenCalled();
        media.set(DESKTOP, false);
        await open();
        media.set(DESKTOP, false);
        expect(dialog().open).toBe(true);
    });
});

describe("cleanup on unmount (AC5)", () => {
    it("removes every media listener it added, with the same handler", () => {
        const added = media.calls.filter((call) => call.op === "add");
        expect(new Set(added.map((call) => call.query))).toEqual(
            new Set([DESKTOP, "(prefers-reduced-motion: reduce)"]),
        );
        wrapper.unmount();
        for (const call of added) {
            const removed = media.calls.find(
                (other) =>
                    other.op === "remove" &&
                    other.query === call.query &&
                    other.handler === call.handler,
            );
            expect(removed, call.query).toBeTruthy();
        }
        expect(media.listeners(DESKTOP)).toBe(0);
        expect(media.listeners("(prefers-reduced-motion: reduce)")).toBe(0);
        wrapper = mount(App, { attachTo: document.body });
    });

    it("removes menu-open and closes an open dialog on unmount", async () => {
        await open();
        const el = dialog();
        wrapper.unmount();
        expect(document.body.classList.contains("menu-open")).toBe(false);
        expect(el.open).toBe(false);
        wrapper = mount(App, { attachTo: document.body });
    });

    it("no longer reacts to the toggle, the dialog or a media change after unmount", async () => {
        const toggleEl = toggle();
        const dialogEl = dialog();
        const closeButton = $("#menu-close");
        wrapper.unmount();
        dialogApi.showModal.mockClear();
        dialogApi.close.mockClear();
        toggleEl.click();
        closeButton.click();
        press(dialogEl, { key: "Tab" });
        media.set(DESKTOP, true);
        expect(dialogApi.showModal).not.toHaveBeenCalled();
        expect(dialogApi.close).not.toHaveBeenCalled();
        expect(document.body.classList.contains("menu-open")).toBe(false);
        wrapper = mount(App, { attachTo: document.body });
    });
});

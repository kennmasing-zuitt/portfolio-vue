import { afterEach, describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";
import App from "./App.vue";

afterEach(() => {
    vi.restoreAllMocks();
    window.history.replaceState(null, "", "/");
});

describe("App shell", () => {
    it("renders main#main with the published section ids in order", () => {
        const wrapper = mount(App, { attachTo: document.body });
        expect(document.querySelector("main#main")).not.toBeNull();
        const ids = [...document.querySelectorAll("section[id], footer[id]")].map((el) => el.id);
        expect(ids).toEqual(["top", "story", "work", "how-i-work", "toolbelt", "contact"]);
        wrapper.unmount();
    });

    it("has no Hollow Hall starter content and no page links", () => {
        const wrapper = mount(App);
        const text = wrapper.text();
        // "Hollow Hall" is a published Work card since PVUE-8, so only the starter's own text is checked.
        for (const word of ["Count", "Add One", "About"]) {
            expect(text).not.toContain(word);
        }
        expect(wrapper.find('a[href="/about"]').exists()).toBe(false);
        expect(wrapper.find("router-view").exists()).toBe(false);
        wrapper.unmount();
    });

    it("replaces an unknown path with / at mount", () => {
        window.history.replaceState(null, "", "/nope#work");
        const spy = vi.spyOn(window.history, "replaceState");
        const wrapper = mount(App);
        expect(spy).toHaveBeenCalledWith(null, "", "/#work");
        expect(window.location.pathname).toBe("/");
        wrapper.unmount();
    });

    it("does not touch history at /", () => {
        const spy = vi.spyOn(window.history, "replaceState");
        const wrapper = mount(App);
        expect(spy).not.toHaveBeenCalled();
        wrapper.unmount();
    });

    it("stops listening to popstate after unmount", () => {
        const wrapper = mount(App);
        wrapper.unmount();
        window.history.replaceState(null, "", "/later");
        window.dispatchEvent(new PopStateEvent("popstate"));
        expect(window.location.pathname).toBe("/later");
    });
});

import { describe, expect, it, vi } from "vitest";
import { defineComponent, h } from "vue";
import { mount } from "@vue/test-utils";
import { useEventListener } from "./useEventListener.js";

function setup(options) {
    const handler = vi.fn();
    const Probe = defineComponent({
        setup() {
            useEventListener(window, "resize", handler, options);
            return () => h("div");
        },
    });
    return { handler, wrapper: mount(Probe) };
}

describe("useEventListener", () => {
    it("calls the handler while mounted and not after unmount", () => {
        const { handler, wrapper } = setup();
        window.dispatchEvent(new Event("resize"));
        expect(handler).toHaveBeenCalledTimes(1);
        wrapper.unmount();
        window.dispatchEvent(new Event("resize"));
        expect(handler).toHaveBeenCalledTimes(1);
    });

    it("removes the same function with the same options", () => {
        const remove = vi.spyOn(window, "removeEventListener");
        const options = { passive: true };
        const { handler, wrapper } = setup(options);
        wrapper.unmount();
        expect(remove).toHaveBeenCalledWith("resize", handler, options);
        remove.mockRestore();
    });
});

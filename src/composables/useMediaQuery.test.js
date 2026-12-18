import { afterEach, describe, expect, it } from "vitest";
import { effectScope, nextTick } from "vue";
import { useMediaQuery } from "./useMediaQuery.js";
import { installMatchMedia } from "../test/helpers.js";

const QUERY = "(prefers-reduced-motion: reduce)";
let media;

afterEach(() => media?.restore());

describe("useMediaQuery", () => {
    it("starts from the current match and follows change events", async () => {
        media = installMatchMedia({ [QUERY]: true });
        const scope = effectScope();
        const matches = scope.run(() => useMediaQuery(QUERY));
        expect(matches.value).toBe(true);
        media.set(QUERY, false);
        await nextTick();
        expect(matches.value).toBe(false);
        media.set(QUERY, true);
        expect(matches.value).toBe(true);
        scope.stop();
    });

    it("removes the change listener it added, with the same handler, when the scope stops", () => {
        media = installMatchMedia();
        const scope = effectScope();
        const matches = scope.run(() => useMediaQuery(QUERY));
        expect(media.listeners(QUERY)).toBe(1);
        scope.stop();
        expect(media.listeners(QUERY)).toBe(0);
        const [added, removed] = media.calls;
        expect([added.op, added.type]).toEqual(["add", "change"]);
        expect([removed.op, removed.type]).toEqual(["remove", "change"]);
        expect(removed.handler).toBe(added.handler);
        media.set(QUERY, true);
        expect(matches.value).toBe(false);
    });

    it("is false and registers nothing when matchMedia is missing", () => {
        const original = window.matchMedia;
        window.matchMedia = undefined;
        try {
            const scope = effectScope();
            expect(scope.run(() => useMediaQuery(QUERY)).value).toBe(false);
            scope.stop();
        } finally {
            window.matchMedia = original;
        }
    });
});

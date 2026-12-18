import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import { mount } from "@vue/test-utils";
import App from "../App.vue";
import { installMatchMedia } from "../test/helpers.js";

const REDUCE = "(prefers-reduced-motion: reduce)";
let media;
let wrapper;
let load;
let play;
let pause;
const calls = [];

const videos = () => [...document.querySelectorAll("#work video")];
const sourceOf = (video) => video.querySelector("source");

// jsdom does not implement media playback; these spies record the order of load/play/pause.
function stubPlayback(playImpl = () => Promise.resolve()) {
    const proto = window.HTMLMediaElement.prototype;
    load = vi.spyOn(proto, "load").mockImplementation(() => calls.push("load"));
    play = vi.spyOn(proto, "play").mockImplementation(() => {
        calls.push("play");
        return playImpl();
    });
    pause = vi.spyOn(proto, "pause").mockImplementation(() => calls.push("pause"));
}

function mountApp(reduced) {
    media = installMatchMedia({ [REDUCE]: reduced });
    wrapper = mount(App, { attachTo: document.body });
}

beforeEach(() => {
    calls.length = 0;
});

afterEach(() => {
    wrapper.unmount();
    media.restore();
    vi.restoreAllMocks();
});

describe("reduced motion at mount (AC3)", () => {
    beforeEach(() => {
        stubPlayback();
        mountApp(true);
    });

    it("renders the five videos poster-only: no autoplay, data-src instead of src", () => {
        expect(videos()).toHaveLength(5);
        for (const video of videos()) {
            expect(video.hasAttribute("autoplay")).toBe(false);
            expect(video.getAttribute("poster")).toBeTruthy();
            expect(sourceOf(video).hasAttribute("src")).toBe(false);
            expect(sourceOf(video).getAttribute("data-src")).toMatch(/\.mp4$/);
        }
    });

    it("does not load, play or pause anything at mount", () => {
        expect(calls).toEqual([]);
    });
});

describe("preference changes at runtime (AC3)", () => {
    beforeEach(() => stubPlayback());

    it("allowed at mount renders autoplay and src, and leaves playback to the attribute", () => {
        mountApp(false);
        for (const video of videos()) {
            expect(video.hasAttribute("autoplay")).toBe(true);
            expect(sourceOf(video).getAttribute("src")).toMatch(/\.mp4$/);
            expect(sourceOf(video).hasAttribute("data-src")).toBe(false);
        }
        expect(calls).toEqual([]);
    });

    it("reduced to allowed restores src and autoplay, then loads and plays each video", async () => {
        mountApp(true);
        media.set(REDUCE, false);
        await nextTick();
        expect(videos()).toHaveLength(5);
        for (const video of videos()) {
            expect(video.hasAttribute("autoplay")).toBe(true);
            expect(sourceOf(video).getAttribute("src")).toMatch(/\.mp4$/);
            expect(sourceOf(video).hasAttribute("data-src")).toBe(false);
        }
        expect(load).toHaveBeenCalledTimes(5);
        expect(play).toHaveBeenCalledTimes(5);
        expect(calls).toEqual(Array.from({ length: 5 }, () => ["load", "play"]).flat());
    });

    it("allowed to reduced pauses, drops src and autoplay, then loads so only the poster shows", async () => {
        mountApp(false);
        media.set(REDUCE, true);
        await nextTick();
        for (const video of videos()) {
            expect(video.hasAttribute("autoplay")).toBe(false);
            expect(sourceOf(video).hasAttribute("src")).toBe(false);
            expect(sourceOf(video).getAttribute("data-src")).toMatch(/\.mp4$/);
        }
        expect(pause).toHaveBeenCalledTimes(5);
        expect(load).toHaveBeenCalledTimes(5);
        expect(play).not.toHaveBeenCalled();
        expect(calls).toEqual(Array.from({ length: 5 }, () => ["pause", "load"]).flat());
    });

    it("follows a full round trip and an unchanged event does nothing", async () => {
        mountApp(false);
        media.set(REDUCE, false);
        await nextTick();
        expect(calls).toEqual([]);
        media.set(REDUCE, true);
        await nextTick();
        media.set(REDUCE, false);
        await nextTick();
        expect(videos().every((v) => v.hasAttribute("autoplay"))).toBe(true);
        expect(sourceOf(videos()[0]).hasAttribute("src")).toBe(true);
    });
});

describe("motion allowed keeps the playback attributes and tolerates blocked autoplay (AC4)", () => {
    it("keeps muted, loop, playsinline and poster on all five videos", () => {
        stubPlayback();
        mountApp(false);
        for (const video of videos()) {
            expect(video.hasAttribute("muted")).toBe(true);
            expect(video.hasAttribute("loop")).toBe(true);
            expect(video.hasAttribute("playsinline")).toBe(true);
            expect(video.getAttribute("poster")).toBeTruthy();
        }
    });

    it("a rejected play() is caught and keeps the poster and attributes", async () => {
        const attempts = [];
        stubPlayback(() => {
            const attempt = Promise.reject(new DOMException("blocked", "NotAllowedError"));
            vi.spyOn(attempt, "catch");
            attempts.push(attempt);
            return attempt;
        });
        mountApp(true);
        media.set(REDUCE, false);
        await nextTick();
        expect(play).toHaveBeenCalledTimes(5);
        // Every rejected promise got a catch handler, so none is left unhandled.
        expect(attempts).toHaveLength(5);
        for (const attempt of attempts) expect(attempt.catch).toHaveBeenCalledTimes(1);
        for (const video of videos()) {
            expect(video.getAttribute("poster")).toBeTruthy();
            expect(video.hasAttribute("autoplay")).toBe(true);
            expect(video.hasAttribute("loop")).toBe(true);
            expect(sourceOf(video).hasAttribute("src")).toBe(true);
        }
    });

    it("copes with a play() that returns nothing", async () => {
        stubPlayback(() => undefined);
        mountApp(true);
        media.set(REDUCE, false);
        await nextTick();
        expect(play).toHaveBeenCalledTimes(5);
    });
});

describe("cleanup (AC5)", () => {
    it("stops reacting to the preference after unmount", async () => {
        stubPlayback();
        mountApp(false);
        expect(media.listeners(REDUCE)).toBe(1);
        wrapper.unmount();
        expect(media.listeners(REDUCE)).toBe(0);
        media.set(REDUCE, true);
        await nextTick();
        expect(calls).toEqual([]);
        wrapper = mount(App, { attachTo: document.body });
    });
});

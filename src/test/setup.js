// jsdom has no IntersectionObserver. Tests that mount App get an inert one; tests that
// need to see observers install their own capturing stub.
class InertIntersectionObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
        return [];
    }
}

globalThis.IntersectionObserver ??= InertIntersectionObserver;

// jsdom has no matchMedia. Tests that mount App get an inert one (nothing matches, nothing changes);
// tests that drive preferences install their own controllable stub.
globalThis.matchMedia ??= (query) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
});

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

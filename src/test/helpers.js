// Test doubles for what jsdom lacks (PVUE-12): a controllable matchMedia and a native-like <dialog>.

// Installs window.matchMedia. Each query gets one list; `set(query, matches)` fires its `change` listeners.
// `listeners(query)` exposes the live handlers and `calls` counts add/remove per query and handler, so a
// test can prove every add has a matching remove with the same handler.
export function installMatchMedia(initial = {}) {
    const state = new Map();
    const calls = [];
    const entry = (query) => {
        if (!state.has(query)) {
            const item = { matches: initial[query] ?? false, handlers: new Set() };
            item.list = {
                get matches() {
                    return item.matches;
                },
                media: query,
                addEventListener(type, handler) {
                    calls.push({ op: "add", query, type, handler });
                    item.handlers.add(handler);
                },
                removeEventListener(type, handler) {
                    calls.push({ op: "remove", query, type, handler });
                    item.handlers.delete(handler);
                },
            };
            state.set(query, item);
        }
        return state.get(query);
    };
    const original = window.matchMedia;
    window.matchMedia = (query) => entry(query).list;
    return {
        calls,
        listeners: (query) => entry(query).handlers.size,
        set(query, matches) {
            const item = entry(query);
            item.matches = matches;
            for (const handler of [...item.handlers]) handler({ matches, media: query });
        },
        restore() {
            window.matchMedia = original;
        },
    };
}

// jsdom has no HTMLDialogElement.showModal/close. These stand-ins keep the parts the app relies on:
// `open`, and a `close` event after closing (`cancel` first for Escape, like the browser). They are
// installed on the prototype and spied, so tests can count calls.
export function installDialog(vi) {
    const proto = window.HTMLDialogElement.prototype;
    const saved = { showModal: proto.showModal, close: proto.close };
    const showModal = vi.fn(function () {
        this.setAttribute("open", "");
    });
    const close = vi.fn(function () {
        if (!this.hasAttribute("open")) return;
        this.removeAttribute("open");
        this.dispatchEvent(new Event("close"));
    });
    proto.showModal = showModal;
    proto.close = close;
    return {
        showModal,
        close,
        // Escape on a modal dialog: a cancelable `cancel`, then close.
        escape(dialog) {
            const cancel = new Event("cancel", { cancelable: true });
            dialog.dispatchEvent(cancel);
            if (!cancel.defaultPrevented) dialog.close();
        },
        restore() {
            proto.showModal = saved.showModal;
            proto.close = saved.close;
        },
    };
}

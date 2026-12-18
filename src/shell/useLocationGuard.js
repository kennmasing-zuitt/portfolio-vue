import { normalizeLocation } from "../lib/location.js";
import { useEventListener } from "../composables/useEventListener.js";

// Applies the unknown-URL rule at mount and whenever history moves.
export function useLocationGuard(win = window) {
    const apply = () => {
        const next = normalizeLocation(win.location.pathname, win.location.hash);
        if (next !== null) win.history.replaceState(win.history.state, "", next);
    };
    apply();
    useEventListener(win, "popstate", apply);
    return apply;
}

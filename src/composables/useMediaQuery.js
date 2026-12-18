import { onScopeDispose, ref } from "vue";

// Reactive `matchMedia(query).matches`. The app is client-only, so the first render already has the
// right value. The change listener is removed, with the same handler, when the calling scope ends.
export function useMediaQuery(query) {
    const matches = ref(false);
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return matches;

    const list = window.matchMedia(query);
    matches.value = list.matches;
    const onChange = (event) => {
        matches.value = event.matches;
    };
    list.addEventListener("change", onChange);
    onScopeDispose(() => list.removeEventListener("change", onChange));
    return matches;
}

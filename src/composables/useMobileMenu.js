import { onMounted, onScopeDispose, ref, watch } from "vue";
import { useEventListener } from "./useEventListener.js";
import { useMediaQuery } from "./useMediaQuery.js";

// Same breakpoint as the live site.js and the `.mobile-header` / `.rail` CSS.
const DESKTOP_QUERY = "(min-width: 1024px)";
const FOCUSABLE = "a[href], button";

// Mobile menu behavior of the live site.js on the native <dialog>: showModal gives focus
// containment, Escape and background inertness; this adds the state around it.
//   toggle, dialog, closeButton: () => element (held by template refs)
// Returns `expanded`, which drives aria-expanded on the toggle. Every way of closing (close button,
// a link, Escape, desktop width) ends in the dialog's native `close` event, the single place where
// the state is reset and focus returns to the toggle.
// Nothing is registered before mount; listeners end with the scope, and an open menu is closed
// then so an unmount never leaves the page scroll-locked.
export function useMobileMenu({ toggle, dialog, closeButton }) {
    const expanded = ref(false);
    const isDesktop = useMediaQuery(DESKTOP_QUERY);

    onMounted(() => {
        const toggleEl = toggle();
        const dialogEl = dialog();
        const closeEl = closeButton();
        if (!toggleEl || !dialogEl || !closeEl) return;

        const closeMenu = () => {
            if (dialogEl.open) dialogEl.close();
        };

        useEventListener(toggleEl, "click", () => {
            if (dialogEl.open) return;
            dialogEl.showModal();
            expanded.value = true;
            document.body.classList.add("menu-open");
            closeEl.focus();
        });

        useEventListener(closeEl, "click", closeMenu);

        // Any link in the dialog closes it; the default navigation still runs.
        useEventListener(dialogEl, "click", (event) => {
            if (event.target instanceof Element && event.target.closest("a")) closeMenu();
        });

        // Tab wraps inside the dialog (live D7, D8).
        useEventListener(dialogEl, "keydown", (event) => {
            if (event.key !== "Tab") return;
            const focusable = [...dialogEl.querySelectorAll(FOCUSABLE)];
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        });

        useEventListener(dialogEl, "close", () => {
            expanded.value = false;
            document.body.classList.remove("menu-open");
            toggleEl.focus({ preventScroll: true });
        });

        // Switching to the desktop layout closes an open menu (live D13).
        watch(
            isDesktop,
            (desktop) => {
                if (desktop) closeMenu();
            },
            { flush: "sync" },
        );

        onScopeDispose(() => {
            closeMenu();
            document.body.classList.remove("menu-open");
        });
    });

    return { expanded };
}

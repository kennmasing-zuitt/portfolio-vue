import { onMounted, onScopeDispose, ref } from "vue";
import { useEventListener } from "./useEventListener.js";

// Same constants as the live site.js (updateSection and its IntersectionObserver).
const LINE_RATIO = 0.35;
const OBSERVER_OPTIONS = { rootMargin: "-10% 0px -55% 0px", threshold: [0, 1] };

// Active section: the last one whose top is at or above the line; the first one by default.
// `sections` is [{ id, top }] in page order.
export function activeSectionId(sections, line) {
    let active = sections[0]?.id ?? null;
    for (const section of sections) {
        if (section.top <= line) active = section.id;
    }
    return active;
}

// The rail CTA hides while the footer CTA intersects the viewport (edges do not count).
export function isFooterCtaVisible(rect, innerHeight) {
    return rect.top < innerHeight && rect.bottom > 0;
}

// Tracks the current section and the footer CTA for the side rail.
//   sections:  () => [{ id, el }] in page order (elements held by template refs)
//   footerCta: () => element of the footer "Email me" link
// Nothing is registered before mount; the observer and the scroll listener end with the scope.
export function useSectionNav({ sections, footerCta }) {
    const current = ref(null);
    const ctaHidden = ref(false);

    function update() {
        const entries = sections().filter((entry) => entry.el);
        if (entries.length === 0) return;
        const cta = footerCta();
        if (cta)
            ctaHidden.value = isFooterCtaVisible(cta.getBoundingClientRect(), window.innerHeight);
        current.value = activeSectionId(
            entries.map(({ id, el }) => ({ id, top: el.getBoundingClientRect().top })),
            window.innerHeight * LINE_RATIO,
        );
    }

    onMounted(() => {
        update();
        const observer = new IntersectionObserver(update, OBSERVER_OPTIONS);
        for (const { el } of sections()) if (el) observer.observe(el);
        onScopeDispose(() => observer.disconnect());
        useEventListener(window, "scroll", update, { passive: true });
    });

    return { current, ctaHidden, update };
}

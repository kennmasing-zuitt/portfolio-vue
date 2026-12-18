<script setup>
    import { ref } from "vue";
    import { useSectionNav } from "./composables/useSectionNav.js";
    import { useMobileMenu } from "./composables/useMobileMenu.js";
    import { useReducedMotionVideos } from "./composables/useReducedMotionVideos.js";
    import { useLocationGuard } from "./shell/useLocationGuard.js";
    import MobileHeader from "./layout/MobileHeader.vue";
    import MobileMenu from "./layout/MobileMenu.vue";
    import HeroSection from "./layout/HeroSection.vue";
    import SideRail from "./layout/SideRail.vue";
    import SiteFooter from "./layout/SiteFooter.vue";
    import StorySection from "./sections/StorySection.vue";
    import WorkSection from "./sections/WorkSection.vue";
    import HowIWorkSection from "./sections/HowIWorkSection.vue";
    import ToolbeltSection from "./sections/ToolbeltSection.vue";

    useLocationGuard();

    // Rail state (PVUE-11): the sections are the template refs below, in the rail's link order.
    const story = ref(null);
    const work = ref(null);
    const how = ref(null);
    const toolbelt = ref(null);
    const footer = ref(null);
    const { current, ctaHidden } = useSectionNav({
        sections: () => [
            { id: "story", el: story.value?.root },
            { id: "work", el: work.value?.root },
            { id: "how-i-work", el: how.value?.root },
            { id: "toolbelt", el: toolbelt.value?.root },
            { id: "contact", el: footer.value?.root },
        ],
        footerCta: () => footer.value?.cta,
    });

    // Mobile menu dialog and reduced-motion videos (PVUE-12), on the layout and media refs.
    const header = ref(null);
    const menu = ref(null);
    const { expanded } = useMobileMenu({
        toggle: () => header.value?.toggleButton,
        dialog: () => menu.value?.dialog,
        closeButton: () => menu.value?.closeButton,
    });
    const { posterOnly } = useReducedMotionVideos({ videos: () => work.value?.videos() ?? [] });
</script>

<template>
    <a class="skip-link" href="#main">Skip to content</a>
    <MobileHeader ref="header" :expanded="expanded" />
    <MobileMenu ref="menu" />
    <HeroSection />
    <div class="body-layout">
        <SideRail :current="current" :cta-hidden="ctaHidden" />
        <main id="main">
            <StorySection ref="story" />
            <WorkSection ref="work" :poster-only="posterOnly" />
            <HowIWorkSection ref="how" />
            <ToolbeltSection ref="toolbelt" />
        </main>
    </div>
    <SiteFooter ref="footer" />
</template>

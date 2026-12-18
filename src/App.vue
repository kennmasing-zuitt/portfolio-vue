<script setup>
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
</script>

<template>
    <a class="skip-link" href="#main">Skip to content</a>
    <MobileHeader />
    <MobileMenu />
    <HeroSection />
    <div class="body-layout">
        <SideRail />
        <main id="main">
            <StorySection />
            <WorkSection />
            <HowIWorkSection />
            <ToolbeltSection />
        </main>
    </div>
    <SiteFooter />
</template>

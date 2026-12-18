<script setup>
    import { useLocationGuard } from "./shell/useLocationGuard.js";
    import StorySection from "./sections/StorySection.vue";
    import WorkSection from "./sections/WorkSection.vue";
    import HowIWorkSection from "./sections/HowIWorkSection.vue";
    import ToolbeltSection from "./sections/ToolbeltSection.vue";
    import ContactSection from "./sections/ContactSection.vue";

    useLocationGuard();
</script>

<template>
    <div id="top">
        <a class="skip-link" href="#main">Skip to content</a>
        <main id="main">
            <StorySection />
            <WorkSection />
            <HowIWorkSection />
            <ToolbeltSection />
        </main>
        <ContactSection />
    </div>
</template>

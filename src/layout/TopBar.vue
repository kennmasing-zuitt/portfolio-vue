<script setup>
    import { ref } from "vue";
    import { CV_HREF, SECTION_LINKS } from "../shell/siteLinks.js";

    const root = ref(null);
    defineExpose({ root });
</script>

<template>
    <div ref="root" class="hero-top">
        <a class="brand" href="#top">Kenneth Masing</a>
        <nav aria-label="Primary navigation">
            <a v-for="link in SECTION_LINKS" :key="link.id" :href="`#${link.id}`"
                ><span class="nav-text">{{ link.label }}</span></a
            >
        </nav>
        <a class="primary label" :href="CV_HREF" target="_blank" rel="noopener">Resume</a>
    </div>
</template>

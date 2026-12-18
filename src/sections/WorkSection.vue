<template>
    <section id="work" ref="root" class="section work" aria-labelledby="work-heading">
        <div class="section-top">
            <h2 id="work-heading" class="label">{{ WORK.heading }}</h2>
            <p class="meta">{{ WORK.meta }}</p>
        </div>
        <ProjectCard :project="WORK.featured" featured :poster-only="posterOnly" />
        <template v-for="group in WORK.groups" :key="group.label">
            <p class="label work-group">{{ group.label }}</p>
            <div class="project-row" :class="group.row">
                <ProjectCard
                    v-for="project in group.projects"
                    :key="project.id"
                    :project="project"
                    :poster-only="posterOnly"
                />
            </div>
        </template>
    </section>
</template>
<script setup>
    import { ref } from "vue";
    import ProjectCard from "./ProjectCard.vue";
    import { WORK } from "../content/projects.js";

    defineProps({
        // Live's reduced-motion end state (poster only). `useReducedMotionVideos` (App.vue) drives it from matchMedia.
        posterOnly: { type: Boolean, default: false },
    });

    // Markup only: no listeners or observers. `useSectionNav` reads `root`; `useReducedMotionVideos` reads `videos()`.
    const root = ref(null);
    const videos = () => [...(root.value?.querySelectorAll("video") ?? [])];
    defineExpose({ root, videos });
</script>

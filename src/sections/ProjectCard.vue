<template>
    <article ref="root" class="project" :class="{ featured }">
        <div class="project-media">
            <ProjectMedia :media="project.media" :poster-only="posterOnly" />
        </div>
        <div class="project-content">
            <p class="meta">{{ project.number }} &nbsp; {{ project.year }}</p>
            <h3>{{ project.title }}</h3>
            <p class="description">{{ project.description }}</p>
            <div v-if="project.delivery" class="delivery">
                <strong>{{ project.delivery.strong }}</strong><span class="label">{{
                    project.delivery.label
                }}</span>
            </div>
            <ul class="chips">
                <li v-for="chip in project.chips" :key="chip">{{ chip }}</li>
            </ul>
            <div class="project-footer">
                <p class="status">{{ project.status }}</p>
                <div class="project-links">
                    <a
                        v-for="link in project.links"
                        :key="link.href"
                        class="link-tile"
                        :href="link.href"
                        :aria-label="link.label"
                        target="_blank"
                        rel="noopener"
                        ><img :src="link.icon" alt="" width="24" height="24"
                    /></a>
                </div>
            </div>
        </div>
    </article>
</template>
<script setup>
    import { ref } from "vue";
    import ProjectMedia from "./ProjectMedia.vue";

    defineProps({
        // See src/content/projects.js
        project: { type: Object, required: true },
        featured: { type: Boolean, default: false },
        posterOnly: { type: Boolean, default: false },
    });

    // Markup only: no listeners or observers.
    const root = ref(null);
    defineExpose({ root });
</script>

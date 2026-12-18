<script setup>
    import { ref } from "vue";
    import StoryTimeline from "./StoryTimeline.vue";
    import ExperienceCard from "./ExperienceCard.vue";
    import { EXPERIENCE } from "../content/story.js";

    // Markup only: no listeners or observers. PVUE-11 reads `root`.
    const root = ref(null);
    defineExpose({ root });
</script>

<template>
    <section id="story" ref="root" class="section story" aria-labelledby="story-heading">
        <h2 id="story-heading" class="label">Story</h2>
        <StoryTimeline />
        <ExperienceCard :experience="EXPERIENCE" />
    </section>
</template>

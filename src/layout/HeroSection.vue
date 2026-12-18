<script setup>
    import { ref } from "vue";
    import TopBar from "./TopBar.vue";

    // Top bar and heading only. The hero body (statement, licence, title block) is PVUE-7.
    const root = ref(null);
    defineExpose({ root });
</script>

<template>
    <section id="top" ref="root" class="hero mode-deep blueprint" aria-labelledby="hero-heading">
        <div class="blueprint-grid" aria-hidden="true"></div>
        <TopBar />
        <div class="hero-body">
            <h1 id="hero-heading" class="hollow">I drew<br />buildings.</h1>
        </div>
    </section>
</template>

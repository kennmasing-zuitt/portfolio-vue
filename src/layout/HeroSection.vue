<script setup>
    import { ref } from "vue";
    import TopBar from "./TopBar.vue";
    import HeroTitleBlock from "./HeroTitleBlock.vue";
    import { HERO } from "../content/hero.js";
    import { CV_HREF } from "../shell/siteLinks.js";

    // Markup only: no listeners or observers. PVUE-11 reads `root`.
    const root = ref(null);
    defineExpose({ root });
</script>

<template>
    <section id="top" ref="root" class="hero mode-deep blueprint" aria-labelledby="hero-heading">
        <div class="blueprint-grid" aria-hidden="true"></div>
        <TopBar />
        <div class="hero-body">
            <h1 id="hero-heading" class="hollow">I drew<br />buildings.</h1>
            <p class="hero-statement">
                {{ HERO.statement }}<span>{{ HERO.statementEmphasis }}</span>
            </p>
            <div class="hero-bottom">
                <div class="hero-licence">
                    <p class="label">
                        {{ HERO.label }}<br /><span class="hero-years">{{ HERO.years }}</span>
                    </p>
                    <div class="dimension" aria-hidden="true"></div>
                    <a class="primary label" :href="CV_HREF" target="_blank" rel="noopener"
                        >Resume</a
                    >
                </div>
                <HeroTitleBlock :rows="HERO.titleBlock" />
            </div>
        </div>
    </section>
</template>

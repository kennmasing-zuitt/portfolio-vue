<template>
    <section
        id="how-i-work"
        ref="root"
        class="how-i-work mode-mid blueprint"
        aria-labelledby="how-heading"
    >
        <div class="blueprint-grid" aria-hidden="true"></div>
        <div class="section-top">
            <p class="label">{{ HOW.label }}</p>
            <p class="meta">{{ HOW.meta }}</p>
        </div>
        <h2 id="how-heading" class="hollow">{{ HOW.heading }}</h2>
        <p class="how-statement">
            {{ HOW.statement.lead }}<span>{{ HOW.statement.em }}</span>
        </p>
        <WorkflowDiagram />
        <div class="workflow-lane-labels label" aria-hidden="true">
            <span v-for="lane in LANES" :key="lane.id">{{ lane.name }}</span>
        </div>
        <WorkflowMobileList />
        <ol class="sr-only">
            <li v-for="step in STEPS" :key="step.id">{{ stepSrText(step) }}</li>
        </ol>
        <div class="workflow-stats">
            <p v-for="stat in STATS" :key="stat.label">
                <strong>{{ stat.value }}</strong><span class="label">{{ stat.label }}</span>
            </p>
        </div>
    </section>
</template>
<script setup>
    import { ref } from "vue";
    import WorkflowDiagram from "./WorkflowDiagram.vue";
    import WorkflowMobileList from "./WorkflowMobileList.vue";
    import { HOW, LANES, STATS, STEPS, stepSrText } from "../content/workflow.js";

    // Markup only: no listeners or observers. PVUE-11 reads `root`.
    const root = ref(null);
    defineExpose({ root });
</script>

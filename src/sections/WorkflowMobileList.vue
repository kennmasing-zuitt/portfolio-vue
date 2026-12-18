<template>
    <ol class="workflow-mobile" aria-hidden="true">
        <template v-for="item in items" :key="item.key">
            <li v-if="item.phase" class="mobile-phase label">{{ item.phase.mobile }}</li>
            <li v-else :class="['mobile-step', item.step.mobileClass]">
                <span class="step-circle">{{ item.step.num }}</span><span class="step-copy"
                    ><span class="label">{{ item.step.tag }}</span
                    >{{ stepText(item.step) }}</span
                >
            </li>
        </template>
    </ol>
</template>
<script setup>
    import { PHASES, STEPS, stepText } from "../content/workflow.js";

    // One flat list: a phase heading before its first step, then the steps in order.
    const items = STEPS.flatMap((step) => {
        const phase = PHASES.find((p) => p.firstStep === step.id);
        return [
            ...(phase ? [{ key: `phase-${phase.id}`, phase }] : []),
            { key: `step-${step.id}`, step },
        ];
    });
</script>

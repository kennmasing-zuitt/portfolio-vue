<template>
    <svg
        class="workflow-desktop"
        viewBox="0 0 960 445"
        role="img"
        aria-labelledby="workflow-title workflow-desc"
    >
        <title id="workflow-title">{{ HOW.title }}</title>
        <desc id="workflow-desc">{{ HOW.desc }}</desc>
        <rect
            v-for="lane in LANES"
            :key="`lane-${lane.id}`"
            class="lane"
            x="1"
            :y="lane.y"
            width="958"
            height="144"
            rx="12"
        />
        <text
            v-for="lane in LANES"
            :key="`name-${lane.id}`"
            class="lane-name"
            x="20"
            :y="lane.nameY"
            v-text="lane.name"
        />
        <path class="workflow-path" :d="WORKFLOW_PATH" />
        <template v-for="step in STEPS" :key="step.id">
            <circle class="node-shadow" :cx="step.cx + 4" :cy="step.cy + 4" r="24" />
            <circle :class="['node', step.kind]" :cx="step.cx" :cy="step.cy" r="23" />
            <text
                :class="['node-number', `${step.kind}-text`]"
                :x="step.cx"
                :y="step.cy + 5"
                v-text="step.num"
            />
            <text :class="['step-label', step.labelClass]" :x="step.cx" :y="step.labelY">
                <!-- The published markup has whitespace between the lines; it ends the first line with a
                     collapsed space, which shifts its centred text by about 1px. Kept for a pixel match. -->
                <template v-for="(line, i) in step.lines" :key="line">
                    <tspan :x="step.cx" :dy="i ? 17 : 0" v-text="line" />
                    <template v-if="i < step.lines.length - 1">{{ " " }}</template>
                </template>
            </text>
        </template>
        <template v-for="phase in PHASES" :key="phase.id">
            <path class="workflow-path" :d="phasePath(phase)" />
            <text class="phase" :x="phase.x" y="397">{{ phase.name }}</text>
            <text class="phase-sub" :x="phase.x" y="421">{{ phase.sub }}</text>
        </template>
    </svg>
</template>
<script setup>
    import { HOW, LANES, PHASES, STEPS, WORKFLOW_PATH, phasePath } from "../content/workflow.js";
</script>

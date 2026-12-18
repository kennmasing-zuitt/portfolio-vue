<script setup>
    defineProps({
        // [{ label, lines: string[] }]; lines are separated by a line break.
        rows: { type: Array, required: true },
    });

    // Text and break parts in order: no raw HTML, and no empty comment node from a bare v-if.
    const parts = (lines) =>
        lines.flatMap((text, i) => (i ? [{ br: true }, { text }] : [{ text }]));
</script>

<template>
    <dl class="title-block">
        <div v-for="row in rows" :key="row.label">
            <dt class="label">{{ row.label }}</dt>
            <dd>
                <template v-for="(part, i) in parts(row.lines)" :key="i"
                    ><br v-if="part.br" /><template v-else>{{ part.text }}</template></template
                >
            </dd>
        </div>
    </dl>
</template>

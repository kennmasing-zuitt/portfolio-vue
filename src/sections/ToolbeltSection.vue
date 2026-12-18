<template>
    <section id="toolbelt" ref="root" class="section toolbelt" aria-labelledby="toolbelt-heading">
        <h2 id="toolbelt-heading" class="label">{{ TOOLBELT.heading }}</h2>
        <div v-for="group in TOOLBELT.groups" :key="group.id" class="tool-group">
            <h3>{{ group.title }}</h3>
            <ul>
                <li v-for="tool in group.tools" :key="tool.id">
                    <div class="tech-tile">
                        <img
                            :src="tool.icon"
                            alt=""
                            width="48"
                            height="48"
                            loading="lazy"
                            v-bind="tool.wordmark ? { class: 'wordmark' } : {}"
                        />
                    </div>
                    <span
                        ><template v-if="tool.parts"
                            >{{ tool.parts[0] }}<wbr />{{ tool.parts[1] }}</template
                        ><template v-else>{{ tool.name }}</template></span
                    >
                </li>
            </ul>
        </div>
    </section>
</template>
<script setup>
    import { ref } from "vue";
    import { TOOLBELT } from "../content/toolbelt.js";

    // Markup only: no listeners or observers. PVUE-11 reads `root`.
    const root = ref(null);
    defineExpose({ root });
</script>

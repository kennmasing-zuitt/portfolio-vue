<script setup>
    defineProps({
        // { id, label, title, subtitle, columns: [{ heading, items: string[] }] }
        experience: { type: Object, required: true },
    });
</script>

<template>
    <article class="experience" :aria-labelledby="experience.id">
        <header class="experience-head">
            <p class="label">{{ experience.label }}</p>
            <h3 :id="experience.id">{{ experience.title }}</h3>
            <p>{{ experience.subtitle }}</p>
        </header>
        <div class="experience-cols">
            <div v-for="column in experience.columns" :key="column.heading">
                <h4 class="label">{{ column.heading }}</h4>
                <ul>
                    <li v-for="item in column.items" :key="item">{{ item }}</li>
                </ul>
            </div>
        </div>
    </article>
</template>

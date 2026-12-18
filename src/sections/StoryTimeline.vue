<script setup>
    import { TIMELINE } from "../content/story.js";
</script>

<template>
    <ol class="timeline">
        <li v-for="item in TIMELINE" :key="item.year">
            <span class="year">{{ item.year }}</span>
            <div>
                <h3>{{ item.title }}</h3>
                <p>{{ item.detail }}</p>
            </div>
        </li>
    </ol>
</template>

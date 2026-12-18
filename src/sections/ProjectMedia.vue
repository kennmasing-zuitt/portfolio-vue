<template>
    <video
        v-if="media.type === 'video'"
        ref="video"
        :autoplay="!posterOnly"
        muted
        loop
        playsinline
        preload="metadata"
        :poster="media.poster"
        :width="media.width"
        :height="media.height"
        aria-hidden="true"
    >
        <source v-if="posterOnly" :data-src="media.src" type="video/mp4" />
        <source v-else :src="media.src" type="video/mp4" />
    </video>
    <img
        v-else
        :src="media.src"
        :alt="media.alt"
        :width="media.width"
        :height="media.height"
        :loading="media.loading"
    />
</template>
<script setup>
    import { onMounted, ref } from "vue";

    defineProps({
        // { type: "video", src, poster, width, height } or { type: "image", src, alt, width, height, loading }
        media: { type: Object, required: true },
        // Live's reduced-motion end state: no autoplay and the source holds data-src, so only the poster shows.
        // `useReducedMotionVideos` owns the matchMedia listener that flips this at runtime.
        posterOnly: { type: Boolean, default: false },
    });

    // Exposes the <video> (null for an image card).
    const video = ref(null);

    // Vue sets `muted` as a DOM property, which leaves no attribute; live's markup has the attribute.
    onMounted(() => video.value?.setAttribute("muted", ""));

    defineExpose({ video });
</script>

<script setup>
    import { ref } from "vue";

    // `expanded` is the state hook for PVUE-12 (dialog): it drives aria-expanded.
    defineProps({ expanded: { type: Boolean, default: false } });
    defineEmits(["toggle"]);

    const toggleButton = ref(null);
    defineExpose({ toggleButton });
</script>

<template>
    <header class="mobile-header mode-deep">
        <a href="#top" class="brand">Kenneth Masing</a
        ><button
            id="menu-toggle"
            ref="toggleButton"
            type="button"
            :aria-expanded="expanded ? 'true' : 'false'"
            aria-controls="mobile-menu"
            aria-label="Open navigation menu"
            @click="$emit('toggle')"
        >
            <span aria-hidden="true">☰</span>
        </button>
    </header>
</template>

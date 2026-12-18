<script setup>
    import { ref } from "vue";
    import { CV_HREF, SECTION_LINKS, SOCIALS } from "../shell/siteLinks.js";

    // Refs that `useMobileMenu` (App.vue) wires. This component opens and closes nothing itself.
    const dialog = ref(null);
    const closeButton = ref(null);
    // All anchors in the dialog, in DOM order (a function: they sit in a v-for and outside it).
    const links = () => [...(dialog.value?.querySelectorAll("a[href]") ?? [])];
    defineExpose({ dialog, closeButton, links });
</script>

<template>
    <dialog id="mobile-menu" ref="dialog" class="mobile-menu">
        <div class="menu-heading">
            <span class="brand">Kenneth Masing</span
            ><button
                id="menu-close"
                ref="closeButton"
                type="button"
                aria-label="Close navigation menu"
            >
                ×
            </button>
        </div>
        <p class="role">Full-stack &amp; AI engineer</p>
        <p class="muted small">Licensed architect, PRC 2015</p>
        <nav aria-label="Mobile navigation">
            <a v-for="link in SECTION_LINKS" :key="link.id" :href="`#${link.id}`"
                ><span class="nav-number">{{ link.number }}</span
                ><span class="nav-text">{{ link.label }}</span></a
            >
        </nav>
        <p class="status">Open for work</p>
        <a class="primary label" href="#contact">Let's build</a
        ><a class="cv" :href="CV_HREF" target="_blank" rel="noopener">Download CV (PDF)</a>
        <div class="elsewhere">
            <p class="label">Elsewhere</p>
            <div class="socials">
                <a
                    v-for="social in SOCIALS"
                    :key="social.label"
                    :href="social.href"
                    :target="social.external ? '_blank' : undefined"
                    :rel="social.external ? 'noopener' : undefined"
                    ><img :src="social.icon" alt="" width="24" height="24" />{{ social.label }}</a
                >
            </div>
        </div>
    </dialog>
</template>

<script setup>
    import { ref } from "vue";
    import { CV_HREF, SECTION_LINKS, SOCIALS } from "../shell/siteLinks.js";

    // State hooks for PVUE-11 (scroll and CTA). Defaults are the live pre-script state:
    // no aria-current, "Let's build" visible.
    //   current:   section id whose rail link gets aria-current="true", or null.
    //   ctaHidden: hides "Let's build" the way the live script does (visibility + tabindex).
    defineProps({
        current: { type: String, default: null },
        ctaHidden: { type: Boolean, default: false },
    });

    const root = ref(null);
    const links = ref([]);
    const cta = ref(null);
    defineExpose({ root, links, cta });
</script>

<template>
    <aside ref="root" class="rail">
        <div class="rail-inner">
            <a class="rail-name" href="#top">Kenneth<br />Marvin<br />Masing</a>
            <p class="label role">Full-stack &amp; AI engineer</p>
            <p class="small muted">Licensed architect, PRC 2015</p>
            <nav aria-label="Section navigation">
                <a
                    v-for="link in SECTION_LINKS"
                    :key="link.id"
                    ref="links"
                    :href="`#${link.id}`"
                    :aria-current="current === link.id ? 'true' : undefined"
                    ><span class="nav-number">{{ link.number }}</span
                    ><span class="nav-text">{{ link.label }}</span></a
                >
            </nav>
            <p class="status">Open for work</p>
            <p class="coordinates">Metro Manila, PH<br />UTC+8 · Remote / Hybrid</p>
            <a
                ref="cta"
                class="primary label"
                href="#contact"
                :style="ctaHidden ? { visibility: 'hidden' } : undefined"
                :tabindex="ctaHidden ? -1 : undefined"
                >Let's build</a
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
                        ><img :src="social.icon" alt="" width="24" height="24" />{{
                            social.label
                        }}</a
                    >
                </div>
            </div>
        </div>
    </aside>
</template>

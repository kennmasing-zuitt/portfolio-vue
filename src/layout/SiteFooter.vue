<script setup>
    import { ref } from "vue";
    import {
        CV_HREF,
        EMAIL_HREF,
        FIGMA_HREF,
        FIGMA_ICON,
        GITHUB_HREF,
        LINKEDIN_HREF,
        SOURCE_HREF,
    } from "../shell/siteLinks.js";

    // `cta` is the "Email me" link, the element PVUE-11 watches for the rail CTA.
    const root = ref(null);
    const cta = ref(null);
    defineExpose({ root, cta });
</script>

<template>
    <footer
        id="contact"
        ref="root"
        class="footer mode-deep blueprint"
        aria-labelledby="contact-heading"
    >
        <div class="blueprint-grid" aria-hidden="true"></div>
        <div class="footer-copy">
            <p class="label">Contact</p>
            <h2 id="contact-heading" class="hollow">Let's build.</h2>
            <p class="muted">Open for Full-Stack, DevOps and AI-agent work.</p>
            <div class="footer-actions">
                <a ref="cta" class="primary label" :href="EMAIL_HREF">Email me</a
                ><a :href="GITHUB_HREF" target="_blank" rel="noopener">GitHub</a
                ><a :href="LINKEDIN_HREF" target="_blank" rel="noopener">LinkedIn</a
                ><a :href="CV_HREF" target="_blank" rel="noopener">CV (PDF)</a>
            </div>
        </div>
        <dl class="title-block">
            <div>
                <dt class="label">Drawn by</dt>
                <dd>K. M. Masing</dd>
            </div>
            <div>
                <dt class="label">Sheet</dt>
                <dd>05 / 05</dd>
            </div>
            <div>
                <dt class="label">Updated</dt>
                <dd>2026-12-01</dd>
            </div>
            <div>
                <dt class="label">Scale</dt>
                <dd>1 : 1</dd>
            </div>
            <div>
                <dt class="label">Location</dt>
                <dd>Metro Manila, PH<br />UTC+8 · Remote / Hybrid</dd>
            </div>
            <div>
                <dt class="label">©</dt>
                <dd>2026</dd>
            </div>
            <div>
                <dt class="label">Drawings</dt>
                <dd>
                    <a
                        class="title-link"
                        :href="FIGMA_HREF"
                        target="_blank"
                        rel="noopener"
                        aria-label="Figma design file (opens in a new tab)"
                        ><img :src="FIGMA_ICON" alt="" width="16" height="16" /><span>FIGMA</span>
                        ↗</a
                    >
                </dd>
            </div>
            <div>
                <dt class="label">Source</dt>
                <dd>
                    <a
                        class="title-link"
                        :href="SOURCE_HREF"
                        target="_blank"
                        rel="noopener"
                        aria-label="Portfolio source on GitHub (opens in a new tab)"
                        ><span>GitHub</span> ↗</a
                    >
                </dd>
            </div>
        </dl>
    </footer>
</template>

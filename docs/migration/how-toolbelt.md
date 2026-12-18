# How I work and Toolbelt: workflow diagram and tool groups (PVUE-9)

Markup, content and tests for the How I work and Toolbelt sections. Copy comes from the live page
(`content-inventory.md`, "How I work" and "Toolbelt"); markup and class names come from
`portfolio-revamp/site/index.html` (commit `632236d`, lines 708-918 and 919-1235, read-only). No CSS, token, `public/`,
`package.json` or dependency change: `site.css` already carries every rule and `public/assets/icons/` every icon. No
scroll, observer or CTA logic (PVUE-11) and no dialog or media accessibility work (PVUE-12), so there is nothing to
remove on unmount.

## Files

| File | Role |
| --- | --- |
| `src/content/workflow.js` | `HOW` (label, meta, heading, statement, svg title and desc), `LANES`, `STEPS` (11), `PHASES` (3), `STATS` (3). `WORKFLOW_PATH` (connector) and `phasePath()` (bracket) are derived from the step and phase coordinates; `stepText()` and `stepSrText()` give the mobile and screen-reader text |
| `src/content/toolbelt.js` | `TOOLBELT`: `heading` and four groups of six tools (`id`, `name`, `icon`, optional `wordmark`, optional `parts` for `Digital<wbr />Ocean`) |
| `src/sections/HowIWorkSection.vue` | `section#how-i-work.how-i-work.mode-mid.blueprint`: grid, `.section-top`, `h2#how-heading.hollow`, `p.how-statement`, diagram, lane labels, mobile list, `ol.sr-only`, `.workflow-stats`; exposes `root` |
| `src/sections/WorkflowDiagram.vue` | the `svg.workflow-desktop` (viewBox `0 0 960 445`): lanes, connector, nodes with shadows, numbers, step labels, phase brackets |
| `src/sections/WorkflowMobileList.vue` | `ol.workflow-mobile` (aria-hidden): phase headings before steps 01, 05 and 08, then `li.mobile-step` rows |
| `src/sections/ToolbeltSection.vue` | `section#toolbelt.section.toolbelt`, `h2#toolbelt-heading.label`, groups and tiles via `v-for`; exposes `root` |
| `src/sections/how-toolbelt.test.js` | 15 tests (Vitest, `@vue/test-utils`) |

The eleven steps are written once in `STEPS`. The desktop svg, the mobile list and the screen-reader list all read that
array, so they cannot drift apart. A step of kind `gate` is the one that reads "Human approval: " to a screen reader.

## Hooks for later tickets

- `HowIWorkSection` and `ToolbeltSection` expose `root` (the section element) for PVUE-11's scroll and rail logic.
- Section ids `how-i-work` and `toolbelt`, the heading ids `how-heading` and `toolbelt-heading`, and the svg ids
  `workflow-title` and `workflow-desc` are the published ones.

## Acceptance criteria and evidence

Evidence is under `docs/migration/screenshots/pvue-9/`. `flow-how-toolbelt.json` is the output of
`npm run verify -- flow how-toolbelt --width 390,768,1024,1440`. `text-diff.json` and `geometry-live-vs-local.json` come
from `docs/migration/capture/how-toolbelt-compare.mjs`, which serves `portfolio-vue-source/site` on a loopback port
(identical to live, see `reference-snapshot.md`) and drives the same Chrome as `verify up`. No request goes to
`kenneth.masings.com`.

| AC | Evidence |
| --- | --- |
| AC1 steps, connectors, labels, wording, links | `how-toolbelt.test.js`: eleven nodes in order with kind, centre, shadow, number and label lines, the connector `d` equal to the published string, three brackets with PLAN/BUILD/SHIP and their sub-lines, 14 mobile rows with tags, 11 screen-reader items with "Human approval: " on 04, 07 and 08, stats 98/3/2. Flow step "eleven steps, connector path, phases, stats, sr list" reads the same from the DOM at every width. `text-diff.json`: rendered text, whitespace-free characters and tag/class outline of `#how-i-work` identical to the source at 390, 768, 1024 and 1440, `linksSame: true` with zero links. The published section has no link and no "planned" or "live" wording (the test pins this); planned-versus-live wording lives in the Work card statuses (PVUE-8) and the "Human approval" gates here. Nothing was added. |
| AC2 skill groups, tool labels, icons, anchors | Tests: four groups in order, 6 tools each, names, icon paths, `alt=""`, 48x48, `loading="lazy"`, `wordmark` on Express and Nginx only, `Digital<wbr>Ocean`, every icon file exists in `public/`. Flow steps "24 tools in 4 groups with names and icons", "every icon 200 image/svg+xml and decoded" (24 fetched, 24 decoded, attributes read before the lazy images are forced to load), "section ids kept; nav links resolve to #how-i-work and #toolbelt". `text-diff.json` for `#toolbelt`: text, characters, outline, link list (none) and img attributes identical. |
| AC3 stable keys, simple data | Keys: step `id`, phase `id`, tool `id`, group `id`, stat `label`, lane `id`; no index keys. Tests check the ids are unique and that `ToolbeltSection.vue` holds one `<li>` and two `v-for`. ESLint `vue/require-v-for-key` stays on and `npm run lint` passes. |
| AC4 desktop and mobile match, readable labels, no connector overlap | Flow, per width: svg shown and mobile list hidden from 768, the reverse at 390; no step label overlaps another label or a node, and no connector segment crosses a label (sampled along every segment through the svg's own matrix); at 390 the 14 rows are inside the viewport, do not overlap, and the centre line (`.workflow-mobile:before`) spans the list; tool tiles inside the viewport, names not clipped, one row of six per group at 1440; no horizontal overflow. `geometry-live-vs-local.json`: 270 of 270 selectors identical (box relative to the section, display, position, font, color, background, padding, margin) at each of the four widths, `differences: 0`. Shots `how-<w>.png`, `workflow-<w>.png`, `toolbelt-<w>.png` were looked at against `desktop-1440x900-full.png` and `mobile-390x844-full.png`. |
| AC5 scope | `git diff --stat origin/main` lists the files in this document plus `scripts/verify/project.mjs` (flow), `AGENTS.md` (flow name) and `layout-hooks.md` (one sentence); `site.css`, `tokens.css`, `public/`, `package.json` and `package-lock.json` untouched; source and reference clones report a clean `git status`; nothing deployed and nothing sent to `kenneth.masings.com`. |

## Differences found

- Whitespace between elements: the source pretty-prints it, Vue's compiler condenses it, so `textContent` differs only in
  whitespace. The compare script checks rendered `innerText` and the whitespace-free character string.
- One whitespace is real: the source has a space between the two `tspan`s of a step label, and SVG keeps it as a
  trailing space on the first line, which moves the centred text by about 1px. `WorkflowDiagram.vue` renders that space
  so the geometry matches; without it the compare reported 49 differences, all 1px offsets and text widths.
- `:class="{ wordmark: false }"` makes Vue write `class=""`, which the source does not have. The tile image uses
  `v-bind` with an object so the attribute is absent unless `wordmark` is set.
- `content-inventory.md` words the tool name as "span inside" the tile. In the source and the CSS
  (`.tool-group li > span`) the `span` is a sibling of `div.tech-tile` inside the `li`; that is what is rendered.
- The placeholder heading id `how-i-work-heading` is now the published `how-heading`; no test or link used the old id.

## Re-running

    npm run verify -- up --label pvue-9
    npm run verify -- flow how-toolbelt --width 390,768,1024,1440
    node docs/migration/capture/how-toolbelt-compare.mjs
    npm run verify -- down

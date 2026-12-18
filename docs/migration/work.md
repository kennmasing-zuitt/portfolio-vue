# Work: project cards and data (PVUE-8)

Markup, content and tests for the Work section. Copy comes from the live page (`content-inventory.md`, "Work"); markup
and class names come from `portfolio-revamp/site/index.html` (commit `632236d`, lines 342-705, read-only). No CSS,
`public/`, `package.json` or dependency change: `site.css` already carries every rule. No scroll, observer, CTA, dialog or
reduced-motion listener logic (PVUE-11 and PVUE-12).

## Files

| File | Role |
| --- | --- |
| `src/content/projects.js` | `WORK`: `heading`, `meta`, `featured` (card 1) and `groups` (`In progress` / row `two`: cards 2-3; `Client & early work` / row `three`: cards 4-6). Each project: `id`, `number`, `year`, `title`, `description`, `delivery` (card 1 only), `chips`, `status`, `media`, `links[{label, href, icon}]` |
| `src/sections/WorkSection.vue` | `section#work.section.work`, `div.section-top`, featured card, group labels and rows via `v-for`; exposes `root` and `videos()`; prop `posterOnly` |
| `src/sections/ProjectCard.vue` | `article.project` (+ `featured`), `.project-media`, `.project-content`, `.project-footer > p.status + div.project-links`; exposes `root` |
| `src/sections/ProjectMedia.vue` | the `<video>` (autoplay, muted, loop, playsinline, preload metadata, poster, `aria-hidden`) or the lazy `<img>`; exposes `video`; prop `posterOnly` |

## Hooks for later tickets

- `posterOnly` (Boolean, default false) on `WorkSection`, `ProjectCard` and `ProjectMedia` renders live's reduced-motion
  end state: no `autoplay`, and the `<source>` carries `data-src` instead of `src`, so the poster is the only thing shown.
  PVUE-12 added the `matchMedia("(prefers-reduced-motion: reduce)")` listener (and its removal on unmount) and the
  `video.load()` call in `useReducedMotionVideos` (see `dialog-media.md`). PVUE-8 itself added no listener.
- `WorkSection.videos()` returns the five `<video>` elements in DOM order; `ProjectMedia` exposes `video`.
- Vue sets `muted` as a DOM property and writes no attribute, but live's markup has `muted`. `ProjectMedia` therefore sets
  the attribute in `onMounted` (the property stays true, so autoplay still works).

## Acceptance criteria and evidence

Evidence is under `docs/migration/screenshots/pvue-8/`. `flow-work.json` is the output of
`npm run verify -- flow work --width 390,768,1024,1440`. `text-diff.json` and `geometry-live-vs-local.json` come from
`docs/migration/capture/work-compare.mjs`, which serves `portfolio-vue-source/site` on a loopback port (identical to live,
see `reference-snapshot.md`) and drives the same Chrome as `verify up`. No request goes to `kenneth.masings.com`.

| AC | Evidence |
| --- | --- |
| AC1 names, descriptions, badges, preview labels, order, hidden state | `src/content/projects.test.js` and `src/sections/work.test.js` (six cards in the published order, `_01` to `_06`, three chips each, delivery block on card 1 only); flow steps "six cards in order with published text" and "all six cards displayed, none hidden"; `text-diff.json`: rendered text, characters and tag/class outline of `#work` identical to the source at 390, 768, 1024 and 1440. The live page hides no card at any width (`content-inventory.md`, "Hidden and visible cards"); the only `aria-hidden` is on the five videos. There is therefore no hidden flag and no hide logic. |
| AC2 links, accessible labels, new tab, rel | 13 links in `work.test.js` (table of label, href, icon; `target="_blank"`, `rel="noopener"`, `img alt="" 24x24`); flow step "13 links: label, href, target, rel, icon" (read from the DOM at every width); `text-diff.json` `linksSame: true` (`[aria-label, href, target, rel, icon, alt, width, height]` of every link equals the source). |
| AC3 MP4 previews, posters, reduced-motion hooks | `work.test.js` video attributes, source type, poster and size per card (Hiraya 560x307), Agentic Loop as a lazy `img` with the published alt, `posterOnly` test (no `autoplay`, `data-src`), `videos()` returns 5; flow steps "poster and source per card" (attributes), "posters 200 image/jpeg, MP4s 200 video/mp4, webp and full PNG 200", "poster decoded", "reduced motion emulation" (`Emulation.setEmulatedMedia`: `matchMedia` matches, poster boxes stay displayed, `scroll-behavior: auto`); `text-diff.json` `mediaSame: true`. The runtime `data-src` swap on a media-query change was added by PVUE-12 (`dialog-media.md`). |
| AC4 responsive heights, grid, footer actions, no invented content | flow steps "card widths and left offsets" (390: 350 x 6; 768: 688/332/332/213 x 3; 1024: 680/328/328/330 x 3; 1440: 960/468/468/304 x 3, as in the inventory), "card display" (card 1 `grid` from 768, `flex` at 390, the rest `flex`), "cards in one row have equal height and aligned footers", "each .project-links is inside its footer and card", "no horizontal overflow"; `geometry-live-vs-local.json`: 123 of 123 selectors identical (box relative to `#work`, display, position, font, color, background, padding, margin) at each of the four widths, `differences: 0`. Shots `work-<w>.png` reviewed by eye against `desktop-1440x900-full.png` and `mobile-390x844-full.png`. No invented projects, stats or technology: six cards, two group labels, 18 chips pinned by tests. |
| AC5 scope | `git diff --stat origin/main` lists the files in this document plus `scripts/verify/project.mjs`, `AGENTS.md` (flow name), `layout-hooks.md` and three existing tests adjusted below; `site.css`, `tokens.css`, `public/`, `package.json` and `package-lock.json` untouched; source and reference clones report a clean `git status`; nothing deployed and nothing sent to `kenneth.masings.com`. |

## Differences found

- Whitespace between elements: the source pretty-prints it, Vue's compiler condenses it, so `textContent` differs only in
  whitespace. The compare script checks rendered `innerText` and the whitespace-free character string; geometry is
  identical.
- Apostrophes: Work uses straight apostrophes ("Masing's", "owner's") as live does, unlike Story's U+2019.
- Page-level y offsets stay unequal until PVUE-9 fills How I work and Toolbelt; the compare measures relative to `#work`.
- Mobile hides the `.delivery` label (`6 DAYS` stays); this is existing CSS and matches the source.
- Existing tests and the verify shell check assumed "Hollow Hall" only came from the starter. It is now a published Work card,
  so `App.test.js`, `shell.hygiene.test.js` (skips `src/content/projects.js`) and `STARTER_TEXT` in
  `scripts/verify/project.mjs` no longer treat that name as starter text, and `layout.test.js` checks the shell images only
  (Work's `img`s are checked in `work.test.js`, one has a published alt).

## Re-running

    npm run verify -- up --label pvue-8
    npm run verify -- flow work --width 390,768,1024,1440
    node docs/migration/capture/work-compare.mjs
    npm run verify -- down

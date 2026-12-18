# Behavior parity checklist (PVUE-2)

Reference: the live page https://kenneth.masings.com/ (identical to `portfolio-revamp` `site/` at `632236d`, see
`reference-snapshot.md`). Every "Observed" value below was read from the live page by `capture/capture.mjs`
(headless Chrome over DevTools, real trusted key events for Tab and Escape) and is stored in
`capture/probe-results.json` under the key given in the last column. "Code" cites the source file and line that
implements it (`site/assets/js/site.js` = `site.js`, `site/assets/css/site.css` = `site.css`).

The Vue port must reproduce each row. Later tickets own the wiring (PVUE-11 scroll/CTA, PVUE-12 dialog/media
accessibility); this file is the test oracle, nothing here is implemented in this ticket.

## 1. Mobile navigation dialog (AC4)

Viewport: 390x844 mobile emulation. Elements: `#menu-toggle` (in `header.mobile-header`), `dialog#mobile-menu`, `#menu-close`.

| # | Behavior | Observed on live | Code | Probe key |
| --- | --- | --- | --- | --- |
| D1 | Closed state | `dialog.open` false, toggle `aria-expanded="false"`, `body.menu-open` absent | site.js:3-5, site.css:920 (`display:none`) | `mobileDialog.before` |
| D2 | Click the toggle opens a modal dialog | `dialog.open` true (`showModal()`), `aria-expanded="true"`, `body.menu-open` present | site.js:8-12 | `mobileDialog.afterOpen` |
| D3 | Focus moves to the close button | `document.activeElement` is `button#menu-close` | site.js:12 | `mobileDialog.afterOpen` |
| D4 | Body scroll locked while open | `body.menu-open { overflow: hidden }` (max-width 1023px) | site.css:1230 | (CSS) |
| D5 | Dialog fills the screen and shows nav, status, CTA, CV, Elsewhere | see `screenshots/mobile-390x844-menu-open.png` | site.css:1212-1230 | screenshot |
| D6 | 11 focusable items, in order | `#menu-close`, nav `#story`, `#work`, `#how-i-work`, `#toolbelt`, `#contact`, "Let's build" `#contact`, `cv.pdf`, GitHub, LinkedIn, `mailto:` | site.js:16 selector `a[href], button` | `mobileDialog.focusable` |
| D7 | Tab cycles forward and wraps from last to first | Tab x12 from `#menu-close`: story, work, how-i-work, toolbelt, contact, contact (CTA), cv.pdf, GitHub, LinkedIn, mailto, then back to `button#menu-close`, then story | site.js:15-27 | `mobileDialog.tabSequence` |
| D8 | Shift+Tab on the first item wraps to the last | from `#menu-close`: focus is `a[href=mailto:kennethmasing@gmail.com]` | site.js:21-23 | `mobileDialog.afterShiftTabFromFirst` |
| D9 | Escape closes (native dialog) | `open` false, `aria-expanded="false"`, `menu-open` absent, focus on `button#menu-toggle` | site.js:28-32 (close event) | `mobileDialog.afterEscape` |
| D10 | Close button closes | same end state as D9 | site.js:13, 28-32 | `mobileDialog.afterCloseButton` |
| D11 | Clicking a dialog link closes it and navigates | click nav "Work": dialog closed, `location.hash` `#work`, scrollY 1905, `#work` top at 84px (`html { scroll-padding-top: 84px }` below 1024px, site.css:1179), focus on `#menu-toggle` | site.js:33-35 | `mobileDialog.afterLinkClick` |
| D12 | Closing returns focus to the toggle without scrolling | `toggle.focus({ preventScroll: true })`, focus is `#menu-toggle` (D9, D10, D11) | site.js:31 | as above |
| D13 | Widening the viewport to >= 1024px closes an open dialog | open at 390, resize to 1440: `open` false, `aria-expanded="false"`, `menu-open` absent. Focus ends on `body` because the toggle is `display:none` at 1440 | site.js:36-38 (`matchMedia("(min-width: 1024px)")` change) | `mobileDialog.beforeResize`, `afterResizeTo1440` |

How to prove later: Vitest + `@vue/test-utils` for D1-D4, D6-D13 (jsdom has no `showModal` by default: stub it or use a real
browser run), and a real-browser check (`verify` flow) for D3/D7/D8/D9 with trusted key events.

## 2. Scroll highlighting (rail links)

Viewport 1440x900 (the rail exists at >= 1024px). Rail links: `.rail nav a` (Story, Work, How I work, Toolbelt, Contact).

| # | Behavior | Observed on live | Code | Probe key |
| --- | --- | --- | --- | --- |
| S1 | Reference line at 35% of the viewport height | 315px at 900px tall | site.js:54 | `scrollHighlight.lineAt` |
| S2 | The active section is the LAST of [story, work, how-i-work, toolbelt, contact] whose top is at or above the line; default is Story | scrollY 0 → `#story` | site.js:55-58 | `scrollHighlight.steps[0]` |
| S3 | Active rail link gets `aria-current="true"`, all others have it removed (only one at a time; only rail links) | one entry in `ariaCurrent` at every step | site.js:59-63 | `scrollHighlight.steps[*].ariaCurrent` |
| S4 | Each section becomes current when its top passes the line | section top 100px from viewport top: scrollY 800 → `#story`; 1622 → `#work`; 3436 → `#how-i-work`; 4336 → `#toolbelt` | site.js:55-58 | `scrollHighlight.steps` |
| S5 | Boundary | `#work` top 6px above the line (scrollY 1413) → `#work`; 6px below it (scrollY 1401) → `#story` | site.js:57 | `scrollHighlight.steps` (last two) |
| S6 | Contact cannot become current on a 900px viewport | max scrollY 5058 puts `#contact` top at 340px, below the 315px line, so `#toolbelt` stays current at the bottom (read at scrollY 5058) | derived from S2 | `scrollHighlight.steps` ("#contact top at 100px"), `footerCta.bottom` |
| S7 | Updated by an IntersectionObserver and by a passive scroll listener, and once at load | `rootMargin: "-10% 0px -55% 0px"`, `threshold: [0, 1]`, observing the 5 targets, plus `scroll` listener `{ passive: true }` | site.js:65-71 | (code) |
| S8 | Screenshot | `screenshots/desktop-1440x900-rail-work.png`: rail highlights WORK (underlined) | | screenshot |

Port notes: remove the observer and the scroll listener on unmount (RULES.md). The hero top bar links and the dialog links never get `aria-current`.

## 3. Footer CTA visibility

Rail primary button `.rail .primary` ("Let's build", `#contact`). Footer primary `.footer .primary` ("Email me").

| # | Behavior | Observed on live | Code | Probe key |
| --- | --- | --- | --- | --- |
| F1 | The rail button is hidden while the footer button intersects the viewport (`top < innerHeight && bottom > 0`) | 1440x900 sweep, steps of 100px: visible at scrollY 4158 through 4858; hidden at 4958 and 5058 (bottom) | site.js:48-52 | `footerCta.sweep` |
| F2 | Hidden state | inline `style.visibility = "hidden"` (computed `hidden`) and `tabIndex = -1` | site.js:52-53 | `footerCta.bottom` |
| F3 | Visible state | inline visibility cleared (computed `visible`), `tabIndex = 0` | site.js:52-53 | `scrollHighlight.steps[0]` |
| F4 | It is `visibility`, not `display`: the rail layout does not shift | `visibility` keeps the box in layout (not separately measured) | site.js:52 | screenshot |
| F5 | Screenshot | `screenshots/desktop-1440x900-footer-cta.png`: footer "Email me" visible; the rail scrolled out of the top of the frame | | screenshot |

The check is re-run on every scroll event and IO callback (S7). The same function drives S1-S6 and F1-F3.

## 4. Reduced motion

| # | Behavior | Observed on live | Code | Probe key |
| --- | --- | --- | --- | --- |
| R1 | Motion allowed: all 5 videos keep `autoplay`, `source[src]` is set, no `data-src` | 5 of 5. Headless Chrome only plays the video in view (first card `paused:false`, `currentTime` 0.8; offscreen ones stay paused, a browser behavior) | site.js:77-80, 88-96 | `reducedMotion.motionAllowed`, `motionAllowedPlaying` |
| R2 | `prefers-reduced-motion: reduce`: autoplay attribute removed, video paused | 5 of 5 `autoplayAttr:false`, `paused:true` | site.js:80-82 | `reducedMotion.reduce` |
| R3 | The source `src` is moved to `data-src` and the video reloaded, so the poster is the fallback | 5 of 5 `sourceSrc:null`, `sourceDataSrc:"assets/media/<name>.mp4"`, `readyState` 0, `networkState` 3 (no source) | site.js:83-86 | `reducedMotion.reduce` |
| R4 | Poster stays visible | all 5 video boxes 310x200, `display:block`, `visibility:visible` at 390; see `screenshots/mobile-390x844-reduced-motion-work.png` (first card shows the poster) | `poster` attribute in index.html | `reducedMotion.posterVisible` |
| R5 | `html { scroll-behavior: auto }`, `animation: none`, `transition: none` (`!important`), no hover transform on `.primary` and `.link-tile` | computed `scroll-behavior` is `auto`; 0 elements with a non-zero animation or transition duration | site.css:2060-2072 | `reducedMotion.scrollBehavior`, `animatedElements` |
| R6 | Switching back to no preference at runtime restores playback without reload | after the change: `autoplay` set again, `source.src` restored (`data-src` is kept), `paused:false`, `readyState` 4, for 5 of 5 | site.js:88-96, 98 (`change` listener) | `reducedMotion.restoredAfterChange` |
| R7 | The motion preference is read once at load and on `change` | | site.js:75, 98-99 | (code) |

Normal-motion default (no reduce) at 1440x900: `normalMotionDesktopVideos` shows the same attribute state as R1.
Video elements are `aria-hidden="true"` and have no controls or captions: they are decorative.

## 5. Hash navigation and skip link

| # | Behavior | Observed on live | Code | Probe key |
| --- | --- | --- | --- | --- |
| H1 | Loading `/#story`, `#work`, `#how-i-work`, `#toolbelt` scrolls the section to the top of the viewport | section top 0, 0, 1, 1 px; scrollY 900, 1722, 3535, 4435 (smooth scroll, read after 1.2 s) | native anchors, `html { scroll-behavior: smooth }` (site.css:6) | `hashNavigation` |
| H2 | `/#contact` is the footer and cannot reach the top | section top 341px at scrollY 5057 (page end) | | `hashNavigation["#contact"]` |
| H3 | Skip link is the first tab stop | Tab from load focuses `a.skip-link` (`href="#main"`, "Skip to content"), revealed at top 8, left 8, 153x50, `position: fixed` | site.css:934-946 | `skipLink` |
| H4 | Activating it sets the hash to `#main` | `location.hash` `#main`; `document.activeElement` stays `BODY` (main has no `tabindex`) | native | `skipLink.afterEnter` |

## 6. External links

| # | Behavior | Observed on live |
| --- | --- | --- |
| L1 | Every `target="_blank"` link also has `rel="noopener"`; no `rel` on hash and `mailto:` links | 26 `target=_blank` links, 0 without `rel="noopener"` (see the table in `content-inventory.md`) |
| L2 | `mailto:kennethmasing@gmail.com` appears 3 times (rail, dialog, footer) | 3 |
| L3 | Résumé is `cv.pdf` opened in a new tab | 5 links |
| L4 | Project links have an `aria-label` (icon-only tiles) | 13 in cards (see `content-inventory.md`) |

## What this file does not cover

- Hover/focus visual states, print styles, and the chibi sprite pseudo-elements (hero at >= 1024px, footer at >= 1640px; the footer one is
  not in the 1440 screenshots) were not captured as behavior. PVUE-14 compares screenshots; add a 1640+ shot there if needed.
- Windows/Safari/Firefox behavior. Probes ran in headless Chromium only (`reference-snapshot.md`).
- Real autoplay of offscreen videos in headed browsers (R1).

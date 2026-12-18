# Mobile menu keyboard and reduced-motion media (PVUE-12)

Ports the live `site.js` lines 1-39 (native dialog) and 75-99 (reduced motion) into composables wired in `App.vue`.
Reference rows are D1-D13 and R1-R7 of `behavior-checklist.md`. No CSS, markup, `public/`, `package.json` or
dependency change: the layout and media components already exposed the hooks (PVUE-6, PVUE-8).

## What was wired

| File | Role |
| --- | --- |
| `src/composables/useMediaQuery.js` | `useMediaQuery(query)` returns a ref set from `matchMedia(query).matches` and updated by its `change` event; the listener is removed, with the same handler, when the scope ends. |
| `src/composables/useMobileMenu.js` | `useMobileMenu({ toggle, dialog, closeButton })` (getters over template refs) returns `expanded`, which drives `aria-expanded`. Toggle click: `showModal()`, `body.menu-open`, focus `#menu-close`. Close button, any link click in the dialog and Escape end in the native `close` event, the one place that resets `expanded`, removes `menu-open` and focuses the toggle with `preventScroll`. Tab and Shift+Tab wrap over `a[href], button`. A change to `(min-width: 1024px)` closes an open dialog. On scope end the dialog is closed and `menu-open` removed. |
| `src/composables/useReducedMotionVideos.js` | `useReducedMotionVideos({ videos })` returns `posterOnly` (from `(prefers-reduced-motion: reduce)`), which `App.vue` passes to `WorkSection`. A `post`-flush watcher runs after Vue has swapped `autoplay` and `source[src]`/`[data-src]`: reduced means `pause()` then `load()`; allowed means `load()` then `play()` with a `catch`, so a blocked autoplay leaves the poster. |
| `src/App.vue` | refs `header`, `menu`; `:expanded` to `MobileHeader`, `:poster-only` to `WorkSection`. |
| `src/test/setup.js`, `src/test/helpers.js` | inert default `matchMedia`; test doubles for a controllable `matchMedia` (counts add/remove per handler) and for `HTMLDialogElement.showModal/close` (jsdom has neither). |
| `scripts/verify/project.mjs` | flow `dialog-media`. |

At mount nothing runs for the videos: with reduced motion `ProjectMedia` already renders `data-src` and no `autoplay`
(no MP4 request); with motion allowed the `autoplay` attribute starts playback, as live does.

## Acceptance criteria and evidence

Evidence is in `docs/migration/screenshots/pvue-12/`: `flow-dialog-media.json` (`npm run verify -- flow dialog-media
--width 390,1440`, `ok: true`) and the shots `dialog-open-390`, `dialog-after-escape-390`, `motion-allowed-work-390`,
`reduced-motion-work-390` (compare `../mobile-390x844-menu-open.png` and `../mobile-390x844-reduced-motion-work.png`).
The flow uses real mouse clicks and real key events through CDP (`Input.dispatchMouseEvent`, `Input.dispatchKeyEvent`)
and `Emulation.setEmulatedMedia`.

| AC | Evidence |
| --- | --- |
| AC1 open, close, navigation, Escape, `aria-expanded`, trigger focus | `useMobileMenu.test.js` "mobile menu open and close" (toggle, close button, every link in the dialog, Escape, `preventScroll`); flow steps D1, D2, D3, D9, D10, D11 (hash `#work`, `#work` top 84 px). |
| AC2 focus contained, scroll locked, desktop closes | `useMobileMenu.test.js` "focus containment, scroll lock and desktop"; flow steps D6, D7 (the 12 Tab stops equal the checklist sequence and stay inside `#mobile-menu`), D8, D4 (body `overflow: hidden` open, `visible` after), D13 (open at 390, resize to 1440, closed; at 1440 the header is not rendered). |
| AC3 reduced motion uses posters, runtime changes | `useReducedMotionVideos.test.js` (mount reduced: no `autoplay`, `data-src`, no `load`/`play`; both directions at runtime); flow steps R2/R3 at load (5 of 5 no `autoplay`, no `src`, `data-src` set, `networkState` 3, `readyState` 0, 0 `.mp4` entries in resource timing), R2/R3 and R6 at runtime without reload, R4 posters displayed. |
| AC4 motion allowed keeps attributes, blocked autoplay | tests for `muted`, `loop`, `playsinline`, `poster`; a rejected `play()` has its `catch` attached (checked to fail when the `catch` is removed); flow R1 (5 of 5 attributes and `source[src]`, in-view video playing) and R6. |
| AC5 cleanup and tests | `useMediaQuery.test.js`, `useMobileMenu.test.js` ("cleanup on unmount": every added media listener has a matching remove with the same handler, `menu-open` removed, open dialog closed, no reaction to clicks or a media change afterward), `useReducedMotionVideos.test.js` ("cleanup"). Keyboard: Tab, Shift+Tab, Escape, other keys; Enter/Space are a native button click. |
| AC6 scope | only the files listed above and the docs/comments that said "PVUE-12 owns" changed; `styles.test.js` and `assets.test.js` pass; flows `layout`, `work`, `nav` and `fit wide` pass; nothing deployed. |

## Differences and gaps

- jsdom has no native dialog or media playback, so unit tests prove the handlers against stand-ins. Native Escape,
  focus containment and `load()` behavior are proven only by the real-Chrome flow.
- Headless Chrome plays only the video in view (checklist R1), so "playing" is asserted for the in-view card only.
- Live keeps `data-src` on the source after restoring `src` (R6). Vue re-renders the source, so `data-src` is absent when
  motion is allowed. Nothing reads it in that state; the `src` and `autoplay` end state is the same.
- After a resize close at 1440 focus ends on `body`: the toggle is inside the header, which is not rendered at that
  width. The checklist records the same for live (D13).
- Full visual comparison with the live site is PVUE-14.

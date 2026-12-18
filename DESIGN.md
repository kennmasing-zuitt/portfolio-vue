# Design

This repository ports the live portfolio at https://kenneth.masings.com. There is no separate design system
here: the live site is the visual reference, and `docs/migration/` records it (content, assets, behavior,
screenshots, computed styles).

- Colors, type, spacing and motion tokens are the live site's own: `src/styles/tokens.css` (90 custom properties, plus
  the `.mode-deep` and `.mode-mid` bands) and `src/styles/site.css`, imported globally from `src/main.js`. Nothing in
  this repository defines a palette of its own.
- Images, icons, video, posters, the résumé and the touch icon are in `public/` at their live paths; fonts load from
  Google Fonts through the links in `index.html`. `docs/migration/assets-carryover.md` lists every file and the only two
  edits made to the CSS.
- No redesign. Where this repository and the live site differ, the live site is right.

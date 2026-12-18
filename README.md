# portfolio-vue

Vue 3 port of the portfolio at https://kenneth.masings.com. Single page, hash navigation, no backend.
Status: app shell only (five section placeholders with the published ids). Content, tokens and media arrive in
later tickets; see `AGENTS.md` for the rules and `docs/migration/README.md` for the reference capture.

## Commands (Node 22)

    npm ci
    npm run dev          Vite dev server
    npm run build        production build into dist/
    npm run lint
    npm run format:check
    npm test             Vitest, one run
    npm run verify -- help

## Structure

    src/App.vue               shell: skip link, main#main (story, work, how-i-work, toolbelt), footer#contact
    src/sections/             one component per section
    src/lib/location.js       unknown-URL rule: any path other than / becomes /, known #section kept
    src/composables/          useEventListener (listener removed on unmount)
    src/shell/                useLocationGuard (applies the rule at mount and on popstate)
    scripts/verify/           verify CLI (see AGENTS.md)

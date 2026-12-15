# Figma file: Amplified Hollow — Event Booking

**Link:** https://www.figma.com/design/Slqy7eXUPG4SayBfH5s7z7

Built from [`DESIGN.md`](../../DESIGN.md), which stays the source of truth. If the file and `DESIGN.md` disagree, `DESIGN.md` wins and the file gets updated.

## Pages

- **Cover:** title card in the canvas style.
- **Foundations:** colour swatches, type specimens, spacing scale and the core rules.
- **Components:** Button, Text Button, Chip, Tempo Marks, Stat Block, Section Label, Input, Checkbox, Event Row, Waveform, Stage Light, Light Study, Grain, Brand, Nav Bar, Footer, Auth Tabs.
- **Screens:**
  - Landing: desktop 1440, mobile 390
  - Sign in / Register: Sign in, Register and Sign in with an error state on desktop 1440; Sign in and Register on mobile 390
  - Not Found: desktop 1440, mobile 390

## Tokens

- **Variables:** one collection, `Color` (renamed from `Amplified Hollow` on 2026-12-15), with two modes, `Dark` (default) and `Light` (values from `DESIGN.md` "### Light mode"):
  - `color/*`: 13 colours (the 12 from `DESIGN.md`, plus `color/brass`, a VIP-only colour another session added for Hollow Hall; it is in `hollow-hall-client/DESIGN.md`, not this one. Its light value is `#735723`.)
  - `spacing/*`: 10 sizes
  - `radius/*`: 2 sizes (same in both modes)
- **Light boards (2026-12-15):** on the Components page, `Components · Dark` and `Components · Light` show every component as instances; the light board is set to the Light mode, with the Nav Bar and Footer kept in Dark (dark bands). On the Cover page, `Cover · Light` sits next to the dark Cover.
- **Light-mode overrides on the boards:** white text on paper grounds is switched to `color/bone` (the "brightest solid" rule), and the light Cover's grain uses dark noise.
- **Code names:** each variable's WEB code syntax is the matching CSS variable in [`tokens/theme.css`](tokens/theme.css), e.g. `var(--color-primary)`.
- **Text styles:** 11, named after the `DESIGN.md` typography tokens (`display-xl` … `button`).
- **Audit:** every solid fill and stroke on the Cover, Foundations, Components and Screens pages is bound to a variable. There are no drop shadows and no rounded corners.

## Known exceptions

- **Gradients:** Stage Light and Light Study use fixed gradient stops, because gradient stops cannot be bound to variables. The stops are `color/primary`, `#B8102E` and `color/ember`, or `color/bone` to near-ink.
- **Grain:** the overlay's noise layer uses an unbound 1% white fill. A paint bound to a variable ignores paint opacity and would wash the screen white.
- **Placeholders:** the event names, prices and images (abstract light studies) are made up.

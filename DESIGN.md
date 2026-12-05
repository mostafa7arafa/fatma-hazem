---
name: Fatma Hazem Portfolio
description: A Figma-like design canvas where the page builds itself in reading order — empty frames drawn, images dragged in, text typed raw and styled up.
colors:
  brand-ultramarine: "#3346F0"
  accent-dark: "#8392FF"
  canvas-light: "#F2F3F6"
  board-light: "#FFFFFF"
  ink-light: "#111318"
  mute-light: "#5B626E"
  faint-light: "#868C97"
  hair-light: "#DCDFE4"
  sk-light: "#E4E6EA"
  canvas-dark: "#131418"
  board-dark: "#1C1E23"
  ink-dark: "#ECEDF1"
  mute-dark: "#959BA6"
  faint-dark: "#6E737D"
  hair-dark: "#2B2E35"
  sk-dark: "#2A2D34"
  plate-dark: "#F1F2F4"
  cursor-fatma: "#3346F0"
  cursor-research: "#E25A3C"
  cursor-wireframe: "#5F6570"
  cursor-ui: "#0F9A77"
  cursor-motion: "#C23E9C"
typography:
  hero-display:
    fontFamily: "'Geist Variable', Geist, system-ui, sans-serif"
    fontSize: "clamp(34px, 5.1vw, 78px)"
    fontWeight: 500
    lineHeight: 1.02
    letterSpacing: "-0.045em"
  contact-display:
    fontFamily: "'Geist Variable', Geist, system-ui, sans-serif"
    fontSize: "clamp(30px, 6.2vw, 98px)"
    fontWeight: 500
    lineHeight: 1.0
    letterSpacing: "-0.05em"
  section-intro:
    fontFamily: "'Geist Variable', Geist, system-ui, sans-serif"
    fontSize: "clamp(24px, 2.6vw, 38px)"
    fontWeight: 450
    lineHeight: 1.18
    letterSpacing: "-0.025em"
  card-title:
    fontFamily: "'Geist Variable', Geist, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 550
    lineHeight: 1.4
    letterSpacing: "-0.015em"
  body:
    fontFamily: "'Geist Variable', Geist, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.55
  frame-tag:
    fontFamily: "'Geist Variable', Geist, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.4
  raw-layer:
    fontFamily: "'Times New Roman', Times, serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.35
    letterSpacing: "0"
rounded:
  dock: "12px"
  seg: "8px"
  button: "7px"
  pill: "4px"
  chip: "5px"
components:
  artboard:
    backgroundColor: "{colors.board-light}"
    textColor: "{colors.ink-light}"
    borderColor: "{colors.accent-dark}"
  file-bar:
    backgroundColor: "rgba(255, 255, 255, 0.86)"
    textColor: "{colors.ink-light}"
    borderColor: "{colors.hair-light}"
    height: "52px"
  dock:
    backgroundColor: "rgba(255, 255, 255, 0.86)"
    textColor: "{colors.ink-light}"
    borderColor: "{colors.hair-light}"
    rounded: "{rounded.dock}"
  primary-action:
    backgroundColor: "{colors.brand-ultramarine}"
    textColor: "#FFFFFF"
    rounded: "{rounded.button}"
    padding: "7px 14px"
---

# Design System: Fatma Hazem Portfolio

Direction contract: `.impeccable/surfaces/src-pages-index-astro.md` (canvas redesign v2). Recorded from the built code in `src/styles/tokens.css`, `src/styles/global.css`, `src/styles/canvas.css`, `src/components/canvas/*`, and `src/canvas/*`.

## Overview

**Creative North Star: "The Page Designs Itself"**

The portfolio is a calm, Figma-like design canvas. Every section sits inside crisp artboards over a dot-grid workspace, labelled with small frame tags above their top-left corner. On a visitor's first visit to the home page, five named cursors replay Fatma's own design process in reading order — drawing empty frames, dragging real project files into place, typing raw text, and styling it into Geist — while an auto tour glides down the page. Without JavaScript or under `prefers-reduced-motion: reduce`, the complete finished page renders immediately with zero layout shift.

**Key Characteristics:**
- Light-first canvas (`#F2F3F6` dot grid, `#FFFFFF` artboards) with a full dark theme (`#131418` canvas, `#1C1E23` text boards) that preserves light image plates (`#F1F2F4`) so white-background project mockups stay legible.
- Fatma's own colour is ultramarine `#3346F0` (`#8392FF` in dark theme): primary CTA, the Contact board, her cursor, prototype arrows, and any selection that belongs to the canvas rather than to a project. Each project and 34ML client carries one more colour of its own, sampled from its own imagery (see Project Colour).
- Single typeface: self-hosted `Geist Variable` (`@fontsource-variable/geist`), with intentional `Times New Roman 16px` used only for the raw unstyled layer during live typing.
- Zero layout shift during the build: real text remains in the DOM and accessibility tree at its final geometry while an `aria-hidden` overlay animates on top.
- Desktop-only inspection tools: rulers, build log, and Design mode inspector (`>= 901px`).

## Colors & Theme Tokens

Tokens are defined in `src/styles/tokens.css`. Theme resolution follows `localStorage['fh-theme']` (`light` | `dark`) first, falling back to `prefers-color-scheme`, and is applied before first paint in `src/layouts/Base.astro`.

### Shared Tokens (`:root`)
- `--brand`: `#3346F0` — primary CTA (`.share`), skip link, Contact board background.
- `--edge`: `clamp(16px, 4vw, 64px)` — horizontal page gutter.
- `--ease`: `cubic-bezier(0.22, 0.61, 0.36, 1)` — standard UI/layer easing.
- `--bar-h`: `52px` — sticky file bar height.
- `--font-sans`: `'Geist Variable', Geist, system-ui, sans-serif`.
- `--spring`: `linear(0, 0.36 10%, 0.78 24%, 1.03 44%, 1.01 66%, 1)` — damped spring (~4% overshoot) for selection handles, action pills and chips.

### Light Theme (`:root`, `[data-theme='light']`)
- `--canvas`: `#F2F3F6` — dot-grid workspace background (lifted from `#ECEDF0` so colour washes keep AA headroom).
- `--dot`: `rgba(16, 18, 23, 0.09)` — 22px dot grid pattern.
- `--board`: `#FFFFFF` — artboard face surface.
- `--ink`: `#111318` — primary text.
- `--mute`: `#5B626E` — secondary text, captions, frame tags, nav links (≥ 4.5:1 on every wash peak).
- `--board-ring`: `rgba(17, 19, 24, 0.06)` (dark `rgba(255, 255, 255, 0.06)`) — 1px ring that keeps artboards crisp on the canvas.
- `--aura` / `--aura-warm` / `--wash`: `9%` / `4.5%` / `7%` (dark `14%` / `7%` / `11%`) — peak strength of the hero aura lobes and project washes; mirrored in `src/lib/accent.ts` (`HERO_AURA`, `HOME_WASH`) and unit-tested.
- `--faint`: `#868C97` — headline soft phrase (`.intro h1 .soft`), ruler labels, log timestamps (tuned for WCAG AA contrast at display size).
- `--hair`: `#DCDFE4` — 1px rules, borders, underlines.
- `--sk`: `#E4E6EA` — segmented control track, hover button fill, wireframe CTA fill.
- `--plate`: `#FFFFFF` — media artboard face.
- `--accent`: `#3346F0` — selections, handles, focus rings, dimension pills, prototype arrows.
- `--link`: `#3346F0` — text links outside a project (hero, Contact row, 404); ≥ 4.5:1 on canvas and board.
- `--bar`: `rgba(255, 255, 255, 0.86)` — translucent file bar, dock, and build log.
- `--shadow`: `0 1px 2px rgba(16, 18, 23, 0.06)` — subtle hairline artboard elevation.

### Dark Theme (`[data-theme='dark']`)
- `--canvas`: `#131418` — dark workspace background.
- `--dot`: `rgba(255, 255, 255, 0.06)` — 22px dot grid pattern.
- `--board`: `#1C1E23` — dark artboard face for text boards.
- `--ink`: `#ECEDF1` — primary text.
- `--mute`: `#959BA6` — secondary text, captions, frame tags, nav links.
- `--faint`: `#6E737D` — headline soft phrase, ruler labels, log timestamps (tuned for WCAG AA contrast).
- `--hair`: `#2B2E35` — 1px rules, borders, underlines.
- `--sk`: `#2A2D34` — segmented control track, hover fills, wireframe CTA fill.
- `--plate`: `#F1F2F4` — light plate retained for `.media` boards so light mockups do not clash.
- `--accent`: `#8392FF` — dark-theme selections, handles, focus rings, dimension pills (paired with `#0b0c10` pill ink for contrast).
- `--link`: `#8392FF` — dark-theme text links outside a project.
- `--bar`: `rgba(28, 30, 35, 0.86)` — translucent file bar, dock, and build log.
- `--shadow`: `0 1px 2px rgba(0, 0, 0, 0.4)` — subtle artboard shadow.

### Project Colour (`src/lib/accent.ts`)
Every project carries one accent taken from its **own** imagery: `accent` (light theme) and an optional `accentDark` in project frontmatter (`src/content.config.ts`) and on each `site.experience` item (`src/data/site.ts`). Values were sampled with `sharp` from the covers and screens (saturated-pixel histograms) and, for 34ML clients, from the client's own logo or cover. Light values are deepened only as far as the 3:1 UI floor needs; the hue stays the image's.

`accentStyle()` turns the pair into inline custom properties and **enforces contrast at build time**: `--p` (UI: outlines, handles, pill fill, marker dot; ≥ 3:1 on canvas, board, tinted case canvas and the project's home wash peak), `--p-ink` (text: type labels, links, step numbers; ≥ 4.5:1 on all of those), `--p-on` (pill label, ≥ 4.5:1 on `--p`). `.has-p` picks the light or dark trio by theme. `tests/unit/accent.test.ts` re-checks every project and client in both themes, plus `--ink` and `--mute` on each tinted case canvas.

| Project | accent (light) | accentDark | Sampled from |
|---|---|---|---|
| Ser El Sanaa | `#B36125` | `#E0905A` | terracotta "Ser Elsanaa" wordmark on the cover |
| TAXICO | `#5E8C1E` | `#9BC94D` | lime of the cover, splash and user-flow screens (`#93BF49`), deepened for light |
| Eduplex (Educational Dashboard) | `#3A3557` | `#C9DD7F` | the dashboard's deep-ink sidebar (light) and its lime highlight (dark) |
| Resrvo | `#18797E` | `#5CC2C3` | teal of the cover and the dark-teal booking screens |
| Book Store | `#7B55C7` | `#B49BDD` | lavender cover field (`#B49BDD`), deepened for light |
| E-learning Website | `#1C9A61` | `#3CD490` | green UI tiles on the cover |
| Ramadan Habit Tracker | `#8F8420` | `#E2D43A` | lantern gold-yellow |
| Real Estate Landing Page | `#A15B4F` | `#D48A7D` | brick roof mark |
| Header UI Design | `#B4731A` | `#E0A23A` | saffron of the food photography |
| Logo & Flat Character | `#94712A` | `#C9A24F` | gold monogram on black |
| Social Media Posts | `#1F7FAE` | `#5EB7E2` | sky-blue post backgrounds |
| Premium Card | `#957D2E` | `#D2BD72` | gold card on the website and app covers |
| Knfrm | `#55BF14` (UI `#449910` in light) | — | logo green (`knfrm.svg`) |
| Lugmety | `#D0AD6B` (UI `#9E8451` in light) | — | gold wordmark on dark |
| Argaam | `#F38020` (UI `#CF6D1B` in light) | — | logo orange chip |
| 34ML Careers | `#3B3C47` | `#C0C0BF` | the cover's charcoal-and-grey (34ML's own monochrome) |

**Where project colour appears**
- Home: a board's hover/focus selection outline, corner handles and "Open case study"/"Open site" pill; the 6px marker dot before every frame label; the item's type label (`.work figcaption span`, `.cl .short`).
- Home washes: Client work, Selected work, Systems (each artefact in its source project's colour) and the Process flow (TAXICO; its prototype arrows stay ultramarine) carry a static radial field of `--p` at `--wash` (7% light, 11% dark) on `::before`. It breathes in as the item scrolls through the viewport (`animation-timeline: view()`, opacity only, after the build, off under reduced motion) and shows on hover, focus or while drawing.
- Hero: Currently lists each 34ML client with a 6px dot in its colour; the row links to `#client-<slug>` and glides there.
- Case pages (`html.has-p`): the canvas is `color-mix(in srgb, --p 8%, #F9F9FB)` in light and `color-mix(--p 10%, #131418)` in dark; the title artboard has a 3px inset top band in `--p`; the frame-label dot; links, focus rings and process step numbers use the project colour. The "Next project" board previews the next project's colour.

**Rules**
- One project, one colour. Never mix two project colours on one board; never use a project colour for body text (only labels, links, numbers).
- Fatma's ultramarine is never replaced: file bar "Get in touch", skip link, Contact board, cursors, Process arrows, Design-mode inspector, the Intro's 3px top edge and the hero aura (static radial lobes at `--aura`, plus Research coral at `--aura-warm` beside Currently: the one place a cursor colour leaves the chrome).
- Colour changes are instant or cross-fade through opacity layers; nothing animates `color` or `background-color` for this system.
- A new project needs an `accent` sampled from its own imagery; the unit test fails if one is missing or misses AA.
- No extra brand colour for Fatma (e.g. a paper tint on About): with eleven project colours on the page, ultramarine on neutral grey is what keeps her own boards recognisably hers.

### Cursor Palette (`src/canvas/cursors.ts`)
Cursor colours are reserved strictly for live cursors, their name tags, style/file chips, dock indicator dots, and build-log badges:
- **Fatma**: `#3346F0` (ink `#fff`) — writes headlines, captions, and copy.
- **Research**: `#E25A3C` (ink `#0B0C10`) — draws the Currently frame and research artefacts.
- **Wireframe**: `#5F6570` (ink `#fff`) — draws empty artboard frames.
- **UI**: `#0F9A77` (ink `#0B0C10`) — populates Currently, drags and drops image files, applies colour styles.
- **Motion**: `#C23E9C` (ink `#fff`) — links contact actions and draws Process prototype arrows.

## Typography

**Primary Font:** `Geist Variable` (`@fontsource-variable/geist`, Latin woff2 preloaded in `Base.astro`).
**Raw Layer Font (build-only):** `'Times New Roman', Times, serif` at `16px / 1.35`, weight `400`, tracking `0`, representing an unstyled text layer before typography styles are applied.

### Type Scale
- **Hero Display (`h1`)**: `clamp(34px, 5.1vw, 78px)`, weight `500`, line-height `1.02`, tracking `-0.045em`, max-width `11.5em`.
- **Contact Display (`.contact .big`)**: `clamp(30px, 6.2vw, 98px)`, weight `500`, line-height `1`, tracking `-0.05em`.
- **Case Study Title (`h1`)**: `clamp(32px, 4.8vw, 68px)`, weight `500`, line-height `1.04`, tracking `-0.04em`.
- **Section Intro (`.cap p`)**: `clamp(24px, 2.6vw, 38px)`, weight `450`, line-height `1.18`, tracking `-0.025em`, max-width `20em`.
- **Bio (`.about .bio`)**: `clamp(19px, 1.7vw, 24px)`, weight `400`, line-height `1.38`, tracking `-0.015em`.
- **Work Title (`.work figcaption b`)**: `19px`, weight `550`, tracking `-0.015em`.
- **Body (`html`)**: `15px`, weight `400`, line-height `1.55`.
- **Section Label (`.cap h2`)**: `13.5px`, weight `550`.
- **Frame Tag (`.board .tag`)**: `12px`, `--mute`.
- **Readouts & Rulers**: `9.5px–11.5px` with `font-variant-numeric: tabular-nums`.

## Layout & Grids

- **Canvas background**: `radial-gradient(circle at 1px 1px, var(--dot) 1px, transparent 0)` tiled at `22px × 22px`, `background-attachment: fixed`.
- **Hero**: 2-column grid (`1.75fr / 1fr`), gap `clamp(24px, 3vw, 48px)`, min-height `calc(100svh - 52px)`.
- **Selected Work**: 12-column staggered grid (`.w-a` 1–8, `.w-b` 8–13 bottom-aligned, `.w-c` 2–7, `.w-d` 7–13, `.w-e` 1–9), `4:3` media boards.
- **Process**: 4-column grid of `3:4` TAXICO boards with even steps offset `56px` down, connected by `#noodles` SVG arrows on desktop.
- **Systems**: 12-column asymmetric showcase (7-col and 5-col split) matching each artefact's native aspect ratio.
- **More Work**: 6-column row of `808 / 632` cover boards linking to Behance.
- **About**: 3-column board (Education, Tools, Skills) under a full-width bio.
- **Case Studies**: centered `max-width: 1180px` stack of artboards (Title, Overview/Problem/Process/Learned when present, full-width Screens, Next project).
- **Breakpoint (`<= 900px`)**: single-column hero, work, systems, clients, about, and case grids; 2-column Process and More Work grids; file bar nav, `#noodles`, rulers, Design mode toggle, dock progress bar, and build log are hidden.

## Components

### Artboard (`src/components/canvas/Board.astro`)
- Renders an `<a>` (when `href` is provided) or `<div>` with `.board` (plus `.media` for image boards).
- **Frame tag (`.tag`)**: positioned `7px` above top-left, led by a 6px `--p` dot on project boards; turns `--accent` (`--p-ink` on project boards) on hover, focus-visible, or `.drawing`.
- **Face (`.face`)**: crisp sharp-cornered surface (`--board` or `--plate`) with `var(--shadow)` and `overflow: hidden`.
- **Selection & Handles (`.sel`)**: `1.5px solid var(--accent)` (the project's `--p` inside `.has-p`) inset `-1px` with four `8×8px` square corner handles (`<i>` filled with `--board` and stroked `1.5px solid var(--accent)`). Shown on link hover/focus-visible and while `.drawing`.
- **Dimension / Action Pill (`.dim`)**: centered `8px` below the frame in `--accent`, showing `"Open case study"` on internal links or live `W × H` while being drawn.

### Text Links (`.ul` in `src/styles/global.css`)
- Colour: `--link` (Fatma's ultramarine); inside `.has-p` it is the project's `--p-ink`; on the Contact board links stay the board's white. Bar nav and dock buttons are UI, not text links.
- Rest: a 1px line in the link colour at 38% (`::before`), so links read as links on touch.
- Hover / focus-visible: a full-colour line sweeps in from the left (`::after`, `scaleX 0 → 1`, `0.26s var(--ease)`) and leaves to the right; the arrow span (`.arr`) nudges 2px up-right for ↗, 3px for → (`.e`) and ← (`.w`). Reduced motion: no nudge, the line is instant.
- Links are one line (`nowrap`). The Contact address wraps at the @, so it underlines with `text-decoration` (40% tint, full on hover) instead.

### File Bar (`.bar` in `src/layouts/Base.astro`)
Sticky `52px` header with translucent `--bar` fill, `blur(12px)`, and `1px` `--hair` bottom border. Displays `Fatma Hazem / Portfolio 2026` left, `Work · Process · About` center, and the `--brand` `"Get in touch"` button right (desaturated to `--sk` while `.wire` is active).

### Dock (`src/components/canvas/Dock.astro`)
Fixed bottom-center toolbar (`border-radius: 12px`, `blur(14px)`, `role="toolbar"`). Hidden when JavaScript is disabled (`html.js .dock`).
- **Home build controls**: 5 cursor dots (`#dots`), `"Built n / N layers"` counter (`#count`), `64px` progress bar (`#prog`), `Skip` / `Replay`, and `Tour` (`#tourbtn`, `aria-pressed`).
- **View mode segmented control**: `Preview` | `Design` (`#m-prev`, `#m-des`, desktop only).
- **Theme toggle**: `#theme` icon button switching moon/sun SVGs and persisting `localStorage['fh-theme']`.

### Build Log (`.log`)
Fixed bottom-right `300px` panel shown only while `.building` on desktop (`> 900px`). Displays the four most recent build events with elapsed tabular timestamps (`0.0s`) and cursor-coloured `.who` badges.

## Motion Grammar: The Build

Controlled by `src/canvas/gate.ts`, `build.ts`, `layers.ts`, `images.ts`, and `cursors.ts`. Plays once per browser session on the home page (`sessionStorage['fh-built'] = '1'` marks completion; `?build=force` overrides; `?speed=<factor>` scales all timings in `[0.01, 4]`). Never runs without JS or under `prefers-reduced-motion: reduce`.

Every section builds in reading order using a four-beat grammar:
1. **Draw frame**: `Wireframe` (or `Research`) sweeps `.face` open via `clip-path` (`easeOutCubic`) while `.sel` handles and a live `W × H` pill track the corner.
2. **Drag image**: `UI` waits for `img.decode()` (bounded to `1500ms`), drags an `88×64px` `.ghost` thumbnail + filename tag to the frame center, drops it, and expands the image via circular `clip-path` (`0% → 75%`) with a `1.05 → 1` settle.
3. **Type raw**: `Fatma` (or `UI`) mounts an `aria-hidden="true"` `.layer.raw` overlay on top of the real text element (which remains in the DOM at its final geometry, styled `color: transparent` while `.layered`). Characters type in `Times New Roman 16px` inside a live `.tbox` bounding box with four `6×6px` handles and a blinking caret.
4. **Style up**: font swaps to Geist (`.raw2`, `220ms`), an optional cursor-coloured `.chip` announces the style (e.g. `Geist Medium, 78`), then size, weight, tracking, and colour transition to their final values (`480ms`). The overlay and `.tbox` are removed and the real text becomes visible.

After the Process boards complete, `Motion` draws the six SVG `#noodles` paths (`stroke-dashoffset` animation). State is exposed on `window.__canvas = { state, touring, built, total }`.

**Colour beats.** While wireframed (`html.wire`) the hero aura, the Intro's top edge, the Currently client dots and the CTA are held back. At "applied the colour styles" `UI` clicks the Intro's top edge (160ms press on its arrow), a `.chip.fill` reads `Fill · #3346F0 Ultramarine`, and `wire` comes off so they fade in (opacity, 600ms). When `UI` drops the first image into a project's frame, an eyedropper `.chip.swatch` beside the drop shows that frame's real `--p` hex (240ms spring in, ~1s hold). All chips live in the `aria-hidden` `#cursors` layer and are removed by Skip, Replay and the end of the build.

## Motion After the Build
- **Selection**: corner handles spring out (`scale(.55 → 1)`, `--spring`, 240ms, 15ms stagger); the action pill rises on the same spring (`translateY(6px) scale(.94) → none`); a pressed frame gives `scale(.993)`.
- **Hover parallax** (`src/canvas/parallax.ts`): fine pointers only, Client work and Selected work frames. The image scales to `1.035` and drifts up to 6px against the pointer (never past the room the scale makes), one rAF per move; paused while building or in Design mode; never under reduced motion.
- **Idle cursor**: Fatma's cursor idles at 78% opacity, holds still while the visitor's own pointer moved in the last 5s, and sleeps while the tab is hidden, in Design mode and during a tour.
- **Page transitions**: cross-document view transitions (`@view-transition { navigation: auto }`, CSS only). The file bar holds (`bar`), the root cross-fades (260ms), and each Selected work frame morphs into its case study's title board (`proj-<slug>`, 420ms) and back. Names are unique per page, set only on the five Selected work frames and the case title, and dropped while the home page builds and under reduced motion.
- **Cut on purpose**: scroll-reveal "settle" on boards, magnetic buttons, idle hex tooltips, animated gradients and blur glows.
- **Rollback point**: `main` at `0a9b4d4` (before this colour and motion pass).

## The Tour & Smooth Navigation

- **Auto Tour (`src/canvas/tour.ts`)**: begins `450ms` after the hero finishes on a first visit (never under reduced motion). Drives `buildSection()` top to bottom, scrolling strictly downward while building (`easeInOutCubic`), keeping active elements in view via `follow()`, and gliding back to `y = 0` on completion.
- **User Takeover**: any `wheel`, `touchstart`, `keydown`, or `pointerdown` outside `.dock` stops the tour immediately and hands remaining unbuilt sections to an `IntersectionObserver` (`rootMargin: '0px 0px -30% 0px'`).
- **In-Page Navigation (`src/canvas/scroll.ts`)**: hash links glide smoothly via `smoothTo()` (`550–1300ms`, instant under reduced motion), land below the `52px` file bar, update `location.hash`, and stop any active tour.

## Design Mode (`src/canvas/inspector.ts`, `src/canvas/rulers.ts`)

Desktop-only (`>= 901px`) inspection mode toggled from the dock (`Design` button):
- Displays fixed `20px` top and left document-coordinate rulers (`.ruler.x`, `.ruler.y`) with `10px` minor ticks and `100px` labelled major ticks.
- Hovering any element in `<main>` shows `#insp` (`1px solid var(--accent)`) with a `W × H` pill (plus `fontSize / fontWeight` for text), highlights its projection `.band` on both rulers, and overlays hatched `.pad` regions on `.face` padding.
- Clicking an element inside `<main>` pins/unpins the inspector (`.pin`) and suppresses link navigation.

## Do's and Don'ts

### Do
- **Do** keep real text and links in the DOM and accessibility tree at final geometry so the build produces zero layout shift (CLS <= 0.05).
- **Do** keep `.media` boards on `--plate` (`#F1F2F4`) in dark mode so light mockups remain clear.
- **Do** meet WCAG AA text contrast in both light and dark themes (including `--faint` headlines and dark-theme accent pills).
- **Do** render the complete finished page immediately without JavaScript and under `prefers-reduced-motion: reduce`.
- **Do** keep total gzipped client JS at or below 30 KB with no WebGL or animation libraries.

### Don't
- **Don't** use cursor colours outside cursors, chips, dock dots, and build-log badges (the hero aura's faint coral lobe is the one exception).
- **Don't** remove or blank real DOM text nodes during typing.
- **Don't** show Design mode, rulers, or the build log at `<= 900px`.
- **Don't** show 34ML designs, Fatma's phone number, or invented claims; real covers and facts only.

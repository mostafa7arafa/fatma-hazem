# Fatma Hazem portfolio v2: "the page designs itself"

Date: 2026-12-05 · Status: approved by Mostafa ("now we are ready to the implementation all is good for me")
Supersedes the visual direction of `2026-12-04-portfolio-design.md` (deep-blue WebGL world, rejected on 2026-12-04 as hard on the eyes and generic). Product truth is unchanged and lives in `PRODUCT.md`.

**Visual source of truth:** `docs/design/prototype-c.html` (open it in a browser from the repo: images resolve to `src/assets/projects`). It was iterated with Mostafa screen by screen; when this spec and the prototype disagree on a look or a timing, the prototype wins. Where the spec adds a requirement the prototype does not meet (accessibility, layout shift, real links), the spec wins.

## Intent

Fatma loves sites where the page builds itself (avivashishta.com/lab/agents-at-work, brandon-ta.com/styles/studio, califa.github.io/swarm-site). Her version replays *her own design process* on a Figma-like canvas: empty frames are drawn, text is typed raw and then styled, images are dragged in as files, and the low-fi page becomes hi-fi. A hiring manager sees how she thinks before reading a word, and can skip it at any time.

## The world

- **Canvas:** light grey with a faint dot grid; every section is a white artboard with a small grey frame label above it (Figma frame names). Dark theme: dark canvas, dark text boards, but image boards keep a light plate so her work (white-background mockups) still looks right.
- **Fatma's accent plus one colour per project:** ultramarine `#3346F0` (dark-theme `#8392FF`) is Fatma's own colour, for the primary action, the full Contact board and her cursor. Each project and 34ML client adds one colour sampled from its own imagery (frontmatter `accent`/`accentDark`), shown only on its own board's selection, handles, pill, frame-label dot and type label, and as a faint tint of its case page's canvas; contrast is enforced in code (`src/lib/accent.ts`, AA in both themes). Cursor colours are a separate small set, only for cursors, their labels and chips. (Updated 2026-12-05, Fatma's request.)
- **Type:** Geist Variable only (self-hosted via `@fontsource-variable/geist`). The raw "unstyled layer" state uses Times New Roman 16px on purpose.
- **Tokens:** exactly the prototype's `[data-theme=light]` / `[data-theme=dark]` custom properties, with two contrast fixes: the headline's soft grey part and any `--faint` text must reach 3:1 at its size (light ≥ `#868C97`, dark ≥ `#6E737D`).

## Page: home (`/`)

Order, top to bottom (all copy from the prototype, all facts from `PRODUCT.md` / `src/data/site.ts` / the project files):

1. **File bar** (sticky): "Fatma Hazem / Portfolio 2026", links Work (lands on Client work at 34ML) · Process · About, primary button "Get in touch".
2. **Hero:** Intro artboard (headline, role + city, Email / LinkedIn / Behance / CV) and a "Currently" artboard (34ML role since Oct 2024, five client rows, education line).
3. **Client work at 34ML:** the five clients as the lead work section (covers, logo, what she did, live link where public). Comes first, right after the hero (decision: Fatma, 2026-12-05).
4. **Selected work:** 5 featured projects as media boards on a 12-column staggered grid, each with title, type label (e.g. "E-commerce, team"), and summary. Each links to its case study.
5. **Process:** four TAXICO artefacts (personas, user flow, sketches, final screens) linked by prototype arrows (SVG noodles).
6. **Systems:** Ser El Sanaa design system, Book Store 60/30/10, Eduplex principles, Eduplex palette, each with a caption.
7. **More work:** the six non-featured projects, small media boards linking to Behance.
8. **About:** bio, Education, Tools, Skills.
9. **Contact:** the blue board with the big email, LinkedIn, Behance, Download CV, © line.
10. **Dock** (fixed, bottom centre): cursor dots, "Built n / N layers" + progress, Skip / Replay, Tour, Preview | Design, theme toggle. **Build log** (bottom right, while building).

## Case-study pages (`/work/<slug>/`) and 404

Same canvas world, same bar and dock (theme + Design mode; no build, no tour). Case page: a title artboard (title, summary, role, team/solo, year, tools, Behance link), then artboards for Overview / Problem / Process / What she learned when present, the screens as media boards with their captions, and a "Next project" board. 404: one artboard "Page not found" with a link home. `/more/` is removed (More work lives on the home page).

## The build (home only)

Plays once per browser session (`sessionStorage`), never under `prefers-reduced-motion: reduce`, never without JavaScript. Order and behaviour as in the prototype:

1. Rulers fade in. Wireframe and Research cursors draw the Intro and Currently frames (clip-path reveal + live size pill, blue selection with handles).
2. Fatma types the headline; UI fills the Currently frame; Motion links the contact buttons. Then "applied the colour styles" turns the page hi-fi.
3. Below the hero, every section is built **in reading order**: section title and intro typed, then per item: Wireframe draws the frame → UI drags the image in → Fatma types its text and caption. Process ends with Motion drawing the arrows.

**Frames start empty.** No skeleton bars, no image X placeholders, no list rules until the item's text exists.

**Text is built, not revealed:** each text layer is typed raw (Times New Roman 16px, caret), the font swaps to Geist, then size, weight, tracking and colour animate to the final style. A blue Figma text box with corner handles follows the text as it grows; headlines also show a live size pill and a style chip ("Geist Medium, 78"). Small text in an item is typed in parallel and styled together.

**Images are placed, not shown:** a thumbnail with its file name in a cursor-coloured tag rides with the UI cursor to the frame, is dropped, and the image spreads from the drop point (circular clip + slight settle). Main images one by one; the six More-work covers together.

**No layout shift and no lost content.** From the first paint every element sits at its final size and position; the real text stays in the DOM and in the accessibility tree the whole time (invisible while unbuilt, never removed). The typed/raw/resizing text is a decorative `aria-hidden` overlay on top of the real element, removed when its style lands. Building must add no Cumulative Layout Shift.

## The tour

Starts after the hero (first visit only, never under reduced motion). The tour drives the build top to bottom and only ever scrolls **down** while building: it follows whatever is being built, scrolling just enough to keep the newly built item in view. At the end it returns to the top. Any wheel, touch, key or pointer input on the page stops it immediately; sections then build when they enter the viewport. Skip finishes everything at once. "Tour" in the dock replays the tour on a built page (glides through sections).

## Modes and navigation

- **Design mode:** rulers (top and left, document coordinates), hover inspector (outline, "W × H", font size / weight, hatched padding of the frame, ruler bands). Click selects and pins instead of navigating. Desktop only (hidden ≤ 900px).
- **Theme:** follows `prefers-color-scheme` first, then the visitor's choice (`localStorage`), applied before first paint.
- **In-page links** glide smoothly (custom easing, not CSS `scroll-behavior`), land below the bar, update the hash, are cancelled by the visitor's own scroll, are instant under reduced motion, and stop the tour.
- **Hover:** media boards get the blue selection with handles and an "Open case study" pill.

## Constraints

- Static Astro site, base `/fatma-hazem`, deployed by the existing GitHub Pages workflow. No Three.js, no GSAP, no WebGL: HTML, CSS and a small TypeScript module set. Client JS budget ≤ 30 KB gzipped total.
- Images through `astro:assets` with sizes; below-the-fold images lazy-load, and the build waits (bounded) for an image to decode before dropping it.
- Works fully without JavaScript and under reduced motion: the finished page, immediately.
- WCAG AA text contrast in both themes; keyboard reachable; visible focus; skip link.
- Content rules unchanged: no invented facts; 34ML work is words and links only; team projects credited ("Fatma led design and research"); phone number never on the site; "Open to roles" style claims never on the site.
- Phone layouts as in the prototype (single column, no rulers, no Design mode, no build log).

## Left open on purpose

Her photo, a bio in her own words, and per-project "what she learned" lines wait for Fatma. The headline stays marked as pending her review in `site.ts`.

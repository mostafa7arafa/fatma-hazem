# Fatma Hazem — Portfolio Website

Personal portfolio site for **Fatma Hazem**, UI/UX & Product Designer, built with Astro 7 and deployed to GitHub Pages at `https://mostafa7arafa.github.io/fatma-hazem/`.

## Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start local Astro dev server |
| `npm run build` | Build production static site to `dist/` |
| `npm run preview` | Preview the built site locally |
| `npm run check` | Run Astro and TypeScript diagnostics |
| `npm test` | Run Vitest unit tests (URLs, content schema, ease/gate logic, CV, 30 KB JS budget, leak scan) |
| `npm run e2e` | Run Playwright end-to-end and axe-core accessibility tests (Chromium) |
| `npm run lhci` | Run Lighthouse CI performance, accessibility, and CLS assertions |

## Adding a Project

1. Add optimized cover and screen images (`.webp`) under `src/assets/projects/<slug>/` (`cover.webp` plus `screen-01.webp`, `screen-02.webp`, … for featured case studies).
2. Create `src/content/projects/<slug>.md` with the required frontmatter fields:
   - `title`: Project name
   - `slug`: URL slug (matches folder and filename)
   - `featured`: `true` for a full `/work/<slug>/` case study, `false` for the home page's **More work** section
   - `order`: Display order (1–5 for featured, 6+ for More work)
   - `summary`: One-line summary (≤ 140 characters)
   - `kind` & `homeScreen` (required when `featured: true`): Project type label (e.g. `"E-commerce"`) and 0-based index into `screens` for the home board image
   - `year` & `context` (optional): Year and context label (e.g. `"ITI graduation project · 2024"`)
   - `tools`: Array of tool names
   - `team` & `role`: Boolean team flag and role label
   - `behanceUrl`: Full `https://www.behance.net/gallery/...` URL
   - `cover`: Relative path to `cover.webp`
   - `screens`: Array of `{ src, alt, caption? }` (minimum 3 for featured projects, `[]` for non-featured)
   - `problem`, `process`, `learned` (optional): Omit any section without a primary source
3. Run `npm test` and `npm run check` to validate schema, image paths, and tests.

## Canvas Build, Tour & Design Mode

The site renders as a complete static Astro page on first paint (no JavaScript required) and layers interactive canvas controls (`src/canvas/`) on top:

- **First-visit build (`src/canvas/build.ts`)**: On a visitor's first visit to the home page in a browser session (`sessionStorage['fh-built']`), five named cursors build each section in reading order — drawing frames, dragging images in, typing raw text in an `aria-hidden` overlay, and styling it into Geist — with zero layout shift.
- **Auto tour (`src/canvas/tour.ts`)**: Starts automatically after the hero build and glides down the page as sections build. Any wheel, touch, key, or pointer input stops it immediately; `Skip` finishes the page at once, and `Replay` / `Tour` are available in the bottom dock.
- **Reduced motion & No-JS**: Under `prefers-reduced-motion: reduce` or with JavaScript disabled, the finished page displays immediately and the dock stays hidden without JS.
- **Design mode & Theme (`src/canvas/inspector.ts`, `src/canvas/theme.ts`)**: Desktop (`>= 901px`) includes a `Preview | Design` toggle with document rulers and a hover/click-to-pin inspector. Theme follows `prefers-color-scheme` and persists user choice in `localStorage['fh-theme']`.

Local preview query parameters:
- `?build=force` — replay the first-visit build even if `sessionStorage['fh-built']` is already set.
- `?speed=<factor>` — scale build and tour timings (clamped to `[0.01, 4]`, e.g. `?speed=0.02`).

## Pending from Fatma

- **Hero one-line statement:** `site.heroLine` in `src/data/site.ts` is currently a placeholder draft (`heroLinePending: true`) awaiting Fatma's final wording.
- **Featured project order:** Confirm her preferred top-three / featured ordering across the five case studies.
- **Profile photo:** No portrait photo is included yet; add one once she provides an approved photo.

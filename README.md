# Fatma Hazem — Portfolio Website

Personal portfolio site for **Fatma Hazem**, UI/UX & Product Designer, built with Astro and deployed to GitHub Pages at `https://mostafa7arafa.github.io/fatma-hazem/`.

## Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start local Astro dev server |
| `npm run build` | Build production static site to `dist/` |
| `npm run preview` | Preview the built site locally |
| `npm run check` | Run Astro and TypeScript diagnostics |
| `npm test` | Run Vitest unit tests (URLs, content schema, CV, bundle budget, leak scan) |
| `npm run e2e` | Run Playwright end-to-end and axe-core accessibility tests (Chromium) |
| `npm run lhci` | Run Lighthouse CI mobile performance, accessibility, and CLS assertions |

## Adding a Project

1. Add optimized cover and screen images (`.webp`) under `src/assets/projects/<slug>/` (`cover.webp` plus `screen-01.webp`, `screen-02.webp`, … for featured case studies).
2. Create `src/content/projects/<slug>.md` with the required frontmatter fields:
   - `title`: Project name
   - `slug`: URL slug (matches folder and filename)
   - `featured`: `true` for a full `/work/<slug>/` case study, `false` for `/more/`
   - `order`: Display order (1–5 for featured, 6+ for `/more/`)
   - `summary`: One-line summary (≤ 140 characters)
   - `year` & `context` (optional): Year and context label (e.g. `"ITI graduation project · 2024"`)
   - `tools`: Array of tool names
   - `team` & `role`: Boolean team flag and role label
   - `behanceUrl`: Full `https://www.behance.net/gallery/...` URL
   - `cover`: Relative path to `cover.webp`
   - `screens`: Array of `{ src, alt, caption? }` (minimum 3 for featured projects, `[]` for non-featured)
   - `problem`, `process`, `learned` (optional): Omit any section without a primary source
3. Run `npm test && npm run check` to validate schema, image paths, and tests.

## Hero Tiers

The hero adapts automatically based on device capabilities and user preferences (`src/lib/heroTier.ts`):

- **`webgl`**: Interactive Three.js constellation (WebGL2, sufficient memory/cores, no reduced-motion or save-data). Includes a 30-frame FPS probe that automatically downgrades to `css` below 45 fps.
- **`css`**: Lightweight CSS 3D perspective tilt and drift tier for lower-power devices or browsers without WebGL2.
- **`static`**: Composed static constellation with zero animation for `prefers-reduced-motion: reduce` or JavaScript-disabled browsers.

You can preview any tier locally with `?tier=webgl`, `?tier=css`, or `?tier=static`.

## Pending from Fatma

- **Hero one-line statement:** `site.heroLine` in `src/data/site.ts` is currently a placeholder draft (`heroLinePending: true`) awaiting Fatma's final wording.
- **Featured project order:** Confirm her preferred top-three / featured ordering across the five case studies.
- **Profile photo:** No portrait photo is included yet; add one once she provides an approved photo.

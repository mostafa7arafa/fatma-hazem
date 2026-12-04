---
name: Fatma Hazem Portfolio
description: A night sky you can navigate. Real project covers hang as lit cards in drenched ultramarine, with one apricot spark.
colors:
  deep-night: "#060c2e"
  ground-ultramarine: "#0a1446"
  field-indigo: "#152166"
  ink-white: "#eef1ff"
  ink-muted-periwinkle: "#aeb8ee"
  glow-periwinkle: "#8fa3ff"
  spark-apricot: "#ffb98a"
typography:
  display-hero:
    fontFamily: "Bricolage Grotesque Variable, Hanken Grotesk Variable, sans-serif"
    fontSize: "clamp(2.5rem, 6vw, 6rem)"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Bricolage Grotesque Variable, Hanken Grotesk Variable, sans-serif"
    fontSize: "clamp(1.75rem, 3.5vw, 3rem)"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Bricolage Grotesque Variable, Hanken Grotesk Variable, sans-serif"
    fontSize: "clamp(1.25rem, 2vw, 1.75rem)"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.03em"
  hero-title:
    fontFamily: "Bricolage Grotesque Variable, Hanken Grotesk Variable, sans-serif"
    fontSize: "clamp(1.125rem, 1.6vw, 1.375rem)"
    fontWeight: 500
    lineHeight: 1.6
  body:
    fontFamily: "Hanken Grotesk Variable, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Hanken Grotesk Variable, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
rounded:
  card: "14px"
  chip: "8px"
  skip: "4px"
spacing:
  s-1: "4px"
  s-2: "8px"
  s-3: "12px"
  s-4: "16px"
  s-5: "24px"
  s-6: "40px"
  s-7: "64px"
  s-8: "112px"
components:
  card-cover:
    backgroundColor: "{colors.field-indigo}"
    textColor: "{colors.ink-white}"
    rounded: "{rounded.card}"
  card-cover-caption:
    backgroundColor: "{colors.deep-night}"
    textColor: "{colors.ink-white}"
    typography: "{typography.label}"
    padding: "12px 16px"
  card-section:
    backgroundColor: "{colors.field-indigo}"
    textColor: "{colors.ink-white}"
    rounded: "{rounded.card}"
    padding: "0.8em 1.4em"
  label-chip:
    backgroundColor: "{colors.field-indigo}"
    textColor: "{colors.ink-white}"
    rounded: "{rounded.chip}"
    padding: "4px 12px"
  label-chip-active:
    backgroundColor: "{colors.deep-night}"
    padding: "8px 12px"
  skip-link:
    backgroundColor: "{colors.spark-apricot}"
    textColor: "{colors.deep-night}"
    rounded: "{rounded.skip}"
    padding: "8px 16px"
  nav-link:
    textColor: "{colors.ink-muted-periwinkle}"
    typography: "{typography.label}"
  nav-link-hover:
    textColor: "{colors.spark-apricot}"
---

# Design System: Fatma Hazem Portfolio

Direction contract: `.impeccable/surfaces/src-pages-index-astro.md` (pinned, no seed). Recorded from the built code in `src/styles/tokens.css`, `src/styles/global.css` and `src/components/*`.

## Overview

**Creative North Star: "The Navigable Night Sky"**

The portfolio is a drenched ultramarine field where her real Behance covers hang as lit cards and touching one opens it. The ground is deep night blue, never near-black; the covers carry all the imagery, so the chrome stays quiet. One warm apricot spark marks attention (focus, hover, the arrow on section cards, the caret) and almost nothing else.

Density is airy and editorial: a large name and short copy block lower left, cards floating at varied depth to the right, long measure capped at 68ch. Motion is slow drift and exponential ease-out; content is visible before any motion starts, and the reduced-motion and no-WebGL tiers are complete versions that use the same flat cards.

**Key Characteristics:**
- Single-hue world: every neutral is a blue; there is no white or black surface.
- Bricolage Grotesque display, tight (-0.03em), against Hanken Grotesk text.
- Cards are lit panes with a deep-blue pooled shadow, no glass, no gradient text.
- Apricot is a spark, not a brand fill.
- Transform and opacity only for motion; honors `prefers-reduced-motion` by zeroing durations.

## Colors

A one-hue ultramarine ramp from deep night to periwinkle ink, plus one warm accent.

### Primary
- **Glow Periwinkle** (`#8fa3ff`): the glow light. Hero title line, selection background, scrollbar thumb, the 40% border on section cards.

### Secondary
- **Spark Apricot** (`#ffb98a`): the only warm color. Focus ring, link hover, section-card arrow, text caret, skip link. 

### Neutral
- **Ground Ultramarine** (`#0a1446`): page ground (html, body, hero).
- **Field Indigo** (`#152166`): mid-field. Card base, footer rule, label chip base.
- **Deep Night** (`#060c2e`): deepest tone. Caption plates, scrollbar track, shadow tint (rgb 6 12 46), active chip.
- **Ink White** (`#eef1ff`): primary text, a blue-tinted white.
- **Ink Muted Periwinkle** (`#aeb8ee`): secondary text, nav links, summaries.

### Named Rules
**The One Spark Rule.** Apricot appears only on focus, hover, the section-card arrow, the caret and the skip link. If it fills an area, it is wrong.
**The Blue Neutral Rule.** No pure black, no pure white, no grey. Every neutral is a step on the ultramarine ramp.

## Typography

**Display Font:** Bricolage Grotesque Variable (fallback Hanken Grotesk Variable, sans-serif)
**Body Font:** Hanken Grotesk Variable (fallback system-ui, sans-serif)

**Character:** Bricolage brings a quirky, tightly set voice to names and headings; Hanken keeps the reading text calm and plain.

### Hierarchy
- **Display** (700, clamp 2.5rem to 6rem, 1.08): her name in the hero (h1).
- **Headline** (600, clamp 1.75rem to 3rem, 1.08): section titles (h2).
- **Title** (600, clamp 1.25rem to 1.75rem, 1.08): project titles (h3).
- **Hero title** (500, clamp 1.125rem to 1.375rem): "UI/UX & Product Designer" line, in Glow Periwinkle.
- **Body** (400, 1.0625rem, 1.6): copy, max 68ch.
- **Label** (400/600, 0.8125rem to 0.9375rem): nav, card titles (display 600), summaries, contact links.

### Named Rules
**The Tight Display Rule.** All Bricolage headings use -0.03em tracking and `text-wrap: balance`; section-card labels use -0.02em.

## Layout

Hero is a two-column grid (`minmax(29.5rem,1.05fr) / minmax(0,1.75fr)`) inside a 96rem container: copy bottom-left, constellation poster (16:12, min 34rem) right, cards absolutely placed at varied depth and slight rotation. Spacing is a 4-based scale (4, 8, 12, 16, 24, 40, 64, 112px). Work list rows are a 1.38fr/1fr split that alternates sides, gap 40px. Breakpoints observed: 1120px (hero relaxes), 860px (work, about, case sections stack), 760px (header compacts, header contact hidden, cards drift vertically above the name block).

## Elevation & Depth

Depth is a single pooled shadow in the ground's own blue, not black. Cards rest at `0 24px 48px -12px rgb(6 12 46 / 0.7)` and lift on hover to `0 32px 64px -10px rgb(6 12 46 / 0.85)` (work list: `0 32px 60px -12px`). The active label chip uses `0 12px 28px -6px rgb(6 12 46 / 0.85)`. In the WebGL tier the DOM shadow is removed once the canvas settles and the scene supplies depth.

### Named Rules
**The Pooled Blue Rule.** Shadows are tinted deep-night, offset downward and negative-spread so they pool beneath a card. No glow halos, no glass, no blur backdrops.

## Shapes

Soft but not pill: cards, covers and gallery frames share a 14px radius with `overflow: hidden` so the cover and caption plate clip together. Label chips use 8px, the skip link 4px. Section cards are the same 14px pane with a 1px Glow Periwinkle border at 40% opacity. Covers keep a 4:3 aspect.

## Components

### Cover Card (hero and work list)
- **Shape:** 14px, clipped; Field Indigo base.
- **Content:** 4:3 cover image over a Deep Night caption plate (title in Bricolage 600 0.9375rem, one-line summary clamped to 1 line, muted).
- **Hover / Focus:** lifts `translate3d(0,-6px,0) scale(1.04)`, brightness 1.05, deeper shadow; focus adds a 1px Spark Apricot outline at 3px offset. Work-list variant lifts `translateY(-4px)` only.
- **Transition:** 420ms exponential ease-out (`cubic-bezier(0.16, 1, 0.3, 1)`) on transform, shadow, filter.

### Section Card
A cover-card-shaped pill carrying a label and an apricot arrow icon; it makes About, Experience and Contact part of the same constellation.

### Label Chip (WebGL tier)
An 8px chip with Field Indigo at 0.9 alpha for the title; the active chip darkens to Deep Night, grows padding and reveals a two-line summary.

### Navigation
Monogram (Bricolage 700, 1.25rem) left; links right in muted periwinkle 0.9375rem, no underline, hover to Spark Apricot in 180ms. Links in text keep an underline with 0.25em offset and 1px thickness.

### Skip Link
Apricot pane, Deep Night text, 4px radius, slides in from above on focus.

## Do's and Don'ts

### Do:
- **Do** keep the ground at Ground Ultramarine (`#0a1446`) and tint every shadow with deep-night rgb(6 12 46).
- **Do** use Spark Apricot only for focus, hover, arrows and the caret.
- **Do** animate transform and opacity with the exponential ease-out; let content be visible before any entrance runs.
- **Do** give every card a 14px clipped corner and a 4:3 real cover.
- **Do** keep reduced-motion and no-WebGL tiers complete: same cards, same copy, zero durations.

### Don't:
- **Don't** use a big-name hero over a three-column thumbnail grid.
- **Don't** use near-black, pure white or grey surfaces.
- **Don't** use glass, backdrop blur or gradient text.
- **Don't** show 34ML designs, her phone number, or invented claims; real covers and words only.
- **Don't** animate layout properties.

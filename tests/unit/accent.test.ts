import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { describe, expect, it } from 'vitest';
import { site } from '../../src/data/site';
import {
  CASE_BASE,
  CASE_TINT,
  HERO_AURA,
  HOME_WASH,
  SURFACES,
  TEXT_MIN,
  UI_MIN,
  accentFor,
  caseCanvas,
  contrast,
  heroAuraPeak,
  homeWash,
  surfacesFor,
} from '../../src/lib/accent';

const PROJECTS_DIR = path.resolve('src/content/projects');
const HEX = /^#[0-9A-Fa-f]{6}$/;

const projects = fs
  .readdirSync(PROJECTS_DIR)
  .filter((f) => f.endsWith('.md'))
  .map((f) => matter(fs.readFileSync(path.join(PROJECTS_DIR, f), 'utf-8')).data)
  .map((d) => ({ name: d.slug as string, accent: d.accent as string, accentDark: d.accentDark as string | undefined, featured: d.featured as boolean }));

const clients = site.experience.map((c) => ({ name: c.client, accent: c.accent, accentDark: c.accentDark, featured: false }));
const all = [...projects, ...clients];

// Theme text tokens that must stay readable on a tinted case-page canvas.
const MUTE = { light: '#5B626E', dark: '#959BA6' } as const;
const INK = { light: '#111318', dark: '#ECEDF1' } as const;

describe('project accents', () => {
  it('every project and 34ML client has a hex accent', () => {
    expect(projects).toHaveLength(11);
    expect(clients).toHaveLength(5);
    for (const p of all) {
      expect(p.accent, p.name).toMatch(HEX);
      if (p.accentDark) expect(p.accentDark, p.name).toMatch(HEX);
    }
  });

  for (const p of all) {
    for (const theme of ['light', 'dark'] as const) {
      it(`${p.name} (${theme}) meets AA: text 4.5:1, UI 3:1, pill label 4.5:1`, () => {
        const a = accentFor(p.accent, p.accentDark)[theme];
        for (const bg of surfacesFor(theme, a.ui)) {
          expect(contrast(a.ink, bg), `${p.name} ink ${a.ink} on ${bg}`).toBeGreaterThanOrEqual(TEXT_MIN);
          expect(contrast(a.ui, bg), `${p.name} ui ${a.ui} on ${bg}`).toBeGreaterThanOrEqual(UI_MIN);
        }
        expect(contrast(a.on, a.ui), `${p.name} pill ${a.on} on ${a.ui}`).toBeGreaterThanOrEqual(TEXT_MIN);
      });
    }
  }

  for (const p of projects.filter((x) => x.featured)) {
    for (const theme of ['light', 'dark'] as const) {
      it(`${p.name} (${theme}) case canvas keeps body and muted text at AA`, () => {
        const a = accentFor(p.accent, p.accentDark)[theme];
        const tinted = caseCanvas(theme, a.ui);
        expect(contrast(MUTE[theme], tinted)).toBeGreaterThanOrEqual(TEXT_MIN);
        expect(contrast(INK[theme], tinted)).toBeGreaterThanOrEqual(TEXT_MIN);
      });
    }
  }

  it('CSS tint ratios match the ones the contrast check uses', () => {
    const css = fs.readFileSync(path.resolve('src/styles/canvas.css'), 'utf-8');
    expect(css).toContain(`--p-tint: ${CASE_TINT.light * 100}%`);
    expect(css).toContain(`--p-tint: ${CASE_TINT.dark * 100}%`);
    expect(css).toContain(`--p-base: ${CASE_BASE.light}`);
    expect(css).toContain(`--p-base: ${CASE_BASE.dark}`);
  });
});

describe('text link colours', () => {
  const tokens = fs.readFileSync(path.resolve('src/styles/tokens.css'), 'utf-8');
  const canvasCss = fs.readFileSync(path.resolve('src/styles/canvas.css'), 'utf-8');
  const links = Array.from(tokens.matchAll(/--link:\s*(#[0-9A-Fa-f]{6})/g)).map((m) => m[1]);
  const brand = /--brand:\s*(#[0-9A-Fa-f]{6})/.exec(tokens)?.[1] ?? '';

  it('tokens.css declares Fatma\'s link colour for light and both dark blocks', () => {
    expect(links).toEqual(['#3346F0', '#8392FF', '#8392FF']);
  });

  for (const [theme, link] of [
    ['light', '#3346F0'],
    ['dark', '#8392FF'],
  ] as const) {
    it(`Fatma's link colour (${theme}) meets 4.5:1 on the hero, About and canvas`, () => {
      const s = SURFACES[theme];
      for (const bg of [s.board, s.canvas]) {
        expect(contrast(link, bg), `${link} on ${bg}`).toBeGreaterThanOrEqual(TEXT_MIN);
      }
    });
  }

  it('Contact board links (white on ultramarine) meet 4.5:1', () => {
    expect(brand).toBe('#3346F0');
    expect(contrast('#FFFFFF', brand)).toBeGreaterThanOrEqual(TEXT_MIN);
  });

  it('project and client links use the contrast-checked text colour', () => {
    expect(canvasCss).toMatch(/\.has-p\s*\{\s*--link:\s*var\(--p-ink\);/);
    expect(canvasCss).toMatch(/\.contact \.ul\s*\{\s*color:\s*inherit;/);
  });

  for (const p of all) {
    for (const theme of ['light', 'dark'] as const) {
      it(`${p.name} links (${theme}) meet 4.5:1 on board, canvas and case canvas`, () => {
        const a = accentFor(p.accent, p.accentDark)[theme];
        for (const bg of surfacesFor(theme, a.ui)) {
          expect(contrast(a.ink, bg), `${p.name} link ${a.ink} on ${bg}`).toBeGreaterThanOrEqual(TEXT_MIN);
        }
      });
    }
  }
});

describe('home colour washes', () => {
  const tokens = fs.readFileSync(path.resolve('src/styles/tokens.css'), 'utf-8');
  const pct = (name: string): number[] =>
    Array.from(tokens.matchAll(new RegExp(`--${name}:\\s*([\\d.]+)%`, 'g'))).map((m) => Number(m[1]) / 100);

  it('tokens.css wash and aura strengths match the ones the contrast check uses', () => {
    expect(pct('wash')).toEqual([HOME_WASH.light, HOME_WASH.dark, HOME_WASH.dark]);
    expect(pct('aura')).toEqual([HERO_AURA.light.cool, HERO_AURA.dark.cool, HERO_AURA.dark.cool]);
    expect(pct('aura-warm')).toEqual([HERO_AURA.light.warm, HERO_AURA.dark.warm, HERO_AURA.dark.warm]);
    expect(tokens).toContain(`--canvas: ${SURFACES.light.canvas}`);
    expect(tokens).toContain(`--mute: ${MUTE.light}`);
    expect(tokens).toContain(`--mute: ${MUTE.dark}`);
  });

  for (const theme of ['light', 'dark'] as const) {
    it(`muted text and frame labels (${theme}) keep AA on the hero aura peak`, () => {
      const peak = heroAuraPeak(theme);
      expect(contrast(MUTE[theme], peak), `mute on ${peak}`).toBeGreaterThanOrEqual(TEXT_MIN);
      expect(contrast(INK[theme], peak), `ink on ${peak}`).toBeGreaterThanOrEqual(TEXT_MIN);
    });

    it(`muted text (${theme}) keeps AA on every project's home wash peak`, () => {
      const peaks = all.map((p) => ({ name: p.name, bg: homeWash(theme, accentFor(p.accent, p.accentDark)[theme].ui) }));
      const worst = peaks.reduce((a, b) => (contrast(MUTE[theme], b.bg) < contrast(MUTE[theme], a.bg) ? b : a));
      expect(contrast(MUTE[theme], worst.bg), `mute on ${worst.name} wash ${worst.bg}`).toBeGreaterThanOrEqual(TEXT_MIN);
      for (const p of peaks) {
        expect(contrast(INK[theme], p.bg), `ink on ${p.name} wash`).toBeGreaterThanOrEqual(TEXT_MIN);
      }
    });
  }
});

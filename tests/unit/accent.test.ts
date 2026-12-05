import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { describe, expect, it } from 'vitest';
import { site } from '../../src/data/site';
import {
  CASE_BASE,
  CASE_TINT,
  TEXT_MIN,
  UI_MIN,
  accentFor,
  caseCanvas,
  contrast,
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
const MUTE = { light: '#626975', dark: '#959BA6' } as const;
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

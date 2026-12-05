import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PAGES = [
  { name: 'home', url: './' },
  { name: 'case study (Ser El Sanaa)', url: 'work/ser-el-sanaa/' },
  { name: 'case study (TAXICO)', url: 'work/taxico/' },
  { name: 'case study (Book Store)', url: 'work/book-store/' },
  { name: '404 page', url: 'does-not-exist/' },
];

test.describe('accessibility (axe-core)', () => {
  for (const target of PAGES) for (const theme of ['light', 'dark'] as const) {
    test(`${target.name} (${theme}) has zero serious or critical violations`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem('fh-theme', t), theme);
      await page.goto(target.url, { waitUntil: 'networkidle' });

      const results = await new AxeBuilder({ page }).analyze();
      const severe = results.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      );

      expect(
        severe,
        severe.map((v) => `${v.impact}: ${v.id} (${v.help}) -> ${v.nodes.length} node(s)`).join('\n'),
      ).toEqual([]);
    });
  }
});

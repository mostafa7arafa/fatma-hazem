import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PAGES = [
  { name: 'home (default tier)', url: './' },
  { name: 'home (static tier)', url: './?tier=static' },
  { name: 'case study (Ser El Sanaa)', url: 'work/ser-el-sanaa/' },
  { name: 'more work', url: 'more/' },
  { name: '404 page', url: 'does-not-exist/' },
];

test.describe('accessibility (axe-core)', () => {
  for (const target of PAGES) {
    test(`${target.name} has zero serious or critical violations`, async ({ page }) => {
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

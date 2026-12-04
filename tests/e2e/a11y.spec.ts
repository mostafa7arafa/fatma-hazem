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

  test('mobile (390x844) gives every hero a[data-card] a non-empty accessible name and zero severe violations', async ({
    browser,
  }, testInfo) => {
    const context = await browser.newContext({
      baseURL: testInfo.project.use.baseURL,
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();

    try {
      await page.goto('./', { waitUntil: 'networkidle' });

      const cards = page.locator('[data-hero-cards] a[data-card]');
      const count = await cards.count();
      expect(count).toBeGreaterThan(0);

      for (let i = 0; i < count; i++) {
        const card = cards.nth(i);
        const name = await card.evaluate((el) => {
          const ariaLabel = el.getAttribute('aria-label')?.trim() ?? '';
          const text = el.textContent?.trim() ?? '';
          return ariaLabel || text;
        });
        expect(name.length, `card #${i} missing accessible name`).toBeGreaterThan(0);
      }

      const results = await new AxeBuilder({ page }).analyze();
      const severe = results.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      );
      expect(
        severe,
        severe.map((v) => `${v.impact}: ${v.id} (${v.help}) -> ${v.nodes.length} node(s)`).join('\n'),
      ).toEqual([]);
    } finally {
      await context.close();
    }
  });
});

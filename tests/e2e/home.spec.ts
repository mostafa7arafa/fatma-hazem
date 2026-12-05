import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { site } from '../../src/data/site';

const FEATURED_SLUGS = [
  'ser-el-sanaa',
  'taxico',
  'educational-dashboard',
  'resrvo',
  'book-store',
];

test('home renders complete without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('./');

  const h1 = page.locator('h1');
  await expect(h1).toHaveText(site.heroLine);

  const workBoards = page.locator('#work .work a.board');
  await expect(workBoards).toHaveCount(5);
  for (let i = 0; i < FEATURED_SLUGS.length; i++) {
    await expect(workBoards.nth(i)).toHaveAttribute(
      'href',
      `/fatma-hazem/work/${FEATURED_SLUGS[i]}/`,
    );
  }

  await expect(page.locator('#process .pstep')).toHaveCount(4);
  await expect(page.locator('#systems .board')).toHaveCount(4);
  await expect(page.locator('.xp li')).toHaveCount(5);

  const moreLinks = page.locator('.more a.board');
  await expect(moreLinks).toHaveCount(6);
  for (let i = 0; i < 6; i++) {
    await expect(moreLinks.nth(i)).toHaveAttribute('href', /behance\.net/);
    await expect(moreLinks.nth(i)).toHaveAttribute('target', '_blank');
  }

  await expect(page.locator(`#contact a[href="mailto:${site.email}"]`)).toBeVisible();
  await expect(
    page.locator('a[href="/fatma-hazem/cv/Fatma_Hazem_CV.pdf"]').first(),
  ).toBeVisible();

  const imgs = page.locator('.face img');
  const imgCount = await imgs.count();
  expect(imgCount).toBeGreaterThan(0);
  for (let i = 0; i < imgCount; i++) {
    const alt = await imgs.nth(i).getAttribute('alt');
    expect(alt?.trim().length ?? 0).toBeGreaterThan(0);
  }

  await expect(page.locator('.dock')).toBeHidden();
  await context.close();
});

test('no horizontal overflow on a phone', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  await page.goto('./', { waitUntil: 'networkidle' });

  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(390);
  await context.close();
});

for (const theme of ['light', 'dark'] as const) {
  test(`axe has no serious or critical violations in ${theme} theme`, async ({ page }) => {
    await page.addInitScript((t) => {
      localStorage.setItem('fh-theme', t);
    }, theme);

    await page.goto('./', { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);

    const results = await new AxeBuilder({ page }).analyze();
    const severe = results.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    );

    expect(
      severe,
      severe
        .map((v) => `${v.impact}: ${v.id} (${v.help}) -> ${v.nodes.length} node(s)`)
        .join('\n'),
    ).toEqual([]);
  });
}

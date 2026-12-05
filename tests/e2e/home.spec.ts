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

  // At 34ML: one figure per client, every cover with alt text, real links only.
  const clients = page.locator('#clients .cl > figure');
  await expect(clients).toHaveCount(site.experience.length);
  for (let i = 0; i < site.experience.length; i++) {
    const item = site.experience[i];
    const fig = clients.nth(i);
    await expect(fig.locator('figcaption b')).toHaveText(item.client);
    await expect(fig.locator('figcaption .short')).toHaveText(item.short);
    await expect(fig.locator('figcaption p')).toHaveText(item.what);
    // The logo sits beside the client name, so it is decorative.
    await expect(fig.locator('figcaption .logo img')).toHaveAttribute('alt', '');
    const covers = fig.locator('.board.media .face img');
    expect(await covers.count()).toBeGreaterThan(0);
    for (const alt of await covers.evaluateAll((els) => els.map((e) => e.getAttribute('alt') ?? ''))) {
      expect(alt.trim().length).toBeGreaterThan(10);
    }
    const boardHref = item.url ?? item.appStore;
    if (item.url) {
      await expect(fig.locator(`figcaption a[href="${item.url}"]`)).toHaveCount(1);
    }
    const boards = fig.locator('a.board');
    if (boardHref) {
      expect(await boards.count()).toBeGreaterThan(0);
      for (let j = 0; j < (await boards.count()); j++) {
        await expect(boards.nth(j)).toHaveAttribute('href', boardHref);
        // The caption carries the same link: the board leaves the tab order.
        await expect(boards.nth(j)).toHaveAttribute('tabindex', '-1');
        await expect(fig.locator(`figcaption a[href="${boardHref}"]`)).toHaveCount(1);
        await expect(boards.nth(j).locator('.dim')).toHaveText(
          item.url ? 'Open site' : 'Open in App Store',
        );
      }
    } else {
      await expect(boards).toHaveCount(0);
    }
  }
  await expect(page.locator('#clients .board.media')).toHaveCount(6);

  const premium = clients.filter({ hasText: 'Premium Card' }).first();
  await expect(premium.locator('a', { hasText: 'App Store' })).toHaveAttribute(
    'href',
    'https://apps.apple.com/eg/app/premium-card/id551094202',
  );
  const argaam = clients.filter({ hasText: 'Argaam' }).first();
  await expect(argaam.locator('figcaption a', { hasText: 'App Store' })).toHaveAttribute(
    'href',
    'https://apps.apple.com/app/id6705133734',
  );
  await expect(argaam.locator('figcaption a', { hasText: 'App Store' })).toHaveAccessibleName(
    'Argaam ON on the App Store',
  );
  const lugmety = clients.filter({ hasText: 'Lugmety' }).first();
  await expect(lugmety.locator('a[href*="apps.apple.com"], a[href*="play.google.com"]')).toHaveCount(0);
  await expect(lugmety.locator('figcaption a[href="https://lugmety.com/"]')).toHaveCount(1);
  await expect(page.locator('#clients a', { hasText: 'Google Play' })).toHaveCount(0);
  await expect(page.locator('#clients figcaption a', { hasText: 'App Store' })).toHaveCount(2);

  const external = page.locator('#clients a[href^="http"]');
  expect(await external.count()).toBeGreaterThan(0);
  for (const a of await external.all()) {
    await expect(a).toHaveAttribute('target', '_blank');
    await expect(a).toHaveAttribute('rel', /noopener/);
  }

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

test('34ML client work leads: it comes right after the hero, then Selected work', async ({
  page,
}) => {
  await page.addInitScript(() => sessionStorage.setItem('fh-built', '1'));
  await page.goto('./');

  const order = await page
    .locator('main > section')
    .evaluateAll((els) => els.map((el) => (el.classList.contains('hero') ? 'hero' : el.id)));
  expect(order.slice(0, 3)).toEqual(['hero', 'clients', 'work']);
  expect(order.slice(3)).toEqual(['process', 'systems', 'more-work', 'about', 'contact']);

  await expect(page.locator('#clients .cap h2')).toHaveText('Client work at 34ML');
  await expect(page.locator('#work .cap h2')).toHaveText('Selected work');

  // The bar's Work link lands on the 34ML section, the first work.
  await expect(page.locator('.bar nav a', { hasText: 'Work' })).toHaveAttribute(
    'href',
    '/fatma-hazem/#clients',
  );
  await expect(page.locator('.bar nav a')).toHaveText(['Work', 'Process', 'About']);
});

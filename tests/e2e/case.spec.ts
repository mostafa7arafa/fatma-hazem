import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const TAXICO_SCREEN_ALTS = [
  'Two phone mockups showing the Taxico splash logo and a green Create account sign-up form',
  'Competitive analysis table comparing Uber, Careem, inDrive, DiDi, and Taxico across 14 features',
  'Two user personas: Mohamed Ahmed (rider) and Ashraf Rady (driver) with bio, goals, motivations, and frustrations',
  'Green empathy maps (says, thinks, does, feels) for the rider and the driver',
  'User journey map for rider Mohamed showing actions, tasks, feelings, and opportunities',
  'Green user flow diagram from onboarding to rider or driver, sign in or sign up, and home',
  'App site map branching from Home to Profile, Wallet, Type of Trip, Trip Options, Safety, and Mode',
  'Hand-drawn paper sketches of login, sign up, and profile screens',
];

test.describe('case-study pages and 404', () => {
  test('/work/taxico/ renders title artboard, screens as media boards, optional sections, and next project', async ({
    page,
  }) => {
    const response = await page.goto('work/taxico/');
    expect(response?.status()).toBe(200);

    const titleBoard = page
      .locator('.board')
      .filter({ has: page.locator('.tag', { hasText: /^Case study \/ TAXICO$/ }) });
    await expect(titleBoard).toBeVisible();
    await expect(titleBoard.locator('h1')).toHaveText('TAXICO');
    await expect(titleBoard).toContainText('Team project · Fatma led design and research');
    await expect(titleBoard).toContainText('2024');
    await expect(titleBoard).toContainText('Figma');

    const behanceLink = titleBoard.locator(
      'a[href="https://www.behance.net/gallery/202797073/TAXICO-Case-Study"]',
    );
    await expect(behanceLink).toBeVisible();
    await expect(behanceLink).toHaveAttribute('target', '_blank');

    // Expected section frame tags present; missing optional section omitted
    await expect(page.locator('.board .tag', { hasText: /^Overview$/ })).toBeVisible();
    await expect(page.locator('.board .tag', { hasText: /^Problem$/ })).toBeVisible();
    await expect(page.locator('.board .tag', { hasText: /^Process$/ })).toBeVisible();
    await expect(page.locator('.board .tag', { hasText: /^Screens$/ })).toBeVisible();
    await expect(page.locator('.board .tag', { hasText: /^What she learned$/ })).toHaveCount(0);

    // Every screen renders as a media board with its alt and loads cleanly
    const mediaBoards = page.locator('.board.media');
    await expect(mediaBoards).toHaveCount(TAXICO_SCREEN_ALTS.length);

    for (let i = 0; i < TAXICO_SCREEN_ALTS.length; i++) {
      const img = mediaBoards.nth(i).locator('.face img');
      await expect(img).toHaveAttribute('alt', TAXICO_SCREEN_ALTS[i]);
      await img.scrollIntoViewIfNeeded();
      await expect
        .poll(async () => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
        .toBe(true);
    }

    // Next project board links to educational-dashboard
    const nextBoard = page
      .locator('a.board')
      .filter({ has: page.locator('.tag', { hasText: /^Next project$/ }) });
    await expect(nextBoard).toBeVisible();
    await expect(nextBoard).toHaveAttribute('href', '/fatma-hazem/work/educational-dashboard/');
  });

  test('optional sections render only when their data exists', async ({ page }) => {
    await page.goto('work/ser-el-sanaa/');
    await expect(page.locator('.board .tag', { hasText: /^What she learned$/ })).toBeVisible();
    await expect(page.locator('.board .tag', { hasText: /^Problem$/ })).toBeVisible();

    await page.goto('work/educational-dashboard/');
    await expect(page.locator('.board .tag', { hasText: /^Problem$/ })).toHaveCount(0);
    await expect(page.locator('.board .tag', { hasText: /^What she learned$/ })).toHaveCount(0);
    await expect(page.locator('.board .tag', { hasText: /^Process$/ })).toBeVisible();
  });

  test('Book Store next project wraps to Ser El Sanaa', async ({ page }) => {
    await page.goto('work/book-store/');
    const nextBoard = page
      .locator('a.board')
      .filter({ has: page.locator('.tag', { hasText: /^Next project$/ }) });
    await expect(nextBoard).toBeVisible();
    await expect(nextBoard).toHaveAttribute('href', '/fatma-hazem/work/ser-el-sanaa/');
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`/work/taxico/ has zero serious or critical axe violations in ${theme} theme`, async ({
      page,
    }) => {
      await page.addInitScript((t) => {
        localStorage.setItem('fh-theme', t);
      }, theme);

      await page.goto('work/taxico/', { waitUntil: 'networkidle' });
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

  test('/work/taxico/ has no horizontal overflow at 390px', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();
    await page.goto('work/taxico/', { waitUntil: 'networkidle' });

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(390);
    await context.close();
  });

  test('/404.html shows Page not found and a link to /fatma-hazem/', async ({ page }) => {
    const response = await page.goto('404.html');
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveText('Page not found');
    await expect(page.locator('main a[href="/fatma-hazem/"]')).toBeVisible();
  });
});

import { expect, test } from '@playwright/test';

test.use({
  launchOptions: {
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  },
});

test.describe('WebGL constellation hero', () => {
  test('mounts WebGL canvas, preserves keyboard focusable links, and pauses offscreen or hidden', async ({
    page,
  }) => {
    await page.goto('./?tier=webgl&nofps=1');

    const hero = page.locator('#hero');
    await expect(hero).toHaveAttribute('data-tier', 'webgl');
    await expect(hero).toHaveAttribute('data-webgl-ready', '');

    const canvas = page.locator('canvas[data-hero-canvas]');
    await expect(canvas).toBeVisible();
    await expect(canvas).toHaveAttribute('aria-hidden', 'true');

    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as { __hero?: { tier: string; running: boolean } }).__hero),
      )
      .toEqual({ tier: 'webgl', running: true });

    // HTML project card links stay in DOM, in project order, focusable with visible focus outline
    const expectedSlugs = [
      'ser-el-sanaa',
      'taxico',
      'educational-dashboard',
      'resrvo',
      'book-store',
    ];
    const projectLinks = page.locator('[data-hero-cards] a[data-card][data-slug]');
    await expect(projectLinks).toHaveCount(5);

    // Focus first project card via Tab until reached, then verify Tab order and visible focus outline
    const firstLink = projectLinks.first();
    await firstLink.focus();
    for (let i = 0; i < expectedSlugs.length; i++) {
      const focused = page.locator(':focus');
      await expect(focused).toHaveAttribute('data-slug', expectedSlugs[i]);
      const outlineStyle = await focused.evaluate((el) => getComputedStyle(el).outlineStyle);
      expect(outlineStyle).not.toBe('none');
      if (i < expectedSlugs.length - 1) {
        await page.keyboard.press('Tab');
      }
    }

    // Scroll hero out of view -> running becomes false
    await page.locator('#contact').scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        page.evaluate(
          () => (window as unknown as { __hero?: { running: boolean } }).__hero?.running,
        ),
      )
      .toBe(false);

    // Scroll back up -> running resumes
    await hero.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        page.evaluate(
          () => (window as unknown as { __hero?: { running: boolean } }).__hero?.running,
        ),
      )
      .toBe(true);

    // Hidden document pauses loop
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect
      .poll(() =>
        page.evaluate(
          () => (window as unknown as { __hero?: { running: boolean } }).__hero?.running,
        ),
      )
      .toBe(false);
  });

  test('supports touch scroll over hero and tap navigation on mobile viewport', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();

    try {
      await page.goto('http://localhost:4321/fatma-hazem/?tier=webgl&nofps=1');

      const hero = page.locator('#hero');
      await expect(hero).toHaveAttribute('data-tier', 'webgl');
      await expect(hero).toHaveAttribute('data-webgl-ready', '');

      // Wheel over hero scrolls the page
      const posterBox = await page.locator('[data-hero-poster]').boundingBox();
      expect(posterBox).not.toBeNull();
      await page.mouse.move(
        posterBox!.x + posterBox!.width / 2,
        posterBox!.y + posterBox!.height / 2,
      );
      await page.mouse.wheel(0, 400);
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBeGreaterThan(0);

      // Scroll back to top and tap the first card's on-screen position -> navigates to ser-el-sanaa
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }));
      const firstCardBox = await page
        .locator('[data-hero-cards] a[data-card][data-slug="ser-el-sanaa"]')
        .boundingBox();
      expect(firstCardBox).not.toBeNull();
      await page.touchscreen.tap(
        firstCardBox!.x + firstCardBox!.width / 2,
        firstCardBox!.y + firstCardBox!.height / 2,
      );

      await expect(page).toHaveURL(/\/fatma-hazem\/work\/ser-el-sanaa\/$/, { timeout: 10000 });
    } finally {
      await context.close();
    }
  });

  test('renders no WebGL canvas when prefers-reduced-motion is reduce', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');

    await expect(page.locator('#hero')).toHaveAttribute('data-tier', 'static');
    await expect(page.locator('canvas[data-hero-canvas]')).toHaveCount(0);
  });
});

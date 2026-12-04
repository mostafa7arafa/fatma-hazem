import { expect, test } from '@playwright/test';

test.use({
  launchOptions: {
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  },
});

interface HeroDebugState {
  tier: string;
  running: boolean;
  highlighted?: string | null;
}

test.describe('WebGL constellation hero', () => {
  test('mounts WebGL canvas, highlights on hover/Tab with visible caption, and pauses offscreen or hidden', async ({
    page,
  }) => {
    await page.goto('./?tier=webgl&nofps=1&test=1');

    const hero = page.locator('#hero');
    await expect(hero).toHaveAttribute('data-tier', 'webgl');
    await expect(hero).toHaveAttribute('data-webgl-ready', '');

    const canvas = page.locator('canvas[data-hero-canvas]');
    await expect(canvas).toBeVisible();
    await expect(canvas).toHaveAttribute('aria-hidden', 'true');

    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as { __hero?: HeroDebugState }).__hero),
      )
      .toMatchObject({ tier: 'webgl', running: true });

    // V1 + F1: Hovering the first card's center highlights it and reveals its overlay chip above canvas
    const firstLink = page.locator('[data-hero-cards] a[data-card][data-slug="ser-el-sanaa"]');
    const firstChip = page.locator('[data-hero-labels] [data-label-slug="ser-el-sanaa"]');
    const firstBox = await firstLink.boundingBox();
    expect(firstBox).not.toBeNull();
    await page.mouse.move(firstBox!.x + firstBox!.width / 2, firstBox!.y + firstBox!.height / 2);

    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as { __hero?: HeroDebugState }).__hero?.highlighted),
      )
      .toBe('ser-el-sanaa');
    await expect(firstChip).toHaveAttribute('data-active', 'true');
    await expect(firstChip.locator('.hero-label-summary')).toBeVisible();

    // F1: Verify via elementFromPoint that the overlay chip is genuinely above the canvas
    const chipBox = await firstChip.boundingBox();
    expect(chipBox).not.toBeNull();
    const topElementIsChip = await page.evaluate(
      ({ x, y }) => {
        const top = document.elementFromPoint(x, y);
        return Boolean(top && top.closest('[data-label-slug="ser-el-sanaa"]'));
      },
      { x: chipBox!.x + chipBox!.width / 2, y: chipBox!.y + chipBox!.height / 2 },
    );
    expect(topElementIsChip).toBe(true);

    // Move mouse off hero to clear hover before testing keyboard Tab focus
    await page.mouse.move(5, 5);
    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as { __hero?: HeroDebugState }).__hero?.highlighted),
      )
      .toBeNull();

    // R10: Tab to the first project link -> 3D card highlighted, caption visible, Tab order preserved
    const expectedSlugs = [
      'ser-el-sanaa',
      'taxico',
      'educational-dashboard',
      'resrvo',
      'book-store',
    ];
    const projectLinks = page.locator('[data-hero-cards] a[data-card][data-slug]');
    await expect(projectLinks).toHaveCount(5);

    // Tab from top of page until the first project card receives focus
    let reachedFirst = false;
    for (let step = 0; step < 30; step++) {
      await page.keyboard.press('Tab');
      const slug = await page
        .locator(':focus')
        .getAttribute('data-slug')
        .catch(() => null);
      if (slug === 'ser-el-sanaa') {
        reachedFirst = true;
        break;
      }
    }
    expect(reachedFirst).toBe(true);

    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as { __hero?: HeroDebugState }).__hero?.highlighted),
      )
      .toBe('ser-el-sanaa');
    await expect(firstChip).toHaveAttribute('data-active', 'true');
    await expect(firstChip.locator('.hero-label-summary')).toBeVisible();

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
        page.evaluate(() => (window as unknown as { __hero?: HeroDebugState }).__hero?.running),
      )
      .toBe(false);

    // Scroll back up -> running resumes
    await hero.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as { __hero?: HeroDebugState }).__hero?.running),
      )
      .toBe(true);

    // Hidden document pauses loop
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as { __hero?: HeroDebugState }).__hero?.running),
      )
      .toBe(false);
  });

  test('navigates on card click and recovers cleanly on browser back (R1)', async ({ page }) => {
    await page.goto('./?tier=webgl&nofps=1');

    const hero = page.locator('#hero');
    await expect(hero).toHaveAttribute('data-webgl-ready', '');

    const firstLink = page.locator('[data-hero-cards] a[data-card][data-slug="ser-el-sanaa"]');
    const box = await firstLink.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);

    await expect(page).toHaveURL(/\/fatma-hazem\/work\/ser-el-sanaa\/$/, { timeout: 10000 });

    await page.goBack();
    await expect(page).toHaveURL(/\/fatma-hazem\/\?tier=webgl&nofps=1$/);

    await expect
      .poll(
        () =>
          page.evaluate(() => (window as unknown as { __hero?: HeroDebugState }).__hero?.running),
        { timeout: 2000 },
      )
      .toBe(true);

    // Stays on home for 2s (no re-triggering of glide)
    await page.waitForTimeout(2000);
    await expect(page).toHaveURL(/\/fatma-hazem\/\?tier=webgl&nofps=1$/);
  });

  test('supports touch scroll over hero and tap navigation on mobile viewport', async ({
    browser,
  }, testInfo) => {
    const context = await browser.newContext({
      baseURL: testInfo.project.use.baseURL,
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();

    try {
      await page.goto('./?tier=webgl&nofps=1&test=1');

      const hero = page.locator('#hero');
      await expect(hero).toHaveAttribute('data-tier', 'webgl');
      await expect(hero).toHaveAttribute('data-webgl-ready', '');

      // Mobile first viewport: name block appears above the fold, and visible chips never overlap
      const h1Box = await page.locator('h1').boundingBox();
      expect(h1Box).not.toBeNull();
      expect(h1Box!.y + h1Box!.height).toBeLessThanOrEqual(844);

      const chipCheck = await page.evaluate(() => {
        const heroDbg = (
          window as unknown as {
            __hero?: { raycastAt?: (x: number, y: number) => string | null };
          }
        ).__hero;
        const chips = Array.from(
          document.querySelectorAll<HTMLElement>('[data-hero-labels] .hero-label-chip'),
        ).filter((el) => Number.parseFloat(getComputedStyle(el).opacity) > 0.5);
        const rects = chips.map((el) => ({
          slug: el.dataset.labelSlug ?? '',
          r: el.getBoundingClientRect(),
        }));
        const overlaps: string[] = [];
        for (let i = 0; i < rects.length; i++) {
          for (let j = i + 1; j < rects.length; j++) {
            const a = rects[i].r;
            const b = rects[j].r;
            if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) {
              overlaps.push(`${rects[i].slug} <-> ${rects[j].slug}`);
            }
          }
        }
        const occlusionMismatches: string[] = [];
        for (const item of rects) {
          const hit = heroDbg?.raycastAt?.(item.r.left + 16, item.r.top + item.r.height / 2);
          if (hit !== item.slug) {
            occlusionMismatches.push(`${item.slug} -> hit ${hit}`);
          }
        }
        return { visibleCount: rects.length, overlaps, occlusionMismatches };
      });
      expect(chipCheck.visibleCount).toBeGreaterThanOrEqual(1);
      expect(chipCheck.overlaps).toEqual([]);
      expect(chipCheck.occlusionMismatches).toEqual([]);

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

import { expect, test } from '@playwright/test';

test.describe('page motion and transitions', () => {
  test('keeps [data-reveal] content visible (opacity 1) when JavaScript is disabled', async ({
    browser,
  }, testInfo) => {
    const context = await browser.newContext({
      baseURL: testInfo.project.use.baseURL,
      javaScriptEnabled: false,
    });
    const page = await context.newPage();

    try {
      await page.goto('./');
      const reveals = page.locator('[data-reveal]');
      const count = await reveals.count();
      expect(count).toBeGreaterThan(0);

      for (let i = 0; i < count; i++) {
        const opacity = await reveals.nth(i).evaluate((el) => getComputedStyle(el).opacity);
        expect(opacity).toBe('1');
      }
    } finally {
      await context.close();
    }
  });

  test('keeps [data-reveal] content visible under prefers-reduced-motion: reduce', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');

    const contactHeading = page.locator('#contact h2');
    await contactHeading.scrollIntoViewIfNeeded();
    await expect
      .poll(() => contactHeading.evaluate((el) => getComputedStyle(el).opacity))
      .toBe('1');
  });

  test('sets below-the-fold start state before scroll and reveals smoothly without flash', async ({
    page,
  }) => {
    await page.goto('./');

    const firstWorkMedia = page.locator('#work [data-reveal="work-row"] [data-reveal-media]').first();
    await expect
      .poll(() =>
        firstWorkMedia.evaluate((el) => Number.parseFloat(getComputedStyle(el).opacity)),
      )
      .toBeLessThan(1);

    await firstWorkMedia.scrollIntoViewIfNeeded();
    await expect
      .poll(() => firstWorkMedia.evaluate((el) => getComputedStyle(el).opacity), {
        timeout: 1500,
      })
      .toBe('1');
  });

  test('loading /#contact directly shows contact heading at opacity 1 within 1.5s', async ({
    page,
  }) => {
    await page.goto('./#contact');

    const contactHeading = page.locator('#contact h2');
    await expect
      .poll(() => contactHeading.evaluate((el) => getComputedStyle(el).opacity), {
        timeout: 1500,
      })
      .toBe('1');
  });

  test('reveals #contact heading to opacity 1 within 1.5s after scrolling with motion on', async ({
    page,
  }) => {
    await page.goto('./');

    const contactHeading = page.locator('#contact h2');
    await contactHeading.scrollIntoViewIfNeeded();
    await expect
      .poll(() => contactHeading.evaluate((el) => getComputedStyle(el).opacity), {
        timeout: 1500,
      })
      .toBe('1');
  });

  test('scroll-through in 400px steps reveals #about, about groups, #contact heading, and email (normal and reduced motion)', async ({
    page,
  }) => {
    for (const reducedMotion of ['no-preference', 'reduce'] as const) {
      await page.emulateMedia({ reducedMotion });
      await page.goto('./');

      const docHeight = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y <= docHeight; y += 400) {
        await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' as ScrollBehavior }), y);
        await page.waitForTimeout(120);
      }

      const selectors = [
        '#about h2',
        '#about [data-reveal="about-group"]',
        '#contact h2',
        '#contact [data-reveal="contact-email"]',
      ];
      for (const selector of selectors) {
        const loc = page.locator(selector);
        const count = await loc.count();
        expect(count, `expected elements for ${selector}`).toBeGreaterThan(0);
        for (let i = 0; i < count; i++) {
          await expect
            .poll(() => loc.nth(i).evaluate((el) => getComputedStyle(el).opacity), {
              timeout: 2500,
            })
            .toBe('1');
        }
      }
    }
  });

  test('navigating home -> case -> back restores scroll position near #work', async ({ page }) => {
    await page.goto('./');

    const workSection = page.locator('#work');
    await workSection.scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);
    const workScrollY = await page.evaluate(() => window.scrollY);
    expect(workScrollY).toBeGreaterThan(200);

    await workSection.locator('a[href$="/fatma-hazem/work/ser-el-sanaa/"]').first().click();
    await expect(page).toHaveURL(/\/fatma-hazem\/work\/ser-el-sanaa\/$/);
    await expect(page.locator('h1')).toHaveText('Ser El Sanaa');

    await page.goBack();
    await expect(page).toHaveURL(/\/fatma-hazem\/$/);

    await expect
      .poll(() => page.evaluate(() => window.scrollY), { timeout: 3000 })
      .toBeGreaterThan(workScrollY - 300);
  });
});

import { expect, test } from '@playwright/test';

test.describe('CSS 3D hero tier', () => {
  test('mounts css tier with ?tier=css, animates cards in 3D, pauses offscreen, and navigates on click', async ({
    page,
  }) => {
    await page.goto('./?tier=css');

    const hero = page.locator('#hero');
    await expect(hero).toHaveAttribute('data-tier', 'css');

    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as { __hero?: { tier: string; running: boolean } }).__hero),
      )
      .toEqual({ tier: 'css', running: true });

    // Move cursor over hero to trigger tilt and check card computed transform contains matrix3d
    const box = await hero.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(box!.x + box!.width * 0.75, box!.y + box!.height * 0.35);
    await page.waitForTimeout(120);

    const cardTransform = await page
      .locator('[data-hero-cards] a[data-card]')
      .first()
      .evaluate((el) => getComputedStyle(el).transform);
    expect(cardTransform).toContain('matrix3d');

    // Scroll hero out of view -> running becomes false
    await page.locator('#contact').scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        page.evaluate(
          () => (window as unknown as { __hero?: { running: boolean } }).__hero?.running,
        ),
      )
      .toBe(false);

    // Scroll back up to top and click a card -> navigates to its case page
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }));
    await expect
      .poll(() =>
        page.evaluate(
          () => (window as unknown as { __hero?: { running: boolean } }).__hero?.running,
        ),
      )
      .toBe(true);
    await page.waitForTimeout(80);

    const serCard = page.locator('[data-hero-cards] a[data-card][data-slug="ser-el-sanaa"]');
    await serCard.focus();
    const cardBox = await serCard.boundingBox();
    expect(cardBox).not.toBeNull();
    await page.mouse.click(cardBox!.x + cardBox!.width / 2, cardBox!.y + cardBox!.height / 2);
    await expect(page).toHaveURL(/\/fatma-hazem\/work\/ser-el-sanaa\/$/);
    await expect(page.locator('h1')).toHaveText('Ser El Sanaa');
  });

  test('uses static tier with no animation when prefers-reduced-motion is reduce', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');

    const hero = page.locator('#hero');
    await expect(hero).toHaveAttribute('data-tier', 'static');

    const heroState = await page.evaluate(
      () => (window as unknown as { __hero?: { tier: string; running: boolean } }).__hero,
    );
    expect(heroState).toEqual({ tier: 'static', running: false });

    const firstCard = page.locator('[data-hero-cards] a[data-card]').first();
    const before = await firstCard.evaluate((el) => getComputedStyle(el).transform);
    await page.waitForTimeout(150);
    const after = await firstCard.evaluate((el) => getComputedStyle(el).transform);
    expect(after).toBe(before);
  });
});

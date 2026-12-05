import { expect, test } from '@playwright/test';

// Narrow phones: the dock fits with margins, nothing scrolls sideways, and the
// Intro board hugs its content instead of keeping its desktop height.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('fh-built', '1');
  });
});

const PHONES = [
  { width: 320, height: 568 },
  { width: 360, height: 800 },
  { width: 390, height: 844 },
];

for (const viewport of PHONES) {
  test.describe(`${viewport.width}px`, () => {
    test.use({ viewport, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });

    test('dock fits inside the viewport with side margins', async ({ page }) => {
      await page.goto('./', { waitUntil: 'networkidle' });
      const dock = page.locator('.dock');
      await expect(dock).toBeVisible();
      const box = await dock.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(8);
      expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width - 8);
      expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height);

      // Touch targets stay at least 40px tall.
      for (const button of await dock.locator('button:visible').all()) {
        const b = await button.boundingBox();
        expect(b!.height).toBeGreaterThanOrEqual(40);
      }
    });

    for (const path of ['./', 'work/taxico/']) {
      test(`no horizontal overflow: ${path}`, async ({ page }) => {
        await page.goto(path, { waitUntil: 'networkidle' });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
      });
    }

    test('the Intro board hugs its content', async ({ page }) => {
      await page.goto('./', { waitUntil: 'networkidle' });
      const empty = await page.evaluate(() => {
        const face = document.querySelector<HTMLElement>('.intro > .face')!;
        const cs = getComputedStyle(face);
        const kids = [...face.children] as HTMLElement[];
        const content =
          kids.reduce((sum, el) => sum + el.getBoundingClientRect().height, 0) +
          parseFloat(cs.paddingTop) +
          parseFloat(cs.paddingBottom);
        return face.getBoundingClientRect().height - content;
      });
      expect(empty).toBeLessThanOrEqual(120);
    });
  });
}

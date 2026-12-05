import { expect, test, type Page } from '@playwright/test';

// Frame labels sit above their board. On a phone, wrapped grids must leave
// room for them: no label may cover a board (its own or another) or another label.


test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('fh-built', '1');
  });
});

type Box = { x: number; y: number; w: number; h: number; label: string };

async function collisions(page: Page): Promise<string[]> {
  // Scroll through so lazy images settle, then measure in document coordinates.
  await page.evaluate(async () => {
    const step = window.innerHeight / 2;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => requestAnimationFrame(() => r(null)));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForLoadState('networkidle');

  return page.evaluate(() => {
    const box = (el: Element, label: string): Box | null => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return null;
      return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height, label };
    };
    const name = (el: Element) =>
      (el.closest('.board')?.querySelector(':scope > .tag')?.textContent ?? '?').trim();

    const tags = [...document.querySelectorAll('main .board > .tag')]
      .map((t) => box(t, `label "${t.textContent?.trim()}"`))
      .filter((b): b is Box => b !== null);
    const faces = [...document.querySelectorAll('main .board > .face')]
      .map((f) => box(f, `board "${name(f)}"`))
      .filter((b): b is Box => b !== null);

    const hit = (a: Box, b: Box) =>
      a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;

    const out: string[] = [];
    tags.forEach((t, i) => {
      for (const f of faces) if (hit(t, f)) out.push(`${t.label} overlaps ${f.label}`);
      tags.forEach((o, j) => {
        if (j > i && hit(t, o)) out.push(`${t.label} overlaps ${o.label}`);
      });
    });
    return out;
  });
}

const VIEWPORTS = [
  { width: 390, height: 844 }, // phone (Pixel-ish)
  { width: 768, height: 1024 }, // tablet
];

for (const viewport of VIEWPORTS) {
  test.describe(`${viewport.width}px`, () => {
    test.use({ viewport, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });

    for (const path of ['./', 'work/taxico/']) {
      test(`frame labels never overlap boards or each other: ${path}`, async ({ page }) => {
        await page.goto(path, { waitUntil: 'networkidle' });
        expect(await page.locator('main .board > .tag').count()).toBeGreaterThan(3);
        expect(await collisions(page)).toEqual([]);
      });
    }
  });
}

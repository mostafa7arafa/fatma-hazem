import { expect, test, type Page } from '@playwright/test';
import { site } from '../../src/data/site';

interface CanvasWindow extends Window {
  __canvas?: {
    state: 'idle' | 'building' | 'done';
    touring: boolean;
    built: number;
    total: number;
  };
  __cls?: number;
}

async function scrollThroughSections(page: Page): Promise<void> {
  // Wait for hero to finish and IntersectionObserver to attach
  await page.waitForFunction(() => {
    const hero = document.querySelector<HTMLElement>('main > section.hero');
    return Boolean(hero?.classList.contains('filled'));
  });

  const sections = page.locator('main > section');
  const count = await sections.count();

  for (let i = 1; i < count; i++) {
    const sec = sections.nth(i);
    await sec.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      window.scrollTo({
        top: Math.max(0, rect.top + window.scrollY - 120),
        behavior: 'instant',
      });
    });
    await page.waitForFunction(
      (idx) => {
        const el = document.querySelectorAll('main > section')[idx];
        return Boolean(el?.classList.contains('filled'));
      },
      i,
      { timeout: 15_000 },
    );
  }
}

async function assertCleanFinishedState(page: Page): Promise<void> {
  const state = await page.evaluate(() => (window as CanvasWindow).__canvas);
  expect(state).toBeDefined();
  expect(state?.state).toBe('done');
  expect(state?.total).toBeGreaterThan(0);
  expect(state?.built).toBe(state?.total);

  for (const selector of ['.lofi', '.unbuilt', '.layer', '.tbox', '.ghost']) {
    await expect(page.locator(selector), `expected no ${selector} to remain`).toHaveCount(0);
  }
}

test('build completes', async ({ page }) => {
  await page.goto('./?speed=0.02&build=force');
  await scrollThroughSections(page);

  await page.waitForFunction(() => (window as CanvasWindow).__canvas?.state === 'done');
  await assertCleanFinishedState(page);

  const builtFlag = await page.evaluate(() => sessionStorage.getItem('fh-built'));
  expect(builtFlag).toBe('1');
});

test('skip mid-build leaves a clean final page', async ({ page }) => {
  await page.goto('./?speed=1&build=force');
  await page.waitForTimeout(300);

  await page.locator('#skip').click();
  await assertCleanFinishedState(page);

  const imgOpacities = await page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLImageElement>('.face img')).map((img) =>
      getComputedStyle(img).opacity,
    ),
  );
  expect(imgOpacities.length).toBeGreaterThan(0);
  for (const opacity of imgOpacities) {
    expect(opacity).toBe('1');
  }

  const timesCount = await page.evaluate(() => {
    let count = 0;
    for (const el of document.querySelectorAll('body *')) {
      if (getComputedStyle(el).fontFamily.includes('Times')) {
        count++;
      }
    }
    return count;
  });
  expect(timesCount).toBe(0);
});

test('reduced motion skips the build', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();

  await page.goto('./?build=force', { waitUntil: 'domcontentloaded' });

  const h1 = page.locator('h1');
  await expect(h1).toBeVisible();
  const h1Style = await h1.evaluate((el) => {
    const cs = getComputedStyle(el);
    return { opacity: cs.opacity, color: cs.color };
  });
  expect(h1Style.opacity).toBe('1');
  expect(h1Style.color).not.toBe('rgba(0, 0, 0, 0)');

  await page.waitForFunction(() => (window as CanvasWindow).__canvas?.state === 'done');

  const visibleCursors = await page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>('.cur')).filter(
      (c) => parseFloat(getComputedStyle(c).opacity) > 0,
    ).length,
  );
  expect(visibleCursors).toBe(0);
  await context.close();
});

test('returning visit skips the build', async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('fh-built', '1');
  });

  await page.goto('./', { waitUntil: 'networkidle' });
  await expect(page.locator('.lofi')).toHaveCount(0);

  const state = await page.evaluate(() => (window as CanvasWindow).__canvas);
  expect(state?.state).toBe('done');
});

test('build causes no layout shift', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as CanvasWindow;
    w.__cls = 0;
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const shift = entry as PerformanceEntry & { value?: number; hadRecentInput?: boolean };
        if (!shift.hadRecentInput && typeof shift.value === 'number') {
          w.__cls = (w.__cls ?? 0) + shift.value;
        }
      }
    });
    observer.observe({ type: 'layout-shift', buffered: true });
  });

  await page.goto('./?speed=0.02&build=force');
  await scrollThroughSections(page);
  await page.waitForFunction(() => (window as CanvasWindow).__canvas?.state === 'done');

  const cls = await page.evaluate(() => (window as CanvasWindow).__cls ?? 0);
  expect(cls).toBeLessThan(0.01);
});

test('real text stays accessible while building', async ({ page }) => {
  await page.goto('./?speed=1&build=force');
  await page.waitForTimeout(500);

  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toHaveAccessibleName(site.heroLine);

  const emailLink = page.getByRole('link', { name: 'Email' });
  await expect(emailLink).toHaveCount(1);
  await expect(emailLink).toHaveAccessibleName('Email');
});

test('text boxes keep a complete outline with handles on its corners', async ({ page }) => {
  await page.goto('./?speed=1&build=force');
  await page.waitForSelector('.tbox', { timeout: 15_000 });

  let checked = 0;
  for (let frame = 0; frame < 12; frame++) {
    const boxes = await page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLElement>('.tbox'))
        .filter((b) => getComputedStyle(b).opacity !== '0')
        .map((b) => {
          const r = b.getBoundingClientRect();
          const handles = Array.from(b.querySelectorAll('i')).map((i) => {
            const q = i.getBoundingClientRect();
            return { x: q.left + q.width / 2, y: q.top + q.height / 2 };
          });
          return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, handles };
        }),
    );

    for (const box of boxes) {
      expect(box.right - box.left).toBeGreaterThan(0);
      expect(box.bottom - box.top).toBeGreaterThan(0);
      expect(box.handles).toHaveLength(4);
      const corners = [
        { x: box.left, y: box.top },
        { x: box.right, y: box.top },
        { x: box.left, y: box.bottom },
        { x: box.right, y: box.bottom },
      ];
      corners.forEach((corner, idx) => {
        expect(Math.abs(box.handles[idx].x - corner.x)).toBeLessThanOrEqual(1.5);
        expect(Math.abs(box.handles[idx].y - corner.y)).toBeLessThanOrEqual(1.5);
      });
      checked++;
    }
    await page.waitForTimeout(120);
  }
  expect(checked).toBeGreaterThan(0);
});

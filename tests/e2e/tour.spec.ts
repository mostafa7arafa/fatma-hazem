import { expect, test } from '@playwright/test';

interface CanvasWindow extends Window {
  __canvas?: {
    state: 'idle' | 'building' | 'done';
    touring: boolean;
    built: number;
    total: number;
  };
}

test('tour builds the page top to bottom', async ({ page }) => {
  await page.goto('./?speed=0.03&build=force');

  await page.waitForFunction(() => (window as CanvasWindow).__canvas?.touring === true, undefined, {
    timeout: 15_000,
  });

  const result = await page.evaluate(
    () =>
      new Promise<{
        samples: { y: number; state: string; touring: boolean }[];
        finalState: string | undefined;
        finalTouring: boolean | undefined;
        finalY: number;
      }>((resolve) => {
        const samples: { y: number; state: string; touring: boolean }[] = [];
        const record = (): void => {
          const c = (window as CanvasWindow).__canvas;
          samples.push({
            y: window.scrollY,
            state: c?.state ?? 'idle',
            touring: Boolean(c?.touring),
          });
        };
        record();

        const started = performance.now();
        const timer = window.setInterval(() => {
          const c = (window as CanvasWindow).__canvas;
          if (c?.touring) {
            record();
          }
          if ((!c?.touring && c?.state === 'done') || performance.now() - started > 45_000) {
            window.clearInterval(timer);
            resolve({
              samples,
              finalState: c?.state,
              finalTouring: c?.touring,
              finalY: window.scrollY,
            });
          }
        }, 50);
      }),
  );

  expect(result.finalState).toBe('done');
  expect(result.finalTouring).toBe(false);
  expect(result.finalY).toBeLessThan(5);

  const maxY = Math.max(...result.samples.map((s) => s.y));
  expect(maxY).toBeGreaterThan(1000);

  // Find where the final return-to-top begins (the first drop > 40px after peaking / finishing build).
  let peakIndex = 0;
  for (let i = 1; i < result.samples.length; i++) {
    if (result.samples[i].y >= result.samples[peakIndex].y) {
      peakIndex = i;
    }
  }

  // Before the final return to top, no sample is more than 40 px above the previous one.
  for (let i = 1; i <= peakIndex; i++) {
    expect(
      result.samples[i].y,
      `sample ${i} (${result.samples[i].y}) moved >40px above sample ${i - 1} (${result.samples[i - 1].y})`,
    ).toBeGreaterThanOrEqual(result.samples[i - 1].y - 40);
  }
});

test('tour stops on wheel and the page still completes', async ({ page }) => {
  await page.goto('./?speed=0.03&build=force');
  await page.waitForTimeout(1000);

  const touringBefore = await page.evaluate(() => (window as CanvasWindow).__canvas?.touring);
  expect(touringBefore).toBe(true);

  await page.mouse.wheel(0, 120);

  await page.waitForFunction(
    () => (window as CanvasWindow).__canvas?.touring === false,
    undefined,
    { timeout: 100 },
  );

  // Scroll to the bottom in 400 px steps so remaining sections build via IntersectionObserver.
  for (let step = 0; step < 60; step++) {
    const atBottom = await page.evaluate(() => {
      const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (window.scrollY >= maxY - 2) return true;
      window.scrollTo({ top: Math.min(maxY, window.scrollY + 400), behavior: 'instant' });
      return false;
    });
    await page.waitForTimeout(60);
    if (atBottom) break;
  }

  await page.waitForFunction(() => (window as CanvasWindow).__canvas?.state === 'done', undefined, {
    timeout: 20_000,
  });

  const finalState = await page.evaluate(() => (window as CanvasWindow).__canvas);
  expect(finalState?.state).toBe('done');
  expect(finalState?.built).toBe(finalState?.total);
});

test('nav click stops the tour', async ({ page }) => {
  await page.goto('./?speed=0.03&build=force');

  await page.waitForFunction(() => (window as CanvasWindow).__canvas?.touring === true, undefined, {
    timeout: 15_000,
  });

  await page.getByRole('link', { name: 'Get in touch' }).click();

  const touringAfter = await page.evaluate(() => (window as CanvasWindow).__canvas?.touring);
  expect(touringAfter).toBe(false);

  await expect(page.locator('#contact')).toHaveClass(/\bfilled\b/, { timeout: 15_000 });
});

test('Tour button replays on a built page', async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('fh-built', '1');
  });

  await page.goto('./', { waitUntil: 'networkidle' });

  const tourBtn = page.locator('#tourbtn');
  await tourBtn.click();

  const touringAfterStart = await page.evaluate(() => (window as CanvasWindow).__canvas?.touring);
  expect(touringAfterStart).toBe(true);

  await page.waitForFunction(() => window.scrollY > 50, undefined, { timeout: 5_000 });

  await tourBtn.click();

  const touringAfterStop = await page.evaluate(() => (window as CanvasWindow).__canvas?.touring);
  expect(touringAfterStop).toBe(false);
});

test('tour builds the 34ML section first after the hero, then every section in page order', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const started: string[] = [];
    (window as unknown as { __started: string[] }).__started = started;
    new MutationObserver((records) => {
      for (const r of records) {
        const el = r.target as HTMLElement;
        if (
          el.matches('main > section') &&
          el.id &&
          el.dataset.started &&
          !started.includes(el.id)
        ) {
          started.push(el.id);
        }
      }
    }).observe(document, {
      subtree: true,
      attributes: true,
      attributeFilter: ['data-started'],
    });
  });
  await page.goto('./?speed=0.03&build=force');

  await page.waitForFunction(
    () => {
      const c = (window as CanvasWindow).__canvas;
      return !c?.touring && c?.state === 'done';
    },
    undefined,
    { timeout: 45_000 },
  );

  const state = await page.evaluate(() => (window as CanvasWindow).__canvas);
  expect(state?.built).toBe(state?.total);

  const started = await page.evaluate(
    () => (window as unknown as { __started: string[] }).__started,
  );
  const domOrder = await page
    .locator('main > section[id]')
    .evaluateAll((els) => els.map((el) => el.id));
  expect(started[0]).toBe('clients');
  expect(started[1]).toBe('work');
  expect(started).toEqual(domOrder);
});

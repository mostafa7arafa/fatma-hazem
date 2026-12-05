import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('fh-built', '1');
  });
});

test('theme toggle flips data-theme and persists across reload', async ({ page }) => {
  await page.goto('./', { waitUntil: 'networkidle' });

  const initialTheme = await page.locator('html').getAttribute('data-theme');
  const expectedNext = initialTheme === 'dark' ? 'light' : 'dark';

  await page.locator('#theme').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', expectedNext);

  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', expectedNext);
});

test('clicking bar Process glides over >= 5 frames, lands #process .cap near top, and sets hash', async ({
  page,
}) => {
  await page.goto('./', { waitUntil: 'networkidle' });

  const samplePromise = page.evaluate(
    () =>
      new Promise<number[]>((resolve) => {
        const samples: number[] = [];
        const start = performance.now();
        function step() {
          samples.push(window.scrollY);
          if (performance.now() - start < 1500) {
            requestAnimationFrame(step);
          } else {
            resolve(samples);
          }
        }
        requestAnimationFrame(step);
      }),
  );

  await page.locator('.bar nav a', { hasText: 'Process' }).click();
  const samples = await samplePromise;

  const distinct = new Set(samples.map((y) => Math.round(y)));
  expect(distinct.size).toBeGreaterThanOrEqual(5);

  const capTop = await page.locator('#process .cap').evaluate((el) => {
    return el.getBoundingClientRect().top;
  });
  expect(capTop).toBeGreaterThanOrEqual(60);
  expect(capTop).toBeLessThanOrEqual(120);

  const hash = await page.evaluate(() => window.location.hash);
  expect(hash).toBe('#process');
});

test('wheel event during smooth navigation glide stops it', async ({ page }) => {
  await page.goto('./', { waitUntil: 'networkidle' });

  const targetY = await page.locator('#contact').evaluate((el) => {
    return el.getBoundingClientRect().top + window.scrollY;
  });

  await page.locator('.bar .share').click();
  await page.waitForTimeout(120);
  await page.mouse.wheel(0, -10);
  const yAfterWheel = await page.evaluate(() => window.scrollY);
  await page.waitForTimeout(600);
  const yLater = await page.evaluate(() => window.scrollY);

  expect(Math.abs(yLater - yAfterWheel)).toBeLessThan(150);
  expect(yLater).toBeLessThan(targetY - 400);
});

test('in Design mode, clicking a work board does not navigate and pins #insp with dimensions', async ({
  page,
}) => {
  await page.goto('./', { waitUntil: 'networkidle' });

  await page.locator('#m-des').click();
  await expect(page.locator('html')).toHaveClass(/\bdesign\b/);
  await expect(page.locator('#m-des')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#m-prev')).toHaveAttribute('aria-pressed', 'false');

  const urlBefore = page.url();
  const firstWorkBoard = page.locator('#work .work a.board').first();
  await firstWorkBoard.click();

  expect(page.url()).toBe(urlBefore);
  const insp = page.locator('#insp');
  await expect(insp).toHaveClass(/\bon\b/);
  await expect(insp).toHaveClass(/\bpin\b/);
  await expect(insp.locator('.t')).toHaveText(/\d+ × \d+/);
});

test('placeholder href="#" never moves the page', async ({ page }) => {
  await page.goto('./', { waitUntil: 'networkidle' });

  await page.evaluate(() => {
    window.scrollTo(0, 600);
    const a = document.createElement('a');
    a.id = 'test-placeholder-link';
    a.href = '#';
    a.textContent = 'Placeholder';
    a.style.position = 'fixed';
    a.style.top = '80px';
    a.style.left = '80px';
    a.style.zIndex = '999';
    document.body.appendChild(a);
  });

  const yBefore = await page.evaluate(() => window.scrollY);
  await page.locator('#test-placeholder-link').click();
  await page.waitForTimeout(100);
  const yAfter = await page.evaluate(() => window.scrollY);

  expect(yAfter).toBe(yBefore);
});

test('process arrows render 6 paths in #noodles on desktop', async ({ page }) => {
  await page.goto('./', { waitUntil: 'networkidle' });
  await expect(page.locator('#noodles path')).toHaveCount(6);
});

test('text links show a tinted underline at rest and sweep a full one in on hover', async ({ page }) => {
  await page.goto('./', { waitUntil: 'networkidle' });

  const lines = (sel: string) =>
    page.locator(sel).first().evaluate((el) => {
      const before = getComputedStyle(el, '::before');
      const after = getComputedStyle(el, '::after');
      return {
        color: getComputedStyle(el).color,
        rest: { content: before.content, opacity: Number(before.opacity), height: parseFloat(before.height), bg: before.backgroundColor },
        sweep: after.transform,
      };
    });

  for (const sel of ['.intro .foot a.ul', '#clients figcaption a.ul', '#contact .row a.ul']) {
    await page.locator(sel).first().scrollIntoViewIfNeeded();
    const rest = await lines(sel);
    expect(rest.rest.content, `${sel} rest underline`).not.toBe('none');
    expect(rest.rest.opacity, `${sel} rest underline opacity`).toBeGreaterThan(0.2);
    expect(rest.rest.height, `${sel} rest underline height`).toBeGreaterThanOrEqual(1);
    expect(rest.rest.bg, `${sel} rest underline colour`).toBe(rest.color);
    expect(rest.sweep, `${sel} sweep at rest`).toBe('matrix(0, 0, 0, 1, 0, 0)');

    await page.locator(sel).first().hover();
    await expect
      .poll(async () => (await lines(sel)).sweep, { message: `${sel} sweep on hover` })
      .toBe('matrix(1, 0, 0, 1, 0, 0)');
    await page.mouse.move(0, 0);
  }

  // Hero links carry Fatma's ultramarine, not the body ink.
  const hero = await lines('.intro .foot a.ul');
  expect(hero.color).toMatch(/rgb\((51, 70, 240|131, 146, 255)\)/);
});

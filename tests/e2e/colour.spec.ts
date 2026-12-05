import { expect, test, type Page } from '@playwright/test';

interface CanvasWindow extends Window {
  __canvas?: { state: 'idle' | 'building' | 'done'; touring: boolean; built: number; total: number };
}

const pseudoOpacity = (page: Page, selector: string): Promise<string> =>
  page.evaluate((sel) => {
    const el = document.querySelector(sel);
    return el ? getComputedStyle(el, '::before').opacity : 'missing';
  }, selector);

async function buildToEnd(page: Page): Promise<void> {
  await page.waitForFunction(() => document.querySelector('main > section.hero')?.classList.contains('filled'));
  const count = await page.locator('main > section').count();
  for (let i = 1; i < count; i++) {
    await page.locator('main > section').nth(i).evaluate((el) => {
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 120, behavior: 'instant' });
    });
    await page.waitForFunction(
      (idx) => document.querySelectorAll('main > section')[idx]?.classList.contains('filled'),
      i,
      { timeout: 15_000 },
    );
  }
  await page.waitForFunction(() => (window as CanvasWindow).__canvas?.state === 'done');
}

test('the colour styles bloom: a fill chip names the ultramarine, then wire comes off', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./?speed=0.3&build=force');
  expect(await pseudoOpacity(page, '.hero')).toBe('0');

  const fill = page.locator('#cursors .chip.fill');
  await expect(fill).toHaveText('Fill · #3346F0 Ultramarine', { timeout: 20_000 });
  await expect(page.locator('html')).not.toHaveClass(/\bwire\b/);
  await expect.poll(() => pseudoOpacity(page, '.hero')).toBe('1');
});

test('image drops show the board\'s sampled colour, and no chip outlives the build', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./?speed=0.25&build=force');

  const swatch = page.locator('#cursors .chip.swatch').first();
  await page.waitForFunction(() => document.querySelector('main > section.hero')?.classList.contains('filled'));
  await page.locator('#clients').evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 120, behavior: 'instant' }));
  await expect(swatch).toBeAttached({ timeout: 20_000 });
  const shown = (await swatch.textContent())?.trim();
  const real = await page.evaluate(() =>
    getComputedStyle(document.querySelector('#clients figure.has-p')!).getPropertyValue('--p').trim().toUpperCase(),
  );
  expect(shown).toBe(real);

  await buildToEnd(page);
  await expect(page.locator('#cursors .chip')).toHaveCount(0);
});

test('skip and replay leave no stray chips and restore every colour', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./?speed=1&build=force');
  await expect(page.locator('#cursors .chip.fill')).toBeAttached({ timeout: 20_000 });
  await page.locator('#skip').click();

  await expect(page.locator('#cursors .chip')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveClass(/\bwire\b/);
  await expect.poll(() => pseudoOpacity(page, '.hero')).toBe('1');
  await expect.poll(() => pseudoOpacity(page, '.intro .face')).toBe('1');

  await page.locator('#replay').click();
  await expect(page.locator('html')).toHaveClass(/\bwire\b/);
  await page.locator('#skip').click();
  await expect(page.locator('#cursors .chip')).toHaveCount(0);
  await expect.poll(() => pseudoOpacity(page, '.hero')).toBe('1');
});

test('reduced motion: the hero aura shows at full and nothing animates', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  await page.goto('./?build=force');
  await page.waitForFunction(() => (window as CanvasWindow).__canvas?.state === 'done');

  expect(await pseudoOpacity(page, '.hero')).toBe('1');
  expect(await pseudoOpacity(page, '.intro .face')).toBe('1');
  await page.mouse.wheel(0, 1600);
  await page.waitForTimeout(200);
  const running = await page.evaluate(() => document.getAnimations().length);
  expect(running).toBe(0);
  await context.close();
});

test('each Currently row carries its client colour and glides to that client', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => sessionStorage.setItem('fh-built', '1'));
  await page.goto('./');

  const rows = page.locator('.now li a');
  await expect(rows).toHaveCount(5);
  const hrefs = await rows.evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  expect(hrefs).toEqual([
    '#client-premium-card',
    '#client-knfrm',
    '#client-lugmety',
    '#client-argaam',
    '#client-34ml-careers',
  ]);
  for (const href of hrefs) await expect(page.locator(href!)).toHaveCount(1);

  // The dot is the client's own UI colour, the same one its figure uses.
  const [dot, figure] = await page.evaluate(() => [
    getComputedStyle(document.querySelector('.now li:nth-child(4) .sw')!).backgroundColor,
    getComputedStyle(document.querySelector('#client-argaam')!).getPropertyValue('--p').trim(),
  ]);
  const hex = (rgb: string): string =>
    '#' + (rgb.match(/\d+/g) ?? []).slice(0, 3).map((n) => Number(n).toString(16).padStart(2, '0')).join('').toUpperCase();
  expect(hex(dot)).toBe(figure.toUpperCase());

  await rows.nth(3).click();
  await expect(page).toHaveURL(/#client-argaam$/);
  // It glides (scroll.ts) and lands with the frame label clear of the file bar.
  const top = (): Promise<number> =>
    page.locator('#client-argaam .board').first().evaluate((el) => Math.round(el.getBoundingClientRect().top));
  await expect.poll(top, { timeout: 5_000 }).toBeLessThan(200);
  expect(await top()).toBeGreaterThanOrEqual(52 + 20);
});

test('project washes follow the scroll on Clients, Work, Process and Systems, never during the build', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const washes = (): Promise<string[]> =>
    page.evaluate(() =>
      document
        .getAnimations()
        .filter((a) => (a as CSSAnimation).animationName === 'wash')
        .map((a) => {
          const t = (a.effect as KeyframeEffect).target as Element;
          return (t.closest('section') as HTMLElement).id;
        }),
    );

  await page.goto('./?speed=1&build=force');
  await page.waitForTimeout(300);
  expect(await washes()).toEqual([]);
  await page.locator('#skip').click();

  await expect.poll(async () => (await washes()).length).toBe(15);
  const done = await washes();
  expect(new Set(done)).toEqual(new Set(['clients', 'work', 'process', 'systems']));
  // 5 clients + 5 case studies + 1 process flow + 4 system artefacts.
  expect(done).toHaveLength(15);

  // Scrolled to the middle of a client, its wash is at full strength.
  await page.locator('#client-knfrm').evaluate((el) => {
    const r = el.getBoundingClientRect();
    window.scrollTo({ top: r.top + window.scrollY + r.height / 2 - window.innerHeight / 2, behavior: 'instant' });
  });
  await expect.poll(() => pseudoOpacity(page, '#client-knfrm')).toBe('1');
});

test('hovering a work frame drifts its image at most 6px, and never while building', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => sessionStorage.setItem('fh-built', '1'));
  await page.goto('./');
  const board = page.locator('#work .w-a a.board');
  await board.scrollIntoViewIfNeeded();
  const box = (await board.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.move(box.x + box.width - 4, box.y + 4, { steps: 6 });

  const shift = (): Promise<number[]> =>
    board.evaluate((el) => [
      parseFloat(el.style.getPropertyValue('--px') || '0'),
      parseFloat(el.style.getPropertyValue('--py') || '0'),
    ]);
  await expect.poll(async () => (await shift())[0]).toBeLessThan(-3);
  const [px, py] = await shift();
  expect(Math.abs(px)).toBeLessThanOrEqual(6);
  expect(Math.abs(py)).toBeLessThanOrEqual(6);
  expect(py).toBeGreaterThan(0);

  // Leaving the frame lets it settle back.
  await page.mouse.move(2, 400, { steps: 4 });
  await expect.poll(async () => (await shift()).join(',')).toBe('0,0');

  // While the page builds, the image holds still.
  await page.evaluate(() => document.documentElement.classList.add('building'));
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.move(box.x + 6, box.y + 6, { steps: 4 });
  expect((await shift()).join(',')).toBe('0,0');
});

test('the idle cursor is soft and holds still while the visitor moves their pointer', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => sessionStorage.setItem('fh-built', '1'));
  await page.goto('./');
  const fatma = page.locator('#cursors .cur.idle');
  await expect(fatma).toHaveCount(1);
  expect(await fatma.locator('svg').evaluate((el) => getComputedStyle(el).opacity)).toBe('0.78');

  await page.waitForTimeout(2200); // its first drift settles
  const at = (): Promise<string> => fatma.evaluate((el) => el.style.transform);
  await page.mouse.move(600, 400);
  const before = await at();
  for (let i = 0; i < 14; i++) {
    await page.mouse.move(600 + (i % 2) * 40, 400 + i * 5);
    await page.waitForTimeout(300);
  }
  expect(await at()).toBe(before);
});

const transitionNames = (page: Page): Promise<string[]> =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll('*'))
      .map((el) => getComputedStyle(el).viewTransitionName)
      // html is always `root` (UA style); count the names the site adds.
      .filter((n) => n && n !== 'none' && n !== 'root'),
  );

test('view transitions: unique names, a work frame pairs with its case title', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => sessionStorage.setItem('fh-built', '1'));
  await page.goto('./');

  const home = await transitionNames(page);
  expect(new Set(home).size, `duplicates in ${home.join(', ')}`).toBe(home.length);
  const projects = home.filter((n) => n.startsWith('proj-'));
  expect(projects).toHaveLength(5);
  expect(home).toContain('bar');
  expect(projects).toContain('proj-taxico');

  await page.goto('./work/taxico/');
  const kase = await transitionNames(page);
  expect(new Set(kase).size, `duplicates in ${kase.join(', ')}`).toBe(kase.length);
  expect(kase.sort()).toEqual(['bar', 'proj-taxico']);
});

test('view transitions stay off while the home page builds and under reduced motion', async ({ browser }) => {
  const building = await browser.newPage();
  await building.goto('./?speed=1&build=force');
  await building.waitForTimeout(200);
  expect((await transitionNames(building)).filter((n) => n.startsWith('proj-'))).toEqual([]);
  await building.close();

  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('./');
  expect(await transitionNames(page)).toEqual([]);
  await context.close();
});

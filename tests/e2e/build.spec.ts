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

  // Client logos fade in with their caption; after Skip they must all show.
  await expect
    .poll(() =>
      page.evaluate(() =>
        Array.from(document.querySelectorAll('.cl .logo')).map((el) => getComputedStyle(el).opacity),
      ),
    )
    .toEqual(['1', '1', '1', '1', '1']);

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

test('text boxes keep a complete outline around the typed text', async ({ page }) => {
  await page.goto('./?speed=1&build=force');
  await page.waitForSelector('.tbox', { timeout: 15_000 });

  let checked = 0;
  let contained = 0;
  for (let frame = 0; frame < 16; frame++) {
    const sample = await page.evaluate(() => {
      const rectOf = (r: DOMRect) => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
      const boxes = Array.from(document.querySelectorAll<HTMLElement>('.tbox'))
        .filter((b) => b.style.opacity !== '0')
        .map((b) => {
          const handles = Array.from(b.querySelectorAll('i')).map((i) => {
            const q = i.getBoundingClientRect();
            return { x: q.left + q.width / 2, y: q.top + q.height / 2 };
          });
          return { ...rectOf(b.getBoundingClientRect()), handles };
        });
      const texts = Array.from(document.querySelectorAll<HTMLElement>('.layer'))
        .map((layer) => {
          const range = document.createRange();
          range.selectNodeContents(layer);
          return rectOf(range.getBoundingClientRect());
        })
        .filter((r) => r.right - r.left > 0 && r.bottom - r.top > 0);
      return { boxes, texts };
    });

    for (const box of sample.boxes) {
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

    // Every overlay's text must sit inside the outline of the box that tracks it
    // (the box overlapping it most), with at most 1px of slack.
    for (const text of sample.texts) {
      const overlap = (b: (typeof sample.boxes)[number]): number =>
        Math.max(0, Math.min(b.right, text.right) - Math.max(b.left, text.left)) *
        Math.max(0, Math.min(b.bottom, text.bottom) - Math.max(b.top, text.top));
      const owner = sample.boxes.reduce<(typeof sample.boxes)[number] | null>(
        (best, b) => (overlap(b) > (best ? overlap(best) : 0) ? b : best),
        null,
      );
      if (!owner) continue;
      expect(text.left).toBeGreaterThanOrEqual(owner.left - 1);
      expect(text.top).toBeGreaterThanOrEqual(owner.top - 1);
      expect(text.right).toBeLessThanOrEqual(owner.right + 1);
      expect(text.bottom).toBeLessThanOrEqual(owner.bottom + 1);
      contained++;
    }
    await page.waitForTimeout(90);
  }
  expect(checked).toBeGreaterThan(0);
  expect(contained).toBeGreaterThan(0);
});

interface AlignSample {
  host: string;
  text: string;
  align: 'left' | 'right';
  typed: number;
  real: number;
}

test('typed text starts exactly where the real text lands', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./?speed=0.25&build=force');

  const result = await page.evaluate(
    () =>
      new Promise<{ samples: AlignSample[]; state: string | undefined }>((resolve) => {
        const samples: AlignSample[] = [];
        const describe = (el: Element): string => {
          const parts: string[] = [];
          for (let e: Element | null = el; e && e.tagName !== 'MAIN' && parts.length < 3; e = e.parentElement) {
            const cls = Array.from(e.classList).filter((c) => !['sk', 'on', 'layered'].includes(c));
            parts.unshift(e.tagName.toLowerCase() + (cls.length ? `.${cls.join('.')}` : ''));
          }
          return parts.join(' > ');
        };
        // Rects of the first rendered line of some text nodes.
        const firstLine = (nodes: Text[]): DOMRect[] => {
          const live = nodes.filter((n) => n.data.trim().length > 0);
          if (!live.length) return [];
          const first = live[0];
          const last = live[live.length - 1];
          const range = document.createRange();
          range.setStart(first, first.data.length - first.data.trimStart().length);
          range.setEnd(last, last.data.trimEnd().length);
          const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
          if (!rects.length) return [];
          const top = rects[0];
          return rects.filter((r) => r.top < top.bottom - 1 && r.bottom > top.top + 1);
        };
        const textIn = (root: Element, skipLayer: boolean): Text[] => {
          const out: Text[] = [];
          const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
            acceptNode: (n) =>
              skipLayer && n.parentElement?.closest('.layer')
                ? NodeFilter.FILTER_REJECT
                : NodeFilter.FILTER_ACCEPT,
          });
          while (walker.nextNode()) out.push(walker.currentNode as Text);
          return out;
        };

        const sample = (): void => {
          document.querySelectorAll<HTMLElement>('main .layer').forEach((layer) => {
            const host = layer.parentElement;
            if (!host) return;
            const typedLine = firstLine(textIn(layer, false));
            const realLine = firstLine(textIn(host, true));
            if (!typedLine.length || !realLine.length) return;
            const ta = getComputedStyle(host).textAlign;
            const align = ta === 'right' || ta === 'end' ? 'right' : 'left';
            samples.push({
              host: describe(host),
              text: (host.textContent ?? '').trim().slice(0, 30),
              align,
              typed:
                align === 'left'
                  ? Math.min(...typedLine.map((r) => r.left))
                  : Math.max(...typedLine.map((r) => r.right)),
              real:
                align === 'left'
                  ? Math.min(...realLine.map((r) => r.left))
                  : Math.max(...realLine.map((r) => r.right)),
            });
          });
        };

        const started = performance.now();
        const timer = window.setInterval(() => {
          sample();
          const state = (window as CanvasWindow).__canvas?.state;
          if (state === 'done' || performance.now() - started > 50_000) {
            window.clearInterval(timer);
            resolve({ samples, state });
          }
        }, 45);
      }),
  );

  expect(result.state).toBe('done');
  const off = result.samples.filter((s) => Math.abs(s.typed - s.real) > 2);
  expect(off, 'typed overlays that start away from the real text').toEqual([]);

  // The sampler must actually have seen the element types that used to jump.
  const seen = new Set(result.samples.map((s) => s.host));
  const hosts = Array.from(seen).join('\n');
  for (const needle of ['figcaption > b', 'figcaption > span', 'figcaption > p', 'li > span', 'span.tag']) {
    expect(hosts, `sampled a ${needle} overlay`).toContain(needle);
  }
  expect(result.samples.some((s) => s.align === 'right')).toBe(true);
});

test('every text in main is typed before it becomes visible', async ({ page }) => {
  test.setTimeout(60_000);
  await page.addInitScript(() => {
    const typed = new WeakSet<Element>();
    new MutationObserver((records) => {
      for (const rec of records) {
        rec.addedNodes.forEach((n) => {
          if (n instanceof HTMLElement && n.classList.contains('layer') && n.parentElement) {
            typed.add(n.parentElement);
          }
        });
      }
    }).observe(document, { childList: true, subtree: true });

    // Chrome that is never typed: rulers, dock + build log, cursors and their
    // labels, size pills, style chips, text boxes and dragged image file tags.
    const EXEMPT = '.layer,.ruler,.dock,.log,#cursors,.cur,.tbox,.chip,.dim,.ghost';
    const popped = new Map<Element, string>();
    const w = window as Window & { __popped?: Map<Element, string>; __stopPoll?: boolean };
    w.__popped = popped;

    const isTyped = (el: Element, main: Element): boolean => {
      for (let e: Element | null = el; e && e !== main; e = e.parentElement) {
        if (typed.has(e)) return true;
      }
      return false;
    };

    // Before the build script runs, html.prebuild clips every frame; start once
    // the build owns the page, and keep polling after it ends (text left untyped
    // would show the moment it finishes).
    let started = false;
    const poll = (): void => {
      const main = document.querySelector('main');
      const root = document.documentElement.classList;
      if (!started) started = root.contains('building') && !root.contains('prebuild');
      if (!main || !started || w.__stopPoll) return;
      const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const t = walker.currentNode as Text;
        if (!t.data.trim()) continue;
        const el = t.parentElement;
        if (!el || popped.has(el) || el.closest(EXEMPT) || isTyped(el, main)) continue;
        // Inside a frame that has not been drawn yet (clipped away).
        if (el.closest('.unbuilt')) continue;
        const rgba = getComputedStyle(el).color.match(/[\d.]+/g);
        if (rgba && rgba.length > 3 && Number(rgba[3]) === 0) continue;
        if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        popped.set(el, `${el.tagName.toLowerCase()}.${el.className}: ${t.data.trim().slice(0, 40)}`);
      }
    };
    window.setInterval(poll, 40);
  });

  await page.goto('./?speed=0.25&build=force');
  await page.waitForFunction(() => (window as CanvasWindow).__canvas?.state === 'done', undefined, {
    timeout: 50_000,
    polling: 250,
  });
  await page.waitForTimeout(600);
  const popped = await page.evaluate(() => {
    const w = window as Window & { __popped?: Map<Element, string>; __stopPoll?: boolean };
    w.__stopPoll = true;
    return Array.from(w.__popped?.values() ?? []);
  });
  expect(popped, 'text that appeared without being typed').toEqual([]);
});

interface CaretReport {
  frames: number;
  checked: number;
  firstShown: number;
  styled: number;
  /** Visible carets away from the end of their typed text. */
  off: string[];
  /** Visible carets left in a box whose layer is already being styled. */
  stranded: string[];
  state: string | undefined;
}

/**
 * Samples every animation frame of a build: for each visible text box, finds the
 * overlay it tracks and compares its caret with the end of that overlay's text
 * (the last client rect of a collapsed range at the end of the last text node,
 * or where the first character will land while nothing is typed yet).
 */
async function sampleCarets(page: Page): Promise<CaretReport> {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./?speed=0.25&build=force');
  return page.evaluate(
    () =>
      new Promise<CaretReport>((resolve) => {
        const report: CaretReport = {
          frames: 0,
          checked: 0,
          firstShown: 0,
          styled: 0,
          off: [],
          stranded: [],
          state: undefined,
        };
        const seen = new WeakSet<Element>();
        const texts = (root: Node): Text[] => {
          const out: Text[] = [];
          const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
          while (w.nextNode()) out.push(w.currentNode as Text);
          return out;
        };
        const lastRect = (rg: Range): DOMRect | null => {
          const rs = rg.getClientRects();
          const r = rs[rs.length - 1];
          return r && r.height > 0 ? r : null;
        };
        // Where the caret belongs: x and the glyph box's vertical extent.
        const textEnd = (layer: Element): { x: number; top: number; bottom: number } | null => {
          const nodes = texts(layer);
          const last = [...nodes].reverse().find((n) => n.data.length > 0);
          const rg = document.createRange();
          if (last) {
            rg.setStart(last, last.data.length);
            rg.collapse(true);
            let r = lastRect(rg);
            if (r) return { x: r.right, top: r.top, bottom: r.bottom };
            // At a line break: the last character's own rect.
            rg.setStart(last, last.data.length - 1);
            r = lastRect(rg);
            return r ? { x: r.right, top: r.top, bottom: r.bottom } : null;
          }
          const probe = document.createTextNode('​');
          if (nodes[0]?.parentNode) nodes[0].parentNode.insertBefore(probe, nodes[0]);
          else layer.appendChild(probe);
          rg.setStart(probe, 1);
          rg.collapse(true);
          const r = lastRect(rg);
          probe.remove();
          return r ? { x: r.right, top: r.top, bottom: r.bottom } : null;
        };
        const overlap = (a: DOMRect, b: DOMRect): number =>
          Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
          Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

        const sample = (): void => {
          report.frames++;
          const layers = Array.from(document.querySelectorAll<HTMLElement>('.layer')).map((layer) => {
            const rg = document.createRange();
            rg.selectNodeContents(layer);
            let r = rg.getBoundingClientRect();
            if (!r.width || !r.height) {
              const end = textEnd(layer);
              r = end ? new DOMRect(end.x - 1, end.top, 2, end.bottom - end.top) : layer.getBoundingClientRect();
            }
            return { layer, r };
          });
          document.querySelectorAll<HTMLElement>('.tbox').forEach((box) => {
            if (box.style.opacity === '0') return; // fading out
            const caret = box.querySelector<HTMLElement>('b.caret');
            if (!caret || getComputedStyle(caret).visibility === 'hidden' || !caret.checkVisibility()) return;
            const br = box.getBoundingClientRect();
            let owner: (typeof layers)[number] | null = null;
            for (const l of layers) {
              if (overlap(br, l.r) > (owner ? overlap(br, owner.r) : 0)) owner = l;
            }
            if (!owner) return;
            const first = !seen.has(caret);
            seen.add(caret);
            const cls = owner.layer.classList;
            const label = (owner.layer.textContent ?? '').trim().slice(0, 30);
            const cr = caret.getBoundingClientRect();
            const styled = cls.contains('raw2') || !cls.contains('raw');
            if (styled) {
              report.styled++;
              if (report.stranded.length < 20) {
                report.stranded.push(`"${label}" caret at ${cr.left.toFixed(1)},${cr.top.toFixed(1)}`);
              }
            }
            const end = textEnd(owner.layer);
            if (!end) return;
            report.checked++;
            if (first) report.firstShown++;
            const dx = cr.left - end.x;
            const dy = (cr.top + cr.bottom) / 2 - (end.top + end.bottom) / 2;
            if ((Math.abs(dx) > 2 || Math.abs(dy) > 2) && report.off.length < 20) {
              report.off.push(
                `"${label}"${first ? ' (first frame)' : ''}${styled ? ' (styled)' : ''}: dx ${dx.toFixed(1)}, dy ${dy.toFixed(1)}, h ${cr.height.toFixed(1)}`,
              );
            }
          });
        };

        const started = performance.now();
        const tick = (): void => {
          sample();
          report.state = (window as CanvasWindow).__canvas?.state;
          if (report.state === 'done' || performance.now() - started > 50_000) resolve(report);
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
  );
}

test('the caret sits at the end of the typed text from its first frame', async ({ page }) => {
  test.setTimeout(60_000);
  const report = await sampleCarets(page);
  expect(report.state).toBe('done');
  expect(report.checked).toBeGreaterThan(50);
  expect(report.firstShown).toBeGreaterThan(5);
  expect(report.off, 'carets away from the end of the typed text').toEqual([]);
});

test('no caret is left behind once a text layer is styled', async ({ page }) => {
  test.setTimeout(60_000);
  const report = await sampleCarets(page);
  expect(report.state).toBe('done');
  expect(report.frames).toBeGreaterThan(100);
  expect(report.stranded, 'visible carets in boxes whose text is being styled').toEqual([]);
  expect(report.off, 'visible carets away from the end of the text').toEqual([]);
});

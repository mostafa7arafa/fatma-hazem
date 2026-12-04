import { navigate } from 'astro:transitions/client';
import { probeFps, shouldDowngrade } from '../lib/fpsProbe';
import { chooseHeroTier, type HeroTier } from '../lib/heroTier';
import { mountCss3d } from './css3d';

declare global {
  interface Window {
    __hero?: {
      tier: HeroTier;
      running: boolean;
      highlighted?: string | null;
      raycastAt?: (clientX: number, clientY: number) => string | null;
    };
  }
}

interface NavigatorWithHints extends Navigator {
  deviceMemory?: number;
  connection?: {
    saveData?: boolean;
  };
}

const teardowns = new WeakMap<HTMLElement, () => void>();
let activeRoot: HTMLElement | null = null;
let mountSeq = 0;
let cachedWebgl2: boolean | null = null;

export function teardownHero(root?: HTMLElement): void {
  const target = root ?? activeRoot;
  if (!target) return;
  mountSeq++;
  const existing = teardowns.get(target);
  if (existing) {
    existing();
    teardowns.delete(target);
  }
  if (activeRoot === target) {
    activeRoot = null;
  }
}

function detectWebGL2(): boolean {
  if (cachedWebgl2 !== null) return cachedWebgl2;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (gl) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      cachedWebgl2 = true;
    } else {
      cachedWebgl2 = false;
    }
  } catch {
    cachedWebgl2 = false;
  }
  return cachedWebgl2;
}

function getQueryFlags(): {
  tierOverride: HeroTier | null;
  skipFpsProbe: boolean;
  isTestMode: boolean;
} {
  try {
    const params = new URLSearchParams(window.location.search);
    const param = params.get('tier');
    const tierOverride =
      param === 'webgl' || param === 'css' || param === 'static' ? param : null;
    const skipFpsProbe = params.get('nofps') === '1';
    const isTestMode = params.get('test') === '1';
    return { tierOverride, skipFpsProbe, isTestMode };
  } catch {
    return { tierOverride: null, skipFpsProbe: false, isTestMode: false };
  }
}

function mountCssTier(root: HTMLElement): () => void {
  root.dataset.tier = 'css';
  root.removeAttribute('data-webgl-ready');
  root.removeAttribute('data-webgl-settled');
  window.__hero = { tier: 'css', running: false };
  return mountCss3d(root, (running) => {
    if (window.__hero) {
      window.__hero.running = running;
    }
  });
}

export async function mountHero(root: HTMLElement): Promise<HeroTier> {
  const token = ++mountSeq;

  if (activeRoot && activeRoot !== root) {
    const prev = teardowns.get(activeRoot);
    if (prev) {
      prev();
      teardowns.delete(activeRoot);
    }
  }
  const existing = teardowns.get(root);
  if (existing) {
    existing();
    teardowns.delete(root);
  }
  activeRoot = root;

  const nav = navigator as NavigatorWithHints;
  const env = {
    webgl2: detectWebGL2(),
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    deviceMemory: nav.deviceMemory,
    cores: nav.hardwareConcurrency,
    saveData: nav.connection?.saveData,
  };

  const { tierOverride, skipFpsProbe, isTestMode } = getQueryFlags();
  const exposeTestHooks = import.meta.env.DEV || isTestMode;
  // Never let ?tier= override prefers-reduced-motion unless ?test=1 is also present
  const effectiveOverride = env.reducedMotion && !isTestMode ? null : tierOverride;
  const tier: HeroTier = effectiveOverride ?? chooseHeroTier(env);
  root.dataset.tier = tier;
  window.__hero = { tier, running: false };

  if (tier === 'static') {
    return tier;
  }

  if (tier === 'css') {
    const teardown = mountCssTier(root);
    teardowns.set(root, teardown);
    return tier;
  }

  // WebGL tier: dynamically import scene module
  const poster = root.querySelector<HTMLElement>('[data-hero-poster]');
  const cardLinks = Array.from(
    root.querySelectorAll<HTMLAnchorElement>('[data-hero-cards] a[data-card]'),
  );

  if (!poster || cardLinks.length === 0) {
    const teardown = mountCssTier(root);
    teardowns.set(root, teardown);
    return 'css';
  }

  let canvas: HTMLCanvasElement | null = null;
  let disposed = false;
  let settleTimer: number | null = null;

  try {
    const { createScene } = await import('./scene');
    if (token !== mountSeq || disposed) return tier;

    // Remove any stale canvas before creating a new one
    poster.querySelectorAll('canvas[data-hero-canvas]').forEach((el) => el.remove());

    canvas = document.createElement('canvas');
    canvas.setAttribute('data-hero-canvas', '');
    canvas.setAttribute('aria-hidden', 'true');
    poster.appendChild(canvas);

    window.__hero = exposeTestHooks
      ? { tier: 'webgl', running: false, highlighted: null }
      : { tier: 'webgl', running: false };

    const cards = cardLinks.map((el) => {
      const isSection = el.dataset.cardKind === 'section';
      const titleEl = el.querySelector<HTMLElement>('.hero-card-title, .hero-section-label');
      const summaryEl = el.querySelector<HTMLElement>('.hero-card-summary');
      return {
        slug: el.dataset.slug ?? el.getAttribute('href') ?? '',
        href: el.href,
        cover: el.dataset.cover ?? '',
        label: titleEl?.textContent?.trim() ?? el.textContent?.trim() ?? '',
        summary: summaryEl?.textContent?.trim(),
        kind: (isSection ? 'section' : 'project') as 'project' | 'section',
        el,
      };
    });

    // R5: Hook FPS probe directly to frames rendered by the scene after onReady
    let frameWaiter: FrameRequestCallback | null = null;
    let frameId = 0;

    const markSettled = () => {
      if (disposed || token !== mountSeq) return;
      if (settleTimer !== null) {
        window.clearTimeout(settleTimer);
        settleTimer = null;
      }
      root.setAttribute('data-webgl-settled', '');
    };

    const onCanvasTransitionEnd = (event: TransitionEvent) => {
      if (event.propertyName === 'opacity') {
        markSettled();
      }
    };
    canvas.addEventListener('transitionend', onCanvasTransitionEnd);

    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    const handle = createScene(canvas, cards, {
      dprCap: isCoarse ? 1.5 : 2,
      container: poster,
      onOpen(href: string) {
        try {
          void navigate(href);
        } catch {
          window.location.href = href;
        }
      },
      onReady() {
        if (disposed || token !== mountSeq) return;
        root.setAttribute('data-webgl-ready', '');
        // R3: Fallback timer in case reduced-motion or 0ms transition skips transitionend
        settleTimer = window.setTimeout(markSettled, 950);

        if (!skipFpsProbe) {
          void probeFps((cb) => {
            frameWaiter = cb;
            return ++frameId;
          }, 30).then((fps) => {
            if (disposed || token !== mountSeq) return;
            if (shouldDowngrade(fps)) {
              cleanupWebgl();
              const cssTeardown = mountCssTier(root);
              teardowns.set(root, cssTeardown);
            }
          });
        }
      },
      onFrameRendered(timestamp: number) {
        if (frameWaiter) {
          const cb = frameWaiter;
          frameWaiter = null;
          cb(timestamp);
        }
      },
      onRunningChange(running: boolean) {
        if (window.__hero && window.__hero.tier === 'webgl') {
          window.__hero.running = running;
        }
      },
      onHighlightChange(slug: string | null) {
        if (exposeTestHooks && window.__hero && window.__hero.tier === 'webgl') {
          window.__hero.highlighted = slug;
        }
      },
    });

    if (exposeTestHooks && window.__hero && window.__hero.tier === 'webgl') {
      window.__hero.raycastAt = handle.raycastAt;
    }

    const cleanupWebgl = () => {
      disposed = true;
      frameWaiter = null;
      if (settleTimer !== null) {
        window.clearTimeout(settleTimer);
        settleTimer = null;
      }
      canvas?.removeEventListener('transitionend', onCanvasTransitionEnd);
      handle.dispose();
      canvas?.remove();
      root.removeAttribute('data-webgl-ready');
      root.removeAttribute('data-webgl-settled');
    };
    teardowns.set(root, cleanupWebgl);

    return 'webgl';
  } catch (err) {
    console.warn('WebGL hero failed; falling back to CSS 3D tier:', err);
    canvas?.remove();
    root.removeAttribute('data-webgl-ready');
    root.removeAttribute('data-webgl-settled');
    const teardown = mountCssTier(root);
    teardowns.set(root, teardown);
    return 'css';
  }
}

import { probeFps, shouldDowngrade } from '../lib/fpsProbe';
import { chooseHeroTier, type HeroTier } from '../lib/heroTier';
import { mountCss3d } from './css3d';

declare global {
  interface Window {
    __hero?: {
      tier: HeroTier;
      running: boolean;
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

function detectWebGL2(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return canvas.getContext('webgl2') !== null;
  } catch {
    return false;
  }
}

function getQueryFlags(): { tierOverride: HeroTier | null; skipFpsProbe: boolean } {
  try {
    const params = new URLSearchParams(window.location.search);
    const param = params.get('tier');
    const tierOverride =
      param === 'webgl' || param === 'css' || param === 'static' ? param : null;
    const skipFpsProbe = params.get('nofps') === '1';
    return { tierOverride, skipFpsProbe };
  } catch {
    return { tierOverride: null, skipFpsProbe: false };
  }
}

function mountCssTier(root: HTMLElement): () => void {
  root.dataset.tier = 'css';
  root.removeAttribute('data-webgl-ready');
  window.__hero = { tier: 'css', running: false };
  return mountCss3d(root, (running) => {
    if (window.__hero) {
      window.__hero.running = running;
    }
  });
}

export async function mountHero(root: HTMLElement): Promise<HeroTier> {
  const existing = teardowns.get(root);
  if (existing) {
    existing();
    teardowns.delete(root);
  }

  const nav = navigator as NavigatorWithHints;
  const env = {
    webgl2: detectWebGL2(),
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    deviceMemory: nav.deviceMemory,
    cores: nav.hardwareConcurrency,
    saveData: nav.connection?.saveData,
  };

  const { tierOverride, skipFpsProbe } = getQueryFlags();
  const tier: HeroTier = tierOverride ?? chooseHeroTier(env);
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
  const cardLinks = Array.from(root.querySelectorAll<HTMLAnchorElement>('[data-hero-cards] a[data-card]'));

  if (!poster || cardLinks.length === 0) {
    const teardown = mountCssTier(root);
    teardowns.set(root, teardown);
    return 'css';
  }

  let canvas: HTMLCanvasElement | null = null;
  let disposed = false;

  try {
    const { createScene } = await import('./scene');
    if (disposed) return 'static';

    canvas = document.createElement('canvas');
    canvas.setAttribute('data-hero-canvas', '');
    canvas.setAttribute('aria-hidden', 'true');
    poster.appendChild(canvas);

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

    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    const handle = createScene(canvas, cards, {
      dprCap: isCoarse ? 1.5 : 2,
      container: poster,
      onOpen(href: string) {
        window.location.href = href;
      },
      onReady() {
        if (!disposed) {
          root.setAttribute('data-webgl-ready', '');
        }
      },
      onRunningChange(running: boolean) {
        if (window.__hero && window.__hero.tier === 'webgl') {
          window.__hero.running = running;
        }
      },
    });

    const cleanupWebgl = () => {
      disposed = true;
      handle.dispose();
      canvas?.remove();
      root.removeAttribute('data-webgl-ready');
    };
    teardowns.set(root, cleanupWebgl);

    if (!skipFpsProbe) {
      void probeFps((cb) => window.requestAnimationFrame(cb), 30).then((fps) => {
        if (disposed) return;
        if (shouldDowngrade(fps)) {
          cleanupWebgl();
          const cssTeardown = mountCssTier(root);
          teardowns.set(root, cssTeardown);
        }
      });
    }

    return 'webgl';
  } catch (err) {
    console.warn('WebGL hero failed; falling back to CSS 3D tier:', err);
    canvas?.remove();
    root.removeAttribute('data-webgl-ready');
    const teardown = mountCssTier(root);
    teardowns.set(root, teardown);
    return 'css';
  }
}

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

function getTierOverride(): HeroTier | null {
  try {
    const param = new URLSearchParams(window.location.search).get('tier');
    if (param === 'webgl' || param === 'css' || param === 'static') {
      return param;
    }
  } catch {
    // ignore malformed URL
  }
  return null;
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

  const tier: HeroTier = getTierOverride() ?? chooseHeroTier(env);
  root.dataset.tier = tier;
  window.__hero = { tier, running: false };

  if (tier === 'static') {
    return tier;
  }

  const teardown = mountCss3d(root, (running) => {
    if (window.__hero) {
      window.__hero.running = running;
    }
  });
  teardowns.set(root, teardown);

  return tier;
}

import { clamp, easeInOutCubic, glideMs } from './ease';

let navId = 0;
let cancelBound = false;
const takeoverHandlers = new Set<() => void>();

export function onUserTakeover(cb: () => void): void {
  takeoverHandlers.add(cb);
}

function notifyUserTakeover(): void {
  takeoverHandlers.forEach((cb) => cb());
}

function bindCancelListeners(): void {
  if (cancelBound) return;
  cancelBound = true;
  (['wheel', 'touchstart', 'keydown'] as const).forEach((ev) => {
    window.addEventListener(
      ev,
      () => {
        navId++;
      },
      { passive: true },
    );
  });
}

export function smoothTo(y: number): Promise<boolean> {
  bindCancelListeners();
  const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const target = clamp(y, 0, maxY);

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.scrollTo(0, target);
    return Promise.resolve(true);
  }

  const id = ++navId;
  const y0 = window.scrollY;
  const dy = target - y0;
  const duration = glideMs(dy, 0.35, 550, 1300);
  const start = performance.now();

  return new Promise<boolean>((resolve) => {
    function frame(): void {
      if (id !== navId) {
        resolve(false);
        return;
      }
      const p = Math.min(1, (performance.now() - start) / duration);
      const e = easeInOutCubic(p);
      window.scrollTo(0, y0 + dy * e);
      if (p < 1) {
        requestAnimationFrame(frame);
      } else {
        resolve(true);
      }
    }
    requestAnimationFrame(frame);
  });
}

export function initNavigation(): void {
  bindCancelListeners();

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented) return;
    const target = e.target instanceof Element ? e.target : null;
    const a = target?.closest<HTMLAnchorElement>('a');
    if (!a) return;

    const rawHref = a.getAttribute('href');
    if (rawHref === '#') {
      e.preventDefault();
      return;
    }
    if (!rawHref || a.classList.contains('skip-link')) return;

    let url: URL;
    try {
      url = new URL(a.href, window.location.href);
    } catch {
      return;
    }

    if (
      url.origin !== window.location.origin ||
      url.pathname !== window.location.pathname ||
      (url.search !== '' && url.search !== window.location.search) ||
      url.hash.length <= 1 ||
      url.hash === '#main'
    ) {
      return;
    }

    const section = document.querySelector<HTMLElement>(url.hash);
    if (!section) return;

    e.preventDefault();
    notifyUserTakeover();
    const anchor =
      section.querySelector<HTMLElement>('.cap') ??
      section.querySelector<HTMLElement>('.board') ??
      section;
    const anchorY = anchor.getBoundingClientRect().top + window.scrollY;
    void smoothTo(anchorY - 52 - 36);
    history.replaceState(null, '', url.hash);
  });
}

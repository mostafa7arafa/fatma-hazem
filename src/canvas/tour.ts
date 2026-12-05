import { buildSection, observeSections, onBuildEvent, registerTour } from './build';
import { clamp, easeInOutCubic, glideMs, speedFactor } from './ease';
import { onUserTakeover } from './scroll';

let tourId = 0;
let touring = false;
let tourBound = false;
let pendingStartTimer = 0;

const waitCancelers = new Set<() => void>();

function isReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getSections(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('main > section'));
}

function docRect(el: Element): { x: number; y: number; w: number; h: number } {
  const r = el.getBoundingClientRect();
  return {
    x: r.left + window.scrollX,
    y: r.top + window.scrollY,
    w: r.width,
    h: r.height,
  };
}

function syncTourState(active: boolean): void {
  document.documentElement.classList.toggle('touring', active);
  const btn = document.getElementById('tourbtn');
  btn?.setAttribute('aria-pressed', active ? 'true' : 'false');
  if (window.__canvas) {
    window.__canvas.touring = active;
  } else {
    window.__canvas = {
      state: 'idle',
      touring: active,
      built: 0,
      total: 0,
    };
  }
}

function kickVisibleSections(): void {
  requestAnimationFrame(() => {
    if (!document.documentElement.classList.contains('building') || touring) return;
    getSections()
      .slice(1)
      .forEach((sec) => {
        const r = sec.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.7 && r.bottom > 0) {
          void buildSection(sec);
        }
      });
  });
}

function tourWait(ms: number, id: number): Promise<boolean> {
  if (id !== tourId) return Promise.resolve(false);
  const duration = Math.max(0, ms);
  return new Promise<boolean>((resolve) => {
    const finish = (ok: boolean): void => {
      waitCancelers.delete(cancel);
      window.clearTimeout(timer);
      resolve(ok);
    };
    const cancel = (): void => finish(false);
    const timer = window.setTimeout(() => finish(id === tourId), duration);
    waitCancelers.add(cancel);
  });
}

function glide(
  rawY: number,
  id: number,
  msPerPx = 0.55,
  min = 500,
  max = 1500,
  allowUp = false,
): Promise<boolean> {
  if (id !== tourId) return Promise.resolve(false);
  const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const target = clamp(rawY, 0, maxY);
  const y0 = window.scrollY;
  if (!allowUp && target <= y0 + 1) {
    return Promise.resolve(true);
  }
  const dy = target - y0;
  if (Math.abs(dy) < 1) {
    return Promise.resolve(true);
  }

  const speed = speedFactor(window.location.search);
  const duration = Math.max(1, glideMs(dy, msPerPx, min, max) * speed);
  const start = performance.now();

  return new Promise<boolean>((resolve) => {
    function frame(): void {
      if (id !== tourId) {
        resolve(false);
        return;
      }
      const p = Math.min(1, (performance.now() - start) / duration);
      const e = easeInOutCubic(p);
      window.scrollTo(0, p < 1 ? y0 + dy * e : target);
      if (p < 1) {
        requestAnimationFrame(frame);
      } else {
        resolve(true);
      }
    }
    requestAnimationFrame(frame);
  });
}

export function isTouring(): boolean {
  return touring;
}

export function stopTour(): void {
  if (pendingStartTimer) {
    window.clearTimeout(pendingStartTimer);
    pendingStartTimer = 0;
    if (document.documentElement.classList.contains('building')) {
      observeSections();
      kickVisibleSections();
    }
  }
  if (!touring) return;
  touring = false;
  tourId++;
  waitCancelers.forEach((cancel) => cancel());
  waitCancelers.clear();
  syncTourState(false);

  if (document.documentElement.classList.contains('building')) {
    kickVisibleSections();
  }
}

export async function follow(el: HTMLElement): Promise<void> {
  if (!touring) return;
  const r = docRect(el);
  const vh = window.innerHeight;
  const top = window.scrollY + 70;
  const bot = window.scrollY + vh - 110;
  const h = Math.min(r.h, vh * 0.6);
  const building = document.documentElement.classList.contains('building');

  if (r.y < top) {
    if (!building) {
      await glide(r.y - 110, tourId, 0.5, 300, 900, true);
    }
  } else if (r.y + h > bot) {
    await glide(r.y + h - (vh - 110), tourId, 0.5, 300, 900, !building);
  }
}

export async function startTour(): Promise<void> {
  if (isReducedMotion()) return;
  stopTour();

  touring = true;
  const id = ++tourId;
  syncTourState(true);

  const root = document.documentElement;
  const sections = getSections().slice(1);
  const speed = speedFactor(window.location.search);

  for (const sec of sections) {
    if (id !== tourId) return;
    const anchor =
      sec.querySelector<HTMLElement>('.cap') ?? sec.querySelector<HTMLElement>('.board') ?? sec;
    const building = root.classList.contains('building');
    if (building && !sec.dataset.started && !sec.classList.contains('filled')) {
      const ok = await glide(docRect(anchor).y - 52 - 48, id, 0.55, 500, 1500, false);
      if (!ok || id !== tourId) return;
      await buildSection(sec);
      if (id !== tourId) return;
      if (!(await tourWait(350 * speed, id))) return;
    } else {
      const allowUp = !building;
      const ok = await glide(docRect(anchor).y - 52 - 48, id, 0.55, 500, 1500, allowUp);
      if (!ok || id !== tourId) return;
      if (!(await tourWait(700 * speed, id))) return;
      const r = docRect(sec);
      const end = r.y + r.h - window.innerHeight + 60;
      if (end > window.scrollY + 80) {
        const ok2 = await glide(end, id, 0.9, 800, 2600, false);
        if (!ok2 || id !== tourId) return;
        if (!(await tourWait(400 * speed, id))) return;
      }
    }
  }

  if (!(await tourWait(900 * speed, id))) return;
  await glide(0, id, 0.25, 900, 1800, true);
  if (id === tourId) {
    touring = false;
    syncTourState(false);
  }
}

export function initTour(): void {
  if (tourBound) return;
  if (document.documentElement.dataset.canvasHome !== 'true') return;
  tourBound = true;

  registerTour({ follow, stopTour, isTouring });
  onUserTakeover(() => stopTour());

  (['wheel', 'touchstart', 'keydown', 'pointerdown'] as const).forEach((ev) => {
    window.addEventListener(
      ev,
      (e) => {
        if (ev !== 'wheel' && e.target instanceof Element && e.target.closest('.dock')) {
          return;
        }
        stopTour();
      },
      { passive: true },
    );
  });

  const tourBtn = document.getElementById('tourbtn');
  tourBtn?.addEventListener('click', () => {
    if (touring) {
      stopTour();
    } else {
      void startTour();
    }
  });

  onBuildEvent((event) => {
    if (event === 'hero-done') {
      if (pendingStartTimer) {
        window.clearTimeout(pendingStartTimer);
      }
      const delay = Math.max(0, 450 * speedFactor(window.location.search));
      pendingStartTimer = window.setTimeout(() => {
        pendingStartTimer = 0;
        if (!document.documentElement.classList.contains('building')) return;
        if (!isReducedMotion()) {
          void startTour();
        }
        observeSections();
      }, delay);
    } else if (event === 'done') {
      if (pendingStartTimer) {
        window.clearTimeout(pendingStartTimer);
        pendingStartTimer = 0;
      }
    }
  });
}

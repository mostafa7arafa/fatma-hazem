import { buildRulers, syncRulerScroll } from './rulers';

const DESKTOP_MIN = 901;
const INSPECT_SELECTOR =
  'main :is(h1,h2,h3,p,a:not(.board),img,li,b,span:not(.tag),.face)';

export function initDesignMode(): void {
  const root = document.documentElement;
  const insp = document.getElementById('insp');
  const inspText = insp?.querySelector<HTMLElement>('.t') ?? null;
  const pads = Array.from(document.querySelectorAll<HTMLElement>('.pad'));
  const bx = document.querySelector<HTMLElement>('.ruler.x .band');
  const by = document.querySelector<HTMLElement>('.ruler.y .band');
  const mPrev = document.getElementById('m-prev');
  const mDes = document.getElementById('m-des');

  let pinned: Element | null = null;

  function hideInsp(): void {
    if (pinned && root.classList.contains('design')) return;
    insp?.classList.remove('on');
    pads.forEach((p) => p.classList.remove('on'));
    bx?.classList.remove('on');
    by?.classList.remove('on');
  }

  function inspect(t: Element): void {
    if (!insp || !inspText) return;
    const r = t.getBoundingClientRect();
    const cs = getComputedStyle(t);

    Object.assign(insp.style, {
      left: `${r.left}px`,
      top: `${r.top}px`,
      width: `${r.width}px`,
      height: `${r.height}px`,
    });

    let txt = `${Math.round(r.width)} × ${Math.round(r.height)}`;
    if (!t.matches('img,.face')) {
      txt += `   ${Math.round(parseFloat(cs.fontSize))}px / ${cs.fontWeight}`;
    }
    inspText.textContent = txt;
    insp.classList.add('on');

    if (bx) {
      Object.assign(bx.style, {
        left: `${r.left - 20}px`,
        width: `${r.width}px`,
      });
      bx.classList.add('on');
    }
    if (by) {
      Object.assign(by.style, {
        top: `${r.top - 52}px`,
        height: `${r.height}px`,
      });
      by.classList.add('on');
    }

    pads.forEach((p) => p.classList.remove('on'));
    if (t.matches('.face')) {
      const pt = parseFloat(cs.paddingTop);
      const pr = parseFloat(cs.paddingRight);
      const pb = parseFloat(cs.paddingBottom);
      const pl = parseFloat(cs.paddingLeft);
      const rects: [number, number, number, number][] = [
        [r.left, r.top, r.width, pt],
        [r.right - pr, r.top, pr, r.height],
        [r.left, r.bottom - pb, r.width, pb],
        [r.left, r.top, pl, r.height],
      ];
      rects.forEach(([x, y, w, h], i) => {
        const pad = pads[i];
        if (pad && w > 0 && h > 0) {
          Object.assign(pad.style, {
            left: `${x}px`,
            top: `${y}px`,
            width: `${w}px`,
            height: `${h}px`,
          });
          pad.classList.add('on');
        }
      });
    }
  }

  function setMode(design: boolean): void {
    const active = design && window.innerWidth >= DESKTOP_MIN;
    root.classList.toggle('design', active);
    pinned = null;
    insp?.classList.remove('pin');
    mDes?.setAttribute('aria-pressed', String(active));
    mPrev?.setAttribute('aria-pressed', String(!active));
    if (!active) {
      hideInsp();
    } else {
      buildRulers();
      syncRulerScroll();
    }
  }

  mPrev?.addEventListener('click', () => setMode(false));
  mDes?.addEventListener('click', () => setMode(true));

  document.addEventListener('pointerover', (e) => {
    if (!root.classList.contains('design') || pinned || window.innerWidth < DESKTOP_MIN) return;
    const target = e.target instanceof Element ? e.target : null;
    const t = target?.closest(INSPECT_SELECTOR);
    if (!t || t.closest('.sel,.dim')) {
      hideInsp();
      return;
    }
    inspect(t);
  });

  document.addEventListener('click', (e) => {
    if (!root.classList.contains('design') || window.innerWidth < DESKTOP_MIN) return;
    const target = e.target instanceof Element ? e.target : null;
    if (!target?.closest('main')) return;
    e.preventDefault();
    const t = target.closest(INSPECT_SELECTOR);
    pinned = t && t !== pinned ? t : null;
    if (pinned) {
      inspect(pinned);
      insp?.classList.add('pin');
    } else {
      insp?.classList.remove('pin');
      hideInsp();
    }
  });

  window.addEventListener(
    'scroll',
    () => {
      syncRulerScroll();
      if (pinned && root.classList.contains('design')) {
        inspect(pinned);
      } else {
        hideInsp();
      }
    },
    { passive: true },
  );

  window.addEventListener('resize', () => {
    if (window.innerWidth < DESKTOP_MIN && root.classList.contains('design')) {
      setMode(false);
      return;
    }
    buildRulers();
    syncRulerScroll();
    if (pinned && root.classList.contains('design')) {
      inspect(pinned);
    }
  });
}

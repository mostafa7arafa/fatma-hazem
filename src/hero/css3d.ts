interface CardState {
  el: HTMLElement;
  periodX: number;
  periodY: number;
  phaseX: number;
  phaseY: number;
  depthFactor: number;
  active: boolean;
  lift: number;
}

const LERP_TILT = 0.08;
const LERP_LIFT = 0.12;
const MAX_ROTATE_Y = 8;
const MAX_ROTATE_X = 6;
const DRIFT_AMP = 6;

export function mountCss3d(
  root: HTMLElement,
  onRunningChange?: (running: boolean) => void,
): () => void {
  const poster = root.querySelector<HTMLElement>('[data-hero-poster]');
  const cardsList = root.querySelector<HTMLElement>('[data-hero-cards]');
  const cardEls = Array.from(root.querySelectorAll<HTMLElement>('[data-hero-cards] a[data-card]'));

  if (!poster || !cardsList || cardEls.length === 0) {
    onRunningChange?.(false);
    return () => {};
  }

  poster.style.perspective = '1200px';
  cardsList.style.transformStyle = 'preserve-3d';

  const states: CardState[] = cardEls.map((el, index) => {
    el.style.willChange = 'transform';
    return {
      el,
      periodX: 6500 + (index % 4) * 950,
      periodY: 7200 + ((index + 2) % 4) * 850,
      phaseX: index * 1.17,
      phaseY: index * 1.73 + 0.5,
      depthFactor: 1 - Math.min(index, 5) * 0.1,
      active: false,
      lift: 0,
    };
  });

  const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
  let targetRotX = 0;
  let targetRotY = 0;
  let currentRotX = 0;
  let currentRotY = 0;

  const onPointerMove = (event: PointerEvent) => {
    const rect = root.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    targetRotY = Math.max(-1, Math.min(1, nx)) * MAX_ROTATE_Y;
    targetRotX = -Math.max(-1, Math.min(1, ny)) * MAX_ROTATE_X;
  };

  const onPointerLeave = () => {
    targetRotX = 0;
    targetRotY = 0;
  };

  if (!isCoarsePointer) {
    root.addEventListener('pointermove', onPointerMove, { passive: true });
    root.addEventListener('pointerleave', onPointerLeave, { passive: true });
  }

  const cardCleanups: (() => void)[] = [];
  for (const state of states) {
    const activate = () => {
      state.active = true;
    };
    const deactivate = () => {
      state.active = false;
    };
    state.el.addEventListener('pointerenter', activate);
    state.el.addEventListener('pointerleave', deactivate);
    state.el.addEventListener('focus', activate);
    state.el.addEventListener('blur', deactivate);
    cardCleanups.push(() => {
      state.el.removeEventListener('pointerenter', activate);
      state.el.removeEventListener('pointerleave', deactivate);
      state.el.removeEventListener('focus', activate);
      state.el.removeEventListener('blur', deactivate);
    });
  }

  let rafId: number | null = null;
  let inView = true;
  let destroyed = false;

  const setRunning = (running: boolean) => {
    onRunningChange?.(running);
  };

  const tick = (now: number) => {
    if (destroyed) return;

    const dRotX = (targetRotX - currentRotX) * LERP_TILT;
    const dRotY = (targetRotY - currentRotY) * LERP_TILT;
    currentRotX = Math.abs(dRotX) < 0.002 ? targetRotX : currentRotX + dRotX;
    currentRotY = Math.abs(dRotY) < 0.002 ? targetRotY : currentRotY + dRotY;

    cardsList.style.transform = `rotateX(${currentRotX.toFixed(3)}deg) rotateY(${currentRotY.toFixed(3)}deg)`;

    for (const state of states) {
      const targetLift = state.active ? 1 : 0;
      const dLift = (targetLift - state.lift) * LERP_LIFT;
      state.lift = Math.abs(dLift) < 0.002 ? targetLift : state.lift + dLift;

      const driftAmp = DRIFT_AMP * (1 - state.lift);
      const dx = Math.sin((now / state.periodX) * Math.PI * 2 + state.phaseX) * driftAmp;
      const dy = Math.cos((now / state.periodY) * Math.PI * 2 + state.phaseY) * driftAmp;
      const dz = 0.5 + state.lift * 60;
      const rx = currentRotX * 0.35 * state.depthFactor;
      const ry = currentRotY * 0.35 * state.depthFactor;
      const scale = 1 + state.lift * 0.06;

      state.el.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, ${dz.toFixed(2)}px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg) scale(${scale.toFixed(4)})`;

      if (state.lift > 0.005) {
        state.el.style.filter = `brightness(${(1 + state.lift * 0.08).toFixed(3)})`;
      } else if (state.el.style.filter) {
        state.el.style.filter = '';
      }
    }

    rafId = window.requestAnimationFrame(tick);
  };

  const start = () => {
    if (destroyed || rafId !== null || document.hidden || !inView) return;
    setRunning(true);
    rafId = window.requestAnimationFrame(tick);
  };

  const stop = () => {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    setRunning(false);
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      stop();
    } else {
      start();
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  const observer = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      if (!entry) return;
      inView = entry.isIntersecting;
      if (inView) {
        start();
      } else {
        stop();
      }
    },
    { threshold: 0 },
  );
  observer.observe(root);

  start();

  return () => {
    destroyed = true;
    stop();
    observer.disconnect();
    document.removeEventListener('visibilitychange', onVisibilityChange);
    if (!isCoarsePointer) {
      root.removeEventListener('pointermove', onPointerMove);
      root.removeEventListener('pointerleave', onPointerLeave);
    }
    for (const cleanup of cardCleanups) cleanup();
    poster.style.perspective = '';
    cardsList.style.transformStyle = '';
    cardsList.style.transform = '';
    for (const state of states) {
      state.el.style.transform = '';
      state.el.style.filter = '';
      state.el.style.willChange = '';
    }
  };
}

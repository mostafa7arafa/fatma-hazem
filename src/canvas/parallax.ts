/**
 * Planar hover parallax on Client work and Selected work frames: the image
 * inside a hovered frame drifts a few pixels against the pointer, like a
 * window onto the work. 2D only (no tilt), so text in the mockups stays sharp.
 * Fine pointers only, never under reduced motion, and paused while the page
 * is building or in Design mode. The CSS reads --px/--py (canvas.css).
 */
const MAX_SHIFT = 6;
/** Hover scale in canvas.css; the shift never exceeds the room it makes. */
const SCALE = 1.035;
const BOARDS = ':is(.work, .cl) a.board';

export function initParallax(): void {
  if (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    !window.matchMedia('(hover: hover) and (pointer: fine)').matches
  ) {
    return;
  }

  const root = document.documentElement.classList;
  let active: HTMLElement | null = null;
  let raf = 0;
  let px = 0;
  let py = 0;

  const release = (): void => {
    active?.style.removeProperty('--px');
    active?.style.removeProperty('--py');
    active = null;
  };

  const commit = (): void => {
    raf = 0;
    if (!active) return;
    active.style.setProperty('--px', `${px.toFixed(2)}px`);
    active.style.setProperty('--py', `${py.toFixed(2)}px`);
  };

  document.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      const paused = root.contains('building') || root.contains('design');
      const target = e.target instanceof Element ? e.target : null;
      const board = paused ? null : (target?.closest<HTMLElement>(BOARDS) ?? null);
      if (board !== active) release();
      if (!board) return;
      active = board;
      const r = board.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const room = Math.max(0, Math.min(MAX_SHIFT, ((SCALE - 1) / 2) * Math.min(r.width, r.height) - 0.5));
      const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      px = -nx * room;
      py = -ny * room;
      if (!raf) raf = requestAnimationFrame(commit);
    },
    { passive: true },
  );
  document.documentElement.addEventListener('pointerleave', release);
}

import { cursorInk, moveTo, type Cursor } from './cursors';
import { speedFactor } from './ease';

export interface PlaceImageOptions {
  speed?: number;
  isAlive?: () => boolean;
  onLog?: (msg: string) => void;
}

const DECODE_TIMEOUT_MS = 1500;

let imageGen = 0;
const activeGhosts = new Set<HTMLDivElement>();
const activeChips = new Set<HTMLDivElement>();
/** Project colour hosts already sampled in this run (one chip per project). */
let sampled = new WeakSet<Element>();
const activeAnims = new Set<Animation>();
const timers = new Set<number>();

function wait(ms: number): Promise<void> {
  const duration = Math.max(0, ms);
  return new Promise((resolve) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      resolve();
    }, duration);
    timers.add(id);
  });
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

function imageLabel(img: HTMLImageElement): string {
  const src = img.currentSrc || img.getAttribute('src') || '';
  try {
    const pathname = new URL(src, window.location.href).pathname;
    const file = pathname.split('/').pop() || '';
    const clean = file.replace(/\.[A-Za-z0-9_-]{6,}(?=\.[a-z0-9]+$)/i, '');
    return clean || 'image.webp';
  } catch {
    return src.split('/').pop() || 'image.webp';
  }
}

async function awaitDecode(img: HTMLImageElement, maxMs: number): Promise<void> {
  if (img.loading === 'lazy') {
    img.loading = 'eager';
  }
  const timeout = new Promise<void>((resolve) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      resolve();
    }, maxMs);
    timers.add(id);
  });

  if (img.complete && img.naturalWidth > 0) {
    if (typeof img.decode === 'function') {
      await Promise.race([img.decode().catch(() => undefined), timeout]);
    }
    return;
  }

  const loadAndDecode = new Promise<void>((resolve) => {
    const finish = (): void => {
      if (typeof img.decode === 'function') {
        img.decode().then(
          () => resolve(),
          () => resolve(),
        );
      } else {
        resolve();
      }
    };
    img.addEventListener('load', finish, { once: true });
    img.addEventListener('error', () => resolve(), { once: true });
  });

  await Promise.race([loadAndDecode, timeout]);
}

export async function placeImage(
  board: HTMLElement,
  cursor: Cursor | null,
  opts: PlaceImageOptions = {},
): Promise<void> {
  const gen = imageGen;
  const spd = opts.speed ?? speedFactor(window.location.search);
  const alive = (): boolean => gen === imageGen && (opts.isAlive ? opts.isAlive() : true);

  const img = board.querySelector<HTMLImageElement>('img');
  const face = board.querySelector<HTMLElement>('.face');
  if (!img || !face || !alive()) return;

  await awaitDecode(img, DECODE_TIMEOUT_MS);
  if (!alive()) return;

  const r = docRect(face);
  const cx = r.x + r.w * 0.5;
  const cy = r.y + r.h * 0.45;
  const cursorsLayer = document.getElementById('cursors');

  if (cursor && cursorsLayer) {
    const name = imageLabel(img);
    const thumbSrc = img.currentSrc || img.src;
    const ghost = document.createElement('div');
    ghost.className = 'ghost';
    const gImg = document.createElement('img');
    gImg.src = thumbSrc;
    gImg.alt = '';
    const gLabel = document.createElement('span');
    gLabel.style.background = cursor.color;
    gLabel.style.color = cursorInk(cursor.name);
    gLabel.textContent = name;
    ghost.append(gImg, gLabel);

    const from = `translate(${cursor.x + 14}px,${cursor.y + 22}px)`;
    const to = `translate(${cx + 14}px,${cy + 22}px)`;
    ghost.style.transform = from;
    cursorsLayer.appendChild(ghost);
    activeGhosts.add(ghost);

    if (typeof ghost.animate === 'function') {
      const popAnim = ghost.animate(
        [
          { opacity: 0, transform: `${from} scale(.8)` },
          { opacity: 1, transform: from },
        ],
        { duration: Math.max(0, 180 * spd) },
      );
      activeAnims.add(popAnim);
      popAnim.finished.finally(() => activeAnims.delete(popAnim));
    }

    await wait(160 * spd);
    if (!alive()) {
      activeGhosts.delete(ghost);
      ghost.remove();
      return;
    }

    const dragMs = Math.max(0, 560 * spd);
    let dragFinished: Promise<unknown> = Promise.resolve();
    if (typeof ghost.animate === 'function') {
      const dragAnim = ghost.animate([{ transform: from }, { transform: to }], {
        duration: dragMs,
        easing: 'cubic-bezier(.45,.05,.25,1)',
        fill: 'forwards',
      });
      activeAnims.add(dragAnim);
      dragFinished = dragAnim.finished.then(
        () => activeAnims.delete(dragAnim),
        () => activeAnims.delete(dragAnim),
      );
    } else {
      ghost.style.transform = to;
    }

    void moveTo(cursor, cx, cy, dragMs);
    await dragFinished;

    if (!alive()) {
      activeGhosts.delete(ghost);
      ghost.remove();
      return;
    }

    if (typeof ghost.animate === 'function') {
      const outAnim = ghost.animate(
        [
          { opacity: 1, transform: to },
          { opacity: 0, transform: `${to} scale(.6)` },
        ],
        { duration: Math.max(0, 200 * spd), fill: 'forwards' },
      );
      activeAnims.add(outAnim);
      outAnim.finished.finally(() => {
        activeAnims.delete(outAnim);
        activeGhosts.delete(ghost);
        ghost.remove();
      });
    } else {
      activeGhosts.delete(ghost);
      ghost.remove();
    }

    opts.onLog?.(`placed ${name}`);
    showSwatch(board, cx, cy, spd);
  }

  const ox = r.w > 0 ? (((cx - r.x) / r.w) * 100).toFixed(1) : '50.0';
  const oy = r.h > 0 ? (((cy - r.y) / r.h) * 100).toFixed(1) : '45.0';
  board.classList.add('placed');

  if (typeof img.animate === 'function') {
    const revealAnim = img.animate(
      [
        { clipPath: `circle(0% at ${ox}% ${oy}%)`, transform: 'scale(1.05)', opacity: 1 },
        { clipPath: `circle(75% at ${ox}% ${oy}%)`, transform: 'scale(1)', opacity: 1 },
      ],
      {
        duration: Math.max(0, (cursor ? 720 : 560) * spd),
        easing: 'cubic-bezier(.33,1,.68,1)',
      },
    );
    activeAnims.add(revealAnim);
    revealAnim.finished.finally(() => activeAnims.delete(revealAnim));
  }

  await wait((cursor ? 380 : 120) * spd);
}

/**
 * The eyedropper: as an image lands in a project's frame, a small chip next
 * to the drop shows the colour sampled from it (the board's real --p).
 */
function showSwatch(board: HTMLElement, x: number, y: number, spd: number): void {
  const host = board.closest<HTMLElement>('.has-p');
  const layer = document.getElementById('cursors');
  if (!host || !layer || sampled.has(host)) return;
  const hex = getComputedStyle(host).getPropertyValue('--p').trim().toUpperCase();
  if (!/^#[0-9A-F]{6}$/.test(hex)) return;
  sampled.add(host);

  const chip = document.createElement('div');
  chip.className = 'chip swatch';
  const sw = document.createElement('i');
  sw.style.background = hex;
  chip.append(sw, hex);
  const at = `translate(${x + 18}px,${y - 34}px)`;
  chip.style.transform = at;
  layer.appendChild(chip);
  activeChips.add(chip);
  if (typeof chip.animate === 'function') {
    chip.animate([{ transform: `${at} scale(0.92)` }, { transform: at }], {
      duration: Math.max(1, 240 * spd),
      easing: 'linear(0, 0.36 10%, 0.78 24%, 1.03 44%, 1.01 66%, 1)',
    });
  }

  const fadeId = window.setTimeout(() => {
    timers.delete(fadeId);
    chip.style.opacity = '0';
    const removeId = window.setTimeout(() => {
      timers.delete(removeId);
      activeChips.delete(chip);
      chip.remove();
    }, Math.max(0, 320 * spd));
    timers.add(removeId);
  }, Math.max(0, 950 * spd));
  timers.add(fadeId);
}

export function cancelImages(): void {
  imageGen++;
  sampled = new WeakSet();

  timers.forEach((id) => window.clearTimeout(id));
  timers.clear();

  activeAnims.forEach((a) => a.cancel());
  activeAnims.clear();

  activeGhosts.forEach((g) => g.remove());
  activeGhosts.clear();

  activeChips.forEach((c) => c.remove());
  activeChips.clear();

  document.querySelectorAll('.ghost').forEach((g) => g.remove());
}

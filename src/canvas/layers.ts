import { cursorInk, type Cursor } from './cursors';
import { speedFactor } from './ease';
import { styleName } from './gate';

interface ActiveLayer {
  layer: HTMLElement;
  restore: () => void;
}

interface TrackedBox {
  box: HTMLDivElement;
  target: HTMLElement;
  pill: HTMLSpanElement;
  caret: HTMLElement;
  /** In edit mode (typing, until its style is applied) the caret shows. */
  editing: boolean;
}

let layerGen = 0;
let currentSpeed = 1;
let boxRaf = 0;

const activeLayers = new Map<HTMLElement, ActiveLayer>();
const boxes = new Map<HTMLElement, TrackedBox>();
const fadingBoxes = new Set<HTMLDivElement>();
const activeChips = new Set<HTMLDivElement>();
const timers = new Set<number>();

export function setLayerSpeed(speed: number): void {
  currentSpeed = speed;
}

function getSpeed(): number {
  if (typeof window !== 'undefined' && currentSpeed === 1) {
    return speedFactor(window.location.search);
  }
  return currentSpeed;
}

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

function textNodes(root: Node): Text[] {
  const out: Text[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    out.push(walker.currentNode as Text);
  }
  return out;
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

/**
 * Where the text caret goes: right after the last typed character, on the last
 * line, as tall as that line's glyph box. Uses the last client rect of a
 * collapsed range at the end of the last non-empty text node; if that range
 * sits at a line break (no rect, or a zero-height one) it falls back to the
 * last character's own rect. With no text yet, a zero-width space is measured
 * where the first character will land, so the caret has the line's real size
 * from its first frame instead of a default.
 */
function caretRect(target: HTMLElement): DOMRect | null {
  const nodes = textNodes(target);
  let last: Text | null = null;
  for (let i = nodes.length - 1; i >= 0; i--) {
    if (nodes[i].data.length > 0) {
      last = nodes[i];
      break;
    }
  }
  const rg = document.createRange();
  if (last) {
    const len = last.data.length;
    rg.setStart(last, len);
    rg.collapse(true);
    const rects = rg.getClientRects();
    const end = rects[rects.length - 1];
    if (end && end.height > 0) return new DOMRect(end.right, end.top, 0, end.height);
    rg.setStart(last, len - 1);
    rg.setEnd(last, len);
    const chars = rg.getClientRects();
    const ch = chars[chars.length - 1];
    if (ch && ch.height > 0) return new DOMRect(ch.right, ch.top, 0, ch.height);
    return null;
  }
  const probe = document.createTextNode('\u200b');
  const first = nodes[0];
  if (first?.parentNode) first.parentNode.insertBefore(probe, first);
  else target.appendChild(probe);
  rg.setStart(probe, probe.data.length);
  rg.collapse(true);
  const rects = rg.getClientRects();
  const at = rects[rects.length - 1];
  probe.remove();
  return at && at.height > 0 ? new DOMRect(at.right, at.top, 0, at.height) : null;
}

function measureTarget(
  target: HTMLElement,
  editing: boolean,
): {
  r: DOMRect;
  caret: { x: number; y: number; h: number } | null;
} {
  const rg = document.createRange();
  rg.selectNodeContents(target);
  let r = rg.getBoundingClientRect();
  if (!r.width || !r.height) {
    const er = target.getBoundingClientRect();
    const cs = getComputedStyle(target);
    r = new DOMRect(
      er.left + parseFloat(cs.paddingLeft),
      er.top + parseFloat(cs.paddingTop),
      2,
      parseFloat(cs.lineHeight) || 22,
    );
  }

  let caret: { x: number; y: number; h: number } | null = null;
  if (editing) {
    const c = caretRect(target);
    if (c) {
      caret = { x: c.x, y: c.y + c.height * 0.08, h: c.height * 0.84 };
    } else {
      // Nothing measurable: start of the content box, one line tall.
      caret = { x: r.left, y: r.top, h: r.height };
    }
  }

  return { r, caret };
}

/** Snap a CSS pixel value to the device pixel grid so the 1px outline stays crisp. */
function snap(v: number): number {
  const dpr = window.devicePixelRatio || 1;
  return Math.round(v * dpr) / dpr;
}

/**
 * One source of truth per frame: the box itself is moved and sized from the
 * measured text rect, its border is the outline, and the handles/pill are
 * placed from the same w/h (CSS --w/--h) in the same frame, so they can never
 * drift apart. The box lives in the out-of-flow #cursors overlay and only its
 * size changes by layout; every moving piece moves by transform (no CLS).
 */
type BoxMeasure = ReturnType<typeof measureTarget>;

function positionBox(entry: TrackedBox): void {
  writeBox(entry, measureTarget(entry.target, entry.editing));
}

/** Write-only: applies a measurement to the box without reading layout. */
function writeBox(entry: TrackedBox, m: BoxMeasure): void {
  const { box, pill, caret } = entry;
  const { r } = m;

  const left = snap(r.left + window.scrollX - 3);
  const top = snap(r.top + window.scrollY - 2);
  const w = Math.max(snap(r.right + window.scrollX + 3) - left, 2);
  const h = Math.max(snap(r.bottom + window.scrollY + 2) - top, 2);

  box.style.transform = `translate(${left}px,${top}px)`;
  box.style.width = `${w}px`;
  box.style.height = `${h}px`;
  box.style.setProperty('--w', `${w}px`);
  box.style.setProperty('--h', `${h}px`);

  if (box.classList.contains('dims')) {
    pill.textContent = `${Math.round(r.width)} × ${Math.round(r.height)}`;
  }

  if (m.caret) {
    // Children are laid out from the padding box, 1px inside the border.
    const cx = snap(m.caret.x + window.scrollX) - left - 1;
    const cy = snap(m.caret.y + window.scrollY) - top - 1;
    caret.style.height = `${snap(Math.max(2, m.caret.h))}px`;
    caret.style.transform = `translate(${cx}px,${cy}px)`;
    // visibility, not opacity: the blink animation owns opacity and would
    // override an inline value, leaving the caret stranded once editing ends.
    caret.style.visibility = 'visible';
  } else {
    caret.style.visibility = 'hidden';
  }
}

/**
 * Re-measure one element's box right now. Called in the same task as a text
 * change so the outline is correct before the next paint (the per-frame loop
 * may already have run this frame, which would leave it one character behind).
 */
function syncBox(el: HTMLElement): void {
  const entry = boxes.get(el);
  if (entry && entry.target.isConnected) positionBox(entry);
}

function loopBoxes(): void {
  if (boxRaf) return;
  const step = (): void => {
    // Read every box first, then write every box: one forced layout per frame
    // instead of a read/write pair per box.
    const measured: [TrackedBox, BoxMeasure][] = [];
    boxes.forEach((entry) => {
      if (entry.target.isConnected) {
        measured.push([entry, measureTarget(entry.target, entry.editing)]);
      }
    });
    for (const [entry, m] of measured) writeBox(entry, m);
    boxRaf = boxes.size ? requestAnimationFrame(step) : 0;
  };
  boxRaf = requestAnimationFrame(step);
}

function boxOn(el: HTMLElement, target: HTMLElement, dims: boolean): void {
  const cursorsLayer = document.getElementById('cursors');
  if (!cursorsLayer) return;
  if (boxes.has(el)) {
    boxOff(el, true);
  }
  const box = document.createElement('div');
  box.className = dims ? 'tbox dims' : 'tbox';
  box.innerHTML =
    '<i></i><i></i><i></i><i></i><span></span><b class="caret"></b>';

  const pill = box.querySelector<HTMLSpanElement>('span')!;
  const caret = box.querySelector<HTMLElement>('b.caret')!;

  const entry: TrackedBox = { box, target, pill, caret, editing: true };
  positionBox(entry);
  cursorsLayer.appendChild(box);
  boxes.set(el, entry);
  loopBoxes();
}

function boxOff(el: HTMLElement, immediate = false): void {
  const entry = boxes.get(el);
  if (!entry) return;
  boxes.delete(el);
  if (immediate) {
    entry.box.remove();
    return;
  }
  entry.box.style.opacity = '0';
  fadingBoxes.add(entry.box);
  const id = window.setTimeout(() => {
    timers.delete(id);
    fadingBoxes.delete(entry.box);
    entry.box.remove();
  }, Math.max(0, 320 * getSpeed()));
  timers.add(id);
}

function showChip(el: HTMLElement, cursor: Cursor | undefined, text: string): void {
  const cursorsLayer = document.getElementById('cursors');
  if (!cursorsLayer) return;
  const r = docRect(el);
  const d = document.createElement('div');
  d.className = 'chip';
  d.textContent = text;
  if (cursor) {
    d.style.background = cursor.color;
    d.style.color = cursorInk(cursor.name);
  }
  d.style.transform = `translate(${r.x}px,${Math.max(0, r.y - 30)}px)`;
  cursorsLayer.appendChild(d);
  activeChips.add(d);

  const spd = getSpeed();
  const fadeId = window.setTimeout(() => {
    timers.delete(fadeId);
    d.style.opacity = '0';
    const removeId = window.setTimeout(() => {
      timers.delete(removeId);
      activeChips.delete(d);
      d.remove();
    }, Math.max(0, 400 * spd));
    timers.add(removeId);
  }, Math.max(0, 1300 * spd));
  timers.add(fadeId);
}

export async function typeLayer(
  el: HTMLElement,
  ms: number,
  opts: { dims: boolean },
): Promise<void> {
  const gen = layerGen;
  const existing = activeLayers.get(el);
  if (existing) existing.restore();

  el.classList.add('on');
  const cs = getComputedStyle(el);
  const targetColor = cs.color;
  const fontSize = parseFloat(cs.fontSize) || 15;
  const lineH = parseFloat(cs.lineHeight) || fontSize * 1.4;
  const rect = el.getBoundingClientRect();
  const isInlineHost =
    cs.display === 'inline' || (el.matches('a:not(.big), span') && rect.height <= lineH * 1.6);

  // A custom element, not a <span>: page rules such as `.work figcaption span`
  // (text-align: right) or `.now li span:last-child` would otherwise match the
  // overlay itself and type the text somewhere other than where it lands.
  const layer = document.createElement('fh-layer');
  // Right-aligned one-line labels grow leftwards from their right edge: the raw
  // type is wider than the final label, and would otherwise spill to the right.
  const alignEnd =
    cs.textAlign === 'right' || (cs.textAlign === 'end' && cs.direction === 'ltr');
  layer.className = isInlineHost
    ? `layer notr raw typing nowrap${alignEnd ? ' end' : ''}`
    : 'layer notr raw typing';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.color = targetColor;

  for (const child of Array.from(el.childNodes)) {
    if (child instanceof HTMLElement && child.classList.contains('layer')) continue;
    layer.appendChild(child.cloneNode(true));
  }

  const nodes = textNodes(layer);
  const full = nodes.map((n) => n.data);
  const totalLen = full.join('').length;
  nodes.forEach((n) => {
    n.data = '';
  });

  const restore = (): void => {
    activeLayers.delete(el);
    layer.remove();
    el.classList.remove('layered');
    boxOff(el, false);
  };

  activeLayers.set(el, { layer, restore });
  el.classList.add('layered');
  el.appendChild(layer);
  void layer.offsetWidth;
  layer.classList.remove('notr');
  boxOn(el, layer, opts.dims);

  const duration = Math.max(1, ms);
  const start = performance.now();

  await new Promise<void>((resolve) => {
    function frame(): void {
      if (gen !== layerGen || !activeLayers.has(el)) {
        resolve();
        return;
      }
      const p = Math.min(1, (performance.now() - start) / duration);
      const k = Math.round(p * totalLen);
      let left = k;
      let changed = false;
      for (let i = 0; i < nodes.length; i++) {
        const chunk = full[i];
        const next = chunk.slice(0, Math.max(0, left));
        if (nodes[i].data !== next) {
          nodes[i].data = next;
          changed = true;
        }
        left -= chunk.length;
      }
      if (k < totalLen && p < 1) {
        if (changed) syncBox(el);
        requestAnimationFrame(frame);
      } else {
        for (let i = 0; i < nodes.length; i++) {
          if (nodes[i].data !== full[i]) nodes[i].data = full[i];
        }
        syncBox(el);
        resolve();
      }
    }
    requestAnimationFrame(frame);
  });

  if (gen === layerGen && activeLayers.has(el)) {
    layer.classList.remove('typing');
    syncBox(el);
  }
}

export async function styleLayers(
  els: HTMLElement[],
  cursor?: Cursor,
  chip = false,
): Promise<void> {
  const gen = layerGen;
  const spd = getSpeed();
  const entries = els
    .map((el) => ({ el, rec: activeLayers.get(el) }))
    .filter((item): item is { el: HTMLElement; rec: ActiveLayer } => Boolean(item.rec));

  if (!entries.length) return;

  // Step 1: font swap (Times -> Geist). font-family cannot transition, so the text
  // width jumps now: re-measure in this task or the box paints one frame late.
  // Applying a style ends edit mode, as in Figma: the caret goes, the box stays.
  entries.forEach(({ el, rec }) => {
    const entry = boxes.get(el);
    if (entry) entry.editing = false;
    rec.layer.classList.add('raw2');
    syncBox(el);
  });
  await wait(220 * spd);
  if (gen !== layerGen) return;

  // Step 2: optional style chip on the lead element (real element holds final typography)
  if (chip && entries[0]) {
    const lead = entries[0].el;
    const cs = getComputedStyle(lead);
    const label = styleName(parseFloat(cs.fontSize), Number(cs.fontWeight) || 400);
    showChip(lead, cursor, label);
  }

  // Step 3: animate size, weight, tracking, colour to final style (the rAF box loop tracks the transition)
  entries.forEach(({ rec }) => rec.layer.classList.remove('raw', 'raw2'));
  await wait(480 * spd);
  if (gen !== layerGen) return;

  entries.forEach(({ rec }) => rec.restore());
}

export function finishLayers(): void {
  layerGen++;

  if (boxRaf) {
    cancelAnimationFrame(boxRaf);
    boxRaf = 0;
  }

  timers.forEach((id) => window.clearTimeout(id));
  timers.clear();

  activeLayers.forEach(({ layer }, el) => {
    layer.remove();
    el.classList.remove('layered');
  });
  activeLayers.clear();

  boxes.forEach(({ box }) => box.remove());
  boxes.clear();

  fadingBoxes.forEach((box) => box.remove());
  fadingBoxes.clear();

  activeChips.forEach((chip) => chip.remove());
  activeChips.clear();

  document.querySelectorAll('.layer, .tbox, .chip').forEach((n) => n.remove());
  document
    .querySelectorAll('.layered, .raw, .raw2, .typing, .notr')
    .forEach((n) => n.classList.remove('layered', 'raw', 'raw2', 'typing', 'notr'));
}

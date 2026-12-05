import {
  CURSOR_SPECS,
  createCursors,
  cursorInk,
  moveTo,
  place,
  show,
  type Cursor,
  type CursorName,
} from './cursors';
import { clamp, easeOutCubic, speedFactor } from './ease';
import { shouldBuild } from './gate';
import { cancelImages, placeImage } from './images';
import { finishLayers, setLayerSpeed, styleLayers, typeLayer } from './layers';
import { drawNoodles } from './noodles';

export type BuildEvent = 'hero-done' | 'section-done' | 'done';

export interface CanvasState {
  state: 'idle' | 'building' | 'done';
  touring: boolean;
  built: number;
  total: number;
}

declare global {
  interface Window {
    __canvas?: CanvasState;
  }
}

export interface TourHooks {
  follow: (el: HTMLElement) => Promise<void>;
  stopTour: () => void;
  isTouring: () => boolean;
}

const TXT_SELECTOR = 'h1,h2,h3,p,li,b,dt,dd,a,span';

let run = 0;
let done = 0;
let total = 0;
let t0 = 0;
let currentSpeed = 1;
let activeSectionCount = 0;
let idleTimer = 0;
let controlsBound = false;

let cursors: Record<CursorName, Cursor> | null = null;
let io: IntersectionObserver | null = null;
let tourHooks: TourHooks | null = null;

export function registerTour(hooks: TourHooks): void {
  tourHooks = hooks;
}

function followEl(el: HTMLElement): Promise<void> {
  return tourHooks ? tourHooks.follow(el) : Promise.resolve();
}

function stopActiveTour(): void {
  tourHooks?.stopTour();
}

function isTourActive(): boolean {
  return tourHooks ? tourHooks.isTouring() : Boolean(window.__canvas?.touring);
}

const listeners = new Set<(e: BuildEvent) => void>();
const timers = new Set<number>();
const activeBoardAnims = new Set<Animation>();

function isReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function emit(event: BuildEvent): void {
  listeners.forEach((cb) => cb(event));
}

export function onBuildEvent(cb: (e: BuildEvent) => void): void {
  listeners.add(cb);
}

function updateCanvasState(state: CanvasState['state']): void {
  window.__canvas = {
    state,
    touring: window.__canvas?.touring ?? false,
    built: done,
    total,
  };
}

function getSections(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('main > section'));
}

function getBoards(scope: ParentNode = document): HTMLElement[] {
  return Array.from(scope.querySelectorAll<HTMLElement>('.board'));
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

function alive(id: number): boolean {
  return id === run;
}

function ensureCursors(): Record<CursorName, Cursor> | null {
  if (cursors) return cursors;
  const layer = document.getElementById('cursors');
  if (!layer) return null;
  cursors = createCursors(layer);
  return cursors;
}

function populateDots(): void {
  const dots = document.getElementById('dots');
  if (!dots || dots.children.length > 0) return;
  dots.innerHTML = CURSOR_SPECS.map(([, color]) => `<i style="background:${color}"></i>`).join('');
}

function markSkeletons(): void {
  const main = document.querySelector('main');
  if (!main) return;
  main.querySelectorAll<HTMLElement>(TXT_SELECTOR).forEach((el) => {
    if (
      el.closest('.tag,.sel,.dim,.layer') ||
      el.classList.contains('board') ||
      el.parentElement?.closest('.sk')
    ) {
      return;
    }
    if (!el.textContent?.trim()) return;
    // A text link is one layer even when it holds an arrow span.
    if (el.matches('h1,h2,h3,p,dt,dd,a.ul') || !el.querySelector(TXT_SELECTOR)) {
      el.classList.add('sk');
    }
  });
}

function tick(n = 1): void {
  done = Math.min(total, done + n);
  const count = document.getElementById('count');
  if (count) {
    count.innerHTML = `<span class="w">Built </span><b>${done}</b> / ${total}<span class="w"> layers</span>`;
  }
  const prog = document.getElementById('prog');
  if (prog) {
    const pct = total > 0 ? (done / total) * 100 : 100;
    prog.style.width = `${pct}%`;
  }
  if (window.__canvas) {
    window.__canvas.built = done;
    window.__canvas.total = total;
  }
}

interface LogEntry {
  time: string;
  color: string;
  ink: string;
  name: string;
  msg: string;
}

const logEntries: LogEntry[] = [];

function makeLogRow(entry?: LogEntry): HTMLLIElement {
  const li = document.createElement('li');
  if (!entry) {
    li.style.visibility = 'hidden';
    return li;
  }
  const time = document.createElement('time');
  time.textContent = entry.time;
  const who = document.createElement('span');
  who.className = 'who';
  who.style.background = entry.color;
  who.style.color = entry.ink;
  who.textContent = entry.name;
  const text = document.createElement('span');
  text.textContent = entry.msg;
  li.append(time, who, text);
  return li;
}

function renderLog(): void {
  const ol = document.getElementById('logrows');
  if (!ol) return;
  const rows: HTMLLIElement[] = [];
  for (let i = 0; i < 4; i++) {
    rows.push(makeLogRow(logEntries[i]));
  }
  ol.replaceChildren(...rows);
}

/** Elapsed build time as mm:ss.s (e.g. 03:31.8). */
export function logTime(ms: number): string {
  const tenths = Math.max(0, Math.round(ms / 100));
  const min = Math.floor(tenths / 600);
  const sec = (tenths % 600) / 10;
  return `${String(min).padStart(2, '0')}:${sec.toFixed(1).padStart(4, '0')}`;
}

function log(c: Cursor | null, msg: string): void {
  if (!c) return;
  logEntries.push({
    time: logTime(performance.now() - t0),
    color: c.color,
    ink: cursorInk(c.name),
    name: c.name,
    msg,
  });
  while (logEntries.length > 4) {
    logEntries.shift();
  }
  renderLog();
}

function park(c: Cursor | null, ms = 900): void {
  if (!c) return;
  const id = window.setTimeout(() => {
    timers.delete(id);
    if (!c.busy) show(c, false);
  }, Math.max(0, ms * currentSpeed));
  timers.add(id);
}

function fill(sec: HTMLElement): void {
  sec.classList.remove('lofi');
  sec.classList.add('filled');
  sec.dataset.built = '1';
}

let idleWanted = false;
let idleBound = false;
let lastVisitorMove = -Infinity;
/** The idle cursor holds still while the visitor's own pointer is moving. */
const VISITOR_STILL_MS = 5000;

function stopIdle(): void {
  idleWanted = false;
  if (idleTimer) {
    window.clearTimeout(idleTimer);
    idleTimer = 0;
  }
  cursors?.Fatma.el.classList.remove('idle');
}

function bindIdleListeners(): void {
  if (idleBound) return;
  idleBound = true;
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'touch') lastVisitorMove = performance.now();
    },
    { passive: true },
  );
  // A hidden tab sleeps; the cursor picks up again when the visitor is back.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      window.clearTimeout(idleTimer);
      idleTimer = 0;
    } else if (idleWanted && !idleTimer) {
      idleTimer = window.setTimeout(idleHop, 1200);
    }
  });
}

/**
 * After the build, Fatma's cursor drifts politely between frames: softer
 * (.cur.idle), paused while the visitor moves their own pointer, in Design
 * mode, during a tour, and while the tab is hidden.
 */
function startIdle(): void {
  stopIdle();
  if (isReducedMotion()) return;
  const c = ensureCursors();
  if (!c) return;
  bindIdleListeners();
  idleWanted = true;
  c.Fatma.el.classList.add('idle');
  idleHop();
}

function idleHop(): void {
  idleTimer = 0;
  if (!idleWanted || document.hidden || !cursors) return;
  const me = cursors.Fatma;
  const root = document.documentElement.classList;
  const sinceMove = performance.now() - lastVisitorMove;
  const still = sinceMove >= VISITOR_STILL_MS;
  if (still && !me.busy && !root.contains('building') && !root.contains('design') && !isTourActive()) {
    const stops = Array.from(document.querySelectorAll<HTMLElement>('[data-stop]'))
      .map((el) => docRect(el))
      .filter(
        (r) => r.y + r.h > window.scrollY + 80 && r.y < window.scrollY + window.innerHeight - 120,
      );
    if (stops.length > 0) {
      const r = stops[Math.floor(Math.random() * stops.length)];
      const x = r.x + r.w * (0.2 + Math.random() * 0.6);
      const y =
        Math.max(r.y, window.scrollY + 90) +
        Math.min(r.h, window.innerHeight * 0.6) * (0.2 + Math.random() * 0.6);
      void moveTo(me, x, y, 1500 + Math.random() * 400);
    }
  }
  const next = still ? 2800 + Math.random() * 1800 : VISITOR_STILL_MS - sinceMove + 100;
  idleTimer = window.setTimeout(idleHop, next);
}

const tagTyping = new Map<HTMLElement, Promise<void>>();

/**
 * The frame label above a board is typed as the frame is drawn (fast path, no
 * dims pill), so it never pops in. It runs alongside the drawing; sections
 * wait for their labels with settleTags() before they count as filled.
 */
function typeTag(board: HTMLElement): void {
  const tag = board.querySelector<HTMLElement>(':scope > .tag');
  const len = tag?.textContent?.trim().length ?? 0;
  if (!tag || !len) return;
  const id = run;
  // Only the run that typed the label may style it: after Replay, an old run's
  // promise must not style or remove the new run's overlay.
  const p = typeLayer(tag, clamp(len * 7, 180, 460) * currentSpeed, { dims: false })
    .then(() => (alive(id) ? styleLayers([tag]) : undefined))
    .finally(() => {
      if (tagTyping.get(board) === p) tagTyping.delete(board);
    });
  tagTyping.set(board, p);
}

function settleTags(scope: ParentNode): Promise<unknown> {
  return Promise.all(getBoards(scope).map((b) => tagTyping.get(b)));
}

async function drawBoard(
  board: HTMLElement,
  cursor: Cursor | null,
  baseDuration: number,
  id: number,
): Promise<void> {
  const face = board.querySelector<HTMLElement>('.face');
  if (!face || !alive(id)) return;

  if (cursor) {
    await followEl(face);
    if (!alive(id)) return;
  }

  const r = docRect(face);
  const d = Math.max(1, baseDuration * currentSpeed);

  if (cursor) {
    await moveTo(cursor, r.x - 2, r.y - 2, 380 * currentSpeed);
    if (!alive(id)) return;
  }

  board.classList.remove('unbuilt');
  board.classList.add('drawing');
  typeTag(board);

  const pill = document.createElement('span');
  pill.className = 'dim live';
  pill.setAttribute('aria-hidden', 'true');
  board.appendChild(pill);

  let finishAnim: Promise<unknown> = Promise.resolve();
  if (typeof face.animate === 'function') {
    const anim = face.animate(
      [{ clipPath: 'inset(0 100% 100% 0)' }, { clipPath: 'inset(0 0% 0% 0)' }],
      { duration: d, easing: 'cubic-bezier(.33,1,.68,1)' },
    );
    activeBoardAnims.add(anim);
    finishAnim = anim.finished.then(
      () => activeBoardAnims.delete(anim),
      () => activeBoardAnims.delete(anim),
    );
  }

  if (cursor) {
    void moveTo(cursor, r.x + r.w - 6, r.y + r.h - 6, d);
  }

  const start = performance.now();
  const updatePill = (): void => {
    if (!alive(id) || !pill.isConnected) return;
    const p = Math.min(1, (performance.now() - start) / d);
    const e = easeOutCubic(p);
    pill.textContent = `${Math.round(r.w * e)} × ${Math.round(r.h * e)}`;
    if (p < 1) requestAnimationFrame(updatePill);
  };
  updatePill();

  await finishAnim;
  if (!alive(id)) {
    board.classList.remove('drawing');
    pill.remove();
    return;
  }

  const clearId = window.setTimeout(() => {
    timers.delete(clearId);
    board.classList.remove('drawing');
    pill.remove();
  }, Math.max(0, 380 * currentSpeed));
  timers.add(clearId);

  tick();
}

async function writeText(
  scope: HTMLElement,
  cursor: Cursor | null,
  id: number,
  opts: { heads?: string; fast?: number } = {},
): Promise<void> {
  const { heads = '.cap p,.big,.bio,h1', fast = 1 } = opts;
  if (cursor) {
    await followEl(scope);
    if (!alive(id)) return;
  }
  const sk = Array.from(scope.querySelectorAll<HTMLElement>('.sk')).filter(
    (e) => !e.classList.contains('on') && !e.closest('.on'),
  );
  const headEls = heads === 'none' ? [] : sk.filter((e) => e.matches(heads));
  const restEls = sk.filter((e) => !headEls.includes(e));

  const headsP = (async () => {
    for (const h of headEls) {
      if (!alive(id)) return;
      const r = docRect(h);
      if (cursor) {
        void moveTo(
          cursor,
          r.x + Math.min(r.w, 480) * 0.5,
          r.y + r.h + 6,
          320 * currentSpeed,
        );
      }
      const text = h.textContent?.trim() ?? '';
      log(cursor, `typed “${text.slice(0, 22)}…”`);
      await typeLayer(h, clamp(text.length * 9 * fast, 380, 760) * currentSpeed, { dims: true });
      if (!alive(id)) return;
      await styleLayers([h], cursor ?? undefined, true);
    }
  })();

  const restP = (async () => {
    if (!restEls.length) return;
    if (headEls.length) {
      await wait(260 * currentSpeed);
      if (!alive(id)) return;
    }
    await Promise.all(
      restEls.map((el, i) =>
        wait(Math.min(i * 28, 420) * currentSpeed).then(() => {
          if (!alive(id)) return;
          const len = el.textContent?.length ?? 0;
          return typeLayer(el, clamp(len * 7 * fast, 180, 460) * currentSpeed, { dims: false });
        }),
      ),
    );
    if (!alive(id)) return;
    log(cursor, 'applied the text styles');
    await styleLayers(restEls, cursor ?? undefined, false);
  })();

  await Promise.all([headsP, restP]);
}

/** Runs fn after ms unless the build is reset first (prepare/finishBuild clear timers). */
function later(ms: number, fn: () => void): void {
  const tid = window.setTimeout(() => {
    timers.delete(tid);
    fn();
  }, Math.max(0, ms));
  timers.add(tid);
}

/**
 * Wireframe to hi-fi: UI clicks the Intro's top edge, a fill-style chip
 * names Fatma's ultramarine, and html.wire comes off so the hero aura, the
 * Intro's top edge, the client dots and the CTA bloom in (opacity only).
 */
async function bloomColour(c: Cursor, intro: HTMLElement, id: number): Promise<void> {
  const root = document.documentElement;
  const face = intro.querySelector<HTMLElement>('.face');
  const layer = document.getElementById('cursors');
  if (!face || !layer) {
    root.classList.remove('wire');
    return;
  }
  const r = docRect(face);
  const x = r.x + r.w - Math.min(72, r.w * 0.2);
  const y = r.y + 14;
  c.busy = true;
  await moveTo(c, x, y, 520 * currentSpeed);
  if (!alive(id)) return;

  const arrow = c.el.querySelector('svg');
  if (arrow && typeof arrow.animate === 'function') {
    arrow.animate([{ transform: 'scale(1)' }, { transform: 'scale(0.86)' }, { transform: 'scale(1)' }], {
      duration: Math.max(1, 160 * currentSpeed),
      easing: 'ease-out',
    });
  }

  const chip = document.createElement('div');
  chip.className = 'chip fill';
  chip.style.background = c.color;
  chip.style.color = cursorInk(c.name);
  const sw = document.createElement('i');
  sw.style.background = '#3346F0';
  chip.append(sw, 'Fill · #3346F0 Ultramarine');
  // To the left of the cursor, so it stays over the board.
  chip.style.transform = `translate(${x - 10}px,${y + 8}px) translateX(-100%)`;
  layer.appendChild(chip);

  log(c, 'applied the colour styles');
  root.classList.remove('wire');

  later(1100 * currentSpeed, () => {
    chip.style.opacity = '0';
    later(380 * currentSpeed, () => chip.remove());
  });
  await wait(260 * currentSpeed);
  if (!alive(id)) return;
  c.busy = false;
  park(c, 700);
}

async function buildHero(id: number): Promise<void> {
  const hero = document.querySelector<HTMLElement>('.hero');
  const intro = document.querySelector<HTMLElement>('.intro');
  const now = document.querySelector<HTMLElement>('.now');
  const c = ensureCursors();
  if (!hero || !intro || !now || !c) return;

  const me = c.Fatma;
  const wf = c.Wireframe;
  const rs = c.Research;
  const ui = c.UI;
  const mo = c.Motion;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  place(wf, vw * 0.15, vh * 0.9);
  place(rs, Math.min(vw * 0.9, vw - 80), vh * 0.85);
  place(me, vw * 0.5, vh * 0.95);
  place(ui, Math.min(vw * 0.95, vw - 52), vh * 0.3);
  place(mo, vw * 0.05, vh * 0.4);
  Object.values(c).forEach((cur) => {
    cur.busy = true;
  });

  await wait(250 * currentSpeed);
  if (!alive(id)) return;

  log(wf, 'drew the Intro frame');
  const nowP = (async () => {
    await wait(160 * currentSpeed);
    if (!alive(id)) return;
    log(rs, 'drew the Currently frame');
    await drawBoard(now, rs, 620, id);
  })();
  await drawBoard(intro, wf, 700, id);
  await nowP;
  if (!alive(id)) return;

  wf.busy = false;
  rs.busy = false;
  park(wf, 300);
  park(rs, 300);

  const h1 = intro.querySelector<HTMLElement>('h1');
  if (!h1) return;
  const hr = docRect(h1);
  log(me, 'is typing the headline');
  await moveTo(me, hr.x + hr.w * 0.4, hr.y + hr.h + 8, 420 * currentSpeed);
  if (!alive(id)) return;

  const side = (async () => {
    await wait(300 * currentSpeed);
    if (!alive(id)) return;
    log(ui, 'is filling the Currently frame');
    await writeText(now, ui, id, { heads: '.role', fast: 0.8 });
    if (alive(id)) {
      now.classList.add('texted');
      tick();
      ui.busy = false;
      park(ui, 500);
    }
  })();

  const footEl = intro.querySelector<HTMLElement>('.foot');
  const foot = (async () => {
    if (!footEl) return;
    await wait(1500 * currentSpeed);
    if (!alive(id)) return;
    await writeText(footEl, mo, id, { heads: 'none' });
    if (alive(id)) {
      log(mo, 'linked the contact buttons');
      tick();
      mo.busy = false;
      park(mo, 500);
    }
  })();

  await typeLayer(h1, 1300 * currentSpeed, { dims: true });
  if (!alive(id)) return;
  log(me, 'set the headline in Geist Medium');
  await styleLayers([h1], me, true);
  if (!alive(id)) return;
  tick();

  await Promise.all([side, foot]);
  if (!alive(id)) return;

  await wait(200 * currentSpeed);
  if (!alive(id)) return;

  await settleTags(hero);
  if (!alive(id)) return;

  await bloomColour(ui, intro, id);
  if (!alive(id)) return;
  fill(hero);
  tick();

  await moveTo(me, hr.x + hr.w * 0.92, hr.y + hr.h * 0.4, 700 * currentSpeed);
  if (!alive(id)) return;

  Object.values(c).forEach((cur) => {
    cur.busy = false;
    if (cur !== me) park(cur, 200);
  });

  emit('hero-done');
}

export async function buildSection(sec: HTMLElement): Promise<void> {
  if (sec.dataset.started || sec.classList.contains('filled')) return;
  const id = run;
  const c = ensureCursors();
  if (!c) return;

  sec.dataset.started = '1';
  activeSectionCount++;

  const W = c.Wireframe;
  const U = c.UI;
  const T = c.Fatma;
  const M = c.Motion;
  const crew = [W, U, T];
  crew.forEach((cur) => {
    cur.busy = true;
  });

  const r0 = docRect(sec);
  crew.forEach((cur, i) => {
    if (cur.el.style.opacity !== '1') {
      place(cur, window.innerWidth * (0.25 + i * 0.25), Math.max(r0.y - 30, window.scrollY + 80));
    }
  });

  log(W, `started ${sec.dataset.name ?? 'section'}`);

  try {
    const cap = sec.querySelector<HTMLElement>('.cap');
    if (cap) {
      await writeText(cap, T, id);
      if (!alive(id)) return;
    }

    const small = Boolean(sec.querySelector('.more'));
    for (const b of getBoards(sec)) {
      await drawBoard(b, W, small ? 380 : 520, id);
      if (!alive(id)) return;

      if (b.classList.contains('media')) {
        const face = b.querySelector<HTMLElement>('.face');
        if (face) {
          await followEl(face);
          if (!alive(id)) return;
        }
        await placeImage(b, U, {
          speed: currentSpeed,
          isAlive: () => alive(id),
          onLog: (msg) => log(U, msg),
        });
        if (!alive(id)) return;
      }

      if (b.querySelector('.sk')) {
        await writeText(b, T, id);
        if (!alive(id)) return;
        b.classList.add('texted');
      }

      // A figure may hold several frames (Premium Card: app + website); its
      // caption is typed once, after the last of them.
      const fig = b.closest('figure');
      const lastInFig = !fig || getBoards(fig).at(-1) === b;
      const capt = lastInFig
        ? (fig?.querySelector<HTMLElement>(':scope > figcaption') ??
          b.closest('.pstep')?.querySelector<HTMLElement>('.step') ??
          null)
        : null;
      if (capt) {
        await writeText(capt, T, id);
        if (!alive(id)) return;
      }
    }

    if (sec.id === 'process') {
      const flow = document.getElementById('flow');
      const firstFace = flow?.querySelector<HTMLElement>('.board .face');
      if (flow && firstFace) {
        const f = firstFace.getBoundingClientRect();
        M.busy = true;
        await moveTo(
          M,
          f.right + window.scrollX,
          f.top + window.scrollY + f.height / 2,
          500 * currentSpeed,
        );
        if (!alive(id)) return;
        log(M, 'linked the flow with prototype arrows');
        drawNoodles(flow, true);
        await wait(700 * currentSpeed);
        if (!alive(id)) return;
      }
    }

    await settleTags(sec);
    if (!alive(id)) return;

    fill(sec);
    tick();
    emit('section-done');
  } finally {
    activeSectionCount = Math.max(0, activeSectionCount - 1);
    if (activeSectionCount === 0) {
      crew.concat(M).forEach((cur) => {
        cur.busy = false;
      });
      if (!isTourActive() && alive(id)) {
        [W, U, M].forEach((cur) => park(cur, 600));
      }
    }
  }

  if (alive(id) && getSections().every((s) => s.classList.contains('filled'))) {
    finishBuild();
  }
}

function disconnectObserver(): void {
  if (io) {
    io.disconnect();
    io = null;
  }
}

export function observeSections(): void {
  observeRemainingSections(run);
}

function observeRemainingSections(id: number): void {
  disconnectObserver();
  const sections = getSections();
  if (sections.length <= 1) {
    finishBuild();
    return;
  }

  io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (
          entry.isIntersecting &&
          alive(id) &&
          !isTourActive() &&
          document.documentElement.classList.contains('building')
        ) {
          const target = entry.target as HTMLElement;
          if (target !== sections[0]) {
            void buildSection(target);
          }
        }
      }
    },
    { threshold: 0, rootMargin: '0px 0px -30% 0px' },
  );

  sections.slice(1).forEach((s) => io?.observe(s));
}

function prepare(speed: number): void {
  stopIdle();
  tagTyping.clear();
  disconnectObserver();
  finishLayers();
  cancelImages();

  timers.forEach((id) => window.clearTimeout(id));
  timers.clear();
  activeBoardAnims.forEach((a) => a.cancel());
  activeBoardAnims.clear();
  activeSectionCount = 0;

  currentSpeed = speed;
  setLayerSpeed(speed);

  const root = document.documentElement;
  root.style.setProperty('--spd', String(speed));
  root.classList.add('building', 'wire');

  markSkeletons();
  populateDots();
  ensureCursors();

  const sections = getSections();
  const boards = getBoards();

  sections.forEach((s) => {
    s.classList.add('lofi');
    s.classList.remove('filled');
    delete s.dataset.built;
    delete s.dataset.started;
  });

  boards.forEach((b) => {
    b.classList.add('unbuilt');
    b.classList.remove('placed', 'texted', 'drawing');
  });

  document.querySelectorAll('.sk.on').forEach((e) => e.classList.remove('on'));

  total = boards.length + sections.length + 4;
  done = 0;
  updateCanvasState('building');
  tick(0);

  logEntries.length = 0;
  renderLog();
  t0 = performance.now();

  const skipBtn = document.getElementById('skip');
  const replayBtn = document.getElementById('replay');
  if (skipBtn) skipBtn.hidden = false;
  if (replayBtn) replayBtn.hidden = true;

  const noodles = document.getElementById('noodles');
  if (noodles) noodles.innerHTML = '';

  root.classList.remove('prebuild');
}

export function startBuild(opts: { speed: number }): void {
  run++;
  const id = run;
  prepare(opts.speed);

  void buildHero(id).then(async () => {
    if (!alive(id)) return;
    if (tourHooks) return;
    await wait(450 * currentSpeed);
    if (!alive(id)) return;
    observeRemainingSections(id);
  });
}

export function finishBuild(): void {
  run++;
  tagTyping.clear();
  disconnectObserver();
  finishLayers();
  cancelImages();

  timers.forEach((id) => window.clearTimeout(id));
  timers.clear();
  activeBoardAnims.forEach((a) => a.cancel());
  activeBoardAnims.clear();
  activeSectionCount = 0;

  const root = document.documentElement;
  root.classList.remove('prebuild', 'building', 'wire');
  root.style.removeProperty('--spd');

  const sections = getSections();
  sections.forEach((s) => {
    if (!s.classList.contains('filled')) fill(s);
    else s.classList.remove('lofi');
  });

  getBoards().forEach((b) => {
    b.classList.remove('unbuilt', 'drawing');
    b.classList.add('placed', 'texted');
  });

  document.querySelectorAll('.ghost, .dim.live, .tbox, .layer, .chip').forEach((el) => el.remove());

  if (total === 0) {
    total = getBoards().length + sections.length + 4;
  }
  done = total;
  updateCanvasState('done');
  tick(0);

  const flow = document.getElementById('flow');
  if (flow) drawNoodles(flow, false);

  const reduced = isReducedMotion();
  const skipBtn = document.getElementById('skip');
  const replayBtn = document.getElementById('replay');
  if (skipBtn) skipBtn.hidden = true;
  if (replayBtn) replayBtn.hidden = reduced;

  if (cursors) {
    Object.values(cursors).forEach((c) => {
      c.busy = false;
      if (reduced || c.name !== 'Fatma') {
        show(c, false);
      }
    });
  }

  try {
    sessionStorage.setItem('fh-built', '1');
  } catch {
    // Ignore storage failures.
  }

  emit('done');
  if (!reduced) {
    startIdle();
  }
}

function bindControls(): void {
  if (controlsBound) return;
  controlsBound = true;

  const skipBtn = document.getElementById('skip');
  skipBtn?.addEventListener('click', () => {
    stopActiveTour();
    finishBuild();
  });

  const replayBtn = document.getElementById('replay');
  replayBtn?.addEventListener('click', () => {
    stopActiveTour();
    try {
      sessionStorage.removeItem('fh-built');
    } catch {
      // Ignore storage failures.
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    startBuild({ speed: speedFactor(window.location.search) });
  });
}

export function initHomeBuild(): void {
  const root = document.documentElement;
  const isHome = root.dataset.canvasHome === 'true';
  if (!isHome) return;

  populateDots();
  bindControls();

  const reducedMotion = isReducedMotion();
  let built = false;
  try {
    built = sessionStorage.getItem('fh-built') === '1';
  } catch {
    built = false;
  }
  const force = new URLSearchParams(window.location.search).get('build') === 'force';

  const sections = getSections();
  total = getBoards().length + sections.length + 4;

  if (shouldBuild({ reducedMotion, built, force, isHome })) {
    startBuild({ speed: speedFactor(window.location.search) });
    return;
  }

  root.classList.remove('prebuild', 'building', 'wire');
  done = total;
  updateCanvasState('done');
  tick(0);

  const skipBtn = document.getElementById('skip');
  const replayBtn = document.getElementById('replay');
  if (skipBtn) skipBtn.hidden = true;
  if (replayBtn) replayBtn.hidden = reducedMotion;

  sections.forEach((s) => {
    s.dataset.built = '1';
  });

  if (!reducedMotion) {
    startIdle();
  }
}

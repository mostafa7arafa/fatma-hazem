export type CursorName = 'Fatma' | 'Research' | 'Wireframe' | 'UI' | 'Motion';

export type Cursor = {
  name: CursorName;
  color: string;
  x: number;
  y: number;
  busy: boolean;
  el: HTMLDivElement;
};

export const CURSOR_SPECS: readonly [CursorName, string][] = [
  ['Fatma', '#3346F0'],
  ['Research', '#E25A3C'],
  ['Wireframe', '#5F6570'],
  ['UI', '#0F9A77'],
  ['Motion', '#C23E9C'],
];

export function cursorInk(name: CursorName): string {
  return name === 'Research' || name === 'UI' ? '#0B0C10' : '#fff';
}

export function createCursors(layer: HTMLElement): Record<CursorName, Cursor> {
  layer.querySelectorAll('.cur').forEach((n) => n.remove());

  const cursors = {} as Record<CursorName, Cursor>;
  for (const [name, color] of CURSOR_SPECS) {
    const el = document.createElement('div');
    el.className = 'cur';
    const ink = cursorInk(name);
    el.innerHTML =
      `<svg width="18" height="20" viewBox="0 0 18 20">` +
      `<path d="M1 1l15 7.2-6.6 1.8-3 6.8z" fill="${color}" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/>` +
      `</svg><span style="background:${color};color:${ink}">${name}</span>`;
    layer.appendChild(el);
    cursors[name] = { name, color, x: 0, y: 0, busy: false, el };
  }
  return cursors;
}

export function place(c: Cursor, x: number, y: number): void {
  if (typeof c.el.getAnimations === 'function') {
    c.el.getAnimations().forEach((a) => a.cancel());
  }
  c.x = x;
  c.y = y;
  c.el.style.transform = `translate(${x}px,${y}px)`;
}

export function show(c: Cursor, on = true): void {
  c.el.style.opacity = on ? '1' : '0';
}

export function moveTo(c: Cursor, x: number, y: number, ms = 600): Promise<void> {
  show(c, true);
  const from = `translate(${c.x}px,${c.y}px)`;
  const to = `translate(${x}px,${y}px)`;
  c.x = x;
  c.y = y;

  const duration = Math.max(0, ms);
  if (duration === 0 || typeof c.el.animate !== 'function') {
    c.el.style.transform = to;
    return Promise.resolve();
  }

  const anim = c.el.animate([{ transform: from }, { transform: to }], {
    duration,
    easing: 'cubic-bezier(.45,.05,.25,1)',
  });
  c.el.style.transform = to;
  return anim.finished.then(
    () => undefined,
    () => undefined,
  );
}

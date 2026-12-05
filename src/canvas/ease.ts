export function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

export function easeInOutCubic(p: number): number {
  return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
}

export function easeOutCubic(p: number): number {
  return 1 - Math.pow(1 - p, 3);
}

export function glideMs(distance: number, msPerPx: number, min: number, max: number): number {
  return clamp(Math.abs(distance) * msPerPx, min, max);
}

export function speedFactor(search: string): number {
  const params = new URLSearchParams(search);
  const raw = params.get('speed');
  if (raw === null || raw.trim() === '') return 1;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return 1;
  return clamp(parsed, 0.01, 4);
}

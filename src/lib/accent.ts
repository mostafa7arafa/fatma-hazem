/**
 * Per-project accent colours.
 *
 * Every project (and every 34ML client) carries one accent sampled from its
 * own imagery: `accent` for the light theme and an optional `accentDark`.
 * This module turns that pair into the small set of custom properties the
 * CSS reads, and guarantees the contrast floor at build time:
 *
 *   --pl / --pd    UI colour (outlines, handles, pill fill): >= 3:1 against
 *                  every surface it sits on in its theme.
 *   --pil / --pid  text colour (type labels, links): >= 4.5:1 against every
 *                  surface it sits on, including the tinted case-page canvas.
 *   --pol / --pod  pill label colour on the UI colour: >= 4.5:1.
 *
 * CSS picks the light or dark trio by theme and exposes them as --p, --p-ink
 * and --p-on. Tints are derived in CSS with color-mix() from --p; the mix
 * ratios below mirror those in canvas.css so the check matches what renders.
 */

export type Rgb = [number, number, number];

/** Theme surfaces (src/styles/tokens.css). */
export const SURFACES = {
  light: { canvas: '#F2F3F6', board: '#FFFFFF' },
  dark: { canvas: '#131418', board: '#1C1E23' },
} as const;

/**
 * Case-page canvas = color-mix(in srgb, var(--p) --p-tint, --p-base). The light
 * base is a touch lighter than the canvas so the tint never darkens it enough
 * to pull muted text under AA. Keep in step with canvas.css.
 */
export const CASE_TINT = { light: 0.08, dark: 0.1 } as const;
export const CASE_BASE = { light: '#F9F9FB', dark: '#131418' } as const;

/** The tinted case-page canvas for a UI colour. */
export function caseCanvas(theme: 'light' | 'dark', ui: string): string {
  return mix(ui, CASE_BASE[theme], CASE_TINT[theme]);
}

/**
 * Home-page colour washes (tokens.css --wash, --aura, --aura-warm): radial
 * fields of a colour over the canvas. These are their peaks, the darkest
 * (light theme) or brightest (dark theme) point a caption or frame label can
 * sit on. Keep in step with tokens.css.
 */
export const HOME_WASH = { light: 0.07, dark: 0.11 } as const;
export const HERO_AURA = {
  light: { accent: '#3346F0', cool: 0.09, warm: 0.045 },
  dark: { accent: '#8392FF', cool: 0.14, warm: 0.07 },
} as const;
/** Research cursor coral, the hero aura's warm lobe. */
export const AURA_WARM = '#E25A3C';

/** A project's wash peak on the home canvas. */
export function homeWash(theme: 'light' | 'dark', ui: string): string {
  return mix(ui, SURFACES[theme].canvas, HOME_WASH[theme]);
}

/** The hero aura where both lobes overlap at full strength (worst case). */
export function heroAuraPeak(theme: 'light' | 'dark'): string {
  const a = HERO_AURA[theme];
  return mix(AURA_WARM, mix(a.accent, SURFACES[theme].canvas, a.cool), a.warm);
}

export const UI_MIN = 3;
export const TEXT_MIN = 4.5;

const INK_LIGHT = '#0B0C10';
const INK_DARK = '#FFFFFF';

export function hexToRgb(hex: string): Rgb {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) throw new Error(`Not a 6-digit hex colour: ${hex}`);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]: Rgb): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function channel(v: number): number {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** sRGB mix, as color-mix(in srgb, a t, b). */
export function mix(a: string, b: string, t: number): string {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return rgbToHex([0, 1, 2].map((i) => x[i] * t + y[i] * (1 - t)) as Rgb);
}

/** Surfaces a colour must hold its contrast against, per theme. */
export function surfacesFor(theme: 'light' | 'dark', ui: string): string[] {
  const s = SURFACES[theme];
  return [s.canvas, s.board, caseCanvas(theme, ui), homeWash(theme, ui)];
}

/**
 * Walk `hex` toward black (light theme) or white (dark theme) in small steps
 * until it clears `min` against every surface. Hue stays; only depth moves.
 */
export function ensure(hex: string, against: string[], min: number, theme: 'light' | 'dark'): string {
  const target = theme === 'light' ? '#000000' : '#FFFFFF';
  for (let step = 0; step <= 100; step++) {
    const c = step === 0 ? rgbToHex(hexToRgb(hex)) : mix(target, hex, step / 100);
    if (against.every((bg) => contrast(c, bg) >= min)) return c;
  }
  return target;
}

export interface ThemeAccent {
  /** UI colour: outlines, handles, pill fill, marker dots. */
  ui: string;
  /** Text-safe colour: labels and links. */
  ink: string;
  /** Pill label colour on `ui`. */
  on: string;
}

export interface Accent {
  light: ThemeAccent;
  dark: ThemeAccent;
}

function onColour(ui: string): string {
  return contrast(INK_DARK, ui) >= contrast(INK_LIGHT, ui) ? INK_DARK : INK_LIGHT;
}

function forTheme(hex: string, theme: 'light' | 'dark'): ThemeAccent {
  const s = SURFACES[theme];
  // The tinted surfaces are made from the UI colour itself, so deepening it
  // moves them too: walk until it clears the surfaces it produces.
  let ui = rgbToHex(hexToRgb(hex));
  for (let i = 0; i < 8; i++) {
    const next = ensure(ui, [s.canvas, s.board, caseCanvas(theme, ui), homeWash(theme, ui)], UI_MIN, theme);
    if (next === ui) break;
    ui = next;
  }
  // The pill label sits on the UI colour: if neither ink reaches AA, deepen
  // (light) or lift (dark) the UI colour until the paired ink does.
  const pillInk = theme === 'light' ? INK_DARK : INK_LIGHT;
  if (contrast(onColour(ui), ui) < TEXT_MIN) ui = ensure(ui, [pillInk], TEXT_MIN, theme);
  const ink = ensure(ui, surfacesFor(theme, ui), TEXT_MIN, theme);
  return { ui, ink, on: onColour(ui) };
}

export function accentFor(accent: string, accentDark?: string): Accent {
  return { light: forTheme(accent, 'light'), dark: forTheme(accentDark ?? accent, 'dark') };
}

/** Inline style that hands a board or page its accent. */
export function accentStyle(accent?: string, accentDark?: string): string | undefined {
  if (!accent) return undefined;
  const a = accentFor(accent, accentDark);
  return [
    `--pl:${a.light.ui}`,
    `--pil:${a.light.ink}`,
    `--pol:${a.light.on}`,
    `--pd:${a.dark.ui}`,
    `--pid:${a.dark.ink}`,
    `--pod:${a.dark.on}`,
  ].join(';');
}

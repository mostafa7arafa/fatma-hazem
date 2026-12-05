import { describe, expect, it } from 'vitest';
import { shouldBuild, styleName } from '../../src/canvas/gate';

describe('shouldBuild', () => {
  it('returns false when reducedMotion is true, even with force', () => {
    expect(
      shouldBuild({ reducedMotion: true, built: false, force: false, isHome: true }),
    ).toBe(false);
    expect(
      shouldBuild({ reducedMotion: true, built: false, force: true, isHome: true }),
    ).toBe(false);
    expect(
      shouldBuild({ reducedMotion: true, built: true, force: true, isHome: true }),
    ).toBe(false);
  });

  it('returns false when already built and not forced', () => {
    expect(
      shouldBuild({ reducedMotion: false, built: true, force: false, isHome: true }),
    ).toBe(false);
  });

  it('returns true when forced on home without reduced motion', () => {
    expect(
      shouldBuild({ reducedMotion: false, built: true, force: true, isHome: true }),
    ).toBe(true);
    expect(
      shouldBuild({ reducedMotion: false, built: false, force: true, isHome: true }),
    ).toBe(true);
  });

  it('returns true on first visit on home without reduced motion', () => {
    expect(
      shouldBuild({ reducedMotion: false, built: false, force: false, isHome: true }),
    ).toBe(true);
  });

  it('returns false when not on the home page', () => {
    expect(
      shouldBuild({ reducedMotion: false, built: false, force: false, isHome: false }),
    ).toBe(false);
    expect(
      shouldBuild({ reducedMotion: false, built: false, force: true, isHome: false }),
    ).toBe(false);
  });
});

describe('styleName', () => {
  it('formats Geist style names with weight labels and rounded size', () => {
    expect(styleName(78, 500)).toBe('Geist Medium, 78');
    expect(styleName(15, 400)).toBe('Geist Regular, 15');
    expect(styleName(19, 550)).toBe('Geist Semibold, 19');
    expect(styleName(24.4, 450)).toBe('Geist Regular, 24');
    expect(styleName(32.6, 600)).toBe('Geist Semibold, 33');
  });
});

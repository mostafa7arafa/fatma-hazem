import { describe, expect, it } from 'vitest';
import { chooseHeroTier } from '../../src/lib/heroTier';

describe('chooseHeroTier', () => {
  it('returns static when reducedMotion is true regardless of other capabilities', () => {
    expect(
      chooseHeroTier({
        webgl2: true,
        reducedMotion: true,
        deviceMemory: 16,
        cores: 16,
        saveData: false,
      }),
    ).toBe('static');
  });

  it('returns css when saveData is true', () => {
    expect(
      chooseHeroTier({
        webgl2: true,
        reducedMotion: false,
        deviceMemory: 8,
        cores: 8,
        saveData: true,
      }),
    ).toBe('css');
  });

  it('returns css when webgl2 is false', () => {
    expect(
      chooseHeroTier({
        webgl2: false,
        reducedMotion: false,
        deviceMemory: 8,
        cores: 8,
      }),
    ).toBe('css');
  });

  it('returns css when deviceMemory is <= 2', () => {
    expect(
      chooseHeroTier({
        webgl2: true,
        reducedMotion: false,
        deviceMemory: 2,
        cores: 8,
      }),
    ).toBe('css');
  });

  it('returns css when cores is <= 2', () => {
    expect(
      chooseHeroTier({
        webgl2: true,
        reducedMotion: false,
        deviceMemory: 8,
        cores: 2,
      }),
    ).toBe('css');
  });

  it('returns webgl when webgl2 is true and deviceMemory/cores are sufficient', () => {
    expect(
      chooseHeroTier({
        webgl2: true,
        reducedMotion: false,
        deviceMemory: 8,
        cores: 8,
      }),
    ).toBe('webgl');
  });

  it('returns webgl when deviceMemory and cores are missing (Safari/Firefox) and webgl2 is true', () => {
    expect(
      chooseHeroTier({
        webgl2: true,
        reducedMotion: false,
      }),
    ).toBe('webgl');
  });
});

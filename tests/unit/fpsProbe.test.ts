import { describe, expect, it } from 'vitest';
import { probeFps, shouldDowngrade } from '../../src/lib/fpsProbe';

describe('shouldDowngrade', () => {
  it('returns true below 45 fps and false at or above 45 fps', () => {
    expect(shouldDowngrade(44.9)).toBe(true);
    expect(shouldDowngrade(45)).toBe(false);
    expect(shouldDowngrade(60)).toBe(false);
  });
});

describe('probeFps', () => {
  it('computes median fps (~60) from a 16.67ms stepping rAF sampler', async () => {
    let now = 1000;
    let id = 0;
    const fakeRaf = (cb: FrameRequestCallback): number => {
      const current = now;
      now += 16.67;
      queueMicrotask(() => cb(current));
      return ++id;
    };

    const fps = await probeFps(fakeRaf, 30);
    expect(fps).toBeGreaterThanOrEqual(59);
    expect(fps).toBeLessThanOrEqual(61);
  });

  it('uses median delta so isolated slow frames do not skew the result', async () => {
    const deltas = [16.67, 16.67, 100, 16.67, 16.67, 16.67, 16.67, 16.67, 16.67, 16.67];
    let idx = 0;
    let now = 0;
    let id = 0;
    const fakeRaf = (cb: FrameRequestCallback): number => {
      const current = now;
      now += deltas[idx % deltas.length];
      idx++;
      queueMicrotask(() => cb(current));
      return ++id;
    };

    const fps = await probeFps(fakeRaf, 10);
    expect(fps).toBeGreaterThanOrEqual(59);
    expect(fps).toBeLessThanOrEqual(61);
  });
});

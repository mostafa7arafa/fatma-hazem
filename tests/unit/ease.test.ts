import { describe, expect, it } from 'vitest';
import {
  clamp,
  easeInOutCubic,
  easeOutCubic,
  glideMs,
  speedFactor,
} from '../../src/canvas/ease';

describe('ease utilities', () => {
  it('computes easeInOutCubic endpoints and midpoint', () => {
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(0.5)).toBe(0.5);
    expect(easeInOutCubic(1)).toBe(1);
  });

  it('computes easeOutCubic endpoint', () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
  });

  it('clamps values to [a, b]', () => {
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(20, 0, 10)).toBe(10);
  });

  it('computes glideMs clamped between min and max', () => {
    expect(glideMs(100, 0.5, 300, 900)).toBe(300);
    expect(glideMs(4000, 0.5, 300, 900)).toBe(900);
    expect(glideMs(1000, 0.5, 300, 900)).toBe(500);
    expect(glideMs(-1000, 0.5, 300, 900)).toBe(500);
  });

  it('parses speedFactor from search string and clamps to [0.01, 4]', () => {
    expect(speedFactor('?speed=0.02')).toBe(0.02);
    expect(speedFactor('')).toBe(1);
    expect(speedFactor('?speed=0')).toBe(0.01);
    expect(speedFactor('?speed=10')).toBe(4);
    expect(speedFactor('?speed=abc')).toBe(1);
  });
});

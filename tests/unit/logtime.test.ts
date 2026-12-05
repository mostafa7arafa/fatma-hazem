import { describe, expect, it } from 'vitest';
import { logTime } from '../../src/canvas/build';

describe('build log time', () => {
  it('formats elapsed time as mm:ss.s', () => {
    expect(logTime(0)).toBe('00:00.0');
    expect(logTime(5_400)).toBe('00:05.4');
    expect(logTime(59_960)).toBe('01:00.0');
    expect(logTime(211_800)).toBe('03:31.8');
    expect(logTime(-50)).toBe('00:00.0');
  });
});

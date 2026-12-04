import { describe, expect, it } from 'vitest';
import { withBase } from '../../src/lib/url';

describe('withBase', () => {
  it('prefixes a leading-slash path with the configured base without double slashes', () => {
    expect(withBase('/work/taxico/')).toBe('/fatma-hazem/work/taxico/');
  });

  it('prefixes a relative path without leading slash with the configured base', () => {
    expect(withBase('work/taxico/')).toBe('/fatma-hazem/work/taxico/');
  });

  it('returns the base path with trailing slash for root', () => {
    expect(withBase('/')).toBe('/fatma-hazem/');
  });

  it('preserves hash fragments on root links', () => {
    expect(withBase('/#contact')).toBe('/fatma-hazem/#contact');
  });
});

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { describe, expect, it } from 'vitest';

const DIST_DIR = path.resolve('dist');
const DIST_ASTRO_DIR = path.resolve('dist/_astro');
const MAX_GZIP_BYTES = 30 * 1024;
const FORBIDDEN_MODULES = /WebGLRenderer|gsap\.to\(/;

describe('client JS bundle budget', () => {
  it('keeps total gzipped dist/_astro/*.js <= 30 KB with no Three.js or GSAP code', () => {
    expect(fs.existsSync(DIST_DIR)).toBe(true);

    const jsFiles = fs.existsSync(DIST_ASTRO_DIR)
      ? fs.readdirSync(DIST_ASTRO_DIR).filter((file) => file.endsWith('.js'))
      : [];

    let totalGzip = 0;
    for (const file of jsFiles) {
      const fullPath = path.join(DIST_ASTRO_DIR, file);
      const content = fs.readFileSync(fullPath);
      totalGzip += zlib.gzipSync(content, { level: 9 }).length;

      const text = content.toString('utf-8');
      expect(text, `forbidden Three.js/GSAP code found in ${file}`).not.toMatch(FORBIDDEN_MODULES);
    }

    expect(totalGzip).toBeLessThanOrEqual(MAX_GZIP_BYTES);
  });
});

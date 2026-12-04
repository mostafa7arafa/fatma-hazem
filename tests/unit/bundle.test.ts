import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';

const DIST_ASTRO_DIR = path.resolve('dist/_astro');

describe('WebGL hero bundle budget', () => {
  beforeAll(() => {
    if (!fs.existsSync(DIST_ASTRO_DIR)) {
      execSync('npm run build', { stdio: 'inherit' });
    }
  });

  it('keeps the WebGL scene chunk plus Three.js imports between 50 KB and 200 KB gzipped', () => {
    expect(fs.existsSync(DIST_ASTRO_DIR)).toBe(true);
    const jsFiles = fs
      .readdirSync(DIST_ASTRO_DIR)
      .filter((file) => file.endsWith('.js'))
      .map((file) => {
        const fullPath = path.join(DIST_ASTRO_DIR, file);
        const content = fs.readFileSync(fullPath);
        return {
          file,
          text: content.toString('utf-8'),
          gzipBytes: zlib.gzipSync(content, { level: 9 }).length,
        };
      });

    // R2: Select scene chunk by filename only (scene.*.js)
    const sceneChunk = jsFiles.find((entry) => /^scene\..+\.js$/i.test(entry.file));
    expect(sceneChunk, 'Expected a built scene.*.js chunk in dist/_astro').toBeDefined();

    // Transitively sum static and dynamic relative imports from the scene chunk
    const visited = new Set<string>();
    const queue = [sceneChunk!];
    let totalGzip = 0;

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (visited.has(current.file)) continue;
      visited.add(current.file);
      totalGzip += current.gzipBytes;

      const refMatches = current.text.matchAll(
        /(?:from\s*|import\s*\(\s*)["']\.\/([^"']+\.js)["']/g,
      );
      for (const match of refMatches) {
        const dep = jsFiles.find((f) => f.file === match[1]);
        if (dep && !visited.has(dep.file)) {
          queue.push(dep);
        }
      }
    }

    expect(totalGzip).toBeGreaterThan(50 * 1024);
    expect(totalGzip).toBeLessThanOrEqual(200 * 1024);
  });
});

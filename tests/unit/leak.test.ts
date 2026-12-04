import { execFileSync, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { PHONE_PATTERN } from '../helpers/phone';

const DIST_DIR = path.resolve('dist');
const TEXT_EXTENSIONS = new Set([
  '.html',
  '.js',
  '.css',
  '.json',
  '.xml',
  '.txt',
  '.svg',
  '.map',
  '.webmanifest',
]);

function walkFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (entry.isFile()) {
      results.push(full);
    }
  }
  return results;
}

describe('built dist/ leak gate', () => {
  beforeAll(() => {
    if (!fs.existsSync(DIST_DIR)) {
      execSync('npm run build', { stdio: 'inherit' });
    }
  });

  it('contains no private paths, phone numbers, tel: URIs, or _private references anywhere in dist/', () => {
    expect(fs.existsSync(DIST_DIR)).toBe(true);
    const files = walkFiles(DIST_DIR);
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const rel = path.relative(DIST_DIR, file);
      expect(rel.toLowerCase(), `unexpected _private path in dist: ${rel}`).not.toContain(
        '_private',
      );

      const ext = path.extname(file).toLowerCase();
      if (TEXT_EXTENSIONS.has(ext)) {
        const text = fs.readFileSync(file, 'utf-8');
        expect(text, `phone pattern leaked in ${rel}`).not.toMatch(PHONE_PATTERN);
        expect(text.toLowerCase(), `tel: URI leaked in ${rel}`).not.toContain('tel:');
        expect(text.toLowerCase(), `_private reference leaked in ${rel}`).not.toContain('_private');
      } else if (ext === '.pdf') {
        const text = execFileSync('pdftotext', [file, '-'], { encoding: 'utf-8' });
        expect(text, `phone pattern leaked in PDF ${rel}`).not.toMatch(PHONE_PATTERN);
        expect(text.toLowerCase(), `tel: URI leaked in PDF ${rel}`).not.toContain('tel:');
        expect(text.toLowerCase(), `_private reference leaked in PDF ${rel}`).not.toContain(
          '_private',
        );

        const raw = fs.readFileSync(file, 'latin1');
        expect(raw.toLowerCase(), `raw tel: URI leaked in PDF ${rel}`).not.toContain('tel:');
      }
    }
  });
});

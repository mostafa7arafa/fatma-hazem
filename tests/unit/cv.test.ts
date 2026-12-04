import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { PHONE_PATTERN } from '../helpers/phone';

const CV_PATH = path.resolve('public/cv/Fatma_Hazem_CV.pdf');

describe('published CV PDF', () => {
  it('exists and contains expected text without phone number', () => {
    expect(fs.existsSync(CV_PATH)).toBe(true);
    const text = execFileSync('pdftotext', [CV_PATH, '-'], { encoding: 'utf-8' });
    expect(text).not.toMatch(PHONE_PATTERN);
    expect(text).toContain('fatmahazem233@gmail.com');
    expect(text).toContain('UI/UX Designer');
  });

  it('has clean metadata with no phone number', () => {
    const info = execFileSync('pdfinfo', [CV_PATH], { encoding: 'utf-8' });
    expect(info).not.toMatch(PHONE_PATTERN);
  });

  it('contains no tel: URI in raw PDF bytes', () => {
    const raw = fs.readFileSync(CV_PATH, 'latin1');
    expect(raw.toLowerCase()).not.toContain('tel:');
  });
});

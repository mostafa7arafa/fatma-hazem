import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function hasNewerFile(dir: string, sinceMs: number): boolean {
  if (!fs.existsSync(dir)) return false;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (hasNewerFile(full, sinceMs)) return true;
    } else if (entry.isFile()) {
      if (fs.statSync(full).mtimeMs > sinceMs) return true;
    }
  }
  return false;
}

export default function setup(): void {
  const indexHtml = path.resolve('dist/index.html');
  if (!fs.existsSync(indexHtml)) {
    execSync('npm run build', { stdio: 'inherit' });
    return;
  }

  // Outside CI, rebuild if any file under src/ or public/ is newer than dist/index.html
  if (!process.env.CI) {
    const distMtime = fs.statSync(indexHtml).mtimeMs;
    if (
      hasNewerFile(path.resolve('src'), distMtime) ||
      hasNewerFile(path.resolve('public'), distMtime)
    ) {
      execSync('npm run build', { stdio: 'inherit' });
    }
  }
}

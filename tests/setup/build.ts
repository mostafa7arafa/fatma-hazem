import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export default function setup(): void {
  const indexHtml = path.resolve('dist/index.html');
  if (!fs.existsSync(indexHtml)) {
    execSync('npm run build', { stdio: 'inherit' });
  }
}

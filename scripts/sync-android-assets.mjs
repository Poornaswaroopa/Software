import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const srcDist = join(root, 'dist');
const dstAssets = join(root, 'android', 'app', 'src', 'main', 'assets', 'www');

if (!existsSync(srcDist)) {
  console.error('dist/ missing. Run "npm run build" first.');
  process.exit(1);
}

rmSync(dstAssets, { recursive: true, force: true });
mkdirSync(dstAssets, { recursive: true });
cpSync(srcDist, dstAssets, { recursive: true });
console.log(`Synced WindAR production bundle -> ${dstAssets}`);

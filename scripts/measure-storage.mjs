import { readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const TARGET_ROM_BYTES = 16 * 1024 * 1024 * 1024;
const distDir = join(process.cwd(), 'dist');

function walk(dir) {
  let bytes = 0;
  const files = [];
  if (!existsSync(dir)) return { bytes, files };
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      const sub = walk(full);
      bytes += sub.bytes;
      files.push(...sub.files);
    } else {
      bytes += st.size;
      files.push({ path: full.replace(process.cwd() + '/', ''), size: st.size });
    }
  }
  return { bytes, files };
}

function fmt(b) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

if (!existsSync(distDir)) {
  console.error('dist/ not found. Run "npm run build" first.');
  process.exit(1);
}

const { bytes, files } = walk(distDir);
const assets = files.filter((f) => f.path.includes('/assets/') && !f.path.endsWith('.js') && !f.path.endsWith('.css'));
const jsBytes = files.filter((f) => f.path.endsWith('.js')).reduce((a, f) => a + f.size, 0);
const cssBytes = files.filter((f) => f.path.endsWith('.css')).reduce((a, f) => a + f.size, 0);
const mediaBytes = assets.reduce((a, f) => a + f.size, 0);
const pct = (bytes / TARGET_ROM_BYTES) * 100;

console.log('=== CURVEOS / WindAR Prototype Storage Audit ===');
console.log(`Total dist/ bundle:    ${fmt(bytes)} (${bytes} bytes)`);
console.log(`  JavaScript:          ${fmt(jsBytes)}`);
console.log(`  CSS:                 ${fmt(cssBytes)}`);
console.log(`  Images / Media:      ${fmt(mediaBytes)}`);
console.log(`  Other (HTML, etc.):  ${fmt(bytes - jsBytes - cssBytes - mediaBytes)}`);
console.log(`Share of 16 GB ROM:    ${pct.toFixed(4)}%`);
console.log('');
console.log('NOTE: This measures ONLY the web spatial UI prototype.');
console.log('A bootable native OS image (kernel + compositor + OpenXR + runtime)');
console.log('must be measured independently during firmware integration.');
console.log('');
console.log('Largest files:');
for (const f of files.sort((a, b) => b.size - a.size).slice(0, 8)) {
  console.log(`  ${fmt(f.size).padStart(9)}  ${f.path}`);
}

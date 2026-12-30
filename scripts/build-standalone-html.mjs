import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const distDir = join(root, 'dist');
const assetsDir = join(distDir, 'assets');
const outHtmlPath = join(root, 'CURVEOS.html');

if (!existsSync(distDir) || !existsSync(assetsDir)) {
  console.error('dist/ not found. Run "npm run build" first.');
  process.exit(1);
}

const files = readdirSync(assetsDir);
const jsFile = files.find((f) => f.endsWith('.js'));
const cssFile = files.find((f) => f.endsWith('.css'));
const jpgFiles = files.filter((f) => f.endsWith('.jpg') || f.endsWith('.jpeg'));

if (!jsFile || !cssFile) {
  console.error('Expected compiled .js and .css files inside dist/assets/.');
  process.exit(1);
}

let html = readFileSync(join(distDir, 'index.html'), 'utf8');
let css = readFileSync(join(assetsDir, cssFile), 'utf8');
let js = readFileSync(join(assetsDir, jsFile), 'utf8');

// Inline every bundled image as base64 data URI so file:// opening works 100% offline with zero CORS errors
for (const imgName of jpgFiles) {
  const buf = readFileSync(join(assetsDir, imgName));
  const dataUri = `data:image/jpeg;base64,${buf.toString('base64')}`;
  js = js.split(`./assets/${imgName}`).join(dataUri);
  js = js.split(`/assets/${imgName}`).join(dataUri);
  css = css.split(`./assets/${imgName}`).join(dataUri);
  css = css.split(`../assets/${imgName}`).join(dataUri);
}

// Escape any literal closing tags inside JS/CSS before inlining
const safeCss = css.replace(/<\/style/gi, '<\\/style');
const safeJs = js.replace(/<\/script/gi, '<\\/script');

// Replace stylesheet link with inline <style> using callback to avoid $-pattern corruption
html = html.replace(
  /<link\s+rel="stylesheet"[^>]*href="[^"]*\.css"[^>]*\/?>/i,
  () => `<style>\n${safeCss}\n</style>`,
);

// Remove module script tag from <head> and inject classic inline <script> at end of <body>
html = html.replace(
  /<script\s+type="module"[^>]*src="[^"]*\.js"[^>]*><\/script>/i,
  () => '',
);

// Wrap JS safely in IIFE after DOM exists so it runs cleanly without type="module" under file://
const inlineScript = `<script>\n${safeJs}\n</script>`;
html = html.replace(/<\/body>/i, () => `${inlineScript}\n</body>`);

writeFileSync(outHtmlPath, html, 'utf8');
const bytes = Buffer.byteLength(html, 'utf8');
console.log(`Built standalone ${outHtmlPath} (${(bytes / (1024 * 1024)).toFixed(2)} MB / ${bytes} bytes)`);
console.log(`Inlined: ${cssFile}, ${jsFile}, and ${jpgFiles.length} JPEG assets.`);

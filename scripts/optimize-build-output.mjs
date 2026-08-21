import fs from 'node:fs/promises';
import path from 'node:path';

const distDirectory = path.resolve(process.cwd(), 'dist');
const htmlPath = path.join(distDirectory, 'index.html');
const assetDirectory = path.join(distDirectory, 'assets');
const assetNames = await fs.readdir(assetDirectory);
const cssName = assetNames.find((name) => name.endsWith('.css'));
const javascriptName = assetNames.find((name) => name.endsWith('.js'));

if (!cssName) throw new Error('No built CSS asset was found to inline.');
if (!javascriptName) throw new Error('No built JavaScript asset was found to inline.');

const cssPath = path.join(assetDirectory, cssName);
const javascriptPath = path.join(assetDirectory, javascriptName);
const [html, css, javascript] = await Promise.all([
  fs.readFile(htmlPath, 'utf8'),
  fs.readFile(cssPath, 'utf8'),
  fs.readFile(javascriptPath, 'utf8'),
]);
const escapedName = cssName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const stylesheetPattern = new RegExp(`<link rel="stylesheet"[^>]*href="\\./assets/${escapedName}"[^>]*>`);
const escapedJavascriptName = javascriptName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const javascriptPattern = new RegExp(`<script[^>]*src="\\./assets/${escapedJavascriptName}"[^>]*><\\/script>`);

if (!stylesheetPattern.test(html)) {
  throw new Error(`The stylesheet link for ${cssName} was not found in dist/index.html.`);
}
if (!javascriptPattern.test(html)) {
  throw new Error(`The script link for ${javascriptName} was not found in dist/index.html.`);
}

const optimized = html
  .replace(stylesheetPattern, `<style id="app-css">${css}</style>`)
  .replace(javascriptPattern, `<script type="module" id="app-script">${javascript}</script>`);
const compact = optimized
  .replace(/<!--(?!\[if)[\s\S]*?-->/g, '')
  .replace(/>\s+</g, '><')
  .trim();

await fs.writeFile(htmlPath, compact);
await Promise.all([fs.unlink(cssPath), fs.unlink(javascriptPath)]);

console.log(`Inlined ${css.length} bytes of minified CSS and ${javascript.length} bytes of minified JavaScript.`);

import fs from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const distDirectory = path.resolve(root, 'dist');
const htmlPath = path.join(distDirectory, 'index.html');
const html = await fs.readFile(htmlPath, 'utf8');

const localReferences = new Set();
for (const match of html.matchAll(/(?:href|src|poster|data-lightbox-src)=["']([^"']+)["']/g)) {
  const reference = match[1];
  if (/^(?:https?:|tel:|mailto:|#)/.test(reference)) continue;
  localReferences.add(reference);
}

const missingReferences = [];
for (const reference of localReferences) {
  const resolved = path.resolve(distDirectory, reference.replace(/^\.\//, ''));
  try {
    await fs.access(resolved);
  } catch {
    missingReferences.push(reference);
  }
}

const imageTags = html.match(/<img\b[^>]*>/g) || [];
const contentImages = imageTags.filter((tag) => tag.includes('.webp'));
const missingDimensions = contentImages.filter((tag) => !/\bwidth="\d+"/.test(tag) || !/\bheight="\d+"/.test(tag));
const missingAltText = contentImages.filter((tag) => !/\balt="[^"]+"/.test(tag));
const eagerImages = contentImages.filter((tag) => tag.includes('loading="eager"'));
const lazyImages = contentImages.filter((tag) => tag.includes('loading="lazy"'));
const embeddedMedia = (html.match(/data:(?:image|video)\//g) || []).length;

const assetNames = await fs.readdir(path.join(distDirectory, 'assets'));
const javascriptAsset = assetNames.find((name) => /^index-.*\.js$/.test(name));
const cssAsset = assetNames.find((name) => name.endsWith('.css'));
const inlineAppCss = html.match(/<style id="app-css">([\s\S]*?)<\/style>/)?.[1] || '';
const inlineAppJavascript = html.match(/<script type="module" id="app-script">([\s\S]*?)<\/script>/)?.[1] || '';
const javascriptBytes = javascriptAsset
  ? (await fs.stat(path.join(distDirectory, 'assets', javascriptAsset))).size
  : Buffer.byteLength(inlineAppJavascript);
const cssBytes = cssAsset
  ? (await fs.stat(path.join(distDirectory, 'assets', cssAsset))).size
  : Buffer.byteLength(inlineAppCss);

const failures = [];
if (missingReferences.length) failures.push(`Missing local references: ${missingReferences.join(', ')}`);
if (missingDimensions.length) failures.push(`${missingDimensions.length} content images lack dimensions`);
if (missingAltText.length) failures.push(`${missingAltText.length} content images lack descriptive alt text`);
if (embeddedMedia) failures.push(`${embeddedMedia} image/video data URIs remain`);
if (eagerImages.length !== 3) failures.push(`Expected the logo and 2 hero images to load eagerly, found ${eagerImages.length}`);
if (!lazyImages.length) failures.push('No lazy-loaded images found');
if (!/<style id="critical-css">/.test(html)) failures.push('Critical CSS is not inline');
if ((!javascriptAsset && !inlineAppJavascript) || javascriptBytes > 10_000) failures.push(`JavaScript bundle is missing or too large: ${javascriptBytes} bytes`);
if ((!cssAsset && !inlineAppCss) || cssBytes > 75_000) failures.push(`CSS bundle is missing or too large: ${cssBytes} bytes`);

const report = {
  localReferences: localReferences.size,
  missingReferences,
  contentImages: contentImages.length,
  eagerImages: eagerImages.length,
  lazyImages: lazyImages.length,
  missingDimensions: missingDimensions.length,
  missingAltText: missingAltText.length,
  embeddedMedia,
  javascriptBytes,
  cssBytes,
  cssInlinedInProduction: Boolean(inlineAppCss),
  javascriptInlinedInProduction: Boolean(inlineAppJavascript),
  criticalCssInlined: /<style id="critical-css">/.test(html),
};

console.log(JSON.stringify(report, null, 2));

if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
}

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const inputName = process.argv[2];
if (!inputName) throw new Error('Pass the original single-file HTML path after --.');
const inputPath = path.resolve(root, inputName);
const imageDirectory = path.resolve(root, 'public/assets/images');
const mediaDirectory = path.resolve(root, 'public/assets/media');
const sourceDirectory = path.resolve(root, 'src');

const slugify = (value) => value
  .toLowerCase()
  .replace(/&amp;/g, ' and ')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '')
  .slice(0, 58) || 'product-image';

const fingerprint = (value) => crypto
  .createHash('sha1')
  .update(value)
  .digest('hex')
  .slice(0, 8);

const source = await fs.readFile(inputPath, 'utf8');
const styleMatch = source.match(/<style>([\s\S]*?)<\/style>/i);
const scriptMatch = source.match(/<script>([\s\S]*?)<\/script>/i);

if (!styleMatch || !scriptMatch) {
  throw new Error('The source must contain one inline <style> and one inline <script>.');
}

const namesByDataUri = new Map();

for (const tag of source.match(/<img\b[^>]*>/gi) || []) {
  const src = tag.match(/\bsrc=["'](data:image\/[^"']+)["']/i)?.[1];
  const alt = tag.match(/\balt=["']([^"']*)["']/i)?.[1];
  if (src && alt && !namesByDataUri.has(src)) namesByDataUri.set(src, slugify(alt));
}

const posterDataUri = source.match(/\bposter=["'](data:image\/[^"']+)["']/i)?.[1];
if (posterDataUri && !namesByDataUri.has(posterDataUri)) {
  namesByDataUri.set(posterDataUri, 'product-video-poster');
}

await Promise.all([
  fs.mkdir(imageDirectory, { recursive: true }),
  fs.mkdir(mediaDirectory, { recursive: true }),
  fs.mkdir(sourceDirectory, { recursive: true }),
]);

const dataUriPattern = /data:([^;,]+);base64,([^"'\s>]+)/g;
const uniqueAssets = new Map();

for (const match of source.matchAll(dataUriPattern)) {
  const dataUri = match[0];
  if (!uniqueAssets.has(dataUri)) {
    uniqueAssets.set(dataUri, {
      dataUri,
      mimeType: match[1],
      buffer: Buffer.from(match[2], 'base64'),
    });
  }
}

const replacements = new Map();
const imageMetadata = new Map();
let originalImageBytes = 0;
let optimizedImageBytes = 0;
let optimizedImageCount = 0;

for (const asset of uniqueAssets.values()) {
  const hash = fingerprint(asset.buffer);

  if (asset.mimeType === 'image/webp') {
    const name = `${namesByDataUri.get(asset.dataUri) || 'product-image'}-${hash}.webp`;
    const outputPath = path.join(imageDirectory, name);
    const pipeline = sharp(asset.buffer, { animated: true }).rotate();
    const optimized = await pipeline
      .resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 78, effort: 6, smartSubsample: true })
      .toBuffer();
    const metadata = await sharp(optimized).metadata();
    let responsivePath;

    await fs.writeFile(outputPath, optimized);
    if (metadata.width > 640 || metadata.height > 640) {
      const responsiveName = name.replace(/\.webp$/, '-640.webp');
      const responsive = await sharp(optimized)
        .resize({ width: 640, height: 640, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 76, effort: 6, smartSubsample: true })
        .toBuffer();
      await fs.writeFile(path.join(imageDirectory, responsiveName), responsive);
      responsivePath = `./assets/images/${responsiveName}`;
    }
    replacements.set(asset.dataUri, `./assets/images/${name}`);
    imageMetadata.set(`./assets/images/${name}`, {
      width: metadata.width,
      height: metadata.height,
      responsivePath,
    });
    originalImageBytes += asset.buffer.length;
    optimizedImageBytes += optimized.length;
    optimizedImageCount += 1;
    continue;
  }

  if (asset.mimeType === 'video/mp4') {
    const name = 'product-showcase.mp4';
    await fs.writeFile(path.join(mediaDirectory, name), asset.buffer);
    replacements.set(asset.dataUri, `./assets/media/${name}`);
    continue;
  }

  if (asset.mimeType === 'image/gif') {
    const name = 'transparent-placeholder.gif';
    await fs.writeFile(path.join(imageDirectory, name), asset.buffer);
    replacements.set(asset.dataUri, `./assets/images/${name}`);
  }
}

let html = source;
for (const [dataUri, assetPath] of replacements) html = html.split(dataUri).join(assetPath);

html = html.replace(styleMatch[0], `
<style id="critical-css">
  :root{--gold:#d5aa63;--gold2:#f0d29a;--green:#1d6b4b;--bg:#070809;--surface:#111315;--line:#2a2d2f;--text:#f4efe6;--muted:#b7b3aa}
  *,*::before,*::after{box-sizing:border-box}
  html{scroll-behavior:smooth;background:var(--bg)}
  body{margin:0;background:var(--bg);color:var(--text);font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;line-height:1.55}
  img{display:block;max-width:100%;height:auto}a{color:inherit;text-decoration:none}button{font:inherit}.container{width:min(1180px,calc(100% - 36px));margin-inline:auto}
  .skip-link{position:fixed;left:12px;top:12px;z-index:1000;padding:10px 14px;border-radius:10px;background:#fff;color:#111;transform:translateY(-160%)}.skip-link:focus{transform:none}
  .announcement{padding:10px 16px;text-align:center;background:linear-gradient(90deg,#050606,#17130e 50%,#050606);border-bottom:1px solid rgba(213,170,99,.3);color:var(--gold2);font-size:13px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
  header{position:sticky;top:0;z-index:30;background:rgba(7,8,9,.93);border-bottom:1px solid rgba(213,170,99,.16);backdrop-filter:blur(18px)}
  .nav{height:74px;display:flex;align-items:center;gap:18px}.brand{min-height:44px;display:flex;align-items:center;gap:11px;min-width:max-content}.brand-mark{width:42px;height:42px;border:1px solid rgba(213,170,99,.7);border-radius:50%;display:grid;place-items:center;background:#0f1112;color:var(--gold2);font:800 12px Georgia,serif;letter-spacing:.06em}.brand strong{color:#fff8ea;font:600 24px Georgia,serif}
  nav{margin-left:auto;display:flex;gap:12px;font-size:14px;color:#c9c4bb}nav a{min-height:44px;padding-inline:6px;display:inline-flex;align-items:center}.nav-instagram{min-width:44px;min-height:44px;display:inline-flex;align-items:center;justify-content:center;gap:8px}.nav-instagram svg{width:20px;height:20px;fill:currentColor}.top-book{min-height:44px;padding:0 18px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(135deg,var(--gold2),var(--gold));color:#13100c;font-weight:900;white-space:nowrap}
  .hero{position:relative;overflow:hidden;padding:74px 0 72px;background:radial-gradient(circle at 82% 12%,rgba(213,170,99,.12),transparent 24%),radial-gradient(circle at 10% 2%,rgba(29,107,75,.13),transparent 25%),linear-gradient(135deg,#060708,#0c0e0f 48%,#111315)}.hero-grid{display:grid;grid-template-columns:1.03fr .97fr;gap:54px;align-items:center}.store-name{margin-bottom:8px;color:var(--gold2);font:600 clamp(22px,2.4vw,34px) Georgia,serif}.eyebrow{display:flex;align-items:center;gap:10px;color:var(--gold2);font-size:12px;font-weight:900;letter-spacing:.18em;text-transform:uppercase}.eyebrow::before{content:"";width:34px;height:1px;background:var(--gold)}h1,h2,h3{margin:0;color:#fff7e9}h1,h2{font-family:Georgia,"Times New Roman",serif;font-weight:500;letter-spacing:-.035em}h1{margin:18px 0 24px;font-size:clamp(48px,6vw,82px);line-height:.98}.hero-copy>p{max-width:660px;margin:0 0 28px;color:var(--muted);font-size:19px}
  .hero-actions,.card-actions,.final-actions{display:flex;gap:12px;flex-wrap:wrap}.btn{position:relative;min-height:48px;padding:0 22px;border:1px solid transparent;border-radius:14px;display:inline-flex;align-items:center;justify-content:center;font-weight:800}.btn-gold{background:linear-gradient(135deg,var(--gold2),var(--gold));color:#15110c}.btn-whatsapp{background:#176b49;color:#fff}.btn-call,.btn-dark-outline{background:#111315;color:#f8efe1;border-color:#3b3e40}.btn-instagram{color:#fff;border-color:#51334d;background:linear-gradient(135deg,#833ab4,#c13584 45%,#fd1d1d)}.btn-instagram svg{width:18px;height:18px;margin-right:8px;fill:currentColor}.trust-row{display:flex;gap:10px;flex-wrap:wrap;margin-top:24px}.trust-chip{padding:9px 13px;border:1px solid #2b2e30;border-radius:999px;background:#111315;color:#c6c1b9;font-size:13px}
  .hero-art{min-height:570px;position:relative}.hero-card{position:absolute;overflow:hidden;border:8px solid rgba(255,255,255,.88);border-radius:30px;background:#f4eee3;box-shadow:0 18px 55px rgba(0,0,0,.35)}.hero-card img{width:100%;height:100%;object-fit:contain}.hero-main{width:74%;height:520px;right:0;top:18px}.hero-mini{width:44%;height:320px;left:0;bottom:0;transform:rotate(-3deg)}.hero-badge{position:absolute;left:19%;top:32px;z-index:3;padding:14px 17px;border:1px solid var(--line);border-radius:18px;background:rgba(17,19,21,.94);box-shadow:0 16px 40px rgba(0,0,0,.3)}.hero-badge strong,.hero-badge small{display:block}.hero-badge strong{color:#fff}.hero-badge small{color:var(--muted)}
  :focus-visible{outline:3px solid var(--gold2);outline-offset:3px}
  @media(max-width:1000px){nav{display:none}.hero-grid{grid-template-columns:1fr}.hero-art{min-height:520px}}
  @media(max-width:700px){.container{width:min(100% - 22px,1180px)}.announcement{font-size:10.5px}.nav{height:64px;gap:8px}.brand strong{font-size:17px}.brand-mark{width:35px;height:35px}.top-book{min-height:44px;padding:0 12px;font-size:12px}.nav-instagram{width:44px;height:44px;justify-content:center;font-size:0}.hero{padding:42px 0 48px}.hero-grid{gap:28px}h1{font-size:clamp(40px,11.3vw,54px)}.hero-copy>p{font-size:15.5px}.hero-actions{display:grid;grid-template-columns:1fr}.hero-actions .btn{width:100%}.hero-art{min-height:390px}.hero-main{height:350px;width:76%}.hero-mini{height:220px;width:48%}.hero-badge{left:2%;top:8px}}
  @media(max-width:390px){.brand strong{font-size:15px}.top-book{padding-inline:10px;font-size:11px}}
  @media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
</style>
<link rel="stylesheet" href="./src/styles.css">`);

html = html.replace(scriptMatch[0], '<script type="module" src="./src/main.js"></script>');
html = html.replace('<body>', '<body>\n<a class="skip-link" href="#main-content">Skip to main content</a>');
html = html.replace('<main id="top">', '<main id="main-content" tabindex="-1"><span id="top" aria-hidden="true"></span>');
html = html.replace('Alhabibi Alhabibi - product images embedded directly in the page', 'Vite optimized static landing page');
html = html.replace('<meta content="#070809" name="theme-color"/>', '<meta content="#070809" name="theme-color"/>\n<meta content="dark light" name="color-scheme"/>');
html = html.replace('</title>', '</title>\n<link rel="icon" href="./favicon.svg" type="image/svg+xml">');
html = html.replace(' aria-label="Alhabibi Alhabibi home"', '');
html = html.replace(' aria-label="Visit @countertasbeeh on Instagram"', '');

let imageIndex = 0;
html = html.replace(/<img\b[^>]*>/gi, (tag) => {
  const src = tag.match(/\bsrc=["']([^"']+)["']/i)?.[1];
  const isContentImage = src?.endsWith('.webp');
  const isHeroImage = isContentImage && imageIndex < 2;

  if (isContentImage) imageIndex += 1;
  tag = tag
    .replace(/\sloading=["'][^"']*["']/gi, '')
    .replace(/\sfetchpriority=["'][^"']*["']/gi, '')
    .replace(/\sdecoding=["'][^"']*["']/gi, '')
    .replace(/\swidth=["'][^"']*["']/gi, '')
    .replace(/\sheight=["'][^"']*["']/gi, '');

  if (isContentImage) {
    const metadata = imageMetadata.get(src);
    const attributes = isHeroImage
      ? ' loading="eager" fetchpriority="high" decoding="async"'
      : ' loading="lazy" fetchpriority="low" decoding="async"';
    const dimensions = metadata ? ` width="${metadata.width}" height="${metadata.height}"` : '';
    const responsive = metadata?.responsivePath
      ? ` srcset="${metadata.responsivePath} 640w, ${src} ${metadata.width}w" sizes="${isHeroImage ? '(max-width:700px) 76vw, (max-width:1000px) 74vw, 520px' : '(max-width:700px) calc(100vw - 36px), (max-width:1000px) 46vw, 360px'}"`
      : '';
    tag = tag.replace(/\s*\/>$/, `${attributes}${dimensions}${responsive}/>`);
  }

  return tag;
});

html = html.replace(/<button class="filter-btn([^"']*)"/g, '<button type="button" class="filter-btn$1"');
html = html.replace('<button type="button" class="filter-btn active"', '<button type="button" class="filter-btn active" aria-pressed="true"');
html = html.replace(/<button type="button" class="filter-btn(?! active)([^"']*)"/g, '<button type="button" class="filter-btn$1" aria-pressed="false"');
html = html.replace('<dialog id="lightbox">', '<dialog id="lightbox" aria-label="Product image preview">');

html = html.replace(
  /<video\b[^>]*poster=["']([^"']+)["'][^>]*>[\s\S]*?<\/video>/i,
  (_match, poster) => {
    const optimizedPoster = imageMetadata.get(poster)?.responsivePath || poster;
    return `<video aria-label="Alhabibi Alhabibi real product video" controls muted playsinline poster="${optimizedPoster}" preload="none"><source src="./assets/media/product-showcase.mp4" type="video/mp4">Your browser does not support this product video.</video>`;
  },
);

await fs.writeFile(path.resolve(root, 'index.html'), html);

console.log(JSON.stringify({
  optimizedImageCount,
  originalImageBytes,
  optimizedImageBytes,
  imageSavingsPercent: Number(((1 - optimizedImageBytes / originalImageBytes) * 100).toFixed(1)),
  outputHtml: 'index.html',
  outputStyles: 'src/styles.css preserved',
}, null, 2));

import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const sourceDirectory = path.join(root, '.source', 'additionals-real-pics');
const outputDirectory = path.join(root, 'public', 'assets', 'images');

const images = [
  ['WhatsApp Image 2026-08-21 at 19.35.40 (1).jpeg', 'pink-crystal-tasbeeh-counter-pair'],
  ['WhatsApp Image 2026-08-21 at 19.35.40.jpeg', 'white-pearl-tasbeeh-counter-set'],
  ['WhatsApp Image 2026-08-21 at 19.35.41 (1).jpeg', 'gold-crystal-counter-at-kaaba'],
  ['WhatsApp Image 2026-08-21 at 19.35.41.jpeg', 'pink-crystal-tasbeeh-counters-at-kaaba'],
  ['WhatsApp Image 2026-08-21 at 19.35.42 (1).jpeg', 'white-rhinestone-counter-gift-box'],
  ['WhatsApp Image 2026-08-21 at 19.35.42.jpeg', 'silver-rhinestone-tasbeeh-counter-in-hand'],
  ['WhatsApp Image 2026-08-21 at 19.35.43 (1).jpeg', 'black-crystal-counter-with-tasbeeh-beads'],
  ['WhatsApp Image 2026-08-21 at 19.35.44 (1).jpeg', 'classic-counter-color-options'],
  ['WhatsApp Image 2026-08-21 at 19.35.44.jpeg', 'colorful-classic-strap-counters'],
  ['WhatsApp Image 2026-08-21 at 19.35.45 (1).jpeg', 'assorted-classic-ring-counters'],
  ['WhatsApp Image 2026-08-21 at 19.35.45.jpeg', 'rechargeable-tasbeeh-counters-six-colors'],
  ['WhatsApp Image 2026-08-21 at 19.35.46 (1).jpeg', 'red-rechargeable-counter-features'],
  ['WhatsApp Image 2026-08-21 at 19.35.46.jpeg', 'black-smart-ring-tasbeeh-counter'],
  ['WhatsApp Image 2026-08-21 at 19.35.47.jpeg', 'db-royal-pro-soft-toothbrushes'],
];

await fs.mkdir(outputDirectory, { recursive: true });

let originalBytes = 0;
let optimizedBytes = 0;
const report = [];

for (const [sourceName, outputStem] of images) {
  const inputPath = path.join(sourceDirectory, sourceName);
  const outputPath = path.join(outputDirectory, `${outputStem}.webp`);
  const sourceStat = await fs.stat(inputPath);
  const optimized = await sharp(inputPath)
    .rotate()
    .resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 78, effort: 6, smartSubsample: true })
    .toBuffer();
  const metadata = await sharp(optimized).metadata();

  await fs.writeFile(outputPath, optimized);
  originalBytes += sourceStat.size;
  optimizedBytes += optimized.length;

  let responsive = null;
  if (metadata.width > 640) {
    const responsivePath = path.join(outputDirectory, `${outputStem}-640.webp`);
    const responsiveBuffer = await sharp(optimized)
      .resize({ width: 640, withoutEnlargement: true })
      .webp({ quality: 76, effort: 6, smartSubsample: true })
      .toBuffer();
    const responsiveMetadata = await sharp(responsiveBuffer).metadata();
    await fs.writeFile(responsivePath, responsiveBuffer);
    optimizedBytes += responsiveBuffer.length;
    responsive = {
      file: path.basename(responsivePath),
      width: responsiveMetadata.width,
      height: responsiveMetadata.height,
      bytes: responsiveBuffer.length,
    };
  }

  report.push({
    file: path.basename(outputPath),
    width: metadata.width,
    height: metadata.height,
    bytes: optimized.length,
    responsive,
  });
}

console.log(JSON.stringify({
  imported: report.length,
  duplicateSkipped: 'WhatsApp Image 2026-08-21 at 19.35.41 (2).jpeg',
  originalBytes,
  optimizedBytes,
  assets: report,
}, null, 2));

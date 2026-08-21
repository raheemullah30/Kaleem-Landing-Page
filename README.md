# Kaleem Landing Page

Performance-focused static product landing page built with Vite and esbuild CSS minification. HTML, CSS, and JavaScript stay separated in source. The production step inlines the small minified CSS and JavaScript bundles to remove extra first-load requests.

## Project structure

```text
.
├── index.html                 # Semantic HTML and inline critical CSS
├── public/assets/
│   ├── images/                # Resized and optimized WebP product images
│   └── media/                 # Product video
├── scripts/
│   ├── import-additional-images.mjs # Real-photo resize/WebP importer
│   ├── migrate-single-file.mjs   # Optional one-time asset migration tool
│   ├── optimize-build-output.mjs # Production critical-path optimizer
│   └── verify-build.mjs          # Asset and bundle checks
├── src/
│   ├── main.js                # Minimal interactions
│   └── styles.css             # Non-critical CSS and responsive styles
├── vite.config.js
└── package.json
```

## Commands

```bash
npm install
npm run dev
npm run build
npm run preview
npm run verify
```

To regenerate the optimized real product photos from their ignored originals:

```bash
npm run import:additional-images
```

To rerun the one-time image migration against another embedded source file:

```bash
npm run optimize:assets -- path/to/original.html
```

The Vite base path is relative, so the production output works from a domain root or a nested static-hosting path. The original 18 MB single-file source is retained locally under the ignored `.source/` directory and is not included in production or Git.

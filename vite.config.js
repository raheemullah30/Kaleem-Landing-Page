import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    assetsInlineLimit: 0,
    cssMinify: 'esbuild',
    sourcemap: false,
    target: 'baseline-widely-available',
  },
  server: {
    host: '127.0.0.1',
  },
});

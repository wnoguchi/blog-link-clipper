import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: 'src',
  publicDir: '../public',
  // Extension pages are loaded from chrome-extension://<id>/, so keep paths relative.
  base: './',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    modulePreload: { polyfill: false },
    rolldownOptions: { input: 'src/popup.html' },
  },
  test: {
    root: '.',
  },
});

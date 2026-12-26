import { defineConfig } from 'vite';

export default defineConfig({
  // relative Pfade, damit der Build auch unter /local/itsapixelworld/ läuft
  base: './',
  build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
});

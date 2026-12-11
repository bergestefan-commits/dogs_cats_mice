import { defineConfig } from 'vite';

// base './' damit das Spiel auch unter einem Unterpfad (GitHub Pages) läuft.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 1000 },
});

import { defineConfig } from 'vite';

export default defineConfig({
  server: { port: 5173, host: true }, // reachable from a phone on the same network
  build: { target: 'es2022', chunkSizeWarningLimit: 800 }, // three.js is most of it
});

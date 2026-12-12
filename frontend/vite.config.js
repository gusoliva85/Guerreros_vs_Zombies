import { defineConfig } from 'vite';
import { resolve } from 'node:path';
export default defineConfig({
  server: { port: 5310, strictPort: true, host: true, proxy: { '/api': 'http://localhost:4310' } },
  build: { rollupOptions: { input: { main: resolve('index.html'), viewer: resolve('viewer.html') } } },
});

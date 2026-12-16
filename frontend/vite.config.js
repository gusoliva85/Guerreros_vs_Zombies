import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Los modelos (src/models/**) importan 'three' a través de src/core/three-lod.js, que reduce los segmentos
// de las geometrías primitivas según el nivel de detalle elegido (ver ese archivo).
const LOD = resolve('src/core/three-lod.js');
const threeLod = () => ({
  name: 'three-lod',
  enforce: 'pre',
  async resolveId(source, importer) {
    if (source !== 'three' || !importer) return null;
    const imp = importer.replace(/\\/g, '/');
    if (!imp.includes('/src/models/') || imp === LOD.replace(/\\/g, '/')) return null;
    return LOD;
  },
});

export default defineConfig({
  plugins: [threeLod()],
  // Identifica la compilación (la caché de sondas del optimizador se descarta al cambiar).
  define: { __BUILD__: JSON.stringify(Date.now().toString(36)) },
  server: { port: 5310, strictPort: true, host: true, proxy: { '/api': 'http://localhost:4310' } },
  build: { rollupOptions: { input: { main: resolve('index.html'), viewer: resolve('viewer.html') } } },
});

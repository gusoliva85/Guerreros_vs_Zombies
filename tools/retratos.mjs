// Genera los retratos de tarjetas/HUD en frontend/public/retratos/ (webp) para no renderizarlos al cargar.
// Uso: con el juego servido (npm run dev o vite preview), `node tools/retratos.mjs [url]`.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const url = process.argv[2] || 'http://localhost:5310/';
const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'frontend', 'public', 'retratos');
const b = await chromium.launch({ args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
// sin índice previo, para que el juego no use los viejos
await p.route('**/retratos/index.json', (r) => r.fulfill({ status: 404, body: '' }));
await p.goto(url); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
const imgs = await p.evaluate(() => window.__gvz.generarRetratos());
await b.close();
mkdirSync(dir, { recursive: true });
for (const f of readdirSync(dir)) unlinkSync(join(dir, f));
const archivos = {};
let bytes = 0;
for (const [k, data] of Object.entries(imgs)) {
  const ext = data.startsWith('data:image/webp') ? 'webp' : 'png';
  const buf = Buffer.from(data.split(',')[1], 'base64');
  writeFileSync(join(dir, k + '.' + ext), buf); archivos[k] = k + '.' + ext; bytes += buf.length;
}
writeFileSync(join(dir, 'index.json'), JSON.stringify({ archivos }, null, 1));
console.log(Object.keys(archivos).length + ' retratos, ' + (bytes / 1024).toFixed(0) + ' KB → ' + dir);

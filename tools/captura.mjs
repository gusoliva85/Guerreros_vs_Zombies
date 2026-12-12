// Captura de pantalla de una URL del juego/visor.
// Uso: node tools/captura.mjs "<ruta?query>" salida.png [ancho] [alto]
//   ej: node tools/captura.mjs "/viewer.html?model=pistolero&t=1" docs/capturas/pistolero.png
// Requiere el frontend levantado en http://localhost:5310 (npm run dev en frontend/).
import { chromium } from 'playwright';
const [, , ruta = '/', salida = 'captura.png', w = '1600', h = '900'] = process.argv;
const browser = await chromium.launch({ args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
const errores = [];
page.on('pageerror', (e) => errores.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
await page.goto('http://localhost:5310' + ruta, { waitUntil: 'load' });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }).catch(() => errores.push('timeout esperando window.__ready'));
await page.waitForTimeout(+(process.env.ESPERA || 300));
await page.screenshot({ path: salida });
await browser.close();
if (errores.length) { console.error('ERRORES EN LA PÁGINA:\n' + errores.join('\n')); process.exitCode = 1; }
else console.log('ok → ' + salida);

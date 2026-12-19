// Prueba automática de una partida: menú → intro → colocar soldados → zombis → capturas.
// Uso: node tools/prueba.mjs [carpeta_salida]
import { chromium } from 'playwright';
const out = process.argv[2] || '../docs/capturas';
const browser = await chromium.launch({ args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errores = [];
page.on('pageerror', (e) => errores.push('pageerror: ' + e.message + '\n' + e.stack));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errores.push(m.type() + ': ' + m.text()); });
await page.goto('http://localhost:5310/', { waitUntil: 'load' });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 90000 });
await page.waitForTimeout(1500);
await page.screenshot({ path: `${out}/juego_menu.png` });
await page.click('#jugar');
// #jugar abre el mapa de campaña: se arranca el Día 4 del Mundo 1 con intro (sin tutorial: ese es el Día 1)
await page.waitForTimeout(600);
await page.evaluate(() => { window.__gvz.jugar(1, 3, ['cocinero', 'pistolero', 'ametrallador', 'mortero', 'bazuca', 'sacos', 'dinamitero', 'mina'], true); });
await page.waitForTimeout(2600);
await page.screenshot({ path: `${out}/juego_intro.png` });
await page.waitForFunction(() => window.__gvz.game && window.__gvz.game.state === 'playing', null, { timeout: 30000 });
await page.evaluate(() => {
  const g = window.__gvz.game; g.raciones = 5000;
  const place = (id, c, r) => { g.cooldowns[id] = 0; g.select(id); g.hover = { c, r }; g.selected = id; g.raciones += 0; 
    g.raciones -= 0; g._placeSoldier(id, c, r); g.selected = null; g._setGhost(null); };
  place('cocinero', 0, 0); place('cocinero', 0, 1); place('cocinero', 0, 2); place('cocinero', 0, 3); place('cocinero', 0, 4);
  place('pistolero', 1, 0); place('ametrallador', 1, 1); place('mortero', 1, 2); place('bazuca', 1, 3); place('pistolero', 1, 4);
  place('ametrallador', 2, 2); place('bazuca', 2, 0);
  const z = ['recluta', 'casco', 'blindado', 'abanderado', 'recluta'];
  z.forEach((id, r) => g._spawnZombie(id, r, 6.5 + r * 0.4));
  g._spawnZombie('casco', 4, 3.1);
  g._spawnPickup('fall');
});
await page.waitForTimeout(2500);
await page.screenshot({ path: `${out}/juego_combate1.png` });
await page.evaluate(() => { window.__gvz.game.select('pistolero'); window.__gvz.game.hover = { c: 4, r: 2 }; });
await page.mouse.move(800, 520);
await page.waitForTimeout(3500);
await page.screenshot({ path: `${out}/juego_combate2.png` });
const estado = await page.evaluate(() => { const g = window.__gvz.game; return { soldados: g.soldiers.length, zombis: g.zombies.length, proyectiles: g.projectiles.length, raciones: g.raciones, estado: g.state, calls: window.__gvz.game.stage.renderer.info.render.calls, tris: window.__gvz.game.stage.renderer.info.render.triangles }; });
console.log(JSON.stringify(estado));
await browser.close();
console.log(errores.length ? 'ERRORES:\n' + errores.slice(0, 15).join('\n') : 'sin errores');

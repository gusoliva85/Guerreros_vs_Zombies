// Duelos 1 contra 1: un soldado en la columna C de la fila 2 contra un zombi que entra por la derecha.
// Mide quién gana, cuánto tarda el soldado en matarlo y cuánto vida le queda. Uso: node bot_duelo.mjs [--col 1]
import { chromium } from 'playwright';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const col = Number(arg('col', 1));
const soldados = arg('soldados', 'pistolero,doble_gatillo,ametrallador,mortero,bazuca,bumeran,pegamento').split(',');
const zombis = arg('zombis', 'recluta,casco,blindado').split(',');
const browser = await chromium.launch({ args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto('http://localhost:' + (process.env.PUERTO || 5310) + '/', { waitUntil: 'load' });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
await page.waitForTimeout(3000);
const correr = () => page.evaluate(async ({ soldados, zombis, col }) => {
  const G = window.__gvz; G.stage.render = () => {};
  const out = [];
  for (const id of soldados) for (const zid of zombis) {
    await G.jugar(1, 0, [id]);
    while (!(G.game && G.game.state === 'playing')) await new Promise((r) => setTimeout(r, 30));
    const g = G.game; g.paused = true; g.wave.timer = 1e9; g.skyTimer = 1e9;
    const s = g._placeSoldier(id, col, 2) || g.soldiers[0];
    const z = g._spawnZombie(zid, 2, 9.7);
    let t = 0, tMuerte = null;
    while (t < 300) {
      g._step(1 / 40); t += 1 / 40;
      if (z.dying || !g.zombies.includes(z)) { tMuerte = t; break; }
      if (!s.alive || !g.soldiers.includes(s)) break;
      if (z.x < col - 0.6) break;
    }
    out.push({ soldado: id, zombi: zid, gana: tMuerte !== null ? 'soldado' : 'zombi', t: +(tMuerte ?? t).toFixed(1), vidaSoldado: Math.max(0, Math.round(s.hp)) });
  }
  return out;
}, { soldados, zombis, col });
let res = null;
for (let i = 0; i < 4 && !res; i++) { try { res = await correr(); } catch (e) { console.error('reintento', e.message.split('\n')[0]); await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 }); await page.waitForTimeout(3000); } }
for (const r of res) console.log(`${r.soldado.padEnd(14)} vs ${r.zombi.padEnd(9)} → gana ${r.gana.padEnd(7)} t=${r.t}s vida soldado ${r.vidaSoldado}`);
await browser.close();

// Bot que juega el nivel 1 completo (sin trampas de recursos) para validar balance y flujo.
import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errores = [];
page.on('pageerror', (e) => errores.push(e.message + '\n' + e.stack));
page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
await page.goto('http://localhost:'+(process.env.PUERTO||5310)+'/', { waitUntil: 'load' });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 90000 });
await page.evaluate(() => window.__gvz.jugar(1, 3, ['cocinero','pistolero','ametrallador','mortero','bazuca','sacos']));
await page.waitForFunction(() => window.__gvz.game && window.__gvz.game.state === 'playing', null, { timeout: 30000 });
await page.evaluate(() => { window.__costs = { cocinero: 50, pistolero: 100, ametrallador: 200, mortero: 100, bazuca: 175 }; });
await page.evaluate((vel) => {
  const g = window.__gvz.game; g.speed = vel;
  const plan = [['cocinero',0,2],['pistolero',1,2],['cocinero',0,1],['cocinero',0,3],['pistolero',1,1],['pistolero',1,3],['cocinero',0,0],['cocinero',0,4],['pistolero',1,0],['pistolero',1,4],
    ['ametrallador',2,2],['bazuca',2,1],['bazuca',2,3],['mortero',3,2],['ametrallador',2,0],['ametrallador',2,4],['mortero',3,1],['mortero',3,3],['ametrallador',4,2],['bazuca',3,0],['bazuca',3,4]];
  window.__log = [];
  const tiradores = ['pistolero', 'ametrallador', 'bazuca', 'mortero'];
  const elegir = () => {
    const filaSinDefensa = [0,1,2,3,4].find((r) => g.zombies.some((z) => z.r === r && !z.dying) && !g.soldiers.some((s) => s.r === r && s.def.disparo));
    if (filaSinDefensa !== undefined) { const c = [1,2,3,4].find((c) => !g.grid[filaSinDefensa][c]); return ['pistolero', c, filaSinDefensa]; }
    const cocineros = g.soldiers.filter((s) => s.id === 'cocinero').length;
    if (cocineros < 7) { for (const [c, r] of [[0,2],[0,1],[0,3],[0,0],[0,4],[1,2],[1,3]]) if (!g.grid[r][c]) return ['cocinero', c, r]; }
    // reforzar la fila con más amenaza
    const amenaza = [0,1,2,3,4].map((r) => g.zombies.filter((z) => z.r === r && !z.dying).reduce((a, z) => a + z.hp + z.armor, 0) - g.soldiers.filter((s) => s.r === r && s.def.disparo).length * 300);
    const r = amenaza.indexOf(Math.max(...amenaza));
    const c = [1,2,3,4,5].find((c) => !g.grid[r][c]);
    if (c === undefined) return null;
    const id = g.raciones >= 200 ? (Math.random() < 0.5 ? 'ametrallador' : 'bazuca') : (Math.random() < 0.5 ? 'pistolero' : 'mortero');
    return [id, c, r];
  };
  setInterval(() => {
    for (const p of [...g.pickups]) if (p.state === 'ground') g._collect(p);
    const next = g.state === 'playing' && elegir();
    if (next) {
      const [id, c, r] = next;
      if (c !== undefined && !g.grid[r][c] && g.cooldowns[id] <= 0 && g.raciones >= window.__costs[id]) {
        g.raciones -= window.__costs[id]; g.cooldowns[id] = 7.5; g._placeSoldier(id, c, r);
      }
    }
    window.__log.push([Math.round(g.time), g.state, g.wave.idx, g.zombies.length, g.soldiers.length, g.raciones, g.tanks.filter(Boolean).length]);
  }, 100);
}, 6);
const t0 = Date.now();
await page.waitForFunction(() => ['won', 'lost'].includes(window.__gvz.game.state), null, { timeout: 170000, polling: 1000 }).catch(() => {});
const res = await page.evaluate(() => ({ estado: window.__gvz.game.state, t: Math.round(window.__gvz.game.time), log: window.__log.filter((_, i) => i % 40 === 0) }));
await page.screenshot({ path: '../docs/capturas/bot_final.png' });
console.log('resultado', res.estado, 'tiempo de juego', res.t, 's; real', Math.round((Date.now() - t0) / 1000), 's');
for (const l of res.log) console.log(l.join('\t'));
console.log(errores.length ? 'ERRORES:\n' + errores.slice(0, 10).join('\n') : 'sin errores');
await browser.close();

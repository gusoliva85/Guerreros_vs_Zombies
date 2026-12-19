// Captura de los jefes Zombot dentro de una partida, ya en su lugar de reposo.
// Uso: node tools/jefes.mjs <carpeta> [mundos=1,2,..] [vista=game] [ancho] [alto]  (frontend levantado en :5310)
// Uso: node _jefe.mjs <salida-dir> <mundos coma> [vista game|close]
import { chromium } from 'playwright';
const [, , out, mundos = '1', vista = 'game', W = '1600', H = '900'] = process.argv;
const b = await chromium.launch({ args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +W, height: +H } });
p.on('pageerror', (e) => console.log('[pageerror]', e.message));
p.on('console', (m) => m.type() === 'error' && !/502/.test(m.text()) && console.log('[error]', m.text().slice(0, 200)));
const abrir = async () => {
  await p.goto('http://localhost:5310/?todo', { waitUntil: 'domcontentloaded', timeout: 90000 }); await p.waitForFunction(() => window.__ready, null, { timeout: 90000 });
  // fuera la pantalla de arranque si sigue puesta
  await p.evaluate(() => { for (const id of ['arranque', 'cargando']) document.getElementById(id)?.remove(); });
};
await abrir();
for (const mundo of mundos.split(',').map(Number)) for (let intento = 0; intento < 3; intento++) try {
  await p.evaluate(async (mundo) => { const g = window.__gvz; await g.jugar(mundo, 9, ['pistolero','cocinero','ametrallador'], false); }, mundo);
  await p.waitForFunction(() => window.__gvz.game && window.__gvz.game.state === 'playing', null, { timeout: 30000 });
  await p.evaluate(() => { const g = window.__gvz.game; g.paused = false; g._spawnJefe(); for (const z of g.zombies || []) if (!z.jefeSeg) z.hp = 0;
    // el jefe ya en su lugar de reposo (la entrada tarda varios segundos y el navegador sin pantalla va lento)
    const j = g.jefe; j.x = 9.25; j.model.root.position.x = 9.25 - 0.45; j.model.play('idle'); });
  await p.waitForTimeout(3000);
  if (vista === 'close') await p.evaluate(() => { const g = window.__gvz.game; g.paused = true; const c = window.__gvz.stage.camera; c.position.set(6.2, 3.0, 7.6); c.lookAt(9.3, 1.3, 2); c.fov = 34; c.updateProjectionMatrix(); });
  await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/jefe${mundo}_${vista}${W === '1600' ? '' : '_' + W}.png` });
  console.log('ok', mundo); break;
} catch (e) { console.log('[reintento]', mundo, e.message.split('\n')[0]); await abrir(); }
await b.close();

// Bot de balance: juega cualquier (mundo, nivel) con los soldados que el jugador tendría desbloqueados.
// Simula sin dibujar (pasos fijos de 1/40 s) con Math.random con semilla, para comparar antes/después.
// AJUSTE='window.__gvz.cfg.MUNDOS[2].raciones=175' prueba un cambio sin editar config.js.
// Uso: node bot_balance.mjs --niveles 1-1,1-3,2-10 --modos bueno,vago --semillas 1,2 [--dif facil|normal|dificil] [--out res.json]
// Modos: "bueno" (estrategia razonable: cocinas + tiradores fuertes + muros + explosivos),
//        "vago" (sólo cocineros y hasta 3 tiradores baratos: no debería ganar).
import { chromium } from 'playwright';
import fs from 'node:fs';
const { MUNDOS, SOLDADOS } = await import(process.env.CONFIG || '../frontend/src/game/config.js');

const arg = (k, def) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : def; };
const niveles = arg('niveles', '1-1').split(',').map((s) => s.split('-').map(Number));
const modos = arg('modos', 'bueno,vago').split(',');
const semillas = arg('semillas', '1').split(',').map(Number);
const out = arg('out', null);
const dif = arg('dif', 'normal'); // facil | normal | dificil

/** Soldados desbloqueados al llegar a (mundo, nivel): iniciales + recompensas de todos los niveles anteriores. */
function desbloqueados(m, n) {
  const lista = [...MUNDOS[0].niveles[0].iniciales];
  for (const mu of MUNDOS) mu.niveles.forEach((nv, i) => { if (mu.id < m || (mu.id === m && i < n - 1)) lista.push(nv.recompensa); });
  return [...new Set(lista)];
}

const SIN_USO = new Set(['lupa', 'canon', 'cadete', 'estrella', 'blindaje', 'zapador', 'pollo', 'trampilla', 'senuelo', 'bomba_fetida', 'intendente', 'corneta', 'medico', 'fogata', 'repostero', 'trampolin', 'aturdidor', 'picante', 'granada_hielo', 'ventisca', 'quitanieves', 'red_pesca', 'mina_naval', 'abrojos', 'perro', 'amplificador', 'faro', 'ventilador', 'aplastador']);
const CORTO = new Set(['cuerpo', 'sonico']);
function dps(id) {
  const def = SOLDADOS[id]; const d = def.disparo;
  if (SIN_USO.has(id) || CORTO.has(def.tipo)) return 0;
  if (d && (def.tipo === 'tirador' || def.tipo === 'lanzador')) {
    let v = (d.danio * (d.rafaga || 1)) / d.intervalo;
    if (d.perfora) v *= 1.4; if (d.filas) v *= d.filas.length; if (d.salpicadura) v += (d.salpicadura / d.intervalo) * 1.5;
    if (d.alcance) v *= 0.5; if (d.ralentizar || d.ralentiza || d.congela || d.aturde) v *= 1.2; if (d.objetivos) v *= 1.8;
    if (d.empuje) v *= 1.15; if (d.atras) v *= 1.05; if (d.variante === 'pegote') v *= 1.3; if (d.fuego) v *= 1.2;
    return v;
  }
  if (def.llama) return (def.llama.danio / def.llama.intervalo) * (def.llama.alcance > 3 ? 1.8 : 0);
  if (def.laser) return (def.laser.danio / def.laser.intervalo) * 1.6;
  if (def.rayo) return ((def.rayo.danio * def.rayo.saltos) / def.rayo.intervalo) * 0.7;
  if (def.plasma) return def.plasma.danio / (def.plasma.carga + 0.6);
  if (def.opera) return (def.opera.danio / def.opera.intervalo) * 5;
  return 0;
}
const esAA = (id) => !!(SOLDADOS[id].disparo && SOLDADOS[id].disparo.antiaereo) || SOLDADOS[id].tipo === 'electricista';
const VOLADORES = new Set(['globo', 'dron', 'jetpack']);

/** Elige las cartas (espacios) como lo haría un jugador razonable. */
function mazo(m, n, modo) {
  const mu = MUNDOS.find((x) => x.id === m); const nv = mu.niveles[n - 1];
  const tengo = desbloqueados(m, n); const esp = mu.espacios;
  const cartas = [];
  const add = (id) => { if (id && tengo.includes(id) && !cartas.includes(id) && cartas.length < esp) cartas.push(id); };
  add(m === 3 && tengo.includes('pinche') ? 'pinche' : 'cocinero');
  const tiradores = tengo.filter((id) => dps(id) > 0);
  // el tirador barato tiene que frenar solo a un zombi rápido al principio: se compara el daño a un único objetivo
  const dps1 = (id) => (SOLDADOS[id].rayo ? SOLDADOS[id].rayo.danio / SOLDADOS[id].rayo.intervalo : dps(id));
  const baratos = tiradores.filter((id) => SOLDADOS[id].coste <= 125).sort((a, b) => dps1(b) / SOLDADOS[b].coste - dps1(a) / SOLDADOS[a].coste);
  add(baratos[0] || 'pistolero');
  if (modo === 'vago' || modo === 'nada') return cartas;
  if (m === 3) add('cocinero');
  if (mu.marea && (nv.mareaMin || 5) < 6) add('balsa');
  if (nv.pool.some((z) => VOLADORES.has(z))) add(tiradores.filter(esAA).sort((a, b) => dps(b) - dps(a))[0]);
  const fuertes = tiradores.filter((id) => SOLDADOS[id].coste <= 350 && id !== cartas[1]).sort((a, b) => dps(b) - dps(a));
  add(fuertes[0]); add(fuertes[1]);
  if (nv.tumbas) add('zapador'); // las tumbas frenan las balas, tapan casillas y escupen zombis en cada oleada masiva
  // Jefe (último nivel del mundo): el dinamitero junto al Zombot le pega en 3 filas a la vez (3 × 1800).
  if (n === mu.niveles.length) add('dinamitero');
  add(['bombardeo', 'pirotecnia', 'dinamitero', 'avalancha', 'torpedero'].find((id) => tengo.includes(id)));
  add(['muro_alto', 'iglu', 'sacos', 'valla', 'escudo_energia', 'antidisturbios', 'salvavidas'].find((id) => tengo.includes(id)));
  if (mu.viento) add(tengo.includes('sopa') ? 'sopa' : 'estufa');
  add('mina'); add(fuertes[2]); add('dinamitero'); add(fuertes[3]);
  return cartas;
}

// ---------------- Lógica dentro de la página ----------------
async function jugarEnPagina({ m, n, cartas, modo, seed, dpsTabla, aaTabla, mareaMin, dif }) {
  const G = window.__gvz; const S = G.cfg.SOLDADOS;
  let s0 = seed >>> 0;
  Math.random = () => { s0 = (s0 + 0x6d2b79f5) >>> 0; let t = s0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  if (!G.stage.__renderOrig) { G.stage.__renderOrig = G.stage.render; }
  G.stage.render = () => {};
  await G.jugar(m, n - 1, cartas, false, dif);
  const t0 = performance.now();
  while (!(G.game && G.game.state === 'playing')) { await new Promise((r) => setTimeout(r, 50)); if (performance.now() - t0 > 60000) return { error: 'no arranca' }; }
  const g = G.game; g.paused = true;
  if (window.__sinJefe) g.nivel.jefe = false; // diagnóstico: el mismo nivel sin Zombot
  window.__traza = []; window.__diag = window.__diagOn ? {} : null; const ini = g.raciones; let asesino = null; const loseOrig = g._lose.bind(g); g._lose = (z) => { asesino = `${z.id}@f${z.r}${z.volando ? ' volando' : ''}`; loseOrig(z); }; let gastado = 0; let minX = 99; const racT = {}; let colocados = 0; const tankT = [];
  const gens = cartas.filter((id) => S[id].tipo === 'generador');
  const tir = cartas.filter((id) => dpsTabla[id] > 0);
  const baratoT = tir.slice().sort((a, b) => S[a].coste - S[b].coste)[0];
  const fuertesT = tir.slice().sort((a, b) => dpsTabla[b] - dpsTabla[a]);
  const aa = cartas.filter((id) => aaTabla[id]);
  const voladores = g.nivel.pool.some((z) => ['globo', 'dron', 'jetpack'].includes(z));
  const muro = cartas.find((id) => S[id].tipo === 'muro');
  const instant = cartas.filter((id) => ['explosivo', 'avalancha', 'torpedo'].includes(S[id].tipo));
  const tieneMina = cartas.includes('mina'), balsa = cartas.includes('balsa');
  const calor = cartas.find((id) => id === 'estufa');
  const maxC = g.marea ? Math.max(1, Math.ceil(mareaMin - 0.5) - 1) : 8;
  const listo = (id) => id && g.cooldowns[id] <= 0 && g.raciones >= S[id].coste;
  const poner = (id, c, r) => {
    if (!listo(id) || c < 0 || c > 8 || !g._puedeColocar(id, c, r)) return false;
    g.raciones -= S[id].coste; gastado += S[id].coste; g.cooldowns[id] = S[id].recarga; g._placeSoldier(id, c, r); colocados++; if (window.__traza) window.__traza.push([Math.round(g.time), id, c, r, Math.round(g.raciones)]); return true;
  };
  const vivos = () => g.zombies.filter((z) => !z.dying && !z.jefeSeg && !z.bajoTierra);
  const enFila = (r) => g.soldiers.filter((s) => s.r === r);
  const dpsFila = (r) => g.soldiers.reduce((a, s) => a + ((s.r === r || (s.def.disparo && s.def.disparo.filas && Math.abs(s.r - r) <= 1)) && !s.inactivo ? (dpsTabla[s.id] || 0) * (s.stack || 1) : 0), 0);
  // Intenta poner un soldado de tierra en la fila r, columnas desde..hasta (usa balsa si hace falta).
  const ponerFila = (id, r, desde = 1, hasta = 5) => {
    for (let c = desde; c <= Math.min(hasta, maxC); c++) if (poner(id, c, r)) return true;
    if (balsa && g.marea) for (let c = maxC + 1; c <= hasta; c++) {
      const s = g.grid[r][c];
      if (s && s.id === 'balsa') { if (poner(id, c, r)) return true; continue; }
      if (!s && g._esAgua(c) && poner('balsa', c, r)) return false;
    }
    return false;
  };
  const tick = () => {
    for (const p of [...g.pickups]) if (p.state === 'ground') g._collect(p);
    for (const s of [...g.soldiers]) if (s.id === 'pollo') g._removeSoldier(s, true);
    const zs = vivos();
    for (const z of zs) if (!z.volando) minX = Math.min(minX, z.x);
    const amenaza = [0, 1, 2, 3, 4].map((r) => zs.filter((z) => z.r === r).reduce((a, z) => a + (z.hp + z.armor) * (1 + (9 - z.x) / 6), 0));
    const nGen = g.soldiers.filter((s) => s.def.tipo === 'generador').length;
    const nTir = g.soldiers.filter((s) => dpsTabla[s.id] > 0).length;
    if (modo === 'vago' || modo === 'nada') {
      for (let r = 0; r < 5 && nTir < (modo === 'nada' ? 0 : 3); r++) if (zs.some((z) => z.r === r && z.x < 9) && !enFila(r).some((s) => dpsTabla[s.id] > 0) && ponerFila(baratoT, r, 1, 3)) return;
      if (nGen < 10) for (const [c, r] of [[0, 2], [0, 1], [0, 3], [0, 0], [0, 4], [1, 2], [1, 1], [1, 3], [1, 0], [1, 4]]) if (poner(gens[0], c, r)) return;
      return;
    }
    // 1. emergencias: zombi muy cerca o volador sin antiaéreo → explosivo
    for (let r = 0; r < 5; r++) {
      const cerca = zs.filter((z) => z.r === r && ((!z.volando && z.x < 2.6) || (z.volando && z.x < 3.5 && !enFila(r).some((s) => aaTabla[s.id]))));
      const peso = cerca.reduce((a, z) => a + z.hp + z.armor, 0);
      if (!cerca.length || (peso < 350 && !cerca.some((z) => z.volando))) continue;
      const z = cerca.sort((a, b) => a.x - b.x)[0];
      for (const id of instant) {
        const def = S[id];
        if (def.tipo === 'explosivo' && !def.explosivo.linea) { const c = Math.round(z.x); if (poner(id, c, r) || poner(id, c - 1, r) || poner(id, c + 1, r)) break; }
        else { let ok = false; for (let c = 0; c <= 8 && !ok; c++) ok = poner(id, c, r); if (ok) break; }
      }
    }
    // 1b. mina delante de un zombi pesado (tarda en armarse: ~3 casillas de margen)
    if (tieneMina) for (const z of zs) if (!z.volando && z.hp + z.armor >= 600 && z.x > 4.5 && z.x < 8.5) {
      const c = Math.round(z.x - 3.6); if (c >= 1 && !g.soldiers.some((s) => s.id === 'mina' && s.r === z.r && s.c < z.x) && poner('mina', c, z.r)) break;
    }
    // 2. antiaéreo
    let faltaAA = false;
    for (let r = 0; r < 5; r++) if (aa.length && zs.some((z) => z.r === r && z.volando && !z.bajoTierra) && !enFila(r).some((s) => aaTabla[s.id])) { let ok = false; for (const id of aa) if ((ok = ponerFila(id, r))) break; faltaAA = faltaAA || !ok; }
    if (faltaAA) return; // ahorrar para el antiaéreo
    // antiaéreo preventivo en niveles con voladores (2 por fila si hay jetpacks)
    if (aa.length && voladores && nGen >= 5) {
      const porFila = g.nivel.pool.includes('jetpack') ? 2 : 1;
      for (let r = 0; r < 5; r++) if (enFila(r).filter((s) => aaTabla[s.id]).length < porFila) { for (const id of aa) if (ponerFila(id, r)) break; break; }
    }
    // 2b. jefe: explosivos contra el Zombot apenas se planta (como haría una persona)
    const j = g.jefe;
    if (j && !j.muerto && j.x <= 9.3) {
      if (cartas.includes('dinamitero')) for (const r of [1, 3, 2, 0, 4]) if (poner('dinamitero', 8, r)) break;
      const linea = instant.find((id) => S[id].explosivo && S[id].explosivo.linea);
      if (linea && listo(linea)) { const r = amenaza.indexOf(Math.max(...amenaza)); let ok = false; for (let c = 8; c >= 0 && !ok; c--) ok = poner(linea, c, r); }
    }
    // 3. filas sin defensa con zombis
    let pendiente = false;
    for (let r = 0; r < 5; r++) if (amenaza[r] > 0 && dpsFila(r) === 0) pendiente = !(ponerFila(baratoT, r) || ponerFila(fuertesT[0], r)) || pendiente;
    if (pendiente) return; // ahorrar para defender esa fila antes que cocinar
    // 4. cocinas
    const objetivoGen = g.nivel.sinCielo ? 9 : 8;
    if (nGen < objetivoGen) {
      const g2 = gens.slice().sort((a, b) => S[a].coste - S[b].coste);
      for (const [c, r] of [[0, 2], [0, 1], [0, 3], [0, 0], [0, 4], [1, 2], [1, 1], [1, 3], [1, 0], [1, 4]]) { if (g.grid[r][c]) continue; for (const id of g2) if (poner(id, c, r)) break; break; }
    }
    // 4b. zapador: desarmar tumbas (las más adelantadas primero) cuando ya hay economía y defensa
    if (cartas.includes('zapador') && nGen >= 5 && nTir >= 3 && g.raciones >= 125 && g.tumbas.length) {
      const t = g.tumbas.slice().sort((a, b) => a.c - b.c)[0]; poner('zapador', t.c, t.r);
    }
    // 5. calor (Ártico): una estufa por fila detrás de los tiradores
    if (calor) for (let r = 0; r < 5; r++) if (nTir >= 5 && !enFila(r).some((s) => s.def.calor)) { if (ponerFila(calor, r, 1, 3)) break; }
    // 6. muros delante de filas amenazadas
    if (muro) {
      const rs = [0, 1, 2, 3, 4].sort((a, b) => amenaza[b] - amenaza[a]);
      for (const r of rs) if (amenaza[r] > 0 && dpsFila(r) >= 25 && !enFila(r).some((s) => s.def.tipo === 'muro' && s.alive !== false)) { if (ponerFila(muro, r, 6, 7)) break; }
    }
    // 7. reforzar la fila con más amenaza relativa (o la más débil si no hay amenaza)
    // dps necesario: vida acumulada de los zombis de la fila / tiempo que tardan en llegar a la columna 1
    const necesita = [0, 1, 2, 3, 4].map((r) => {
      let acc = 0, mx = 0;
      for (const z of zs.filter((z) => z.r === r).sort((a, b) => a.x - b.x)) { acc += z.hp + z.armor; mx = Math.max(mx, acc / Math.max(4, (z.x - 1.5) / Math.max(0.12, z.def.velocidad || 0.2))); }
      return mx;
    });
    const base = g.wave.idx > 0 ? Math.min(90, 12 + g.wave.idx * 5) : 0;
    const score = [0, 1, 2, 3, 4].map((r) => necesita[r] * 1.4 + base - dpsFila(r));
    const r = score.indexOf(Math.max(...score));
    const mejor = fuertesT.find((id) => S[id].coste <= g.raciones && g.cooldowns[id] <= 0);
    const urgente = necesita[r] * 1.1 > dpsFila(r);
    const ahorrar = fuertesT[0] && S[fuertesT[0]].coste > g.raciones && !urgente;
    if (score[r] > 0 && mejor && (!ahorrar || mejor === fuertesT[0])) ponerFila(mejor, r);
    else if (score[r] <= 0 && g.raciones >= 2 * S[fuertesT[0]].coste) ponerFila(fuertesT[0], score.indexOf(Math.max(...score)));
    // 8. minas por delante
    if (tieneMina && nTir >= 5 && g.raciones >= 125) { const r2 = amenaza.indexOf(Math.max(...amenaza)); ponerFila('mina', r2, 7, g.nivel.jefe ? 7 : 8); }
  };
  let pasos = 0;
  const DT = 1 / 40;
  while (g.state === 'playing' && g.time < 1800) {
    for (let k = 0; k < 400 && g.state === 'playing'; k++) {
      g._step(DT); pasos++;
      if (pasos % 10 === 0) { tick(); for (let r = 0; r < 5; r++) { const tk = g.tanks[r]; if ((!tk || tk.state !== 'idle') && !tankT.some((x) => x[1] === r)) tankT.push([Math.round(g.time), r, g.soldiers.filter((s) => s.r === r).map((s) => s.id[0] + s.c).join('')]); } }
      const t = Math.round(g.time);
      if (t % 60 === 0 && !(t in racT)) racT[t] = [Math.round(g.raciones), Math.round(g.raciones + gastado - ini)];
      if (window.__diag && t % 10 === 0 && !window.__diag[t]) { const zs = g.zombies.filter((z) => !z.dying && !z.jefeSeg); window.__diag[t] = `t${t} ol${g.wave.idx} rac${Math.round(g.raciones)} gen${g.soldiers.filter((s) => s.def.tipo === 'generador').length} sol${g.soldiers.length} z${zs.length}(${zs.map((z) => z.id[0] + z.r + '@' + z.x.toFixed(0)).join(',')}) jefe${g.jefe ? Math.round(g.jefe.hp) : '-'} tq${g.tanks.filter((tk) => !tk || tk.state !== 'idle').length}`; }
    }
    await new Promise((res) => setTimeout(res, 0));
  }
  const tanques = g.tanks.filter((tk) => !tk || tk.state !== 'idle').length;
  const res = { estado: g.state, t: Math.round(g.time), oleada: `${g.wave.idx}/${g.wave.total}`, tanques, minX: +minX.toFixed(2),
    ganado: Math.round(g.raciones + gastado - ini), colocados, jefeHp: g.jefe ? Math.round(g.jefe.hp) : null, asesino, tankT, racT, diag: window.__diag ? Object.values(window.__diag) : undefined, traza: window.__traza.filter((x) => x[0] < (window.__trazaT || 100)).map((x) => x.join(":")).join(" ") };
  return res;
}

const browser = await chromium.launch({ args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] });
const resultados = [];
let page = null;
async function nuevaPagina() {
  if (page) await page.close().catch(() => {});
  page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.on('pageerror', (e) => console.error('pageerror', e.message));
  await page.goto('http://localhost:' + (process.env.PUERTO || 5310) + '/', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  await page.waitForTimeout(3000);
  // AJUSTE: código JS que se evalúa en la página antes de jugar (p. ej. probar cambios de MUNDOS sin tocar config.js)
  if (process.env.AJUSTE) await page.evaluate(process.env.AJUSTE);
  if (process.env.SINJEFE) await page.evaluate(() => { window.__sinJefe = true; });
  if (process.env.DIAG) await page.evaluate(() => { window.__diagOn = true; });
  if (process.env.TRAZA) await page.evaluate((t) => { window.__trazaT = t; }, Number(process.env.TRAZA));
}
await nuevaPagina();
const dpsTabla = Object.fromEntries(Object.keys(SOLDADOS).map((id) => [id, dps(id)]));
const aaTabla = Object.fromEntries(Object.keys(SOLDADOS).map((id) => [id, esAA(id)]));
for (const [m, n] of niveles) for (const modo of modos) for (const seed of semillas) {
  const cartas = mazo(m, n, modo);
  const mareaMin = MUNDOS[m - 1].niveles[n - 1].mareaMin || 5;
  let r = null;
  for (let intento = 0; intento < 3 && !r; intento++) {
    try { r = await page.evaluate(jugarEnPagina, { m, n, cartas, modo, seed, dpsTabla, aaTabla, mareaMin, dif }); }
    catch (e) { console.error(`reintento ${m}-${n} ${modo} s${seed}:`, e.message.split('\n')[0]); await nuevaPagina(); }
  }
  r = { nivel: `${m}-${n}`, dif, modo, seed, cartas: cartas.join(' '), ...(r || { error: 'fallo' }) };
  resultados.push(r);
  console.log(JSON.stringify(r));
  if (out) fs.writeFileSync(out, JSON.stringify(resultados, null, 1));
}
await browser.close();

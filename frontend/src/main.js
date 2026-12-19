// Punto de entrada: carga, menú, intro cinematográfica, partida, pausa y reinicio.
import '@fontsource/lilita-one';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import * as THREE from 'three';
import { createStage } from './core/stage.js';
import { CamRig } from './core/camrig.js';
import { GAME_CAMERA, MENU_CAMERA, ZOMBIE_YAW } from './core/cameras.js';
import { buildField } from './models/environment/campo.js';
import { buildModelOpt, MODELS, precalentar } from './models/index.js';
import { liberarFusionadas } from './models/optimizar.js';
import { HUD } from './ui/hud.js';
import { makeThumbs } from './ui/thumbs.js';
import { Game } from './game/game.js';
import { SOLDADOS, ZOMBIS, MUNDOS, construirNivel } from './game/config.js';
import { progreso } from './game/progreso.js';
import { aplicarAmbiente, actualizarAmbiente } from './core/ambiente.js';
import { MOVIL, CALIDAD, CAIDAS_GPU, iniciarMovil, registrarCaidaGpu, gpuEstable } from './core/movil.js';
import { setEscenario } from './models/environment/lib.js';
import { setEscalaTexturas } from './core/toon.js';
import { setDetalle } from './core/three-lod.js';

const NULL_AUDIO = { unlock() {}, sfx() {}, music() {}, setVolumes() {} };
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));

const app = document.getElementById('app');
const hudRoot = document.createElement('div'); hudRoot.id = 'hud'; document.body.appendChild(hudRoot);
const loader = document.createElement('div'); loader.id = 'cargando'; loader.className = 'cartoon';
loader.innerHTML = 'Preparando la trinchera...<div class="barra"><div></div></div>';
document.body.appendChild(loader);
const setLoad = (k) => (loader.querySelector('.barra div').style.width = k * 100 + '%');

iniciarMovil();
setDetalle(CALIDAD.detalle);
setEscalaTexturas(CALIDAD.texturas);
setEscenario({ densidad: CALIDAD.densidad, contornosChicos: CALIDAD.contornosChicos !== false });
const stage = createStage(app, CALIDAD);
const rig = new CamRig(stage.camera);
const hud = new HUD(hudRoot);
let audio = NULL_AUDIO;
let volumes = { music: 0.5, sfx: 0.8 };
let game = null;
let field = null;
// Escenario por mundo (models/environment/campo.js → buildField(tema)).
const TEMAS = ['trinchera', 'ciudad', 'noche', 'desierto', 'futuro', 'puerto', 'artico', 'castillo', 'rock'];
function ponerCampo(tema) {
  if (field && field.tema === tema) return;
  if (field) { stage.scene.remove(field.root); field.root.traverse((o) => { o.geometry && o.geometry.dispose(); }); }
  field = buildField(tema); field.tema = tema;
  stage.scene.add(field.root);
  const f = field.root.userData.fog;
  if (f) { stage.scene.fog = f; field.fogBase = { color: f.color.clone(), near: f.near, far: f.far }; }
}
// El ambiente de luz del mundo pisa la niebla; si el escenario trae la suya, se respeta.
function nieblaDelCampo() {
  const b = field && field.fogBase, f = stage.scene.fog;
  if (b && f) { f.color.copy(b.color); f.near = b.near; f.far = b.far; }
}
let decor = [];
let sombraT = 0;

// Retratos de tarjetas y HUD: imágenes ya generadas (public/retratos, con tools/retratos.mjs).
// Generarlos al cargar es lento y en celulares puede no terminar nunca; sólo se generan los que falten.
const LISTA_RETRATOS = () => [
  ...Object.keys(SOLDADOS).map((id) => ({ key: id, id })),
  ...Object.keys(ZOMBIS).map((id) => ({ key: 'z_' + id, id, yaw: -Math.PI / 2 - 0.5, action: 'idle', ...(id === 'rapel' ? { alto: 2.2 } : {}) })),
  { key: 'racion', id: 'racion', yaw: 0.3, action: 'idle' },
  { key: 'cabeza', id: 'recluta', yaw: -Math.PI / 2 - 0.4, fit: 'head', action: 'idle' },
];
async function cargarRetratos() {
  const lista = LISTA_RETRATOS(), base = import.meta.env.BASE_URL + 'retratos/';
  let hay = {};
  try { const r = await fetch(base + 'index.json', { cache: 'no-cache' }); if (r.ok) hay = (await r.json()).archivos || {}; } catch { /* sin índice */ }
  const out = {}, faltan = [];
  for (const it of lista) { if (hay[it.key]) out[it.key] = base + hay[it.key]; else faltan.push(it); }
  if (faltan.length) { try { Object.assign(out, makeThumbs(faltan)); } catch (e) { console.warn('retratos:', e); } }
  return out;
}

async function boot() {
  setLoad(0.1);
  try { audio = (await import('./audio/audio.js')).audio || NULL_AUDIO; } catch (e) { console.warn('Audio no disponible todavía', e); }
  const p = await progreso.cargar();
  if (p.ajustes) volumes = { music: p.ajustes.musica ?? volumes.music, sfx: p.ajustes.efectos ?? volumes.sfx };
  audio.setVolumes(volumes);
  setLoad(0.3);
  marcarEtapa('escenario');
  ponerCampo('trinchera');
  stage.aimSun(4, 0, 2);
  setLoad(0.5);
  await sleep(0.05);
  marcarEtapa('retratos');
  hud.setThumbs(await cargarRetratos());
  hud.onSfx = (n) => audio.sfx(n);
  setLoad(1);
  marcarEtapa('menu');
  showMenu();
  // Celular: los shaders se compilan en segundo plano (KHR_parallel_shader_compile) en vez de todos de golpe.
  if (CALIDAD.ligero && stage.renderer.compileAsync) await stage.renderer.compileAsync(stage.scene, stage.camera).catch(() => {});
  else stage.renderer.compile(stage.scene, stage.camera);
  await sleep(0.3);
  loader.classList.add('oculta');
  setTimeout(() => loader.remove(), 700);
  window.__ready = true;
  marcarEtapa('menu-listo');
}

function clearDecor() { for (const d of decor) { stage.scene.remove(d.root); liberarFusionadas(d.root); } decor = []; }
function addDecor(id, x, z, action = 'idle', yaw = ZOMBIE_YAW) {
  const m = buildModelOpt(id); m.root.position.set(x, 0, z); m.root.rotation.y = yaw; m.play(action);
  stage.scene.add(m.root); decor.push(m); return m;
}

let showMapaTrasMenu = false;
function showMenu() {
  if (showMapaTrasMenu) { showMapaTrasMenu = false; menuScene(); return showMapa(); }
  menuScene();
  hud.showMenu(() => { audio.unlock(); audio.sfx('boton'); showMapa(); });
}
function menuScene() {
  clearDecor();
  ponerCampo('trinchera');
  aplicarAmbiente(stage, 'dia');
  rig.set(MENU_CAMERA);
  rig.startOrbit(new THREE.Vector3(5, 0.6, 2), 7.5, 3.2, 0.06);
  addDecor('recluta', 7.2, 1.5, 'walk'); addDecor('casco', 8.4, 2.6, 'idle');
  if (!CALIDAD.minimo) { addDecor('blindado', 9.4, 1.0, 'idle'); addDecor('abanderado', 6.4, 3.2, 'walk'); }
  addDecor('pistolero', 2, 2, 'idle', -0.5);
  if (!CALIDAD.minimo) { addDecor('ametrallador', 1, 1, 'idle', -0.5); addDecor('cocinero', 0, 3, 'idle', -0.5); }
  hud.showBank(false);
  audio.music('menu');
}

let actual = null; // { nivel, soldados }
let mundoIdx = 0;
const mundoDesbloqueado = (i) => i === 0 || progreso.siguiente(MUNDOS[i - 1].id) >= MUNDOS[i - 1].niveles.length || location.search.includes('todo');
function showMapa() {
  while (mundoIdx > 0 && !mundoDesbloqueado(mundoIdx)) mundoIdx--;
  const mundo = MUNDOS[mundoIdx];
  hud.showBank(false);
  hud.showMapa(mundo, progreso, {
    onPrev: mundoIdx > 0 ? () => { mundoIdx--; showMapa(); } : null,
    onNext: mundoIdx < MUNDOS.length - 1 && mundoDesbloqueado(mundoIdx + 1) ? () => { mundoIdx++; showMapa(); } : null,
    onBack: () => showMenu(),
    onPick: (idx) => {
      audio.sfx('boton');
      const nivel = construirNivel(mundo.id, idx);
      const disponibles = progreso.datos.desbloqueados.filter((id) => SOLDADOS[id]);
      const lanzar = (soldados) => { actual = { nivel, soldados }; startGame(true); };
      if (disponibles.length <= nivel.espacios) lanzar(disponibles);
      else hud.showSeleccion({ disponibles, espacios: nivel.espacios, zombis: nivel.pool, nombre: nivel.nombre, onConfirm: lanzar, onBack: showMapa });
    },
  });
}

async function startGame(cinematic) {
  if (game) { game.dispose(); game = null; }
  clearDecor();
  const nivel = { ...actual.nivel, soldados: actual.soldados };
  ponerCampo(TEMAS[(nivel.mundo || 1) - 1] || 'trinchera');
  aplicarAmbiente(stage, nivel.ambiente);
  nieblaDelCampo();
  hud.buildCards(nivel.soldados);
  // Prepara los modelos del nivel antes de empezar (la primera vez tarda un poco; después queda guardado).
  const tiposZ = [...new Set(nivel.oleadas.flatMap((o) => (Array.isArray(o) ? o : o.zombis)))];
  const aviso = document.createElement('div'); aviso.id = 'cargando'; aviso.className = 'cartoon';
  aviso.innerHTML = 'Desplegando tropas...<div class="barra"><div></div></div>';
  const mostrarAviso = setTimeout(() => document.body.appendChild(aviso), 250);
  marcarEtapa('precalentar');
  await precalentar([...nivel.soldados, ...tiposZ, 'minitanque', 'racion', 'tumba', 'blindaje'], stage,
    (k) => (aviso.querySelector('.barra div').style.width = k * 100 + '%'));
  clearTimeout(mostrarAviso); aviso.remove();
  marcarEtapa('partida');
  game = new Game({ stage, hud, audio, nivel, camRig: rig });
  hud.onSelect = (id) => game && game.select(id);
  const total = nivel.oleadas.length;
  hud.setFlags(nivel.oleadas.map((o, i) => (!Array.isArray(o) && o.masiva ? (i + 1) / total : null)).filter((x) => x !== null), nivel.nombre);
  hud.setProgress(0);
  audio.music('batalla');
  if (cinematic) {
    // Presentación: la cámara muestra a los zombis que vienen y vuelve a la trinchera.
    const tipos = [...new Set(nivel.oleadas.flatMap((o) => (Array.isArray(o) ? o : o.zombis)))];
    tipos.forEach((id, i) => addDecor(id, 10.6 + (i % 2) * 0.9 + Math.random() * 0.3, 0.6 + i * 0.95, 'idle'));
    await rig.tween({ pos: [9.5, 6.5, 10.5], target: [10.5, 0.4, 2.2], fov: 32 }, 1.6);
    await sleep(1.8);
    await rig.tween(GAME_CAMERA, 1.4);
    clearDecor();
  } else {
    await rig.tween(GAME_CAMERA, 0.6);
  }
  hud.showBank(true);
  audio.sfx('primera_oleada', { volume: 0.5 });
  await hud.banner('¡PREPARADOS!', 'listo', 0.7);
  await hud.banner('¡LISTOS!', 'listo', 0.7);
  hud.banner('¡A LA TRINCHERA!', '', 1.0);
  game.begin();
}

hud.onEnd = (what) => {
  hud.closeScreen('fin');
  const gano = game && game.state === 'won';
  if (gano) {
    const nuevo = progreso.ganar(actual.nivel);
    game.dispose(); game = null;
    hud.showBank(false);
    if (what === 'menu') return showMenu();
    if (nuevo) { audio.sfx('victoria'); hud.showRecompensa(nuevo, () => { menuScene(); showMapa(); }); }
    else showMapa();
    return;
  }
  if (what === 'retry') startGame(false);
  else { if (game) { game.dispose(); game = null; } showMenu(); }
};

function togglePause() {
  if (!game || game.state !== 'playing') return;
  if (game.paused) { game.paused = false; hud.closeScreen('pausa'); return; }
  game.paused = true;
  hud.showPause({
    volumes,
    onVolume: (v) => { volumes = v; audio.setVolumes(v); fetch('/api/progreso', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ajustes: { musica: v.music, efectos: v.sfx } }) }).catch(() => {}); },
    onResume: () => togglePause(),
    onRestart: () => { hud.closeScreen('pausa'); startGame(false); },
    onMenu: () => { hud.closeScreen('pausa'); game.dispose(); game = null; showMapaTrasMenu = true; showMenu(); },
  });
}
hudRoot.querySelector('#btn-pausa').addEventListener('click', togglePause);
hudRoot.querySelector('#btn-vel').addEventListener('click', (e) => {
  if (!game) return;
  game.speed = game.speed === 1 ? 2 : 1;
  e.currentTarget.textContent = 'x' + game.speed; e.currentTarget.classList.toggle('activo', game.speed === 2);
});
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (game && game.selected) game.select(null); else togglePause(); } });

// ---- Input sobre el canvas ----
const ndc = new THREE.Vector2();
const toNdc = (e) => ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
const canvas = stage.renderer.domElement;
canvas.addEventListener('pointermove', (e) => { if (game) canvas.style.cursor = game.pointerMove(toNdc(e)); });
canvas.addEventListener('pointerdown', (e) => { audio.unlock(); if (game) game.pointerDown(toNdc(e), e.button); });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// Si la GPU corta el contexto WebGL (falta de memoria de video, otra app, el sistema), Chrome muestra una cara triste.
// En celulares: se anota la caída y se recarga sola en calidad mínima. Si ya estaba en mínima, se muestra un aviso
// con los datos del equipo para poder diagnosticarlo. En PC: aviso con botón para recargar.
let avisoGpu = null;
function datosGpu() {
  try {
    const gl = stage.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    return (ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) || '?';
  } catch { return '?'; }
}
const GPU = datosGpu();
let etapa = 'inicio';
const marcarEtapa = (e) => { etapa = e; try { localStorage.setItem('gvz-gpu-etapa', e); } catch { /* nada */ } };
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  console.warn('WebGL: contexto perdido en', etapa);
  if (avisoGpu) return;
  if (MOVIL) registrarCaidaGpu();
  const auto = MOVIL && !CALIDAD.minimo;
  avisoGpu = document.createElement('div'); avisoGpu.id = 'cargando'; avisoGpu.className = 'cartoon';
  avisoGpu.innerHTML = auto
    ? 'Ajustando los gráficos a tu celular...'
    : 'Se reinició el video del dispositivo<div style="font-size:.6em;margin:.6em 0">Tu progreso quedó guardado.</div><button class="btn-grande">Recargar</button>'
      + `<div style="font:12px monospace;opacity:.6;margin-top:1.2em;text-shadow:none">GPU: ${GPU.replace(/</g, '')} · etapa: ${etapa} · caídas: ${CAIDAS_GPU + 1}</div>`;
  const btn = avisoGpu.querySelector('button'); if (btn) btn.addEventListener('click', () => location.reload());
  document.body.appendChild(avisoGpu);
  if (auto) setTimeout(() => location.reload(), 1200);
});
canvas.addEventListener('webglcontextrestored', () => console.warn('WebGL: contexto recuperado'));

// ---- Bucle principal ----
let t = 0, last = performance.now(), estable = false;
stage.renderer.setAnimationLoop(() => {
  const now = performance.now(); const dt = Math.min((now - last) / 1000, 1 / 20); last = now;
  t += dt;
  if (!estable && t > 180) { estable = true; gpuEstable(); }
  if (field) field.update(dt, t);
  actualizarAmbiente(t);
  for (const d of decor) d.update(dt, t);
  if (game) game.update(dt);
  rig.update(dt, game ? game.vfx.shake : 0);
  // En celulares los personajes no proyectan sombra: el mapa de sombras (escenario quieto) se rehace cada tanto.
  if (CALIDAD.sombraCada) {
    stage.renderer.shadowMap.autoUpdate = false;
    sombraT -= dt; if (sombraT <= 0) { sombraT = CALIDAD.sombraCada; stage.renderer.shadowMap.needsUpdate = true; }
  }
  stage.render();
});

boot();
window.__gvz = { stage,
  get game() { return game; }, hud, progreso, cfg: { SOLDADOS, ZOMBIS, MUNDOS }, modelos: { MODELS, buildModelOpt },
  /** tools/retratos.mjs: genera todos los retratos. */
  generarRetratos: () => makeThumbs(LISTA_RETRATOS(), 'image/webp', 0.88),
  /** Pruebas: jugar un nivel directamente. */
  jugar(mundo = 1, idx = 3, soldados = Object.keys(SOLDADOS), cine = false) { hud.closeScreen('menu'); hud.closeScreen('mapa'); actual = { nivel: construirNivel(mundo, idx), soldados }; return startGame(cine); },
  startGame(cine = false) { if (!actual) actual = { nivel: construirNivel(1, 3), soldados: ['cocinero', 'pistolero', 'ametrallador', 'mortero', 'bazuca', 'sacos', 'dinamitero', 'mina'] }; return startGame(cine); },
};

// ---- PWA: service worker (public/sw.js), sólo en producción: el servidor de desarrollo no se toca ----
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  // la primera visita carga todo antes de que el SW tome el control: se le pasa la lista para que lo guarde
  try { performance.setResourceTimingBufferSize(2000); } catch { /* opcional */ }
  const registrarSW = () => navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).then((reg) => {
    const urls = performance.getEntriesByType('resource').map((e) => e.name).filter((u) => u.startsWith(location.origin));
    if (reg.active) reg.active.postMessage({ tipo: 'precargar', urls });
  }).catch((e) => console.warn('Service worker:', e));
  if (document.readyState === 'complete') registrarSW(); else window.addEventListener('load', registrarSW);
}

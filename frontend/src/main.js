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
import { SOLDADOS, ZOMBIS, MUNDOS, DIFICULTAD, construirNivel } from './game/config.js';
import { progreso } from './game/progreso.js';
import { aplicarAmbiente, actualizarAmbiente } from './core/ambiente.js';
import { MOVIL, CALIDAD, CAIDAS_GPU, iniciarMovil, registrarCaidaGpu, gpuEstable,
  CALIDAD_ELEGIDA, CALIDAD_FORZADA, CALIDAD_DEGRADADA, CALIDAD_NOMBRE, elegirCalidad } from './core/movil.js';
import { Tutorial } from './ui/tutorial.js';
import { setEscenario } from './models/environment/lib.js';
import { setEscalaTexturas } from './core/toon.js';
import { setDetalle } from './core/three-lod.js';

const NULL_AUDIO = {
  unlock() {}, sfx() {}, music() {}, setVolumes() {},
  // mismas consultas que audio.js, para que game.js no tenga que importar nada de audio
  sonidoSoldado() { return null; },
  sonidoZombi(id, t) { return { nombre: { voz: 'gemido', muerte: 'zombi_muere', mordisco: 'mordisco' }[t], pitch: 1 }; },
};
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));

const app = document.getElementById('app');
const hudRoot = document.createElement('div'); hudRoot.id = 'hud'; document.body.appendChild(hudRoot);
// Pantalla de carga: está en index.html (aparece antes de que carguen los módulos); acá se informa el avance real.
const setLoad = (k, txt) => { try { window.__carga && window.__carga(k, txt); } catch { /* sin pantalla */ } };

iniciarMovil();
setDetalle(CALIDAD.detalle);
setEscalaTexturas(CALIDAD.texturas);
setEscenario({ densidad: CALIDAD.densidad, contornosChicos: CALIDAD.contornosChicos !== false });
const stage = createStage(app, CALIDAD);
const rig = new CamRig(stage.camera);
const hud = new HUD(hudRoot);
let audio = NULL_AUDIO;
let volumes = { music: 0.5, sfx: 0.8 };
let mudo = false;
const aplicarAudio = () => audio.setVolumes(mudo ? { music: 0, sfx: 0 } : volumes);
// Volumen y silencio se guardan con el progreso (backend + copia local) y se aplican en vivo.
let tGuardarAudio = 0;
function guardarAudio() {
  progreso.datos.ajustes = { ...(progreso.datos.ajustes || {}), musica: volumes.music, efectos: volumes.sfx, mudo };
  clearTimeout(tGuardarAudio); tGuardarAudio = setTimeout(() => progreso.guardar(), 400);
}
// Tutorial del Día 1: se muestra la primera vez (localStorage 'gvz-tutorial') y se puede repetir desde Opciones.
const LS_TUTO = 'gvz-tutorial';
const tutorialVisto = () => { try { return localStorage.getItem(LS_TUTO) === 'visto'; } catch { return true; } };
const marcarTutorial = (v) => { try { if (v) localStorage.setItem(LS_TUTO, 'visto'); else localStorage.removeItem(LS_TUTO); } catch { /* nada */ } };
let tutorial = null, tutoForzado = false;
function cortarTutorial() { if (tutorial) { const t = tutorial; tutorial = null; t.onFin = null; t.terminar(false); } }
function iniciarTutorial() {
  cortarTutorial();
  tutorial = new Tutorial(hudRoot, hud.thumbs.ametrallador, () => { marcarTutorial(true); tutorial = null; });
  tutorial.start(game);
}
let calElegida = CALIDAD_ELEGIDA;
function abrirOpciones(enPartida) {
  hud.showOpciones({
    calidad: { elegida: calElegida, arranque: CALIDAD_ELEGIDA, actual: CALIDAD_NOMBRE, forzada: CALIDAD_FORZADA, degradada: CALIDAD_DEGRADADA },
    audio: { ...volumes, mute: mudo },
    onCalidad: (v) => { calElegida = v; elegirCalidad(v); },
    onAudio: ({ music, sfx, mute }) => { volumes = { music, sfx }; mudo = mute; aplicarAudio(); guardarAudio(); },
    enPartida,
    dificultad: progreso.dificultad,
    onNuevaCampana: enPartida ? null : () => { hud.closeScreen('menu'); nuevaCampana(); },
    // en partida sólo se ofrece en el Día 1 (el tutorial explica ese nivel); desde el menú, siempre
    onTutorial: enPartida && !(game && game.nivel && game.nivel.id === '1-1') ? null : () => {
      marcarTutorial(false);
      if (enPartida) { hud.closeScreen('pausa'); game.paused = false; iniciarTutorial(); return; }
      hud.closeScreen('menu'); audio.unlock();
      tutoForzado = true; actual = { nivel: construirNivel(1, 0, dif()), soldados: ['cocinero', 'pistolero'] }; startGame(true);
    },
  });
}
// Dificultad fija de la campaña (Normal hasta que se elija).
const dif = () => progreso.dificultad || 'normal';
/** Empezar a jugar: si la campaña todavía no tiene dificultad, se elige primero (y queda fija). */
function irAlMapa() {
  if (progreso.dificultad) return showMapa();
  hud.showDificultad({ onPick: (d) => { progreso.elegirDificultad(d); showMapa(); }, onBack: () => showMenu() });
}
function nuevaCampana() {
  hud.confirmar({ titulo: '¿CAMPAÑA NUEVA?', texto: 'Se borran los niveles ganados, los soldados reclutados y las medallas. Vas a elegir la dificultad de nuevo.',
    si: 'EMPEZAR DE CERO', no: 'MEJOR NO', onSi: () => { progreso.reiniciar(); mundoIdx = 0; irAlMapa(); }, onNo: () => showMenu() });
}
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
  if (p.ajustes) { volumes = { music: p.ajustes.musica ?? volumes.music, sfx: p.ajustes.efectos ?? volumes.sfx }; mudo = !!p.ajustes.mudo; }
  aplicarAudio();
  setLoad(0.3, 'Cavando la trinchera...');
  marcarEtapa('escenario');
  ponerCampo('trinchera');
  stage.aimSun(4, 0, 2);
  setLoad(0.5, 'Peinando a los soldados...');
  await sleep(0.05);
  marcarEtapa('retratos');
  hud.setThumbs(await cargarRetratos());
  hud.onSfx = (n) => audio.sfx(n);
  setLoad(0.75, 'Calentando la olla...');
  marcarEtapa('menu');
  showMenu();
  if (CALIDAD_DEGRADADA) setTimeout(() => hud.aviso('⚠ Tu equipo se trabó con los gráficos: bajamos a <b>Mínima</b> por seguridad. Podés cambiarlo en Opciones.', 7), 1200);
  // Celular: los shaders se compilan en segundo plano (KHR_parallel_shader_compile) en vez de todos de golpe.
  if (CALIDAD.ligero && stage.renderer.compileAsync) await stage.renderer.compileAsync(stage.scene, stage.camera).catch(() => {});
  else stage.renderer.compile(stage.scene, stage.camera);
  setLoad(0.95, '¡Firmes!');
  await sleep(0.3);
  if (window.__cargaFin) window.__cargaFin(); else document.getElementById('arranque')?.remove();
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
  hud.showMenu(() => { audio.unlock(); audio.sfx('boton'); irAlMapa(); }, () => { audio.unlock(); abrirOpciones(false); });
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
// Detrás del mapa se ve el escenario del mundo elegido. Armarlo cuesta (sobre todo en el celular):
// se espera a que el jugador deje de pasar mundos con las flechas antes de reconstruirlo.
let tEscenaMapa = 0;
function escenaDelMapa(mundo, demora) {
  clearTimeout(tEscenaMapa);
  const aplicar = () => {
    if (game || !hudRoot.querySelector('#mapa:not(.oculta)')) return; // ya se fue del mapa
    const tema = TEMAS[mundo.id - 1] || 'trinchera';
    if (field && field.tema === tema) return;
    clearDecor(); // los personajes del menú son de la trinchera (al volver al menú, menuScene los repone)
    ponerCampo(tema);
    aplicarAmbiente(stage, mundo.ambiente || 'dia');
    nieblaDelCampo();
  };
  if (demora) tEscenaMapa = setTimeout(aplicar, demora); else aplicar();
}
// Enemigos que de verdad aparecen en el nivel (las oleadas, no sólo el pool: p. ej. el recluta de relleno).
function zombisDelNivel(nivel) {
  const vistos = new Set();
  for (const o of nivel.oleadas || []) for (const id of (Array.isArray(o) ? o : o.zombis) || []) vistos.add(id);
  const orden = [...(nivel.pool || []).filter((id) => vistos.has(id)), ...[...vistos].filter((id) => !(nivel.pool || []).includes(id))];
  return orden.length ? orden : nivel.pool;
}

function showMapa(cambioDeMundo = false) {
  while (mundoIdx > 0 && !mundoDesbloqueado(mundoIdx)) mundoIdx--;
  const mundo = MUNDOS[mundoIdx];
  hud.showBank(false);
  hud.showMapa(mundo, progreso, {
    onPrev: mundoIdx > 0 ? () => { audio.sfx('tarjeta'); mundoIdx--; showMapa(true); } : null,
    onNext: mundoIdx < MUNDOS.length - 1 && mundoDesbloqueado(mundoIdx + 1) ? () => { audio.sfx('tarjeta'); mundoIdx++; showMapa(true); } : null,
    onBack: () => showMenu(),
    onPick: (idx) => {
      audio.sfx('boton');
      const nivel = construirNivel(mundo.id, idx, dif());
      const disponibles = progreso.datos.desbloqueados.filter((id) => SOLDADOS[id]);
      const lanzar = (soldados) => { actual = { nivel, soldados }; startGame(true); };
      if (disponibles.length <= nivel.espacios) lanzar(disponibles);
      else hud.showSeleccion({ disponibles, espacios: nivel.espacios, zombis: zombisDelNivel(nivel), nombre: nivel.nombre, onConfirm: lanzar, onBack: () => showMapa() });
    },
  });
  escenaDelMapa(mundo, cambioDeMundo ? (CALIDAD.ligero ? 650 : 300) : 0);
}

async function startGame(cinematic) {
  cortarTutorial();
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
  audio.music(game.pistaMusica('batalla')); // cada mundo tiene su color musical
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
  const cartel = hud.banner('¡A LA TRINCHERA!', '', 1.0);
  game.begin();
  // el tutorial arranca cuando se va el cartel (no encima)
  if (nivel.id === '1-1' && (tutoForzado || !tutorialVisto())) {
    const g = game;
    cartel.then(() => { if (game === g && g.state === 'playing' && !tutorial) iniciarTutorial(); });
  }
  tutoForzado = false;
}

// Tras perder: con 2 derrotas seguidas en el mismo nivel se ofrece bajar la dificultad (no en Fácil ni en el tutorial).
hud.alPerder = () => {
  const n = actual ? progreso.perder(actual.nivel.id) : 0;
  return n >= 2 && actual.nivel.dificultad === dif() ? progreso.masFacil() : null;
};
hud.onEnd = (what, arg) => {
  cortarTutorial();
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
  if (what === 'bajar') {
    // "¿bajamos un cambio?": la única forma de cambiar la dificultad a mitad de campaña (sólo hacia abajo)
    progreso.elegirDificultad(arg);
    if (progreso.datos.derrotas) delete progreso.datos.derrotas[actual.nivel.id];
    actual = { ...actual, nivel: construirNivel(actual.nivel.mundo, actual.nivel.idx, arg) };
    hud.aviso(`${DIFICULTAD[arg].icono} Dificultad: <b>${DIFICULTAD[arg].nombre}</b>`, 3);
    return startGame(false);
  }
  if (what === 'retry') startGame(false);
  else { if (game) { game.dispose(); game = null; } showMenu(); }
};

function togglePause() {
  if (!game || game.state !== 'playing') return;
  if (game.paused) { if (hudRoot.querySelector('#opciones-p:not(.oculta)')) { hud.closeScreen('opciones-p'); return; } game.paused = false; hud.closeScreen('pausa'); return; }
  game.paused = true;
  hud.showPause({
    onOpciones: () => abrirOpciones(true),
    onResume: () => togglePause(),
    onRestart: () => { hud.closeScreen('pausa'); startGame(false); },
    onMenu: () => { hud.closeScreen('pausa'); cortarTutorial(); game.dispose(); game = null; showMapaTrasMenu = true; showMenu(); },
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
  // también se anota si la calidad se eligió a mano (el próximo arranque baja a la mínima y avisa)
  if (MOVIL || CALIDAD_ELEGIDA !== 'auto') registrarCaidaGpu();
  // Recargar enseguida tras cada caída hace que Chrome bloquee WebGL para el sitio (y el juego ya no arranca):
  // sólo una recarga automática cada 2 minutos; si se repite, se pide un toque y se espera a que la GPU se reponga.
  let ultimaAuto = 0; try { ultimaAuto = Number(sessionStorage.getItem('gvz-recarga-gpu')) || 0; } catch { /* nada */ }
  const auto = MOVIL && !CALIDAD.minimo && Date.now() - ultimaAuto > 120000;
  if (auto) try { sessionStorage.setItem('gvz-recarga-gpu', String(Date.now())); } catch { /* nada */ }
  avisoGpu = document.createElement('div'); avisoGpu.id = 'cargando'; avisoGpu.className = 'cartoon';
  avisoGpu.innerHTML = auto
    ? 'Ajustando los gráficos a tu celular...'
    : 'Se reinició el video del dispositivo<div style="font-size:.6em;margin:.6em 0">Tu progreso quedó guardado.</div><button class="btn-grande">Recargar</button>'
      + `<div style="font:12px monospace;opacity:.6;margin-top:1.2em;text-shadow:none">GPU: ${GPU.replace(/</g, '')} · etapa: ${etapa} · caídas: ${CAIDAS_GPU + 1}</div>`;
  const btn = avisoGpu.querySelector('button');
  if (btn) btn.addEventListener('click', () => { btn.disabled = true; btn.textContent = 'Un momento...'; setTimeout(() => location.reload(), 3000); });
  document.body.appendChild(avisoGpu);
  if (document.getElementById('arranque') && window.__cargaFin) window.__cargaFin(); // que la pantalla de carga no tape el aviso
  if (auto) setTimeout(() => location.reload(), 2500);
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
  if (tutorial) tutorial.update(dt * (game ? game.speed : 1));
  rig.update(dt, game ? game.vfx.shake : 0);
  // En celulares los personajes no proyectan sombra: el mapa de sombras (escenario quieto) se rehace cada tanto.
  if (CALIDAD.sombraCada) {
    stage.renderer.shadowMap.autoUpdate = false;
    sombraT -= dt; if (sombraT <= 0) { sombraT = CALIDAD.sombraCada; stage.renderer.shadowMap.needsUpdate = true; }
  }
  stage.render();
});

boot();
window.__gvz = { stage, calidad: { nombre: CALIDAD_NOMBRE, elegida: CALIDAD_ELEGIDA, forzada: CALIDAD_FORZADA, degradada: CALIDAD_DEGRADADA },
  get game() { return game; }, hud, progreso, cfg: { SOLDADOS, ZOMBIS, MUNDOS }, modelos: { MODELS, buildModelOpt },
  /** tools/retratos.mjs: genera todos los retratos. */
  generarRetratos: () => makeThumbs(LISTA_RETRATOS(), 'image/webp', 0.88),
  /** Pruebas: jugar un nivel directamente. */
  jugar(mundo = 1, idx = 3, soldados = Object.keys(SOLDADOS), cine = false, dificultad = dif()) {
    for (const p of ['menu', 'mapa', 'seleccion', 'fin', 'pausa', 'opciones-p', 'premio', 'dificultad', 'confirmar']) hud.closeScreen(p); actual = { nivel: construirNivel(mundo, idx, dificultad), soldados }; return startGame(cine); },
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

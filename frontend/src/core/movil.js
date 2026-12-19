// Adaptación a celulares/tablets: detección táctil, escala de la interfaz,
// pantalla completa + horizontal y aviso para girar el teléfono.
const mm = (q) => typeof matchMedia === 'function' && matchMedia(q).matches;

/** true en dispositivos táctiles sin mouse (celulares, tablets). */
export const MOVIL = mm('(pointer: coarse)') && !mm('(pointer: fine)');

// Registro de caídas de la GPU en este celular (localStorage 'gvz-gpu'):
//  - Si se cae en calidad celular → el próximo arranque usa la mínima.
//  - Tras un rato jugando en mínima sin problemas, se vuelve a probar la celular (una caída suelta no condena al equipo).
//  - Si se cae otra vez en celular después de ese reintento → queda en mínima ("fija").
const LS_GPU = 'gvz-gpu';
function leerGpu() { try { return { caidas: 0, reintento: false, fija: false, ...JSON.parse(localStorage.getItem(LS_GPU) || '{}') }; } catch { return { caidas: 0, reintento: false, fija: false }; } }
function guardarGpu(o) { try { localStorage.setItem(LS_GPU, JSON.stringify(o)); } catch { /* nada */ } }
const GPU_EST = leerGpu();
export const CAIDAS_GPU = GPU_EST.caidas;
/** Anota que la GPU cortó el contexto WebGL (el próximo arranque usa menos calidad). */
export function registrarCaidaGpu() {
  const e = leerGpu(); e.caidas++;
  if (!CALIDAD.minimo && e.reintento) e.fija = true;
  guardarGpu(e);
}
/** Llamar tras un rato de juego estable: si estaba en mínima (y no fija), el próximo arranque prueba la celular. */
export function gpuEstable() {
  const e = leerGpu();
  if (CALIDAD.minimo && !forzada && e.caidas > 0 && !e.fija) guardarGpu({ ...e, caidas: 0, reintento: true });
}
const forzada = typeof location !== 'undefined' && (location.search.match(/[?&]calidad=(\w+)/) || [])[1];

/**
 * Calidad de render según dispositivo.
 * PC: la de siempre (posprocesado con bloom, MSAA, sombras dinámicas).
 * Celular ("ligero"): render directo a pantalla sin posprocesado ni búferes intermedios, sin mapa de sombras
 * (los personajes ya tienen su sombra redonda), texturas a la mitad y resolución 1×.
 * Celular "mínimo" (tras una caída de la GPU, o ?calidad=minima): misma nitidez, pero escenario más liviano
 * (la mitad de pasto/flores/piedras, sin contornos en lo chico, menos segmentos y menos personajes en el menú).
 */
const PC = { pixelRatioCap: 2, shadowSize: 2048, samples: 4, detalle: 0.6, sombrasPj: true, sombraCada: 0, sombras: true, texturas: 1, densidad: 1 };
const CEL = { pixelRatioCap: 1, shadowSize: 0, samples: 0, detalle: 0.45, sombrasPj: false, sombraCada: 0, sombras: false, texturas: 0.5, densidad: 1, ligero: true };
const CEL_MIN = { ...CEL, detalle: 0.35, densidad: 0.45, contornosChicos: false, minimo: true };
// Calidad elegida en Opciones (localStorage 'gvz-calidad': alta | celular | minima; sin valor = automática).
// Prioridad: ?calidad= de la dirección > elegida en Opciones > detección automática.
// Si se eligió a mano y la GPU se cayó, igual se baja a la mínima por seguridad (CALIDAD_DEGRADADA avisa al jugador).
const LS_CAL = 'gvz-calidad';
const TIERS = { alta: PC, celular: CEL, minima: CEL_MIN };
function leerElegida() { try { const v = localStorage.getItem(LS_CAL); return TIERS[v] ? v : 'auto'; } catch { return 'auto'; } }
/** 'auto' | 'alta' | 'celular' | 'minima' (lo guardado en Opciones). */
export const CALIDAD_ELEGIDA = leerElegida();
/** Calidad pedida por la dirección (?calidad=), o null. */
export const CALIDAD_FORZADA = TIERS[forzada] ? forzada : null;
const automatica = MOVIL ? (GPU_EST.caidas > 0 || GPU_EST.fija ? 'minima' : 'celular') : 'alta';
const porCaida = CALIDAD_ELEGIDA !== 'auto' && CALIDAD_ELEGIDA !== 'minima' && (GPU_EST.caidas > 0 || GPU_EST.fija);
/** true si se eligió una calidad a mano pero, tras una caída de la GPU, se bajó a la mínima. */
export const CALIDAD_DEGRADADA = !CALIDAD_FORZADA && porCaida;
/** Nombre de la calidad en uso: 'alta' | 'celular' | 'minima'. */
export const CALIDAD_NOMBRE = CALIDAD_FORZADA || (CALIDAD_ELEGIDA === 'auto' ? automatica : porCaida ? 'minima' : CALIDAD_ELEGIDA);
export const CALIDAD = TIERS[CALIDAD_NOMBRE];
/** Guarda la calidad elegida (se aplica al recargar). Elegir a mano le da otra oportunidad a la GPU. */
export function elegirCalidad(v) {
  try {
    if (v === 'auto' || !TIERS[v]) localStorage.removeItem(LS_CAL); else localStorage.setItem(LS_CAL, v);
    if (v !== 'auto' && v !== 'minima') guardarGpu({ caidas: 0, reintento: false, fija: false });
  } catch { /* nada */ }
}

// La interfaz está diseñada a 1280×760; en pantallas más chicas se escala entera (CSS zoom).
const BASE_W = 1280, BASE_H = 760;
export let ESCALA_UI = 1;
function escalar() {
  const w = window.innerWidth, h = window.innerHeight;
  let k = Math.min(w / BASE_W, h / BASE_H);
  // En el celular dejamos todo un poco más grande que la proporción exacta para que se pueda tocar y leer.
  if (MOVIL) k *= 1.12;
  ESCALA_UI = Math.max(0.42, Math.min(1, k));
  document.documentElement.style.setProperty('--ui', ESCALA_UI.toFixed(3));
}

export function iniciarMovil() {
  document.documentElement.classList.toggle('movil', MOVIL);
  escalar();
  window.addEventListener('resize', escalar);
  window.addEventListener('orientationchange', () => setTimeout(escalar, 200));

  // Aviso de "girá el celular" (sólo se ve en vertical en táctiles, por CSS).
  const girar = document.createElement('div');
  girar.id = 'girar';
  girar.innerHTML = '<div class="tel">📱</div><div class="cartoon">¡Girá el celular!</div><p>Guerreros vs Zombis se juega en horizontal.</p>';
  document.body.appendChild(girar);

  if (!MOVIL) return;
  // Primer toque: pantalla completa y bloqueo en horizontal (donde el navegador lo permita).
  const pedir = () => {
    const el = document.documentElement;
    const fs = el.requestFullscreen || el.webkitRequestFullscreen;
    try {
      const p = fs && !document.fullscreenElement ? fs.call(el, { navigationUI: 'hide' }) : null;
      Promise.resolve(p).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {});
    } catch { /* iPhone u otros: sin pantalla completa */ }
  };
  window.addEventListener('pointerup', pedir, { once: true });
  // Si sale de pantalla completa, se vuelve a pedir en el siguiente toque.
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) window.addEventListener('pointerup', pedir, { once: true }); });
}

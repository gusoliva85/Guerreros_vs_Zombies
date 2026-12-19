// Adaptación a celulares/tablets: detección táctil, escala de la interfaz,
// pantalla completa + horizontal y aviso para girar el teléfono.
const mm = (q) => typeof matchMedia === 'function' && matchMedia(q).matches;

/** true en dispositivos táctiles sin mouse (celulares, tablets). */
export const MOVIL = mm('(pointer: coarse)') && !mm('(pointer: fine)');

// Si la GPU de este celular ya cortó el juego alguna vez, arranca directamente en la calidad mínima.
const LS_GPU = 'gvz-gpu-caidas';
const leerCaidas = () => { try { return +localStorage.getItem(LS_GPU) || 0; } catch { return 0; } };
export const CAIDAS_GPU = leerCaidas();
/** Anota que la GPU cortó el contexto WebGL (el próximo arranque usa menos calidad). */
export function registrarCaidaGpu() { try { localStorage.setItem(LS_GPU, String(leerCaidas() + 1)); } catch { /* nada */ } }
const forzada = typeof location !== 'undefined' && (location.search.match(/[?&]calidad=(\w+)/) || [])[1];

/**
 * Calidad de render según dispositivo.
 * PC: la de siempre (posprocesado con bloom, MSAA, sombras dinámicas).
 * Celular ("ligero"): render directo a pantalla sin posprocesado ni búferes intermedios, sin mapa de sombras
 * (los personajes ya tienen su sombra redonda), texturas a la mitad y resolución 1×.
 * Celular "mínimo" (tras una caída de la GPU, o ?calidad=minima): todavía menos resolución, detalle y texturas.
 */
const PC = { pixelRatioCap: 2, shadowSize: 2048, samples: 4, detalle: 0.6, sombrasPj: true, sombraCada: 0, sombras: true, texturas: 1 };
const CEL = { pixelRatioCap: 1, shadowSize: 0, samples: 0, detalle: 0.45, sombrasPj: false, sombraCada: 0, sombras: false, texturas: 0.5, ligero: true };
const CEL_MIN = { ...CEL, pixelRatioCap: 0.75, detalle: 0.3, texturas: 0.25, minimo: true };
export const CALIDAD = forzada === 'alta' ? PC
  : forzada === 'minima' ? CEL_MIN
  : forzada === 'celular' ? CEL
  : MOVIL ? (CAIDAS_GPU > 0 ? CEL_MIN : CEL) : PC;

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

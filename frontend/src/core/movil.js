// Adaptación a celulares/tablets: detección táctil, escala de la interfaz,
// pantalla completa + horizontal y aviso para girar el teléfono.
const mm = (q) => typeof matchMedia === 'function' && matchMedia(q).matches;

/** true en dispositivos táctiles sin mouse (celulares, tablets). */
export const MOVIL = mm('(pointer: coarse)') && !mm('(pointer: fine)');

/** Calidad de render según dispositivo. */
export const CALIDAD = MOVIL
  ? { pixelRatioCap: 1, shadowSize: 1024, samples: 0, detalle: 0.45, sombrasPj: false, sombraCada: 0.5, ligero: true }
  : { pixelRatioCap: 2, shadowSize: 2048, samples: 4, detalle: 0.6, sombrasPj: true, sombraCada: 0 };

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

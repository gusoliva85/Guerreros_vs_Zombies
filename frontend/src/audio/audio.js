// API pública de audio de "Guerreros vs Zombis".
// Todo se sintetiza en tiempo real con Web Audio API (sin archivos de audio).
//
//   audio.unlock()                      crea/reanuda el AudioContext (idempotente)
//   audio.sfx(name, {volume, pitch, pan})
//   audio.music('menu' | 'batalla' | 'oleada' | null)   con fundido cruzado
//   audio.setVolumes({ music, sfx })    0..1
import { createEngine } from './engine.js';
import { SFX } from './sfx.js';
import { TRACKS } from './music.js';

const LOOKAHEAD_MS = 50;     // periodo del planificador
const SCHEDULE_AHEAD = 0.4;  // segundos programados por adelantado (margen ante cuadros lentos: sin cortes)

let engine = null;
let timer = null;
let wantedTrack = null;
const volumes = { music: 0.5, sfx: 0.8 };

function tick() {
  if (engine && engine.ctx.state === 'running') engine.pump(engine.ctx.currentTime + SCHEDULE_AHEAD);
}

function ensureTimer() {
  if (!timer) timer = setInterval(tick, LOOKAHEAD_MS);
}

export const audio = {
  unlock() {
    if (typeof window === 'undefined') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!engine) {
      try {
        const ctx = new AC({ latencyHint: 'interactive' });
        engine = createEngine(ctx);
        engine.setVolumes(volumes);
        ensureTimer();
        if (wantedTrack) engine.music(wantedTrack, { fade: 0.8 });
      } catch (err) {
        console.warn('[audio] no se pudo crear AudioContext', err);
        engine = null;
        return;
      }
    }
    if (engine.ctx.state === 'suspended' && !(typeof document !== 'undefined' && document.hidden)) {
      engine.ctx.resume().catch(() => {});
    }
  },

  sfx(name, opts) {
    if (!engine || engine.ctx.state === 'closed') return;
    if (typeof document !== 'undefined' && document.hidden) return;
    engine.sfx(name, opts || {});
  },

  music(track) {
    if (track != null && !TRACKS.includes(track)) { console.warn(`[audio] pista desconocida: ${track}`); return; }
    wantedTrack = track || null;
    if (!engine) return;
    engine.music(wantedTrack, { fade: track && engine.current ? 1.5 : 1.0 });
    tick();
  },

  setVolumes({ music, sfx } = {}) {
    if (music != null) volumes.music = Math.max(0, Math.min(1, +music || 0));
    if (sfx != null) volumes.sfx = Math.max(0, Math.min(1, +sfx || 0));
    if (engine) engine.setVolumes(volumes);
  },
};

// Nombres disponibles (útil para depuración/pruebas)
export const SFX_NAMES = Object.keys(SFX);
export const MUSIC_TRACKS = TRACKS;

// Desbloqueo automático en el primer gesto y pausa cuando la pestaña está oculta.
if (typeof window !== 'undefined') {
  const onGesture = () => audio.unlock();
  for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, onGesture, { capture: true, passive: true });
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (!engine) return;
      if (document.hidden) engine.ctx.suspend().catch(() => {});
      else engine.ctx.resume().catch(() => {});
    });
  }
}

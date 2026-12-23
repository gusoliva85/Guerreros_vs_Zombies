// API pública de audio de "Guerreros vs Zombis".
// Todo se sintetiza en tiempo real con Web Audio API (sin archivos de audio).
//
//   audio.unlock()                      crea/reanuda el AudioContext (idempotente)
//   audio.sfx(name, {volume, pitch, pan})
//   audio.music(pista | null, { quantize, resume })  fundido cruzado; pistas en music.js (menu, batalla_N, oleada_N, jefe, rock, balada, metal)
//                                       quantize: el cambio cae en un compás · resume: la pista retoma donde quedó
//   audio.setVolumes({ music, sfx })    0..1
//   audio.sonidoSoldado(id)             entrada de SONIDO_SOLDADO o null
//   audio.sonidoZombi(id, tipo)         { nombre, pitch } para 'voz' | 'muerte' | 'mordisco'
//
// Ruta liviana (celular, o ?audiolite=1 para probar en escritorio): menos voces, presupuesto
// de nodos más chico y voces sintetizadas más simples (ver engine.js y v.lite en synth.js).
import { createEngine } from './engine.js';
import { SFX, SONIDO_SOLDADO } from './sfx.js';
import { sonidoZombi } from './sfx_mundo.js';
import { TRACKS } from './music.js';
import { MOVIL } from '../core/movil.js';

const LITE = MOVIL || (typeof location !== 'undefined' && /[?&]audiolite=1\b/.test(location.search));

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
        const ctx = new AC({ latencyHint: LITE ? 'balanced' : 'interactive' });
        engine = createEngine(ctx, { live: true, raw: false, lite: LITE });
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

  music(track, opts = {}) {
    if (track != null && !TRACKS.includes(track)) { console.warn(`[audio] pista desconocida: ${track}`); return; }
    wantedTrack = track || null;
    if (!engine) return;
    engine.music(wantedTrack, { fade: track && engine.current ? 1.5 : 1.0, quantize: !!opts.quantize, resume: !!opts.resume });
    tick();
  },

  /** Solo para pruebas/depuración: contadores del motor ({ liveNodes, maxLiveNodes, dropped, ... }). */
  stats() { return engine ? engine.stats : null; },
  _motor() { return engine; },

  sonidoSoldado(id) { return SONIDO_SOLDADO[id] ?? null; },
  sonidoZombi(id, tipo) { return sonidoZombi(id, tipo); },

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

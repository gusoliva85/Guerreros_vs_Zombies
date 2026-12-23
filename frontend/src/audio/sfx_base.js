// Primitivas compartidas entre sfx.js, sfx_armas.js y music.js.
// Este módulo importa SOLO de synth.js: así nadie arma un ciclo de imports
// (sfx.js -> sfx_armas.js -> sfx.js) que rompía con TDZ según el orden de carga.
import { tone, burst } from './synth.js';

// Disparo genérico: chasquido + cuerpo + grave + cola reverberada
export function gunshot(v, o) {
  const { size = 1, bright = 1, tail = 1, pan = 0 } = o;
  // transitorio
  burst(v, { kind: 'white', a: 0.0005, d: 0.006, peak: 0.6, filters: [{ type: 'highpass', f: 2500 * bright }], pan });
  // crack
  burst(v, { kind: 'white', a: 0.001, d: 0.045 * size, peak: 0.85, filters: [{ type: 'bandpass', f: 2600 * bright, f2: 1400 * bright, glide: 0.05, Q: 1.2 }, { shaper: 3 }], pan, rev: 0.25 });
  // cuerpo (pegada)
  burst(v, { kind: 'pink', a: 0.001, d: 0.11 * size, peak: 0.9, filters: [{ type: 'lowpass', f: 2200 * bright, f2: 500, glide: 0.09, Q: 0.8 }, { shaper: 4 }], pan });
  tone(v, { f: 170 * bright, f2: 48, glide: 0.09, a: 0.001, d: 0.13 * size, peak: 0.95, pan });
  // cola
  const e = burst(v, { kind: 'brown', t0: 0.01, a: 0.01, d: 0.35 * tail, peak: 0.28, filters: [{ type: 'lowpass', f: 900, f2: 250, glide: 0.35 }], pan, rev: 0.6 }).end;
  return e + 0.3 * tail;
}

// Golpe de caja (compartido con la música)
export function snareHit(v, t0, vel = 1, tone_ = 1) {
  burst(v, { t0, kind: 'white', a: 0.001, d: 0.09 + 0.07 * vel, peak: 0.55 * vel, filters: [{ type: 'highpass', f: 1100 }, { type: 'peaking', f: 3200, Q: 1, gain: 5 }], rev: 0.15, dest: v.snareDest });
  if (tone_ > 0) tone(v, { t0, f: 200, f2: 160, glide: 0.04, a: 0.001, d: 0.06, peak: 0.45 * vel * tone_, type: 'triangle', dest: v.snareDest });
}

// Música: instrumentos de banda militar caricaturesca + secuenciador con lookahead.
// Pistas: menu, batalla_N / oleada_N (N = mundo 1..8; 'batalla'/'oleada' = Mundo 1), jefe, rock, balada, metal.
import { tone, burst, ping, brass, env, connectOut, midiHz, rand, shaper, wave } from './synth.js';
import { snareHit } from './sfx_base.js';

// ---------------------------------------------------------------------------
// Ayudantes para instrumentos armados a mano (pocos nodos: el juego corre en celulares)
// ---------------------------------------------------------------------------
const EPS = 0.0001;
const clampF = (f) => Math.max(20, Math.min(20000, f));
function osc(v, f, t, stop, type = 'sawtooth', det = 0, wav = null) {
  const o = v.ctx.createOscillator();
  if (wav) o.setPeriodicWave(wav); else o.type = type;
  o.frequency.setValueAtTime(f, t); if (det) o.detune.value = det;
  o.start(t); o.stop(stop);
  return o;
}
// VCA: ataque, caída al sostén y relajación. Devuelve [ganancia, fin]
function vca(v, t, dur, peak, { a = 0.005, sus = 0.7, r = 0.06, dk = 0.1 } = {}) {
  const g = v.ctx.createGain(), p = g.gain;
  p.setValueAtTime(EPS, t); p.linearRampToValueAtTime(peak, t + a);
  p.linearRampToValueAtTime(peak * sus, t + a + dk);
  const hold = Math.max(t + a + dk, t + dur);
  p.setValueAtTime(peak * sus, hold); p.exponentialRampToValueAtTime(EPS, hold + r); p.setValueAtTime(0, hold + r + 0.001);
  return [g, hold + r];
}
function lowpass(v, t, f, f2 = 0, glide = 0, Q = 1) {
  const b = v.ctx.createBiquadFilter(); b.type = 'lowpass'; b.Q.value = Q;
  b.frequency.setValueAtTime(clampF(f), t);
  if (f2) b.frequency.exponentialRampToValueAtTime(clampF(f2), t + glide);
  return b;
}
// Distorsión de guitarra: curva cacheada y sin sobremuestreo (barata)
function fuzz(v, amount) { const ws = shaper(v, amount); ws.oversample = 'none'; return ws; }

// ---------------------------------------------------------------------------
// Instrumentos (t absoluto, dur en segundos, vel 0..1)
// ---------------------------------------------------------------------------
const INST = {
  tuba(v, t, m, dur, vel) {
    brass(v, { t0: t, f: midiHz(m), dur: Math.max(0.08, dur), peak: 0.42 * vel, bright: 3.2 + vel * 1.5, scoop: -35, spread: 4, a: 0.018, r: 0.05, sus: 0.7, Q: 2 });
    tone(v, { t0: t, f: midiHz(m), a: 0.015, hold: Math.max(0, dur - 0.08), d: 0.08, peak: 0.28 * vel });
  },
  horn(v, t, ms, dur, vel, pan = 0) { // "pah": acorde corto de metales
    ms.forEach((m, i) => brass(v, { t0: t, f: midiHz(m), dur: Math.max(0.07, dur), peak: 0.1 * vel, bright: 3 + vel * 2.5, scoop: -25, a: 0.012, r: 0.05, sus: 0.55, pan: pan + (i - 1) * 0.25, rev: 0.12 }));
  },
  brassLead(v, t, m, dur, vel) {
    brass(v, { t0: t, f: midiHz(m), dur, peak: 0.17 * vel, bright: 5, vib: dur > 0.3 ? [5.5, 16, 0.18] : null, scoop: -40, a: 0.02, r: 0.05, pan: -0.15, rev: 0.2 });
  },
  piccolo(v, t, m, dur, vel) {
    const f = midiHz(m);
    const o = { t0: t, a: 0.025, hold: Math.max(0, dur - 0.07), d: 0.07, pan: 0.18, rev: 0.25, vib: dur > 0.22 ? [6, 14, 0.12] : null };
    tone(v, { ...o, f, peak: 0.12 * vel, type: 'triangle' });
    tone(v, { ...o, f, peak: 0.07 * vel });
    tone(v, { ...o, f: f * 2, peak: 0.012 * vel });
    burst(v, { t0: t, kind: 'white', a: 0.008, d: 0.05, peak: 0.05 * vel, filters: [{ type: 'bandpass', f: f * 2, Q: 3, noPitch: true }], pan: 0.18 }); // soplido
  },
  whistle(v, t, m, dur, vel, prev) { // silbido humano con portamento
    const f = midiHz(m);
    const from = prev ? midiHz(prev) : f;
    const ctx = v.ctx;
    const osc = ctx.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(f, t + Math.min(0.05, dur * 0.4));
    const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.3;
    lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(dur > 0.25 ? 22 : 4, t + Math.min(0.3, dur));
    l.connect(lg); lg.connect(osc.detune);
    const g = ctx.createGain();
    const end = env(g.gain, t, 0.03, 0.15 * vel, 0.08, Math.max(0, dur - 0.1));
    osc.connect(g); connectOut(v, g, { pan: 0.12, rev: 0.3 });
    osc.start(t); osc.stop(end + 0.05); l.start(t); l.stop(end + 0.05);
    burst(v, { t0: t, kind: 'white', a: 0.01, hold: Math.max(0, dur - 0.1), d: 0.06, peak: 0.025 * vel, filters: [{ type: 'bandpass', f, Q: 12, noPitch: true }], pan: 0.12 });
  },
  glock(v, t, m, dur, vel) {
    ping(v, { t0: t, f: midiHz(m), d: 0.7, peak: 0.09 * vel, partials: [[1, 1, 1], [2.76, 0.25, 0.35], [5.4, 0.12, 0.2]], pan: -0.25, rev: 0.35 });
  },
  kick(v, t, vel) { // bombo de banda
    tone(v, { t0: t, f: 95, f2: 46, glide: 0.1, a: 0.002, d: 0.32, peak: 0.75 * vel });
    burst(v, { t0: t, kind: 'brown', d: 0.1, peak: 0.35 * vel, filters: [{ type: 'lowpass', f: 400 }] });
  },
  snare(v, t, vel) { snareHit(v, t, vel * 0.75, 0.9); },
  crash(v, t, vel, choke = 1.4) {
    burst(v, { t0: t, kind: 'white', a: 0.002, d: choke, peak: 0.22 * vel, filters: [{ type: 'highpass', f: 4200 }, { type: 'peaking', f: 7500, Q: 1, gain: 4 }], rev: 0.3, pan: 0.3 });
  },
  hat(v, t, vel) {
    burst(v, { t0: t, kind: 'white', d: 0.035, peak: 0.12 * vel, filters: [{ type: 'highpass', f: 7500 }], pan: -0.3 });
  },
  tom(v, t, vel, f = 140) {
    tone(v, { t0: t, f, f2: f * 0.7, glide: 0.15, a: 0.002, d: 0.22, peak: 0.5 * vel });
    burst(v, { t0: t, kind: 'pink', d: 0.05, peak: 0.15 * vel, filters: [{ type: 'lowpass', f: 1500 }] });
  },

  // ---- Instrumentos de color por mundo -------------------------------------
  growlTpt(v, t, m, dur, vel) { // trompeta "sucia" de ciudad: growl rápido y más brillo
    brass(v, { t0: t, f: midiHz(m), dur, peak: 0.16 * vel, bright: 6.5, vib: [23, 20, 0], scoop: -80, a: 0.015, r: 0.05, pan: -0.15, rev: 0.15, Q: 3 });
  },
  hornMute(v, t, ms, dur, vel) { // metales con sordina: opacos, para la noche y el desierto
    ms.forEach((m, i) => brass(v, { t0: t, f: midiHz(m), dur: Math.max(0.07, dur), peak: 0.1 * vel, bright: 1.7 + vel, scoop: -15, a: 0.02, r: 0.06, sus: 0.5, pan: (i - 1) * 0.25, Q: 4, rev: 0.15 }));
  },
  lowFlute(v, t, m, dur, vel) { // flauta grave y soplada
    const f = midiHz(m);
    const o = { t0: t, a: 0.05, hold: Math.max(0, dur - 0.1), d: 0.1, pan: 0.15, rev: 0.35, vib: dur > 0.3 ? [4.6, 12, 0.2] : null };
    tone(v, { ...o, f, peak: 0.2 * vel });
    tone(v, { ...o, f, peak: 0.05 * vel, type: 'triangle' });
    burst(v, { t0: t, kind: 'white', a: 0.03, hold: Math.max(0, dur - 0.1), d: 0.08, peak: 0.025 * vel, filters: [{ type: 'bandpass', f: f * 2, Q: 4, noPitch: true }], pan: 0.15 });
  },
  oud(v, t, m, dur, vel) { // laúd punteado; en notas largas, trémolo de púa
    const f = midiHz(m);
    const n = dur > 0.4 ? Math.min(4, Math.floor(dur / 0.11)) : 1;
    for (let k = 0; k < n; k++) {
      const tk = t + k * (dur / n);
      tone(v, { t0: tk, f, type: 'sawtooth', a: 0.002, d: k === n - 1 ? Math.min(0.7, dur / n + 0.25) : dur / n + 0.04, peak: (k ? 0.14 : 0.2) * vel,
        filters: [{ type: 'lowpass', f: f * 6, f2: f * 1.4, glide: 0.22, Q: 2.5, noPitch: true }], pan: 0.12, rev: 0.25 });
    }
  },
  doum(v, t, vel, f = 115) { // darbuka grave
    tone(v, { t0: t, f, f2: f * 0.65, glide: 0.12, a: 0.002, d: 0.26, peak: 0.65 * vel });
    burst(v, { t0: t, kind: 'pink', d: 0.03, peak: 0.15 * vel, filters: [{ type: 'lowpass', f: 700 }] });
  },
  tek(v, t, vel) { // darbuka aguda (borde)
    burst(v, { t0: t, kind: 'white', a: 0.001, d: 0.045, peak: 0.4 * vel, filters: [{ type: 'bandpass', f: 3800, Q: 1.8 }], pan: 0.15 });
    tone(v, { t0: t, f: 620, a: 0.001, d: 0.035, peak: 0.18 * vel, type: 'triangle', pan: 0.15 });
  },
  riq(v, t, vel) { // sonajas de pandero
    burst(v, { t0: t, kind: 'white', a: 0.002, hold: 0.015, d: 0.05, peak: 0.08 * vel, filters: [{ type: 'highpass', f: 7000 }], pan: -0.3 });
  },
  brush(v, t, vel) { // escobilla sobre el redoblante (noche)
    burst(v, { t0: t, kind: 'pink', a: 0.006, d: 0.11, peak: 0.36 * vel, filters: [{ type: 'bandpass', f: 3200, Q: 0.7 }], rev: 0.1 });
  },
  rim(v, t, vel) { // golpe de aro
    tone(v, { t0: t, f: 1650, a: 0.001, d: 0.025, peak: 0.14 * vel, type: 'triangle' });
    burst(v, { t0: t, kind: 'white', a: 0.001, d: 0.02, peak: 0.2 * vel, filters: [{ type: 'bandpass', f: 2600, Q: 4 }], pan: 0.2 });
  },
  can(v, t, vel, f = 140) { // tacho de basura como tom (ciudad)
    ping(v, { t0: t, f: f * 2.4, d: 0.2, peak: 0.12 * vel, type: 'triangle', partials: [[1, 1, 1], [1.61, 0.6, 0.6], [2.33, 0.4, 0.4]] });
    burst(v, { t0: t, kind: 'white', d: 0.05, peak: 0.18 * vel, filters: [{ type: 'bandpass', f: 2000, Q: 1.5 }] });
  },
  clap(v, t, vel) {
    burst(v, { t0: t, kind: 'white', a: 0.001, d: 0.09, peak: 0.32 * vel, filters: [{ type: 'bandpass', f: 1400, Q: 1.2 }], rev: 0.2, pan: 0.1 });
  },
  synthLead(v, t, m, dur, vel) {
    const f = midiHz(m);
    const o = { t0: t, a: 0.006, hold: Math.max(0, dur - 0.06), d: 0.08, vib: dur > 0.3 ? [6, 14, 0.12] : null, pan: 0.15, rev: 0.25 };
    tone(v, { ...o, f, type: 'sawtooth', peak: 0.075 * vel, filters: [{ type: 'lowpass', f: f * 7, f2: f * 2.5, glide: 0.2, Q: 4, noPitch: true }] });
    tone(v, { ...o, f: f * 1.004, type: 'square', peak: 0.035 * vel, filters: [{ type: 'lowpass', f: f * 4, noPitch: true }] });
  },
  arp(v, t, m, dur, vel) { // arpegio de chips (sin reverb: barato)
    tone(v, { t0: t, f: midiHz(m), type: 'square', a: 0.002, d: 0.09, peak: 0.032 * vel, filters: [{ type: 'lowpass', f: 3000 }], pan: 0.35 });
  },
  synthBass(v, t, m, dur, vel) {
    const f = midiHz(m), hold = Math.max(0, dur - 0.06);
    tone(v, { t0: t, f, type: 'sawtooth', a: 0.004, hold, d: 0.07, peak: 0.3 * vel, filters: [{ type: 'lowpass', f: 750, f2: 230, glide: 0.16, Q: 6, noPitch: true }] });
    tone(v, { t0: t, f, a: 0.004, hold, d: 0.07, peak: 0.26 * vel });
  },
  zap(v, t, vel, f = 140) { // "tom" láser
    tone(v, { t0: t, f: f * 4, f2: f * 0.8, glide: 0.12, type: 'square', a: 0.001, d: 0.14, peak: 0.12 * vel, filters: [{ type: 'lowpass', f: 2500 }] });
  },
  accordion(v, t, m, dur, vel) { // acordeón musette: dos lengüetas desafinadas
    const f = midiHz(m), stop = t + dur + 0.15;
    const [g] = vca(v, t, dur, 0.07 * vel, { a: 0.025, sus: 0.85, r: 0.07 });
    osc(v, f, t, stop, 'sawtooth', -11).connect(g); osc(v, f, t, stop, 'square', 11).connect(g);
    const lp = lowpass(v, t, f * 5, 0, 0, 0.8); g.connect(lp); connectOut(v, lp, { pan: 0.15, rev: 0.2 });
  },
  concertina(v, t, ms, dur, vel) { // acordes de fuelle (reemplaza al "pah")
    const stop = t + dur + 0.15;
    const [g] = vca(v, t, dur, 0.05 * vel, { a: 0.02, sus: 0.8, r: 0.06 });
    ms.forEach((m, i) => osc(v, midiHz(m), t, stop, 'sawtooth', i % 2 ? 9 : -9).connect(g));
    const lp = lowpass(v, t, 2200, 0, 0, 0.7); g.connect(lp); connectOut(v, lp, { pan: -0.15, rev: 0.15 });
  },
  shipBell(v, t, m, dur, vel) {
    ping(v, { t0: t, f: midiHz(m), d: 1.6, peak: 0.08 * vel, partials: [[1, 1, 1], [2, 0.45, 0.6], [2.76, 0.3, 0.4], [5.4, 0.12, 0.2]], pan: 0.3, rev: 0.45 });
  },
  celesta(v, t, m, dur, vel) {
    ping(v, { t0: t, f: midiHz(m), d: 1.1, peak: 0.13 * vel, partials: [[1, 1, 1], [2, 0.22, 0.45], [4.01, 0.08, 0.2]], pan: 0.1, rev: 0.35 });
  },
  sleigh(v, t, vel) { // cascabeles de trineo
    burst(v, { t0: t, kind: 'white', a: 0.004, d: 0.09, peak: 0.08 * vel, filters: [{ type: 'bandpass', f: 7200, Q: 1.6 }], pan: 0.35 });
  },
  recorder(v, t, m, dur, vel) { // flauta dulce / pífano medieval: hueca y con "chiff"
    const f = midiHz(m);
    const o = { t0: t, a: 0.03, hold: Math.max(0, dur - 0.07), d: 0.07, pan: -0.1, rev: 0.3, vib: dur > 0.3 ? [5, 9, 0.15] : null };
    tone(v, { ...o, f, peak: 0.16 * vel });
    tone(v, { ...o, f: f * 3, peak: 0.014 * vel });
    burst(v, { t0: t, kind: 'white', a: 0.004, d: 0.04, peak: 0.07 * vel, filters: [{ type: 'bandpass', f: f * 3, Q: 2, noPitch: true }], pan: -0.1 });
  },
  lute(v, t, ms, dur, vel) { // laúd rasgueado (reemplaza al "pah")
    ms.forEach((m, i) => {
      const f = midiHz(m);
      tone(v, { t0: t + i * 0.018, f, type: 'sawtooth', a: 0.002, d: 0.45, peak: 0.06 * vel, filters: [{ type: 'lowpass', f: f * 7, f2: f * 1.3, glide: 0.25, Q: 1.5, noPitch: true }], pan: -0.25 + i * 0.12, rev: 0.2 });
    });
  },
  timp(v, t, m, dur, vel) { // timbal afinado a la fundamental
    let f = midiHz(m); while (f < 80) f *= 2;
    tone(v, { t0: t, f, f2: f * 0.985, glide: 0.5, a: 0.003, d: 0.8, peak: 0.5 * vel, rev: 0.2 });
    tone(v, { t0: t, f: f * 1.5, a: 0.003, d: 0.35, peak: 0.12 * vel });
    burst(v, { t0: t, kind: 'brown', d: 0.07, peak: 0.3 * vel, filters: [{ type: 'lowpass', f: 500 }] });
  },
  tamb(v, t, vel) { // pandereta
    burst(v, { t0: t, kind: 'white', a: 0.002, hold: 0.02, d: 0.07, peak: 0.09 * vel, filters: [{ type: 'bandpass', f: 9000, Q: 1 }], pan: 0.3 });
  },

  // ---- Mundo 9: rock, balada y metal -----------------------------------------
  gtrLead(v, t, m, dur, vel) { // guitarra eléctrica distorsionada con "slide" de entrada y vibrato
    const f = midiHz(m), stop = t + dur + 0.15;
    const a = osc(v, f * 0.985, t, stop), b = osc(v, f * 0.985, t, stop, 'square', 9);
    for (const o of [a, b]) o.frequency.exponentialRampToValueAtTime(f, t + 0.035);
    if (dur > 0.25) {
      const l = osc(v, 5.8, t, stop, 'sine'), lg = v.ctx.createGain();
      lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(30, t + Math.min(dur, 0.35));
      l.connect(lg); lg.connect(a.detune); lg.connect(b.detune);
    }
    const mix = v.ctx.createGain(); mix.gain.value = 0.8; a.connect(mix); b.connect(mix);
    const ws = fuzz(v, 6), lp = lowpass(v, t, 3400, 0, 0, 1.2);
    const [g] = vca(v, t, dur, 0.07 * vel, { a: 0.004, sus: 0.8, r: 0.1 });
    mix.connect(ws); ws.connect(lp); lp.connect(g); connectOut(v, g, { pan: 0.2, rev: 0.22 });
  },
  power(v, t, ms, dur, vel) { // power chord (raíz + quinta); corto = palm mute
    const stop = t + dur + 0.1, mute = dur < 0.12;
    const mix = v.ctx.createGain(); mix.gain.value = 0.6;
    ms.slice(0, 2).forEach((m, i) => osc(v, midiHz(m), t, stop, 'sawtooth', i ? 5 : -5).connect(mix));
    const ws = fuzz(v, 4), lp = lowpass(v, t, mute ? 700 : 2000, 0, 0, mute ? 2 : 1);
    const [g] = vca(v, t, dur, (mute ? 0.09 : 0.065) * vel, { a: 0.003, sus: 0.75, r: mute ? 0.04 : 0.06 });
    mix.connect(ws); ws.connect(lp); lp.connect(g); connectOut(v, g, { pan: -0.25, rev: 0.08 });
  },
  eBass(v, t, m, dur, vel) {
    const f = midiHz(m), hold = Math.max(0, dur - 0.06);
    tone(v, { t0: t, f, type: 'sawtooth', a: 0.004, hold, d: 0.08, peak: 0.22 * vel, filters: [{ type: 'lowpass', f: 1100, f2: 320, glide: 0.18, Q: 2, noPitch: true }] });
    tone(v, { t0: t, f, a: 0.004, hold, d: 0.08, peak: 0.3 * vel });
  },
  gtrClean(v, t, m, dur, vel) { // guitarra limpia de balada
    const f = midiHz(m), d = Math.max(0.4, dur + 0.35);
    tone(v, { t0: t, f, type: 'triangle', a: 0.003, d, peak: 0.16 * vel, vib: dur > 0.4 ? [5, 8, 0.2] : null, pan: 0.15, rev: 0.35 });
    tone(v, { t0: t, f, type: 'sawtooth', a: 0.003, d: 0.5, peak: 0.05 * vel, filters: [{ type: 'lowpass', f: f * 6, f2: f * 1.5, glide: 0.3, noPitch: true }], pan: 0.15 });
  },
  organ(v, t, ms, dur, vel) { // órgano de barras (colchón de la balada)
    const w = wave(v, 'organo', [1, 0.8, 0.5, 0.35, 0.12, 0.25, 0, 0.12]), stop = t + dur + 0.25;
    const [g] = vca(v, t, dur, 0.045 * vel, { a: 0.05, sus: 0.9, r: 0.18 });
    ms.forEach((m) => osc(v, midiHz(m), t, stop, 'sine', 0, w).connect(g));
    const lp = lowpass(v, t, 2600); g.connect(lp); connectOut(v, lp, { pan: -0.2, rev: 0.3 });
  },
  kickTight(v, t, vel) { // bombo seco para el doble pedal (un solo oscilador)
    tone(v, { t0: t, f: 135, f2: 52, glide: 0.05, a: 0.001, d: 0.11, peak: 0.6 * vel });
  },
};

// ---------------------------------------------------------------------------
// Material musical (Si bemol mayor)
// ---------------------------------------------------------------------------
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function nm(s) {
  const r = /^([A-G])(b|#)?(-?\d)$/.exec(s);
  return 12 * (+r[3] + 1) + NOTE[r[1]] + (r[2] === 'b' ? -1 : r[2] === '#' ? 1 : 0);
}
// "F4/2 Bb4/2 r/4 ..." -> [{m, s (inicio en 16avos), l}]
function parse(str) {
  const out = []; let s = 0;
  for (const tok of str.trim().split(/\s+/)) {
    if (tok === '|') continue;
    const [n, l] = tok.split('/'); const len = +l;
    if (n !== 'r') out.push({ m: nm(n), s, l: len });
    s += len;
  }
  return out;
}

const MEL_A = parse(`
  F4/2 Bb4/2 D5/4 D5/2 C5/2 Bb4/4 | C5/2 D5/2 Eb5/4 D5/2 C5/2 A4/4 |
  F4/2 A4/2 C5/4 C5/2 Bb4/2 A4/4  | Bb4/3 C5/1 D5/4 Bb4/4 r/4 |
  F4/2 Bb4/2 D5/4 F5/4 D5/4       | Eb5/2 D5/2 C5/2 Bb4/2 C5/4 G4/4 |
  A4/2 C5/2 F5/4 Eb5/2 C5/2 A4/4  | Bb4/4 F4/4 Bb4/4 r/4`);
// Final alternativo del A (compases 7-8) para la repetición
const MEL_A2_END = parse(`A4/2 C5/2 F5/4 G5/2 F5/2 Eb5/2 C5/2 | D5/4 C5/2 A4/2 Bb4/4 r/4`);
const MEL_B = parse(`
  G4/4 Bb4/4 Eb5/6 D5/2   | C5/2 Bb4/2 G4/4 Bb4/8 |
  A4/4 C5/4 F5/6 Eb5/2    | D5/2 C5/2 A4/4 F4/8 |
  G4/2 A4/2 Bb4/2 C5/2 D5/4 Eb5/4 | F5/4 D5/4 Bb4/4 G4/4 |
  C5/2 C5/2 D5/2 Eb5/2 F5/4 A4/4  | Bb4/2 C5/2 D5/2 Eb5/2 F5/4 r/4`);
// Contramelodía de metales para el B
const CTR_B = parse(`
  Eb4/8 G4/8 | Eb4/8 D4/8 | F4/8 A4/8 | F4/16 |
  D4/8 Bb3/8 | D4/16 | Eb4/8 C4/8 | F4/8 A3/8`);

// Acordes por medio compás
const CH = {
  Bb: [10, [0, 4, 7]], F: [5, [0, 4, 7]], F7: [5, [0, 4, 7, 10]], Eb: [3, [0, 4, 7]],
  Cm: [0, [0, 3, 7]], Gm: [7, [0, 3, 7]], Gm7: [7, [0, 3, 7, 10]], Dm: [2, [0, 3, 7]],
};
const CH_A = ['Bb', 'Bb', 'F7', 'F7', 'F', 'F', 'Bb', 'Bb', 'Bb', 'Bb', 'Eb', 'Cm', 'F7', 'F7', 'Bb', 'Bb'];
const CH_A2 = [...CH_A.slice(0, 12), 'F7', 'F7', 'Bb', 'F7'];
const CH_B = ['Eb', 'Eb', 'Eb', 'Cm', 'F7', 'F7', 'F', 'Dm', 'Gm', 'Gm', 'Gm7', 'Gm7', 'F7', 'F7', 'F7', 'F7'];

const inRange = (pc, lo) => { let m = lo + ((pc - lo) % 12 + 12) % 12; return m; };
const bassRoot = (c) => inRange(CH[c][0], 34);
const voicing = (c) => CH[c][1].slice(0, 3).map((iv) => inRange((CH[c][0] + iv) % 12, 55)).sort((a, b) => a - b);

// ---------------------------------------------------------------------------
// Material del jefe Zombot (Sol menor armónica): marcha de villano, amenazante pero cómica
// ---------------------------------------------------------------------------
CH.D7 = [2, [0, 4, 7, 10]];
const MEL_J = parse(`
  G4/4 r/2 G4/2 Bb4/2 A4/2 G4/4   | F#4/4 G4/4 D4/8 |
  Eb4/4 r/2 Eb4/2 G4/2 F#4/2 Eb4/4 | D4/6 C4/2 Bb3/4 A3/4 |
  G4/2 G4/2 Bb4/2 D5/2 Eb5/4 D5/4  | C5/2 Bb4/2 A4/2 G4/2 F#4/8 |
  G4/2 A4/2 Bb4/2 C5/2 D5/2 Eb5/2 F#5/2 r/2 | G5/2 r/2 D5/2 r/2 G4/4 r/4`);
// Segunda parte: "en puntas de pie", con cromatismos de dibujito animado
const MEL_J2 = parse(`
  D4/2 r/2 D4/2 r/2 Eb4/2 r/2 D4/2 r/2   | C#4/2 r/2 D4/4 r/8 |
  D4/2 r/2 D4/2 r/2 F#4/2 r/2 Eb4/2 r/2  | D4/2 C4/2 Bb3/2 A3/2 G3/8 |
  Bb4/4 A4/2 G4/2 F#4/4 G4/4             | A4/4 G4/2 F#4/2 Eb4/8 |
  D4/2 Eb4/2 D4/2 C#4/2 D4/2 Eb4/2 E4/2 F#4/2 | G4/4 D4/4 G3/4 r/4`);
const CH_J = ['Gm', 'Gm', 'D7', 'Gm', 'Cm', 'Cm', 'Gm', 'D7', 'Gm', 'Cm', 'Cm', 'D7', 'Eb', 'D7', 'Gm', 'Gm'];
const CH_J2 = ['D7', 'D7', 'D7', 'D7', 'D7', 'D7', 'Gm', 'Gm', 'Eb', 'D7', 'Cm', 'D7', 'D7', 'D7', 'Gm', 'Gm'];

// Modos: grado (semitonos sobre Si bemol) -> grado alterado. La melodía y los acordes se escriben
// en Si bemol mayor y cada mundo los "tiñe" con su modo y su tonalidad.
const MODOS = {
  mixolidio: { 11: 10 },               // 7ª menor: rockero, de barrio
  eolio: { 4: 3, 9: 8, 11: 10 },       // menor natural: noche
  armonico: { 4: 3, 9: 8 },            // menor armónica (segunda aumentada): desierto, metal
  dorico: { 4: 3, 11: 10 },            // dórico: medieval, futurista
};
function colorear(m, S) {
  const mode = S.mode && MODOS[S.mode];
  if (mode) { const rel = ((m - 10) % 12 + 12) % 12; if (mode[rel] != null) m += mode[rel] - rel; }
  return m + (S.key || 0);
}
// Octava en que cada instrumento toca la melodía (que está escrita en F4-G5)
const OCT = { brassLead: 0, growlTpt: 0, lowFlute: 0, oud: 0, gtrLead: 0 };

// Agregados por compás de cada mundo
const EXTRA = {
  palmas({ add, b0 }) { add(b0 + 4, { i: 'clap', v: 0.8 }); add(b0 + 12, { i: 'clap', v: 0.9 }); },
  arp(paso) {
    return ({ add, b0, c1, c2 }) => {
      const pat = [0, 1, 2, 1];
      for (let k = 0; k < 16; k += paso) add(b0 + k, { i: 'arp', m: voicing(k < 8 ? c1 : c2)[pat[(k / paso) % 4]] + 12, l: paso * 0.7, v: k % 4 ? 0.7 : 1 });
    };
  },
  campana({ add, b0, bar }) { if (bar === 0 || bar === 4) { add(b0, { i: 'shipBell', m: 82, l: 4, v: 1 }); add(b0 + 2, { i: 'shipBell', m: 82, l: 4, v: 0.8 }); } },
  cascabeles({ add, b0 }) { add(b0 + 4, { i: 'sleigh', v: 1 }); add(b0 + 12, { i: 'sleigh', v: 0.9 }); }, // sólo en las negras 2 y 4
  timbales({ add, b0, r1, r2, fifth }) { add(b0, { i: 'timp', m: r1, l: 4, v: 0.9 }); add(b0 + 8, { i: 'timp', m: r1 === r2 ? fifth(r1) : r2, l: 4, v: 0.7 }); },
};

// ---------------------------------------------------------------------------
// Arreglos
// ---------------------------------------------------------------------------
// Construye un bucle de 32 compases (512 semicorcheas) como lista de eventos por paso.
function buildLoop(style, iter) {
  const L = 32 * 16;
  const S = style;
  const steps = Array.from({ length: L }, () => []);
  const add = (s, ev) => {
    if (s < 0 || s >= L) return;
    if (ev.m != null) { ev.m = colorear(ev.m, S) + (ev.walk || 0); if (ev.prev != null) ev.prev = colorear(ev.prev, S); }
    if (ev.ms) {
      ev.ms = ev.ms.map((m) => colorear(m, S));
      if (ev.pw) ev.ms[1] = ev.ms[0] + 7; // power chord: la quinta siempre justa, aunque el modo altere el grado
    }
    steps[s].push(ev);
  };
  const sections = S.sections || [
    { mel: MEL_A, ch: CH_A, name: 'A' },
    { mel: [...MEL_A.filter((n) => n.s < 96), ...MEL_A2_END.map((n) => ({ ...n, s: n.s + 96 }))], ch: CH_A2, name: 'A2' },
    { mel: MEL_B, ch: CH_B, name: 'B' },
    { mel: MEL_A, ch: CH_A, name: 'A3' },
  ];
  const K = S.kind;
  sections.forEach((sec, si) => {
    const base = si * 128;
    // ---- melodía
    let prev = null;
    for (const n of sec.mel) {
      const s = base + n.s;
      const len = n.l;
      let leadInst = sec.lead || S.lead;
      if (K === 'menu' && sec.name === 'A2' && iter % 2 === 0) leadInst = 'glock';
      if (K !== 'menu' && sec.name === 'B') leadInst = S.leadB || 'brassLead';
      const oct = sec.oct ?? S.oct ?? OCT[leadInst] ?? 12;
      // ornamento: apoyatura en notas largas en repeticiones
      if (iter > 0 && len >= 4 && Math.random() < 0.3 && oct !== 0) {
        add(s, { i: leadInst, m: n.m + oct + 2, l: 0.5, v: 0.6 });
        add(s, { i: leadInst, m: n.m + oct, l: len - 0.5, v: 0.9, off: 0.5, prev: n.m + oct + 2 });
      } else add(s, { i: leadInst, m: n.m + oct, l: len, v: 0.9, prev });
      prev = n.m + oct;
      if (sec.dbl) add(s, { i: sec.dbl[0], m: n.m + sec.dbl[1], l: len, v: sec.dbl[2] });
      if (S.double && sec.name !== 'B') add(s, { i: 'brassLead', m: n.m, l: len, v: 0.55 });
      if (K === 'batalla' && sec.name === 'B') add(s, { i: 'piccolo', m: n.m + 12, l: len, v: 0.45 });
      if (K === 'batalla' && sec.name === 'A2' && n.s >= 64) add(s, { i: 'brassLead', m: n.m, l: len, v: 0.55 });
      if (K !== 'oleada' && S.a3 !== null && sec.name === 'A3' && len >= 4) add(s, { i: S.a3 || 'glock', m: n.m + 24, l: len, v: 0.5 });
    }
    if (sec.name === 'B' && K !== 'menu' && !S.noCtr) for (const n of CTR_B) add(base + n.s, { i: 'brassLead', m: n.m, l: n.l, v: 0.5 });
    // ---- armonía, bajo y batería por compás
    for (let bar = 0; bar < 8; bar++) {
      const b0 = base + bar * 16;
      const c1 = sec.ch[bar * 2], c2 = sec.ch[bar * 2 + 1];
      const nextC = sec.ch[bar * 2 + 2] || sections[(si + 1) % sections.length].ch[0];
      const r1 = bassRoot(c1), r2 = bassRoot(c2);
      const fifth = (r) => (r + 7 > 47 ? r - 5 : r + 7);
      if (S.bass === 'oompah') {
        add(b0, { i: 'tuba', m: r1, l: 3, v: 0.95 });
        add(b0 + 8, { i: 'tuba', m: c1 === c2 ? fifth(r1) : r2, l: 3, v: 0.85 });
        if (S.walk && bar % 2 === 1) { // nota de paso cromática hacia el siguiente acorde
          add(b0 + 14, { i: 'tuba', m: bassRoot(nextC), walk: Math.random() < 0.5 ? -1 : 1, l: 2, v: 0.75 });
        }
      } else { // 'drive': corcheas raíz-octava-quinta
        for (let k = 0; k < 8; k++) {
          const r = k < 4 ? r1 : r2;
          const m = [r, r + 12, fifth(r), r + 12][k % 4];
          add(b0 + k * 2, { i: 'tuba', m, l: 1.4, v: k % 2 ? 0.7 : 0.95 });
        }
      }
      // "pah" (o power chords, órgano, laúd... según el mundo)
      const stab = (s, c, vel, l = S.stabLen) => add(s, { i: 'horn', ms: S.power ? [bassRoot(c) + 12, bassRoot(c) + 19] : voicing(c), pw: !!S.power, l, v: vel * S.stabVel });
      if (S.stabs === 'offbeat8') { [2, 6].forEach((k) => stab(b0 + k, c1, 0.9)); [10, 14].forEach((k) => stab(b0 + k, c2, 0.9)); }
      else if (S.stabs === 'eighths') for (let k = 0; k < 16; k += 2) stab(b0 + k, k < 8 ? c1 : c2, k % 4 ? 0.75 : 1);
      else if (S.stabs === 'pad') { if (c1 === c2) stab(b0, c1, 1, 15.5); else { stab(b0, c1, 1, 7.6); stab(b0 + 8, c2, 1, 7.6); } }
      else if (S.stabs === 'chug') CHUG.forEach((x, k) => { if (x) stab(b0 + k, k < 8 ? c1 : c2, x === 2 ? 1 : 0.7, x === 2 ? 1.5 : 0.45); });
      else { stab(b0 + 4, c1, 1); stab(b0 + 12, c2, 1); }
      // batería
      const fill = bar === 7 || (bar === 3 && S.fills4);
      const fv = (K === 'menu' ? 0.7 : 1);
      if (!fill) {
        S.snare.forEach((vel, k) => { if (vel) add(b0 + k, { i: 'snare', v: vel * rand(0.85, 1.05) }); });
      } else {
        const kind = (iter + si + bar) % 3;
        if (kind === 0) { // redoble creciente en la segunda mitad
          S.snare.slice(0, 8).forEach((vel, k) => { if (vel) add(b0 + k, { i: 'snare', v: vel }); });
          for (let k = 8; k < 16; k++) { add(b0 + k, { i: 'snare', v: (0.3 + (k - 8) * 0.08) * fv }); add(b0 + k, { i: 'snare', v: (0.2 + (k - 8) * 0.06) * fv, off: 0.5 }); }
        } else if (kind === 1) { // "rat-a-tat-tat" con toms
          [[8, 0.8], [10, 0.5], [11, 0.5], [12, 0.9], [14, 0.6], [15, 0.7]].forEach(([k, vel]) => add(b0 + k, { i: S.toms ? 'tom' : 'snare', v: vel * fv, x: 170 - k * 4 }));
          S.snare.slice(0, 8).forEach((vel, k) => { if (vel) add(b0 + k, { i: 'snare', v: vel }); });
        } else { // corte cómico: silencio y golpe
          S.snare.slice(0, 8).forEach((vel, k) => { if (vel) add(b0 + k, { i: 'snare', v: vel }); });
          add(b0 + 12, { i: 'snare', v: 0.9 * fv }); add(b0 + 14, { i: 'snare', v: 0.6 * fv }); add(b0 + 15, { i: 'snare', v: 0.75 * fv });
        }
      }
      S.kick.forEach((k) => add(b0 + k, { i: 'kick', v: 0.9 }));
      if (S.hats) for (let k = 0; k < 16; k += 2) add(b0 + k, { i: 'hat', v: k % 4 ? 1 : 0.6 });
      if (S.cym24) { add(b0 + 4, { i: 'crash', v: 0.45, x: 0.18 }); add(b0 + 12, { i: 'crash', v: 0.45, x: 0.18 }); }
      if (bar === 0 && (K !== 'menu' || si === 0)) add(b0, { i: 'crash', v: K === 'menu' ? 0.5 : 0.9 });
      if (S.crash4 && bar === 4) add(b0, { i: 'crash', v: 0.7 });
      if (S.extra) S.extra({ add, b0, bar, si, sec, c1, c2, r1, r2, fifth, iter });
    }
  });
  return steps;
}
// Patrón de palm mute del metal (2 = acento que suena abierto)
const CHUG = [2, 1, 0, 1, 1, 1, 0, 1, 2, 1, 0, 1, 1, 0, 1, 1];

const STYLES = {
  menu: {
    name: 'menu', kind: 'menu', bpm: 100, swing: 0.54, lead: 'whistle', bass: 'oompah', walk: true, stabs: 'beats', stabLen: 1.5, stabVel: 0.6,
    snare: [0, 0, 0, 0, 0.45, 0, 0, 0.12, 0, 0, 0.1, 0, 0.45, 0, 0.15, 0.2], kick: [0, 8], gain: 0.9,
  },
  batalla: {
    name: 'batalla', kind: 'batalla', bpm: 128, swing: 0.62, lead: 'piccolo', bass: 'oompah', walk: true, stabs: 'beats', stabLen: 1.2, stabVel: 0.85,
    snare: [0.8, 0, 0.25, 0.3, 0.65, 0, 0.3, 0, 0.75, 0, 0.25, 0.3, 0.65, 0.2, 0.35, 0.45], kick: [0, 8], cym24: true, fills4: true, toms: true, gain: 0.85,
  },
  oleada: {
    name: 'oleada', kind: 'oleada', bpm: 152, swing: 0.5, lead: 'piccolo', bass: 'drive', stabs: 'offbeat8', stabLen: 1, stabVel: 0.9, double: true,
    snare: [0, 0, 0.2, 0, 0.95, 0, 0.25, 0.2, 0, 0.2, 0.25, 0, 0.95, 0.2, 0.35, 0.5], kick: [0, 4, 8, 12], hats: true, fills4: true, toms: true, crash4: true, gain: 0.8,
  },
  // Jefe Zombot: marcha de villano en Sol menor, tuba pesada, timbales y un piccolo burlón
  jefe: {
    name: 'jefe', kind: 'jefe', bpm: 132, swing: 0.5, bass: 'oompah', stabs: 'offbeat8', stabLen: 1, stabVel: 0.8, inst: { horn: 'hornMute' },
    snare: [0.9, 0, 0.3, 0.3, 0.7, 0, 0.3, 0, 0.8, 0, 0.3, 0.3, 0.7, 0.3, 0.4, 0.5], kick: [0, 8], fills4: true, toms: true, crash4: true,
    extra: EXTRA.timbales, gain: 0.72,
    sections: [
      { mel: MEL_J, ch: CH_J, name: 'J', lead: 'brassLead', oct: 0, dbl: ['tuba', -12, 0.7] },
      { mel: MEL_J2, ch: CH_J2, name: 'J2', lead: 'piccolo', oct: 12, dbl: ['tuba', -12, 0.6] },
      { mel: MEL_J, ch: CH_J, name: 'J', lead: 'growlTpt', oct: 0, dbl: ['piccolo', 12, 0.45] },
      { mel: MEL_J2, ch: CH_J2, name: 'J2', lead: 'whistle', oct: 12, dbl: ['brassLead', 0, 0.5] },
    ],
  },
  // Mundo 9 (Rock & Roll): la misma marcha, tocada por una banda de rock que no sabe ser seria.
  // Los tres géneros comparten tónica (La) y tempo relacionado (150 / 75 / 150): el cambio de género
  // cae en un compás y suena como la misma banda cambiando de onda, no como otra canción.
  rock: {
    name: 'rock', kind: 'genero', key: -1, mode: 'mixolidio', bpm: 150, swing: 0.5, lead: 'gtrLead', leadB: 'gtrLead', bass: 'drive', noCtr: true, a3: null,
    inst: { tuba: 'eBass', horn: 'power' }, power: true, stabs: 'eighths', stabLen: 1.6, stabVel: 0.9,
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0.25], kick: [0, 8, 10], hats: true, fills4: true, toms: true, crash4: true, gain: 0.88,
  },
  balada: {
    name: 'balada', kind: 'genero', key: -1, bpm: 75, swing: 0.56, lead: 'gtrClean', leadB: 'gtrLead', oct: 12, bass: 'oompah', walk: true, noCtr: true, a3: 'glock',
    inst: { tuba: 'eBass', horn: 'organ', snare: 'rim' }, stabs: 'pad', stabVel: 1,
    snare: [0, 0, 0, 0, 0.9, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], kick: [0, 10], hats: true, toms: true, gain: 0.9,
  },
  metal: {
    name: 'metal', kind: 'genero', key: -1, mode: 'armonico', bpm: 150, swing: 0.5, lead: 'gtrLead', leadB: 'gtrLead', oct: 12, bass: 'drive', noCtr: true, a3: null,
    inst: { tuba: 'eBass', horn: 'power', kick: 'kickTight' }, power: true, stabs: 'chug', stabVel: 1,
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], kick: Array.from({ length: 16 }, (_, k) => k), cym24: true, fills4: true, toms: true, crash4: true, gain: 0.84,
  },
};

// Color de cada mundo sobre 'batalla' y 'oleada' (el Mundo 1, Trinchera, usa la banda original).
const MUNDOS_MUSICA = {
  2: { // Ciudad en Ruinas: Do mixolidio, trompeta con growl, palmas y tachos de basura
    comun: { key: 2, mode: 'mixolidio', lead: 'growlTpt', inst: { tom: 'can' }, extra: EXTRA.palmas },
    batalla: { bpm: 122, swing: 0.6 }, oleada: { bpm: 148 },
  },
  3: { // Frente Nocturno: Sol menor, flauta grave, metales con sordina y escobillas
    comun: { key: -3, mode: 'eolio', lead: 'lowFlute', cym24: false, inst: { horn: 'hornMute', snare: 'brush', tom: 'rim' } },
    batalla: { bpm: 108, swing: 0.58 }, oleada: { bpm: 138 },
  },
  4: { // Desierto Táctico: Re menor armónica, laúd punteado y darbuka
    comun: { key: 4, mode: 'armonico', lead: 'oud', hats: true, cym24: false, inst: { kick: 'doum', snare: 'tek', hat: 'riq', tom: 'doum', horn: 'hornMute' },
      snare: [0, 0, 0.9, 0, 0, 0, 0.8, 0, 0, 0, 0.35, 0, 0.9, 0, 0.5, 0.35] },
    batalla: { bpm: 126, swing: 0.55, kick: [0, 8] }, oleada: { bpm: 150, kick: [0, 7, 8] },
  },
  5: { // Base Futurista: La dórico, sintetizador, bajo analógico, arpegio y toms láser
    comun: { key: -1, mode: 'dorico', lead: 'synthLead', inst: { tuba: 'synthBass', tom: 'zap' } },
    batalla: { bpm: 132, swing: 0.5, extra: EXTRA.arp(1) }, oleada: { bpm: 156, extra: EXTRA.arp(2) },
  },
  6: { // Puerto Naval: Fa mayor, acordeón y concertina, campana de barco, aire de saloma
    comun: { key: -5, lead: 'accordion', inst: { horn: 'concertina' }, extra: EXTRA.campana },
    batalla: { bpm: 112, swing: 0.66 }, oleada: { bpm: 144, swing: 0.6 },
  },
  7: { // Frente Ártico: Mi bemol mayor, celesta y cascabeles de trineo (sólo en la oleada, en 2 y 4: no tapan la celesta)
    comun: { key: 5, lead: 'celesta', hats: false },
    batalla: { bpm: 118, swing: 0.58 }, oleada: { bpm: 146, extra: EXTRA.cascabeles },
  },
  8: { // Castillo Medieval-Militar: Re dórico, flauta dulce, laúd, timbales y pandereta
    comun: { key: 4, mode: 'dorico', lead: 'recorder', kick: [], extra: EXTRA.timbales, inst: { hat: 'tamb' } },
    batalla: { bpm: 112, swing: 0.5, inst: { horn: 'lute' } }, oleada: { bpm: 140 },
  },
};
for (const kind of ['batalla', 'oleada']) {
  STYLES[`${kind}_1`] = { ...STYLES[kind], name: `${kind}_1` };
  for (const [n, w] of Object.entries(MUNDOS_MUSICA)) {
    const over = w[kind] || {};
    STYLES[`${kind}_${n}`] = { ...STYLES[kind], ...w.comun, ...over, inst: { ...w.comun.inst, ...over.inst }, name: `${kind}_${n}`, kind };
  }
}

// ---------------------------------------------------------------------------
// Secuenciador con programación anticipada
// ---------------------------------------------------------------------------
export class MusicTrack {
  constructor(engine, name, dest) {
    this.e = engine; this.style = STYLES[name]; this.name = name;
    this.out = engine.ctx.createGain(); this.out.gain.value = 0;
    this.out.connect(dest);
    this.v = { ctx: engine.ctx, res: engine.res, out: this.out, rev: engine.revIn, t: 0, p: 1 };
    this.beat = 60 / this.style.bpm;
    this.step = 0; this.iter = 0; this.loop = null; this.prevLead = null;
  }
  stepTime(k) {
    const sw = this.style.swing;
    const offs = [0, sw / 2, sw, sw + (1 - sw) / 2];
    const ki = Math.floor(k), fr = k - ki;
    const at = (j) => this.t0 + Math.floor(j / 4) * this.beat + offs[((j % 4) + 4) % 4] * this.beat;
    return fr ? at(ki) + (at(ki + 1) - at(ki)) * fr : at(ki);
  }
  // fromStep (múltiplo de 16): arranca a mitad de la pista, con stepTime(fromStep) === t
  start(t, fade = 1.2, fromStep = 0) {
    const k = Math.max(0, Math.round(fromStep / 16) * 16);
    this.t0 = t - (k / 4) * this.beat;
    this.step = k; this.iter = Math.floor(k / 512);
    this.loop = buildLoop(this.style, this.iter);
    const g = this.out.gain;
    g.setValueAtTime(0.0001, t);
    g.linearRampToValueAtTime(this.style.gain, t + fade);
  }
  // Compás (entero) que suena en el instante t
  barAt(t) { return Math.floor((t - this.t0) / (4 * this.beat) + 1e-6); }
  // Primer comienzo de compás (paso múltiplo de 16) en o después de t, sin volver más de un compás atrás
  barTimeAfter(t) {
    let b = Math.max(Math.ceil((t - this.t0) / (4 * this.beat) - 1e-6), Math.ceil((this.step - 16) / 16));
    while (this.stepTime(16 * b) < t - 1e-6) b++;
    return this.stepTime(16 * b);
  }
  stop(t, fade = 1.2) {
    const g = this.out.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0, t + fade);
    this.stopAt = t + fade;
  }
  // Programa todos los pasos cuyo instante cae antes de `until`.
  pump(until) {
    const L = 512;
    while (this.stepTime(this.step) < until) {
      const k = this.step;
      if (this.stopAt != null && this.stepTime(k) > this.stopAt) return false;
      const local = k % L, it = Math.floor(k / L);
      if (it !== this.iter) { this.iter = it; this.loop = buildLoop(this.style, it); }
      for (const ev of this.loop[local]) this.play(ev, k);
      this.step++;
    }
    return true;
  }
  play(ev, k) {
    const t = this.stepTime(k + (ev.off || 0));
    const human = (Math.random() - 0.5) * 0.006;
    const v = this.v, I = INST[(this.style.inst && this.style.inst[ev.i]) || ev.i];
    const tt = Math.max(t + human, this.e.ctx.currentTime);
    if (ev.l != null) {
      const dur = this.stepTime(k + (ev.off || 0) + ev.l) - t;
      if (ev.ms) I(v, tt, ev.ms, dur * 0.9, ev.v);
      else I(v, tt, ev.m, dur * (ev.i === 'tuba' ? 0.85 : ev.i === 'whistle' ? 0.94 : 0.92), ev.v, ev.prev);
    } else I(v, tt, ev.v, ev.x); // percusión (x: choke del platillo o afinación del tom)
  }
}
export const TRACKS = Object.keys(STYLES);

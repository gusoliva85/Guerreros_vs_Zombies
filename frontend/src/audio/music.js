// Música: instrumentos de banda militar caricaturesca + secuenciador con lookahead.
import { tone, burst, ping, brass, env, connectOut, midiHz, rand } from './synth.js';
import { snareHit } from './sfx.js';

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
// Arreglos
// ---------------------------------------------------------------------------
// Construye un bucle de 32 compases (512 semicorcheas) como lista de eventos por paso.
function buildLoop(style, iter) {
  const L = 32 * 16;
  const steps = Array.from({ length: L }, () => []);
  const add = (s, ev) => { if (s >= 0 && s < L) steps[s].push(ev); };
  const sections = [
    { mel: MEL_A, ch: CH_A, name: 'A' },
    { mel: [...MEL_A.filter((n) => n.s < 96), ...MEL_A2_END.map((n) => ({ ...n, s: n.s + 96 }))], ch: CH_A2, name: 'A2' },
    { mel: MEL_B, ch: CH_B, name: 'B' },
    { mel: MEL_A, ch: CH_A, name: 'A3' },
  ];
  const S = style;
  sections.forEach((sec, si) => {
    const base = si * 128;
    // ---- melodía
    let prev = null;
    for (const n of sec.mel) {
      const s = base + n.s;
      const len = n.l;
      let leadInst = S.lead;
      if (style.name === 'menu' && sec.name === 'A2' && iter % 2 === 0) leadInst = 'glock';
      if (style.name !== 'menu' && sec.name === 'B') leadInst = 'brassLead';
      const oct = leadInst === 'brassLead' ? 0 : 12;
      // ornamento: apoyatura en notas largas en repeticiones
      if (iter > 0 && len >= 4 && Math.random() < 0.3 && leadInst !== 'brassLead') {
        add(s, { i: leadInst, m: n.m + oct + 2, l: 0.5, v: 0.6 });
        add(s, { i: leadInst, m: n.m + oct, l: len - 0.5, v: 0.9, off: 0.5, prev: n.m + oct + 2 });
      } else add(s, { i: leadInst, m: n.m + oct, l: len, v: 0.9, prev });
      prev = n.m + oct;
      if (S.double && sec.name !== 'B') add(s, { i: 'brassLead', m: n.m, l: len, v: 0.55 });
      if (style.name === 'batalla' && sec.name === 'B') add(s, { i: 'piccolo', m: n.m + 12, l: len, v: 0.45 });
      if (style.name === 'batalla' && sec.name === 'A2' && n.s >= 64) add(s, { i: 'brassLead', m: n.m, l: len, v: 0.55 });
      if (style.name !== 'oleada' && sec.name === 'A3' && len >= 4) add(s, { i: 'glock', m: n.m + 24, l: len, v: 0.5 });
    }
    if (sec.name === 'B' && style.name !== 'menu') for (const n of CTR_B) add(base + n.s, { i: 'brassLead', m: n.m, l: n.l, v: 0.5 });
    // ---- armonía, bajo y batería por compás
    for (let bar = 0; bar < 8; bar++) {
      const b0 = base + bar * 16;
      const c1 = sec.ch[bar * 2], c2 = sec.ch[bar * 2 + 1];
      const nextC = sec.ch[bar * 2 + 2] || sections[(si + 1) % 4].ch[0];
      const r1 = bassRoot(c1), r2 = bassRoot(c2);
      const fifth = (r) => (r + 7 > 47 ? r - 5 : r + 7);
      if (S.bass === 'oompah') {
        add(b0, { i: 'tuba', m: r1, l: 3, v: 0.95 });
        add(b0 + 8, { i: 'tuba', m: c1 === c2 ? fifth(r1) : r2, l: 3, v: 0.85 });
        if (S.walk && bar % 2 === 1) { // nota de paso cromática hacia el siguiente acorde
          const tgt = bassRoot(nextC); add(b0 + 14, { i: 'tuba', m: tgt + (Math.random() < 0.5 ? -1 : 1), l: 2, v: 0.75 });
        }
      } else { // 'drive': corcheas raíz-octava-quinta
        for (let k = 0; k < 8; k++) {
          const r = k < 4 ? r1 : r2;
          const m = [r, r + 12, fifth(r), r + 12][k % 4];
          add(b0 + k * 2, { i: 'tuba', m, l: 1.4, v: k % 2 ? 0.7 : 0.95 });
        }
      }
      // "pah"
      const stab = (s, c, vel) => add(s, { i: 'horn', ms: voicing(c), l: S.stabLen, v: vel * S.stabVel });
      if (S.stabs === 'offbeat8') { [2, 6].forEach((k) => stab(b0 + k, c1, 0.9)); [10, 14].forEach((k) => stab(b0 + k, c2, 0.9)); }
      else { stab(b0 + 4, c1, 1); stab(b0 + 12, c2, 1); }
      // batería
      const fill = bar === 7 || (bar === 3 && S.fills4);
      const fv = (S.name === 'menu' ? 0.7 : 1);
      if (!fill) {
        S.snare.forEach((vel, k) => { if (vel) add(b0 + k, { i: 'snare', v: vel * rand(0.85, 1.05) }); });
      } else {
        const kind = (iter + si + bar) % 3;
        if (kind === 0) { // redoble creciente en la segunda mitad
          S.snare.slice(0, 8).forEach((vel, k) => { if (vel) add(b0 + k, { i: 'snare', v: vel }); });
          for (let k = 8; k < 16; k++) { add(b0 + k, { i: 'snare', v: (0.3 + (k - 8) * 0.08) * fv }); add(b0 + k, { i: 'snare', v: (0.2 + (k - 8) * 0.06) * fv, off: 0.5 }); }
        } else if (kind === 1) { // "rat-a-tat-tat" con toms
          [[8, 0.8], [10, 0.5], [11, 0.5], [12, 0.9], [14, 0.6], [15, 0.7]].forEach(([k, vel]) => add(b0 + k, { i: S.toms ? 'tom' : 'snare', v: vel * fv, f: 170 - k * 4 }));
          S.snare.slice(0, 8).forEach((vel, k) => { if (vel) add(b0 + k, { i: 'snare', v: vel }); });
        } else { // corte cómico: silencio y golpe
          S.snare.slice(0, 8).forEach((vel, k) => { if (vel) add(b0 + k, { i: 'snare', v: vel }); });
          add(b0 + 12, { i: 'snare', v: 0.9 * fv }); add(b0 + 14, { i: 'snare', v: 0.6 * fv }); add(b0 + 15, { i: 'snare', v: 0.75 * fv });
        }
      }
      S.kick.forEach((k) => add(b0 + k, { i: 'kick', v: 0.9 }));
      if (S.hats) for (let k = 0; k < 16; k += 2) add(b0 + k, { i: 'hat', v: k % 4 ? 1 : 0.6 });
      if (S.cym24) { add(b0 + 4, { i: 'crash', v: 0.45, choke: 0.18 }); add(b0 + 12, { i: 'crash', v: 0.45, choke: 0.18 }); }
      if (bar === 0 && (S.name !== 'menu' || si === 0)) add(b0, { i: 'crash', v: S.name === 'menu' ? 0.5 : 0.9 });
      if (S.crash4 && bar === 4) add(b0, { i: 'crash', v: 0.7 });
    }
  });
  return steps;
}

const STYLES = {
  menu: {
    name: 'menu', bpm: 100, swing: 0.54, lead: 'whistle', bass: 'oompah', walk: true, stabs: 'beats', stabLen: 1.5, stabVel: 0.6,
    snare: [0, 0, 0, 0, 0.45, 0, 0, 0.12, 0, 0, 0.1, 0, 0.45, 0, 0.15, 0.2], kick: [0, 8], gain: 0.9,
  },
  batalla: {
    name: 'batalla', bpm: 128, swing: 0.62, lead: 'piccolo', bass: 'oompah', walk: true, stabs: 'beats', stabLen: 1.2, stabVel: 0.85,
    snare: [0.8, 0, 0.25, 0.3, 0.65, 0, 0.3, 0, 0.75, 0, 0.25, 0.3, 0.65, 0.2, 0.35, 0.45], kick: [0, 8], cym24: true, fills4: true, toms: true, gain: 0.85,
  },
  oleada: {
    name: 'oleada', bpm: 152, swing: 0.5, lead: 'piccolo', bass: 'drive', stabs: 'offbeat8', stabLen: 1, stabVel: 0.9, double: true,
    snare: [0, 0, 0.2, 0, 0.95, 0, 0.25, 0.2, 0, 0.2, 0.25, 0, 0.95, 0.2, 0.35, 0.5], kick: [0, 4, 8, 12], hats: true, fills4: true, toms: true, crash4: true, gain: 0.8,
  },
};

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
  start(t, fade = 1.2) {
    this.t0 = t; this.step = 0; this.iter = 0;
    this.loop = buildLoop(this.style, 0);
    const g = this.out.gain;
    g.setValueAtTime(0.0001, t);
    g.linearRampToValueAtTime(this.style.gain, t + fade);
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
      const local = k % L;
      if (local === 0 && k > 0) { this.iter++; this.loop = buildLoop(this.style, this.iter); }
      for (const ev of this.loop[local]) this.play(ev, k);
      this.step++;
    }
    return true;
  }
  play(ev, k) {
    const t = this.stepTime(k + (ev.off || 0));
    const human = (Math.random() - 0.5) * 0.006;
    const v = this.v, I = INST[ev.i];
    const tt = Math.max(t + human, this.e.ctx.currentTime);
    if (ev.l != null) {
      const dur = this.stepTime(k + (ev.off || 0) + ev.l) - t;
      if (ev.i === 'horn') I(v, tt, ev.ms, dur * 0.9, ev.v);
      else if (ev.i === 'whistle') I(v, tt, ev.m, dur * 0.94, ev.v, ev.prev);
      else I(v, tt, ev.m, dur * (ev.i === 'tuba' ? 0.85 : 0.92), ev.v);
    } else if (ev.i === 'crash') I(v, tt, ev.v, ev.choke);
    else if (ev.i === 'tom') I(v, tt, ev.v, ev.f);
    else I(v, tt, ev.v);
  }
}
export const TRACKS = Object.keys(STYLES);

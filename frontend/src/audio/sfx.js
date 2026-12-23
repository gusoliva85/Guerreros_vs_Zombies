// Definiciones de efectos. Cada función recibe el voice context v (ver synth.js)
// y devuelve el instante absoluto en el que el sonido termina.
import { tone, burst, ping, metal, voice, brass, connectOut, midiHz, rand, pick } from './synth.js';
// gunshot y snareHit viven en sfx_base.js (sin ciclos); se re-exportan por compatibilidad.
import { gunshot, snareHit } from './sfx_base.js';
export { gunshot, snareHit };
import { SFX_ARMAS } from './sfx_armas.js';
export { SONIDO_SOLDADO } from './sfx_armas.js';
import { SFX_MUNDO, granos, campanitas } from './sfx_mundo.js';

let mgCounter = 0;

// Línea de metal de viento: los mismos osciladores (2 sierras + sub) tocan una serie de notas que no se pisan,
// con envolvente de volumen y de filtro por nota (como brass()). Sirve para arreglos con muchas notas cortas.
// o: { notas: [{ t0, m, d, r? }], peak, bright, a, vib: [rate, cents, delay] (solo en la última nota), pan, rev }
function lineaBronce(v, o) {
  const { ctx } = v, EPS = 0.0001, a = o.a ?? 0.025, br = o.bright ?? 5, pk = o.peak ?? 1;
  const notas = o.notas;
  const T0 = v.t + notas[0].t0, ult = notas[notas.length - 1], Tfin = v.t + ult.t0 + ult.d;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.5;
  const oscs = [-5, 5].map((det) => { const s = ctx.createOscillator(); s.type = 'sawtooth'; s.detune.value = det; s.connect(lp); return s; });
  const sub = ctx.createOscillator(); sub.type = 'triangle';
  const subg = ctx.createGain(); subg.gain.value = 0.35; sub.connect(subg); subg.connect(lp);
  const g = ctx.createGain(); g.gain.value = 0; lp.connect(g);
  const todos = [...oscs, sub];
  for (const n of notas) {
    const T = v.t + n.t0, end = T + n.d, f = midiHz(n.m) * v.p, r = n.r ?? 0.06;
    const cut = (m) => Math.max(20, Math.min(20000, f * m));
    // "scoop": entra unos 60 cents abajo y sube
    for (const s of todos) { s.frequency.setValueAtTime(f * 0.966, T); s.frequency.linearRampToValueAtTime(f, T + 0.05); }
    lp.frequency.setValueAtTime(cut(1.2), T);
    lp.frequency.linearRampToValueAtTime(cut(br), T + a + 0.02);
    lp.frequency.linearRampToValueAtTime(cut(br * 0.65), T + Math.min(n.d, a + 0.25));
    lp.frequency.linearRampToValueAtTime(cut(br * 0.4), end);
    g.gain.setValueAtTime(EPS, T);
    g.gain.linearRampToValueAtTime(pk, T + a);
    g.gain.linearRampToValueAtTime(pk * 0.8, T + a + 0.08);
    g.gain.setValueAtTime(pk * 0.8, Math.max(T + a + 0.08, end - r));
    g.gain.exponentialRampToValueAtTime(EPS, end);
    g.gain.setValueAtTime(0, end + 0.001);
  }
  if (o.vib) {
    const [rate, cents, delay = 0.12] = o.vib, Tv = v.t + ult.t0;
    const l = ctx.createOscillator(), lg = ctx.createGain();
    l.frequency.value = rate;
    lg.gain.setValueAtTime(0, T0); lg.gain.setValueAtTime(0, Tv + delay); lg.gain.linearRampToValueAtTime(cents, Tv + delay + 0.2);
    l.connect(lg); for (const s of todos) lg.connect(s.detune);
    todos.push(l);
  }
  connectOut(v, g, o);
  for (const s of todos) { s.start(T0); s.stop(Tfin + 0.05); }
  return Tfin;
}

export const SFX = {
  pistola: { gain: 0.8, max: 6, gap: 0.02, fn(v, o) {
    const e = gunshot(v, { size: 1.1, bright: 1, tail: 1.1, pan: o.pan });
    // corredera mecánica "tchk"
    burst(v, { t0: 0.075, kind: 'white', d: 0.012, peak: 0.25, filters: [{ type: 'bandpass', f: 4200, Q: 3 }], pan: o.pan });
    burst(v, { t0: 0.1, kind: 'white', d: 0.01, peak: 0.2, filters: [{ type: 'bandpass', f: 3100, Q: 4 }], pan: o.pan });
    return e;
  } },

  ametralladora: { max: 6, gap: 0.058, fn(v, o) {
    const k = mgCounter++ % 4;
    const variant = [1, 0.94, 1.06, 0.98][k] * rand(0.96, 1.04);
    const pan = (o.pan || 0) + rand(-0.06, 0.06);
    const e = gunshot(v, { size: rand(0.65, 0.8), bright: variant * [1.1, 1, 1.15, 0.95][k], tail: rand(0.5, 0.7), pan });
    // casquillo que tintinea (a veces)
    if (Math.random() < 0.45) {
      const t0 = rand(0.18, 0.3), f = rand(3800, 5200);
      ping(v, { t0, f, d: 0.08, peak: 0.07, partials: [[1, 1, 1], [1.53, 0.6, 0.6], [2.4, 0.3, 0.4]], pan: pan + rand(-0.3, 0.3) });
      ping(v, { t0: t0 + rand(0.05, 0.08), f: f * 1.04, d: 0.05, peak: 0.04, partials: [[1, 1, 1], [1.53, 0.5, 0.6]], pan });
    }
    return e + 0.1;
  } },

  mortero_salida: { gain: 0.75, max: 4, fn(v, o) {
    const pan = o.pan;
    // "ploomp": resonancia de tubo que cae + pop
    tone(v, { f: 260, f2: 70, glide: 0.12, a: 0.002, d: 0.28, peak: 1.0, pan });
    tone(v, { f: 520, f2: 140, glide: 0.08, a: 0.002, d: 0.12, peak: 0.35, type: 'triangle', pan });
    burst(v, { kind: 'pink', a: 0.003, d: 0.25, peak: 0.9, filters: [{ type: 'bandpass', f: 700, f2: 160, glide: 0.2, Q: 7 }], pan, rev: 0.3 });
    burst(v, { kind: 'white', a: 0.001, d: 0.03, peak: 0.35, filters: [{ type: 'lowpass', f: 3000 }], pan });
    tone(v, { f: 55, f2: 38, a: 0.005, d: 0.3, peak: 0.6, pan });
    return burst(v, { kind: 'brown', t0: 0.02, a: 0.02, d: 0.35, peak: 0.25, filters: [{ type: 'lowpass', f: 500 }], pan, rev: 0.5 }).end;
  } },

  // cohete del jefe / bazuca grande: encendido + silbido de propulsión que sube
  cohete: { gain: 0.8, max: 3, gap: 0.05, fn(v, o) {
    const pan = o.pan;
    burst(v, { kind: 'white', a: 0.001, d: 0.04, peak: 0.5, filters: [{ type: 'highpass', f: 1800 }], pan });
    tone(v, { f: 140, f2: 55, glide: 0.25, a: 0.003, d: 0.3, peak: 0.7, pan });
    burst(v, { kind: 'pink', a: 0.02, hold: 0.15, d: 0.4, peak: 0.6, filters: [{ type: 'bandpass', f: 700, f2: 2600, glide: 0.5, Q: 1.4 }], pan, rev: 0.35 });
    return burst(v, { kind: 'brown', t0: 0.03, a: 0.03, d: 0.5, peak: 0.35, filters: [{ type: 'lowpass', f: 900, f2: 300, glide: 0.5 }], pan, rev: 0.5 }).end;
  } },

  mortero_silbido: { max: 4, fn(v, o) {
    const pan = o.pan;
    const d = 0.8;
    const t = tone(v, { f: 2300, f2: 620, glide: d, lin: false, a: 0.06, hold: d - 0.16, d: 0.1, peak: 0.32, vib: [9, 25, 0.1], pan, rev: 0.3 });
    t.g.gain.cancelScheduledValues(v.t);
    t.g.gain.setValueAtTime(0.0001, v.t);
    t.g.gain.linearRampToValueAtTime(0.12, v.t + 0.08);
    t.g.gain.linearRampToValueAtTime(0.38, v.t + d - 0.05); // se acerca
    t.g.gain.exponentialRampToValueAtTime(0.0001, v.t + d + 0.04);
    burst(v, { kind: 'white', a: 0.3, hold: 0.35, d: 0.15, peak: 0.12, filters: [{ type: 'bandpass', f: 2300, f2: 620, glide: d, Q: 6 }], pan });
    return v.t + d + 0.1;
  } },

  explosion: { gain: 0.42, max: 4, fn(v, o) {
    const pan = o.pan;
    tone(v, { f: 130, f2: 32, glide: 0.5, a: 0.003, d: 0.9, peak: 1.2, pan });
    tone(v, { f: 70, f2: 30, glide: 0.8, a: 0.01, d: 1.2, peak: 0.7, type: 'triangle', pan });
    burst(v, { kind: 'brown', a: 0.004, d: 1.2, peak: 1.3, filters: [{ type: 'lowpass', f: 3500, f2: 180, glide: 1.0, Q: 0.7 }, { shaper: 3.5 }], pan, rev: 0.45 });
    burst(v, { kind: 'white', a: 0.001, d: 0.09, peak: 0.8, filters: [{ type: 'lowpass', f: 6000, f2: 1200, glide: 0.1 }, { shaper: 2 }], pan });
    // crujido: chisporroteo de escombros
    const n = 26;
    for (let i = 0; i < n; i++) {
      const t0 = 0.04 + Math.pow(Math.random(), 1.8) * 0.9;
      burst(v, { t0, kind: 'white', a: 0.0005, d: rand(0.004, 0.02), peak: rand(0.15, 0.45) * (1 - t0), filters: [{ type: 'bandpass', f: rand(1500, 5000), Q: 2 }], pan: (pan || 0) + rand(-0.5, 0.5), rev: 0.3 });
    }
    return v.t + 1.6;
  } },

  hielo: { max: 4, fn(v, o) {
    const pan = o.pan;
    // salida de bazuca suave
    tone(v, { f: 150, f2: 55, glide: 0.1, a: 0.002, d: 0.15, peak: 0.7, pan });
    burst(v, { kind: 'pink', d: 0.08, peak: 0.5, filters: [{ type: 'lowpass', f: 1500 }], pan });
    // "fiuuu"
    burst(v, { kind: 'white', a: 0.02, d: 0.45, peak: 0.55, filters: [{ type: 'bandpass', f: 5200, f2: 1100, glide: 0.45, Q: 5 }], pan, rev: 0.35 });
    tone(v, { f: 2600, f2: 900, glide: 0.42, a: 0.02, d: 0.42, peak: 0.16, vib: [14, 40, 0], pan, rev: 0.4 });
    // cristales
    for (let i = 0; i < 9; i++) {
      const t0 = 0.06 + Math.random() * 0.45;
      ping(v, { t0, f: rand(2600, 6200), d: rand(0.12, 0.35), peak: rand(0.05, 0.12), partials: [[1, 1, 1], [2.32, 0.5, 0.6], [4.1, 0.3, 0.4]], pan: (pan || 0) + rand(-0.6, 0.6), rev: 0.7 });
    }
    return v.t + 0.9;
  } },

  impacto: { max: 6, gap: 0.02, fn(v, o) {
    const pan = o.pan, k = rand(0.88, 1.12);
    // golpe seco
    burst(v, { kind: 'pink', a: 0.001, d: 0.06, peak: 0.9, filters: [{ type: 'lowpass', f: 1600 * k, f2: 300, glide: 0.06 }], pan });
    // "squelch" húmedo: barrido de banda resonante
    burst(v, { kind: 'white', t0: 0.005, a: 0.004, d: 0.11, peak: 0.6, filters: [{ type: 'bandpass', f: 2400 * k, f2: 450 * k, glide: 0.1, Q: 4 }], pan });
    // "blop" cómico
    tone(v, { f: 420 * k, f2: 140 * k, glide: 0.07, a: 0.002, d: 0.09, peak: 0.55, pan });
    tone(v, { t0: 0.04, f: 260 * k, f2: 520 * k, glide: 0.05, a: 0.003, d: 0.05, peak: 0.18, pan });
    return v.t + 0.2;
  } },

  impacto_metal: { max: 3, gap: 0.02, fn(v, o) {
    const f = rand(470, 640);
    const e = metal(v, { f, d: 0.45, peak: 0.42, bend: 0.94, pan: o.pan, rev: 0.25 });
    burst(v, { kind: 'pink', d: 0.03, peak: 0.6, filters: [{ type: 'lowpass', f: 2500 }], pan: o.pan });
    tone(v, { f: 220, f2: 140, a: 0.001, d: 0.08, peak: 0.4, type: 'triangle', pan: o.pan }); // "clonk"
    return e;
  } },

  congelar: { gain: 2.2, max: 4, fn(v, o) {
    const pan = o.pan;
    burst(v, { kind: 'white', a: 0.001, d: 0.05, peak: 0.55, filters: [{ type: 'bandpass', f: 1800, Q: 1.5 }, { shaper: 3 }], pan });
    // escarcha granular: 38 granitos con una sola fuente de ruido (granos de sfx_mundo.js, ~7 nodos en vez de ~150)
    const lista = [];
    for (let i = 0; i < 38; i++) {
      const x = i / 38, lv = Math.sin(Math.PI * Math.min(1, x * 1.3 + 0.05));
      lista.push({ t: x * 0.55 + rand(0, 0.02), f: rand(2500, 7000), pk: rand(0.15, 0.45) * lv, d: rand(0.003, 0.012) });
    }
    granos(v, { lista, tipo: 'highpass', Q: 0.7, pan, spread: 0.4 });
    // brillo vítreo
    ping(v, { t0: 0.05, f: 3135, d: 0.6, peak: 0.08, partials: [[1, 1, 1], [1.5, 0.5, 0.7], [2.71, 0.3, 0.5]], pan, rev: 0.6 });
    ping(v, { t0: 0.2, f: 4186, d: 0.5, peak: 0.06, partials: [[1, 1, 1], [2.71, 0.3, 0.5]], pan, rev: 0.6 });
    return v.t + 0.9;
  } },

  racion_aparece: { gain: 1.2, max: 4, fn(v, o) {
    tone(v, { f: 280, f2: 950, glide: 0.06, a: 0.003, d: 0.09, peak: 0.6, pan: o.pan });
    burst(v, { kind: 'white', d: 0.02, peak: 0.15, filters: [{ type: 'bandpass', f: 1500, Q: 2 }], pan: o.pan });
    ping(v, { t0: 0.05, f: midiHz(91), d: 0.35, peak: 0.16, pan: o.pan, rev: 0.5 });
    return ping(v, { t0: 0.1, f: midiHz(96), d: 0.4, peak: 0.12, pan: o.pan, rev: 0.5 }) + 0.2;
  } },

  racion_recoge: { gain: 1.3, max: 4, fn(v, o) {
    const notes = [84, 88, 91, 96];
    let e = 0;
    notes.forEach((m, i) => {
      e = ping(v, { t0: i * 0.055, f: midiHz(m), d: 0.45 + i * 0.1, peak: 0.22, partials: [[1, 1, 1], [2, 0.35, 0.6], [3.01, 0.15, 0.4], [4.2, 0.08, 0.3]], pan: o.pan, rev: 0.45 });
    });
    tone(v, { f: 700, f2: 1400, glide: 0.12, a: 0.005, d: 0.1, peak: 0.2, type: 'triangle', pan: o.pan });
    return e + 0.2;
  } },

  colocar: { max: 4, fn(v, o) {
    const pan = o.pan;
    // thud en el suelo
    tone(v, { f: 130, f2: 55, glide: 0.08, a: 0.002, d: 0.16, peak: 0.9, pan });
    burst(v, { kind: 'brown', d: 0.12, peak: 0.8, filters: [{ type: 'lowpass', f: 900 }], pan });
    burst(v, { kind: 'white', d: 0.03, peak: 0.25, filters: [{ type: 'bandpass', f: 2500, Q: 1 }], pan }); // ropa/equipo
    // "¡hup!"
    const f0 = rand(170, 200);
    const e = voice(v, { t0: 0.045, dur: 0.17, f0: [[0, f0 * 0.92], [0.05, f0 * 1.18], [0.17, f0 * 1.05]],
      vowels: [[0, 'u'], [0.06, 'uh'], [0.17, 'uh']], hAttack: 0.9, breath: 0.05, a: 0.025, r: 0.02, peak: 0.55, vib: [6, 10], jitter: 8, pan });
    // cierre de labios "p"
    burst(v, { t0: 0.215, kind: 'pink', d: 0.015, peak: 0.3, filters: [{ type: 'lowpass', f: 1200 }], pan });
    return e + 0.08;
  } },

  pala: { gain: 1.6, max: 3, fn(v, o) {
    const pan = o.pan;
    // raspado de pala
    burst(v, { kind: 'white', a: 0.02, d: 0.14, peak: 0.45, filters: [{ type: 'bandpass', f: 1800, f2: 3200, glide: 0.15, Q: 2 }], pan });
    metal(v, { t0: 0.02, f: 900, d: 0.25, peak: 0.18, pan, rev: 0.2 });
    // golpe de tierra
    burst(v, { t0: 0.12, kind: 'brown', d: 0.15, peak: 0.7, filters: [{ type: 'lowpass', f: 700 }], pan });
    // "fwip" hacia arriba: el soldado se va
    tone(v, { t0: 0.16, f: 300, f2: 1300, glide: 0.14, a: 0.01, d: 0.14, peak: 0.28, type: 'triangle', pan, rev: 0.3 });
    return v.t + 0.45;
  } },

  tarjeta: { gain: 1.3, max: 4, fn(v, o) {
    burst(v, { kind: 'white', d: 0.004, peak: 0.6, filters: [{ type: 'highpass', f: 3500 }], pan: o.pan });
    tone(v, { f: 1650, f2: 1900, glide: 0.02, a: 0.001, d: 0.045, peak: 0.3, type: 'triangle', pan: o.pan });
    burst(v, { t0: 0.01, kind: 'pink', d: 0.03, peak: 0.25, filters: [{ type: 'bandpass', f: 900, Q: 2 }], pan: o.pan }); // cartón
    return v.t + 0.1;
  } },

  sin_raciones: { max: 2, fn(v, o) {
    // "bzzt-bzzt" cómico
    for (let i = 0; i < 2; i++) {
      const t0 = i * 0.15;
      for (const [f, ty] of [[118, 'square'], [124, 'sawtooth'], [59, 'square']]) {
        tone(v, { t0, f: f * (1 - i * 0.06), f2: f * (0.94 - i * 0.08), glide: 0.12, type: ty, a: 0.004, hold: 0.08, d: 0.04, peak: 0.16, filters: [{ type: 'lowpass', f: 1600, Q: 3 }], pan: o.pan });
      }
    }
    return v.t + 0.35;
  } },

  mordisco: { max: 5, gap: 0.03, fn(v, o) {
    const pan = o.pan, k = rand(0.9, 1.1);
    // apertura húmeda
    burst(v, { kind: 'white', a: 0.01, d: 0.05, peak: 0.25, filters: [{ type: 'bandpass', f: 900 * k, f2: 1800 * k, glide: 0.05, Q: 3 }], pan });
    // CHOMP: crujido distorsionado + dientes + golpe grave
    const t0 = 0.06;
    burst(v, { t0, kind: 'pink', a: 0.001, d: 0.09, peak: 0.95, filters: [{ type: 'lowpass', f: 2800 * k, f2: 600, glide: 0.08 }, { shaper: 4 }], pan });
    burst(v, { t0, kind: 'white', d: 0.006, peak: 0.6, filters: [{ type: 'highpass', f: 4500 }], pan });
    tone(v, { t0, f: 170 * k, f2: 75, glide: 0.08, a: 0.001, d: 0.12, peak: 0.8, pan });
    // masticado
    burst(v, { t0: 0.17, kind: 'pink', d: 0.05, peak: 0.3, filters: [{ type: 'bandpass', f: 1300 * k, Q: 2 }, { shaper: 3 }], pan });
    return v.t + 0.3;
  } },

  gemido: { gain: 1.25, max: 4, gap: 0.08, fn(v, o) {
    const dur = rand(0.9, 1.5);
    const base = rand(78, 98);
    const paths = [
      [[0, 'u'], [0.35, 'o'], [0.75, 'aa'], [1, 'uh']],
      [[0, 'uh'], [0.4, 'a'], [1, 'o']],
      [[0, 'o'], [0.3, 'u'], [0.6, 'aa'], [1, 'u']],
      [[0, 'm' /* cerrado */], [0.2, 'u'], [0.7, 'uh'], [1, 'u']],
    ];
    const path = pick(paths).map(([x, w]) => [x * dur, w === 'm' ? 'u' : w]);
    const e = voice(v, {
      dur, f0: [[0, base * 0.9], [dur * 0.35, base * rand(1.05, 1.25)], [dur, base * rand(0.7, 0.85)]],
      vowels: path, fry: rand(0.45, 0.7), fryRate: rand(22, 34), dist: 2.2, breath: 0.12, hAttack: 0.2,
      formantScale: 0.86, a: 0.12, r: 0.3, peak: 0.55, vib: [rand(3, 5), 30], jitter: 30, pan: o.pan, rev: 0.25,
    });
    return e;
  } },

  zombi_muere: { max: 4, fn(v, o) {
    const pan = o.pan;
    const base = rand(100, 125);
    voice(v, { dur: 0.95, f0: [[0, base], [0.15, base * 1.3], [0.95, base * 0.45]],
      vowels: [[0, 'uh'], [0.15, 'aa'], [0.6, 'o'], [0.95, 'u']], fry: 0.55, fryRate: 26, dist: 2.5, breath: 0.15, hAttack: 0.4,
      formantScale: 0.88, a: 0.03, r: 0.35, peak: 0.6, vib: [7, 60], jitter: 25, pan, rev: 0.3 });
    // se desploma
    const t0 = 0.85;
    tone(v, { t0, f: 110, f2: 45, glide: 0.12, a: 0.002, d: 0.25, peak: 0.9, pan });
    burst(v, { t0, kind: 'brown', d: 0.22, peak: 0.8, filters: [{ type: 'lowpass', f: 800 }], pan, rev: 0.2 });
    burst(v, { t0: t0 + 0.12, kind: 'pink', d: 0.08, peak: 0.35, filters: [{ type: 'lowpass', f: 1200 }], pan });
    for (let i = 0; i < 4; i++) burst(v, { t0: t0 + 0.05 + i * rand(0.04, 0.07), kind: 'white', d: 0.01, peak: 0.18, filters: [{ type: 'bandpass', f: rand(1500, 3000), Q: 3 }], pan });
    return v.t + 1.4;
  } },

  brazo_cae: { max: 4, fn(v, o) {
    const pan = o.pan;
    // pop de "descorche"
    tone(v, { f: 650, f2: 180, glide: 0.05, a: 0.001, d: 0.07, peak: 0.6, pan });
    burst(v, { kind: 'white', d: 0.01, peak: 0.45, filters: [{ type: 'bandpass', f: 2200, Q: 1.5 }], pan });
    // plaf al tocar el suelo
    const t0 = 0.3;
    burst(v, { t0, kind: 'pink', a: 0.002, d: 0.12, peak: 0.85, filters: [{ type: 'lowpass', f: 1400, f2: 300, glide: 0.1 }], pan });
    burst(v, { t0, kind: 'white', a: 0.003, d: 0.1, peak: 0.4, filters: [{ type: 'bandpass', f: 1800, f2: 500, glide: 0.1, Q: 3 }], pan });
    tone(v, { t0, f: 120, f2: 50, glide: 0.08, a: 0.002, d: 0.12, peak: 0.6, pan });
    return v.t + 0.55;
  } },

  casco_cae: { max: 3, fn(v, o) {
    const pan = o.pan;
    const f = rand(700, 820);
    const bounces = [0, 0.3, 0.5, 0.64, 0.74, 0.81, 0.86, 0.9, 0.93];
    let e = 0;
    // los dos primeros botes con el metal completo; los rebotes chicos, con 3 parciales y sin reverb
    // (casi no se distinguen y así el efecto baja de ~250 a ~110 nodos)
    bounces.forEach((t0, i) => {
      const lv = Math.pow(0.68, i);
      e = metal(v, { t0, f: f * (1 + (i % 2) * 0.03), d: 0.5 * lv + 0.08, peak: 0.3 * lv, bend: 0.97, pan, // 0.3: sin los paneos ±0,1 de antes suena ~3 dB más fuerte
        rev: i < 2 ? 0.3 : 0, ratios: i < 2 ? undefined : [1, 1.47, 2.09] });
    });
    return Math.max(e, v.t + 1.3);
  } },

  minitanque: { max: 2, fn(v, o) {
    const { ctx } = v; const T = v.t; const pan = o.pan;
    // motor de arranque "rr-rr-rr"
    for (let i = 0; i < 4; i++) {
      const t0 = i * 0.09;
      burst(v, { t0, kind: 'pink', a: 0.01, d: 0.06, peak: 0.45, filters: [{ type: 'bandpass', f: 400 + i * 40, Q: 2 }, { shaper: 2 }], pan });
      tone(v, { t0, f: 70 + i * 6, a: 0.005, d: 0.06, peak: 0.35, type: 'sawtooth', filters: [{ type: 'lowpass', f: 500 }], pan });
    }
    // arranca: motor con pulsos de combustión
    const t1 = 0.38, end = T + 1.5;
    const eng = ctx.createOscillator(); eng.type = 'sawtooth';
    eng.frequency.setValueAtTime(30 * v.p, T + t1);
    eng.frequency.linearRampToValueAtTime(62 * v.p, T + t1 + 0.3);
    eng.frequency.linearRampToValueAtTime(48 * v.p, end);
    const am = ctx.createGain(); am.gain.value = 0.5;
    const puls = ctx.createOscillator(); puls.type = 'square';
    puls.frequency.setValueAtTime(9, T + t1); puls.frequency.linearRampToValueAtTime(17, T + t1 + 0.3); puls.frequency.linearRampToValueAtTime(14, end);
    const pg = ctx.createGain(); pg.gain.value = 0.5; puls.connect(pg); pg.connect(am.gain);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = 3;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, T + t1); g.gain.linearRampToValueAtTime(0.7, T + t1 + 0.05);
    g.gain.setValueAtTime(0.7, end - 0.35); g.gain.exponentialRampToValueAtTime(0.0001, end);
    eng.connect(am); am.connect(lp); lp.connect(g);
    const pn = ctx.createStereoPanner(); pn.pan.value = (pan || 0) + (v.pan0 || 0); g.connect(pn); pn.connect(v.outSt || v.out); // posición absoluta (ver connectOut)
    eng.start(T + t1); eng.stop(end + 0.05); puls.start(T + t1); puls.stop(end + 0.05);
    // traqueteo de orugas: clics metálicos rítmicos
    for (let t = t1 + 0.1, i = 0; t < 1.4; t += 0.055 + Math.random() * 0.012, i++) {
      const lv = Math.min(1, (t - t1) * 3) * (t > 1.15 ? (1.4 - t) * 4 : 1);
      burst(v, { t0: t, kind: 'white', d: 0.015, peak: 0.22 * lv * (i % 3 === 0 ? 1.4 : 1), filters: [{ type: 'bandpass', f: rand(1800, 3200), Q: 4 }], pan });
    }
    // petardeo cómico
    burst(v, { t0: 0.62, kind: 'pink', d: 0.06, peak: 0.6, filters: [{ type: 'lowpass', f: 1500 }, { shaper: 4 }], pan, rev: 0.3 });
    tone(v, { t0: 0.62, f: 160, f2: 60, a: 0.001, d: 0.09, peak: 0.5, pan });
    return end + 0.1;
  } },

  oleada: { max: 1, duck: [0.35, 2.4], fn(v, o) {
    // Corneta desafinada: G4 C5 E5 G5 ... A5 G5 (la última se quiebra); la A5 evita que suene al toque "Charge!"
    const n = [[67, 0, 0.14], [72, 0.16, 0.14], [76, 0.32, 0.14], [79, 0.48, 0.34], [81, 0.86, 0.12], [79, 1.0, 0.85]];
    n.forEach(([m, t0, d], i) => {
      const sour = i === 2 ? 38 : i === 4 ? -30 : 0;
      const last = i === n.length - 1;
      brass(v, { t0, f: midiHz(m) * Math.pow(2, sour / 1200), dur: d, peak: 0.32, bright: last ? 6 : 5, scoop: -80,
        vib: last ? [6.5, 30, 0.2] : null, a: 0.02, r: last ? 0.2 : 0.04,
        bend: last ? [[0.45, 1], [0.6, 1.06], [0.62, 0.89], [0.85, 0.84]] : null, pan: o.pan, rev: 0.3 });
    });
    // golpe de bombo + platillo de alarma
    tone(v, { f: 90, f2: 45, a: 0.003, d: 0.4, peak: 0.6 });
    burst(v, { kind: 'white', d: 0.9, peak: 0.2, filters: [{ type: 'highpass', f: 5000 }], rev: 0.3 });
    return v.t + 2.1;
  } },

  primera_oleada: { gain: 0.68, max: 1, duck: [0.5, 1.6], fn(v, o) {
    const dur = 1.05;
    // redoble: una sola fuente de ruido para todos los golpes (granos) + el cuerpo tonal en un tren (campanitas)
    const golpes = [];
    for (let t = 0; t < dur; t += 0.035) {
      const vel = (0.15 + 0.6 * (t / dur)) * rand(0.85, 1);
      golpes.push({ t, vel });
    }
    granos(v, { lista: golpes.map(({ t, vel }) => ({ t, f: 1100, pk: 0.55 * vel, d: 0.09 + 0.07 * vel, a: 0.001 })), tipo: 'highpass', spread: 0, carriles: 1, rev: 0.15 });
    campanitas(v, { lista: golpes.map(({ t, vel }) => ({ t, f: 200, f2: 160, glide: 0.04, pk: 0.45 * vel * 0.5, d: 0.06 })), type: 'triangle' });
    snareHit(v, dur + 0.02, 1, 1);
    tone(v, { t0: dur + 0.02, f: 95, f2: 45, a: 0.002, d: 0.45, peak: 0.9 });
    burst(v, { t0: dur + 0.02, kind: 'white', d: 1.0, peak: 0.35, filters: [{ type: 'highpass', f: 4500 }], rev: 0.4 });
    return v.t + dur + 1.1;
  } },

  victoria: { gain: 0.72, max: 1, duck: [0.15, 3.3], fn(v, o) {
    // ta-ta-ta TAAA · ta-ta-ta TAAA · acorde final
    // Cada voz del arreglo es UNA línea de metal (lineaBronce) que cambia de nota, en vez de un brass() por nota:
    // mismo carácter con ~120 nodos en lugar de ~330.
    const B = 70; // Bb4
    const seq = [
      [[B - 5], 0, 0.11], [[B - 5], 0.13, 0.11], [[B - 5], 0.26, 0.11], [[B, B - 5], 0.4, 0.45],
      [[B - 3, B - 7], 0.9, 0.11], [[B - 3, B - 7], 1.03, 0.11], [[B + 2, B - 3], 1.16, 0.11], [[B + 4, B], 1.3, 0.4],
      [[B + 7, B + 4, B, B - 5], 1.8, 1.15],
    ];
    const ult = seq.length - 1;
    for (const j of [0, 1]) {
      const notas = seq.filter(([ms]) => ms.length > j).map(([ms, t0, d], i, arr) => ({ t0, m: ms[j], d, r: t0 === seq[ult][1] ? 0.4 : 0.04 }));
      lineaBronce(v, { notas, peak: 0.24 - j * 0.03, bright: 6, vib: [5.5, 18, 0.3], pan: (j - 1) * 0.3, rev: 0.35 });
    }
    seq[ult][0].slice(2).forEach((m, k) => { const j = k + 2;
      brass(v, { t0: seq[ult][1], f: midiHz(m), dur: seq[ult][2], peak: 0.24 - j * 0.03, bright: 6, vib: [5.5, 18, 0.3], r: 0.4, pan: (j - 1) * 0.3, rev: 0.35 }); });
    // tuba
    lineaBronce(v, { notas: [[46, 0.4, 0.4], [41, 1.3, 0.4], [34, 1.8, 1.1]].map(([m, t0, d]) => ({ t0, m, d, r: 0.2 })), peak: 0.3, bright: 4 });
    // percusión
    [0, 0.13, 0.26].forEach((t0) => snareHit(v, t0, 0.5, 0.6));
    snareHit(v, 0.4, 0.8, 1); snareHit(v, 1.3, 0.8, 1);
    const redoble = []; for (let t = 1.45; t < 1.78; t += 0.03) redoble.push({ t, vel: 0.25 + (t - 1.45) });
    granos(v, { lista: redoble.map(({ t, vel }) => ({ t, f: 1100, pk: 0.55 * vel, d: 0.09 + 0.07 * vel, a: 0.001 })), tipo: 'highpass', spread: 0, carriles: 1, rev: 0.15 });
    campanitas(v, { lista: redoble.map(({ t, vel }) => ({ t, f: 200, f2: 160, glide: 0.04, pk: 0.45 * vel * 0.5, d: 0.06 })), type: 'triangle' });
    tone(v, { t0: 0.4, f: 90, f2: 45, d: 0.35, peak: 0.7 });
    tone(v, { t0: 1.8, f: 90, f2: 40, d: 0.6, peak: 0.9 });
    burst(v, { t0: 1.8, kind: 'white', d: 1.6, peak: 0.35, filters: [{ type: 'highpass', f: 4000 }], rev: 0.5 });
    // glockenspiel chispeante
    [82, 86, 89, 94].forEach((m, i) => ping(v, { t0: 1.85 + i * 0.07, f: midiHz(m), d: 0.9, peak: 0.1, rev: 0.6, partials: [[1, 1, 1], [2.76, 0.4, 0.5]] }));
    return v.t + 3.3;
  } },

  derrota: { max: 1, duck: [0.1, 3.0], fn(v, o) {
    // trombón "wah wah wah waaaah" con sordina plunger
    const notes = [[50, 0, 0.42], [49, 0.5, 0.42], [48, 1.0, 0.42], [47, 1.5, 1.1]];
    notes.forEach(([m, t0, d], i) => {
      const last = i === 3;
      brass(v, { t0, f: midiHz(m), dur: d, peak: 0.4, scoop: -50, spread: 7, Q: 4,
        wah: last ? [[0.06, 5], [0.25, 3], [1.1, 1.3]] : [[0.05, 1.5], [0.18, 5.5], [0.38, 1.6]],
        vib: last ? [5, 70, 0.25] : null, bend: last ? [[0.3, 1], [1.05, 0.95]] : null, r: last ? 0.35 : 0.06, rev: 0.3 });
    });
    return v.t + 2.75;
  } },

  boton: { gain: 1.5, max: 3, gap: 0.03, fn(v, o) {
    tone(v, { f: 900, f2: 1350, glide: 0.03, a: 0.002, d: 0.05, peak: 0.22, type: 'triangle', pan: o.pan });
    burst(v, { kind: 'white', d: 0.003, peak: 0.25, filters: [{ type: 'highpass', f: 5000 }], pan: o.pan });
    return v.t + 0.08;
  } },

  cocinar: { gain: 1.4, max: 2, fn(v, o) {
    const pan = o.pan;
    burst(v, { kind: 'brown', a: 0.15, hold: 0.8, d: 0.3, peak: 0.3, filters: [{ type: 'lowpass', f: 450 }], pan });
    for (let i = 0; i < 18; i++) {
      const t0 = rand(0, 1.15), f = rand(220, 520);
      tone(v, { t0, f, f2: f * rand(1.8, 2.8), glide: rand(0.02, 0.045), a: 0.004, d: rand(0.03, 0.06), peak: rand(0.12, 0.28), pan: (pan || 0) + rand(-0.3, 0.3) });
    }
    // tapa que tintinea
    metal(v, { t0: 0.5, f: 1200, d: 0.12, peak: 0.08, pan });
    metal(v, { t0: 0.58, f: 1180, d: 0.1, peak: 0.06, pan });
    return v.t + 1.4;
  } },
};

// Efectos de armas por soldado (sfx_armas.js) y de zombis/jefes/mundos (sfx_mundo.js)
Object.assign(SFX, SFX_ARMAS, SFX_MUNDO);

// Sonidos de zombis, jefes Zombot y eventos de cada mundo.
// Mismo formato que SFX en sfx.js: { gain, max, gap, fn(v, o) → instante en que termina }.
// No llamar funciones de sfx.js al evaluar el módulo (import circular): sólo dentro de fn.
// Acá sólo usamos primitivas de synth.js, que no tiene ese problema.
// También exporta los ayudantes baratos de granos (granos, campanitas, chispas) que usa sfx_armas.js.
import { tone, burst, ping, metal, voice, connectOut, noiseSrc, midiHz, rand, pick } from './synth.js';

// ---------------------------------------------------------------------------
// Granos baratos: en vez de una fuente + filtro + ganancia (+ paneo) por grano, UNA fuente de ruido
// y como mucho 2 "carriles" (izquierda/derecha) con su filtro y su ganancia. Todas las envolventes
// de grano de un carril van en el mismo AudioParam, sin pisarse: cada caída se recorta para que
// termine antes del grano siguiente. Un efecto con 25 granos pasa de ~100 nodos a ~7.
// En la ruta liviana (v.lite, celular) se usa un solo carril y un tercio de los granos al azar.
// ---------------------------------------------------------------------------
const EPS = 0.0001;
const clampF = (f) => Math.max(20, Math.min(20000, f));

// Reparte los golpes (ya ordenados) en n carriles alternados; si los dos carriles están ocupados
// (golpes a menos de 2 ms), el golpe se descarta.
function enCarriles(lista, n) {
  const out = Array.from({ length: n }, () => []), libre = new Array(n).fill(-1);
  let k = 0;
  for (const g of lista) {
    for (let j = 0; j < n; j++) {
      const c = (k + j) % n;
      if (g.t >= libre[c]) { out[c].push(g); libre[c] = g.t + 0.002; k = c + 1; break; }
    }
  }
  return out;
}
// Envolventes de una tanda de golpes sobre un AudioParam (ataque lineal, caída exponencial).
function envTanda(param, gs) {
  param.value = 0;
  for (let i = 0; i < gs.length; i++) {
    const g = gs[i], sig = gs[i + 1]?.t ?? Infinity;
    const a = Math.min(g.a ?? 0.0005, (sig - g.t) * 0.3);
    const d = Math.max(0.001, Math.min(g.d, sig - g.t - a - 0.0005));
    param.setValueAtTime(EPS, g.t);
    param.linearRampToValueAtTime(g.pk, g.t + a);
    param.exponentialRampToValueAtTime(EPS, g.t + a + d);
    g.fin = g.t + a + d;
  }
  const ult = gs[gs.length - 1];
  if (ult) param.setValueAtTime(0, ult.fin + 0.001);
}
function prepararTanda(v, o, n) {
  let lista = o.lista;
  if (!lista) {
    const { dur = 0, f1, f2, peak, d = [0.003, 0.012], curva = 1 } = o;
    const cant = v.lite ? Math.ceil(n / 3) : n;
    lista = [];
    for (let i = 0; i < cant; i++) {
      const x = Math.pow(Math.random(), curva);
      lista.push({ t: x * dur, f: rand(f1, f2), pk: peak * rand(0.5, 1) * (1 - x * 0.7), d: rand(d[0], d[1]) });
    }
  }
  const T = v.t + (o.t0 || 0);
  return lista.map((g) => ({ ...g, t: T + g.t })).sort((a, b) => a.t - b.t);
}
function salidaCarril(v, node, o, c, nc) {
  const pan = (o.pan || 0) + (nc > 1 ? (c ? 1 : -1) * (o.spread ?? 0.4) * 0.7 : 0);
  connectOut(v, node, { pan, rev: o.rev, dest: o.dest });
}

/**
 * Lluvia de granitos de ruido (papelitos, escarcha, chispas, crujidos).
 * o: { n, t0, dur, f1, f2, peak, d:[min,max], pan, spread, rev, curva, kind, tipo (filtro), Q, a, dest }
 *    o lista: [{ t, f, pk, d, a? }] con instantes relativos a t0 (golpes puntuales: no se ralean en lite).
 * Devuelve el instante en que termina.
 */
export function granos(v, o) {
  const gs = prepararTanda(v, o, o.n || 0);
  const T = v.t + (o.t0 || 0);
  if (!gs.length) return T;
  const nc = o.carriles ?? ((o.spread ?? 0.4) > 0.05 && !v.lite ? 2 : 1);
  const fin = Math.max(...gs.map((g) => g.t + (g.a ?? 0.0005) + g.d)) + 0.05;
  const src = noiseSrc(v, o.kind || 'white', gs[0].t, fin);
  const tipo = o.tipo || 'bandpass';
  enCarriles(gs, nc).forEach((tanda, c) => {
    if (!tanda.length) return;
    const f = v.ctx.createBiquadFilter(); f.type = tipo;
    if (o.Q != null || tipo === 'bandpass') f.Q.value = o.Q ?? 2.5;
    for (const g of tanda) f.frequency.setValueAtTime(clampF(g.f * v.p), g.t);
    const gn = v.ctx.createGain();
    envTanda(gn.gain, tanda);
    src.connect(f); f.connect(gn);
    salidaCarril(v, gn, o, c, nc);
  });
  return fin;
}

/**
 * Tren de golpes afinados (campanitas, cascabeles, burbujas, pajaritos): un juego de osciladores por
 * carril que cambia de nota en cada golpe, con una sola envolvente.
 * o: { lista: [{ t, f, f2?, glide?, pk, d }], partials: [[ratio, amp]], type, filtro: { type, f, Q }?, pan, spread, rev, carriles, dest }
 */
export function campanitas(v, o) {
  const gs = prepararTanda(v, o, 0);
  const T = v.t + (o.t0 || 0);
  if (!gs.length) return T;
  const nc = v.lite ? 1 : (o.carriles ?? 1);
  let parts = o.partials || [[1, 1]];
  if (v.lite) parts = parts.slice(0, 2);
  const fmax = Math.max(...gs.map((g) => Math.max(g.f, g.f2 || 0))) * v.p;
  parts = parts.filter(([r]) => fmax * r < v.ctx.sampleRate * 0.45);
  let fin = T;
  enCarriles(gs, nc).forEach((tanda, c) => {
    if (!tanda.length) return;
    const eg = v.ctx.createGain();
    envTanda(eg.gain, tanda);
    const stop = tanda[tanda.length - 1].fin + 0.05; fin = Math.max(fin, stop);
    for (const [r, amp] of parts) {
      const os = v.ctx.createOscillator(); os.type = o.type || 'sine';
      for (const g of tanda) {
        os.frequency.setValueAtTime(g.f * r * v.p, g.t);
        if (g.f2) os.frequency.exponentialRampToValueAtTime(g.f2 * r * v.p, g.t + (g.glide ?? 0.04));
      }
      let last = os;
      if (amp !== 1) { const ag = v.ctx.createGain(); ag.gain.value = amp; os.connect(ag); last = ag; }
      last.connect(eg);
      os.start(tanda[0].t); os.stop(stop);
    }
    let sal = eg;
    if (o.filtro) {
      const b = v.ctx.createBiquadFilter(); b.type = o.filtro.type || 'bandpass'; b.frequency.value = clampF(o.filtro.f);
      if (o.filtro.Q != null) b.Q.value = o.filtro.Q;
      eg.connect(b); sal = b;
    }
    salidaCarril(v, sal, o, c, nc);
  });
  return fin;
}

/**
 * Chisporroteo eléctrico barato: los chasquidos (ruido agudo) y el zumbido de cada chispa
 * comparten fuente. lista: [{ t, pk }] relativos a t0.
 */
export function chispas(v, { t0 = 0, lista, pan = 0, spread = 0.3, rev = 0, dest, f = 2500, zumbido = true }) {
  const gs = lista.map((x) => ({ t: x.t, f: f * rand(0.9, 1.3), pk: x.pk, d: x.d ?? rand(0.02, 0.05) }));
  const fin = granos(v, { t0, lista: gs, tipo: 'highpass', pan, spread, rev, dest });
  if (zumbido && !v.lite) {
    campanitas(v, { t0, lista: gs.map((x) => ({ t: x.t, f: rand(90, 130), pk: x.pk * 0.7, d: 0.06 })), type: 'sawtooth', filtro: { f: 1800, Q: 2 }, pan, dest });
  }
  return fin;
}

// ---------------------------------------------------------------------------
// Tabla zombi → sonidos. voz/muerte/mordisco son nombres de efecto; pitch multiplica el tono.
// Lo que falta cae en los sonidos de siempre (gemido / zombi_muere / mordisco).
// ---------------------------------------------------------------------------
export const SONIDO_ZOMBI = {
  recluta:       {},
  casco:         { pitch: 0.95 },
  blindado:      { voz: 'zv_lata', pitch: 0.92 },
  abanderado:    { pitch: 1.08 },
  saltador:      { pitch: 1.12 },
  periodico:     { pitch: 0.9 },
  escudo:        { voz: 'zv_lata', pitch: 1.05 },
  granadero:     { voz: 'zv_lata', pitch: 0.85 },
  sargento:      { voz: 'zv_punk', pitch: 0.72 },
  diablillo:     { voz: 'zv_chico', muerte: 'zm_chico', pitch: 1.1 },
  globo:         { pitch: 1.15 },
  excavador:     { pitch: 0.9 },
  paracaidista:  { pitch: 1.05 },
  coloso:        { voz: 'zv_grande', muerte: 'zm_grande', pitch: 0.9 },
  rapel:         { pitch: 1.1 },
  apisonadora:   { voz: 'zv_motor', muerte: 'zm_robot', pitch: 0.6 },
  ladron:        { voz: 'zv_risa', pitch: 1.05 },
  robot:         { voz: 'zv_robot', muerte: 'zm_robot', mordisco: 'zb_robot' },
  generador:     { voz: 'zv_robot', pitch: 1.2 },
  dron:          { voz: 'zv_robot', muerte: 'zm_robot', pitch: 1.6 },
  jetpack:       { pitch: 1.15 },
  mecha:         { voz: 'zv_robot', muerte: 'zm_robot', mordisco: 'zb_robot', pitch: 0.82 },
  flotador:      { voz: 'zv_patito' },
  buzo:          { voz: 'zv_burbujas' },
  surfista:      { pitch: 1.1 },
  ballenero:     { pitch: 0.85 },
  submarino:     { voz: 'zv_lata', muerte: 'zm_grande', pitch: 0.7 },
  esquiador:     { pitch: 1.15 },
  cubito:        { voz: 'zv_ahogado' },
  crio:          { voz: 'zv_lata', pitch: 1.1 },
  trineo:        { voz: 'zv_coro', pitch: 1.1 },
  yeti:          { voz: 'zv_bestia', muerte: 'zm_grande', pitch: 1.0 },
  caballero_z:   { voz: 'zv_lata', pitch: 1.0 },
  hechicero:     { voz: 'zv_risa', pitch: 0.8 },
  bufon:         { voz: 'zv_risa', pitch: 1.35 },
  ariete:        { voz: 'zv_coro', muerte: 'zm_grande', pitch: 0.9 },
  arquero:       { pitch: 1.05 },
  punk:          { voz: 'zv_punk' },
  glam:          { voz: 'zv_cantante', muerte: 'zm_cantante', pitch: 1.12 },
  breakdance:    { voz: 'zv_punk', pitch: 1.2 },
  groupie:       { voz: 'zv_chico', muerte: 'zm_chico', pitch: 1.3 },
  estrella_rock: { voz: 'zv_cantante', muerte: 'zm_grande', pitch: 0.8 },
};
const POR_DEFECTO = { voz: 'gemido', muerte: 'zombi_muere', mordisco: 'mordisco' };

/** Sonido de un zombi: tipo = 'voz' | 'muerte' | 'mordisco'. Devuelve { nombre, pitch }. */
export function sonidoZombi(id, tipo) {
  const s = SONIDO_ZOMBI[id] || {};
  return { nombre: s[tipo] || POR_DEFECTO[tipo], pitch: s.pitch || 1 };
}

// ---------------------------------------------------------------------------
// Ayudantes: destinos con procesado (filtro, peine metálico, modulación en anillo)
// ---------------------------------------------------------------------------
function filtroDest(v, type, f, Q, o) {
  const b = v.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (Q != null) b.Q.value = Q;
  connectOut(v, b, { pan: o.pan });
  return b;
}
// "voz adentro de una lata": peine con realimentación corta y banda de 500-2500 Hz (lata, no pecho)
function peineDest(v, ms, fb, o, seco = 0.3) {
  const { ctx } = v;
  const inp = ctx.createGain(), d = ctx.createDelay(0.05), g = ctx.createGain(), wet = ctx.createGain();
  d.delayTime.value = ms / 1000; g.gain.value = fb; wet.gain.value = 0.8;
  inp.connect(d); d.connect(g); g.connect(d); d.connect(wet);
  const dry = ctx.createGain(); dry.gain.value = seco;
  const banda = ctx.createBiquadFilter(); banda.type = 'bandpass'; banda.frequency.value = 1120; banda.Q.value = 0.56;
  inp.connect(dry); dry.connect(banda); wet.connect(banda);
  connectOut(v, banda, { pan: o.pan });
  return inp;
}
// voz robótica: modulación en anillo con una senoidal grave
function anilloDest(v, f, T, end, o) {
  const { ctx } = v;
  const g = ctx.createGain(); g.gain.value = 0;
  const m = ctx.createOscillator(); m.type = 'sine'; m.frequency.value = f;
  m.connect(g.gain); m.start(T); m.stop(end + 0.1);
  const dry = ctx.createGain(); dry.gain.value = 0.25;
  const inp = ctx.createGain(); inp.connect(g); inp.connect(dry);
  const sum = ctx.createGain(); sum.gain.value = 1.3; g.connect(sum); dry.connect(sum);
  connectOut(v, sum, { pan: o.pan });
  return inp;
}

// Gruñido base (como 'gemido') con parámetros para cada familia.
function gruñido(v, o, x = {}) {
  const dur = x.dur ?? rand(0.9, 1.4);
  const base = x.base ?? rand(78, 98);
  const paths = x.paths || [
    [[0, 'u'], [0.35, 'o'], [0.75, 'aa'], [1, 'uh']],
    [[0, 'uh'], [0.4, 'a'], [1, 'o']],
    [[0, 'o'], [0.3, 'u'], [0.6, 'aa'], [1, 'u']],
  ];
  const path = pick(paths).map(([t, w]) => [t * dur, w]);
  return voice(v, {
    t0: x.t0, dur, f0: x.f0 || [[0, base * 0.9], [dur * 0.35, base * rand(1.05, 1.25)], [dur, base * rand(0.7, 0.85)]],
    vowels: path, fry: x.fry ?? rand(0.45, 0.7), fryRate: x.fryRate ?? rand(22, 34), dist: x.dist ?? 2.2, breath: x.breath ?? 0.12,
    hAttack: x.hAttack ?? 0.2, formantScale: x.fs ?? 0.86, a: x.a ?? 0.12, r: x.r ?? 0.3, peak: x.peak ?? 0.55,
    vib: x.vib || [rand(3, 5), 30], jitter: x.jitter ?? 30, pan: x.dest ? 0 : o.pan, rev: x.rev ?? 0.25, dest: x.dest,
  });
}

let zapN = 0; // alterna las dos variantes de z_zap

// golpe sordo contra el suelo
function thud(v, t0, size, pan, rev = 0.2) {
  tone(v, { t0, f: 110 / size, f2: 40 / size, glide: 0.12, a: 0.002, d: 0.25 * size, peak: 0.9, pan });
  burst(v, { t0, kind: 'brown', d: 0.22 * size, peak: 0.8, filters: [{ type: 'lowpass', f: 800 / size }], pan, rev });
  return v.t + t0 + 0.3 * size;
}

// explosión compacta (para la secuencia de derrota del jefe)
function boom(v, t0, k, pan) {
  tone(v, { t0, f: 120 * k, f2: 32, glide: 0.45, a: 0.003, d: 0.8, peak: 1.0, pan });
  burst(v, { t0, kind: 'brown', a: 0.004, d: 0.9, peak: 1.1, filters: [{ type: 'lowpass', f: 3000 * k, f2: 200, glide: 0.8 }, { shaper: 3 }], pan, rev: 0.4 });
  burst(v, { t0, kind: 'white', a: 0.001, d: 0.07, peak: 0.6, filters: [{ type: 'lowpass', f: 5000 }], pan });
}
// esquirlas de varias explosiones en una sola tanda de granos
function esquirlas(v, tiempos, pan) {
  const lista = [];
  for (const t0 of tiempos) for (let i = 0; i < (v.lite ? 3 : 8); i++) lista.push({ t: t0 + 0.04 + Math.random() * 0.5, f: rand(1500, 4500), pk: rand(0.12, 0.3), d: rand(0.004, 0.015) });
  granos(v, { lista, Q: 2, pan, spread: 0.4, rev: 0.3 });
}

// chispazo eléctrico
function chispa(v, t0, pan, peak = 0.3) {
  chispas(v, { t0, lista: [{ t: 0, pk: peak }], pan, spread: 0 });
}
// n chispas al azar entre t1 y t2 (una sola tanda)
function chisporroteo(v, n, t1, t2, pan, pk1, pk2, spread = 0.4) {
  const lista = Array.from({ length: v.lite ? Math.ceil(n / 2) : n }, () => ({ t: rand(t1, t2), pk: rand(pk1, pk2) }));
  return chispas(v, { lista, pan, spread });
}
// varias burbujas "blup" en una sola tanda
function blups(v, n, t1, t2, f1, f2, pk1, pk2, pan, rev = 0.2) {
  const lista = Array.from({ length: v.lite ? Math.ceil(n / 2) : n }, () => { const f = rand(f1, f2); return { t: rand(t1, t2), f, f2: f * rand(2, 3), glide: 0.04, a: 0.003, pk: rand(pk1, pk2), d: 0.05 }; });
  return campanitas(v, { lista, pan, rev, carriles: 2, spread: 0.2 });
}


// ---------------------------------------------------------------------------
export const SFX_MUNDO = {
  // ======================= VOCES DE ZOMBI =======================
  // grande/pesado: gruñido grave y lento con retumbe de pecho
  zv_grande: { gain: 1.15, max: 2, gap: 0.3, fn(v, o) {
    const dur = rand(1.4, 1.9);
    burst(v, { kind: 'brown', a: 0.15, d: dur * 0.8, peak: 0.35, filters: [{ type: 'lowpass', f: 220 }], pan: o.pan });
    return gruñido(v, o, { dur, base: rand(50, 60), fs: 0.68, fry: 0.75, fryRate: rand(15, 20), dist: 3, peak: 0.62, breath: 0.18, rev: 0.35,
      paths: [[[0, 'o'], [0.4, 'aa'], [1, 'u']], [[0, 'u'], [0.5, 'o'], [1, 'uh']]] });
  } },

  // chico/agudo: risita de diablillo "ñe-je-je"
  // (una sola voz: cada "je" es un pulso de la envolvente)
  zv_chico: { gain: 1.2, max: 3, gap: 0.12, fn(v, o) {
    const n = 2 + Math.floor(Math.random() * 3), f = rand(250, 320);
    const f0 = [], vowels = [], amp = [];
    let t = 0;
    for (let i = 0; i < n; i++) {
      const d = rand(0.1, 0.16), ff = f * (1 - i * 0.06), hueco = rand(0.03, 0.06);
      f0.push([t, ff * 1.15], [t + d, ff * 0.9]);
      vowels.push([t, i ? 'e' : 'i'], [t + d, 'e']);
      amp.push([t + 0.01, 1], [t + d * 0.7, 0.75], [t + d, 0.04], [t + d + hueco * 0.8, 0.04]);
      t += d + hueco;
    }
    return voice(v, { dur: t, f0, vowels, amp, fry: 0.25, fryRate: 40, dist: 1.8, breath: 0.1, hAttack: 0.5, formantScale: 1.3, a: 0.01, r: 0.04,
      peak: 0.5, vib: [8, 30], jitter: 20, pan: o.pan, rev: 0.2 });
  } },

  // robot: gruñido monótono con modulación en anillo, servo y chisporroteo
  zv_robot: { gain: 0.9, max: 3, gap: 0.12, fn(v, o) {
    const dur = rand(0.8, 1.1), b = rand(95, 115);
    const T = v.t, end = T + dur;
    const dest = anilloDest(v, rand(48, 62), T, end, o);
    // escalones de tono: "uuh - aah - oh"
    const f0 = [[0, b], [dur * 0.32, b], [dur * 0.34, b * 1.19], [dur * 0.66, b * 1.19], [dur * 0.68, b * 0.84], [dur, b * 0.8]];
    voice(v, { dur, f0, vowels: [[0, 'u'], [dur * 0.4, 'aa'], [dur * 0.7, 'o'], [dur, 'u']], fry: 0.2, fryRate: 50, dist: 2, breath: 0.03,
      formantScale: 0.9, a: 0.04, r: 0.12, peak: 0.6, vib: [0.1, 0], jitter: 2, dest, rev: 0.2 });
    tone(v, { t0: dur * 0.1, f: 900, f2: 1300, glide: 0.25, a: 0.03, d: 0.25, peak: 0.05, type: 'square', filters: [{ type: 'bandpass', f: 1200, Q: 3 }], pan: o.pan });
    if (Math.random() < 0.6) chispa(v, dur * rand(0.5, 0.9), o.pan, 0.18);
    return end + 0.1;
  } },

  // voz adentro de armadura/escafandra: hueca y metálica
  // (peine de 4-6 ms bien realimentado, poca señal seca y 1-2 "clanc" de chapa: no se confunde con 'gemido')
  zv_lata: { gain: 1.6, max: 3, gap: 0.1, prio: 0, fn(v, o) {
    const dest = peineDest(v, rand(4, 6), 0.78, o, 0.3);
    const f = rand(520, 680), n = Math.random() < 0.5 ? 1 : 2;
    const golpes = Array.from({ length: n }, (_, i) => ({ t: i * 0.11, f: f * (1 - i * 0.08), pk: 0.35 - i * 0.12, d: 0.16 }));
    campanitas(v, { lista: golpes, partials: [[1, 1], [2.32, 0.5]], type: 'triangle', dest });
    granos(v, { lista: golpes.map((g) => ({ t: g.t, f: 2600, pk: g.pk * 0.9, d: 0.012 })), Q: 1.2, dest, spread: 0 });
    return gruñido(v, o, { t0: 0.06, dest, peak: 0.55, rev: 0.15 });
  } },

  // bestia (yeti): rugido rasposo
  zv_bestia: { gain: 1.0, max: 2, gap: 0.3, fn(v, o) {
    const dur = rand(1.0, 1.3), b = rand(105, 125);
    burst(v, { a: 0.08, d: dur * 0.9, kind: 'pink', peak: 0.35, filters: [{ type: 'bandpass', f: 450, f2: 300, glide: dur, Q: 1.5 }, { shaper: 3 }], pan: o.pan });
    return voice(v, { dur, f0: [[0, b * 0.8], [0.2, b * 1.3], [dur * 0.6, b * 1.1], [dur, b * 0.6]], vowels: [[0, 'o'], [0.2, 'aa'], [dur * 0.7, 'a'], [dur, 'o']],
      fry: 0.8, fryRate: rand(36, 44), dist: 4, breath: 0.35, hAttack: 0.5, formantScale: 0.74, a: 0.06, r: 0.35, peak: 0.6, vib: [6, 40], jitter: 40, pan: o.pan, rev: 0.35 });
  } },

  // cantante (glam / estrella de rock): "uuuh-yeeaah" afinado con vibrato
  zv_cantante: { gain: 1.1, max: 2, gap: 0.3, fn(v, o) {
    const esc = [45, 47, 50, 52, 55];
    const m1 = pick(esc), m2 = m1 + pick([3, 5, 7]);
    const f1 = midiHz(m1), f2 = midiHz(m2);
    const dur = rand(1.1, 1.4);
    return voice(v, { dur, f0: [[0, f1 * 0.94], [0.06, f1], [0.4, f1], [0.5, f2], [dur * 0.85, f2], [dur, f2 * 0.8]],
      vowels: [[0, 'u'], [0.38, 'u'], [0.5, 'e'], [0.7, 'aa'], [dur, 'a']], fry: 0.25, fryRate: 30, dist: 1.8, breath: 0.08, hAttack: 0.3,
      formantScale: 0.95, a: 0.05, r: 0.25, peak: 0.55, vib: [5.5, 55], jitter: 10, pan: o.pan, rev: 0.45 });
  } },

  // risa malvada / de bufón: "je-je-je-je"
  // (una sola voz: cada "je" es un pulso de la envolvente, con su tono y su vocal)
  zv_risa: { gain: 1.15, max: 3, gap: 0.15, fn(v, o) {
    const n = 4 + Math.floor(Math.random() * 3), b = rand(150, 185);
    const f0 = [], vowels = [], amp = [];
    let t = 0;
    for (let i = 0; i < n; i++) {
      const d = rand(0.09, 0.13), f = b * (1.25 - i * 0.07), hueco = rand(0.025, 0.05);
      f0.push([t, f * 1.1], [t + d, f * 0.92]);
      vowels.push([t, 'e'], [t + d, i % 2 ? 'a' : 'e']);
      amp.push([t + 0.008, 1], [t + d * 0.7, 0.75], [t + d, 0.04], [t + d + hueco * 0.8, 0.04]);
      t += d + hueco;
    }
    return voice(v, { dur: t, f0, vowels, amp, fry: 0.45, fryRate: 30, dist: 2.2, breath: 0.12, hAttack: 0.9, formantScale: 1.0, a: 0.008, r: 0.04,
      peak: 0.55, vib: [5, 20], jitter: 25, pan: o.pan, rev: 0.3 });
  } },

  // grito de punk / sargento: "¡OI!" "¡HEY!"
  zv_punk: { gain: 1.0, max: 3, gap: 0.15, fn(v, o) {
    const n = Math.random() < 0.4 ? 2 : 1, b = rand(150, 175);
    let e = v.t;
    for (let i = 0; i < n; i++) {
      const t0 = i * 0.42, d = rand(0.28, 0.36);
      const vw = pick([[[0, 'o'], [d * 0.6, 'o'], [d, 'i']], [[0, 'e'], [d * 0.5, 'e'], [d, 'i']], [[0, 'uh'], [d, 'a']]]);
      e = voice(v, { t0, dur: d, f0: [[0, b], [0.07, b * 1.3], [d, b * 0.95]], vowels: vw, fry: 0.4, fryRate: 32, dist: 4, breath: 0.1, hAttack: 0.7,
        formantScale: 0.92, a: 0.015, r: 0.08, peak: 0.6, vib: [6, 25], jitter: 25, pan: o.pan, rev: 0.3 });
    }
    return e;
  } },

  // atrapado en un cubito de hielo: gruñido apagado + crujido de hielo
  zv_ahogado: { gain: 1.05, max: 3, gap: 0.12, fn(v, o) {
    const dest = filtroDest(v, 'lowpass', 520, 2, o);
    const e = gruñido(v, o, { dest, peak: 0.6, rev: 0.05 });
    ping(v, { t0: rand(0.2, 0.6), f: rand(3000, 4200), d: 0.25, peak: 0.05, partials: [[1, 1, 1], [2.32, 0.5, 0.6]], pan: o.pan, rev: 0.5 });
    return e;
  } },

  // buzo: gruñido gorgoteado con burbujas
  zv_burbujas: { gain: 1.4, max: 3, gap: 0.12, fn(v, o) {
    const dest = filtroDest(v, 'lowpass', 900, 4, o);
    const e = gruñido(v, o, { dest, dur: rand(0.8, 1.1), peak: 0.5, rev: 0.1 });
    blups(v, 9, 0.05, 1.0, 350, 800, 0.08, 0.16, o.pan);
    return e;
  } },

  // zombi con patito: gruñido corto + chillido de juguete de goma
  zv_patito: { gain: 1.4, max: 3, gap: 0.12, fn(v, o) {
    const e = gruñido(v, o, { dur: rand(0.7, 0.95) });
    const t0 = e - v.t + 0.05;
    for (let i = 0; i < 2; i++) {
      const tt = t0 + i * 0.16, f = rand(950, 1150);
      tone(v, { t0: tt, f, f2: f * 1.35, glide: 0.06, a: 0.008, d: 0.1, peak: 0.16, type: 'sawtooth', vib: [30, 60], filters: [{ type: 'bandpass', f: 1800, Q: 3 }], pan: o.pan });
    }
    return v.t + t0 + 0.45;
  } },

  // apisonadora: motor diésel que traquetea + gruñido grave
  zv_motor: { gain: 0.66, max: 2, gap: 0.3, fn(v, o) {
    const dur = 1.3, rate = rand(8, 10), golpes = [];
    for (let t = 0; t < dur; t += 1 / rate) golpes.push({ t, f: 380, a: 0.004, pk: 0.75, d: 0.07 });
    granos(v, { lista: golpes, kind: 'brown', tipo: 'lowpass', pan: o.pan, spread: 0 }); // traqueteo
    tone(v, { f: 48, f2: 44, a: 0.1, hold: dur - 0.4, d: 0.3, peak: 0.25, type: 'square', filters: [{ type: 'lowpass', f: 300 }], pan: o.pan });
    burst(v, { t0: dur * 0.6, kind: 'white', d: 0.25, peak: 0.12, filters: [{ type: 'bandpass', f: 2500, Q: 1 }], pan: o.pan }); // escape
    gruñido(v, o, { t0: 0.2, dur: 0.9, base: rand(60, 70), fs: 0.75, peak: 0.4 });
    return v.t + dur + 0.1;
  } },

  // coro de esfuerzo (ariete / trineo): "¡JUH! ¡JUH!" a varias voces
  // (dos voces desafinadas entre sí, cada una dice los dos "¡JUH!" con pulsos de envolvente)
  zv_coro: { gain: 1.4, max: 2, gap: 0.3, fn(v, o) {
    let e = v.t;
    for (let i = 0; i < 2; i++) {
      const b = rand(85, 125), off = rand(0, 0.03), d1 = rand(0.16, 0.22), d2 = rand(0.16, 0.22), t2 = 0.45 + rand(0, 0.03);
      const dur = t2 + d2;
      const f0 = [[0, b * 1.2], [d1, b * 0.85], [t2, b * 1.2], [dur, b * 0.85]];
      const vowels = [[0, 'uh'], [d1, 'u'], [t2, 'uh'], [dur, 'u']];
      const amp = [[d1 * 0.6, 0.8], [d1, 0.03], [t2 - 0.01, 0.03], [t2 + 0.01, 1], [t2 + d2 * 0.6, 0.8]];
      e = Math.max(e, voice(v, { t0: off, dur, f0, vowels, amp, fry: 0.5, fryRate: 28, dist: 3, breath: 0.1, hAttack: 0.8, formantScale: i ? 0.84 : 0.92,
        a: 0.01, r: 0.06, peak: 0.42, vib: [5, 20], jitter: 30, detune: i ? 18 : 11, pan: (o.pan || 0) + (i ? 0.15 : -0.15), rev: 0.25 }));
    }
    return e;
  } },

  // ======================= MUERTES Y MORDISCOS =======================
  zm_grande: { gain: 0.8, max: 2, gap: 0.2, fn(v, o) {
    const pan = o.pan, b = rand(70, 82);
    voice(v, { dur: 1.3, f0: [[0, b], [0.2, b * 1.35], [1.3, b * 0.4]], vowels: [[0, 'uh'], [0.2, 'aa'], [0.8, 'o'], [1.3, 'u']], fry: 0.7, fryRate: 18,
      dist: 3, breath: 0.18, hAttack: 0.4, formantScale: 0.7, a: 0.04, r: 0.4, peak: 0.6, vib: [6, 60], jitter: 25, pan, rev: 0.35 });
    // se desploma como un edificio
    const t0 = 1.15;
    tone(v, { t0, f: 75, f2: 28, glide: 0.3, a: 0.003, d: 0.6, peak: 1.0, pan });
    burst(v, { t0, kind: 'brown', d: 0.6, peak: 0.9, filters: [{ type: 'lowpass', f: 600, f2: 150, glide: 0.5 }], pan, rev: 0.4 });
    granos(v, { t0, lista: Array.from({ length: 6 }, (_, i) => ({ t: 0.05 + i * rand(0.05, 0.09), f: rand(1200, 2800), pk: 0.15, d: 0.012 })), Q: 3, pan, spread: 0 });
    return v.t + t0 + 0.9;
  } },

  zm_robot: { gain: 0.65, max: 3, gap: 0.1, fn(v, o) {
    const pan = o.pan;
    // se apaga: "biuuuu" descendente
    tone(v, { f: 700, f2: 55, glide: 0.8, a: 0.01, hold: 0.5, d: 0.35, peak: 0.28, type: 'square', filters: [{ type: 'lowpass', f: 2200, f2: 300, glide: 0.8 }], pan, rev: 0.3 });
    chisporroteo(v, 4, 0, 0.6, pan, 0.15, 0.3, 0.2);
    // chatarra al suelo
    const t0 = 0.75;
    metal(v, { t0, f: rand(260, 320), d: 0.45, peak: 0.35, bend: 0.95, pan, rev: 0.25 });
    metal(v, { t0: t0 + 0.12, f: rand(420, 520), d: 0.3, peak: 0.22, pan, rev: 0.25 });
    thud(v, t0, 1.1, pan);
    return v.t + 1.4;
  } },

  zm_chico: { gain: 1.0, max: 4, gap: 0.05, fn(v, o) {
    const pan = o.pan, b = rand(330, 400);
    voice(v, { dur: 0.32, f0: [[0, b], [0.06, b * 1.6], [0.32, b * 0.7]], vowels: [[0, 'i'], [0.32, 'u']], fry: 0.2, fryRate: 40, dist: 1.8, breath: 0.1,
      hAttack: 0.4, formantScale: 1.3, a: 0.01, r: 0.08, peak: 0.55, vib: [9, 40], jitter: 15, pan, rev: 0.25 });
    burst(v, { t0: 0.3, kind: 'pink', a: 0.004, d: 0.18, peak: 0.6, filters: [{ type: 'bandpass', f: 900, f2: 300, glide: 0.15, Q: 1.5 }], pan, rev: 0.3 }); // "puf"
    tone(v, { t0: 0.32, f: 220, f2: 90, glide: 0.08, a: 0.002, d: 0.1, peak: 0.5, pan });
    return v.t + 0.65;
  } },

  zm_cantante: { gain: 1.0, max: 2, gap: 0.2, fn(v, o) {
    const pan = o.pan, f = midiHz(pick([50, 52, 55]));
    voice(v, { dur: 1.2, f0: [[0, f], [0.5, f * 1.02], [1.2, f * 0.5]], vowels: [[0, 'a'], [0.6, 'aa'], [1.2, 'o']], fry: 0.3, fryRate: 30, dist: 2,
      breath: 0.1, hAttack: 0.3, formantScale: 0.95, a: 0.04, r: 0.35, peak: 0.6, vib: [6, 70], jitter: 10, pan, rev: 0.5 });
    return thud(v, 1.05, 1, pan) + 0.2;
  } },

  // mordisco robótico: tenaza metálica + servo
  zb_robot: { gain: 0.82, max: 4, gap: 0.04, fn(v, o) {
    const pan = o.pan, k = rand(0.9, 1.1);
    tone(v, { f: 600 * k, f2: 1100 * k, glide: 0.05, a: 0.005, d: 0.05, peak: 0.08, type: 'square', filters: [{ type: 'bandpass', f: 1400, Q: 2 }], pan });
    metal(v, { t0: 0.06, f: 650 * k, d: 0.18, peak: 0.3, bend: 0.97, pan });
    burst(v, { t0: 0.06, kind: 'pink', a: 0.001, d: 0.07, peak: 0.8, filters: [{ type: 'lowpass', f: 2400, f2: 500, glide: 0.06 }, { shaper: 4 }], pan });
    tone(v, { t0: 0.06, f: 160 * k, f2: 70, glide: 0.08, a: 0.001, d: 0.1, peak: 0.7, pan });
    return v.t + 0.32;
  } },

  // ======================= ACCIONES ESPECIALES =======================
  // pértiga: "boing" + zumbido de salto
  z_pertiga: { gain: 1.1, max: 3, gap: 0.05, fn(v, o) {
    const pan = o.pan;
    tone(v, { f: 180, f2: 140, a: 0.002, d: 0.35, peak: 0.5, type: 'triangle', vib: [16, 120], pan, rev: 0.2 }); // pértiga que vibra
    burst(v, { t0: 0.05, kind: 'white', a: 0.08, d: 0.4, peak: 0.4, filters: [{ type: 'bandpass', f: 600, f2: 2200, glide: 0.45, Q: 2.5 }], pan, rev: 0.3 });
    tone(v, { t0: 0.05, f: 300, f2: 900, glide: 0.3, a: 0.02, d: 0.3, peak: 0.18, pan });
    return v.t + 0.55;
  } },

  // pataleta del zombi del periódico: "¡ARGH!" + pisotones
  z_rabieta: { gain: 1.0, max: 2, gap: 0.2, fn(v, o) {
    const pan = o.pan, b = rand(140, 160);
    voice(v, { dur: 0.55, f0: [[0, b], [0.08, b * 1.6], [0.55, b * 1.1]], vowels: [[0, 'a'], [0.3, 'aa'], [0.55, 'uh']], fry: 0.5, fryRate: 34, dist: 4,
      breath: 0.15, hAttack: 0.6, formantScale: 0.9, a: 0.02, r: 0.12, peak: 0.6, vib: [7, 40], jitter: 40, pan, rev: 0.3 });
    const pisadas = [0, 1, 2, 3].map((i) => 0.15 + i * 0.13);
    campanitas(v, { lista: pisadas.map((t) => ({ t, f: 120, f2: 60, glide: 0.06, a: 0.002, pk: 0.45, d: 0.08 })), pan });
    granos(v, { lista: pisadas.map((t) => ({ t, f: 700, a: 0.002, pk: 0.4, d: 0.06 })), kind: 'brown', tipo: 'lowpass', pan, spread: 0 });
    return v.t + 0.75;
  } },

  // silbato del sargento: trino "prrrííí"
  z_silbato: { gain: 0.8, max: 2, gap: 0.2, fn(v, o) {
    const pan = o.pan, f = rand(2500, 2800);
    for (let k = 0; k < 2; k++) {
      const t0 = k * 0.32, d = k ? 0.5 : 0.22;
      tone(v, { t0, f, a: 0.01, hold: d - 0.06, d: 0.06, peak: 0.25, vib: [26, 90], pan, rev: 0.35 });
      burst(v, { t0, kind: 'white', a: 0.01, hold: d - 0.06, d: 0.06, peak: 0.08, filters: [{ type: 'bandpass', f, Q: 6 }], pan });
    }
    return v.t + 0.95;
  } },

  // globo que revienta + desinflado
  z_globo: { gain: 1.1, max: 3, gap: 0.05, fn(v, o) {
    const pan = o.pan;
    burst(v, { kind: 'white', a: 0.0005, d: 0.04, peak: 0.9, filters: [{ type: 'highpass', f: 900 }, { shaper: 3 }], pan, rev: 0.35 });
    tone(v, { f: 320, f2: 120, glide: 0.04, a: 0.001, d: 0.06, peak: 0.6, pan });
    // "fiiuuu" (el globo se va)
    tone(v, { t0: 0.06, f: 900, f2: 300, glide: 0.5, a: 0.02, d: 0.5, peak: 0.12, type: 'sawtooth', vib: [24, 80], filters: [{ type: 'bandpass', f: 1200, Q: 2 }], pan: (pan || 0) + 0.2, rev: 0.3 });
    return v.t + 0.75;
  } },

  // excavador: túnel bajo tierra (al aparecer)
  z_excava: { gain: 1.9, max: 2, gap: 0.3, fn(v, o) {
    const pan = o.pan;
    const ts = Array.from({ length: 6 }, (_, i) => i * 0.18 + rand(0, 0.04));
    granos(v, { lista: ts.map((t) => ({ t, f: 500, a: 0.01, pk: 0.5, d: 0.14 })), kind: 'brown', tipo: 'lowpass', pan, spread: 0 });
    granos(v, { lista: ts.map((t) => ({ t: t + 0.02, f: rand(1500, 2500), a: 0.01, pk: 0.15, d: 0.08 })), Q: 2, pan, spread: 0 });
    return v.t + 1.25;
  } },

  // excavador emerge: estallido de tierra
  z_emerge: { gain: 1.0, max: 2, gap: 0.1, fn(v, o) {
    const pan = o.pan;
    burst(v, { kind: 'brown', a: 0.005, d: 0.4, peak: 0.9, filters: [{ type: 'lowpass', f: 1200, f2: 300, glide: 0.35 }], pan, rev: 0.3 });
    tone(v, { f: 140, f2: 50, glide: 0.15, a: 0.002, d: 0.25, peak: 0.6, pan });
    granos(v, { n: 10, t0: 0.1, dur: 0.5, f1: 600, f2: 2000, peak: 0.25, d: [0.01, 0.03], kind: 'pink', Q: 2, pan, spread: 0.3 }); // terrones
    voice(v, { t0: 0.15, dur: 0.35, f0: [[0, 120], [0.1, 170], [0.35, 110]], vowels: [[0, 'a'], [0.35, 'uh']], fry: 0.5, dist: 2.5, breath: 0.1, hAttack: 0.5,
      formantScale: 0.88, a: 0.02, r: 0.1, peak: 0.4, pan, rev: 0.25 });
    return v.t + 0.75;
  } },

  // paracaidista: aterrizaje (tela que se desinfla + golpe)
  z_aterriza: { gain: 0.8, max: 3, gap: 0.05, fn(v, o) {
    const pan = o.pan;
    thud(v, 0, 0.9, pan);
    burst(v, { t0: 0.05, kind: 'white', a: 0.04, d: 0.35, peak: 0.25, filters: [{ type: 'bandpass', f: 900, f2: 400, glide: 0.35, Q: 1 }], pan, rev: 0.2 });
    return v.t + 0.55;
  } },

  // pisotón del coloso
  z_pisoton: { gain: 0.5, max: 2, gap: 0.1, fn(v, o) {
    const pan = o.pan;
    tone(v, { f: 70, f2: 26, glide: 0.35, a: 0.002, d: 0.6, peak: 1.1, pan });
    burst(v, { kind: 'brown', a: 0.002, d: 0.6, peak: 1.1, filters: [{ type: 'lowpass', f: 1500, f2: 160, glide: 0.5 }, { shaper: 2.5 }], pan, rev: 0.4 });
    metal(v, { t0: 0.01, f: 210, d: 0.3, peak: 0.25, bend: 0.9, pan }); // casco del soldado aplastado
    granos(v, { n: 10, t0: 0.05, dur: 0.5, f1: 1200, f2: 3500, peak: 0.3, d: [0.005, 0.02], Q: 2, pan, spread: 0.4, rev: 0.3 }); // escombros
    return v.t + 1.0;
  } },

  // el coloso revolea un diablillo: zumbido + "¡yuju!"
  z_lanza: { gain: 1.0, max: 2, gap: 0.1, fn(v, o) {
    const pan = o.pan;
    burst(v, { kind: 'white', a: 0.05, d: 0.35, peak: 0.45, filters: [{ type: 'bandpass', f: 500, f2: 1800, glide: 0.35, Q: 2 }], pan, rev: 0.3 });
    voice(v, { t0: 0.1, dur: 0.6, f0: [[0, 330], [0.25, 560], [0.6, 420]], vowels: [[0, 'i'], [0.3, 'u'], [0.6, 'i']], fry: 0.15, dist: 1.5, breath: 0.08, hAttack: 0.3,
      formantScale: 1.3, a: 0.02, r: 0.15, peak: 0.42, vib: [8, 50], pan: (pan || 0) - 0.2, rev: 0.35 });
    return v.t + 0.8;
  } },

  // helicóptero del rapel: aspas "chop-chop"
  z_helicoptero: { gain: 2.2, max: 2, gap: 0.3, fn(v, o) {
    const pan = o.pan, dur = 1.6, rate = 13, aspas = [];
    for (let t = 0; t < dur; t += 1 / rate) aspas.push([t, Math.sin(Math.PI * Math.min(1, t / dur * 1.1 + 0.05))]);
    // cada aspa: golpe grave + soplido; una tanda de granos para cada capa
    granos(v, { lista: aspas.map(([t, lv]) => ({ t, f: 600, a: 0.004, pk: 0.55 * lv, d: 0.05 })), kind: 'pink', tipo: 'lowpass', pan, spread: 0 });
    granos(v, { lista: aspas.map(([t, lv]) => ({ t, f: 1800, a: 0.003, pk: 0.12 * lv, d: 0.03 })), Q: 1, pan, spread: 0 });
    tone(v, { f: 220, a: 0.3, hold: dur - 0.6, d: 0.3, peak: 0.05, type: 'sawtooth', filters: [{ type: 'lowpass', f: 900 }], pan });
    return v.t + dur + 0.1;
  } },

  // generador de escudo: burbujas de energía "vuuum"
  z_escudo_gen: { gain: 1.3, max: 2, gap: 0.2, fn(v, o) {
    const pan = o.pan;
    tone(v, { f: 110, f2: 220, glide: 0.4, a: 0.05, d: 0.6, peak: 0.4, type: 'sawtooth', filters: [{ type: 'lowpass', f: 400, f2: 2400, glide: 0.4, Q: 6 }], pan, rev: 0.4 });
    tone(v, { f: 440, f2: 880, glide: 0.4, a: 0.05, d: 0.5, peak: 0.08, vib: [12, 40], pan, rev: 0.5 });
    ping(v, { t0: 0.35, f: 1760, d: 0.6, peak: 0.08, pan, rev: 0.6 });
    return v.t + 1.0;
  } },

  // burbuja de energía que revienta
  z_burbuja_pop: { gain: 1.8, max: 3, gap: 0.05, fn(v, o) {
    tone(v, { f: 1400, f2: 300, glide: 0.12, a: 0.002, d: 0.14, peak: 0.25, type: 'triangle', pan: o.pan, rev: 0.3 });
    burst(v, { kind: 'white', d: 0.05, peak: 0.25, filters: [{ type: 'highpass', f: 3000 }], pan: o.pan });
    return ping(v, { t0: 0.02, f: 2600, d: 0.3, peak: 0.06, pan: o.pan, rev: 0.6 }) + 0.05;
  } },

  // dron: zumbido de hélices al aparecer
  z_dron: { gain: 2.2, max: 2, gap: 0.3, fn(v, o) {
    const pan = o.pan, dur = 1.4;
    tone(v, { f: 180, f2: 210, glide: dur, a: 0.2, hold: dur - 0.5, d: 0.3, peak: 0.15, type: 'sawtooth', vib: [40, 30], filters: [{ type: 'bandpass', f: 900, Q: 1.5 }], pan, rev: 0.2 });
    tone(v, { f: 360, f2: 420, glide: dur, a: 0.2, hold: dur - 0.5, d: 0.3, peak: 0.08, type: 'sawtooth', vib: [37, 25], filters: [{ type: 'bandpass', f: 1800, Q: 2 }], pan });
    burst(v, { a: 0.2, hold: dur - 0.5, d: 0.3, peak: 0.12, kind: 'pink', filters: [{ type: 'bandpass', f: 1200, Q: 2 }], pan });
    return v.t + dur + 0.1;
  } },

  // descarga eléctrica (dron sobre un soldado): frecuente → max/gap/prio bajos, todo pasa por un
  // pasabajos de 6 kHz y tiene un cuerpo grave de 120 Hz; dos variantes que se alternan
  z_zap: { gain: 2.25, max: 2, gap: 0.3, prio: 0, fn(v, o) {
    const pan = o.pan, alt = (zapN++ % 2) === 1;
    const dest = filtroDest(v, 'lowpass', 6000, 0.7, o);
    tone(v, { f: 120, f2: alt ? 95 : 120, a: 0.002, d: 0.06, peak: 0.5, type: 'triangle', dest }); // cuerpo
    const lista = alt ? [{ t: 0, pk: 0.3 }, { t: 0.05, pk: 0.22 }] : [{ t: 0, pk: 0.28 }, { t: 0.035, pk: 0.2 }, { t: 0.075, pk: 0.24 }];
    granos(v, { lista: lista.map((g) => ({ t: g.t, f: rand(2200, 3200), pk: g.pk, d: rand(0.015, 0.035) })), Q: 1, dest, spread: 0 });
    tone(v, { f: alt ? 140 : 120, a: 0.003, d: 0.15, peak: 0.14, type: 'sawtooth', vib: [50, 200], filters: [{ type: 'bandpass', f: 1200, Q: 1 }], dest });
    return v.t + 0.25;
  } },

  // jetpack: encendido y rugido que pasa
  z_jetpack: { gain: 0.9, max: 2, gap: 0.3, fn(v, o) {
    const pan = o.pan;
    burst(v, { kind: 'white', a: 0.002, d: 0.05, peak: 0.4, filters: [{ type: 'highpass', f: 2000 }], pan });
    burst(v, { kind: 'pink', a: 0.08, hold: 0.5, d: 0.6, peak: 0.55, filters: [{ type: 'bandpass', f: 500, f2: 1600, glide: 0.8, Q: 1 }, { shaper: 2 }], pan, rev: 0.3 });
    burst(v, { kind: 'brown', a: 0.05, hold: 0.4, d: 0.6, peak: 0.45, filters: [{ type: 'lowpass', f: 400 }], pan });
    tone(v, { f: 200, f2: 500, glide: 1.0, a: 0.05, hold: 0.5, d: 0.5, peak: 0.06, type: 'sawtooth', filters: [{ type: 'lowpass', f: 1200 }], pan });
    return v.t + 1.25;
  } },

  // mecha empuja: hidráulica "pshh-CLANK"
  z_hidraulico: { gain: 1.0, max: 3, gap: 0.08, fn(v, o) {
    const pan = o.pan;
    tone(v, { f: 300, f2: 700, glide: 0.15, a: 0.01, d: 0.15, peak: 0.12, type: 'square', filters: [{ type: 'bandpass', f: 900, Q: 2 }], pan });
    metal(v, { t0: 0.15, f: 380, d: 0.35, peak: 0.35, bend: 0.96, pan, rev: 0.2 });
    tone(v, { t0: 0.15, f: 150, f2: 60, glide: 0.08, a: 0.001, d: 0.12, peak: 0.6, pan });
    burst(v, { t0: 0.2, kind: 'white', a: 0.005, d: 0.35, peak: 0.3, filters: [{ type: 'highpass', f: 3000 }], pan, rev: 0.2 });
    return v.t + 0.6;
  } },

  // chapuzón: buzo que se sumerge/sale, soldado que queda bajo el agua
  chapuzon: { gain: 1.6, max: 3, gap: 0.08, fn(v, o) {
    const pan = o.pan;
    tone(v, { f: 260, f2: 90, glide: 0.08, a: 0.002, d: 0.1, peak: 0.5, pan });
    burst(v, { kind: 'white', a: 0.003, d: 0.3, peak: 0.55, filters: [{ type: 'bandpass', f: 1800, f2: 900, glide: 0.25, Q: 1.2 }], pan, rev: 0.3 });
    blups(v, 5, 0.05, 0.4, 400, 900, 0.08, 0.16, pan);
    granos(v, { n: 8, t0: 0.1, dur: 0.4, f1: 2500, f2: 5000, peak: 0.14, d: [0.006, 0.02], tipo: 'highpass', pan, spread: 0.4 }); // salpicaduras
    return v.t + 0.65;
  } },

  // arpón del ballenero: disparo + soga que zumba
  z_arpon: { gain: 1.25, max: 2, gap: 0.1, fn(v, o) {
    const pan = o.pan;
    burst(v, { kind: 'pink', a: 0.001, d: 0.06, peak: 0.6, filters: [{ type: 'lowpass', f: 1800 }], pan });
    tone(v, { f: 160, f2: 110, a: 0.001, d: 0.3, peak: 0.35, type: 'triangle', vib: [22, 80], pan }); // "twang"
    burst(v, { t0: 0.03, kind: 'white', a: 0.01, d: 0.3, peak: 0.3, filters: [{ type: 'bandpass', f: 2500, f2: 1200, glide: 0.3, Q: 4 }], pan, rev: 0.2 });
    return v.t + 0.45;
  } },

  // crio: chorro de nitrógeno
  z_nitrogeno: { gain: 0.7, max: 2, gap: 0.1, fn(v, o) {
    const pan = o.pan;
    burst(v, { kind: 'white', a: 0.02, hold: 0.2, d: 0.25, peak: 0.45, filters: [{ type: 'highpass', f: 3500 }, { type: 'peaking', f: 6000, Q: 1, gain: 6 }], pan, rev: 0.35 });
    burst(v, { kind: 'pink', a: 0.01, d: 0.2, peak: 0.3, filters: [{ type: 'bandpass', f: 1200, Q: 1 }], pan });
    return v.t + 0.55;
  } },

  // trineo: cascabeles + choque al descargar
  z_trineo: { gain: 0.75, max: 2, gap: 0.2, fn(v, o) {
    const pan = o.pan;
    const cascabeles = Array.from({ length: 10 }, (_, i) => ({ t: i * 0.04 + rand(0, 0.02), f: rand(3800, 5200), pk: rand(0.06, 0.1), d: 0.15 }));
    campanitas(v, { lista: cascabeles, partials: [[1, 1], [1.5, 0.6], [2.4, 0.3]], carriles: 2, spread: 0.3, pan, rev: 0.4 });
    metal(v, { t0: 0.35, f: 300, d: 0.35, peak: 0.3, bend: 0.95, pan });
    thud(v, 0.35, 1, pan);
    return v.t + 0.9;
  } },

  // bufón esquiva: silbato de émbolo "fuiip" + cascabeles del gorro
  z_esquiva: { gain: 2.0, max: 1, gap: 0.35, prio: 0, fn(v, o) {
    const pan = o.pan, up = Math.random() < 0.5;
    tone(v, { f: up ? 600 : 1500, f2: up ? 1500 : 600, glide: 0.18, a: 0.01, d: 0.18, peak: 0.18, vib: [7, 15], pan, rev: 0.2 });
    campanitas(v, { lista: Array.from({ length: 4 }, (_, i) => ({ t: 0.04 + i * 0.05, f: rand(4000, 5000), pk: 0.06, d: 0.1 })), partials: [[1, 1], [1.5, 0.5]], pan });
    return v.t + 0.35;
  } },

  // golpazo del ariete: tronco contra el soldado
  z_ariete: { gain: 0.6, max: 2, gap: 0.1, fn(v, o) {
    const pan = o.pan;
    tone(v, { f: 95, f2: 40, glide: 0.2, a: 0.002, d: 0.4, peak: 1.0, pan });
    burst(v, { kind: 'brown', a: 0.001, d: 0.3, peak: 1.0, filters: [{ type: 'lowpass', f: 1800, f2: 250, glide: 0.25 }, { shaper: 3 }], pan, rev: 0.35 });
    tone(v, { f: 210, f2: 170, a: 0.001, d: 0.25, peak: 0.35, type: 'triangle', filters: [{ type: 'bandpass', f: 400, Q: 3 }], pan }); // madera hueca
    granos(v, { lista: Array.from({ length: 5 }, (_, i) => ({ t: 0.02 + i * 0.03, f: rand(1500, 3500), pk: 0.25, d: 0.01 })), Q: 3, pan, spread: 0 }); // astillas
    voice(v, { t0: 0.25, dur: 0.3, f0: [[0, 120], [0.3, 100]], vowels: [[0, 'o'], [0.3, 'u']], fry: 0.5, dist: 2.5, breath: 0.1, hAttack: 0.5, formantScale: 0.85, a: 0.02, r: 0.1, peak: 0.3, pan, rev: 0.25 });
    return v.t + 0.75;
  } },

  // flecha del arquero: cuerda + silbido
  z_flecha: { gain: 1.4, max: 3, gap: 0.08, fn(v, o) {
    const pan = o.pan;
    tone(v, { f: rand(190, 230), f2: 170, a: 0.001, d: 0.18, peak: 0.35, type: 'triangle', vib: [30, 60], pan }); // cuerda
    burst(v, { t0: 0.02, kind: 'white', a: 0.03, d: 0.15, peak: 0.3, filters: [{ type: 'bandpass', f: 3500, f2: 1500, glide: 0.15, Q: 5 }], pan: (pan || 0) - 0.15 });
    return v.t + 0.3;
  } },

  // breakdance: rasguido de vinilo
  z_scratch: { gain: 2.2, max: 2, gap: 0.15, fn(v, o) {
    const pan = o.pan;
    for (let i = 0; i < 3; i++) {
      const t0 = i * 0.11, up = i % 2 === 0;
      burst(v, { t0, kind: 'white', a: 0.01, d: 0.09, peak: 0.4, filters: [{ type: 'bandpass', f: up ? 700 : 2400, f2: up ? 2400 : 700, glide: 0.09, Q: 3 }], pan });
      tone(v, { t0, f: up ? 200 : 500, f2: up ? 500 : 200, glide: 0.09, a: 0.005, d: 0.09, peak: 0.2, type: 'sawtooth', filters: [{ type: 'lowpass', f: 1500 }], pan });
    }
    return v.t + 0.45;
  } },

  // ======================= JEFES ZOMBOT =======================
  // paso pesado: pisada + servo + resoplido hidráulico
  jefe_paso: { gain: 0.7, max: 2, gap: 0.25, fn(v, o) {
    const pan = o.pan, k = rand(0.92, 1.08);
    tone(v, { f: 62 * k, f2: 32, glide: 0.25, a: 0.002, d: 0.35, peak: 1.0, pan });
    burst(v, { kind: 'brown', a: 0.002, d: 0.3, peak: 0.9, filters: [{ type: 'lowpass', f: 380 }], pan, rev: 0.3 });
    metal(v, { t0: 0.01, f: 140 * k, d: 0.25, peak: 0.22, bend: 0.95, pan });
    tone(v, { t0: 0.12, f: 380 * k, f2: 620 * k, glide: 0.22, a: 0.02, d: 0.22, peak: 0.08, type: 'sawtooth', filters: [{ type: 'bandpass', f: 900, Q: 3 }], pan }); // servo
    burst(v, { t0: 0.25, kind: 'white', a: 0.01, d: 0.18, peak: 0.12, filters: [{ type: 'highpass', f: 3500 }], pan });
    return v.t + 0.6;
  } },

  // carga de invocación: zumbido que sube + compuerta que se abre
  jefe_carga: { gain: 0.6, max: 2, gap: 0.3, fn(v, o) {
    const pan = o.pan, d = 0.9;
    tone(v, { f: 70, f2: 280, glide: d, a: 0.1, hold: d - 0.15, d: 0.1, peak: 0.45, type: 'sawtooth', vib: [8, 30], filters: [{ type: 'lowpass', f: 400, f2: 2600, glide: d, Q: 4 }], pan, rev: 0.3 });
    tone(v, { f: 140, f2: 560, glide: d, a: 0.1, hold: d - 0.15, d: 0.1, peak: 0.12, vib: [14, 40], pan });
    burst(v, { kind: 'pink', a: d * 0.8, d: 0.1, peak: 0.25, filters: [{ type: 'bandpass', f: 400, f2: 2500, glide: d, Q: 3 }], pan });
    metal(v, { t0: d, f: 180, d: 0.4, peak: 0.3, bend: 0.94, pan, rev: 0.3 });
    burst(v, { t0: d, kind: 'white', a: 0.005, d: 0.4, peak: 0.3, filters: [{ type: 'highpass', f: 2500 }], pan, rev: 0.3 });
    return v.t + d + 0.5;
  } },

  // lanzamiento neumático de un zombi: "PSHH-tunk" + "¡uaaa!"
  jefe_lanza: { gain: 0.9, max: 3, gap: 0.1, fn(v, o) {
    const pan = o.pan;
    burst(v, { kind: 'white', a: 0.002, d: 0.25, peak: 0.55, filters: [{ type: 'bandpass', f: 3000, f2: 1500, glide: 0.2, Q: 1 }], pan, rev: 0.25 });
    tone(v, { f: 180, f2: 55, glide: 0.1, a: 0.001, d: 0.2, peak: 0.8, pan });
    const b = rand(140, 170);
    voice(v, { t0: 0.08, dur: 0.55, f0: [[0, b], [0.25, b * 1.5], [0.55, b * 1.2]], vowels: [[0, 'u'], [0.2, 'a'], [0.55, 'aa']], fry: 0.4, dist: 2.2, breath: 0.1,
      hAttack: 0.3, formantScale: 0.9, a: 0.03, r: 0.15, peak: 0.38, vib: [7, 50], pan: (pan || 0) - 0.2, rev: 0.3 });
    return v.t + 0.75;
  } },

  // alarma de fijación del misil (4 bips en sincronía con los anillos rojos)
  jefe_alarma: { gain: 0.75, max: 1, gap: 0.5, fn(v, o) {
    const pan = o.pan;
    for (let k = 0; k < 4; k++) {
      const f = 1250 + k * 90;
      tone(v, { t0: k * 0.3, f, a: 0.004, hold: 0.09, d: 0.04, peak: 0.22, type: 'square', filters: [{ type: 'lowpass', f: 3500 }], pan });
      tone(v, { t0: k * 0.3, f: f * 1.5, a: 0.004, hold: 0.09, d: 0.04, peak: 0.06, pan });
    }
    return v.t + 1.3;
  } },

  // rayo temático del jefe (pitch distinto según el mundo): carga eléctrica + rugido del haz
  jefe_rayo: { gain: 0.36, max: 2, gap: 0.2, fn(v, o) {
    const pan = o.pan;
    tone(v, { f: 110, f2: 70, glide: 0.8, a: 0.01, hold: 0.35, d: 0.5, peak: 0.7, type: 'sawtooth', vib: [30, 60], filters: [{ type: 'lowpass', f: 3000, f2: 400, glide: 0.8, Q: 3 }, { shaper: 2 }], pan, rev: 0.35 });
    tone(v, { f: 220, f2: 140, glide: 0.8, a: 0.01, hold: 0.35, d: 0.4, peak: 0.25, type: 'square', filters: [{ type: 'bandpass', f: 1200, Q: 2 }], pan });
    burst(v, { kind: 'pink', a: 0.01, hold: 0.3, d: 0.6, peak: 0.9, filters: [{ type: 'bandpass', f: 1800, f2: 500, glide: 0.8, Q: 1 }, { shaper: 2.5 }], pan, rev: 0.4 });
    tone(v, { f: 80, f2: 35, glide: 0.4, a: 0.002, d: 0.5, peak: 0.8, pan });
    chisporroteo(v, 6, 0.05, 0.7, pan, 0.12, 0.25);
    return v.t + 1.2;
  } },

  // derrota del jefe: cadena de explosiones, apagado de motores, sirena y derrumbe de chatarra
  jefe_derrota: { gain: 0.28, max: 1, duck: [0.3, 3.2], fn(v, o) {
    const pan = o.pan;
    boom(v, 0, 1, pan);
    boom(v, 0.45, 0.8, (pan || 0) - 0.25);
    boom(v, 0.95, 1.1, (pan || 0) + 0.2);
    boom(v, 1.5, 0.7, pan);
    esquirlas(v, [0, 0.45, 0.95, 1.5], pan);
    // sirena de avería que se apaga
    tone(v, { t0: 0.2, f: 900, f2: 120, glide: 2.2, a: 0.05, hold: 1.6, d: 0.6, peak: 0.25, type: 'sawtooth', vib: [5, 300], filters: [{ type: 'lowpass', f: 2500, f2: 400, glide: 2.2 }], pan, rev: 0.4 });
    // motor que se apaga
    tone(v, { f: 160, f2: 25, glide: 2.4, a: 0.05, hold: 1.8, d: 0.6, peak: 0.6, type: 'square', filters: [{ type: 'lowpass', f: 600, f2: 80, glide: 2.4 }], pan });
    chisporroteo(v, 10, 0.1, 2.2, pan, 0.2, 0.4, 0.5);
    // derrumbe: chatarra contra el suelo (tres golpes de chapa con pocos parciales cada uno)
    const t0 = 2.1;
    tone(v, { t0, f: 60, f2: 24, glide: 0.5, a: 0.003, d: 0.9, peak: 1.2, pan });
    burst(v, { t0, kind: 'brown', d: 0.9, peak: 1.2, filters: [{ type: 'lowpass', f: 900, f2: 120, glide: 0.8 }, { shaper: 2 }], pan, rev: 0.5 });
    metal(v, { t0, f: 95, d: 1.0, peak: 0.6, bend: 0.9, ratios: [1, 1.47, 2.09, 2.56], pan, rev: 0.4 });
    metal(v, { t0: t0 + 0.15, f: 160, d: 0.7, peak: 0.45, bend: 0.92, ratios: [1, 1.47, 2.56], pan: (pan || 0) + 0.2, rev: 0.4 });
    metal(v, { t0: t0 + 0.32, f: 240, d: 0.5, peak: 0.3, ratios: [1, 2.09, 3.91], pan: (pan || 0) - 0.2, rev: 0.4 });
    return v.t + t0 + 1.4;
  } },

  // ======================= EVENTOS DE MUNDO =======================
  // Mundo 6: sube la marea (ola que crece y rompe)
  ev_marea_sube: { gain: 0.9, max: 1, gap: 1, fn(v, o) {
    const pan = o.pan, d = 2.4;
    burst(v, { kind: 'brown', a: 1.4, d: 1.0, peak: 0.7, filters: [{ type: 'lowpass', f: 250, f2: 1200, glide: 1.4 }], pan, rev: 0.4 });
    burst(v, { kind: 'pink', a: 1.3, d: 1.1, peak: 0.45, filters: [{ type: 'bandpass', f: 500, f2: 2200, glide: 1.3, Q: 0.8 }], pan, rev: 0.4 });
    burst(v, { t0: 1.3, kind: 'white', a: 0.05, d: 1.0, peak: 0.4, filters: [{ type: 'highpass', f: 2500 }], pan, rev: 0.5 }); // espuma
    blups(v, 8, 1.4, 2.3, 300, 700, 0.05, 0.1, pan);
    return v.t + d + 0.2;
  } },

  // Mundo 6: baja la marea (resaca que se aleja con gorgoteo)
  ev_marea_baja: { gain: 1.8, max: 1, gap: 1, fn(v, o) {
    const pan = o.pan;
    burst(v, { kind: 'pink', a: 0.2, d: 1.6, peak: 0.45, filters: [{ type: 'bandpass', f: 2200, f2: 500, glide: 1.6, Q: 0.8 }], pan, rev: 0.4 });
    burst(v, { kind: 'white', a: 0.1, d: 1.3, peak: 0.18, filters: [{ type: 'highpass', f: 4000 }], pan, rev: 0.4 });
    blups(v, 10, 0.2, 1.6, 250, 600, 0.05, 0.12, pan);
    return v.t + 2.0;
  } },

  // Mundo 7: ráfaga de viento helado
  ev_rafaga: { gain: 2.8, max: 2, gap: 0.4, fn(v, o) {
    const pan = o.pan, d = 1.6;
    burst(v, { kind: 'white', a: 0.5, d: 1.1, peak: 0.5, filters: [{ type: 'bandpass', f: 700, f2: 1800, glide: 0.7, Q: 3 }], pan: (pan || 0) + 0.3, rev: 0.4 });
    burst(v, { t0: 0.2, kind: 'pink', a: 0.4, d: 1.0, peak: 0.4, filters: [{ type: 'bandpass', f: 1400, f2: 600, glide: 1.2, Q: 4 }], pan: (pan || 0) - 0.3, rev: 0.4 });
    tone(v, { t0: 0.15, f: 850, f2: 1250, glide: 0.6, a: 0.35, d: 0.9, peak: 0.07, vib: [3, 80], pan, rev: 0.5 }); // silbido
    campanitas(v, { lista: Array.from({ length: 5 }, () => ({ t: 0.5 + Math.random() * 0.9, f: rand(3500, 6000), pk: 0.04, d: 0.25 })), partials: [[1, 1], [2.32, 0.5]], carriles: 2, spread: 0.6, pan, rev: 0.6 }); // escarcha
    return v.t + d + 0.2;
  } },

  // Mundo 7: soldado encerrado en un bloque de hielo
  ev_hielo_bloque: { gain: 2.5, max: 3, gap: 0.1, fn(v, o) {
    const pan = o.pan;
    burst(v, { kind: 'pink', a: 0.002, d: 0.12, peak: 0.6, filters: [{ type: 'bandpass', f: 900, Q: 1.2 }, { shaper: 3 }], pan });
    const crujidos = [];
    for (let i = 0; i < (v.lite ? 9 : 26); i++) { const x = i / (v.lite ? 9 : 26); crujidos.push({ t: x * 0.4 + rand(0, 0.02), f: rand(1500, 5000), pk: rand(0.15, 0.4) * (1 - x * 0.6), d: rand(0.004, 0.015) }); }
    granos(v, { lista: crujidos, Q: 2, pan, spread: 0.3 });
    tone(v, { t0: 0.38, f: 180, f2: 120, a: 0.002, d: 0.15, peak: 0.4, type: 'triangle', pan }); // "clonk" del bloque
    ping(v, { t0: 0.4, f: 2637, d: 0.7, peak: 0.08, partials: [[1, 1, 1], [1.5, 0.5, 0.7], [2.71, 0.3, 0.5]], pan, rev: 0.6 });
    return v.t + 1.1;
  } },

  // Mundo 7: el hielo se quiebra y gotea
  ev_deshielo: { gain: 2.5, max: 3, gap: 0.1, fn(v, o) {
    const pan = o.pan;
    burst(v, { kind: 'white', a: 0.0005, d: 0.06, peak: 0.6, filters: [{ type: 'bandpass', f: 2500, Q: 1.5 }, { shaper: 3 }], pan });
    campanitas(v, { lista: Array.from({ length: 7 }, () => ({ t: 0.02 + Math.random() * 0.25, f: rand(2500, 5500), pk: rand(0.05, 0.1), d: rand(0.15, 0.3) })), partials: [[1, 1], [2.32, 0.5], [4.1, 0.3]], carriles: 2, spread: 0.4, pan, rev: 0.5 });
    campanitas(v, { lista: [0, 1, 2].map((i) => { const f = rand(700, 1100); return { t: 0.35 + i * rand(0.12, 0.2), f, f2: f * 2.5, glide: 0.04, a: 0.003, pk: 0.12, d: 0.05 }; }), pan, rev: 0.2 }); // gotas
    return v.t + 1.0;
  } },

  // Mundo 4: tormenta de arena
  ev_tormenta: { gain: 1.15, max: 1, gap: 1, fn(v, o) {
    const pan = o.pan, d = 2.6;
    burst(v, { kind: 'pink', a: 0.6, hold: 1.0, d: 1.0, peak: 0.55, filters: [{ type: 'bandpass', f: 600, f2: 1600, glide: 1.4, Q: 1.2 }], pan, rev: 0.4 });
    burst(v, { kind: 'white', a: 0.8, hold: 0.8, d: 1.0, peak: 0.25, filters: [{ type: 'bandpass', f: 3000, f2: 2000, glide: 2, Q: 1.5 }], pan: (pan || 0) - 0.4, rev: 0.3 });
    burst(v, { kind: 'brown', a: 0.5, hold: 1.0, d: 1.0, peak: 0.45, filters: [{ type: 'lowpass', f: 250 }], pan });
    tone(v, { t0: 0.3, f: 420, f2: 300, glide: 2, a: 0.6, d: 1.4, peak: 0.05, vib: [2, 120], pan, rev: 0.5 }); // aullido
    granos(v, { n: 40, t0: 0.3, dur: 2, f1: 3000, f2: 7000, peak: 0.15, d: [0.002, 0.006], tipo: 'highpass', pan, spread: 0.8 }); // granitos
    return v.t + d + 0.2;
  } },

  // Mundos 3 y 8: tumba que se abre y escupe un zombi
  ev_tumba: { gain: 1.0, max: 3, gap: 0.15, fn(v, o) {
    const pan = o.pan;
    // losa que raspa
    granos(v, { lista: [0, 1, 2, 3].map((i) => ({ t: i * 0.07, f: rand(250, 400), a: 0.02, pk: 0.7, d: 0.08 })), kind: 'brown', Q: 3, pan, spread: 0 });
    thud(v, 0.32, 0.9, pan, 0.35);
    granos(v, { n: 8, t0: 0.35, dur: 0.4, f1: 500, f2: 1800, peak: 0.2, d: [0.01, 0.03], kind: 'pink', Q: 2, pan, spread: 0 }); // tierra
    // "¡buuuh!" fantasmal
    voice(v, { t0: 0.35, dur: 0.9, f0: [[0, 140], [0.3, 190], [0.9, 120]], vowels: [[0, 'u'], [0.5, 'o'], [0.9, 'u']], fry: 0.3, fryRate: 20, dist: 1.6, breath: 0.25,
      hAttack: 0.2, formantScale: 0.9, a: 0.15, r: 0.3, peak: 0.38, vib: [5, 60], jitter: 20, pan, rev: 0.6 });
    return v.t + 1.35;
  } },

  // tumba destruida: piedra que se desmorona
  ev_tumba_rompe: { gain: 1.0, max: 2, gap: 0.1, fn(v, o) {
    const pan = o.pan;
    burst(v, { kind: 'brown', a: 0.002, d: 0.35, peak: 0.9, filters: [{ type: 'lowpass', f: 1500, f2: 300, glide: 0.3 }, { shaper: 2 }], pan, rev: 0.3 });
    tone(v, { f: 130, f2: 50, glide: 0.15, a: 0.002, d: 0.25, peak: 0.6, pan });
    granos(v, { n: 12, t0: 0.03, dur: 0.5, f1: 600, f2: 2500, peak: 0.3, d: [0.01, 0.035], kind: 'pink', Q: 2, pan, spread: 0.3 }); // cascotes
    return v.t + 0.75;
  } },

  // Mundo 8: hechizo (varita): arpegio mágico ascendente + destello
  ev_hechizo: { gain: 1.8, max: 2, gap: 0.2, fn(v, o) {
    const pan = o.pan;
    [72, 76, 79, 83, 86, 91].forEach((m, i) => ping(v, { t0: i * 0.05, f: midiHz(m), d: 0.4, peak: 0.12, partials: [[1, 1, 1], [2, 0.3, 0.6], [3.01, 0.15, 0.4]], pan, rev: 0.6 }));
    burst(v, { kind: 'white', a: 0.2, d: 0.4, peak: 0.25, filters: [{ type: 'bandpass', f: 3000, f2: 8000, glide: 0.5, Q: 3 }], pan, rev: 0.5 });
    tone(v, { f: 400, f2: 1600, glide: 0.35, a: 0.02, d: 0.35, peak: 0.12, type: 'triangle', vib: [12, 50], pan, rev: 0.4 });
    return v.t + 0.9;
  } },

  // Mundo 8: soldado convertido en gallina: "¡puf!" + "¡co-co-cooó!"
  ev_gallina: { gain: 1.0, max: 2, gap: 0.2, fn(v, o) {
    const pan = o.pan;
    burst(v, { kind: 'pink', a: 0.004, d: 0.22, peak: 0.7, filters: [{ type: 'bandpass', f: 1200, f2: 400, glide: 0.2, Q: 1.2 }], pan, rev: 0.4 });
    ping(v, { f: midiHz(96), d: 0.3, peak: 0.08, pan, rev: 0.6 });
    // "co-co-cooó": una sola voz, cada sílaba es un pulso de la envolvente
    const sil = [[0, 0.09, 620], [0.13, 0.09, 600], [0.28, 0.32, 760]];
    const f0 = [], vowels = [], amp = [];
    for (const [t, d, f] of sil) {
      f0.push([t, f * 0.85], [t + 0.03, f * 1.15], [t + d, f * (d > 0.2 ? 0.75 : 0.95)]);
      vowels.push([t, 'o'], [t + d * 0.5, 'a'], [t + d, 'aa']);
      amp.push([t + 0.005, 1], [t + d - 0.01, 0.8], [t + d, 0.03], [t + d + 0.03, 0.03]);
    }
    voice(v, { t0: 0.25, dur: 0.6, f0, vowels, amp, fry: 0.2, fryRate: 45, dist: 2.5, breath: 0.08, hAttack: 0.5, formantScale: 1.45, a: 0.005, r: 0.04,
      peak: 0.42, vib: [12, 50], jitter: 30, pan, rev: 0.3 });
    return v.t + 1.0;
  } },

  // Mundo 9: acorde de guitarra eléctrica de la estrella de rock (aturde) + pajaritos de mareo
  ev_acorde: { gain: 0.14, max: 2, gap: 0.3, fn(v, o) {
    const pan = o.pan, raiz = pick([40, 42, 45]);
    for (const [m, det] of [[raiz, -6], [raiz + 7, 5], [raiz + 12, -3], [raiz, 7]]) {
      tone(v, { f: midiHz(m), a: 0.003, hold: 0.25, d: 1.3, peak: 0.45, type: 'sawtooth', detune: det, vib: [5, 8, 0.4],
        filters: [{ shaper: 6 }, { type: 'lowpass', f: 3200, f2: 1400, glide: 1.4, Q: 1.5 }], pan, rev: 0.4 });
    }
    tone(v, { f: 60, f2: 40, glide: 0.2, a: 0.002, d: 0.3, peak: 0.7, pan }); // golpe del bombo
    burst(v, { kind: 'white', d: 0.5, peak: 0.15, filters: [{ type: 'highpass', f: 6000 }], pan, rev: 0.3 });
    // pajaritos "pío-pío" girando
    campanitas(v, { lista: Array.from({ length: 5 }, (_, i) => { const f = rand(2400, 3000); return { t: 0.7 + i * 0.17, f, f2: f * 1.3, glide: 0.05, a: 0.005, pk: 0.07, d: 0.07 }; }),
      carriles: 2, spread: 0.8, pan, rev: 0.4 });
    return v.t + 1.9;
  } },

  // Mundo 5: cadena de energía entre casillas del mismo color
  ev_energia: { gain: 2.5, max: 3, gap: 0.06, fn(v, o) {
    const pan = o.pan;
    tone(v, { f: 220, f2: 1400, glide: 0.18, a: 0.005, d: 0.2, peak: 0.25, type: 'sawtooth', filters: [{ type: 'bandpass', f: 1600, Q: 2 }], pan, rev: 0.3 });
    chispas(v, { lista: [0, 0.05, 0.1].map((t) => ({ t, pk: rand(0.12, 0.22) })), pan, spread: 0 });
    ping(v, { t0: 0.15, f: midiHz(rand(88, 93)), d: 0.4, peak: 0.1, pan, rev: 0.5 });
    return v.t + 0.6;
  } },
};

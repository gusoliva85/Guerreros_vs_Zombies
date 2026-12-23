// Primitivas de síntesis compartidas por efectos y música.
// Todas las funciones reciben un "voice context" v = { ctx, res, out, rev, t, p }
//   ctx: AudioContext/OfflineAudioContext · res: recursos pre-generados
//   out: nodo destino de la voz · rev: entrada del bus de reverb
//   t: tiempo base absoluto · p: multiplicador de tono
//   pan0/outSt: paneo de la voz y salida estéreo directa (ver connectOut) · lite: ruta liviana (celular): voice() sin fry/aspiración/distorsión y solo envíos de reverb fuertes

const EPS = 0.0001;

// ---------------------------------------------------------------------------
// Recursos pre-generados (una vez por contexto)
// ---------------------------------------------------------------------------
export function makeResources(ctx) {
  const sr = ctx.sampleRate;
  const n = Math.floor(sr * 2);
  const mk = () => ctx.createBuffer(1, n, sr);
  const white = mk(), pink = mk(), brown = mk();
  const w = white.getChannelData(0), pk = pink.getChannelData(0), br = brown.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
  for (let i = 0; i < n; i++) {
    const x = Math.random() * 2 - 1;
    w[i] = x;
    b0 = 0.99886 * b0 + x * 0.0555179; b1 = 0.99332 * b1 + x * 0.0750759;
    b2 = 0.969 * b2 + x * 0.153852; b3 = 0.8665 * b3 + x * 0.3104856;
    b4 = 0.55 * b4 + x * 0.5329522; b5 = -0.7616 * b5 - x * 0.016898;
    pk[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + x * 0.5362) * 0.11; b6 = x * 0.115926;
    last = (last + 0.02 * x) / 1.02; br[i] = last * 3.5;
  }
  normalize(pk); normalize(br);
  // Bucle sin clic: fundido cruzado de los extremos
  for (const d of [w, pk, br]) {
    const f = Math.floor(sr * 0.01);
    for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * k + d[n - f + i] * (1 - k); }
  }
  return { white, pink, brown, impulse: makeImpulse(ctx, 2.2), shapers: new Map(), waves: new Map() };
}

function normalize(d) {
  let m = 0; for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i]));
  if (m > 0) for (let i = 0; i < d.length; i++) d[i] /= m;
}

// Respuesta al impulso: pre-delay, reflexiones tempranas y cola que se oscurece.
function makeImpulse(ctx, seconds) {
  const sr = ctx.sampleRate, n = Math.floor(sr * seconds);
  const buf = ctx.createBuffer(2, n, sr);
  const pre = Math.floor(sr * 0.012);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    let y = 0;
    for (let i = pre; i < n; i++) {
      const t = (i - pre) / sr, k = i / n;
      const x = (Math.random() * 2 - 1) * Math.exp(-t * 3.6);
      const a = 0.85 - 0.72 * k; // la cola pierde brillo
      y += a * (x - y);
      d[i] = y;
    }
    const refl = [0.017, 0.029, 0.041, 0.057, 0.073, 0.091];
    refl.forEach((r, j) => {
      const i = pre + Math.floor(sr * (r + c * 0.0037 * (j % 2 ? 1 : -1) + 0.004));
      if (i < n) d[i] += (j % 2 ? -1 : 1) * 0.5 * Math.pow(0.8, j);
    });
  }
  return buf;
}

export function shaper(v, amount = 2) {
  const key = Math.round(amount * 100);
  let curve = v.res.shapers.get(key);
  if (!curve) {
    curve = new Float32Array(2048);
    const norm = Math.tanh(amount);
    for (let i = 0; i < 2048; i++) { const x = (i / 2047) * 2 - 1; curve[i] = Math.tanh(x * amount) / norm; }
    v.res.shapers.set(key, curve);
  }
  const ws = v.ctx.createWaveShaper();
  ws.curve = curve; ws.oversample = '2x';
  return ws;
}

// Ondas periódicas con armónicos dados (cacheadas)
export function wave(v, name, harmonics) {
  let w = v.res.waves.get(name);
  if (!w) {
    const real = new Float32Array(harmonics.length + 1), imag = new Float32Array(harmonics.length + 1);
    harmonics.forEach((a, i) => { imag[i + 1] = a; });
    w = v.ctx.createPeriodicWave(real, imag);
    v.res.waves.set(name, w);
  }
  return w;
}

// ---------------------------------------------------------------------------
// Envolventes y conexiones
// ---------------------------------------------------------------------------
// Ataque lineal, sostén opcional, caída exponencial. Devuelve el tiempo final.
export function env(param, T, a, peak, d, hold = 0) {
  param.cancelScheduledValues(T);
  param.setValueAtTime(EPS, T);
  param.linearRampToValueAtTime(peak, T + a);
  if (hold > 0) param.setValueAtTime(peak, T + a + hold);
  param.exponentialRampToValueAtTime(EPS, T + a + hold + d);
  param.setValueAtTime(0, T + a + hold + d + 0.001);
  return T + a + hold + d;
}

// Paneo: el motor pasa pan 0 a cada efecto y panea la voz entera una sola vez (v.out → panner de la voz).
//  - o.pan === 0 (el efecto pasó su o.pan): entra por v.out y lo panea el panner de la voz.
//  - o.pan ausente: queda centrado sin panear, directo a v.outSt (igual que antes).
//  - o.pan ≠ 0 (desvío relativo, p. ej. el "spread" de los granos): panner propio en la posición
//    absoluta (v.pan0 + desvío) y directo a v.outSt, sin pasar otra vez por el panner de la voz.
export function connectOut(v, node, o) {
  let last = node, dest = o.dest || v.out;
  if (o.pan == null) { if (!o.dest && v.outSt) dest = v.outSt; }
  else if (o.pan !== 0) {
    const p = v.ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, o.pan + (o.dest ? 0 : v.pan0 || 0)));
    last.connect(p); last = p;
    if (!o.dest && v.outSt) dest = v.outSt;
  }
  last.connect(dest);
  if (o.rev && v.rev && (!v.lite || o.rev >= 0.3)) {
    const s = v.ctx.createGain(); s.gain.value = o.rev;
    last.connect(s); s.connect(v.rev);
  }
  return last;
}

function makeFilter(v, T, spec, p) {
  const f = v.ctx.createBiquadFilter();
  f.type = spec.type || 'lowpass';
  const fp = spec.noPitch ? 1 : p;
  f.frequency.setValueAtTime(clampF(spec.f * fp), T);
  if (spec.f2) {
    const gt = T + (spec.glide ?? 0.2);
    if (spec.lin) f.frequency.linearRampToValueAtTime(clampF(spec.f2 * fp), gt);
    else f.frequency.exponentialRampToValueAtTime(clampF(spec.f2 * fp), gt);
  }
  if (spec.Q != null) f.Q.value = spec.Q;
  if (spec.gain != null) f.gain.value = spec.gain;
  return f;
}
const clampF = (f) => Math.max(20, Math.min(20000, f));

function chain(v, T, src, filters, p) {
  let last = src;
  for (const spec of filters || []) {
    const node = spec.shaper != null ? shaper(v, spec.shaper) : makeFilter(v, T, spec, p);
    last.connect(node); last = node;
  }
  return last;
}

// ---------------------------------------------------------------------------
// Generadores
// ---------------------------------------------------------------------------
// Oscilador con envolvente, glissando, vibrato y filtros opcionales.
export function tone(v, o) {
  const { ctx } = v;
  const T = v.t + (o.t0 || 0);
  const p = o.noPitch ? 1 : v.p;
  // parciales por encima de Nyquist: se omiten (evita aliasing y avisos)
  if (Math.max(o.f, o.f2 || 0) * p >= ctx.sampleRate * 0.45) return { osc: null, g: null, end: T };
  const osc = ctx.createOscillator();
  if (o.wave) osc.setPeriodicWave(o.wave); else osc.type = o.type || 'sine';
  osc.frequency.setValueAtTime(o.f * p, T);
  if (o.f2) {
    const gt = T + (o.glide ?? (o.a ?? 0.003) + (o.d ?? 0.2));
    if (o.lin) osc.frequency.linearRampToValueAtTime(o.f2 * p, gt);
    else osc.frequency.exponentialRampToValueAtTime(o.f2 * p, gt);
  }
  if (o.detune) osc.detune.value = o.detune;
  const stopAt = T + (o.a ?? 0.003) + (o.hold || 0) + (o.d ?? 0.2) + 0.05;
  if (o.vib) {
    const [rate, cents, delay = 0] = o.vib;
    const l = ctx.createOscillator(), lg = ctx.createGain();
    l.frequency.value = rate;
    lg.gain.setValueAtTime(0, T);
    lg.gain.linearRampToValueAtTime(0, T + delay);
    lg.gain.linearRampToValueAtTime(cents, T + delay + 0.15);
    l.connect(lg); lg.connect(osc.detune);
    l.start(T); l.stop(stopAt);
  }
  const g = ctx.createGain();
  const end = env(g.gain, T, o.a ?? 0.003, o.peak ?? 1, o.d ?? 0.2, o.hold || 0);
  osc.connect(g);
  connectOut(v, chain(v, T, g, o.filters, p), o);
  osc.start(T); osc.stop(stopAt);
  return { osc, g, end };
}

export function noiseSrc(v, kind, T, stopAt, rate = 1) {
  const s = v.ctx.createBufferSource();
  s.buffer = v.res[kind || 'white'];
  s.loop = true;
  s.playbackRate.value = rate;
  s.start(T, Math.random() * 1.8);
  s.stop(stopAt);
  return s;
}

// Ráfaga de ruido filtrado con envolvente.
export function burst(v, o) {
  const T = v.t + (o.t0 || 0);
  const stopAt = T + (o.a ?? 0.002) + (o.hold || 0) + (o.d ?? 0.1) + 0.05;
  const s = noiseSrc(v, o.kind, T, stopAt, o.rate || 1);
  const g = v.ctx.createGain();
  const end = env(g.gain, T, o.a ?? 0.002, o.peak ?? 1, o.d ?? 0.1, o.hold || 0);
  const last = chain(v, T, s, o.filters, o.noPitch ? 1 : v.p);
  last.connect(g);
  connectOut(v, g, o);
  return { src: s, g, end };
}

// Campana / cristal: suma de parciales inarmónicos con caídas distintas.
export function ping(v, o) {
  const partials = o.partials || [[1, 1, 1], [2.76, 0.4, 0.5], [5.4, 0.2, 0.3]];
  let end = 0;
  for (const [r, amp, dm] of partials) {
    const x = tone(v, { ...o, f: o.f * r, f2: o.f2 ? o.f2 * r : undefined, peak: (o.peak ?? 1) * amp, d: (o.d ?? 0.4) * dm, type: o.type || 'sine' });
    end = Math.max(end, x.end);
  }
  return end;
}

// Metal: parciales inarmónicos tipo lata/casco.
export function metal(v, o) {
  const ratios = o.ratios || [1, 1.47, 2.09, 2.56, 3.91, 5.13];
  let end = 0;
  ratios.forEach((r, i) => {
    const x = tone(v, {
      t0: o.t0, f: o.f * r * (1 + (Math.random() - 0.5) * 0.01), f2: o.bend ? o.f * r * o.bend : undefined,
      glide: o.d, type: i < 2 ? 'triangle' : 'sine', a: 0.001,
      peak: (o.peak ?? 1) * Math.pow(0.72, i), d: (o.d ?? 0.4) * (1 - i * 0.1), pan: o.pan, rev: o.rev, dest: o.dest,
    });
    end = Math.max(end, x.end);
  });
  burst(v, { t0: o.t0, kind: 'white', d: 0.012, peak: (o.peak ?? 1) * 0.6, filters: [{ type: 'highpass', f: 3000 }], pan: o.pan, dest: o.dest });
  return end;
}

// ---------------------------------------------------------------------------
// Voz por formantes
// ---------------------------------------------------------------------------
export const VOWELS = {
  a: [730, 1090, 2440], e: [530, 1840, 2480], i: [270, 2290, 3010],
  o: [570, 840, 2410], u: [300, 870, 2240], uh: [520, 1190, 2390], aa: [680, 1000, 2500],
};

// o: { t0, dur, f0:[[t,hz]...], vowels:[[t,'u']...], peak, fry, fryRate, dist, breath, hAttack,
//      formantScale, a, r, vib:[rate,cents], pan, rev, dest }
export function voice(v, o) {
  const { ctx } = v;
  const T = v.t + (o.t0 || 0);
  const dur = o.dur;
  const end = T + dur;
  const p = v.p;
  const fs = (o.formantScale || 1) * (0.85 + 0.15 * p);
  const srcs = [];
  const mix = ctx.createGain(); mix.gain.value = 0.5;
  const mkOsc = (type, det) => {
    const s = ctx.createOscillator(); s.type = type; s.detune.value = det;
    o.f0.forEach(([tt, hz], i) => {
      if (i === 0) s.frequency.setValueAtTime(hz * p, T + tt);
      else s.frequency.linearRampToValueAtTime(hz * p, T + tt);
    });
    s.connect(mix); srcs.push(s); return s;
  };
  const s1 = mkOsc('sawtooth', 0), s2 = mkOsc('sawtooth', o.detune ?? 11);
  // Vibrato + jitter: LFOs inconmensurables sobre detune
  const lfos = [[o.vib?.[0] ?? 5.2, o.vib?.[1] ?? 18], [7.31, o.jitter ?? 14], [2.13, (o.jitter ?? 14) * 1.5]];
  for (const [rate, cents] of lfos) {
    const l = ctx.createOscillator(), lg = ctx.createGain();
    l.frequency.value = rate * (0.9 + Math.random() * 0.2); lg.gain.value = cents;
    l.connect(lg); lg.connect(s1.detune); lg.connect(s2.detune);
    srcs.push(l);
  }
  let pre = mix;
  const lite = !!v.lite; // en la ruta liviana se saltean fry, aspiración y distorsión (muchos nodos, poco aporte)
  if (o.fry && !lite) {
    const am = ctx.createGain(); am.gain.value = 1 - o.fry;
    const fo = ctx.createOscillator(); fo.type = 'triangle'; fo.frequency.value = (o.fryRate || 28) * (0.9 + Math.random() * 0.2);
    const fg = ctx.createGain(); fg.gain.value = o.fry;
    fo.connect(fg); fg.connect(am.gain); srcs.push(fo);
    pre.connect(am); pre = am;
  }
  if (o.dist && !lite) { const ws = shaper(v, o.dist); pre.connect(ws); pre = ws; }
  // Formantes en paralelo
  const sum = ctx.createGain();
  const fGains = [1, 0.55, 0.22], fQ = [6, 9, 12];
  const formIn = ctx.createGain(); pre.connect(formIn);
  const bps = [0, 1, 2].map((k) => {
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = fQ[k];
    const g = ctx.createGain(); g.gain.value = fGains[k] * (k === 0 ? 2.2 : 3.2);
    formIn.connect(bp); bp.connect(g); g.connect(sum);
    return bp;
  });
  o.vowels.forEach(([tt, name], i) => {
    const fr = VOWELS[name] || VOWELS.uh;
    bps.forEach((bp, k) => {
      const f = clampF(fr[k] * fs);
      if (i === 0) bp.frequency.setValueAtTime(f, T + tt);
      else bp.frequency.linearRampToValueAtTime(f, T + tt);
    });
  });
  // Cuerpo grave directo
  const body = ctx.createBiquadFilter(); body.type = 'lowpass'; body.frequency.value = 350 * fs;
  const bg = ctx.createGain(); bg.gain.value = 0.5;
  pre.connect(body); body.connect(bg); bg.connect(sum);
  // Aspiración (h) y respiración
  if ((o.breath || o.hAttack) && !lite) {
    const nz = noiseSrc(v, 'white', T, end + 0.1);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(o.hAttack || 0, T);
    ng.gain.linearRampToValueAtTime(o.breath || 0, T + Math.min(0.08, dur * 0.4));
    nz.connect(ng); ng.connect(formIn);
  }
  // Envolvente de amplitud
  const eg = ctx.createGain();
  const a = o.a ?? 0.04, r = o.r ?? 0.12, pk = o.peak ?? 1;
  eg.gain.setValueAtTime(EPS, T);
  eg.gain.linearRampToValueAtTime(pk, T + a);
  if (o.amp) o.amp.forEach(([tt, lv]) => eg.gain.linearRampToValueAtTime(pk * lv, T + tt));
  else eg.gain.setValueAtTime(pk, Math.max(T + a, end - r));
  eg.gain.exponentialRampToValueAtTime(EPS, end);
  eg.gain.setValueAtTime(0, end + 0.001);
  sum.connect(eg);
  connectOut(v, eg, o);
  srcs.forEach((s) => { s.start(T); s.stop(end + 0.05); });
  return end;
}

// ---------------------------------------------------------------------------
// Metal de viento (corneta, trombón, trompas)
// ---------------------------------------------------------------------------
// o: { t0, f, dur, peak, bright (multiplicador de corte), vib:[rate,cents,delay], scoop (cents),
//      bend:[[t,ratio]...], wah:[[t,cutoffMul]...], pan, rev, dest, a, r }
export function brass(v, o) {
  const { ctx } = v;
  const T = v.t + (o.t0 || 0);
  const dur = o.dur, end = T + dur;
  const p = v.p, f = o.f * p;
  const r = o.r ?? 0.06, a = o.a ?? 0.025;
  const mix = ctx.createGain(); mix.gain.value = 0.5;
  const oscs = [-1, 1].map((sgn, i) => {
    const s = ctx.createOscillator(); s.type = 'sawtooth';
    s.detune.value = sgn * (o.spread ?? 5);
    s.frequency.setValueAtTime(f, T);
    if (o.bend) o.bend.forEach(([tt, rt]) => s.frequency.linearRampToValueAtTime(f * rt, T + tt));
    s.connect(mix);
    return s;
  });
  const sub = ctx.createOscillator(); sub.type = 'triangle'; sub.frequency.setValueAtTime(f, T);
  if (o.bend) o.bend.forEach(([tt, rt]) => sub.frequency.linearRampToValueAtTime(f * rt, T + tt));
  const subg = ctx.createGain(); subg.gain.value = 0.35; sub.connect(subg); subg.connect(mix);
  oscs.push(sub);
  const scoop = o.scoop ?? -60;
  for (const s of oscs) {
    s.detune.setValueAtTime(s.detune.value + scoop, T);
    s.detune.linearRampToValueAtTime(s.detune.value, T + 0.05);
  }
  if (o.vib) {
    const [rate, cents, delay = 0.12] = o.vib;
    const l = ctx.createOscillator(), lg = ctx.createGain();
    l.frequency.value = rate;
    lg.gain.setValueAtTime(0, T); lg.gain.linearRampToValueAtTime(0, T + delay);
    lg.gain.linearRampToValueAtTime(cents, T + delay + 0.2);
    l.connect(lg); oscs.forEach((s) => lg.connect(s.detune));
    oscs.push(l);
  }
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = o.Q ?? 1.5;
  const br = o.bright ?? 5;
  const cut = (m) => clampF(f * m);
  lp.frequency.setValueAtTime(cut(1.2), T);
  if (o.wah) o.wah.forEach(([tt, m]) => lp.frequency.linearRampToValueAtTime(cut(m), T + tt));
  else {
    lp.frequency.linearRampToValueAtTime(cut(br), T + a + 0.02);
    lp.frequency.linearRampToValueAtTime(cut(br * 0.65), T + Math.min(dur, a + 0.25));
    lp.frequency.linearRampToValueAtTime(cut(br * 0.4), end);
  }
  mix.connect(lp);
  const g = ctx.createGain();
  g.gain.setValueAtTime(EPS, T);
  g.gain.linearRampToValueAtTime(o.peak ?? 1, T + a);
  g.gain.linearRampToValueAtTime((o.peak ?? 1) * (o.sus ?? 0.8), T + a + 0.08);
  g.gain.setValueAtTime((o.peak ?? 1) * (o.sus ?? 0.8), Math.max(T + a + 0.08, end - r));
  g.gain.exponentialRampToValueAtTime(EPS, end);
  g.gain.setValueAtTime(0, end + 0.001);
  lp.connect(g);
  connectOut(v, g, o);
  oscs.forEach((s) => { s.start(T); s.stop(end + 0.05); });
  return end;
}

export const midiHz = (m) => 440 * Math.pow(2, (m - 69) / 12);
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

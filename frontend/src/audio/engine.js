// Motor de audio: grafo maestro, polifonía de efectos y gestión de pistas.
// Sirve tanto para AudioContext en vivo como para OfflineAudioContext (pruebas).
//
// Control de carga (importante en celulares de gama media):
//  - Cada voz de efecto cuenta los nodos que crea y guarda sus fuentes: cuando se la roba (polifonía,
//    tope global o presupuesto), se la silencia Y se detienen sus fuentes de verdad (antes solo se silenciaba
//    y el grafo seguía calculando hasta el final del sonido).
//  - Presupuesto de nodos vivos (BUDGET) y de fuentes sonando (BUDGET_SRC): si no entra una voz nueva, se descarta (prio 0) o se roban las
//    voces de menor prioridad y más viejas. Prioridad por efecto: def.prio o la tabla PRIO de abajo.
//  - Un solo panner por voz y un envío de reverb por voz (respeta volumen, ganancia y robo).
//  - Ruta liviana (lite): menos voces, presupuesto chico y v.lite = true para que synth.js simplifique.
import { makeResources } from './synth.js';
import { SFX } from './sfx.js';
import { MusicTrack } from './music.js';

// Prioridades: 0 = descartable (ambiente de zombis, impactos), 1 = normal, 2 = nunca se descarta ni se roba.
const PRIO_0 = new Set(['gemido', 'mordisco', 'z_zap', 'z_esquiva', 'z_escudo_gen', 'chapuzon', 'casco_cae']);
const PRIO_2 = new Set(['oleada', 'primera_oleada', 'victoria', 'derrota', 'jefe_derrota', 'jefe_carga', 'jefe_alarma']);
export function PRIO(name) {
  if (PRIO_2.has(name) || name.startsWith('ev_')) return 2;
  if (PRIO_0.has(name) || name.startsWith('zv_') || name.startsWith('impacto')) return 0;
  return 1;
}
// Atenuación por repetición del mismo efecto (empezó hace < 1 s): 0, −1,9, −3,7 y −5,2 dB.
const REP_GAIN = [1, 0.8, 0.65, 0.55];
const REP_WINDOW = 1.0;
// Métodos de fábrica que se cuentan; las fuentes además se guardan para poder detenerlas.
const FABRICAS = ['createGain', 'createOscillator', 'createBufferSource', 'createBiquadFilter', 'createStereoPanner',
  'createWaveShaper', 'createDelay', 'createConvolver', 'createDynamicsCompressor', 'createConstantSource'];
const FUENTES = new Set(['createOscillator', 'createBufferSource', 'createConstantSource']);

export function createEngine(ctx, { live = true, raw = false, lite = false } = {}) {
  const DEFAULT_MAX = lite ? 3 : 6;
  const GLOBAL_MAX = lite ? 16 : 32;
  const BUDGET = lite ? 350 : 900;
  // presupuesto aparte de fuentes (osciladores y ruidos sonando): son lo que más CPU cuesta. En lite deja
  // lugar para la música y sus notas programadas por adelantado.
  const BUDGET_SRC = lite ? 50 : 300;

  // Contador de nodos: se envuelven los métodos de ESTA instancia (no del prototipo) una sola vez.
  // Mientras corre def.fn, `cap` es el registro de la voz y todo lo que se crea se le anota.
  let cap = null;
  for (const k of FABRICAS) {
    const orig = ctx[k];
    if (typeof orig !== 'function') continue;
    const fuente = FUENTES.has(k);
    ctx[k] = function (...a) {
      const n = orig.apply(ctx, a);
      if (cap) {
        cap.nodes++;
        if (fuente) {
          // se anota cuándo se detiene sola: el robo nunca debe ALARGAR una fuente que ya tenía stop() antes
          const st = n.stop;
          n.stop = function (w) { this._stopAt = w || ctx.currentTime; return st.call(this, w); };
          cap.srcs.push(n);
        }
      }
      return n;
    };
  }

  const res = makeResources(ctx);
  // master: compresor de bus suave + limitador
  const master = ctx.createGain(); master.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 3; comp.attack.value = 0.004; comp.release.value = 0.2;
  const lim = ctx.createDynamicsCompressor();
  lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
  // post 0.87 (antes 0.95): el limitador (ataque 1 ms) deja pasar ~2 dB de sobrepico en pilas densas
  // (17 tiros en 0,9 s llegaban a −0,85 dBFS); así la mezcla queda por debajo de −1 dBFS.
  const post = ctx.createGain(); post.gain.value = 0.87;
  if (raw) master.connect(ctx.destination); // sin dinámica: para medir niveles reales
  else { master.connect(comp); comp.connect(lim); lim.connect(post); post.connect(ctx.destination); }

  const revIn = ctx.createGain(); revIn.gain.value = 1;
  const conv = ctx.createConvolver(); conv.buffer = res.impulse;
  const revHp = ctx.createBiquadFilter(); revHp.type = 'highpass'; revHp.frequency.value = 220; // sin barro grave
  const revOut = ctx.createGain(); revOut.gain.value = 0.32;
  revIn.connect(revHp); revHp.connect(conv); conv.connect(revOut); revOut.connect(master);

  const sfxBus = ctx.createGain(); sfxBus.gain.value = 0.8; sfxBus.connect(master);
  const musicBus = ctx.createGain(); musicBus.gain.value = 0.5;
  const duck = ctx.createGain(); duck.gain.value = 1;
  musicBus.connect(duck); duck.connect(master);
  // la reverb de la música también se atenúa con el volumen de música
  const musicRev = ctx.createGain(); musicRev.connect(revIn);
  const sfxRev = ctx.createGain(); sfxRev.connect(revIn);

  const voices = new Map(); // nombre -> [rec]
  const lastAt = new Map();
  const rep = new Map();    // nombre -> { t, n }: arranque anterior y nivel de repetición
  const costo = new Map();  // nombre -> nodos de la última instancia (estimación para el presupuesto)
  const pos = new Map();    // pista -> paso donde quedó (para retomar)
  let all = [];
  const stats = { liveNodes: 0, maxLiveNodes: 0, liveSrcs: 0, dropped: 0, droppedBy: {}, stolen: 0 };

  const E = {
    ctx, res, master, revIn, sfxBus, musicBus, duck, tracks: [], current: null, lite, stats,
    sfx(name, opts = {}, when) {
      const def = SFX[name];
      if (!def) { console.warn(`[audio] sfx desconocido: ${name}`); return; }
      const now = ctx.currentTime;
      let t = Math.max(when ?? now + 0.005, now + 0.005);
      const pedido = t;
      // separación mínima entre instancias del mismo efecto (evita fase y apilamiento)
      const gap = def.gap ?? 0.015;
      const last = lastAt.get(name);
      if (last != null && t < last + gap) {
        t = last + gap * (0.9 + Math.random() * 0.2);
        if (t - now > 0.3) return; // demasiado encolado: se descarta
      }
      const prio = def.prio ?? PRIO(name);
      // voces vivas en el instante en que arranca la nueva (t, no currentTime: así offline es fiel)
      all = all.filter((x) => x.end > t);
      let list = (voices.get(name) || []).filter((x) => x.end > t);
      const max = def.max ?? DEFAULT_MAX;
      // cola llena: si la voz que habría que robar todavía ni arrancó, la nueva se descarta
      // (35 "colocar" en el mismo cuadro programaban 20 voces que se robaban entre sí antes de sonar)
      if (list.length >= max && list[0].start > pedido && prio < 2) return descartar(name);
      // presupuesto de nodos
      const est = costo.get(name) ?? [30, 10];
      let liveNodes = sumNodes(all), liveSrcs = sumSrcs(all);
      const excede = () => liveNodes + est[0] > BUDGET || liveSrcs + est[1] > BUDGET_SRC;
      if (excede()) {
        if (prio === 0) return descartar(name);
        const robables = all.filter((x) => x.prio < 2 && x.prio <= prio).sort((a, b) => a.prio - b.prio || a.start - b.start);
        for (const x of robables) {
          if (!excede()) break;
          kill(x, t); liveNodes -= x.nodes; liveSrcs -= x.srcs.length; stats.stolen++;
        }
        all = all.filter((x) => x.end > t);
        list = list.filter((x) => x.end > t);
        if (excede() && prio < 2) return descartar(name);
      }
      lastAt.set(name, t);
      // polifonía por efecto y tope global (el global nunca roba voces prio 2)
      while (list.length >= max) { const x = list.shift(); kill(x, t); }
      all = all.filter((x) => x.end > t);
      while (all.length >= GLOBAL_MAX) {
        let i = all.findIndex((x) => x.prio === 0);
        if (i < 0) i = all.findIndex((x) => x.prio < 2);
        if (i < 0) break;
        kill(all[i], t); all.splice(i, 1);
      }
      // atenuación por repetición (las prio 2 quedan exentas)
      const r = rep.get(name);
      const n = prio < 2 && r && t - r.t < REP_WINDOW ? Math.min(r.n + 1, 3) : 0;
      rep.set(name, { t, n });
      const vol = Math.max(0, opts.volume ?? 1);
      // ligera compensación cuando se acumulan muchas instancias + atenuación por repetición
      const k = vol / (1 + 0.1 * list.length) * REP_GAIN[n];
      const rec = { name, prio, out: null, send: null, pan: null, start: t, end: t, nodes: 0, srcs: [] };
      const prevCap = cap; cap = rec;
      let end;
      try {
        const out = ctx.createGain();
        out.gain.value = (def.gain ?? 1) * k;
        out.connect(sfxBus);
        // un solo panner por voz: lo "centrado" del efecto entra mono por `centro` y se panea una vez
        // (mismo paneo de potencia constante que antes tenía cada nodo); los desvíos relativos van directo a `out`.
        const pan = Math.max(-1, Math.min(1, opts.pan ?? 0));
        let centro = out;
        if (pan) {
          centro = ctx.createGain();
          const p = ctx.createStereoPanner(); p.pan.value = pan;
          centro.connect(p); p.connect(out); rec.pan = p; rec.centro = centro;
        }
        // envío de reverb propio de la voz: respeta volumen, repetición y robo (sin def.gain, para no recalibrar)
        const send = ctx.createGain(); send.gain.value = k; send.connect(sfxRev);
        rec.out = out; rec.send = send;
        const v = { ctx, res, out: centro, outSt: out, pan0: pan, rev: send, t, p: Math.max(0.25, Math.min(4, opts.pitch ?? 1)), lite };
        end = def.fn(v, { pan: 0 });
      } catch (err) {
        cap = prevCap;
        console.error(`[audio] error en sfx ${name}`, err);
        kill(rec, t); return;
      }
      cap = prevCap;
      // la voz sigue viva mientras suene su última fuente (algunos efectos devuelven un fin más corto que su cola)
      let fin = end + 0.05;
      for (const x of rec.srcs) if (x._stopAt != null && x._stopAt > fin) fin = x._stopAt;
      rec.end = fin;
      costo.set(name, [rec.nodes, rec.srcs.length]);
      list.push(rec); voices.set(name, list); all.push(rec);
      // si la estimación quedó corta (primera vez que suena), se recupera el presupuesto robando de las de abajo
      let vivos = sumNodes(all), fuentes = sumSrcs(all);
      if (vivos > BUDGET || fuentes > BUDGET_SRC) {
        const robables = all.filter((x) => x !== rec && x.prio < 2 && x.prio <= prio).sort((a, b) => a.prio - b.prio || a.start - b.start);
        for (const x of robables) {
          if (vivos <= BUDGET && fuentes <= BUDGET_SRC) break;
          kill(x, t); vivos -= x.nodes; fuentes -= x.srcs.length; stats.stolen++;
        }
        all = all.filter((x) => x.end > t);
      }
      stats.liveSrcs = fuentes;
      stats.liveNodes = vivos;
      if (stats.liveNodes > stats.maxLiveNodes) stats.maxLiveNodes = stats.liveNodes;
      if (def.duck) duckMusic(t, def.duck[0], def.duck[1]);
      if (live) setTimeout(() => desconectar(rec), (end - now + 0.3) * 1000);
      return rec;
    },
    // opts: { fade, when, quantize, resume }
    //  quantize: si la pista actual sabe dónde caen sus compases (barTimeAfter), el cambio se hace en el
    //            próximo compás (como mucho 3,5 s de espera) con fundido corto.
    //  resume:   la pista nueva retoma desde el compás donde había quedado (si MusicTrack acepta fromStep).
    music(name, { fade = 1.2, when, quantize = false, resume = false } = {}) {
      const now = ctx.currentTime;
      let t = Math.max(when ?? now + 0.05, now);
      if (E.current && E.current.name === name && !E.current.stopAt) return;
      const cur = E.current;
      let cuant = false;
      if (cur) {
        if (quantize && typeof cur.barTimeAfter === 'function') {
          let tc = cur.barTimeAfter(now + 0.06);
          if (!(tc - now <= 3.5) || tc < now) tc = now + 0.06;
          t = tc; fade = 0.35; cuant = true;
        }
        // se anota siempre dónde quedó (para que una vuelta con resume retome aunque la salida no lo pidiera)
        if (typeof cur.barAt === 'function') {
          const b = cur.barAt(t);
          if (Number.isFinite(b)) pos.set(cur.name, ((Math.round(b) * 16) % 512 + 512) % 512);
        }
        cur.stop(t, fade); fundirEnvio(cur, t, fade);
      }
      E.current = null;
      if (name) {
        const tr = new MusicTrack(E, name, musicBus);
        const send = ctx.createGain(); send.connect(musicRev);
        tr.v.rev = send; tr._send = send;
        const desde = resume ? (pos.get(name) ?? 0) : 0;
        tr.start(cuant ? t : t + (E.tracks.length ? 0.05 : 0), fade, desde);
        E.tracks.push(tr); E.current = tr;
      }
    },
    pump(until) {
      E.tracks = E.tracks.filter((tr) => {
        const alive = tr.pump(until);
        if (!alive && ctx.currentTime > tr.stopAt + 0.5) {
          try { tr.out.disconnect(); } catch { /* */ }
          try { tr._send && tr._send.disconnect(); } catch { /* */ }
          return false;
        }
        return alive || ctx.currentTime <= tr.stopAt + 0.5;
      });
    },
    setVolumes({ music, sfx } = {}) {
      const t = ctx.currentTime;
      if (music != null) { const g = clamp01(music); musicBus.gain.setTargetAtTime(g, t, 0.05); musicRev.gain.setTargetAtTime(g * 0.9, t, 0.05); }
      if (sfx != null) { const g = clamp01(sfx); sfxBus.gain.setTargetAtTime(g, t, 0.05); sfxRev.gain.setTargetAtTime(g, t, 0.05); }
    },
  };
  musicRev.gain.value = 0.45; sfxRev.gain.value = 0.8;

  function sumNodes(list) { let s = 0; for (const x of list) s += x.nodes; return s; }
  function sumSrcs(list) { let s = 0; for (const x of list) s += x.srcs.length; return s; }
  function descartar(name) {
    stats.dropped++; stats.droppedBy[name] = (stats.droppedBy[name] || 0) + 1;
  }
  function rampa(param, at) {
    try {
      param.cancelScheduledValues(at);
      param.setValueAtTime(param.value, at);
      param.linearRampToValueAtTime(0, at + 0.02);
    } catch { /* */ }
  }
  // Robo real: silencia salida y envío, y DETIENE las fuentes (así el grafo deja de calcularse).
  function kill(rec, at = ctx.currentTime) {
    at = Math.max(at, ctx.currentTime);
    if (rec.out) rampa(rec.out.gain, at);
    if (rec.send) rampa(rec.send.gain, at);
    const fin = at + 0.03;
    for (const s of rec.srcs) {
      if (s._stopAt != null && s._stopAt <= fin) continue;
      try { s.stop(fin); } catch { /* sin arrancar o ya detenida */ }
    }
    rec.end = at;
    if (live) setTimeout(() => desconectar(rec), (at - ctx.currentTime) * 1000 + 80);
  }
  function desconectar(rec) {
    for (const n of [rec.out, rec.send, rec.pan, rec.centro]) { try { n && n.disconnect(); } catch { /* ya desconectado */ } }
  }
  function fundirEnvio(tr, t, fade) {
    const s = tr._send; if (!s) return;
    try {
      s.gain.cancelScheduledValues(t);
      s.gain.setValueAtTime(s.gain.value, t);
      s.gain.linearRampToValueAtTime(0, t + fade);
    } catch { /* */ }
  }
  function duckMusic(t, depth, dur) {
    const g = duck.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(depth, t + 0.08);
    g.setValueAtTime(depth, t + dur);
    g.linearRampToValueAtTime(1, t + dur + 0.8);
  }
  return E;
}

const clamp01 = (x) => Math.max(0, Math.min(1, +x || 0));

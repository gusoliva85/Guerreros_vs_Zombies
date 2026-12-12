// Motor de audio: grafo maestro, polifonía de efectos y gestión de pistas.
// Sirve tanto para AudioContext en vivo como para OfflineAudioContext (pruebas).
import { makeResources } from './synth.js';
import { SFX } from './sfx.js';
import { MusicTrack } from './music.js';

const DEFAULT_MAX = 6;
const GLOBAL_MAX = 32;

export function createEngine(ctx, { live = true, raw = false } = {}) {
  const res = makeResources(ctx);
  // master: compresor de bus suave + limitador
  const master = ctx.createGain(); master.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 3; comp.attack.value = 0.004; comp.release.value = 0.2;
  const lim = ctx.createDynamicsCompressor();
  lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
  const post = ctx.createGain(); post.gain.value = 0.95;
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

  const voices = new Map(); // nombre -> [{out, start, end}]
  const lastAt = new Map();
  let all = [];

  const E = {
    ctx, res, master, revIn, sfxBus, musicBus, duck, tracks: [], current: null,
    sfx(name, opts = {}, when) {
      const def = SFX[name];
      if (!def) { console.warn(`[audio] sfx desconocido: ${name}`); return; }
      const now = ctx.currentTime;
      let t = Math.max(when ?? now + 0.005, now + 0.005);
      // separación mínima entre instancias del mismo efecto (evita fase y apilamiento)
      const gap = def.gap ?? 0.015;
      const last = lastAt.get(name);
      if (last != null && t < last + gap) {
        t = last + gap * (0.9 + Math.random() * 0.2);
        if (t - now > 0.3) return; // demasiado encolado: se descarta
      }
      lastAt.set(name, t);
      // polifonía
      let list = (voices.get(name) || []).filter((x) => x.end > now);
      const max = def.max ?? DEFAULT_MAX;
      while (list.length >= max) kill(list.shift());
      all = all.filter((x) => x.end > now);
      while (all.length >= GLOBAL_MAX) kill(all.shift());
      const out = ctx.createGain();
      const vol = Math.max(0, opts.volume ?? 1);
      // ligera compensación cuando se acumulan muchas instancias
      out.gain.value = (def.gain ?? 1) * vol / (1 + 0.1 * list.length);
      out.connect(sfxBus);
      const v = { ctx, res, out, rev: sfxRev, t, p: Math.max(0.25, Math.min(4, opts.pitch ?? 1)) };
      let end;
      try { end = def.fn(v, { pan: opts.pan ?? 0 }); } catch (err) { console.error(`[audio] error en sfx ${name}`, err); out.disconnect(); return; }
      const rec = { out, start: t, end: end + 0.05 };
      list.push(rec); voices.set(name, list); all.push(rec);
      if (def.duck) duckMusic(t, def.duck[0], def.duck[1]);
      if (live) setTimeout(() => { try { out.disconnect(); } catch { /* ya desconectado */ } }, (end - now + 0.3) * 1000);
      return rec;
    },
    music(name, { fade = 1.2, when } = {}) {
      const t = Math.max(when ?? ctx.currentTime + 0.05, ctx.currentTime);
      if (E.current && E.current.name === name && !E.current.stopAt) return;
      if (E.current) { E.current.stop(t, fade); }
      E.current = null;
      if (name) {
        const tr = new MusicTrack(E, name, musicBus);
        tr.v.rev = musicRev;
        tr.start(t + (E.tracks.length ? 0.05 : 0), fade);
        E.tracks.push(tr); E.current = tr;
      }
    },
    pump(until) {
      E.tracks = E.tracks.filter((tr) => {
        const alive = tr.pump(until);
        if (!alive && ctx.currentTime > tr.stopAt + 0.5) { try { tr.out.disconnect(); } catch { /* */ } return false; }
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

  function kill(rec) {
    const t = ctx.currentTime;
    try {
      rec.out.gain.cancelScheduledValues(t);
      rec.out.gain.setValueAtTime(rec.out.gain.value, t);
      rec.out.gain.linearRampToValueAtTime(0, t + 0.02);
    } catch { /* */ }
    rec.end = t;
    if (live) setTimeout(() => { try { rec.out.disconnect(); } catch { /* */ } }, 60);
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

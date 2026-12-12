// Utilidades de prueba: renderiza efectos o música con OfflineAudioContext y mide niveles.
import { createEngine } from './engine.js';

function stats(buf) {
  let peak = 0, sum = 0, n = 0, clipped = 0;
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < d.length; i++) {
      const a = Math.abs(d[i]);
      if (a > peak) peak = a;
      if (a >= 0.999) clipped++;
      sum += d[i] * d[i]; n++;
    }
  }
  // RMS de la parte activa (ventanas de 50 ms por encima de -60 dB)
  const d0 = buf.getChannelData(0), w = Math.floor(buf.sampleRate * 0.05);
  let act = 0, actSum = 0, maxWin = 0;
  for (let i = 0; i + w <= d0.length; i += w) {
    let s = 0; for (let j = i; j < i + w; j++) s += d0[j] * d0[j];
    const r = Math.sqrt(s / w);
    if (r > 0.001) { act++; actSum += s / w; }
    maxWin = Math.max(maxWin, r);
  }
  const db = (x) => (x > 0 ? 20 * Math.log10(x) : -Infinity);
  return {
    peakDb: +db(peak).toFixed(1), rmsDb: +db(Math.sqrt(sum / n)).toFixed(1),
    activeRmsDb: +db(Math.sqrt(actSum / Math.max(1, act))).toFixed(1), maxWinRmsDb: +db(maxWin).toFixed(1),
    activeSec: +(act * 0.05).toFixed(2), clipped,
  };
}

export async function renderSfx(name, { seconds = 3, raw = true, opts = {}, count = 1, spacing = 0 } = {}) {
  const ctx = new OfflineAudioContext(2, Math.floor(44100 * seconds), 44100);
  const e = createEngine(ctx, { live: false, raw });
  e.setVolumes({ sfx: 0.8, music: 0.5 });
  for (let i = 0; i < count; i++) e.sfx(name, opts, 0.01 + i * spacing);
  return stats(await ctx.startRendering());
}

export async function renderMusic(track, { seconds = 12, raw = true } = {}) {
  const ctx = new OfflineAudioContext(2, Math.floor(44100 * seconds), 44100);
  const e = createEngine(ctx, { live: false, raw });
  e.setVolumes({ sfx: 0.8, music: 0.5 });
  e.music(track, { fade: 0.01, when: 0 });
  e.pump(seconds);
  return stats(await ctx.startRendering());
}

// Escena de batalla cargada: música 'oleada' + muchos efectos simultáneos (pasa por el master).
export async function renderBattle({ seconds = 8, raw = false } = {}) {
  const ctx = new OfflineAudioContext(2, Math.floor(44100 * seconds), 44100);
  const e = createEngine(ctx, { live: false, raw });
  e.setVolumes({ sfx: 0.8, music: 0.5 });
  e.music('oleada', { fade: 0.01, when: 0 });
  e.pump(seconds);
  const names = ['pistola', 'ametralladora', 'impacto', 'impacto_metal', 'gemido', 'mordisco', 'explosion', 'hielo', 'zombi_muere', 'racion_aparece'];
  for (let t = 0.1; t < seconds - 1; t += 0.06) {
    const n = names[Math.floor(Math.random() * names.length)];
    if (n === 'explosion' && Math.random() < 0.7) continue;
    e.sfx(n, { pan: Math.random() * 2 - 1, pitch: 0.9 + Math.random() * 0.2 }, t);
  }
  return stats(await ctx.startRendering());
}

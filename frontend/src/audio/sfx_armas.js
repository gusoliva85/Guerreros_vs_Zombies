// Sonidos de ataque por soldado. Ver SONIDO_SOLDADO (id de soldado → efecto).
// Mismo formato que SFX en sfx.js: { gain, max, gap, fn(v, o) → instante en que termina }.
// Sólo importa de synth.js, sfx_base.js y sfx_mundo.js (que a su vez sólo importan de synth.js):
// no hay ciclo con sfx.js, así que el orden de carga de los módulos da igual.
import { tone, burst, ping, metal, voice, brass, env, connectOut, noiseSrc, midiHz, rand, pick } from './synth.js';
import { gunshot, snareHit } from './sfx_base.js';
import { granos, campanitas } from './sfx_mundo.js';

// Contadores para alternar variantes de efectos que se repiten seguido
let nTambores = 0;

// Silbido de aire: ruido en banda que barre de f a f2
function zumbido(v, { t0 = 0, a = 0.02, d = 0.2, hold = 0, f, f2, Q = 3, peak, pan, rev = 0.2, kind = 'white' }) {
  return burst(v, { t0, kind, a, hold, d, peak, filters: [{ type: 'bandpass', f, f2, glide: a + hold + d, Q }], pan, rev }).end;
}

export const SFX_ARMAS = {
  // ---------------- Armas de fuego ----------------
  // Rifle de francotirador: estampido seco y brillante, cola larga de eco y cerrojo
  francotirador: { gain: 0.68, max: 3, gap: 0.05, fn(v, o) {
    const pan = o.pan;
    burst(v, { kind: 'white', a: 0.0003, d: 0.004, peak: 0.5, filters: [{ type: 'highpass', f: 5000 }], pan }); // chasquido supersónico
    const e = gunshot(v, { size: 1.25, bright: 1.3, tail: 2.2, pan });
    burst(v, { kind: 'pink', t0: 0.03, a: 0.04, d: 0.9, peak: 0.12, filters: [{ type: 'bandpass', f: 1200, f2: 400, glide: 0.9, Q: 1 }], pan, rev: 0.8 }); // eco de valle
    // cerrojo: "clic-clac"
    const t = rand(0.42, 0.5);
    burst(v, { t0: t, kind: 'white', d: 0.014, peak: 0.28, filters: [{ type: 'bandpass', f: 3600, Q: 4 }], pan });
    tone(v, { t0: t, f: 900, f2: 700, a: 0.001, d: 0.03, peak: 0.08, type: 'triangle', pan });
    burst(v, { t0: t + 0.11, kind: 'white', d: 0.016, peak: 0.3, filters: [{ type: 'bandpass', f: 2700, Q: 4 }], pan });
    return Math.max(e, v.t + t + 0.2);
  } },

  // Escopeta de dos caños: estampido gordo y grave + "chk-chak" de recarga
  escopeta: { gain: 0.4, max: 4, gap: 0.04, fn(v, o) {
    const pan = o.pan;
    const e = gunshot(v, { size: 1.7, bright: 0.72, tail: 1.6, pan });
    burst(v, { kind: 'pink', a: 0.001, d: 0.18, peak: 0.5, filters: [{ type: 'lowpass', f: 900, f2: 200, glide: 0.15 }, { shaper: 3 }], pan });
    tone(v, { f: 95, f2: 38, glide: 0.15, a: 0.002, d: 0.2, peak: 0.7, pan });
    // perdigones que silban un instante + "chk-chak" de recarga, en una sola tanda de granos
    const t = rand(0.3, 0.36);
    const perdigones = Array.from({ length: v.lite ? 2 : 6 }, () => ({ t: 0.01 + Math.random() * 0.06, f: rand(3000, 6000), pk: 0.12 * rand(0.5, 1), d: rand(0.003, 0.012) }));
    granos(v, { lista: [...perdigones, { t, f: 1900, a: 0.004, pk: 0.3, d: 0.03 }, { t: t + 0.12, f: 2600, a: 0.002, pk: 0.35, d: 0.025 }], Q: 3, pan, spread: 0 });
    tone(v, { t0: t + 0.12, f: 420, f2: 300, a: 0.001, d: 0.04, peak: 0.12, type: 'triangle', pan });
    return Math.max(e, v.t + t + 0.25);
  } },

  // Pistola de juguete del cadete: corcho "¡pop!" + resortito
  juguete: { gain: 1.0, max: 5, gap: 0.03, fn(v, o) {
    const pan = o.pan, k = rand(0.92, 1.08);
    burst(v, { kind: 'white', a: 0.0005, d: 0.012, peak: 0.6, filters: [{ type: 'bandpass', f: 2400 * k, Q: 1.5 }], pan });
    tone(v, { f: 1100 * k, f2: 380 * k, glide: 0.04, a: 0.001, d: 0.06, peak: 0.7, pan });
    tone(v, { f: 260 * k, f2: 120, glide: 0.05, a: 0.001, d: 0.07, peak: 0.55, type: 'triangle', pan });
    // "boiing" del resorte
    tone(v, { t0: 0.04, f: 520 * k, f2: 700 * k, glide: 0.12, a: 0.005, d: 0.14, peak: 0.12, type: 'triangle', vib: [28, 90, 0], pan, rev: 0.2 });
    return v.t + 0.25;
  } },

  // Bengala: "fump" del lanzador y chisporroteo que se aleja. La cola y las chispitas pasan por un
  // estante de -9 dB en 7 kHz: chisporrotea sin chillar (suena seguido: no puede ser estridente)
  bengala: { gain: 0.95, max: 5, gap: 0.03, fn(v, o) {
    const pan = o.pan;
    tone(v, { f: 210, f2: 70, glide: 0.08, a: 0.002, d: 0.12, peak: 0.8, pan });
    burst(v, { kind: 'pink', a: 0.001, d: 0.07, peak: 0.6, filters: [{ type: 'lowpass', f: 1800 }, { shaper: 2.5 }], pan });
    const cola = v.ctx.createBiquadFilter(); cola.type = 'highshelf'; cola.frequency.value = 7000; cola.gain.value = -9;
    connectOut(v, cola, { pan, rev: 0.25 });
    const e = burst(v, { kind: 'white', t0: 0.02, a: 0.02, hold: 0.12, d: 0.3, peak: 0.32, filters: [{ type: 'bandpass', f: 3000, f2: 2500, glide: 0.4, Q: 1 }], dest: cola }).end;
    granos(v, { n: 12, t0: 0.03, dur: 0.4, f1: 1500, f2: 3500, peak: 0.3, spread: 0, dest: cola });
    tone(v, { t0: 0.02, f: 1800, f2: 2600, glide: 0.35, a: 0.03, d: 0.3, peak: 0.05, vib: [22, 60, 0], pan });
    return e + 0.1;
  } },

  // Arpón neumático: "chunk" de aire comprimido + soga que zumba
  arpon: { gain: 0.9, max: 4, gap: 0.04, fn(v, o) {
    const pan = o.pan;
    burst(v, { kind: 'white', a: 0.001, d: 0.09, peak: 0.6, filters: [{ type: 'bandpass', f: 1400, f2: 600, glide: 0.08, Q: 1.5 }], pan });
    tone(v, { f: 160, f2: 60, glide: 0.07, a: 0.001, d: 0.12, peak: 0.9, pan });
    metal(v, { f: 380, d: 0.18, peak: 0.12, bend: 0.97, pan });
    // la soga se desenrolla: zumbido con vibrato que cae
    tone(v, { t0: 0.03, f: 620, f2: 260, glide: 0.45, a: 0.02, d: 0.42, peak: 0.14, type: 'sawtooth', vib: [32, 120, 0], filters: [{ type: 'lowpass', f: 1600 }], pan, rev: 0.2 });
    return zumbido(v, { t0: 0.02, a: 0.03, d: 0.4, f: 3200, f2: 900, Q: 4, peak: 0.25, pan }) + 0.1;
  } },

  // Manguera a presión (dispara seguido): "fssht" corto con gorgoteo
  chorro_agua: { gain: 2.0, max: 3, gap: 0.08, fn(v, o) {
    const pan = o.pan, k = rand(0.9, 1.1);
    const e = burst(v, { kind: 'white', a: 0.015, hold: 0.08, d: 0.18, peak: 0.42, filters: [{ type: 'bandpass', f: 2600 * k, f2: 1700 * k, glide: 0.25, Q: 1.2 }, { type: 'highshelf', f: 6000, gain: -8 }], pan, rev: 0.15 }).end;
    burst(v, { kind: 'pink', a: 0.01, d: 0.12, peak: 0.35, filters: [{ type: 'lowpass', f: 700 }], pan });
    // gotitas/gorgoteo
    for (let i = 0; i < 4; i++) {
      const f = rand(500, 1100) * k;
      tone(v, { t0: 0.03 + i * rand(0.04, 0.07), f, f2: f * 1.8, glide: 0.03, a: 0.003, d: 0.035, peak: 0.12, pan: (pan || 0) + rand(-0.15, 0.15) });
    }
    return e;
  } },

  // Bola de nieve: "fwump" acolchado + crujido de nieve compacta
  bola_nieve: { gain: 1.0, max: 5, gap: 0.03, fn(v, o) {
    const pan = o.pan, k = rand(0.9, 1.1);
    burst(v, { kind: 'white', a: 0.03, d: 0.1, peak: 0.28, filters: [{ type: 'bandpass', f: 900 * k, f2: 2200 * k, glide: 0.12, Q: 2 }], pan }); // brazo
    burst(v, { kind: 'pink', t0: 0.05, a: 0.002, d: 0.09, peak: 0.75, filters: [{ type: 'lowpass', f: 1100 * k, f2: 400, glide: 0.08 }], pan });
    tone(v, { t0: 0.05, f: 190 * k, f2: 90, glide: 0.06, a: 0.002, d: 0.08, peak: 0.45, pan });
    granos(v, { n: 9, t0: 0.05, dur: 0.12, f1: 2500, f2: 6000, peak: 0.18, pan, spread: 0.15, curva: 1.5 });
    return v.t + 0.3;
  } },

  // Carámbano: disparo vidrioso "tsiing" con crujido de hielo
  carambano: { gain: 1.3, max: 5, gap: 0.03, fn(v, o) {
    const pan = o.pan, f = rand(2900, 3400);
    burst(v, { kind: 'white', a: 0.0005, d: 0.035, peak: 0.7, filters: [{ type: 'bandpass', f: 2200, Q: 1.2 }, { shaper: 3 }], pan });
    tone(v, { f: 230, f2: 90, glide: 0.06, a: 0.001, d: 0.09, peak: 0.6, pan });
    ping(v, { f, d: 0.45, peak: 0.16, partials: [[1, 1, 1], [1.5, 0.5, 0.7], [2.71, 0.35, 0.5]], pan, rev: 0.45 });
    zumbido(v, { t0: 0.01, a: 0.01, d: 0.22, f: 6000, f2: 2500, Q: 5, peak: 0.22, pan });
    granos(v, { n: 7, t0: 0.0, dur: 0.15, f1: 3500, f2: 8000, peak: 0.2, pan, spread: 0.2 });
    return v.t + 0.55;
  } },

  // Ballesta: cuerda que vibra "tuuung" + traba de madera + virote que corta el aire
  ballesta: { gain: 1.1, max: 4, gap: 0.04, fn(v, o) {
    const pan = o.pan, f = rand(150, 175);
    burst(v, { kind: 'pink', a: 0.001, d: 0.04, peak: 0.75, filters: [{ type: 'bandpass', f: 800, Q: 2 }], pan }); // traba
    tone(v, { f: 300, f2: 140, glide: 0.04, a: 0.001, d: 0.06, peak: 0.5, type: 'triangle', pan });
    // cuerda: tono que cae un poco con vibrato que se apaga
    tone(v, { f: f * 1.25, f2: f, glide: 0.05, a: 0.001, d: 0.38, peak: 0.42, type: 'sawtooth', vib: [11, 45, 0], filters: [{ type: 'lowpass', f: 1800, f2: 500, glide: 0.3, Q: 4 }], pan, rev: 0.15 });
    tone(v, { f: f * 2.5, f2: f * 2, glide: 0.05, a: 0.001, d: 0.2, peak: 0.12, type: 'triangle', pan });
    return zumbido(v, { t0: 0.02, a: 0.01, d: 0.2, f: 4500, f2: 1500, Q: 6, peak: 0.3, pan }) + 0.15;
  } },

  // Frasco del alquimista: descorche, burbujeo y frasco revoleado
  frasco: { gain: 1.6, max: 4, gap: 0.04, fn(v, o) {
    const pan = o.pan;
    tone(v, { f: 750, f2: 260, glide: 0.035, a: 0.001, d: 0.06, peak: 0.6, pan }); // pop del corcho
    burst(v, { kind: 'white', d: 0.012, peak: 0.4, filters: [{ type: 'bandpass', f: 2000, Q: 2 }], pan });
    for (let i = 0; i < 6; i++) {
      const f = rand(350, 900);
      tone(v, { t0: 0.05 + i * rand(0.025, 0.045), f, f2: f * rand(1.6, 2.4), glide: 0.03, a: 0.002, d: 0.04, peak: rand(0.12, 0.22), pan: (pan || 0) + rand(-0.1, 0.1) });
    }
    zumbido(v, { t0: 0.08, a: 0.04, d: 0.18, f: 900, f2: 2400, Q: 2, peak: 0.25, pan });
    ping(v, { t0: 0.1, f: rand(2200, 2600), d: 0.25, peak: 0.08, partials: [[1, 1, 1], [2.3, 0.4, 0.6]], pan, rev: 0.4 });
    return v.t + 0.4;
  } },

  // ---------------- Música ----------------
  // Acorde de potencia distorsionado (sólo sabe tres). Con pitch 0.5 suena a bajo.
  guitarra: { gain: 0.25, max: 3, gap: 0.05, fn(v, o) {
    const pan = o.pan;
    const raiz = pick([45, 50, 52]); // La, Re, Mi
    burst(v, { kind: 'white', a: 0.0005, d: 0.015, peak: 0.35, filters: [{ type: 'bandpass', f: 2500, Q: 1 }], pan }); // púa
    let e = 0;
    [[0, 0.5], [7, 0.4], [12, 0.3]].forEach(([iv, pk], i) => {
      const f = midiHz(raiz + iv);
      for (const det of [-7, 7]) {
        e = Math.max(e, tone(v, { t0: i * 0.008, f, a: 0.003, d: 0.55, peak: pk * 0.5, type: 'sawtooth', detune: det,
          filters: [{ shaper: 5 }, { type: 'lowpass', f: 3200, f2: 900, glide: 0.5, Q: 1.2 }, { type: 'highpass', f: 90 }], pan, rev: 0.3 }).end);
      }
    });
    // chirrido de cuerdas al levantar los dedos
    burst(v, { t0: 0.4, kind: 'white', a: 0.01, d: 0.06, peak: 0.08, filters: [{ type: 'bandpass', f: 3000, f2: 1500, glide: 0.06, Q: 5 }], pan });
    return e + 0.1;
  } },

  // Soprano: un "¡aaaaah!" agudísimo con vibrato de ópera y un cristal que se raja
  soprano: { gain: 1.0, max: 2, gap: 0.2, fn(v, o) {
    const pan = o.pan;
    const f = midiHz(pick([84, 86, 88])); // do, re, mi agudos
    const dur = 0.95;
    const e = voice(v, { dur, f0: [[0, f * 0.94], [0.08, f], [dur, f * 1.01]], vowels: [[0, 'aa'], [0.3, 'a'], [dur, 'a']],
      formantScale: 1.35, breath: 0.04, a: 0.07, r: 0.25, peak: 0.42, vib: [5.8, 55], jitter: 6, detune: 6, pan, rev: 0.5 });
    // brillo de la nota (fundamental pura)
    tone(v, { f, a: 0.08, hold: dur - 0.35, d: 0.25, peak: 0.12, vib: [5.8, 50, 0.1], pan, rev: 0.5 });
    // vidrio que se raja al final
    ping(v, { t0: dur - 0.15, f: 4400, d: 0.3, peak: 0.07, partials: [[1, 1, 1], [1.41, 0.6, 0.6], [2.6, 0.4, 0.4]], pan, rev: 0.5 });
    granos(v, { n: 6, t0: dur - 0.12, dur: 0.15, f1: 4000, f2: 9000, peak: 0.12, pan, spread: 0.2 });
    return e + 0.2;
  } },

  // Batería: redoble corto + tom + bombo
  tambores: { gain: 0.8, max: 2, gap: 0.1, fn(v, o) {
    [0, 0.07, 0.14].forEach((t0, i) => snareHit(v, t0, 0.45 + i * 0.15, 0.6));
    tone(v, { t0: 0.21, f: 160, f2: 95, glide: 0.12, a: 0.002, d: 0.22, peak: 0.6, type: 'triangle', pan: o.pan });
    tone(v, { t0: 0.3, f: 110, f2: 45, glide: 0.08, a: 0.002, d: 0.3, peak: 0.95, pan: o.pan });
    snareHit(v, 0.3, 0.9, 1);
    if (nTambores++ % 3 === 0) burst(v, { t0: 0.3, kind: 'white', d: 0.5, peak: 0.18, filters: [{ type: 'highpass', f: 5000 }], pan: o.pan, rev: 0.3 }); // platillo (1 de cada 3)
    return v.t + 0.85;
  } },

  // Scratch de DJ: disco que va y vuelve + "wub"
  scratch: { gain: 0.9, max: 2, gap: 0.1, fn(v, o) {
    const pan = o.pan;
    const tramos = [[0, 0.09, 600, 2400], [0.1, 0.07, 2400, 700], [0.19, 0.06, 800, 2600], [0.27, 0.12, 2600, 500]];
    for (const [t0, d, f, f2] of tramos) {
      burst(v, { t0, kind: 'white', a: 0.01, hold: d * 0.5, d: d * 0.5, peak: 0.42, filters: [{ type: 'bandpass', f, f2, glide: d, Q: 3 }], pan });
      tone(v, { t0, f: f * 0.25, f2: f2 * 0.25, glide: d, a: 0.005, hold: d * 0.5, d: d * 0.5, peak: 0.2, type: 'sawtooth', filters: [{ type: 'lowpass', f: 1500 }], pan });
    }
    tone(v, { t0: 0.4, f: 70, f2: 45, glide: 0.3, a: 0.01, d: 0.35, peak: 0.7, type: 'sawtooth', filters: [{ type: 'lowpass', f: 220, f2: 900, glide: 0.15, Q: 6 }], pan });
    return v.t + 0.85;
  } },

  // ---------------- Fiesta ----------------
  // Cañón de confeti: "¡PAF!" de cotillón + lluvia de papelitos
  confeti: { gain: 1.45, max: 4, gap: 0.04, fn(v, o) {
    const pan = o.pan;
    burst(v, { kind: 'white', a: 0.0005, d: 0.03, peak: 0.8, filters: [{ type: 'bandpass', f: 1800, Q: 0.9 }, { shaper: 3 }], pan, rev: 0.2 });
    tone(v, { f: 300, f2: 110, glide: 0.06, a: 0.001, d: 0.09, peak: 0.65, pan });
    tone(v, { t0: 0.02, f: 880, f2: 1320, glide: 0.08, a: 0.005, d: 0.08, peak: 0.1, type: 'triangle', pan }); // silbato
    granos(v, { n: 22, t0: 0.03, dur: 0.45, f1: 2500, f2: 7000, peak: 0.16, d: [0.004, 0.015], pan, spread: 0.5, curva: 1.4 });
    return v.t + 0.55;
  } },

  // ---------------- Lanzamientos ----------------
  // Bumerán: "fwup-fwup-fwup" que gira
  bumeran: { gain: 4.0, max: 3, gap: 0.05, fn(v, o) {
    const pan = o.pan;
    for (let i = 0; i < 4; i++) {
      const lv = 1 - i * 0.18;
      burst(v, { t0: i * 0.11, kind: 'white', a: 0.035, d: 0.07, peak: 0.42 * lv, filters: [{ type: 'bandpass', f: 700, f2: 1900, glide: 0.07, Q: 2.5 }], pan: (pan || 0) + i * 0.05 });
      tone(v, { t0: i * 0.11, f: 180, f2: 260, glide: 0.08, a: 0.03, d: 0.05, peak: 0.12 * lv, type: 'triangle', pan });
    }
    return v.t + 0.55;
  } },

  // Lanzamiento genérico (ancla, ají, nieve...): impulso del brazo y objeto que corta el aire
  lanzamiento: { gain: 0.95, max: 4, gap: 0.04, fn(v, o) {
    const pan = o.pan;
    tone(v, { f: 140, f2: 60, glide: 0.08, a: 0.002, d: 0.12, peak: 0.75, pan });
    burst(v, { kind: 'pink', a: 0.001, d: 0.06, peak: 0.5, filters: [{ type: 'lowpass', f: 1200 }], pan });
    return zumbido(v, { t0: 0.02, a: 0.08, d: 0.3, f: 500, f2: 1800, Q: 2, peak: 0.4, pan, kind: 'pink' }) + 0.1;
  } },

  // Catapulta: crujido de madera, golpe del brazo y piedrón que zumba
  catapulta: { gain: 0.75, max: 3, gap: 0.05, fn(v, o) {
    const pan = o.pan;
    // crujido corto de madera y enseguida el golpe del brazo (el proyectil sale al instante)
    granos(v, { lista: Array.from({ length: 4 }, (_, i) => ({ t: i * 0.012, f: 500 + i * 80, a: 0.002, pk: 0.3 + i * 0.06, d: 0.012 })), kind: 'pink', Q: 6, pan, spread: 0 });
    const t = 0.05;
    tone(v, { t0: t, f: 120, f2: 50, glide: 0.1, a: 0.002, d: 0.22, peak: 1.0, pan });
    burst(v, { t0: t, kind: 'brown', a: 0.002, d: 0.15, peak: 0.9, filters: [{ type: 'lowpass', f: 900 }, { shaper: 2 }], pan, rev: 0.2 });
    burst(v, { t0: t, kind: 'pink', a: 0.001, d: 0.05, peak: 0.5, filters: [{ type: 'bandpass', f: 700, Q: 3 }], pan });
    return zumbido(v, { t0: t + 0.03, a: 0.1, d: 0.45, f: 300, f2: 1100, Q: 2.5, peak: 0.45, pan, kind: 'pink', rev: 0.3 }) + 0.1;
  } },

  // Cañonazo pesado (artillería, cañón manual)
  canonazo: { gain: 0.38, max: 3, gap: 0.06, fn(v, o) {
    const pan = o.pan;
    const e = gunshot(v, { size: 2.2, bright: 0.6, tail: 2.2, pan });
    tone(v, { f: 75, f2: 30, glide: 0.4, a: 0.003, d: 0.55, peak: 1.0, pan });
    burst(v, { kind: 'brown', a: 0.003, d: 0.6, peak: 0.9, filters: [{ type: 'lowpass', f: 1200, f2: 150, glide: 0.5 }, { shaper: 2.5 }], pan, rev: 0.5 });
    return Math.max(e, v.t + 1.1);
  } },

  // Pegote (pegamento, brea): "sploorch" de lanzamiento viscoso
  pegamento: { gain: 1.0, max: 4, gap: 0.04, fn(v, o) {
    const pan = o.pan, k = rand(0.9, 1.1);
    tone(v, { f: 200 * k, f2: 70, glide: 0.1, a: 0.003, d: 0.14, peak: 0.8, pan });
    burst(v, { kind: 'white', a: 0.008, d: 0.18, peak: 0.6, filters: [{ type: 'bandpass', f: 600 * k, f2: 2200 * k, glide: 0.15, Q: 5 }], pan });
    burst(v, { kind: 'pink', a: 0.003, d: 0.1, peak: 0.55, filters: [{ type: 'lowpass', f: 900 }], pan });
    for (let i = 0; i < 3; i++) {
      const f = rand(180, 350) * k;
      tone(v, { t0: 0.08 + i * 0.05, f, f2: f * 2.2, glide: 0.04, a: 0.004, d: 0.05, peak: 0.25, pan });
    }
    return zumbido(v, { t0: 0.1, a: 0.05, d: 0.25, f: 400, f2: 1200, Q: 2, peak: 0.25, pan, kind: 'pink' }) + 0.05;
  } },

  // ---------------- Fuego ----------------
  // Lanzallamas: "FWOOSH" con rugido grave y chisporroteo
  lanzallamas: { gain: 0.5, max: 3, gap: 0.08, fn(v, o) {
    const pan = o.pan;
    burst(v, { kind: 'white', a: 0.001, d: 0.02, peak: 0.4, filters: [{ type: 'highpass', f: 2500 }], pan }); // ignición
    const e = burst(v, { kind: 'brown', a: 0.06, hold: 0.25, d: 0.35, peak: 1.0, filters: [{ type: 'lowpass', f: 400, f2: 1800, glide: 0.15, Q: 1.5 }, { shaper: 2 }], pan, rev: 0.3 }).end;
    burst(v, { kind: 'pink', a: 0.05, hold: 0.2, d: 0.3, peak: 0.4, filters: [{ type: 'bandpass', f: 1200, f2: 2800, glide: 0.4, Q: 1 }], pan, rev: 0.2 });
    tone(v, { f: 70, f2: 50, glide: 0.5, a: 0.05, hold: 0.2, d: 0.3, peak: 0.35, type: 'triangle', pan });
    granos(v, { n: 14, t0: 0.05, dur: 0.55, f1: 1500, f2: 4500, peak: 0.25, pan, spread: 0.25 });
    return e + 0.1;
  } },

  // Aceite hirviendo: volcado espeso y chirrido de fritura
  aceite: { gain: 1.0, max: 3, gap: 0.08, fn(v, o) {
    const pan = o.pan;
    burst(v, { kind: 'pink', a: 0.02, d: 0.2, peak: 0.6, filters: [{ type: 'bandpass', f: 500, f2: 250, glide: 0.2, Q: 3 }], pan }); // glub
    for (let i = 0; i < 4; i++) { const f = rand(150, 300); tone(v, { t0: i * 0.04, f, f2: f * 1.7, glide: 0.04, a: 0.004, d: 0.06, peak: 0.3, pan }); }
    // "tsss" de fritura en banda media (nada de siseo por encima de 4 kHz) y cola corta
    const e = burst(v, { kind: 'white', t0: 0.12, a: 0.02, hold: 0.1, d: 0.23, peak: 0.18, filters: [{ type: 'bandpass', f: 2800, Q: 0.8 }], pan, rev: 0.2 }).end;
    granos(v, { n: 25, t0: 0.12, dur: 0.35, f1: 1500, f2: 4000, peak: 0.28, pan, spread: 0.2 });
    return e;
  } },

  // ---------------- Energía ----------------
  // Rayo eléctrico: zap crepitante con zumbido
  electrico: { gain: 0.9, max: 3, gap: 0.05, fn(v, o) {
    const pan = o.pan;
    burst(v, { kind: 'white', a: 0.0005, d: 0.03, peak: 0.8, filters: [{ type: 'highpass', f: 1500 }, { shaper: 4 }], pan, rev: 0.2 });
    // zumbido de 60 ciclos zumbón
    tone(v, { f: 120, a: 0.003, hold: 0.18, d: 0.12, peak: 0.35, type: 'sawtooth', vib: [37, 200, 0], filters: [{ type: 'bandpass', f: 900, Q: 1.5 }, { shaper: 3 }], pan });
    // descargas: chispas de tono aleatorio (un mismo oscilador cuadrado que salta de nota)
    const descargas = Array.from({ length: v.lite ? 4 : 8 }, (_, i) => { const f = rand(600, 2500); return { t: i * rand(0.025, 0.045), f, f2: f * rand(0.4, 0.7), glide: 0.02, a: 0.001, pk: 0.22, d: 0.025 }; });
    campanitas(v, { lista: descargas, type: 'square', filtro: { type: 'highpass', f: 500 }, carriles: 2, spread: 0.15, pan });
    granos(v, { n: 10, dur: 0.3, f1: 2000, f2: 8000, peak: 0.35, pan, spread: 0.2 });
    return v.t + 0.4;
  } },

  // Láser: "¡piuuu!" clásico con golpe sub
  laser: { gain: 0.85, max: 3, gap: 0.05, fn(v, o) {
    const pan = o.pan, k = rand(0.95, 1.05);
    tone(v, { f: 2400 * k, f2: 260 * k, glide: 0.22, a: 0.002, d: 0.25, peak: 0.32, type: 'square', filters: [{ type: 'lowpass', f: 5000 }], pan, rev: 0.3 });
    tone(v, { f: 1200 * k, f2: 180 * k, glide: 0.2, a: 0.002, d: 0.22, peak: 0.3, type: 'sawtooth', filters: [{ type: 'lowpass', f: 3500 }], pan });
    tone(v, { f: 4800 * k, f2: 900 * k, glide: 0.1, a: 0.001, d: 0.1, peak: 0.08, pan });
    tone(v, { f: 110, f2: 45, glide: 0.12, a: 0.002, d: 0.18, peak: 0.6, pan }); // "thoom"
    return v.t + 0.45;
  } },

  // Bola de plasma: descarga gorda que ondula
  plasma: { gain: 0.7, max: 3, gap: 0.05, fn(v, o) {
    const pan = o.pan;
    tone(v, { f: 900, f2: 120, glide: 0.35, a: 0.002, d: 0.45, peak: 0.35, type: 'sawtooth', vib: [16, 250, 0], filters: [{ type: 'lowpass', f: 2500, f2: 500, glide: 0.4, Q: 6 }], pan, rev: 0.4 });
    tone(v, { f: 90, f2: 40, glide: 0.3, a: 0.003, d: 0.4, peak: 0.9, pan });
    burst(v, { kind: 'pink', a: 0.002, d: 0.25, peak: 0.6, filters: [{ type: 'bandpass', f: 1500, f2: 400, glide: 0.25, Q: 2 }, { shaper: 3 }], pan, rev: 0.3 });
    tone(v, { f: 3000, f2: 6000, glide: 0.2, a: 0.01, d: 0.2, peak: 0.07, vib: [24, 200, 0], pan, rev: 0.4 }); // chisporroteo agudo
    return v.t + 0.7;
  } },

  // Onda sónica (altavoz): "WUB" de subgrave con chasquido de parlante
  onda_sonica: { gain: 0.5, max: 2, gap: 0.1, fn(v, o) {
    const pan = o.pan;
    burst(v, { kind: 'white', a: 0.0005, d: 0.02, peak: 0.5, filters: [{ type: 'lowpass', f: 4000 }, { shaper: 3 }], pan });
    tone(v, { f: 80, f2: 40, glide: 0.35, a: 0.004, d: 0.45, peak: 1.0, pan });
    tone(v, { f: 55, f2: 38, glide: 0.4, a: 0.005, d: 0.45, peak: 0.6, type: 'sawtooth', filters: [{ type: 'lowpass', f: 180, f2: 1400, glide: 0.08, Q: 8 }, { shaper: 2 }], pan });
    tone(v, { t0: 0.12, f: 55, f2: 38, glide: 0.3, a: 0.005, d: 0.3, peak: 0.4, type: 'sawtooth', filters: [{ type: 'lowpass', f: 200, f2: 1100, glide: 0.08, Q: 8 }], pan });
    return v.t + 0.6;
  } },

  // Acople del amplificador: chillido de realimentación + golpe de bafle
  acople: { gain: 0.8, max: 2, gap: 0.2, fn(v, o) {
    const pan = o.pan;
    tone(v, { f: 90, f2: 45, glide: 0.2, a: 0.003, d: 0.35, peak: 0.9, pan });
    burst(v, { kind: 'brown', a: 0.002, d: 0.25, peak: 0.7, filters: [{ type: 'lowpass', f: 700 }, { shaper: 3 }], pan, rev: 0.3 });
    const f = rand(1900, 2300);
    tone(v, { t0: 0.02, f, f2: f * 1.12, glide: 0.5, a: 0.18, hold: 0.15, d: 0.2, peak: 0.13, vib: [6, 25, 0.1], filters: [{ shaper: 2 }], pan, rev: 0.4 });
    tone(v, { t0: 0.05, f: f * 1.5, f2: f * 1.62, glide: 0.4, a: 0.2, hold: 0.05, d: 0.15, peak: 0.05, pan });
    return v.t + 0.65;
  } },

  // ---------------- Cuerpo a cuerpo ----------------
  // Puñetazo: "¡paf!" seco con barrido de aire
  puno: { gain: 0.95, max: 4, gap: 0.05, fn(v, o) {
    const pan = o.pan, k = rand(0.85, 1.15);
    zumbido(v, { a: 0.02, d: 0.03, f: 800 * k, f2: 1800 * k, Q: 2, peak: 0.2, pan, rev: 0 });
    const t0 = 0.04;
    burst(v, { t0, kind: 'pink', a: 0.001, d: 0.05, peak: 0.9, filters: [{ type: 'lowpass', f: 2400 * k, f2: 400, glide: 0.04 }, { shaper: 3 }], pan });
    burst(v, { t0, kind: 'white', a: 0.0005, d: 0.01, peak: 0.45, filters: [{ type: 'bandpass', f: 3000, Q: 1 }], pan });
    tone(v, { t0, f: 160 * k, f2: 60, glide: 0.06, a: 0.001, d: 0.08, peak: 0.7, pan });
    return v.t + 0.2;
  } },

  // Espadazo: tajo silbante + filo de acero que suena
  // (silbido corto y golpe enseguida; el anillo del filo es breve para no cansar cuando pega seguido)
  espadazo: { gain: 1.3, max: 3, gap: 0.06, fn(v, o) {
    const pan = o.pan, k = rand(0.92, 1.08);
    zumbido(v, { a: 0.02, d: 0.03, f: 1200 * k, f2: 4500 * k, Q: 3, peak: 0.45, pan, rev: 0.1 });
    const t0 = 0.035;
    metal(v, { t0, f: 1250 * k, d: 0.18, peak: 0.14, bend: 0.99, ratios: [1, 2.32, 3.1, 4.6], pan, rev: 0.3 });
    burst(v, { t0, kind: 'pink', a: 0.001, d: 0.04, peak: 0.55, filters: [{ type: 'lowpass', f: 2000 }], pan });
    tone(v, { t0, f: 180, f2: 80, glide: 0.05, a: 0.001, d: 0.07, peak: 0.4, pan });
    return v.t + 0.32;
  } },

  // Pico contra hielo: "¡tchink!" metálico + esquirlas
  pico: { gain: 1.05, max: 3, gap: 0.06, fn(v, o) {
    const pan = o.pan, k = rand(0.92, 1.08);
    zumbido(v, { a: 0.015, d: 0.02, f: 700 * k, f2: 1600 * k, Q: 2, peak: 0.2, pan, rev: 0 });
    const t0 = 0.035;
    metal(v, { t0, f: 1850 * k, d: 0.22, peak: 0.25, ratios: [1, 1.41, 2.53, 3.2], pan, rev: 0.25 });
    burst(v, { t0, kind: 'white', a: 0.0005, d: 0.04, peak: 0.6, filters: [{ type: 'bandpass', f: 2600, Q: 1.2 }, { shaper: 3 }], pan });
    tone(v, { t0, f: 220, f2: 100, glide: 0.04, a: 0.001, d: 0.06, peak: 0.45, pan });
    granos(v, { n: 8, t0: t0 + 0.01, dur: 0.15, f1: 3000, f2: 8000, peak: 0.22, pan, spread: 0.25 });
    return v.t + 0.4;
  } },

  // Estocada de pica: empuje rápido "fsht-tok"
  estocada: { gain: 1.2, max: 3, gap: 0.06, fn(v, o) {
    const pan = o.pan, k = rand(0.92, 1.08);
    zumbido(v, { a: 0.01, d: 0.03, f: 2500 * k, f2: 900 * k, Q: 2.5, peak: 0.4, pan, rev: 0.05 });
    const t0 = 0.035;
    burst(v, { t0, kind: 'pink', a: 0.001, d: 0.04, peak: 0.8, filters: [{ type: 'bandpass', f: 900 * k, Q: 2 }], pan }); // tok de madera
    tone(v, { t0, f: 320 * k, f2: 180, glide: 0.04, a: 0.001, d: 0.06, peak: 0.45, type: 'triangle', pan });
    tone(v, { t0, f: 140, f2: 70, glide: 0.05, a: 0.001, d: 0.08, peak: 0.45, pan });
    return v.t + 0.3;
  } },

  // ---------------- Efectos propios de soldados que antes tomaban prestado otro ----------------
  // Llave inglesa del roadie: "clanc-clanc" de chapa, con más ruido que tono (no es una campana)
  llave: { gain: 1.0, max: 3, gap: 0.05, fn(v, o) {
    const pan = o.pan, k = rand(0.92, 1.08);
    const golpes = [{ t: 0, pk: 0.7 }, { t: rand(0.08, 0.1), pk: 0.4 }];
    granos(v, { lista: golpes.map((g) => ({ t: g.t, f: 1700 * k, pk: g.pk, d: 0.07 })), Q: 1.3, pan, spread: 0 });
    granos(v, { lista: golpes.map((g) => ({ t: g.t, f: 3600 * k, pk: g.pk * 0.4, d: 0.025 })), Q: 2, pan, spread: 0 });
    campanitas(v, { lista: golpes.map((g) => ({ t: g.t, f: 410 * k, pk: g.pk * 0.35, d: 0.09 })), partials: [[1, 1], [2.71, 0.5]], type: 'triangle', pan });
    tone(v, { f: 170 * k, f2: 90, glide: 0.05, a: 0.001, d: 0.07, peak: 0.6, pan });
    return v.t + 0.3;
  } },

  // Estrella ninja: disparo de pistola un poco más agudo, sin corredera, y un "tiing" de metal
  estrella: { gain: 0.66, max: 5, gap: 0.03, fn(v, o) {
    const pan = o.pan;
    const e = gunshot({ ...v, p: v.p * 1.25 }, { size: 0.9, bright: 0.85, tail: 0.9, pan });
    ping(v, { t0: 0.02, f: 2400, d: 0.3, peak: 0.1, partials: [[1, 1, 1], [1.5, 0.35, 0.6]], pan, rev: 0.3 });
    return Math.max(e, v.t + 0.35);
  } },

  // Tirador triple: tres estampidos pegados (25 ms) sin corredera
  triple: { gain: 0.6, max: 4, gap: 0.05, fn(v, o) {
    const pan = o.pan;
    const e = gunshot(v, { size: 1, bright: 1, tail: 1.2, pan });
    const ts = [0.025, 0.05];
    granos(v, { lista: ts.map((t, i) => ({ t, f: 2400 * (1 + i * 0.08), pk: 0.75 - i * 0.1, d: 0.04 })), Q: 1.2, pan, spread: 0 });
    campanitas(v, { lista: ts.map((t, i) => ({ t, f: 170, f2: 48, glide: 0.08, a: 0.001, pk: 0.8 - i * 0.1, d: 0.1 })), pan });
    return e;
  } },

  // Faro: "fwoom" del foco que se enciende + sirena grave
  faro: { gain: 0.9, max: 2, gap: 0.3, fn(v, o) {
    const pan = o.pan;
    burst(v, { kind: 'pink', a: 0.06, d: 0.45, peak: 0.6, filters: [{ type: 'bandpass', f: 300, f2: 1400, glide: 0.25, Q: 1.2 }], pan, rev: 0.4 });
    tone(v, { f: 90, f2: 55, glide: 0.3, a: 0.01, d: 0.35, peak: 0.6, pan });
    tone(v, { t0: 0.05, f: 150, f2: 200, glide: 0.3, a: 0.08, hold: 0.15, d: 0.3, peak: 0.25, type: 'sawtooth', filters: [{ type: 'lowpass', f: 800 }], pan, rev: 0.3 });
    tone(v, { t0: 0.08, f: 1250, a: 0.05, d: 0.45, peak: 0.04, type: 'triangle', vib: [6, 20], pan, rev: 0.5 }); // destello
    return v.t + 0.65;
  } },

  // Red de pesca: la red cae ("fwip"), chapuzón y 2-3 burbujas
  red_agua: { gain: 1.3, max: 2, gap: 0.2, fn(v, o) {
    const pan = o.pan;
    burst(v, { kind: 'white', a: 0.01, d: 0.08, peak: 0.3, filters: [{ type: 'bandpass', f: 900, f2: 1800, glide: 0.08, Q: 2 }], pan });
    tone(v, { t0: 0.06, f: 260, f2: 90, glide: 0.08, a: 0.002, d: 0.1, peak: 0.5, pan });
    burst(v, { t0: 0.06, kind: 'white', a: 0.003, d: 0.28, peak: 0.5, filters: [{ type: 'bandpass', f: 1800, f2: 900, glide: 0.25, Q: 1.2 }], pan, rev: 0.3 });
    const n = Math.random() < 0.5 ? 2 : 3;
    campanitas(v, { lista: Array.from({ length: n }, (_, i) => { const f = rand(350, 650); return { t: 0.3 + i * rand(0.09, 0.14), f, f2: f * 2.4, glide: 0.05, a: 0.003, pk: 0.16, d: 0.06 }; }), pan, rev: 0.25 });
    return v.t + 0.75;
  } },

  // Trampolín: resorte "boooing" que sube y vibra
  boing: { gain: 1.0, max: 2, gap: 0.15, fn(v, o) {
    const pan = o.pan;
    tone(v, { f: 70, f2: 45, glide: 0.08, a: 0.002, d: 0.1, peak: 0.6, pan }); // golpe de la lona
    tone(v, { f: 160, f2: 480, glide: 0.4, a: 0.004, d: 0.5, peak: 0.4, type: 'triangle', vib: [13, 110], pan, rev: 0.2 });
    tone(v, { f: 320, f2: 960, glide: 0.4, a: 0.004, d: 0.35, peak: 0.1, vib: [13, 110], pan });
    burst(v, { kind: 'white', a: 0.001, d: 0.02, peak: 0.2, filters: [{ type: 'bandpass', f: 1500, Q: 2 }], pan }); // chasquido del resorte
    return v.t + 0.6;
  } },

  // Aturdidor: "¡pop!" y pajaritos de mareo que dan vueltas
  mareo: { gain: 1.2, max: 2, gap: 0.2, fn(v, o) {
    const pan = o.pan;
    tone(v, { f: 750, f2: 220, glide: 0.04, a: 0.001, d: 0.07, peak: 0.55, pan });
    burst(v, { kind: 'pink', a: 0.001, d: 0.05, peak: 0.5, filters: [{ type: 'bandpass', f: 1300, Q: 1.2 }], pan });
    tone(v, { t0: 0.01, f: 150, f2: 80, glide: 0.06, a: 0.001, d: 0.09, peak: 0.45, pan });
    const pajaritos = Array.from({ length: 5 }, (_, i) => { const f = rand(2200, 2800); return { t: 0.15 + i * 0.13, f, f2: f * 1.3, glide: 0.05, a: 0.005, pk: 0.08, d: 0.07 }; });
    campanitas(v, { lista: pajaritos, carriles: 2, spread: 0.7, pan, rev: 0.35 });
    return v.t + 0.9;
  } },

  // Ventilador: soplido con las aspas modulando a 18 Hz y un motorcito
  ventilador: { gain: 0.9, max: 1, gap: 0.5, fn(v, o) {
    const { ctx } = v, pan = o.pan, T = v.t, dur = 1.8, end = T + dur;
    const src = noiseSrc(v, 'pink', T, end + 0.05);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.9;
    bp.frequency.setValueAtTime(500 * v.p, T); bp.frequency.linearRampToValueAtTime(1100 * v.p, T + 0.4);
    const am = ctx.createGain(); am.gain.value = 0.6;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lg.gain.value = 0.4;
    lfo.frequency.setValueAtTime(8, T); lfo.frequency.linearRampToValueAtTime(18, T + 0.45);
    lfo.connect(lg); lg.connect(am.gain); lfo.start(T); lfo.stop(end + 0.05);
    const eg = ctx.createGain(); env(eg.gain, T, 0.35, 0.55, 0.5, dur - 0.85);
    src.connect(bp); bp.connect(am); am.connect(eg); connectOut(v, eg, { pan, rev: 0.2 });
    tone(v, { f: 95, f2: 120, glide: 0.4, a: 0.3, hold: dur - 0.8, d: 0.5, peak: 0.12, type: 'triangle', pan }); // motorcito
    return end;
  } },

  // Avalancha: retumbe grave que rueda y crece + nieve que cruje
  avalancha: { gain: 0.85, max: 1, gap: 0.5, fn(v, o) {
    const { ctx } = v, pan = o.pan, T = v.t, dur = 1.6, end = T + dur;
    const src = noiseSrc(v, 'brown', T, end + 0.05);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1;
    lp.frequency.setValueAtTime(180 * v.p, T); lp.frequency.linearRampToValueAtTime(420 * v.p, end);
    const am = ctx.createGain(); am.gain.value = 0.7;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lg.gain.value = 0.3;
    lfo.frequency.setValueAtTime(4, T); lfo.frequency.linearRampToValueAtTime(7, end);
    lfo.connect(lg); lg.connect(am.gain); lfo.start(T); lfo.stop(end + 0.05);
    const eg = ctx.createGain(); env(eg.gain, T, 0.25, 1.0, 0.6, dur - 0.85);
    src.connect(lp); lp.connect(am); am.connect(eg); connectOut(v, eg, { pan, rev: 0.3 });
    tone(v, { f: 55, f2: 42, glide: dur, a: 0.2, hold: dur - 0.7, d: 0.5, peak: 0.5, pan });
    granos(v, { n: 18, t0: 0.1, dur: dur - 0.3, f1: 1500, f2: 3500, peak: 0.22, d: [0.01, 0.03], kind: 'pink', Q: 1.5, pan, spread: 0.3 });
    return end;
  } },

  // Quitanieves: motor diésel que arranca y acelera
  quitanieves: { gain: 0.8, max: 1, gap: 0.5, fn(v, o) {
    const pan = o.pan, dur = 1.2, golpes = [];
    for (let t = 0, r = 9; t < dur; t += 1 / r, r = Math.min(16, r + 0.8)) golpes.push({ t, f: 420, a: 0.004, pk: 0.75 * Math.min(1, (dur - t) / 0.3 + 0.05), d: 0.06 });
    granos(v, { lista: golpes, kind: 'brown', tipo: 'lowpass', Q: 1.5, pan, spread: 0 }); // traqueteo
    tone(v, { f: 42, f2: 68, glide: 0.8, a: 0.05, hold: dur - 0.35, d: 0.3, peak: 0.25, type: 'square', filters: [{ type: 'lowpass', f: 320 }], pan });
    burst(v, { t0: 0.1, kind: 'pink', a: 0.04, d: 0.4, peak: 0.12, filters: [{ type: 'bandpass', f: 1800, Q: 1 }], pan }); // escape
    return v.t + dur + 0.1;
  } },

  // Corneta medieval: floreo de tres notas (suena cada tanto, no en cada nota)
  corneta_floreo: { gain: 0.9, max: 1, gap: 0.5, fn(v, o) {
    const pan = o.pan;
    let e = v.t;
    for (const [m, t0, dur] of [[74, 0, 0.09], [79, 0.1, 0.09], [83, 0.2, 0.32]]) {
      e = Math.max(e, brass(v, { t0, f: midiHz(m), dur, peak: 0.28, bright: 5, scoop: -40, a: 0.012, r: 0.06, pan, rev: 0.25 }));
    }
    return e + 0.1;
  } },

  // Señuelo: "¡eh-eh!" de muñeco, voz finita en banda de 800-3000 Hz
  senuelo_grito: { gain: 1.3, max: 2, gap: 0.4, fn(v, o) {
    const b = v.ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 1550; b.Q.value = 0.75;
    connectOut(v, b, { pan: o.pan, rev: 0.2 });
    const f = rand(260, 300);
    const f0 = [[0, f], [0.05, f * 1.35], [0.16, f * 1.2], [0.22, f * 1.1], [0.27, f * 1.5], [0.5, f * 1.15]];
    const vowels = [[0, 'e'], [0.16, 'e'], [0.24, 'a'], [0.36, 'i'], [0.5, 'i']];
    const amp = [[0.12, 0.9], [0.18, 0.05], [0.23, 0.05], [0.26, 1], [0.42, 0.8]];
    return voice(v, { dur: 0.5, f0, vowels, amp, fry: 0.1, dist: 1.5, breath: 0.06, hAttack: 0.4, formantScale: 1.25, a: 0.01, r: 0.08,
      peak: 0.6, vib: [7, 30], jitter: 15, dest: b }) + 0.05;
  } },
};

/**
 * id de soldado → { sfx, pitch?, volume?, silbido? } para su disparo/ataque.
 * volume por defecto 0.8 (como la pistola); el juego agrega una variación leve de tono.
 * silbido: false → los lanzadores no agregan el silbido de mortero.
 * Sin entrada: el sonido genérico que use cada comportamiento (normalmente 'pistola').
 */
export const SONIDO_SOLDADO = {
  // Tiradores con bala
  pistolero: { sfx: 'pistola' },
  doble_gatillo: { sfx: 'pistola', pitch: 1.08, volume: 0.7 },
  ametrallador: { sfx: 'ametralladora', volume: 0.6 },
  francotirador: { sfx: 'francotirador' },
  tirador_triple: { sfx: 'triple', volume: 0.8 },
  cadete: { sfx: 'juguete', volume: 0.7 },
  espalda: { sfx: 'pistola', pitch: 0.92 },
  escuadra: { sfx: 'pistola', pitch: 1.15, volume: 0.75 },
  bunker_tirador: { sfx: 'pistola', pitch: 0.82, volume: 0.85 },
  escopetero: { sfx: 'escopeta' },
  bengalero: { sfx: 'bengala' },
  arponero: { sfx: 'arpon' },
  manguera: { sfx: 'chorro_agua', volume: 0.6 },
  bola_nieve: { sfx: 'bola_nieve' },
  carambano: { sfx: 'carambano' },
  ballestero: { sfx: 'ballesta' },
  alquimista: { sfx: 'frasco' },
  guitarrista: { sfx: 'guitarra' },
  confeti: { sfx: 'confeti' },
  estrella: { sfx: 'estrella', volume: 0.7 },
  bazuca: { sfx: 'hielo' },
  bumeran: { sfx: 'bumeran' },
  // Lanzadores (parábola)
  mortero: { sfx: 'mortero_salida', volume: 1 },
  artilleria: { sfx: 'canonazo' },
  pegamento: { sfx: 'pegamento', silbido: false },
  brea: { sfx: 'pegamento', pitch: 0.7, silbido: false },
  ancla: { sfx: 'lanzamiento', pitch: 0.75, silbido: false },
  pimentero: { sfx: 'lanzamiento', pitch: 1.2, silbido: false },
  canon_nieve: { sfx: 'bola_nieve', pitch: 0.6, volume: 1, silbido: false },
  catapulta: { sfx: 'catapulta', silbido: false },
  bajista: { sfx: 'guitarra', pitch: 0.5, silbido: false },
  canon: { sfx: 'canonazo', pitch: 0.85 },
  // Cuerpo a cuerpo
  boxeador: { sfx: 'puno', volume: 0.75 },
  rompehielos: { sfx: 'pico', volume: 0.7 },
  piquero: { sfx: 'estocada', volume: 0.7 },
  caballero: { sfx: 'espadazo', volume: 0.7 },
  roadie: { sfx: 'llave' },
  // Fuego y energía
  lanzallamas: { sfx: 'lanzallamas' },
  aceite: { sfx: 'aceite' },
  electricista: { sfx: 'electrico' },
  laser: { sfx: 'laser' },
  lupa: { sfx: 'laser', pitch: 0.55, volume: 0.9 },
  plasma: { sfx: 'plasma' },
  // Música
  sonico: { sfx: 'onda_sonica' },
  baterista: { sfx: 'tambores' },
  amplificador: { sfx: 'acople' },
  opera: { sfx: 'soprano' },
  dj: { sfx: 'scratch' },
};

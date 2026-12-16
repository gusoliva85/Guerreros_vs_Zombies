// Zombi Groupie: fan zombi desesperada por un autógrafo. Remera negra gigante de la banda "LOS PODRIDOS",
// falda escocesa rota, medias de red rotas, coletas desparejas con gomitas, pestañas, labios pintados y
// una libreta de autógrafos en alto (mano del lado cámara) con un lápiz en la otra mano.
//  · walk: carrera desesperada (rápida, brazos agitando la libreta, coletas al viento).
import * as THREE from 'three';
import { toon, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, smooth, rng, raggedTube } from './_base.js';
import { tube } from './_extra.js';

function teeTex() {
  return paintedTexture('zGroupieTee', 256, (g, S) => {
    const R = rng(191);
    g.fillStyle = '#232027'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(255,255,255,${0.05 * R()})`; g.fillRect(R() * S, R() * S, 3, 2); }
    // logo de la banda en el pecho (+X = u 0.25) y el nombre
    const cx = S * 0.25, cy = S * 0.42;
    g.fillStyle = '#e8e2c8'; g.beginPath(); g.ellipse(cx, cy, 30, 34, 0, 0, 7); g.fill();
    g.fillStyle = '#232027'; g.beginPath(); g.ellipse(cx - 11, cy - 4, 9, 11, 0, 0, 7); g.ellipse(cx + 12, cy - 2, 6, 7, 0, 0, 7); g.fill();
    g.fillRect(cx - 12, cy + 16, 24, 5);
    // rayos del logo
    g.fillStyle = '#ff3a7a'; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(cx + k * 34, cy - 30); g.lineTo(cx + k * 48, cy - 8); g.lineTo(cx + k * 38, cy - 8); g.lineTo(cx + k * 50, cy + 18); g.lineTo(cx + k * 30, cy - 12); g.lineTo(cx + k * 40, cy - 12); g.fill(); }
    g.fillStyle = '#ff3a7a'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center';
    g.fillText('LOS PODRIDOS', cx + 4, cy + 62); g.fillText('LOS PODRIDOS', S * 0.75, S * 0.42);
    g.fillStyle = '#e8e2c8'; g.font = 'bold 13px sans-serif'; g.fillText('GIRA MUNDIAL', cx + 4, cy + 80);
    for (let i = 0; i < 5; i++) { const x = R() * S, y = R() * S, r = 10 + R() * 18; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(90,140,80,0.35)'); q.addColorStop(1, 'rgba(90,140,80,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  });
}
function plaidTex() {
  return paintedTexture('zGroupiePlaid', 128, (g, S) => {
    g.fillStyle = '#c8306a'; g.fillRect(0, 0, S, S);
    g.fillStyle = 'rgba(30,20,40,0.45)'; for (let i = 0; i < S; i += 32) { g.fillRect(i, 0, 12, S); g.fillRect(0, i, S, 12); }
    g.fillStyle = 'rgba(255,230,120,0.6)'; for (let i = 20; i < S; i += 32) { g.fillRect(i, 0, 2, S); g.fillRect(0, i, S, 2); }
  }, { repeat: true });
}
function netTex() {
  return paintedTexture('zGroupieNet', 128, (g, S) => {
    g.fillStyle = '#8eb59e'; g.fillRect(0, 0, S, S);
    g.strokeStyle = '#1e1a20'; g.lineWidth = 2;
    for (let i = -S; i < S * 2; i += 12) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + S, S); g.stroke(); g.beginPath(); g.moveTo(i, 0); g.lineTo(i - S, S); g.stroke(); }
    g.fillStyle = '#8eb59e'; g.beginPath(); g.ellipse(S * 0.6, S * 0.5, 18, 26, 0.3, 0, 7); g.fill(); // carrera en la media
  }, { repeat: true });
}

export function build(opts = {}) {
  const run = (dt, S, B) => {
    const p = B.base();
    S.walkPh = (S.walkPh + dt / 0.46) % 1;
    const w = S.walkPh * Math.PI * 2, s = Math.sin(w);
    p.spineZ = -0.3 + 0.05 * Math.sin(2 * w); p.chestZ = -0.05; p.spineY = -0.15 * s;
    p.headZ = 0.55 + 0.06 * Math.sin(2 * w); p.headX = 0.08 * s; p.jaw = 0.5 + 0.15 * Math.sin(2 * w); // "¡¡FIRMAMEEE!!"
    p.lHip = 0.8 * s + 0.1; p.lKnee = -Math.max(0, Math.sin(w + 1.0)) * 1.4 - 0.1; p.lFoot = -(p.lHip + p.lKnee) * 0.5;
    p.rHip = -0.8 * s + 0.1; p.rKnee = -Math.max(0, Math.sin(w + Math.PI + 1.0)) * 1.4 - 0.1; p.rFoot = -(p.rHip + p.rKnee) * 0.5;
    p.hipsY = -0.03 + 0.05 * Math.abs(Math.cos(w)); p.fallX = 0.05 * s;
    // libreta en alto (derecha) agitándose; la izquierda con el lápiz, brazos de molino
    p.lShZ = 2.7 + 0.15 * Math.sin(w * 2); p.lShY = 0.2; p.lShX = -0.3; p.lElb = 0.3 + 0.2 * Math.sin(w * 2); p.lWr = 0.4;
    p.rShZ = 1.4 + 1.0 * Math.sin(w); p.rShY = -0.3; p.rElb = 0.6; p.rWr = 0.3 * Math.sin(w * 2);
    return p;
  };
  const z = createZombie({
    seed: 99, hair: false, bandaid: false, stubble: false, hunch: 0.5, gait: 'drag', walkPeriod: 1.1, faceTurn: 0.4,
    armPose: [1.5, 1.4], browSlant: [-0.55, 0.65], smallLid: 0.0, bigLid: 0, eyeScale: 1.12, bareShin: false, skin: '#a3c6b2', bodyWidth: 0.88, headScale: 1.02,
    uniform: ['#232027', '#232027', '#232027', '#232027'], pants: '#8eb59e',
    actions: { walk: { pose: run, blend: 0.15 } },
    poseMod: (p, S) => { if (S.action !== 'walk' && S.action !== 'die') { p.lShZ = Math.max(p.lShZ, 2.3); p.lShX = -0.3; p.lElb = 0.4; } },
    ...opts,
  });
  const { skull, rig, arms, legs, chest, mats } = z;
  mats.jacket.map = teeTex(); mats.jacket.needsUpdate = true;
  mats.jacketPlain.color.set(0x232027);
  mats.pants.map = netTex(); mats.pants.needsUpdate = true; mats.pants.map.repeat.set(2, 2);
  mats.boot.color.set(0xc8306a); mats.sole.color.set(0xf2f2f2);
  // fuera hombreras/chapas militares: es civil
  rig.root.traverse((o) => { if (o.isMesh && (o.material === mats.patchA || o.material === mats.patchB)) o.visible = false; });

  // falda escocesa rota
  const mSkirt = toon(0xffffff, { map: plaidTex(), rimStrength: 0.3 });
  mesh(raggedTube(0.215, 0.28, 0.17, 20, 51, 0.04), mSkirt, rig.hips, [0, -0.06, 0], null, [1, 1, 0.9]).material.side = THREE.DoubleSide;

  // pelo: casquete con flequillo + dos coletas desparejas con gomitas
  const mHair = toon(0x8a3ac8, { rimStrength: 0.35 });
  const mBand = toon(0x7cff3a, { rimStrength: 0.3 });
  mesh(new THREE.SphereGeometry(0.248, 22, 12, Math.PI + 0.7, Math.PI * 2 - 1.4, 0, Math.PI * 0.62), mHair, skull, [-0.01, 0.01, 0], null, [1.02, 1.08, 1.03]).material.side = THREE.DoubleSide;
  mesh(merge([xform(new THREE.CapsuleGeometry(0.04, 0.1, 4, 8), [0.18, 0.18, -0.08], [0.3, 0, 0.9]), xform(new THREE.CapsuleGeometry(0.04, 0.12, 4, 8), [0.2, 0.17, 0.03], [-0.1, 0, 1.0]), xform(new THREE.CapsuleGeometry(0.035, 0.09, 4, 8), [0.17, 0.19, 0.11], [-0.4, 0, 0.9])]), mHair, skull).userData.outlineThickness = 0.008;
  const tails = [];
  for (const [sz, len] of [[-1, 0.34], [1, 0.24]]) {
    const pg = group(skull, [-0.08, 0.12, sz * 0.22], [sz * -0.9, 0, 0.4]);
    mesh(new THREE.TorusGeometry(0.03, 0.013, 6, 12), mBand, pg, [0, 0.0, 0], [Math.PI / 2, 0, 0]);
    mesh(tube([[0, 0, 0], [-0.02, 0.06, 0], [-0.05, len * 0.6, 0], [-0.04, len, 0]], 0.055, 10, 8), mHair, pg).userData.outlineThickness = 0.008;
    tails.push({ pg, sz });
  }
  // pestañas sobre el ojo grande y labios pintados
  const eb = rig.eyes[0];
  mesh(merge([-0.4, 0, 0.4].map((a) => xform(roundedBox(0.008, 0.045, 0.006, 0.002, 1), [Math.sin(a) * 0.08, 0.1, 0.02], [0, 0, -a * 1.2]))), mats.pupil, eb.inner).userData.noOutline = true;
  mesh(new THREE.TorusGeometry(0.075, 0.016, 6, 16, Math.PI), toon(0xff3a7a), skull, [0.2, -0.075, 0], [Math.PI / 2, 0.15, Math.PI / 2]).userData.noOutline = true;
  // libreta de autógrafos (derecha) y lápiz (izquierda)
  const book = group(arms.L.wrist, [0.0, -0.08, 0]);
  mesh(roundedBox(0.03, 0.18, 0.13, 0.01, 2), toon(0xff7ac8, { rimStrength: 0.4 }), book, [0.0, -0.05, 0]).userData.outlineThickness = 0.007;
  mesh(roundedBox(0.032, 0.16, 0.11, 0.004, 1), toon(0xf8f4e8), book, [0.003, -0.05, 0]);
  mesh(merge([0, 1, 2, 3].map((i) => xform(new THREE.TorusGeometry(0.01, 0.003, 4, 8), [0.0, 0.035, -0.045 + i * 0.03], [0, Math.PI / 2, 0]))), toon(0xc9cfd3), book).userData.noOutline = true;
  const pencil = group(arms.R.wrist, [0.0, -0.06, 0]);
  mesh(merge([xform(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6), [0, 0, 0], [Math.PI / 2, 0, 0]), xform(new THREE.ConeGeometry(0.008, 0.02, 6), [0, 0, 0.07], [Math.PI / 2, 0, 0])]), toon(0xe8c23a), pencil).userData.outlineThickness = 0.004;

  z.onUpdate((dt, p, S) => {
    const t = S.time, fast = S.action === 'walk' ? 1 : 0.3;
    tails.forEach((o, i) => { o.pg.rotation.set(o.sz * -0.9 + 0.25 * Math.sin(t * 14 + i) * fast, 0, 0.4 + 0.6 * fast + 0.2 * Math.sin(t * 11 + i)); });
    book.rotation.set(0.4 * Math.sin(t * 13) * fast, 0, 0.2);
  });
  return z.finish();
}

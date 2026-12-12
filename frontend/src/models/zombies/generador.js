// Zombi Generador de Escudo: técnico zombi con una mochila-generador casera (bobinas de cobre que chisporrotean
// en cian, manómetro, franjas de peligro), antena telescópica con un orbe de energía dentro de una burbuja
// y un mando con botón rojo atado con cable. Gafas de soldador en la frente.
//  · summon (~1 s): aprieta el botón, la antena se estira, el orbe late y suelta una onda-burbuja cian;
//    al zombi se le erizan los pelos y le tiemblan los ojos.   · walk, eat, die, hurt, idle.
import * as THREE from 'three';
import { toon, glow, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, smooth } from './_base.js';
import { strip, plateTex, tube } from './_z56.js';

const SUMMON = 1.0;
const CYAN = 0x6ff4ff;

export function build(opts = {}) {
  const summonPose = (dt, S, B) => {
    const p = B.idle(dt), u = S.at / SUMMON;
    const press = smooth(0, 0.15, u) * (1 - smooth(0.85, 1, u));
    const zap = u > 0.2 && u < 0.85 ? 1 : 0;
    const buzz = zap * Math.sin(S.time * 70) * 0.04;
    p.rShZ = 1.2 + 0.9 * press; p.rShY = -0.3; p.rElb = 0.9 * press; p.rWr = -0.2;      // mando en alto
    p.lShZ = 0.6 + 1.6 * press; p.lShY = 0.6; p.lElb = 0.2; p.lWr = 0.6;                 // mano abierta, chisporroteo
    p.spineZ = -0.05 + 0.1 * press + buzz; p.headZ = 0.05 + buzz * 2; p.headX = buzz * 3;
    p.jaw = 0.15 + 0.55 * zap; p.sq = 1 + 0.05 * zap * Math.sin(S.time * 45);
    p.lKnee = -0.15 - 0.1 * zap; p.rKnee = -0.15 - 0.1 * zap; p.hipsY = -0.02 - 0.02 * zap;
    return p;
  };
  const z = createZombie({
    seed: 43, hair: true, bandaid: false, hunch: 1.0, gait: 'drag', walkPeriod: 1.35, faceTurn: 0.36,
    armPose: [1.55, 1.0], browSlant: [0.45, -0.35], eyeScale: 1.04,
    uniform: ['#56606e', '#4a5360', '#6a7482', '#3f4753'], pants: '#3d4450', skin: '#8cb8a2',
    poseMod: (p, S) => { if (S.action === 'walk' || S.action === 'idle' || S.action === 'eat') { p.rShZ = S.action === 'eat' ? 0.9 : 0.8; p.rShY = -0.25; p.rElb = 0.9; p.rWr = 0.1; } },
    actions: { summon: { pose: summonPose, dur: SUMMON, next: 'walk', blend: 0.12 } },
    ...opts,
  });
  const { rig, skull, chest, arms, mats } = z;
  strip(z, { tag: true, chain: true, buttons: true, epaulettes: true, lace: true, patches: true });

  const mPack = toon(0xffffff, { map: plateTex('gen', '#c9cbc4', { panel: [[0.04, 0.04, 0.92, 0.92], [0.12, 0.5, 0.5, 0.34]], rivets: [0.08, 0.92], hazard: [[0.2, 0.1]], rust: 5, seed: 12, text: [{ s: '⚡ 9kV', x: 0.62, y: 0.42, size: 34, color: '#26303c' }] }), rim: 0xe8ffff, rimStrength: 0.35 });
  const mCopper = toon(0xd27a3a, { rim: 0xffd0a0, rimStrength: 0.5 });
  const mDark = toon(0x262a30, { rimStrength: 0.3 });
  const mSteel = toon(0xaeb7bc, { rim: 0xffffff, rimStrength: 0.5 });
  const mRed = toon(0xe0302a, { emissive: 0x801010, emissiveIntensity: 0.6 });
  const mGauge = toon(0xf2eedc);
  const gCore = glow(CYAN, 2.4);
  const gCoil = glow(CYAN, 1.6, { transparent: true, opacity: 0.85 });
  const gBubble = glow(CYAN, 1.4, { transparent: true, opacity: 0.22, additive: true, depthWrite: false });
  const gWave = glow(CYAN, 1.6, { transparent: true, opacity: 0.0, additive: true, depthWrite: false });

  // ---------- mochila generador
  const pack = group(chest, [-0.29, -0.06, 0], [0, 0, -0.1]);
  mesh(roundedBox(0.2, 0.36, 0.34, 0.04, 2), mPack, pack).userData.outlineThickness = 0.011;
  // bobinas de cobre a los lados (lado cámara y opuesto) con núcleo brillante
  const coils = [], cores = [];
  for (const zz of [-0.2, 0.2]) {
    for (let i = 0; i < 4; i++) coils.push(xform(new THREE.TorusGeometry(0.045, 0.014, 6, 14), [-0.02, -0.1 + i * 0.05, zz], [Math.PI / 2, 0, 0]));
    cores.push(xform(new THREE.CylinderGeometry(0.026, 0.026, 0.2, 8), [-0.02, -0.025, zz]));
  }
  mesh(merge(coils), mCopper, pack).userData.outlineThickness = 0.006;
  const coreM = mesh(merge(cores), gCoil, pack);
  // manómetro (lado cámara) + aguja
  const gauge = group(pack, [0.03, 0.08, -0.175]);
  mesh(merge([xform(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 16), [0, 0, 0], [Math.PI / 2, 0, 0])]), mGauge, gauge).userData.outlineThickness = 0.007;
  const needle = mesh(roundedBox(0.006, 0.04, 0.004, 0.002, 1), mRed, gauge, [0, 0, -0.012]);
  needle.geometry.translate(0, 0.018, 0); needle.userData.noOutline = true;
  // antena telescópica + orbe en burbuja
  const ant = group(pack, [-0.03, 0.17, 0.06]);
  mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.05, 10), mDark, ant, [0, 0.02, 0]);
  const tele = group(ant, [0, 0.04, 0]);
  mesh(merge([xform(new THREE.CylinderGeometry(0.012, 0.014, 0.42, 8), [0, 0.21, 0]), xform(new THREE.TorusGeometry(0.016, 0.005, 4, 10), [0, 0.2, 0], [Math.PI / 2, 0, 0])]), mSteel, tele).userData.outlineThickness = 0.005;
  const top = group(ant, [0, 0.46, 0]);
  const orb = mesh(new THREE.SphereGeometry(0.045, 14, 10), gCore, top, [0, 0.05, 0]);
  const bubble = mesh(new THREE.SphereGeometry(0.1, 18, 12), gBubble, top, [0, 0.05, 0]);
  bubble.renderOrder = 4;
  const cage = mesh(merge([xform(new THREE.TorusGeometry(0.1, 0.008, 4, 20), [0, 0.05, 0], [Math.PI / 2, 0, 0]), xform(new THREE.TorusGeometry(0.1, 0.006, 4, 20, Math.PI), [0, 0.05, 0])]), mSteel, top);
  cage.userData.outlineThickness = 0.004;
  // onda expansiva (summon)
  const wave = mesh(new THREE.SphereGeometry(0.5, 20, 12), gWave, rig.root, [0, 0.75, 0]);
  wave.visible = false; wave.renderOrder = 5;

  // ---------- mando con botón rojo y cable en espiral
  const remote = group(arms.R.wrist, [0.01, -0.07, 0.0], [0, 0, 0.2]);
  mesh(roundedBox(0.05, 0.1, 0.06, 0.016, 2), mDark, remote);
  const btn = mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.02, 12), mRed, remote, [0, 0.06, 0]);
  {
    const pts = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push([-0.02 + Math.cos(t * 25) * 0.018, 0.0 + t * 0.1, Math.sin(t * 25) * 0.018]); }
    mesh(tube(pts, 0.006, 40, 4), mDark, remote).userData.noOutline = true;
  }
  // gafas de soldador en la frente
  const gog = group(skull, [0.19, 0.15, 0], [0, 0, -0.55]);
  mesh(merge([xform(new THREE.CylinderGeometry(0.045, 0.05, 0.045, 12), [0, 0, -0.065], [0, 0, Math.PI / 2]), xform(new THREE.CylinderGeometry(0.045, 0.05, 0.045, 12), [0, 0, 0.065], [0, 0, Math.PI / 2])]), mDark, gog);
  mesh(new THREE.TorusGeometry(0.228, 0.013, 5, 26), mDark, skull, [-0.01, 0.12, 0], [Math.PI / 2, 0.25, 0]).userData.noOutline = true;
  mesh(merge([xform(new THREE.CircleGeometry(0.036, 12), [0.024, 0, -0.065], [0, Math.PI / 2, 0]), xform(new THREE.CircleGeometry(0.036, 12), [0.024, 0, 0.065], [0, Math.PI / 2, 0])]), toon(0x3fd0d8, { rim: 0xffffff, rimStrength: 0.8, emissive: 0x0a4048, emissiveIntensity: 0.6 }), gog).userData.noOutline = true;

  // pelos (los del cuerpo base) se erizan al descargar
  const hair = rig.skull.children.find((c) => c.isMesh && c.material === mats.hair);

  z.onUpdate((dt, p, S) => {
    const t = S.time;
    const sum = S.action === 'summon' ? S.at / SUMMON : -1;
    const ext = sum >= 0 ? smooth(0.05, 0.3, sum) * (1 - smooth(0.85, 1, sum)) : 0;
    tele.scale.y = 1 + 0.9 * ext;
    top.position.y = 0.04 + 0.42 * tele.scale.y; top.scale.setScalar(1 + 0.25 * ext);
    const pulse = 1 + 0.12 * Math.sin(t * 6) + (sum >= 0 ? 0.35 * ext * Math.abs(Math.sin(t * 22)) : 0);
    orb.scale.setScalar(pulse);
    bubble.scale.setScalar(1 + 0.06 * Math.sin(t * 3) + 0.3 * ext);
    gBubble.opacity = 0.18 + 0.1 * ext + 0.05 * Math.sin(t * 5);
    gCoil.opacity = (Math.sin(t * 31) > -0.3 ? 0.85 : 0.25) * (0.6 + 0.4 * ext) + 0.15;
    needle.rotation.z = -0.9 + 0.25 * Math.sin(t * 1.7) + 1.6 * ext + 0.15 * ext * Math.sin(t * 40);
    btn.position.y = 0.06 - 0.01 * (sum >= 0 && sum > 0.1 && sum < 0.85 ? 1 : 0);
    // onda-burbuja que se expande y se desvanece
    if (sum >= 0.2 && sum <= 1) {
      const w = (sum - 0.2) / 0.8;
      wave.visible = true; wave.scale.set(0.3 + 1.6 * w, (0.3 + 1.6 * w) * 1.15, 0.3 + 1.6 * w);
      gWave.opacity = 0.35 * (1 - w);
    } else wave.visible = false;
    if (hair) { const er = sum >= 0 ? smooth(0.2, 0.3, sum) * (1 - smooth(0.85, 1, sum)) : 0; hair.scale.set(1, 1 + 0.9 * er, 1); hair.position.y = -0.18 * er; }
  });
  return z.finish();
}

// Zombi Diablillo: cadete zombi pequeñito (~0.65) e hiperactivo, gorra del revés con cuernecitos
// asomando, sonrisa malvada de dientes afilados y tirachinas. Anda rapidísimo a saltitos.
import * as THREE from 'three';
import { toon } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform } from './_base.js';

export function build(opts = {}) {
  const st = { slingTheta: 1.2 };
  const hopPose = (dt, S, B) => {
    const p = B.base();
    S.walkPh = (S.walkPh + dt / 0.36) % 1;
    const w = S.walkPh * Math.PI * 2, s = Math.sin(w), air = Math.abs(Math.sin(w));
    // saltitos de canguro con patada alterna
    p.hipsY = 0.09 * air - 0.03; p.sq = 1 + 0.08 * (air - 0.5);
    p.lHip = 0.45 * s + 0.15; p.rHip = -0.45 * s + 0.15;
    p.lKnee = -0.3 - 0.7 * air; p.rKnee = -0.3 - 0.7 * air; p.lFoot = 0.3 * air; p.rFoot = 0.3 * air;
    p.spineZ = -0.15 + 0.08 * Math.cos(2 * w); p.spineY = 0.2 * s; p.fallX = 0.08 * s;
    p.headZ = 0.25 + 0.12 * Math.sin(2 * w + 1); p.headX = 0.18 * Math.sin(w + 0.6); p.jaw = 0.02;
    p.lShZ = 1.2 + 1.0 * Math.sin(w + 0.5); p.lElb = 0.8; p.lShY = 0.3; p.lWr = 0.3 * s;
    p.rShZ = 1.2; p.rElb = 1.2 + 0.2 * Math.sin(2 * w); p.rShY = -0.3; p.rWr = 0.2;
    st.slingTheta = 1.35 + 0.1 * Math.sin(2 * w);
    return p;
  };
  const z = createZombie({
    seed: 10, hair: false, bandaid: false, teeth: false, scale: 0.42, headScale: 1.45, hunch: 0.5, gait: 'drag', walkPeriod: 0.5,
    faceTurn: 0.4, browSlant: [-0.6, 0.7], smallLid: 0.6, bigLid: 0.5, eyeScale: 0.95,
    uniform: ['#5a6c8a', '#4d5e7b', '#677a98', '#445470'], pants: '#5e4c3c',
    poseMod: (p, S) => { if (S.action !== 'eat' && S.action !== 'die') p.jaw = Math.min(p.jaw, 0.04); },
    actions: { walk: { pose: hopPose } },
    ...opts,
  });
  const { skull, arms, jaw, mats } = z;
  const mCap = toon(0x7a2a34, { rim: 0xffd0d0, rimStrength: 0.35 });
  const mHorn = toon(0xb3312a, { rimStrength: 0.4 });
  const mWood = toon(0x8a5a2e);
  const mRubber = toon(0xd04a3a);
  const mMouth = toon(0x2a0a14, { rimStrength: 0 });

  // gorra del revés, con cuernecitos que la atraviesan
  const cap = group(skull, [-0.03, 0.125, 0], [0.1, 0, 0.22]);
  mesh(new THREE.SphereGeometry(0.255, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mCap, cap, null, null, [1.02, 0.85, 1]);
  const visor = new THREE.CylinderGeometry(0.2, 0.2, 0.016, 20, 1, false, Math.PI, Math.PI);
  mesh(visor, mCap, cap, [-0.2, 0.0, 0], [0, 0, 0.12], [1.15, 1, 1.05]);
  mesh(new THREE.SphereGeometry(0.03, 10, 8), mHorn, cap, [0, 0.22, 0]);
  mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.01, 12), mats.brass, cap, [0.24, 0.07, -0.06], [0.2, 0.3, Math.PI / 2 - 0.3]).userData.noOutline = true;
  const horn = new THREE.ConeGeometry(0.032, 0.11, 10);
  mesh(merge([xform(horn, [0.06, 0.24, -0.12], [-0.5, 0, -0.25]), xform(horn, [0.06, 0.24, 0.12], [0.5, 0, -0.25])]), mHorn, cap);

  // sonrisa malvada de oreja a oreja con dientes afilados
  const grin = group(skull, [0.2, -0.045, -0.015], [0, -0.1, 0]);
  grin.scale.set(1.3, 0.55, 1.25);
  const smile = new THREE.TorusGeometry(0.115, 0.026, 8, 20, Math.PI * 0.9);
  mesh(smile, mMouth, grin, null, [0, Math.PI / 2, Math.PI + Math.PI * 0.05], [1, 1, 0.55]);
  const teeth = [];
  for (let i = 0; i < 6; i++) {
    const a = Math.PI + Math.PI * 0.12 + (i / 5) * Math.PI * 0.76;
    teeth.push(xform(new THREE.ConeGeometry(0.012, 0.03, 4), [0.012, Math.sin(a) * 0.112 + 0.016, -Math.cos(a) * 0.112], [Math.PI, 0, 0]));
  }
  mesh(merge(teeth), mats.teeth, grin).userData.noOutline = true;

  // tirachinas (horquilla + goma tensada + piedra)
  const sling = group(arms.R.wrist, [-0.004, -0.05, 0]);
  const fork = merge([
    xform(new THREE.CylinderGeometry(0.018, 0.02, 0.14, 8), [0, -0.02, 0], [0, 0, Math.PI / 2]),
    xform(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8), [0.08, 0.035, 0.035], [0.55, 0, Math.PI / 2 - 0.5]),
    xform(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8), [0.08, 0.035, -0.035], [-0.55, 0, Math.PI / 2 - 0.5]),
  ]);
  const slingAim = group(sling);
  mesh(fork, mWood, slingAim, [0.04, 0, 0], [0, 0, -Math.PI / 2]);
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.13, 0.08, 0.07], [0.06, -0.04, 0.0], [0.13, 0.08, -0.07]].map((p) => new THREE.Vector3(...p))), 10, 0.007, 4), mRubber, slingAim, [-0.04, 0, 0], [0, 0, -Math.PI / 2]).userData.noOutline = true;
  mesh(new THREE.SphereGeometry(0.022, 8, 6), toon(0x8d8a84), slingAim, [0.0, 0.02, 0]);

  z.onUpdate((dt, p, S) => {
    const chain = p.fallZ + p.spineZ + p.chestZ + p.rShZ + p.rElb + p.rWr;
    sling.rotation.set(0, 0, (S.action === 'walk' ? st.slingTheta : 1.3) - chain - Math.PI / 2);
    // la sonrisa se abre al morder
    grin.visible = !(S.action === 'eat' && p.jaw > 0.2);
  });
  return z.finish();
}

// Zombi Breakdancer: b-boy zombi con gorra al revés, chándal azul con franjas blancas, zapatillas
// enormes con cordones fosforito, cadena dorada con un hueso de colgante y una cinta en la muñeca.
//  · walk: "toprock" — pasito cruzado con rebote de hombros y brazos marcando el ritmo.
//  · jump (~0.9 s): giro de cabeza — encoge los brazos, abre las piernas en V y gira sobre su eje
//    (el motor le da la vuelta en el arco, así que en mitad del salto queda girando cabeza abajo).
import * as THREE from 'three';
import { toon, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, smooth, rng, pantsTexture } from './_base.js';

const JUMP = 0.9;

function trackTex(key, base, stripeU) {
  return paintedTexture('zBboy' + key, 256, (g, S) => {
    const R = rng(181);
    g.fillStyle = base; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '10,10,30' : '230,230,255'},${0.07 * R()})`; g.fillRect(R() * S, R() * S, 3, 2); }
    // tres franjas a cada lado
    for (const u of stripeU) for (let k = 0; k < 3; k++) { g.fillStyle = '#f2f2f2'; g.fillRect(S * u + k * 9 - 12, 0, 5, S); }
    // cremallera
    g.fillStyle = '#d8d8e0'; g.fillRect(S * 0.25 - 2, 0, 4, S);
    for (let i = 0; i < 4; i++) { const x = R() * S, y = R() * S, r = 10 + R() * 18; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(90,140,80,0.35)'); q.addColorStop(1, 'rgba(90,140,80,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  }, { repeat: true });
}

export function build(opts = {}) {
  const st = { spin: 0 };
  const toprock = (dt, S, B) => {
    const p = B.base();
    S.walkPh = (S.walkPh + dt / 1.0) % 1;
    const w = S.walkPh * Math.PI * 2, s = Math.sin(w), b = Math.abs(Math.sin(2 * w));
    p.hipsY = -0.04 + 0.03 * b; p.sq = 1 - 0.03 * b;
    p.lHip = 0.45 * s + 0.05; p.lKnee = -0.3 - 0.5 * Math.max(0, Math.sin(w + 0.5)); p.lFoot = -0.3 * p.lHip;
    p.rHip = -0.45 * s + 0.05; p.rKnee = -0.3 - 0.5 * Math.max(0, Math.sin(w + Math.PI + 0.5)); p.rFoot = -0.3 * p.rHip;
    p.lHipX = 0.1 * s; p.rHipX = 0.1 * s; p.spineY = 0.3 * s; p.fallX = 0.06 * s;
    p.spineZ = -0.15 + 0.06 * b; p.chestZ = 0.04 * b; p.headZ = 0.35 + 0.1 * b; p.headX = 0.12 * s; p.jaw = 0.15;
    // brazos: uno cruzado delante, el otro marcando
    p.lShZ = 0.9 + 0.5 * Math.max(0, s); p.lShY = -0.5; p.lElb = 1.4; p.lWr = 0.3;
    p.rShZ = 0.5 + 0.6 * Math.max(0, -s); p.rShY = 0.3; p.rElb = 1.2; p.rWr = 0.2;
    return p;
  };
  const headspin = (dt, S, B) => {
    const p = B.base(), t = S.at;
    const tuck = smooth(0, 0.12, t) * (1 - smooth(0.78, 0.9, t));
    st.spin = smooth(0.08, 0.85, t) * Math.PI * 6;
    p.spineZ = -0.05; p.chestZ = 0; p.headZ = 0.1; p.headY = 0; p.jaw = 0.4 * tuck;
    // piernas abiertas en V hacia arriba (en el arco del motor quedan arriba)
    p.lHip = 0.15 * tuck; p.rHip = 0.15 * tuck; p.lHipX = -0.75 * tuck; p.rHipX = 0.75 * tuck; p.lKnee = -0.05; p.rKnee = -0.05; p.lFoot = 0.5; p.rFoot = 0.5;
    // brazos pegados, manos junto a la cabeza
    p.lShZ = 2.6 * tuck + 0.3; p.rShZ = 2.6 * tuck + 0.3; p.lShY = 0.6; p.rShY = -0.6; p.lElb = 1.6 * tuck; p.rElb = 1.6 * tuck;
    p.sq = 1 + 0.05 * tuck;
    return p;
  };
  const z = createZombie({
    seed: 97, hair: false, bandaid: true, stubble: false, hunch: 0.55, gait: 'drag', walkPeriod: 1.0, faceTurn: 0.36,
    armPose: [1.4, 1.2], browSlant: [-0.3, 0.55], smallLid: 0.55, bigLid: 0.25, eyeScale: 1.0, bareShin: false, skin: '#93b8a2',
    uniform: ['#2c5fb0', '#2c5fb0', '#2c5fb0', '#2c5fb0'], pants: '#2c5fb0',
    actions: { walk: { pose: toprock, blend: 0.2 }, jump: { dur: JUMP, next: 'walk', blend: 0.06, pose: headspin } },
    ...opts,
  });
  const { skull, rig, arms, legs, chest, mats } = z;
  mats.jacket.map = trackTex('J', '#2c5fb0', [0.08, 0.62]); mats.jacket.needsUpdate = true;
  mats.pants.map = trackTex('P', '#24508f', [0.0, 0.5]); mats.pants.needsUpdate = true;
  mats.jacketPlain.color.set(0xf2f2f2);
  mats.boot.color.set(0xd2d2cc); mats.boot.userData.rimStrength.value = 0.15; mats.sole.color.set(0xc8302a); mats.lace.color.set(0x7cff3a);

  // gorra al revés (visera hacia la nuca)
  const mCap = toon(0xc8302a, { rimStrength: 0.3 });
  mesh(merge([
    xform(new THREE.SphereGeometry(0.245, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), [0, 0, 0], null, [1, 0.8, 1]),
    xform(new THREE.CylinderGeometry(0.2, 0.2, 0.016, 18, 1, false, -Math.PI / 2, Math.PI), [-0.2, 0.0, 0], [0, Math.PI, 0.18], [1.15, 1, 1.25]),
    xform(new THREE.SphereGeometry(0.025, 8, 6), [0, 0.2, 0]),
  ]), mCap, skull, [-0.01, 0.12, 0], [0, 0, 0.1]).userData.outlineThickness = 0.011;
  // hueco de la gorra con el ajuste (sobre la frente)
  mesh(roundedBox(0.03, 0.05, 0.1, 0.01, 1), toon(0x1e1a1c), skull, [0.22, 0.13, 0], [0, 0, -0.5]).userData.noOutline = true;
  // zapatillas enormes: suela gruesa y lengüeta
  for (const s of ['L', 'R']) {
    mesh(roundedBox(0.3, 0.06, 0.19, 0.025, 2), mats.sole, legs[s].ankle, [0.055, -0.07, 0]).userData.outlineThickness = 0.008;
    mesh(roundedBox(0.06, 0.08, 0.1, 0.02, 2), mats.boot, legs[s].ankle, [-0.03, 0.08, 0], [0, 0, 0.3]).userData.outlineThickness = 0.006;
  }
  // cadena dorada con hueso
  const mGold = toon(0xe8c23a, { rim: 0xfff0b0, rimStrength: 0.6 });
  mesh(new THREE.TorusGeometry(0.15, 0.012, 6, 26), mGold, chest, [0.07, 0.03, 0], [Math.PI / 2, 0.75, 0]).userData.outlineThickness = 0.005;
  mesh(merge([xform(new THREE.CylinderGeometry(0.011, 0.011, 0.07, 6), [0, 0, 0], [Math.PI / 2, 0, 0]), ...[-1, 1].flatMap((k) => [xform(new THREE.SphereGeometry(0.016, 8, 6), [0, 0.01, k * 0.038]), xform(new THREE.SphereGeometry(0.016, 8, 6), [0, -0.01, k * 0.038])])]), toon(0xf2ecd8), chest, [0.215, -0.08, 0], [0, 0, 0.3]).userData.outlineThickness = 0.005;
  // muñequeras de rizo
  for (const s of ['L', 'R']) mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.05, 12), toon(0xf2f2f2), arms[s].fore, [0, -0.11, 0]).userData.outlineThickness = 0.006;

  z.onUpdate((dt, p, S) => { rig.body.rotation.y = S.action === 'jump' ? st.spin : 0; });
  return z.finish();
}

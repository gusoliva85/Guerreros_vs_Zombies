// Zombi Bufón: el bufón del castillo, zombificado y más pesado que nunca. Ropa a rombos rojo/amarillo
// desteñida y remendada, gorguera de volantes, gorro de tres puntas caídas con cascabeles, zapatos de
// punta enroscada y un cetro de bufón con una cabecita de zombi de trapo.
//  · walk: saltitos de payaso (pasitos con brinco).  · jump (~0.6 s): pirueta en el aire con giro completo.
import * as THREE from 'three';
import { toon, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, smooth, rng } from './_base.js';
import { tube } from './_extra.js';

const JUMP = 0.6;

function diamondTex(key, a, b, seed) {
  return paintedTexture('zJester' + key, 256, (g, S) => {
    const R = rng(seed);
    const n = 6, w = S / n, h = S / 4;
    g.fillStyle = a; g.fillRect(0, 0, S, S);
    g.fillStyle = b;
    for (let j = -1; j <= 4; j++) for (let i = -1; i <= n; i++) {
      if ((i + j) % 2) continue;
      const x = i * w + w / 2, y = j * h + h / 2;
      g.beginPath(); g.moveTo(x, y - h / 2); g.lineTo(x + w / 2, y); g.lineTo(x, y + h / 2); g.lineTo(x - w / 2, y); g.fill();
    }
    g.strokeStyle = 'rgba(40,20,20,0.35)'; g.lineWidth = 2;
    for (let i = -n; i < n * 2; i++) { g.beginPath(); g.moveTo(i * w, 0); g.lineTo(i * w + S, S * 2); g.stroke(); g.beginPath(); g.moveTo(i * w, 0); g.lineTo(i * w - S, S * 2); g.stroke(); }
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '30,20,20' : '255,240,220'},${0.1 * R()})`; g.fillRect(R() * S, R() * S, 3, 2); }
    for (let i = 0; i < 6; i++) { const x = R() * S, y = R() * S, r = 12 + R() * 24; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(70,110,60,0.4)'); q.addColorStop(1, 'rgba(70,110,60,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    // remiendo
    g.fillStyle = '#4a6a9a'; g.fillRect(S * 0.6, S * 0.55, 34, 30); g.strokeStyle = 'rgba(240,230,200,0.9)'; g.setLineDash([4, 3]); g.strokeRect(S * 0.6, S * 0.55, 34, 30); g.setLineDash([]);
  }, { repeat: true });
}

export function build(opts = {}) {
  const st = { spin: 0 };
  const skip = (dt, S, B) => {
    const p = B.base();
    S.walkPh = (S.walkPh + dt / 0.9) % 1;
    const w = S.walkPh * Math.PI * 2, s = Math.sin(w);
    const hop = Math.abs(Math.sin(w)); // un brinco por paso
    p.hipsY = -0.03 + 0.07 * hop; p.sq = 1 + 0.05 * (hop - 0.5);
    p.lHip = 0.5 * s + 0.1; p.lKnee = -Math.max(0, Math.sin(w + 0.4)) * 1.1 - 0.1; p.lFoot = -0.5 * p.lHip;
    p.rHip = -0.5 * s + 0.1; p.rKnee = -Math.max(0, Math.sin(w + Math.PI + 0.4)) * 1.1 - 0.1; p.rFoot = -0.5 * p.rHip;
    p.spineZ = -0.1 + 0.05 * Math.sin(2 * w); p.spineY = 0.2 * s; p.fallX = 0.08 * s;
    p.headZ = 0.25 + 0.1 * Math.sin(2 * w + 1); p.headX = 0.2 * Math.sin(w); p.jaw = 0.35 + 0.15 * hop; // sonrisa de tonto
    // brazos de "¡tachán!" alternados
    p.lShZ = 0.6 + 0.9 * Math.max(0, s); p.lShX = -0.6; p.lElb = 0.5; p.lWr = 0.6 * s;
    p.rShZ = 1.1 + 0.2 * Math.sin(w + 1); p.rShY = -0.2; p.rElb = 0.5; p.rWr = 0;
    return p;
  };
  const jump = (dt, S, B) => {
    const p = B.base(), t = S.at;
    const crouch = smooth(0, 0.1, t) * (1 - smooth(0.1, 0.18, t));
    const air = smooth(0.12, 0.2, t) * (1 - smooth(0.46, 0.54, t));
    const land = smooth(0.5, 0.54, t) * (1 - smooth(0.54, 0.6, t));
    const h = Math.sin(Math.min(1, Math.max(0, (t - 0.14) / 0.38)) * Math.PI);
    p.hipsY = -0.1 * crouch + 0.32 * h - 0.08 * land; p.sq = 1 - 0.12 * crouch + 0.1 * air - 0.12 * land;
    st.spin = smooth(0.14, 0.52, t) * Math.PI * 2;
    p.spineZ = -0.05 + 0.1 * air; p.headZ = 0.35 * air + 0.2; p.jaw = 0.5 * air + 0.2;
    // piernas en tijera y brazos abiertos en estrella
    p.lHip = 0.3 * crouch + 0.7 * air; p.rHip = 0.3 * crouch - 0.5 * air; p.lKnee = -0.8 * crouch - 0.9 * air; p.rKnee = -0.8 * crouch - 0.2 * air;
    p.lShZ = 0.5 + 2.2 * air; p.rShZ = 0.5 + 2.0 * air; p.lShX = -0.9 * air; p.rShX = -0.9 * air; p.lElb = 0.2; p.rElb = 0.2;
    return p;
  };
  const z = createZombie({
    seed: 85, hair: false, bandaid: false, stubble: false, hunch: 0.75, gait: 'drag', walkPeriod: 1.0, faceTurn: 0.36,
    armPose: [1.4, 1.1], browSlant: [-0.2, 0.7], smallLid: 0.1, eyeScale: 1.08, bareShin: false, skin: '#a3c2a8',
    uniform: ['#c8302a', '#e8b93a', '#c8302a', '#e8b93a'], pants: '#e8b93a',
    actions: {
      walk: { pose: skip, blend: 0.2 },
      jump: { dur: JUMP, next: 'walk', blend: 0.06, pose: jump },
    },
    ...opts,
  });
  const { skull, rig, arms, legs, chest, mats } = z;
  mats.jacket.map = diamondTex('A', '#c43a30', '#e2b43c', 3); mats.jacket.needsUpdate = true;
  mats.pants.map = diamondTex('B', '#2f7a4a', '#e2b43c', 5); mats.pants.needsUpdate = true;
  mats.jacketPlain.color.set(0xe2b43c);
  mats.boot.color.set(0x6a2a5a); mats.sole.color.set(0x3a1a30);

  // gorguera de volantes
  const mRuff = toon(0xf2ecd8, { rimStrength: 0.3 });
  {
    const g = new THREE.TorusGeometry(0.15, 0.05, 8, 40);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), zz = p.getZ(i); const a = Math.atan2(y, x); const k = 1 + 0.35 * Math.sin(a * 14); p.setXYZ(i, x, y, zz * k); }
    g.computeVertexNormals();
    mesh(g, mRuff, chest, [0.03, 0.1, 0], [Math.PI / 2, 0.15, 0], [1, 1, 1.2]).userData.outlineThickness = 0.009;
  }
  // botones-pompones en el pecho
  mesh(merge([0, 1, 2].map((i) => xform(new THREE.SphereGeometry(0.025, 8, 6), [0.205 - i * 0.004, -0.04 - i * 0.08, 0]))), toon(0x2f7a4a), chest);

  // gorro de tres puntas con cascabeles
  const mHatA = toon(0xc43a30, { rimStrength: 0.3 }), mHatB = toon(0x2f7a4a, { rimStrength: 0.3 });
  const mBell = toon(0xe8c23a, { rim: 0xfff0b0, rimStrength: 0.6 });
  const hat = group(skull, [-0.01, 0.12, 0], [0, 0, 0.12]);
  mesh(new THREE.SphereGeometry(0.245, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), mHatA, hat, null, null, [1, 0.95, 1]).userData.outlineThickness = 0.011;
  mesh(new THREE.TorusGeometry(0.24, 0.03, 6, 28), mHatB, hat, [0, 0.0, 0], [Math.PI / 2, 0, 0]);
  const prongs = [];
  const bellG = merge([xform(new THREE.SphereGeometry(0.04, 10, 8), [0, 0, 0]), xform(new THREE.TorusGeometry(0.012, 0.004, 4, 8), [0, 0.04, 0])]);
  for (const [az, mat, tilt] of [[0, mHatB, 0], [2.1, mHatA, 0], [-2.1, mHatA, 0]]) {
    const base = group(hat, [0, 0.17, 0], [0, az, 0]);
    const pr = group(base, [0, 0, 0], [0, 0, 0.9]); pr.scale.setScalar(1.3);
    // punta curvada en forma de cuerno caído
    mesh(tube([[0, 0, 0], [0.0, 0.12, 0], [-0.06, 0.24, 0], [-0.18, 0.26, 0], [-0.26, 0.18, 0]], 0.05, 14, 8), mat, pr).userData.outlineThickness = 0.009;
    const bell = group(pr, [-0.27, 0.13, 0]);
    mesh(bellG, mBell, bell).userData.outlineThickness = 0.006;
    prongs.push({ pr, bell, az });
  }
  // zapatos de punta enroscada
  for (const s of ['L', 'R']) {
    mesh(tube([[0.12, -0.03, 0], [0.2, -0.01, 0], [0.25, 0.05, 0], [0.22, 0.09, 0], [0.19, 0.07, 0]], 0.022, 12, 6), mats.boot, legs[s].ankle).userData.outlineThickness = 0.006;
    mesh(new THREE.SphereGeometry(0.02, 8, 6), mBell, legs[s].ankle, [0.19, 0.07, 0]);
  }
  // cetro de bufón con cabecita de trapo (mano derecha)
  const stick = group(arms.R.wrist, [-0.004, -0.05, 0]);
  mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 6), toon(0x7a5434), stick, [0, -0.04, 0]).userData.outlineThickness = 0.005;
  const puppet = group(stick, [0, -0.3, 0]);
  mesh(new THREE.SphereGeometry(0.06, 14, 10), toon(0xa3c2a8), puppet, [0, -0.02, 0]);
  mesh(merge([xform(new THREE.SphereGeometry(0.016, 8, 6), [0.045, -0.01, -0.025]), xform(new THREE.SphereGeometry(0.011, 8, 6), [0.05, -0.012, 0.022])]), mats.pupil, puppet).userData.noOutline = true;
  mesh(new THREE.ConeGeometry(0.06, 0.08, 10), mHatA, puppet, [0, -0.08, 0], [Math.PI, 0, 0]);

  z.onUpdate((dt, p, S) => {
    const t = S.time;
    rig.body.rotation.y = S.action === 'jump' ? st.spin : 0;
    // las puntas del gorro se bambolean y los cascabeles cuelgan
    const lean = p.spineZ + p.chestZ + p.headZ + p.fallZ;
    prongs.forEach((o, i) => {
      o.pr.rotation.z = 0.9 + 0.2 * Math.sin(t * 7 + i * 2) + (S.action === 'jump' ? 0.4 : 0);
      o.bell.rotation.z = -(0.9 + lean) + 0.5 * Math.sin(t * 9 + i);
    });
    // el cetro apunta al cielo, como un cetro de verdad
    const chain = p.fallZ + p.spineZ + p.chestZ + p.rShZ + p.rElb + p.rWr;
    stick.rotation.set(-p.rShX, 0, Math.PI - 0.3 - chain);
    puppet.rotation.z = 0.3 * Math.sin(t * 6);
  });
  return z.finish();
}

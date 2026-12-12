// Zombi Sargento Instructor: sombrero de instructor con pellizcos, bigotazo de morsa, galones, silbato
// colgado y megáfono. Acción extra 'summon' (~1.2 s): toma aire y berrea por el megáfono con ondas de
// sonido (el motor hace salir reclutas del suelo).
import * as THREE from 'three';
import { toon, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, smooth } from './_base.js';

const SUMMON = 1.2;

export function build(opts = {}) {
  const st = { megaTheta: -1.35, blast: 0 };
  const holdMega = (p, S) => {
    if (S.action === 'die' || S.action === 'summon') return;
    p.rShZ = 0.25; p.rShY = 0; p.rShX = 0.2; p.rElb = 0.35; p.rWr = 0.1;
    st.megaTheta = -1.3;
  };
  const summonPose = (dt, S, B) => {
    const p = B.base(), t = S.at;
    const up = smooth(0, 0.28, t), blast = smooth(0.28, 0.36, t) * (1 - smooth(0.95, 1.15, t)), rec = smooth(0.95, 1.2, t);
    const inhale = up * (1 - smooth(0.28, 0.34, t));
    const vib = Math.sin(t * 60) * 0.03 * blast;
    p.spineZ = 0.05 + 0.25 * inhale - 0.28 * blast; p.chestZ = 0.08 + 0.1 * inhale;
    p.sq = 1 + 0.09 * inhale - 0.04 * blast + vib;
    p.headZ = 0.1 + 0.25 * inhale - 0.05 * blast; p.headX = vib * 3; p.jaw = 0.05 + 0.75 * blast;
    p.hipsY = -0.03 * blast; p.lHip = 0.35 * blast; p.lKnee = -0.35 * blast; p.rHip = -0.2 * blast; p.rFoot = 0.2 * blast;
    // megáfono a la boca
    const r = Math.max(up, 1 - rec) * (1 - rec * 0) * (t < 1.2 ? 1 : 0);
    p.rShZ = 0.3 + 1.2 * r; p.rShY = -0.45 * r; p.rElb = 0.3 + 1.25 * r; p.rWr = 0.1; p.rShX = 0.1;
    // la otra mano señala al frente: "¡A FORMAR!"
    p.lShZ = 0.4 + 1.25 * blast; p.lElb = 0.05; p.lShY = 0.15; p.lWr = 0.35 * blast;
    st.megaTheta = -1.3 + (1.3 + 0.18) * smooth(0.05, 0.3, t) - (1.3 + 0.18) * rec;
    st.blast = blast;
    return p;
  };
  const z = createZombie({
    seed: 9, hair: false, bandaid: false, mustache: false, scar: false, proud: true, hunch: 0.2, gait: 'strut', walkPeriod: 1.0,
    faceTurn: 0.32, browSlant: [-0.55, 0.65], smallLid: 0.35, bigLid: 0.3, stubble: true,
    uniform: ['#4f5d72', '#44516a', '#5b697f', '#3a4559'], pants: '#5a4a3c',
    poseMod: holdMega,
    actions: { summon: { dur: SUMMON, next: 'walk', blend: 0.12, pose: summonPose } },
    ...opts,
  });
  const { skull, chest, arms, mats } = z;
  const mFelt = toon(0x7d5c38, { rim: 0xffe8c8, rimStrength: 0.3 });
  const mBandH = toon(0x3a2a1e);
  const mStache = toon(0x8c8678, { rimStrength: 0.12 });
  const mRed = toon(0xc23a2e, { rimStrength: 0.35 });
  const mWhite = toon(0xf0ece0);
  const mYellow = toon(0xe8b93a);

  // sombrero de instructor (ala ancha + copa con 4 pellizcos "Montana")
  const hat = group(skull, [0.0, 0.17, 0], [0.04, 0, -0.08]);
  mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.018, 36), mFelt, hat, [0, 0, 0]).userData.outlineThickness = 0.01;
  const crown = new THREE.LatheGeometry([[0.205, 0.0], [0.21, 0.05], [0.18, 0.12], [0.12, 0.18], [0.04, 0.205], [0.0, 0.21]].map(([r, y]) => new THREE.Vector2(r, y)), 28);
  { const p = crown.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), zz = p.getZ(i); const a = Math.atan2(zz, x); const k = 1 - 0.22 * Math.pow(0.5 + 0.5 * Math.cos(4 * a), 2) * smooth(0.05, 0.16, y); p.setX(i, x * k); p.setZ(i, zz * k); } crown.computeVertexNormals(); }
  mesh(crown, mFelt, hat, [0, 0.005, 0]);
  mesh(new THREE.CylinderGeometry(0.212, 0.212, 0.035, 28, 1, true), mBandH, hat, [0, 0.025, 0]).userData.noOutline = true;
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 12), mats.brass, hat, [0.21, 0.03, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  // barboquejo bajo la barbilla
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, -0.2], [0.08, -0.25, -0.15], [0.17, -0.33, 0], [0.08, -0.25, 0.15], [0, 0, 0.2]].map((p) => new THREE.Vector3(...p))), 20, 0.008, 4), mBandH, hat).userData.outlineThickness = 0.005;

  // bigotazo de morsa
  const sg = new THREE.SphereGeometry(1, 12, 10);
  mesh(merge([xform(sg, [0.238, -0.045, -0.055], [0.7, 0.35, 0.25], [0.03, 0.075, 0.028]), xform(sg, [0.24, -0.045, 0.045], [-0.7, -0.35, 0.25], [0.03, 0.07, 0.028]), xform(sg, [0.245, -0.03, -0.005], null, [0.03, 0.03, 0.035])]), mStache, skull).userData.outlineThickness = 0.007;

  // galones (3 uves) en la manga del lado cámara
  const chev = [];
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) chev.push(xform(roundedBox(0.012, 0.045, 0.008, 0.003, 1), [s * 0.015, -0.03 - i * 0.022, -0.067], [0, 0, s * 0.75]));
  mesh(merge(chev), mYellow, arms.L.sh).userData.noOutline = true;
  // silbato con cordón
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.04, 0.09, -0.09], [0.15, 0.0, -0.1], [0.2, -0.07, -0.08]].map((p) => new THREE.Vector3(...p))), 10, 0.005, 4), mRed, chest).userData.noOutline = true;
  mesh(merge([xform(new THREE.CylinderGeometry(0.018, 0.018, 0.05, 10), [0.21, -0.09, -0.08], [Math.PI / 2, 0, 0]), xform(new THREE.BoxGeometry(0.03, 0.015, 0.03), [0.21, -0.075, -0.05])]), mats.brass, chest).userData.outlineThickness = 0.005;

  // megáfono (eje +X) en la mano derecha
  const mega = group(arms.R.wrist, [-0.004, -0.05, 0]);
  const megaAim = group(mega, [0.0, 0, 0]);
  const cone = new THREE.CylinderGeometry(0.115, 0.035, 0.28, 18, 1, true); cone.rotateZ(-Math.PI / 2); cone.translate(0.2, 0, 0);
  const mRedDS = toon(0xc23a2e, { rimStrength: 0.35, side: THREE.DoubleSide });
  mesh(cone, mRedDS, megaAim);
  mesh(merge([xform(new THREE.TorusGeometry(0.113, 0.012, 6, 22), [0.34, 0, 0], [0, Math.PI / 2, 0]), xform(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 12), [0.03, 0, 0], [0, 0, Math.PI / 2])]), mWhite, megaAim);
  mesh(roundedBox(0.04, 0.08, 0.03, 0.01, 2), toon(0x24242a), megaAim, [0.12, -0.06, 0]);
  // ondas de sonido
  const rings = [];
  for (let i = 0; i < 3; i++) {
    const m = toon(0xfff6d8, { transparent: true, opacity: 0.8, rimStrength: 0.2 });
    m.depthWrite = false;
    const r = mesh(new THREE.TorusGeometry(0.13, 0.018, 6, 26), m, megaAim, [0.4, 0, 0], [0, Math.PI / 2, 0]);
    r.userData.noOutline = true; r.visible = false; rings.push(r);
  }

  z.onUpdate((dt, p, S) => {
    const chain = p.fallZ + p.spineZ + p.chestZ + p.rShZ + p.rElb + p.rWr;
    mega.rotation.set(p.rShX, 0, st.megaTheta - chain);
    const on = S.action === 'summon' ? st.blast : 0;
    rings.forEach((r, i) => {
      const c = (S.time * 2.4 + i / 3) % 1;
      r.visible = on > 0.05;
      r.position.x = 0.38 + c * 0.7;
      r.scale.setScalar(1 + c * 2.2);
      r.material.opacity = 0.85 * (1 - c) * on;
    });
  });
  return z.finish();
}

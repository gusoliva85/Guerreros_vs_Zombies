// Zombi Ladrón de Raciones: ladronzuelo zombi con antifaz negro, gorra plana, camiseta a rayas bajo los
// tirantes, saco de arpillera al hombro (con latas de ración asomando) y un imán de herradura gigante con el
// que atrae raciones. Anda de puntillas, encorvado y frotándose los dedos.
// Acción extra 'collect' (~0.5 s): alza el imán bien alto y tira hacia sí (campo magnético destellando).
import * as THREE from 'three';
import { toon, glow, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, smooth, easeOutBack, rng } from './_base.js';

const COLLECT = 0.5;

function stripeTex() {
  return paintedTexture('zThiefStripes', 256, (g, S) => {
    const R = rng(4);
    g.fillStyle = '#e8e2d0'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#26232a'; for (let y = 0; y < S; y += 32) g.fillRect(0, y, S, 16);
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '40,30,20' : '255,250,230'},${0.1 * R()})`; g.fillRect(R() * S, R() * S, 3, 2); }
    for (let i = 0; i < 6; i++) { const x = R() * S, y = R() * S, r = 14 + R() * 26; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(90,70,40,0.4)'); gr.addColorStop(1, 'rgba(90,70,40,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    // remiendo y agujero
    g.fillStyle = 'rgba(20,15,20,0.9)'; g.beginPath(); g.ellipse(S * 0.62, S * 0.55, 9, 7, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(30,25,30,0.8)'; g.lineWidth = 2; g.setLineDash([5, 4]); g.strokeRect(S * 0.08, S * 0.6, 34, 30);
  }, { repeat: true });
}
function sackTex() {
  return paintedTexture('zThiefSack', 256, (g, S) => {
    const R = rng(6);
    g.fillStyle = '#b8955c'; g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(80,55,25,0.35)'; g.lineWidth = 2;
    for (let i = 0; i < S; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, S); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(S, i); g.stroke(); }
    for (let i = 0; i < 8; i++) { const x = R() * S, y = R() * S, r = 15 + R() * 30; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(70,45,20,0.4)'); gr.addColorStop(1, 'rgba(70,45,20,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    // estarcido robado del ejército: "RACIONES" tachado y "MÍO" encima
    g.save(); g.translate(S * 0.72, S * 0.5); g.scale(0.42, 0.8);
    g.fillStyle = 'rgba(40,50,30,0.85)'; g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RACIONES', 0, 0);
    g.strokeStyle = 'rgba(170,30,25,0.95)'; g.lineWidth = 7; g.beginPath(); g.moveTo(-130, -6); g.lineTo(130, 8); g.stroke();
    g.fillStyle = 'rgba(170,30,25,0.95)'; g.font = 'bold 54px sans-serif'; g.fillText('¡MÍO!', 0, -52); g.restore();
  });
}

export function build(opts = {}) {
  const st = { theta: 1.2, field: 0.25 };
  const sneakPose = (dt, S, B) => {
    const p = B.base();
    S.walkPh = (S.walkPh + dt / 1.1) % 1;
    const w = S.walkPh * Math.PI * 2, s = Math.sin(w);
    // de puntillas: rodillas altas, punteras estiradas, cuerpo agachado que sube y baja
    p.spineZ = -0.42 + 0.05 * Math.sin(2 * w); p.chestZ = -0.1; p.spineY = 0.1 * s;
    p.headZ = 0.45 + 0.05 * Math.sin(2 * w + 1); p.headY = 0.38 + 0.35 * Math.sin(w * 0.5); p.headX = 0.08 * Math.sin(w); p.jaw = 0.06;
    p.lHip = 0.25 + 0.75 * Math.max(0, s) - 0.2 * Math.max(0, -s); p.lKnee = -0.3 - 1.3 * Math.max(0, s); p.lFoot = 0.5 + 0.2 * Math.max(0, s);
    p.rHip = 0.25 + 0.75 * Math.max(0, -s) - 0.2 * Math.max(0, s); p.rKnee = -0.3 - 1.3 * Math.max(0, -s); p.rFoot = 0.5 + 0.2 * Math.max(0, -s);
    p.hipsY = -0.04 + 0.04 * Math.abs(Math.sin(w));
    // mano libre delante con dedos "frotándose"
    p.lShZ = 1.2 + 0.1 * Math.sin(2 * w); p.lShY = -0.4; p.lElb = 1.0; p.lWr = 0.4 * Math.sin(t2(S) * 14);
    st.field = 0.25;
    return p;
  };
  const t2 = (S) => S.time;
  const collectPose = (dt, S, B) => {
    const p = B.base(), t = S.at;
    const wind = smooth(0, 0.1, t) * (1 - smooth(0.1, 0.2, t)), up = smooth(0.08, 0.22, t), yank = smooth(0.28, 0.42, t), rel = smooth(0.42, 0.5, t);
    p.spineZ = -0.3 - 0.15 * wind + 0.35 * up + 0.2 * yank - 0.3 * rel; p.chestZ = 0.05 * up;
    p.headZ = 0.25 + 0.35 * up; p.headY = 0.3; p.jaw = 0.1 + 0.5 * up * (1 - rel);
    p.hipsY = -0.08 * wind + 0.03 * up - 0.03 * yank; p.sq = 1 - 0.08 * wind + 0.06 * up;
    p.lHip = 0.15 - 0.2 * yank; p.rHip = -0.2 + 0.3 * yank; p.lKnee = -0.25; p.rKnee = -0.2 - 0.3 * yank; p.lFoot = 0.2; p.rFoot = 0.2;
    p.rShZ = 1.5 + 1.55 * up - 0.4 * yank; p.rShY = -0.1; p.rElb = 0.2 + 0.5 * yank; p.rWr = 0;
    p.lShZ = 1.4 + 0.8 * up; p.lShY = 0.4; p.lElb = 0.6; p.lWr = 0.5 * Math.sin(t * 40);
    st.theta = Math.PI / 2 + 0.25 * (1 - up) + 0.3 * yank;
    st.field = 0.3 + 0.9 * smooth(0.15, 0.25, t) * (1 - rel * 0.6);
    return p;
  };

  const z = createZombie({
    seed: 23, hair: false, bandaid: false, stubble: true, mustache: true, hunch: 1.1, gait: 'drag', walkPeriod: 1.1, faceTurn: 0.4,
    armPose: [1.4, 1.4], browSlant: [-0.45, 0.55], smallLid: 0.55, bigLid: 0.2, eyeScale: 0.95,
    uniform: ['#4f5a6e', '#444e60', '#5b667a', '#3c4556'], pants: '#3f4554',
    poseMod: (p, S) => {
      const a = S.action;
      if (a === 'collect' || a === 'die') return;
      // imán en alto, por delante
      p.rShZ = 1.75 + (a === 'walk' ? 0.08 * Math.sin(S.time * 5.7) : 0); p.rShY = -0.35; p.rElb = 0.25; p.rWr = 0.1;
      st.theta = 0.75 + (a === 'eat' ? 0.4 : 0);
    },
    actions: {
      walk: { pose: sneakPose },
      collect: { dur: COLLECT, next: 'walk', blend: 0.06, pose: collectPose },
    },
    ...opts,
  });
  const { skull, chest, arms, rig, mats } = z;
  const sp = rig.spine;

  // camiseta a rayas (el uniforme se lo robó a otro): mismo material de chaqueta con otra textura
  mats.jacket.map = stripeTex(); mats.jacket.needsUpdate = true;
  mats.jacketPlain.color.set(0x2a2730);
  const mDark = toon(0x1d1a20, { rimStrength: 0.25 });
  const mCap = toon(0x3a3a40, { rim: 0xd0d8ff, rimStrength: 0.3 });
  const mSack = toon(0xffffff, { map: sackTex(), rimStrength: 0.2 });
  const mRope = toon(0x8a6a3a);
  const mRed = toon(0xd12e2a, { rim: 0xffd0c0, rimStrength: 0.45 });
  const mSilver = toon(0xd8dde0, { rim: 0xffffff, rimStrength: 0.6 });
  const mCan = toon(0x6f7a48, { rimStrength: 0.4 });
  const mField = glow(0x8fe8ff, 1.6, { transparent: true, opacity: 0.5, additive: true, depthWrite: false });

  // antifaz: banda alrededor de los ojos (los ojos asoman por delante) con nudo y colas
  {
    const band = new THREE.SphereGeometry(0.242, 28, 6, 0, Math.PI * 2, Math.PI * 0.37, Math.PI * 0.13);
    mesh(band, mDark, skull, [0, 0.0, 0], null, [1.01, 1.04, 0.99]).userData.outlineThickness = 0.008;
    const tails = group(skull, [-0.235, 0.05, 0]);
    mesh(merge([xform(new THREE.SphereGeometry(1, 8, 6), [0, 0, 0], null, [0.03, 0.028, 0.03]),
      xform(new THREE.CapsuleGeometry(0.016, 0.1, 4, 8), [-0.045, -0.05, -0.02], [0.3, 0, -0.9], [1, 1, 0.4]),
      xform(new THREE.CapsuleGeometry(0.015, 0.085, 4, 8), [-0.035, -0.06, 0.03], [-0.4, 0, -1.2], [1, 1, 0.4])]), mDark, tails);
    z.onUpdate((dt, p, S) => { tails.rotation.set(0.3 * Math.sin(S.time * 9), 0, 0.2 * Math.sin(S.time * 11)); });
  }
  // gorra plana ladeada
  mesh(merge([
    xform(new THREE.SphereGeometry(0.25, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), [0, -0.05, 0], null, [1.08, 0.7, 1.03]),
    xform(new THREE.CylinderGeometry(0.13, 0.13, 0.014, 16, 1, false, -Math.PI / 2, Math.PI), [0.19, 0.0, 0], [0, 0, -0.12], [1.1, 1, 1.3]),
    xform(new THREE.SphereGeometry(0.02, 8, 6), [0.0, 0.13, 0]),
  ]), mCap, skull, [0.0, 0.17, 0.03], [0.15, 0, 0.08]).userData.outlineThickness = 0.011;
  // tirantes
  mesh(merge([-1, 1].map((sz) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.18, 0.05, sz * 0.1], [0.21, 0.2, sz * 0.12], [0.12, 0.33, sz * 0.14], [-0.08, 0.33, sz * 0.13], [-0.19, 0.15, sz * 0.08], [-0.18, 0.04, sz * 0.06]].map((v) => new THREE.Vector3(...v))), 16, 0.014, 4))), toon(0x8a2a2a), sp);

  // saco de arpillera al hombro (lado cámara), con latas asomando
  const sackG = group(chest, [-0.2, 0.02, -0.12], [0.2, 0, 0.35]);
  {
    const g = new THREE.SphereGeometry(0.22, 18, 14);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), zz = p.getZ(i); const k = 1 + 0.08 * Math.sin(x * 22 + 1) * Math.sin(zz * 19) + 0.06 * Math.sin(y * 25 + 2); p.setXYZ(i, x * k, y * k * (y < 0 ? 1.1 : 0.9), zz * k); }
    g.computeVertexNormals();
    mesh(g, mSack, sackG, [-0.04, -0.06, 0], null, [0.9, 1.05, 1]).userData.outlineThickness = 0.012;
  }
  mesh(merge([xform(new THREE.CylinderGeometry(0.05, 0.08, 0.08, 12), [0.1, 0.2, 0.0], [0, 0, -0.6]), xform(new THREE.TorusGeometry(0.05, 0.014, 6, 12), [0.13, 0.24, 0], [Math.PI / 2, 0, -0.6])]), mRope, sackG);
  mesh(merge([xform(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 12), [0.16, 0.28, -0.03], [0.3, 0, -0.9]), xform(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 12), [0.1, 0.29, 0.05], [-0.4, 0, -0.4])]), mCan, sackG).userData.outlineThickness = 0.007;

  // imán de herradura gigante (mango a lo largo de +X; la U se abre hacia +X)
  const mag = group(arms.R.wrist, [-0.004, -0.05, 0]);
  mesh(merge([xform(new THREE.CylinderGeometry(0.022, 0.024, 0.2, 10), [0.06, 0, 0], [0, 0, Math.PI / 2])]), mDark, mag);
  const U = group(mag, [0.2, 0, 0]);
  mesh(merge([xform(new THREE.TorusGeometry(0.11, 0.045, 10, 20, Math.PI), [0.11, 0, 0], [0, 0, Math.PI / 2]),
    xform(new THREE.CylinderGeometry(0.045, 0.045, 0.09, 12), [0.155, 0.11, 0], [0, 0, Math.PI / 2]), xform(new THREE.CylinderGeometry(0.045, 0.045, 0.09, 12), [0.155, -0.11, 0], [0, 0, Math.PI / 2])]), mRed, U).userData.outlineThickness = 0.01;
  mesh(merge([xform(new THREE.CylinderGeometry(0.046, 0.046, 0.06, 12), [0.23, 0.11, 0], [0, 0, Math.PI / 2]), xform(new THREE.CylinderGeometry(0.046, 0.046, 0.06, 12), [0.23, -0.11, 0], [0, 0, Math.PI / 2])]), mSilver, U).userData.outlineThickness = 0.008;
  // campo magnético: arcos que laten delante de los polos
  const field = group(U, [0.27, 0, 0]);
  const arcs = [];
  for (let i = 0; i < 2; i++) {
    const m = mesh(new THREE.TorusGeometry(0.11 + i * 0.07, 0.008, 4, 18, Math.PI), mField, field, [0, 0, 0], [0, 0, -Math.PI / 2]);
    m.userData.noOutline = true; m.renderOrder = 3; arcs.push(m);
  }

  z.onUpdate((dt, p, S) => {
    const chain = p.fallZ + p.spineZ + p.chestZ + p.rShZ + p.rElb + p.rWr;
    if (S.action === 'die') mag.rotation.set(0, 0, -Math.PI / 2 + 0.4);
    else mag.rotation.set(0, 0.2, st.theta - chain);
    const f = S.action === 'die' ? 0 : st.field;
    arcs.forEach((m, i) => {
      const k = ((S.time * (1 + f * 2) + i * 0.5) % 1);
      m.scale.setScalar(0.6 + 1.2 * k);
      m.position.x = 0.1 * k;
      m.visible = f > 0.05;
    });
    mField.opacity = 0.2 + 0.55 * Math.min(1, f);
  });

  const inst = z.finish();
  arcs.forEach((m) => { m.castShadow = false; });
  return inst;
}

// Zombi Buzo Táctico: traje de neopreno con capucha, máscara de buceo enorme (el ojo saltón aplastado contra
// el vidrio), tanque amarillo a la espalda con arnés, cuchillo en la pantorrilla, aletas en vez de botas
// y un snorkel telescópico que siempre apunta al cielo.
//  · walk: camina levantando mucho las rodillas para no pisarse las aletas ("flap, flap").
//  · dig (bucle): nada "sumergido" boca abajo; el snorkel se estira y las aletas asoman pataleando
//    (el motor además baja el modelo).   · emerge (~0.6 s): salta fuera del agua con los brazos arriba.
//  · eat, die, hurt, idle como el resto.
import * as THREE from 'three';
import { toon, roundedBox, paintedTexture } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, smooth, dirAE, rng } from './_base.js';
import { strip, stripFeet, tube, alignUp } from './_z56.js';

const EMERGE = 0.6;

function tankTex() {
  return paintedTexture('z56tank', 256, (g, S) => {
    const R = rng(6);
    g.fillStyle = '#f2c230'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '60,40,10' : '255,250,220'},${0.1 * R()})`; g.fillRect(R() * S, R() * S, 3, 2); }
    g.fillStyle = '#20232a'; g.fillRect(0, S * 0.7, S, S * 0.07); g.fillRect(0, S * 0.2, S, S * 0.05);
    g.save(); g.translate(S * 0.5, S * 0.47); g.scale(0.55, 1); g.fillStyle = '#20232a'; g.font = 'bold 54px sans-serif'; g.textAlign = 'center'; g.fillText('O₂', 0, 0); g.restore();
    for (let i = 0; i < 5; i++) { const x = R() * S, y = R() * S; const gr = g.createRadialGradient(x, y, 0, x, y, 22); gr.addColorStop(0, 'rgba(140,70,20,0.6)'); gr.addColorStop(1, 'rgba(140,70,20,0)'); g.fillStyle = gr; g.fillRect(x - 22, y - 22, 44, 44); }
  });
}

export function build(opts = {}) {
  const flap = (dt, S, B) => {
    const p = B.base();
    S.walkPh = (S.walkPh + dt / 1.05) % 1;
    const w = S.walkPh * Math.PI * 2, s = Math.sin(w);
    // rodillas altísimas y pie plano que golpea ("flap")
    p.lHip = 0.15 + 0.75 * Math.max(0, s) - 0.25 * Math.max(0, -s); p.lKnee = -1.3 * Math.max(0, s) - 0.08; p.lFoot = 0.55 * Math.max(0, s) - 0.1 * Math.max(0, -s);
    p.rHip = 0.15 + 0.75 * Math.max(0, -s) - 0.25 * Math.max(0, s); p.rKnee = -1.3 * Math.max(0, -s) - 0.08; p.rFoot = 0.55 * Math.max(0, -s) - 0.1 * Math.max(0, s);
    p.hipsY = -0.02 + 0.03 * Math.abs(s); p.fallX = 0.09 * s; p.spineY = 0.1 * s;
    p.spineZ = -0.12 + 0.05 * Math.sin(2 * w); p.headZ = 0.18 + 0.06 * Math.sin(2 * w - 0.6); p.headX = 0.12 * s;
    p.lShZ = 1.45 + 0.15 * Math.sin(w + 1); p.rShZ = 1.3 + 0.15 * Math.sin(w + 2.5); p.lWr = -0.5; p.rWr = -0.5;
    p.jaw = 0.15 + 0.12 * Math.max(0, Math.sin(2 * w));
    return p;
  };
  const swim = (dt, S, B) => {
    const p = B.base(), t = S.time;
    const k = Math.sin(t * 9);
    p.pivY = 0.6; p.pivX = 0; p.fallZ = -1.48 + 0.04 * Math.sin(t * 4.5); p.fallX = 0.05 * Math.sin(t * 2.2);
    p.spineZ = 0.05; p.chestZ = 0; p.hipsY = 0;
    p.headZ = 1.15; p.headX = 0.05 * Math.sin(t * 2); p.headY = 0.35; p.jaw = 0.08;
    // patada de crol: las aletas suben y asoman
    p.lHip = -0.15 + 0.35 * k; p.lKnee = -1.1 - 0.4 * k; p.lFoot = -0.6;
    p.rHip = -0.15 - 0.35 * k; p.rKnee = -1.1 + 0.4 * k; p.rFoot = -0.6;
    // brazos pegados al cuerpo, como un torpedo
    p.lShZ = -0.1; p.rShZ = -0.1; p.lShY = 0.1; p.rShY = -0.1; p.lElb = 0; p.rElb = 0; p.lWr = 0.2; p.rWr = 0.2;
    return p;
  };
  const emerge = (dt, S, B) => {
    const p = B.walk(0), u = S.at / EMERGE;
    const up = Math.sin(Math.min(1, u * 1.4) * Math.PI); // salto
    p.hipsY = 0.16 * up - 0.06 * smooth(0.75, 1, u) * (1 - smooth(0.9, 1, u));
    p.sq = 1 + 0.12 * up - 0.1 * (1 - smooth(0, 0.18, u));
    p.lShZ = 2.9 * up + 1.4 * (1 - up); p.rShZ = 2.7 * up + 1.3 * (1 - up); p.lElb = 0.3; p.rElb = 0.3;
    p.lHip = 0.4 * up; p.rHip = 0.2 * up; p.lKnee = -0.7 * up; p.rKnee = -0.4 * up; p.lFoot = 0.4 * up; p.rFoot = 0.3 * up;
    p.headZ = -0.2 * up + 0.2; p.jaw = 0.5 * up + 0.1; p.spineZ = 0.15 * up - 0.12;
    return p;
  };
  const z = createZombie({
    seed: 29, hair: false, bandaid: false, hunch: 0.6, gait: 'drag', bareShin: false, walkPeriod: 1.05, faceTurn: 0.4,
    armPose: [1.45, 1.3], browSlant: [0.5, -0.35], eyeScale: 1.05, eyePush: 0.01,
    uniform: ['#283441', '#202a35', '#2f3d4c', '#1c2430'], pants: '#26303b', skin: '#8db7a4',
    actions: {
      walk: { pose: flap },
      dig: { pose: swim, blend: 0.3 },
      emerge: { pose: emerge, dur: EMERGE, next: 'walk', blend: 0.08 },
    },
    ...opts,
  });
  const { rig, skull, chest, legs, mats } = z;
  strip(z, { tag: true, chain: true, buttons: true, epaulettes: true, patches: true, lace: true });
  stripFeet(z);

  const mRubber = toon(0x1c2129, { rim: 0x9fd8ff, rimStrength: 0.35 });
  const mTeal = toon(0x1fa6a0, { rim: 0xc8fff8, rimStrength: 0.4 });
  const mFin = toon(0x1f9e8e, { rim: 0xc8fff8, rimStrength: 0.35 });
  const mOrange = toon(0xff6a1a, { rimStrength: 0.35 });
  const mTank = toon(0xffffff, { map: tankTex(), rim: 0xfff0c0, rimStrength: 0.4 });
  const mSteel = toon(0xb9c2c6, { rim: 0xffffff, rimStrength: 0.5 });
  const mGlass = toon(0xb8ecff, { transparent: true, opacity: 0.3, rim: 0xffffff, rimStrength: 1.0 });
  mGlass.depthWrite = false; mGlass.side = THREE.DoubleSide;

  // ---------- aletas (sustituyen las botas)
  {
    const fin = roundedBox(0.4, 0.022, 0.2, 0.01, 2);
    const p = fin.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i); const k = 0.75 + Math.max(0, x) * 1.6; p.setZ(i, p.getZ(i) * k); p.setY(i, p.getY(i) + Math.max(0, x - 0.05) * Math.max(0, x - 0.05) * 0.8); }
    fin.computeVertexNormals();
    const shoe = roundedBox(0.16, 0.08, 0.12, 0.035, 2);
    for (const sd of ['L', 'R']) {
      const a = legs[sd].ankle;
      mesh(merge([xform(shoe, [0.02, -0.03, 0]), xform(new THREE.CylinderGeometry(0.058, 0.064, 0.07, 12), [0, 0.03, 0])]), mRubber, a);
      mesh(fin, mFin, a, [0.2, -0.055, 0]).userData.outlineThickness = 0.009;
    }
  }
  // cuchillo en la pantorrilla del lado cámara
  mesh(merge([xform(roundedBox(0.045, 0.12, 0.022, 0.01, 2), [0, 0, 0]), xform(roundedBox(0.03, 0.06, 0.03, 0.008, 1), [0, 0.085, 0])]), mOrange, legs.L.knee, [0.0, -0.07, -0.07], [0, 0, 0.15]).userData.outlineThickness = 0.007;

  // ---------- capucha de neopreno
  mesh(new THREE.SphereGeometry(0.252, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.4), mRubber, skull, [-0.02, 0.025, 0], [0, 0, 0.42], [1, 1.07, 0.98]).userData.outlineThickness = 0.01;
  // ---------- máscara: vidrio curvo enorme sobre los dos ojos + marco + correa
  {
    // máscara ovalada plana delante de la cara, algo girada hacia la cámara
    const n = dirAE(-0.12, 0.14);
    const mg = group(skull);
    mg.position.copy(n.clone().multiplyScalar(0.285));
    mg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    const fr = mesh(new THREE.TorusGeometry(0.13, 0.03, 8, 28), mTeal, mg, null, null, [1.5, 0.82, 1.3]);
    fr.userData.outlineThickness = 0.009;
    const gl = mesh(new THREE.CircleGeometry(0.13, 24), mGlass, mg, [0, 0, 0.004], null, [1.5, 0.82, 1]);
    gl.userData.noOutline = true; gl.renderOrder = 3;
    // faldón de goma bajo la nariz
    mesh(new THREE.SphereGeometry(0.06, 12, 8), mTeal, mg, [0.03, -0.1, -0.02], null, [1.1, 0.55, 0.7]);
  }
  mesh(new THREE.TorusGeometry(0.248, 0.02, 6, 30), mTeal, skull, [-0.02, 0.04, 0], [Math.PI / 2, -0.15, 0]).userData.outlineThickness = 0.007;
  // ---------- snorkel telescópico (siempre vertical)
  const snBase = group(skull, [0.05, 0.02, -0.26]);
  const snUp = group(snBase);
  const snTube = group(snUp);
  mesh(merge([
    xform(new THREE.CylinderGeometry(0.022, 0.022, 0.3, 10), [0, 0.15, 0]),
    xform(new THREE.TorusGeometry(0.035, 0.022, 6, 10, Math.PI / 2), [0.035, 0.0, 0], [0, 0, Math.PI]),
  ]), mOrange, snTube).userData.outlineThickness = 0.008;
  const snTip = group(snUp, [0, 0.3, 0]);
  mesh(merge([xform(new THREE.CylinderGeometry(0.034, 0.026, 0.06, 10), [0, 0.03, 0]), xform(new THREE.TorusGeometry(0.03, 0.009, 5, 12), [0, 0.06, 0], [Math.PI / 2, 0, 0])]), mRubber, snTip).userData.outlineThickness = 0.008;

  // ---------- tanque a la espalda con válvula y arnés
  const tank = group(chest, [-0.25, -0.1, 0.02], [0, 0, -0.12]);
  mesh(new THREE.CapsuleGeometry(0.09, 0.26, 8, 16), mTank, tank).userData.outlineThickness = 0.011;
  mesh(merge([
    xform(new THREE.CylinderGeometry(0.025, 0.03, 0.06, 10), [0, 0.2, 0]),
    xform(new THREE.TorusGeometry(0.03, 0.01, 6, 12), [0, 0.24, 0], [0, Math.PI / 2, 0]),
    xform(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 8), [0.04, 0.22, 0], [0, 0, Math.PI / 2]),
  ]), mSteel, tank).userData.outlineThickness = 0.007;
  mesh(merge([
    tube([[-0.18, 0.1, -0.12], [-0.02, 0.12, -0.17], [0.14, 0.06, -0.15], [0.2, -0.12, -0.11], [0.12, -0.3, -0.1]], 0.016, 14, 5),
    tube([[-0.18, 0.1, 0.12], [-0.02, 0.12, 0.17], [0.14, 0.06, 0.15], [0.2, -0.12, 0.11], [0.12, -0.3, 0.1]], 0.016, 14, 5),
    xform(roundedBox(0.05, 0.05, 0.03, 0.01, 1), [0.205, -0.1, 0]),
  ]), mRubber, chest);
  // franja fluorescente del traje en el pecho (lado cámara)
  mesh(roundedBox(0.2, 0.035, 0.02, 0.01, 2), mTeal, chest, [0.02, -0.04, -0.175], [0, 0.1, -0.3]).userData.outlineThickness = 0.006;

  let snLen = 1;
  z.onUpdate((dt, p, S) => {
    const sub = S.action === 'dig' ? 1 : 0;
    snLen += ((sub ? 2.4 : 1) - snLen) * Math.min(1, dt * 6);
    rig.root.updateMatrixWorld(true);
    alignUp(snUp, rig.root, 1);
    snTube.scale.y = snLen; snTip.position.y = 0.3 * snLen;
    snTip.rotation.z = 0.15 * Math.sin(S.time * 6) * sub;
  });
  return z.finish();
}

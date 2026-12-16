// Zombi Robot: un zombi que se cree robot, embutido en un exoesqueleto de chatarra soldada: caldera-pecho con
// diales, rejilla de altavoz y piloto rojo, chimeneas a la espalda, mangueras de aspiradora en los brazos,
// hombreras de tapa de olla, conductos en los muslos y una olla por casco con antena y bombilla.
// Anda tieso, a tirones, con los brazos rectos al frente.
//  · Armadura metal: setArmorStage(1) abolladuras + un dial saltado + piloto que falla;
//    (2) la puerta del pecho cuelga abierta mostrando cables que chispean, antena doblada.
//  · detach('armor') suelta la caldera (con chimeneas y puerta); hombreras, mangueras y conductos desaparecen.
//  · walk, eat, die, hurt, idle.
import * as THREE from 'three';
import { toon, glow, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, dentGeometry, swapGeo, rng } from './_base.js';
import { strip, plateTex, tube } from './_z56.js';

const BW = 0.46, BH = 0.42, BD = 0.48;
let G = null;
function geos() {
  if (G) return G;
  const box = roundedBox(BW, BH, BD, 0.06, 3);
  G = {
    box: [
      box,
      dentGeometry(box, [{ at: [0.22, 0.1, -0.18], r: 0.08, depth: 0.03 }, { at: [-0.1, 0.18, -0.24], r: 0.07, depth: 0.025 }]),
      dentGeometry(box, [{ at: [0.22, 0.1, -0.18], r: 0.1, depth: 0.055 }, { at: [-0.1, 0.18, -0.24], r: 0.09, depth: 0.05 }, { at: [0.1, -0.15, 0.24], r: 0.08, depth: 0.04 }, { at: [-0.2, 0.0, 0.2], r: 0.09, depth: 0.05 }]),
    ],
  };
  // manguera corrugada (aros)
  const rings = [];
  for (let i = 0; i < 6; i++) rings.push(xform(new THREE.TorusGeometry(0.068, 0.02, 6, 14), [0, -0.01 - i * 0.026, 0], [Math.PI / 2, 0, 0]));
  G.hose = merge(rings);
  return G;
}

export function build(opts = {}) {
  let armored = true;
  const z = createZombie({
    seed: 47, hair: false, bandaid: false, hunch: 0.55, gait: 'drag', walkPeriod: 1.5, faceTurn: 0.38,
    armPose: [1.6, 1.55], browSlant: [-0.2, 0.45], smallLid: 0.3, eyeScale: 1.05, bareShin: false,
    uniform: ['#4f5a66', '#434c57', '#5e6875', '#3a424c'], pants: '#454c55',
    poseMod: (p, S) => {
      if (!armored || S.action === 'die') return;
      // movimientos "robóticos": brazos rectos y cabeza que gira a saltos
      if (S.action === 'walk' || S.action === 'idle') {
        const step = Math.floor(S.time * 2) % 4;
        p.headY = 0.2 + [0, 0.25, 0, -0.15][step];
        p.lElb = 0.0; p.rElb = 0.0; p.lWr = -0.15; p.rWr = -0.15; p.lShY = 0.1; p.rShY = -0.1;
        p.spineY *= 0.3; p.spineX *= 0.3;
      }
    },
    ...opts,
  });
  const { rig, skull, chest, arms, legs, mats } = z;
  strip(z, { tag: true, chain: true, buttons: true, epaulettes: true, patches: true, belt: true, lace: true });
  const g = geos();

  const mBox = toon(0xffffff, { map: plateTex('robot', '#8d9aa2', { panel: [[0.05, 0.1, 0.4, 0.75], [0.55, 0.1, 0.4, 0.75]], rivets: [0.06, 0.94], hazard: [[0.82, 0.09]], rust: 10, seed: 21, text: [{ s: 'ROBO-Z', x: 0.75, y: 0.45, size: 34, color: '#e8e0c0', sx: 0.7 }] }), rim: 0xe0f0ff, rimStrength: 0.4 });
  const mSteel = toon(0xb3bcc2, { rim: 0xffffff, rimStrength: 0.5 });
  const mDark = toon(0x2a2e34, { rimStrength: 0.3 });
  const mHose = toon(0x8f9599, { rim: 0xffffff, rimStrength: 0.4 });
  const mCopper = toon(0xc97a3a, { rim: 0xffd0a0, rimStrength: 0.4 });
  const mDial = toon(0xf0ead6);
  const mPot = toon(0xc4c9cc, { rim: 0xffffff, rimStrength: 0.6 });
  const mLamp = glow(0xff3020, 2.2);
  const mBulb = glow(0xffd040, 2.2);
  const mSpark = glow(0x9ff6ff, 3, { transparent: true, opacity: 1 });
  const mWireR = toon(0xd23a2a), mWireB = toon(0x2a6ad2);

  // ---------------- caldera-pecho (armadura)
  const armorG = group(rig.spine, [0.0, 0.17, 0]);
  const box = mesh(g.box[0], mBox, armorG, [0, 0, 0]);
  box.userData.outlineThickness = 0.013;
  // frente (+X): rejilla de altavoz, diales, piloto
  const front = group(armorG, [BW / 2, 0, 0]);
  mesh(merge([
    ...[0, 1, 2, 3].map((i) => xform(roundedBox(0.012, 0.014, 0.16, 0.005, 1), [0.006, -0.06 - i * 0.03, 0.04])),
    xform(roundedBox(0.02, 0.13, 0.19, 0.01, 1), [0.0, -0.105, 0.04]),
  ]), mDark, front).userData.outlineThickness = 0.005;
  // puerta lateral del lado cámara (estado 2 cuelga abierta) + cables y chispa detrás
  const hinge = group(armorG, [0.16, -0.05, -BD / 2 - 0.004]);
  mesh(roundedBox(0.24, 0.22, 0.018, 0.012, 2), mSteel, hinge, [-0.13, 0.02, 0]).userData.outlineThickness = 0.008;
  // diales en la puerta (lado cámara)
  const dials = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.025, 14), mDial, hinge, [-0.19, 0.06, -0.015], [Math.PI / 2, 0, 0]);
  dials.userData.outlineThickness = 0.006;
  const dial2 = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.025, 14), mDial, hinge, [-0.08, 0.07, -0.015], [Math.PI / 2, 0, 0]);
  dial2.userData.outlineThickness = 0.006;
  const needles = mesh(merge([xform(roundedBox(0.006, 0.04, 0.004, 0.002, 1), [0, 0.016, 0]), xform(roundedBox(0.006, 0.03, 0.004, 0.002, 1), [0.11, 0.024, 0], [0, 0, -1.0])]), mDark, hinge, [-0.19, 0.06, -0.03]);
  needles.userData.noOutline = true;
  // botonera de colores
  mesh(merge([0, 1, 2].map((i) => xform(roundedBox(0.035, 0.03, 0.02, 0.008, 1), [-0.21 + i * 0.05, -0.05, -0.012]))), mWireR, hinge).userData.outlineThickness = 0.005;
  // sirena roja en la esquina superior delantera
  const lampBase = mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.03, 14), mSteel, armorG, [0.13, BH / 2 + 0.01, -0.13]);
  const lamp = mesh(new THREE.SphereGeometry(0.05, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mLamp, armorG, [0.13, BH / 2 + 0.025, -0.13]);
  const wires = mesh(merge([
    tube([[0.12, 0.05, -0.2], [0.05, -0.02, -0.25], [-0.02, -0.08, -0.2], [-0.08, -0.12, -0.24]], 0.012, 12, 5),
  ]), mWireR, armorG);
  const wires2 = mesh(tube([[0.1, -0.1, -0.2], [0.04, -0.05, -0.26], [-0.05, 0.02, -0.25], [-0.1, 0.06, -0.21]], 0.012, 12, 5), mWireB, armorG);
  const spark = mesh(new THREE.OctahedronGeometry(0.04, 0), mSpark, armorG, [-0.08, -0.12, -0.25]);
  wires.visible = wires2.visible = spark.visible = false;
  // chimeneas a la espalda
  const pipes = mesh(merge([
    xform(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 10), [-BW / 2 - 0.02, 0.2, -0.1]),
    xform(new THREE.CylinderGeometry(0.045, 0.035, 0.05, 10), [-BW / 2 - 0.02, 0.37, -0.1]),
    xform(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 10), [-BW / 2 - 0.02, 0.15, 0.1]),
    xform(new THREE.CylinderGeometry(0.04, 0.03, 0.04, 10), [-BW / 2 - 0.02, 0.28, 0.1]),
  ]), mCopper, armorG);
  pipes.userData.outlineThickness = 0.008;
  // bocanadas de humo
  const mSmoke = toon(0xd8d8d8, { transparent: true, opacity: 0.8, rimStrength: 0.1 });
  const puff = mesh(new THREE.IcosahedronGeometry(0.05, 1), mSmoke, armorG, [-BW / 2 - 0.02, 0.45, -0.1]);
  puff.userData.noOutline = true;

  // ---------------- piezas del traje fuera de la caldera
  const extras = [];
  for (const sd of ['L', 'R']) {
    const sz = sd === 'L' ? -1 : 1;
    const pad = mesh(new THREE.SphereGeometry(0.1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mPot, arms[sd].sh, [0, 0.02, 0], [sz * 0.3, 0, 0], [1, 0.75, 1]);
    pad.userData.outlineThickness = 0.01; extras.push(pad);
    const hose = mesh(g.hose, mHose, arms[sd].sh, [0, -0.03, 0]); hose.userData.outlineThickness = 0.006; extras.push(hose);
    const duct = mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.15, 14, 1, true), mSteel, legs[sd].leg, [0, -0.08, 0]);
    duct.material.side = THREE.DoubleSide; duct.userData.outlineThickness = 0.008; extras.push(duct);
  }

  // ---------------- olla-casco con asas, antena y bombilla (se queda puesta)
  const pot = group(skull, [-0.01, 0.19, 0], [0, 0, 0.12]);
  mesh(new THREE.CylinderGeometry(0.2, 0.215, 0.17, 22), mPot, pot, [0, 0.03, 0]).userData.outlineThickness = 0.011;
  mesh(merge([
    xform(new THREE.TorusGeometry(0.22, 0.015, 6, 26), [0, -0.05, 0], [Math.PI / 2, 0, 0]),
    xform(new THREE.TorusGeometry(0.04, 0.012, 6, 10, Math.PI), [0, 0.06, -0.22], [0, 0, 0]),
    xform(new THREE.TorusGeometry(0.04, 0.012, 6, 10, Math.PI), [0, 0.06, 0.22], [0, 0, 0]),
  ]), mDark, pot).userData.outlineThickness = 0.006;
  const antP = group(pot, [0.0, 0.115, 0]);
  mesh(merge([xform(new THREE.CylinderGeometry(0.007, 0.007, 0.16, 6), [0, 0.08, 0]), xform(new THREE.CylinderGeometry(0.025, 0.02, 0.025, 10), [0, 0.01, 0])]), mDark, antP).userData.outlineThickness = 0.005;
  const bulb = mesh(new THREE.SphereGeometry(0.03, 10, 8), mBulb, antP, [0, 0.18, 0]);

  let stage = 0;
  z.setArmor({
    object: armorG,
    setStage(n) {
      stage = n;
      swapGeo(box, g.box[n]);
      dial2.visible = n < 1;
      hinge.rotation.set(n >= 2 ? -1.2 : 0, n >= 2 ? 0.35 : 0, n >= 2 ? -0.5 : 0);
      wires.visible = wires2.visible = n >= 2;
      antP.rotation.z = n >= 2 ? -0.9 : n * 0.25;
      armorG.rotation.set(n * 0.04, 0, -n * 0.03);
    },
    onDetach() { armored = false; extras.forEach((e) => (e.visible = false)); },
  });

  z.onUpdate((dt, p, S) => {
    const t = S.time;
    // piloto: firme / parpadeante según el daño
    const on = stage === 0 ? 1 : stage === 1 ? (Math.sin(t * 13) > -0.6 ? 1 : 0.15) : (Math.sin(t * 23) * Math.sin(t * 7) > 0 ? 1 : 0.1);
    lamp.scale.setScalar(0.6 + 0.4 * on);
    bulb.scale.setScalar(Math.sin(t * 5) > 0 ? 1 : 0.55);
    spark.visible = stage >= 2 && Math.sin(t * 31) > 0.3;
    spark.rotation.set(t * 9, t * 7, 0); spark.scale.setScalar(0.6 + 0.6 * Math.abs(Math.sin(t * 41)));
    needles.rotation.z = 0.25 * Math.sin(t * (stage ? 9 : 2));
    // humo en bucle que sube y se disipa
    const k = (t * 0.9) % 1;
    puff.position.set(-BW / 2 - 0.02 - k * 0.12, 0.42 + k * 0.32, -0.1);
    puff.scale.setScalar(0.6 + k * 1.6); mSmoke.opacity = 0.75 * (1 - k);
    mSmoke.color.setHex(stage >= 2 ? 0x55514c : 0xd8d8d8);
  });
  return z.finish();
}

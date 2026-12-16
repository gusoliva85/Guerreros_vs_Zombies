// Zombi Mecha Granadero: un zombi a los mandos de un mini-mecha de asalto: casco-cabina blindado con
// barra antivuelco, lanzagranadas de 6 tubos en el hombro, dos brazos-pistón hidráulicos con pinzas
// enormes, muslos acorazados y pies de mecha. El zombi maneja dos palancas y saca la cabeza por arriba.
//  · walk: pasos pesados, pistones bombeando.  · jump (~0.6 s; también 'shoot', que es lo que usa el motor
//    al empujar): se agacha, salta, pisotea y dispara los dos pistones hacia delante.
//  · Armadura metal: setArmorStage(1) abolladuras + una pinza sin dedo; (2) barra doblada, lanzagranadas
//    colgando, un brazo-pistón caído y chispas.  · detach('armor') suelta la cabina (con brazos y
//    lanzagranadas); las piezas de las piernas desaparecen y el zombi sigue a pie.
//  · eat, die, hurt, idle.
import * as THREE from 'three';
import { toon, glow, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, dentGeometry, swapGeo, smooth } from './_base.js';
import { strip, stripFeet, plateTex } from './_z56.js';

const JUMP = 0.6;
let G = null;
function geos() {
  if (G) return G;
  // casco-cabina: caja con frente en cuña
  const hull = roundedBox(0.52, 0.36, 0.56, 0.07, 3);
  { const p = hull.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); if (x > 0) p.setX(i, x + (0.18 - y) * 0.18 * (x / 0.26)); } hull.computeVertexNormals(); }
  G = { hull: [hull, dentGeometry(hull, [{ at: [0.28, 0.05, -0.2], r: 0.08, depth: 0.03 }, { at: [-0.1, 0.15, -0.28], r: 0.07, depth: 0.03 }]),
    dentGeometry(hull, [{ at: [0.28, 0.05, -0.2], r: 0.1, depth: 0.06 }, { at: [-0.1, 0.15, -0.28], r: 0.09, depth: 0.055 }, { at: [0.2, -0.12, 0.25], r: 0.09, depth: 0.05 }, { at: [0.0, 0.18, 0.15], r: 0.08, depth: 0.045 }])] };
  // pinza: 3 dedos gruesos
  const fing = merge([xform(roundedBox(0.09, 0.035, 0.04, 0.015, 1), [0.045, 0, 0]), xform(roundedBox(0.06, 0.032, 0.038, 0.014, 1), [0.1, -0.015, 0], [0, 0, -0.5])]);
  G.claw3 = merge([xform(fing, [0.03, 0.03, 0], [0, 0, 0.35]), xform(fing, [0.03, -0.025, -0.035], [0.5, 0, -0.35]), xform(fing, [0.03, -0.025, 0.035], [-0.5, 0, -0.35])]);
  G.claw2 = merge([xform(fing, [0.03, 0.03, 0], [0, 0, 0.35]), xform(fing, [0.03, -0.025, 0.035], [-0.5, 0, -0.35])]);
  return G;
}

export function build(opts = {}) {
  let armored = true;
  const jumpPose = (dt, S, B) => {
    const p = B.base(), u = S.at;
    const crouch = smooth(0, 0.14, u) * (1 - smooth(0.14, 0.24, u));
    const air = smooth(0.14, 0.26, u) * (1 - smooth(0.32, 0.4, u));
    const land = smooth(0.36, 0.42, u) * (1 - smooth(0.45, 0.6, u));
    p.hipsY = -0.1 * crouch + 0.16 * air - 0.09 * land;
    p.sq = 1 - 0.1 * crouch + 0.08 * air - 0.12 * land;
    p.lHip = 0.5 * crouch + 0.2 * air + 0.55 * land; p.lKnee = -1.0 * crouch - 0.3 * air - 1.0 * land; p.lFoot = 0.5 * (crouch + land);
    p.rHip = 0.5 * crouch - 0.1 * air + 0.45 * land; p.rKnee = -1.0 * crouch - 0.6 * air - 0.9 * land; p.rFoot = 0.5 * (crouch + land);
    p.spineZ = -0.15 - 0.15 * crouch + 0.1 * air - 0.2 * land; p.headZ = 0.25 + 0.2 * crouch - 0.2 * air + 0.3 * land; p.jaw = 0.2 + 0.5 * air + 0.3 * land;
    p.fallX = 0.05 * Math.sin(u * 40) * land;
    return p;
  };
  const z = createZombie({
    seed: 61, hair: false, bandaid: true, stubble: true, hunch: 0.5, gait: 'heavy', walkPeriod: 1.45, faceTurn: 0.36, scale: 1.04,
    armPose: [1.0, 1.0], browSlant: [-0.3, 0.55], smallLid: 0.4, bareShin: false,
    uniform: ['#5b6a4a', '#4e5c3e', '#6b7a58', '#424f35'], pants: '#4a5240',
    poseMod: (p, S) => {
      if (!armored || S.action === 'die') return;
      // manos en las palancas de mando
      p.lShZ = 0.55; p.lShY = 0.15; p.lShX = 0; p.lElb = 1.25; p.lWr = 0.2;
      p.rShZ = 0.55; p.rShY = -0.15; p.rShX = 0; p.rElb = 1.25; p.rWr = 0.2;
      p.headY = Math.min(p.headY, 0.5);
    },
    actions: { jump: { pose: jumpPose, dur: JUMP, next: 'walk', blend: 0.08 }, shoot: { pose: jumpPose, dur: JUMP, next: 'walk', blend: 0.08 } },
    ...opts,
  });
  const { rig, skull, legs, mats } = z;
  strip(z, { tag: true, chain: true, buttons: true, epaulettes: true, patches: true, belt: true });
  stripFeet(z);
  const g = geos();

  const mHull = toon(0xffffff, { map: plateTex('mecha', '#7a8a4e', { panel: [[0.04, 0.06, 0.44, 0.88], [0.52, 0.06, 0.44, 0.88]], rivets: [0.05, 0.95], hazard: [[0.78, 0.1]], rust: 8, seed: 44, text: [{ s: 'M-1', x: 0.74, y: 0.42, size: 56, color: '#f0e6c4', sx: 0.75 }] }), rim: 0xf0ffd0, rimStrength: 0.35 });
  const mArmor = toon(0x76864a, { rim: 0xf0ffd0, rimStrength: 0.35 });
  const mDark = toon(0x2a2c2a, { rimStrength: 0.3 });
  const mSteel = toon(0xb2bbbf, { rim: 0xffffff, rimStrength: 0.55 });
  const mYellow = toon(0xe8b330, { rim: 0xfff0c0, rimStrength: 0.4 });
  const mRed = toon(0xd23a2a);
  const mSpark = glow(0xfff2a0, 3);
  const mSmoke = toon(0x9a9a96, { transparent: true, opacity: 0.8, rimStrength: 0.1 });

  // ---------------- cabina (armadura): casco, barra antivuelco, palancas, lanzagranadas, brazos-pistón
  const armorG = group(rig.spine, [0.02, 0.16, 0]);
  const hull = mesh(g.hull[0], mHull, armorG); hull.userData.outlineThickness = 0.013;
  // rejillas y faro delantero
  mesh(merge([
    ...[0, 1, 2].map((i) => xform(roundedBox(0.015, 0.02, 0.2, 0.006, 1), [0.31, -0.06 - i * 0.04, 0.08], [0, 0, -0.18])),
    xform(new THREE.CylinderGeometry(0.045, 0.05, 0.04, 12), [0.3, 0.08, -0.17], [0, 0, Math.PI / 2 - 0.18]),
  ]), mDark, armorG).userData.outlineThickness = 0.005;
  mesh(new THREE.CircleGeometry(0.036, 12), toon(0xfff0b0, { emissive: 0xffd060, emissiveIntensity: 0.7 }), armorG, [0.325, 0.08, -0.17], [0, Math.PI / 2, 0.18]).userData.noOutline = true;
  // palancas de mando
  mesh(merge([
    xform(new THREE.CylinderGeometry(0.01, 0.01, 0.1, 6), [0.16, 0.21, -0.2], [0, 0, -0.3]), xform(new THREE.SphereGeometry(0.025, 8, 6), [0.175, 0.26, -0.2]),
    xform(new THREE.CylinderGeometry(0.01, 0.01, 0.1, 6), [0.16, 0.21, 0.2], [0, 0, -0.3]), xform(new THREE.SphereGeometry(0.025, 8, 6), [0.175, 0.26, 0.2]),
  ]), mRed, armorG).userData.outlineThickness = 0.005;
  // barra antivuelco sobre la cabeza
  const bar = group(armorG, [-0.15, 0.17, 0]);
  mesh(new THREE.TorusGeometry(0.26, 0.022, 8, 24, Math.PI), mYellow, bar, [0, 0, 0], [0, 0, 0]).userData.outlineThickness = 0.007;
  bar.children[0].rotation.set(0, Math.PI / 2, 0); bar.children[0].scale.set(1.05, 1.15, 1);
  // lanzagranadas de 6 tubos en el hombro derecho (lado opuesto a cámara, asoma por encima)
  const launcher = group(armorG, [-0.05, 0.27, 0.26], [0, 0, 0.25]);
  mesh(roundedBox(0.22, 0.13, 0.15, 0.03, 2), mArmor, launcher).userData.outlineThickness = 0.009;
  mesh(merge([0, 1, 2].flatMap((i) => [0, 1].map((j) => xform(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 10), [0.115, -0.03 + j * 0.06, -0.045 + i * 0.045], [0, 0, Math.PI / 2])))), mDark, launcher).userData.noOutline = true;
  // escape con humo
  const ex = mesh(merge([xform(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 10), [-0.28, 0.12, -0.18]), xform(new THREE.CylinderGeometry(0.04, 0.03, 0.04, 10), [-0.28, 0.24, -0.18])]), mDark, armorG);
  ex.userData.outlineThickness = 0.006;
  const puff = mesh(new THREE.IcosahedronGeometry(0.05, 1), mSmoke, armorG, [-0.28, 0.3, -0.18]); puff.userData.noOutline = true;
  // brazos-pistón
  const parms = [];
  for (const sz of [-1, 1]) {
    const sh = group(armorG, [0.0, 0.06, sz * 0.33]);
    mesh(new THREE.SphereGeometry(0.075, 14, 10), mSteel, sh).userData.outlineThickness = 0.008;
    const up = group(sh, [0, 0, 0], [0, 0, -0.5]);
    mesh(merge([xform(new THREE.CylinderGeometry(0.055, 0.055, 0.24, 14), [0.13, 0, 0], [0, 0, Math.PI / 2]), xform(new THREE.TorusGeometry(0.058, 0.012, 6, 14), [0.24, 0, 0], [0, Math.PI / 2, 0])]), mArmor, up).userData.outlineThickness = 0.009;
    const rod = group(up, [0.24, 0, 0]);
    mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.2, 10), mSteel, rod, [0.05, 0, 0], [0, 0, Math.PI / 2]).userData.outlineThickness = 0.006;
    const hand = group(rod, [0.15, 0, 0]);
    mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.05, 12), mDark, hand, [0.0, 0, 0], [0, 0, Math.PI / 2]);
    const claw = mesh(g.claw3, mYellow, hand, [0.01, 0, 0]); claw.userData.outlineThickness = 0.008;
    parms.push({ sh, up, rod, hand, claw, sz });
  }
  const sparks = mesh(new THREE.OctahedronGeometry(0.04, 0), mSpark, armorG, [0.0, 0.08, -0.36]); sparks.visible = false;

  // ---------------- piernas de mecha (desaparecen con la armadura)
  const legParts = [];
  for (const sd of ['L', 'R']) {
    const th = mesh(roundedBox(0.2, 0.17, 0.19, 0.05, 2), mArmor, legs[sd].leg, [0.02, -0.08, 0]);
    th.userData.outlineThickness = 0.009; legParts.push(th);
    const ft = mesh(merge([
      xform(roundedBox(0.3, 0.07, 0.2, 0.03, 2), [0.05, -0.035, 0]),
      xform(roundedBox(0.09, 0.05, 0.07, 0.02, 1), [0.22, -0.045, -0.06], [0, 0.3, 0]),
      xform(roundedBox(0.09, 0.05, 0.07, 0.02, 1), [0.22, -0.045, 0.06], [0, -0.3, 0]),
      xform(new THREE.CylinderGeometry(0.075, 0.085, 0.1, 12), [0, 0.03, 0]),
    ]), mDark, legs[sd].ankle);
    ft.userData.outlineThickness = 0.009; legParts.push(ft);
  }
  // botas normales para cuando pierde el mecha (ocultas mientras tanto)
  const plainBoots = [];
  for (const sd of ['L', 'R']) { const b = mesh(merge([xform(roundedBox(0.22, 0.1, 0.14, 0.045, 2), [0.045, -0.02, 0]), xform(new THREE.CylinderGeometry(0.06, 0.066, 0.08, 12), [0, 0.025, 0])]), mats.boot, legs[sd].ankle); b.visible = false; plainBoots.push(b); }

  let stage = 0;
  z.setArmor({
    object: armorG,
    setStage(n) {
      stage = n;
      swapGeo(hull, g.hull[n]);
      swapGeo(parms[0].claw, n >= 1 ? g.claw2 : g.claw3);
      bar.rotation.set(n >= 2 ? 0.35 : 0, 0, n >= 2 ? -0.25 : 0);
      launcher.rotation.set(n >= 2 ? 0.5 : 0, 0, n >= 2 ? -0.6 : 0.25);
      armorG.rotation.set(n * 0.03, 0, -n * 0.03);
    },
    onDetach() { armored = false; legParts.forEach((m) => (m.visible = false)); plainBoots.forEach((m) => (m.visible = true)); },
  });

  z.onUpdate((dt, p, S) => {
    const t = S.time, a = S.action;
    // brazos-pistón: bombean al caminar, golpe doble en jump/shoot, caídos al morir
    parms.forEach((pa, i) => {
      let swingZ = -0.5, ext = 0.04;
      if (a === 'walk') { const w = S.walkPh * Math.PI * 2 + i * Math.PI; swingZ = -0.55 + 0.25 * Math.sin(w); ext = 0.05 + 0.05 * Math.sin(w + 1); }
      else if (a === 'eat') { const e = (t / 0.62) * Math.PI * 2 + i * 2; swingZ = -0.15 + 0.2 * Math.sin(e); ext = 0.08 + 0.07 * Math.max(0, Math.sin(e)); }
      else if (a === 'jump' || a === 'shoot') { const u = S.at; const punch = smooth(0.28, 0.36, u) * (1 - smooth(0.45, 0.6, u)); swingZ = -0.9 * smooth(0, 0.2, u) * (1 - punch) + 0.05 * punch; ext = 0.02 + 0.16 * punch; }
      else if (a === 'die') { swingZ = -0.5 - 0.9 * smooth(0.2, 0.9, S.at); ext = 0.0; }
      else { swingZ = -0.6 + 0.05 * Math.sin(t * 2 + i); }
      if (stage >= 2 && i === 0) { swingZ = -1.35 + 0.06 * Math.sin(t * 5); ext = 0; }
      pa.up.rotation.set(0, -pa.sz * 0.08, swingZ);
      pa.rod.position.x = 0.24 + ext;
      pa.hand.rotation.x = 0.2 * Math.sin(t * 1.3 + i);
    });
    sparks.visible = stage >= 2 && Math.sin(t * 29) > 0.4;
    sparks.rotation.set(t * 8, t * 11, 0);
    const k = (t * 1.1) % 1;
    puff.position.set(-0.28 - k * 0.1, 0.28 + k * 0.3, -0.18); puff.scale.setScalar(0.5 + k * 1.6); mSmoke.opacity = 0.7 * (1 - k);
  });
  return z.finish();
}

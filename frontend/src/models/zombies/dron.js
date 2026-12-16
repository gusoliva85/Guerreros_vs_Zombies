// Zombi Dron: cuadricóptero militar de chatarra que lleva una cabeza zombi colgando de una garra de feria
// (con un trozo de cuello y vértebra bamboleando). Dos pinzas de táser bajan a los lados de la cabeza.
// Siempre está en el aire (hélices girando); el motor lo sube a su altura de vuelo.
//  · fly / walk (bucle): vuelo con balanceo, la cabeza hace de péndulo.   · idle: flota en el sitio.
//  · shoot (~0.45 s): descarga eléctrica hacia abajo (muzzle bajo las pinzas); la cabeza se electrocuta.
//  · eat: baja y muerde.  · hurt: sacudida.  · die (~1.3 s): las hélices se paran, gira y cae al suelo.
//  · detach('head'): suelta la cabeza (la garra queda abierta). detach('arm'): se desprende un brazo-rotor.
import * as THREE from 'three';
import { toon, glow, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, smooth } from './_base.js';
import { plateTex, boltGeo } from './_z56.js';

const HUB = 0.8, SHOOT = 0.45, DIE = 1.3;

export function build(opts = {}) {
  const st = { mode: 'fly' };
  const headPose = (k) => (dt, S, B) => {
    const p = B.base(), t = S.time;
    p.headX = 0.1 * Math.sin(t * 1.9); p.headY = 0.4 + 0.15 * Math.sin(t * 0.9); p.headZ = 0.05 + 0.08 * Math.sin(t * 2.3);
    p.jaw = 0.25 + 0.2 * Math.max(0, Math.sin(t * 3.1));
    if (k === 'eat') { const e = (t / 0.55) % 1; p.jaw = e < 0.5 ? 0.7 * smooth(0, 0.5, e) : 0.7 * (1 - smooth(0.5, 0.62, e)); p.headZ = -0.35 + 0.3 * Math.sin(e * Math.PI * 2); }
    if (k === 'shoot') { p.jaw = 0.7 + 0.15 * Math.sin(t * 60); p.headX = 0.25 * Math.sin(t * 55); p.headZ = 0.2 * Math.sin(t * 47); }
    if (k === 'die') { const u = S.at; p.jaw = 0.6; p.headX = 0.3 * Math.sin(u * 9) * (1 - smooth(0.9, 1.3, u)); p.dead = smooth(0.85, 0.95, u); p.tongue = smooth(0.9, 1.1, u); }
    return p;
  };
  const z = createZombie({
    seed: 59, hair: true, bandaid: true, hunch: 0, gait: 'drag', faceTurn: 0.4, headScale: 1.0, browSlant: [0.6, -0.3],
    actions: {
      fly: { pose: headPose('fly'), blend: 0.2 }, walk: { pose: headPose('fly'), blend: 0.2 }, idle: { pose: headPose('idle'), blend: 0.2 },
      eat: { pose: headPose('eat'), blend: 0.15 }, shoot: { pose: headPose('shoot'), dur: SHOOT, next: 'fly', blend: 0.05 },
      die: { pose: headPose('die'), dur: DIE, blend: 0.1 },
    },
    ...opts,
  });
  const { rig, mats } = z;
  const root = rig.root;

  // ---------- el dron
  const drone = group(root, [0, 0, 0]);
  const tilt = group(drone, [0, HUB, 0]);
  const mHull = toon(0xffffff, { map: plateTex('dron', '#6a7550', { panel: true, rivets: [0.1, 0.9], hazard: [[0.42, 0.14]], rust: 6, seed: 33 }), rim: 0xe8ffd0, rimStrength: 0.35 });
  const mDark = toon(0x2a2d30, { rimStrength: 0.3 });
  const mSteel = toon(0xa9b2b7, { rim: 0xffffff, rimStrength: 0.5 });
  const mProp = toon(0x1e2124, { transparent: true, opacity: 0.85 });
  const mCopper = toon(0xd88a3a, { rim: 0xffd8a0, rimStrength: 0.5 });
  const mEye = glow(0xff3020, 2.4);
  const gBolt = glow(0xb8f6ff, 3.2, { transparent: true, opacity: 1, depthWrite: false });
  const gFlash = glow(0x9fefff, 2.5, { transparent: true, opacity: 0.6, additive: true, depthWrite: false });

  // casco central (cúpula achatada sobre caja) + ojo-cámara rojo + antena
  mesh(merge([xform(roundedBox(0.32, 0.1, 0.3, 0.04, 2), [0, 0, 0]), xform(new THREE.SphereGeometry(0.15, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), [0, 0.04, 0], null, [1.05, 0.6, 1])]), mHull, tilt).userData.outlineThickness = 0.011;
  mesh(merge([
    xform(new THREE.CylinderGeometry(0.045, 0.05, 0.05, 14), [0.16, -0.01, -0.03], [0, 0, Math.PI / 2]),
    xform(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 6), [-0.08, 0.17, 0.05], [0, 0, 0.25]),
    xform(new THREE.SphereGeometry(0.015, 8, 6), [-0.1, 0.25, 0.05]),
  ]), mDark, tilt).userData.outlineThickness = 0.006;
  const eye = mesh(new THREE.SphereGeometry(0.032, 12, 8), mEye, tilt, [0.19, -0.01, -0.03]);
  // 4 brazos con motor, protector y hélice
  const props = [], arms4 = [];
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2;
    const armG = group(tilt, [0, 0, 0], [0, -a, 0]);
    const R = 0.36;
    mesh(merge([
      xform(roundedBox(R, 0.035, 0.045, 0.015, 1), [R / 2, 0.0, 0]),
      xform(new THREE.CylinderGeometry(0.04, 0.045, 0.07, 12), [R, 0.02, 0]),
    ]), mDark, armG).userData.outlineThickness = 0.007;
    mesh(new THREE.TorusGeometry(0.16, 0.012, 5, 28), mSteel, armG, [R, 0.05, 0], [Math.PI / 2, 0, 0]).userData.outlineThickness = 0.005;
    const prop = group(armG, [R, 0.065, 0]);
    const blades = mesh(merge([xform(roundedBox(0.28, 0.008, 0.04, 0.008, 1), [0, 0, 0], [0.18, 0, 0]), xform(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 8), [0, 0, 0])]), mProp, prop);
    blades.userData.outlineThickness = 0.004;
    props.push(prop); arms4.push(armG);
  }
  // pinzas de táser a los lados de la cabeza
  const tasers = mesh(merge([
    xform(new THREE.CylinderGeometry(0.012, 0.012, 0.52, 6), [-0.08, -0.28, -0.4], [-0.12, 0, 0.1]),
    xform(new THREE.CylinderGeometry(0.012, 0.012, 0.52, 6), [-0.08, -0.28, 0.4], [0.12, 0, 0.1]),
    xform(roundedBox(0.04, 0.03, 0.84, 0.012, 1), [-0.06, -0.04, 0]),
  ]), mDark, tilt);
  tasers.userData.outlineThickness = 0.005;
  mesh(merge([xform(new THREE.ConeGeometry(0.025, 0.06, 8), [-0.1, -0.56, -0.43], [Math.PI, 0, 0]), xform(new THREE.ConeGeometry(0.025, 0.06, 8), [-0.1, -0.56, 0.43], [Math.PI, 0, 0])]), mCopper, tilt).userData.outlineThickness = 0.005;
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.035, -0.6, 0); tilt.add(muzzle);
  // rayos (dos zigzags que se alternan) + destello
  const bolts = [boltGeo(0.6, 3, 7, 0.06, 0.014), boltGeo(0.6, 8, 7, 0.07, 0.012)].map((gg) => { const m = mesh(gg, gBolt, tilt, [0.035, -0.58, 0]); m.visible = false; return m; });
  const flash = mesh(new THREE.SphereGeometry(0.09, 12, 8), gFlash, tilt, [0.035, -0.58, 0]); flash.visible = false;
  // garra de feria que agarra la cabeza
  const claw = group(tilt, [0, -0.06, 0]);
  const fingers = [];
  mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.05, 12), mSteel, claw, [0, -0.015, 0]);
  for (let i = 0; i < 3; i++) {
    const f = group(claw, [0, -0.03, 0], [0, i * Math.PI * 2 / 3 + 0.5, 0]);
    const ff = group(f);
    mesh(merge([xform(roundedBox(0.022, 0.12, 0.03, 0.01, 1), [0.06, -0.05, 0], [0, 0, 0.55]), xform(roundedBox(0.02, 0.07, 0.028, 0.01, 1), [0.1, -0.13, 0], [0, 0, -0.3])]), mSteel, ff).userData.outlineThickness = 0.005;
    fingers.push(ff);
  }
  // la cabeza zombi cuelga de la garra (péndulo)
  const swing = group(tilt, [0, -0.1, 0]);
  swing.add(rig.headPivot);
  rig.headPivot.position.set(-0.02, -0.46, 0);
  // muñón de cuello con vértebra colgando (va con la cabeza)
  const stub = group(rig.headPivot, [0.02, 0.06, 0]);
  mesh(merge([xform(new THREE.CylinderGeometry(0.06, 0.07, 0.07, 12), [0, 0, 0])]), mats.skin, stub);
  mesh(merge([xform(new THREE.CylinderGeometry(0.055, 0.055, 0.015, 12), [0, -0.04, 0])]), mats.flesh, stub).userData.outlineThickness = 0.005;
  const vert = group(stub, [0, -0.045, 0]);
  mesh(merge([xform(new THREE.CylinderGeometry(0.018, 0.018, 0.05, 8), [0, -0.025, 0]), xform(roundedBox(0.05, 0.025, 0.035, 0.01, 1), [0, -0.06, 0])]), mats.bone, vert).userData.outlineThickness = 0.005;

  // ---------- el cuerpo del zombi no existe: se quitan sus mallas
  {
    const kill = [];
    rig.hips.traverse((o) => { if (o.isMesh) kill.push(o); });
    for (const m of kill) m.parent.remove(m);
    rig.hips.visible = false;
  }

  let lostArm = -1;
  const inst = z.finish();
  inst.muzzle = muzzle;
  const baseDetach = inst.detach.bind(inst);
  inst.detach = (part) => {
    if (part === 'arm') {
      if (lostArm >= 0) return null;
      lostArm = 1; // el brazo trasero del lado cámara
      return arms4[lostArm];
    }
    if (part === 'head') {
      const h = baseDetach('head');
      if (h) fingers.forEach((f) => (f.userData.open = true));
      return h;
    }
    return baseDetach(part);
  };

  let v = 0, x = 0, lastX = 0, dieY0 = 0, spin = 0;
  z.onUpdate((dt, p, S) => {
    const t = S.time, a = S.action;
    const dying = a === 'die';
    // hélices: giran siempre salvo al morir (se frenan)
    const sp = dying ? 45 * (1 - smooth(0, 0.6, S.at)) : a === 'shoot' ? 70 : 55;
    spin += sp * dt;
    props.forEach((pp, i) => { pp.rotation.y = spin * (i % 2 ? 1 : -1) + i; });
    // vuelo: balanceo y cabeceo
    let tx = 0.07 * Math.sin(t * 1.7), tz = -0.08 + 0.06 * Math.sin(t * 2.3), y = 0.04 * Math.sin(t * 3.1);
    if (a === 'idle') { tz = 0.03 * Math.sin(t * 2); tx = 0.03 * Math.sin(t * 1.6); }
    if (a === 'eat') { const e = (t / 0.55) % 1; tz = -0.25 - 0.15 * Math.sin(e * Math.PI * 2); y = -0.12 + 0.05 * Math.sin(e * Math.PI * 2); }
    if (a === 'shoot') { tx += 0.06 * Math.sin(t * 50); y += 0.02 * Math.sin(t * 61); }
    if (lostArm >= 0) { tx += 0.25; tz -= 0.1; y += 0.03 * Math.sin(t * 13); }
    if (S.hurtT < 0.3) { const h = Math.sin(S.hurtT / 0.3 * Math.PI); tx += 0.25 * h * Math.sin(S.hurtT * 50); y += 0.05 * h; }
    if (dying) {
      const u = S.at;
      if (u < dt * 1.5) dieY0 = root.position.y;
      const f = smooth(0.25, 0.95, u);
      const target = -Math.max(0, root.position.y) - (HUB - 0.12);
      y = target * f * f + (u > 0.95 ? Math.exp(-(u - 0.95) * 10) * Math.abs(Math.sin((u - 0.95) * 25)) * 0.06 : 0);
      drone.rotation.y = 6 * smooth(0, 0.95, u) * smooth(0, 0.95, u);
      tx = 0.5 * smooth(0.2, 0.95, u) + 0.1 * Math.sin(u * 30) * (1 - smooth(0.6, 0.9, u)); tz = -0.3 * smooth(0.3, 0.95, u);
    } else drone.rotation.y = 0;
    tilt.rotation.set(tx, 0, tz); drone.position.y = y;
    // péndulo de la cabeza (muelle contra la inclinación)
    const acc = (tx - lastX) / Math.max(dt, 1e-3); lastX = tx;
    v += (-x * 60 - v * 3 - acc * 0.6) * dt; x += v * dt; x = Math.max(-0.6, Math.min(0.6, x));
    swing.rotation.set(-tx * 0.7 + x, 0, -tz * 0.7 + 0.12 * Math.sin(t * 2.1) + (dying ? 0.4 * smooth(0.8, 1.1, S.at) : 0));
    vert.rotation.set(0.5 * Math.sin(t * 4), 0, 0.4 * Math.sin(t * 3.3));
    // garra: cerrada; se abre si pierde la cabeza
    fingers.forEach((f) => { f.rotation.z = f.userData.open ? 0.6 : -0.05 + 0.03 * Math.sin(t * 9); });
    // descarga eléctrica
    const zap = a === 'shoot' && S.at > 0.05;
    bolts.forEach((b, i) => { b.visible = zap && Math.sin(t * 70 + i * 3.1) > 0; b.rotation.y = t * 30 + i; b.scale.y = 1 + 0.15 * Math.sin(t * 90 + i); });
    flash.visible = zap; flash.scale.setScalar(0.8 + 0.5 * Math.abs(Math.sin(t * 77)));
    eye.scale.setScalar(dying && S.at > 0.6 ? 0.01 : Math.sin(t * 4) > -0.2 ? 1 : 0.5);
  });
  return inst;
}

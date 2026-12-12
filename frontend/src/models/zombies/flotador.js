// Zombi con Flotador: un recluta que nunca aprendió a nadar. Patito inflable en la cintura (con el cuello
// que bambolea y un ojo bizco), manguitos naranjas en los brazos y antiparras que le agrandan el ojo saltón.
// Camina contoneándose, rebotando dentro del flotador. Acciones: walk, eat, die, hurt, idle.
import * as THREE from 'three';
import { toon, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, dirAE, rng } from './_base.js';
import { strip, tube } from './_z56.js';

function duckTex() {
  // toro: u recorre el anillo (u=0 → +X frente), v el tubo
  return paintedTexture('z56duckRing', 256, (g, S) => {
    const R = rng(4);
    g.fillStyle = '#ffd23a'; g.fillRect(0, 0, S, S);
    // brillo de plástico y franjas blancas
    g.fillStyle = '#fff6d0';
    for (const u of [0.18, 0.43, 0.68, 0.93]) g.fillRect(S * (u - 0.035), 0, S * 0.07, S);
    const gr = g.createLinearGradient(0, 0, 0, S);
    gr.addColorStop(0.15, 'rgba(255,255,255,0)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)'); gr.addColorStop(0.33, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(120,80,20,${0.07 * R()})`; g.fillRect(R() * S, R() * S, 3, 2); }
    // parche de remiendo con cinta en el lado cámara
    g.save(); g.translate(S * 0.75, S * 0.55); g.rotate(0.4);
    g.fillStyle = 'rgba(205,200,170,0.95)'; g.fillRect(-26, -8, 52, 16); g.rotate(-0.9); g.fillRect(-26, -8, 52, 16); g.restore();
    // costura del molde
    g.strokeStyle = 'rgba(160,110,20,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, S * 0.5); g.lineTo(S, S * 0.5); g.stroke();
  });
}

export function build(opts = {}) {
  const z = createZombie({
    seed: 23, hair: true, bandaid: false, hunch: 0.9, gait: 'drag', walkPeriod: 1.2, faceTurn: 0.4,
    armPose: [1.6, 1.4], browSlant: [0.55, -0.2], eyeScale: 1.08, eyePush: 0.012,
    uniform: ['#6a7d86', '#5a6c75', '#7b8e96', '#4d5d66'], pants: '#6d6a52',
    ...opts,
  });
  const { rig, skull, arms, mats } = z;
  strip(z, { tag: true, chain: true, buttons: true, belt: true, patches: true });

  const mDuck = toon(0xffffff, { map: duckTex(), rim: 0xfff8d0, rimStrength: 0.35 });
  const mDuckY = toon(0xffd23a, { rim: 0xfff8d0, rimStrength: 0.35 });
  const mBeak = toon(0xff8a1e, { rimStrength: 0.3 });
  const mWhite = toon(0xffffff, { rimStrength: 0.05 });
  const mBlack = toon(0x161216, { rimStrength: 0 });
  const mFloat = toon(0xff6a28, { rim: 0xffe0c0, rimStrength: 0.4 });
  const mGogRim = toon(0x2fb4c8, { rim: 0xe0ffff, rimStrength: 0.4 });
  const mLens = toon(0x9fe8ff, { transparent: true, opacity: 0.35, rim: 0xffffff, rimStrength: 0.9 });
  mLens.depthWrite = false;

  // ---------- flotador patito en la cintura (cuelga de la cadera, no se dobla con la joroba)
  const ring = group(rig.hips, [0.02, 0.1, 0]);
  const bob = group(ring);
  const torus = mesh(new THREE.TorusGeometry(0.3, 0.095, 14, 30), mDuck, bob, [0, 0, 0], [Math.PI / 2, 0, 0], [1, 0.9, 1]);
  torus.userData.outlineThickness = 0.012;
  // válvula + cola respingona atrás
  mesh(merge([
    xform(new THREE.ConeGeometry(0.07, 0.16, 12), [-0.38, 0.05, 0], [0, 0, 1.05], [1, 1, 0.55]),
    xform(new THREE.SphereGeometry(0.06, 12, 8), [-0.34, 0.02, 0], null, [1, 0.8, 0.8]),
  ]), mDuckY, bob);
  mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.03, 10), mWhite, bob, [-0.05, 0.08, -0.29], [0.5, 0, 0]).userData.outlineThickness = 0.006;
  // cuello y cabeza del pato (frente, algo hacia cámara) con muelle de bamboleo
  const neckPiv = group(bob, [0.29, 0.05, -0.1], [0, 0.55, 0]);
  const dh = group(neckPiv);
  dh.scale.setScalar(1.35);
  mesh(merge([
    xform(new THREE.CapsuleGeometry(0.06, 0.12, 6, 12), [0.02, 0.08, 0], [0, 0, -0.18]),
    xform(new THREE.SphereGeometry(0.1, 18, 14), [0.05, 0.22, 0], null, [1, 0.95, 0.95]),
    xform(new THREE.ConeGeometry(0.025, 0.06, 8), [0.0, 0.33, 0], [0, 0, 0.5]), // copete
  ]), mDuckY, dh).userData.outlineThickness = 0.011;
  // pico ancho y aplastado
  const beak = merge([
    xform(new THREE.SphereGeometry(0.06, 14, 8), [0.15, 0.2, 0], null, [1.1, 0.32, 0.95]),
    xform(new THREE.SphereGeometry(0.05, 12, 8), [0.14, 0.17, 0], null, [1.0, 0.25, 0.8]),
  ]);
  mesh(beak, mBeak, dh);
  // ojos de plástico: uno mirando a cada lado (bizco)
  mesh(merge([
    xform(new THREE.SphereGeometry(0.034, 12, 10), [0.11, 0.26, -0.055], null, [0.7, 1, 1]),
    xform(new THREE.SphereGeometry(0.03, 12, 10), [0.11, 0.26, 0.055], null, [0.7, 1, 1]),
  ]), mWhite, dh).userData.outlineThickness = 0.006;
  const pup = mesh(merge([
    xform(new THREE.SphereGeometry(0.015, 8, 6), [0.132, 0.25, -0.072]),
    xform(new THREE.SphereGeometry(0.014, 8, 6), [0.132, 0.27, 0.04]),
  ]), mBlack, dh);
  pup.userData.noOutline = true;

  // ---------- manguitos naranjas en los brazos
  for (const sd of ['L', 'R']) {
    const f = mesh(new THREE.TorusGeometry(0.085, 0.048, 10, 20), mFloat, arms[sd].sh, [0, -0.08, 0], [Math.PI / 2, 0, 0], [1, 1, 1.25]);
    f.userData.outlineThickness = 0.01;
  }

  // ---------- antiparras: copas alrededor de los ojos + lente + correa
  const cups = [], lenses = [];
  for (const [az, el, rr, d] of [[-0.5, 0.17, 0.112, 0.2], [0.47, 0.2, 0.075, 0.208]]) {
    const n = dirAE(az, el);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    const e = new THREE.Euler().setFromQuaternion(q);
    const p = n.clone().multiplyScalar(d + 0.045);
    cups.push(xform(new THREE.TorusGeometry(rr, 0.022, 8, 22), [p.x, p.y, p.z], [e.x, e.y, e.z]));
    const lp = n.clone().multiplyScalar(d + 0.07);
    lenses.push(xform(new THREE.SphereGeometry(rr, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.32), [lp.x - n.x * rr * 0.86, lp.y - n.y * rr * 0.86, lp.z - n.z * rr * 0.86], [e.x + Math.PI / 2, e.y, e.z]));
  }
  // puente entre copas
  const b0 = dirAE(-0.02, 0.2).multiplyScalar(0.25);
  cups.push(xform(new THREE.CapsuleGeometry(0.014, 0.05, 4, 8), [b0.x, b0.y, b0.z], [Math.PI / 2, 0, 0]));
  mesh(merge(cups), mGogRim, skull).userData.outlineThickness = 0.008;
  const lens = mesh(merge(lenses), mLens, skull);
  lens.userData.noOutline = true; lens.renderOrder = 3;
  // correa elástica alrededor de la cabeza
  mesh(new THREE.TorusGeometry(0.245, 0.016, 6, 30), mGogRim, skull, [-0.01, 0.06, 0], [Math.PI / 2, 0.12, 0], [1, 1.0, 1]).userData.outlineThickness = 0.007;

  // ---------- animación secundaria: el flotador rebota con retraso y el pato cabecea
  let v = 0, x = 0, last = 0, nv = 0, nx = 0;
  z.onUpdate((dt, p, S) => {
    const tgt = p.hipsY * 3 + p.spineZ * 0.3;
    const acc = (tgt - last) / Math.max(dt, 1e-3); last = tgt;
    v += (-x * 160 - v * 7 - acc * 0.6) * dt; x += v * dt; x = Math.max(-0.08, Math.min(0.08, x));
    bob.position.y = x * 0.5; bob.rotation.z = x * 1.2 - (p.spineZ + 0.2) * 0.25; bob.rotation.x = 0.05 * Math.sin(S.time * 2.4);
    nv += (-nx * 90 - nv * 4 - acc * 1.4) * dt; nx += nv * dt; nx = Math.max(-0.5, Math.min(0.5, nx));
    neckPiv.rotation.z = -nx * 0.9 + (S.action === 'eat' ? -0.25 : 0);
    dh.rotation.x = 0.15 * Math.sin(S.time * 3.1);
    if (S.action === 'die') { const k = Math.min(1, S.at / 1.2); neckPiv.rotation.z = -0.5 * k - nx; }
  });
  return z.finish();
}

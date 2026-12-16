// Zombi Arquero: arquero zombi del castillo con capellina de hierro (casco de ala ancha) y pluma, gambesón
// acolchado verde con capucha caída, brazal de cuero, arco largo de madera en la mano izquierda y un
// carcaj lleno de flechas a la espalda (una se le ha clavado en la joroba y ni se ha enterado).
//  · shoot (~0.8 s): saca flecha, levanta el arco, tensa hasta la mejilla y suelta (≈0.5 s); la cuerda
//    vibra. muzzle = punta de la flecha.
import * as THREE from 'three';
import { toon, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, smooth, rng } from './_base.js';
import { tube, cylX } from './_extra.js';

const SHOOT = 0.8, REL = 0.5;

function quiltTex() {
  return paintedTexture('zArcherQuilt', 256, (g, S) => {
    const R = rng(141);
    g.fillStyle = '#5e7040'; g.fillRect(0, 0, S, S);
    for (let x = 0; x < S; x += 24) { const gr = g.createLinearGradient(x, 0, x + 24, 0); gr.addColorStop(0, 'rgba(255,255,230,0.18)'); gr.addColorStop(0.75, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(20,30,10,0.35)'); g.fillStyle = gr; g.fillRect(x, 0, 24, S); }
    g.strokeStyle = 'rgba(30,35,15,0.6)'; g.lineWidth = 2; g.setLineDash([5, 4]); for (let x = 0; x < S; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, S); g.stroke(); }
    g.setLineDash([]);
    for (let i = 0; i < 1200; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '20,20,10' : '240,240,210'},${0.08 * R()})`; g.fillRect(R() * S, R() * S, 3, 2); }
    for (let i = 0; i < 6; i++) { const x = R() * S, y = R() * S, r = 14 + R() * 24; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(60,40,25,0.4)'); q.addColorStop(1, 'rgba(60,40,25,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    // escudo del castillo cosido
    g.fillStyle = '#b8392c'; g.beginPath(); g.moveTo(S * 0.3, S * 0.3); g.lineTo(S * 0.42, S * 0.3); g.lineTo(S * 0.42, S * 0.4); g.lineTo(S * 0.36, S * 0.46); g.lineTo(S * 0.3, S * 0.4); g.fill();
    g.fillStyle = '#e8c23a'; g.fillRect(S * 0.345, S * 0.31, 8, 26);
  }, { repeat: true });
}

/** Flecha a lo largo de +X (culatín en el origen). */
let ARROW = null;
function arrowGeos() {
  if (ARROW) return ARROW;
  ARROW = {
    shaft: cylX(0.011, 0.011, 0, 0.6, 6),
    head: merge([xform(new THREE.ConeGeometry(0.02, 0.07, 4), [0.63, 0, 0], [0, 0, -Math.PI / 2])]),
    fletch: merge([0, 1, 2].map((i) => xform(roundedBox(0.09, 0.035, 0.004, 0.002, 1), [0.06, 0, 0], [i * Math.PI * 2 / 3, 0, 0]).translate(0, 0, 0))),
  };
  // aletas desplazadas hacia fuera del eje
  ARROW.fletch = merge([0, 1, 2].map((i) => { const a = i * Math.PI * 2 / 3; return xform(roundedBox(0.09, 0.03, 0.004, 0.002, 1), [0.06, Math.cos(a) * 0.016, Math.sin(a) * 0.016], [a, 0, 0]); }));
  return ARROW;
}

export function build(opts = {}) {
  const st = { draw: 0, hasArrow: 0, twang: 0, bowUp: 0 };
  const shootPose = (dt, S, B) => {
    const p = B.base(), t = S.at;
    const reach = smooth(0, 0.12, t) * (1 - smooth(0.12, 0.2, t)); // mano al carcaj
    const raise = smooth(0.1, 0.25, t) * (1 - smooth(0.62, 0.8, t));
    const draw = smooth(0.2, 0.45, t) * (1 - smooth(REL, REL + 0.03, t));
    const after = smooth(REL, REL + 0.05, t) * (1 - smooth(0.62, 0.8, t));
    p.spineZ = -0.08 + 0.05 * draw; p.spineY = -0.25 * raise; p.chestZ = 0.05;
    p.headZ = 0.15; p.headY = 0.3 + 0.2 * raise; p.headX = -0.05 * draw; p.jaw = 0.05 + 0.25 * after;
    p.lHip = -0.25 * raise; p.rHip = 0.3 * raise; p.lKnee = -0.1; p.rKnee = -0.25 * raise; p.lFoot = 0.2 * raise;
    // brazo del arco (izquierdo) estirado al frente
    p.lShZ = lerp(0.3, 1.5, raise); p.lShY = 0.1; p.lElb = 0.05; p.lWr = 0;
    // mano de la cuerda (derecha): al carcaj, luego tensa hasta la mejilla, luego se abre hacia atrás
    p.rShZ = 0.4 + 2.2 * reach + 1.05 * raise * (1 - reach) - 0.2 * after; p.rShY = -0.1 - 0.4 * draw - 0.5 * after; p.rShX = 0.2 * raise;
    p.rElb = 0.4 + 1.5 * draw + 0.4 * reach - 0.5 * after; p.rWr = 0.1;
    st.draw = draw; st.bowUp = raise; st.hasArrow = t > 0.15 && t < REL ? 1 : 0; st.twang = after;
    return p;
  };
  const z = createZombie({
    seed: 87, hair: false, bandaid: false, stubble: true, hunch: 0.85, gait: 'drag', walkPeriod: 1.35, faceTurn: 0.34,
    armPose: [1.3, 1.2], browSlant: [-0.35, 0.45], smallLid: 0.6, bigLid: 0.15, eyeScale: 1.0, bareShin: false, skin: '#8fb39a',
    uniform: ['#5e7040', '#4e5e34', '#6e8050', '#42502a'], pants: '#5e4a36',
    actions: { shoot: { dur: SHOOT, next: 'walk', blend: 0.08, pose: shootPose } },
    poseMod: (p, S) => {
      if (S.action === 'shoot' || S.action === 'die') return;
      p.lShZ = 0.3 + (S.action === 'walk' ? 0.1 * Math.sin(S.time * 4) : 0); p.lShY = 0.1; p.lElb = 0.3; p.lWr = 0; // arco colgando
    },
    ...opts,
  });
  const { skull, rig, arms, chest, mats } = z;
  mats.jacket.map = quiltTex(); mats.jacket.needsUpdate = true;
  mats.jacketPlain.color.set(0x4e5e34);
  const mLeather = toon(0x7a5434, { rimStrength: 0.3 });
  const mWood = toon(0x9a6a3a, { rimStrength: 0.35 });
  const mIron = toon(0x6a737a, { rim: 0xffffff, rimStrength: 0.5 });
  const mFeather = toon(0xd23a32, { rimStrength: 0.3 });
  const mWhite = toon(0xf2ecd8, { rimStrength: 0.3 });

  // capellina de hierro: cúpula + ala ancha caída, con pluma
  const hat = group(skull, [-0.02, 0.13, 0], [0.08, 0, 0.3]);
  mesh(merge([xform(new THREE.SphereGeometry(0.235, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), [0, 0, 0], null, [1, 1.05, 1]), xform(new THREE.CylinderGeometry(0.25, 0.32, 0.05, 26, 1, true), [0, -0.02, 0]), xform(new THREE.TorusGeometry(0.32, 0.012, 5, 30), [0, -0.05, 0], [Math.PI / 2, 0, 0]), xform(roundedBox(0.03, 0.2, 0.03, 0.01, 1), [0, 0.2, 0], [Math.PI / 2, 0, 0])]), mIron, hat).material.side = THREE.DoubleSide;
  const feather = group(hat, [-0.1, 0.12, -0.18], [-0.5, 0, 0.9]);
  mesh(merge([xform(new THREE.SphereGeometry(1, 10, 6), [0, 0.12, 0], null, [0.035, 0.13, 0.008]), xform(new THREE.CylinderGeometry(0.003, 0.003, 0.26, 4), [0, 0.12, 0])]), mFeather, feather).userData.outlineThickness = 0.006;
  // capucha caída sobre los hombros
  mesh(new THREE.TorusGeometry(0.14, 0.06, 8, 20), mats.jacketPlain, chest, [-0.03, 0.1, 0], [Math.PI / 2, 0.3, 0], [1.05, 1, 1]).userData.outlineThickness = 0.01;
  // brazal de cuero en el brazo del arco
  mesh(new THREE.CylinderGeometry(0.048, 0.044, 0.09, 12), mLeather, arms.L.fore, [0, -0.08, 0]).userData.outlineThickness = 0.007;

  // carcaj a la espalda con flechas
  const quiver = group(chest, [-0.2, -0.05, 0.05], [0.25, 0, 0.45]);
  mesh(merge([xform(new THREE.CylinderGeometry(0.065, 0.055, 0.42, 12), [0, 0, 0]), xform(new THREE.TorusGeometry(0.066, 0.01, 4, 14), [0, 0.2, 0], [Math.PI / 2, 0, 0])]), mLeather, quiver).userData.outlineThickness = 0.009;
  {
    const parts = [];
    const fl = [];
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05, r = 0.03, x = Math.cos(a) * r, zz = Math.sin(a) * r;
      parts.push(xform(new THREE.CylinderGeometry(0.006, 0.006, 0.18, 4), [x, 0.27, zz], [zz * 2, 0, -x * 2]));
      fl.push(xform(roundedBox(0.012, 0.08, 0.035, 0.004, 1), [x * 1.6, 0.34, zz * 1.6], [0, a, 0]));
    }
    mesh(merge(parts), mWood, quiver).userData.noOutline = true;
    mesh(merge(fl), mWhite, quiver).userData.outlineThickness = 0.004;
  }
  // correa del carcaj en diagonal por el pecho
  mesh(new THREE.TorusGeometry(0.235, 0.014, 5, 26), mLeather, chest, [0, -0.08, 0], [Math.PI / 2, 0.55, 0], [1, 0.85, 1]);
  // flecha clavada en la joroba (gag)
  const ag = arrowGeos();
  const stuck = group(chest, [-0.15, 0.02, -0.12], [0.5, 0.6, Math.PI * 0.85]);
  mesh(ag.shaft, mWood, stuck, [-0.3, 0, 0]).userData.outlineThickness = 0.004;
  mesh(ag.fletch, mWhite, stuck, [-0.3, 0, 0]).userData.outlineThickness = 0.004;

  // ---------- arco largo (mano izquierda): plano XY, vientre hacia +X, empuñadura en el origen
  const bow = group(arms.L.wrist, [-0.004, -0.05, 0]);
  const BH = 0.5, TIP = new THREE.Vector3(-0.09, BH, 0), TIPB = new THREE.Vector3(-0.09, -BH, 0);
  const arc = [];
  for (let i = 0; i <= 10; i++) { const u = i / 10 * 2 - 1; arc.push([0.05 * Math.cos(u * Math.PI / 2) - 0.09 * u * u, u * BH, 0]); }
  mesh(tube(arc, 0.015, 20, 6), mWood, bow).userData.outlineThickness = 0.007;
  mesh(merge([xform(new THREE.CylinderGeometry(0.022, 0.022, 0.1, 8), [0.05, 0, 0]), xform(new THREE.SphereGeometry(0.02, 8, 6), TIP.toArray()), xform(new THREE.SphereGeometry(0.02, 8, 6), TIPB.toArray())]), mLeather, bow).userData.outlineThickness = 0.006;
  // cuerda en dos tramos (se orientan cada frame)
  const mString = toon(0xf2ecd8, { rimStrength: 0 });
  const strG = new THREE.CylinderGeometry(0.004, 0.004, 1, 4); strG.translate(0, 0.5, 0);
  const s1 = mesh(strG, mString, bow), s2 = mesh(strG, mString, bow);
  s1.userData.noOutline = s2.userData.noOutline = true;
  // flecha encajada
  const arrow = group(bow);
  mesh(ag.shaft, mWood, arrow).userData.outlineThickness = 0.004;
  mesh(ag.head, mIron, arrow).userData.outlineThickness = 0.004;
  mesh(ag.fletch, mFeather, arrow).userData.outlineThickness = 0.004;
  const muzzle = group(arrow, [0.66, 0, 0]);

  const Y = new THREE.Vector3(0, 1, 0), hand = new THREE.Vector3(), d = new THREE.Vector3();
  const orient = (m, a, b) => { d.subVectors(b, a); const L = Math.max(0.001, d.length()); m.position.copy(a); m.quaternion.setFromUnitVectors(Y, d.normalize()); m.scale.set(1, L, 1); };
  z.onUpdate((dt, p, S) => {
    const t = S.time;
    const shooting = S.action === 'shoot';
    // arco: vertical en reposo (algo inclinado), apuntando al frente al disparar
    const chain = p.fallZ + p.spineZ + p.chestZ + p.lShZ + p.lElb + p.lWr;
    bow.rotation.set(shooting ? 0.1 : 0.2, shooting ? 0.15 * st.bowUp : 0, (shooting ? lerp(0.25, -0.12, st.bowUp) : 0.25) - chain);
    feather.rotation.z = 0.9 + 0.15 * Math.sin(t * 6);
    // punto de la cuerda: la mano derecha (si tensa) o recta entre las puntas
    let nock = new THREE.Vector3(-0.09 + 0.04 * Math.sin(t * 90) * st.twang * (1 - st.twang), 0, 0);
    if (shooting && st.draw > 0.01) {
      arms.R.wrist.updateMatrixWorld(true);
      hand.set(0, -0.05, 0); arms.R.wrist.localToWorld(hand); bow.worldToLocal(hand);
      hand.x = Math.min(hand.x, -0.09);
      nock.lerpVectors(nock, hand, st.draw);
    }
    orient(s1, TIP, nock); orient(s2, TIPB, nock);
    arrow.visible = shooting && st.hasArrow > 0;
    arrow.position.copy(nock); arrow.rotation.set(0, 0, 0);
    // la flecha va del culatín hacia la empuñadura (eje +X local del arco)
    d.set(0.06, 0, 0).sub(nock).normalize();
    arrow.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d);
  });
  const inst = z.finish();
  inst.muzzle = muzzle;
  return inst;
}

function lerp(a, b, t) { return a + (b - a) * t; }

// Zombi Esquiador Alpino: soldado de montaña zombificado con gorro de lana a rayas y pompón, antiparras
// de esquí subidas, bufanda al viento, esquís rojos con punteras curvas y dos bastones.
//  · walk (con esquís): posición de bajada rápida (agachado, bastones bajo los brazos, lengua al viento),
//    tallando curvas con nieve que salta detrás. Sin esquís: andar normal de zombi.
//  · detach('skis'): devuelve el grupo de esquís+bastones; si el motor no se lo lleva, salen volando solos.
import * as THREE from 'three';
import { toon, glow, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, smooth, rng } from './_base.js';
import { tube, sparks, flingSelf } from './_extra.js';

function knitTex() {
  return paintedTexture('zKnitSki', 128, (g, S) => {
    const cols = ['#d23a32', '#f1e9d6', '#d23a32', '#2e5f9a', '#d23a32', '#f1e9d6'];
    const h = S / cols.length;
    cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * h, S, h + 1); });
    // punto de media (uves)
    g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2;
    for (let y = 0; y < S; y += 8) for (let x = 0; x < S; x += 8) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + 6); g.lineTo(x + 8, y); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,0.12)'; for (let i = 0; i < 200; i++) g.fillRect((i * 37) % S, (i * 61) % S, 2, 2);
  }, { repeat: true });
}
function skiTex() {
  return paintedTexture('zSkiTop', 256, (g, S) => {
    // roundedBox: la cara superior ocupa el mapa completo en X (u) → largo del esquí
    g.fillStyle = '#c8302a'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#f2ecd8'; g.fillRect(0, S * 0.42, S, S * 0.16);
    g.fillStyle = '#1e1a1c'; g.fillRect(0, S * 0.47, S, S * 0.06);
    const R = rng(4);
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2;
    for (let i = 0; i < 20; i++) { const x = R() * S, y = R() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20 * R(), y + 4 * (R() - 0.5)); g.stroke(); }
  });
}

/** Esquí: tabla larga en X con la puntera curvada hacia arriba (+X) y la cola algo levantada. */
let SKI = null;
function skiGeo() {
  if (SKI) return SKI;
  const L = 0.96;
  const g = roundedBox(L, 0.022, 0.085, 0.01, 2);
  const p = g.attributes.position;
  // subdividir no hace falta: el roundedBox ya tiene 12 segmentos; curvamos por vértice
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), u = x / (L / 2);
    let y = p.getY(i);
    if (u > 0.55) { const k = (u - 0.55) / 0.45; y += 0.09 * k * k; }
    if (u < -0.8) { const k = (-u - 0.8) / 0.2; y += 0.02 * k * k; }
    const zf = u > 0.7 ? 1 - 0.25 * (u - 0.7) / 0.3 : 1;
    p.setXYZ(i, x, y, p.getZ(i) * zf);
  }
  g.computeVertexNormals();
  SKI = g;
  return g;
}

export function build(opts = {}) {
  let hasSkis = true;
  const st = { carve: 0 };

  const tuck = (dt, S, B) => {
    const p = B.base();
    S.walkPh = (S.walkPh + dt / 1.6) % 1;
    const w = S.walkPh * Math.PI * 2, s = Math.sin(w), t = S.time;
    const jit = Math.sin(t * 37) * 0.5 + Math.sin(t * 23) * 0.5; // traqueteo de la nieve
    st.carve = s;
    // agachado en huevo: cadera baja, espalda casi horizontal, cabeza levantada mirando al frente
    p.hipsY = -0.115 + 0.006 * jit; p.hipsX = -0.03;
    p.lHip = 0.95; p.lKnee = -1.55; p.lFoot = 0.6; p.rHip = 0.95; p.rKnee = -1.55; p.rFoot = 0.6;
    p.lHipX = 0.06 + 0.08 * s; p.rHipX = -0.06 + 0.08 * s;
    p.spineZ = -0.72 + 0.02 * jit; p.chestZ = -0.06; p.spineY = 0.12 * s;
    p.fallX = 0.13 * s; // inclinación al tallar la curva
    p.headZ = 0.85; p.headX = -0.1 * s; p.headY = 0.22; p.jaw = 0.42 + 0.05 * jit;
    p.tongue = 0.75 + 0.12 * Math.sin(t * 31); // lengua al viento
    // brazos recogidos delante del pecho, bastones bajo las axilas
    p.lShZ = 0.95; p.lShY = 0.35; p.lElb = 1.35; p.lWr = 0.15; p.lShX = 0.1;
    p.rShZ = 0.9; p.rShY = -0.35; p.rElb = 1.4; p.rWr = 0.15;
    p.sq = 1 + 0.015 * jit;
    return p;
  };
  const skiIdle = (dt, S, B) => {
    const p = B.idle(dt), t = S.time;
    // apoyado en los bastones, rodillas flexionadas, balanceo de "¿y ahora qué?"
    p.hipsY = -0.04; p.lHip = 0.3; p.rHip = 0.3; p.lKnee = -0.55; p.rKnee = -0.55; p.lFoot = 0.25; p.rFoot = 0.25;
    p.lShZ = 0.75 + 0.05 * Math.sin(t * 2); p.rShZ = 0.7 + 0.05 * Math.sin(t * 2 + 1); p.lElb = 0.7; p.rElb = 0.7; p.lShY = 0.3; p.rShY = -0.3;
    p.lWr = 0; p.rWr = 0;
    return p;
  };

  const z = createZombie({
    seed: 71, hair: false, bandaid: false, stubble: true, hunch: 0.75, gait: 'drag', walkPeriod: 1.25, faceTurn: 0.34,
    armPose: [1.55, 1.3], browSlant: [0.55, -0.2], smallLid: 0.25, eyeScale: 1.06, bareShin: false, skin: '#93bba8',
    uniform: ['#dfe4e6', '#b9c3c9', '#eef1f2', '#9eabb3'], pants: '#4e5e74',
    actions: {
      walk: { pose: (dt, S, B) => (hasSkis ? tuck(dt, S, B) : B.walk(dt)), blend: 0.2 },
      idle: { pose: (dt, S, B) => (hasSkis ? skiIdle(dt, S, B) : B.idle(dt)), blend: 0.25 },
    },
    ...opts,
  });
  const { skull, rig, arms, chest, mats } = z;

  // ---------- gorro de lana con pompón
  const mKnit = toon(0xffffff, { map: knitTex(), rimStrength: 0.2 });
  const hat = group(skull, [-0.02, 0.1, 0], [0, 0, 0.18]);
  mesh(new THREE.SphereGeometry(0.245, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mKnit, hat, [0, 0.0, 0], null, [1, 1.25, 1]).userData.outlineThickness = 0.012;
  // punta caída hacia atrás con el pompón
  const tipG = group(hat, [-0.02, 0.28, 0], [0, 0, 0.9]);
  mesh(new THREE.ConeGeometry(0.11, 0.2, 14), mKnit, tipG, [0, 0.05, 0]);
  const pom = group(tipG, [0, 0.16, 0]);
  {
    const g = new THREE.IcosahedronGeometry(0.075, 2);
    const pp = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < pp.count; i++) { v.fromBufferAttribute(pp, i); const k = 1 + 0.12 * Math.sin(v.x * 90) * Math.sin(v.y * 80) * Math.sin(v.z * 70); v.multiplyScalar(k); pp.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals();
    mesh(g, toon(0xf4efe4, { rimStrength: 0.4 }), pom);
  }
  // vuelta (puño) del gorro
  mesh(new THREE.TorusGeometry(0.238, 0.04, 8, 28), toon(0x2e5f9a, { rimStrength: 0.25 }), hat, [0, 0.0, 0], [Math.PI / 2, 0, 0]);
  // antiparras subidas sobre el gorro: correa + visor naranja espejado
  const mStrapG = toon(0x23272e);
  mesh(new THREE.TorusGeometry(0.255, 0.016, 5, 30), mStrapG, hat, [0, 0.07, 0], [Math.PI / 2 - 0.08, 0, 0]).userData.outlineThickness = 0.006;
  const visor = new THREE.CylinderGeometry(0.268, 0.268, 0.085, 20, 1, true, Math.PI / 2 - 0.85, 1.7);
  mesh(visor, toon(0x2a2c33, { rimStrength: 0.3 }), hat, [0, 0.07, 0], [0, 0, 0.08]).material.side = THREE.DoubleSide;
  mesh(new THREE.CylinderGeometry(0.274, 0.274, 0.062, 20, 1, true, Math.PI / 2 - 0.75, 1.5), toon(0xff9a2e, { emissive: 0x803a00, emissiveIntensity: 0.6, rim: 0xffffff, rimStrength: 0.9 }), hat, [0, 0.07, 0], [0, 0, 0.08]).userData.noOutline = true;

  // ---------- bufanda roja con cola al viento
  const mScarf = toon(0xd23a32, { rimStrength: 0.3 });
  mesh(new THREE.TorusGeometry(0.1, 0.045, 8, 18), mScarf, chest, [0.03, 0.1, 0], [Math.PI / 2, 0.2, 0]);
  const tail = group(chest, [-0.06, 0.1, -0.06]);
  const tailM = mesh(merge([xform(roundedBox(0.2, 0.028, 0.075, 0.012, 2), [-0.1, 0, 0]), xform(roundedBox(0.12, 0.026, 0.07, 0.012, 2), [-0.24, 0, 0], [0, 0.15, 0])]), mScarf, tail);
  // flecos
  mesh(merge([0, 1, 2].map((i) => xform(new THREE.CylinderGeometry(0.006, 0.006, 0.04, 4), [-0.31, 0, -0.025 + i * 0.025], [0, 0, Math.PI / 2]))), toon(0xf1e9d6), tailM).userData.noOutline = true;
  // número de dorsal de competición en el pecho (lado cámara)
  const bib = paintedTexture('zBibSki', 128, (g, S) => {
    g.fillStyle = '#f4f0e2'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#2e5f9a'; g.fillRect(0, 0, S, 22);
    g.fillStyle = '#1d1a20'; g.font = 'bold 70px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('13', S / 2, S / 2 + 12);
    g.strokeStyle = '#1d1a20'; g.lineWidth = 5; g.strokeRect(3, 3, S - 6, S - 6);
  });
  mesh(roundedBox(0.008, 0.11, 0.12, 0.003, 1), toon(0xffffff, { map: bib }), chest, [0.17, -0.08, -0.08], [0, -0.75, 0.2]).userData.outlineThickness = 0.005;

  // ---------- bastones (en las manos)
  const mPole = toon(0xb8c2c8, { rim: 0xffffff, rimStrength: 0.5 });
  const mGrip = toon(0x22252b);
  const poleGeo = merge([xform(new THREE.CylinderGeometry(0.011, 0.008, 0.82, 6), [0, -0.38, 0])]);
  const gripGeo = merge([xform(new THREE.CylinderGeometry(0.022, 0.02, 0.1, 8), [0, -0.0, 0]), xform(new THREE.TorusGeometry(0.045, 0.006, 4, 10), [0, -0.735, 0], [Math.PI / 2, 0, 0]), xform(new THREE.ConeGeometry(0.008, 0.04, 5), [0, -0.81, 0], [Math.PI, 0, 0])]);
  const poles = [];
  for (const side of ['L', 'R']) {
    const pg = group(arms[side].wrist, [-0.004, -0.045, 0]);
    mesh(poleGeo, mPole, pg).userData.outlineThickness = 0.006;
    mesh(gripGeo, mGrip, pg).userData.outlineThickness = 0.006;
    poles.push({ g: pg, side });
  }

  // ---------- esquís (fuera del cuerpo: se quedan en el suelo)
  const skiG = group(rig.root, [0.05, 0, 0]);
  const skiSway = group(skiG);
  const mSki = toon(0xffffff, { map: skiTex(), rim: 0xffffff, rimStrength: 0.35 });
  const mBind = toon(0x2b2e36, { rimStrength: 0.35 });
  const skis = [];
  for (const sz of [-1, 1]) {
    const s = group(skiSway, [0, 0.012, sz * 0.1]);
    mesh(skiGeo(), mSki, s).userData.outlineThickness = 0.008;
    mesh(merge([xform(roundedBox(0.2, 0.035, 0.09, 0.012, 2), [0.0, 0.02, 0]), xform(roundedBox(0.05, 0.05, 0.095, 0.015, 2), [-0.11, 0.03, 0])]), mBind, s).userData.outlineThickness = 0.006;
    skis.push(s);
  }
  // nieve que salta detrás de las colas
  const snow = sparks(rig.root, 10, 0xcfe2f0, 0.78, new THREE.IcosahedronGeometry(1, 1), { additive: false, opacity: 0.85 });

  let fling = null;
  z.onUpdate((dt, p, S) => {
    const t = S.time, a = S.action;
    // pompón y bufanda: inercia + viento cuando esquía
    const speed = hasSkis && a === 'walk' ? 1 : 0.15;
    pom.rotation.set(0.15 * Math.sin(t * 9), 0, -0.2 - 0.5 * speed + 0.2 * Math.sin(t * 11));
    tipG.rotation.z = 0.9 + 0.5 * speed + 0.12 * Math.sin(t * 8);
    tail.rotation.set(0.2 * Math.sin(t * 17) * speed + 0.1, 0.3 + 0.25 * Math.sin(t * 13) * speed, -1.1 + 0.9 * speed + 0.08 * Math.sin(t * 9));
    tail.rotation.z = speed > 0.5 ? 0.15 + 0.2 * Math.sin(t * 19) : -1.15 + 0.08 * Math.sin(t * 3);
    // bastones: ángulo de mundo fijo (hacia atrás bajo las axilas al bajar, al suelo en reposo)
    for (const o of poles) {
      if (!hasSkis) continue;
      const L = o.side === 'L';
      const chain = p.fallZ + p.spineZ + p.chestZ + (L ? p.lShZ + p.lElb + p.lWr : p.rShZ + p.rElb + p.rWr);
      const theta = a === 'walk' ? -1.32 + 0.04 * Math.sin(t * 20 + (L ? 0 : 1)) : a === 'idle' ? -0.12 : a === 'eat' ? -0.25 : -0.5;
      o.g.rotation.set(L ? 0.12 : -0.12, 0, theta - chain);
    }
    if (hasSkis) {
      skiSway.rotation.set(a === 'walk' ? p.fallX * 0.9 : 0, a === 'walk' ? -0.12 * st.carve : 0, 0);
      skiG.position.x = 0.05 + (a === 'walk' ? p.hipsX : 0);
      // spray de nieve en las curvas
      for (let i = 0; i < 10; i++) {
        if (a !== 'walk') { snow.hide(i); continue; }
        const k = ((t * 2.2) + i / 10) % 1;
        const side = i % 2 ? 1 : -1;
        snow.set(i, -0.42 - 0.5 * k, 0.03 + 0.28 * k - 0.35 * k * k, side * (0.1 + 0.18 * k) + 0.12 * st.carve, 0.03 + 0.05 * Math.sin(k * Math.PI));
      }
    }
    if (fling) fling(dt);
  });

  const inst = z.finish();
  snow.mesh.castShadow = false;
  const baseDetach = inst.detach;
  inst.detach = (part) => {
    if (part !== 'skis') return baseDetach(part);
    if (!hasSkis) return null;
    hasSkis = false;
    snow.hideAll();
    // los bastones salen con los esquís
    for (const o of poles) skiG.attach(o.g);
    fling = flingSelf(skiG, rig.root, [1.6, 2.4, -0.5], [2.5, 1.5, 7], 1.0);
    if (inst.action === 'walk') inst.play('walk');
    return skiG;
  };
  return inst;
}

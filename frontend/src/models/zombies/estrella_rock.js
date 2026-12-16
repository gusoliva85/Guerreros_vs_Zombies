// Zombi Estrella de Rock: la gran estrella zombi (~1.6 de alto). Melena negra larguísima, anteojos de sol
// en forma de estrella, chaqueta blanca de escenario con hombreras doradas y cuello enorme, capa roja de
// forro dorado que ondea, pantalón de cuero y botas de plataforma; guitarra eléctrica en forma de V roja
// con relámpago, colgada con correa.
//  · walk: paso de estrella, sacando pecho y rasgueando al aire.
//  · summon (~1 s): molinete con el brazo y ¡ACORDE! a 0.5 s: la guitarra se ilumina, onda expansiva y rayos.
import * as THREE from 'three';
import { toon, glow, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, smooth, rng, raggedTube } from './_base.js';
import { tube, sparks } from './_extra.js';

const SUMMON = 1.0, HIT = 0.5;

function jacketTex() {
  return paintedTexture('zRockStarJacket', 256, (g, S) => {
    const R = rng(201);
    g.fillStyle = '#eeeae2'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '120,110,100' : '255,255,255'},${0.08 * R()})`; g.fillRect(R() * S, R() * S, 3, 2); }
    // solapas abiertas (pecho al aire) y ribete dorado
    g.fillStyle = '#9fc2ae'; g.beginPath(); g.moveTo(S * 0.21, 0); g.lineTo(S * 0.29, 0); g.lineTo(S * 0.25, S * 0.45); g.fill();
    g.strokeStyle = '#e8c23a'; g.lineWidth = 6; g.beginPath(); g.moveTo(S * 0.2, 0); g.lineTo(S * 0.25, S * 0.47); g.lineTo(S * 0.3, 0); g.stroke();
    g.fillRect(0, S * 0.9, S, 8);
    // estrellas doradas bordadas
    g.fillStyle = '#e8c23a';
    for (let i = 0; i < 10; i++) { const x = R() * S, y = S * (0.3 + R() * 0.55); g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 4 : 9; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }
    for (let i = 0; i < 5; i++) { const x = R() * S, y = R() * S, r = 12 + R() * 20; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(90,140,80,0.35)'); q.addColorStop(1, 'rgba(90,140,80,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  });
}
function guitarTex() {
  return paintedTexture('zRockV', 256, (g, S) => {
    g.fillStyle = '#c8202a'; g.fillRect(0, 0, S, S);
    const gr = g.createLinearGradient(0, 0, S, S); gr.addColorStop(0, 'rgba(255,255,255,0.25)'); gr.addColorStop(0.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.25)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    // relámpago
    g.fillStyle = '#f2ecd8'; g.beginPath(); g.moveTo(S * 0.55, S * 0.1); g.lineTo(S * 0.3, S * 0.55); g.lineTo(S * 0.48, S * 0.55); g.lineTo(S * 0.38, S * 0.92); g.lineTo(S * 0.72, S * 0.42); g.lineTo(S * 0.54, S * 0.42); g.closePath(); g.fill();
    g.strokeStyle = '#1e1a1c'; g.lineWidth = 5; g.stroke();
  });
}

export function build(opts = {}) {
  const st = { chord: 0, strum: 0 };
  const starWalk = (dt, S, B) => {
    const p = B.walk(dt);
    const w = S.walkPh * Math.PI * 2;
    p.spineZ = 0.02 + 0.03 * Math.sin(2 * w); p.chestZ = 0.1; p.headZ = 0.15 + 0.05 * Math.sin(2 * w); p.jaw = 0.12;
    p.lShZ = 0.95; p.lShY = 0.55; p.lShX = -0.15; p.lElb = 1.0; p.lWr = 0.2; // mano en el mástil
    p.rShZ = 0.45; p.rShY = -0.2; p.rElb = 1.1 + 0.25 * Math.sin(w * 4); p.rWr = 0.3; // rasgueo
    st.strum = Math.sin(w * 4);
    return p;
  };
  const summon = (dt, S, B) => {
    const p = B.base(), t = S.at;
    const wind = smooth(0, 0.35, t) * (1 - smooth(0.42, HIT, t));
    const hit = smooth(0.44, HIT, t) * (1 - smooth(0.75, 1.0, t));
    const mill = t < HIT ? t / HIT * Math.PI * 2 : Math.PI * 2;
    p.spineZ = 0.15 * wind - 0.35 * hit; p.chestZ = 0.12 * wind; p.headZ = 0.35 * wind - 0.15 * hit; p.headX = 0.1 * Math.sin(t * 30) * hit; p.jaw = 0.2 + 0.55 * hit;
    p.hipsY = -0.12 * hit; p.lHip = -0.4 * hit; p.rHip = 0.5 * hit; p.lKnee = -0.4 * hit; p.rKnee = -0.6 * hit; p.lFoot = 0.3 * hit;
    p.lShZ = 0.95; p.lShY = 0.55; p.lShX = -0.15; p.lElb = 1.0;
    // molinete del brazo derecho y golpe
    p.rShZ = lerp(0.45, 3.0 + 0.6 * Math.sin(mill), wind) * (1 - hit) + 0.35 * hit; p.rShX = 0.5 * wind; p.rShY = -0.2; p.rElb = 0.1 + 0.9 * hit; p.rWr = 0.3;
    p.sq = 1 + 0.05 * wind - 0.08 * hit;
    st.chord = smooth(0.44, 0.5, t) * (1 - smooth(0.6, 1.0, t));
    return p;
  };
  const z = createZombie({
    seed: 101, hair: false, bandaid: false, stubble: true, hunch: 0.45, gait: 'strut', walkPeriod: 1.3, faceTurn: 0.34, proud: true,
    scale: 1.32, bodyWidth: 1.05, armPose: [1.0, 0.8], browSlant: [-0.2, 0.3], smallLid: 0.3, eyeScale: 0.9, bareShin: false, skin: '#96b8a2',
    uniform: ['#eeeae2', '#eeeae2', '#eeeae2', '#eeeae2'], pants: '#2a2428',
    actions: { walk: { pose: starWalk, blend: 0.2 }, summon: { dur: SUMMON, next: 'walk', blend: 0.08, pose: summon } },
    poseMod: (p, S) => { if (S.action === 'idle' || S.action === 'eat') { p.lShZ = 0.95; p.lShY = 0.55; p.lShX = -0.15; p.lElb = 1.0; } },
    ...opts,
  });
  const { skull, rig, arms, legs, chest, mats } = z;
  mats.jacket.map = jacketTex(); mats.jacket.needsUpdate = true;
  mats.jacketPlain.color.set(0xe8c23a);
  mats.pants.userData.rimStrength.value = 0.55;
  mats.boot.color.set(0x2a2428);
  const mGold = toon(0xe8c23a, { rim: 0xfff0b0, rimStrength: 0.6 });

  // melena negra larga por detrás + flequillo
  const mHair = toon(0x1e1a24, { rim: 0x8080ff, rimStrength: 0.4 });
  mesh(new THREE.SphereGeometry(0.255, 22, 12, Math.PI + 1.35, Math.PI * 2 - 2.7, 0, Math.PI * 0.62), mHair, skull, [-0.02, 0.03, 0], null, [1.04, 1.06, 1.04]).material.side = THREE.DoubleSide;
  {
    const parts = [];
    for (let i = 0; i < 7; i++) { const a = Math.PI * 0.62 + i * 0.127 * Math.PI; parts.push(xform(new THREE.CapsuleGeometry(0.05, 0.28, 4, 8), [Math.cos(a) * 0.21 - 0.03, -0.12, Math.sin(a) * 0.21], [Math.sin(a) * 0.2, 0, -0.15 + Math.cos(a) * 0.1])); }
    mesh(merge(parts), mHair, skull).userData.outlineThickness = 0.009;
  }
  // anteojos de sol con forma de estrella
  const starShape = new THREE.Shape();
  for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 0.038 : 0.08; const x = Math.cos(a) * r, y = Math.sin(a) * r; k ? starShape.lineTo(x, y) : starShape.moveTo(x, y); }
  const lens = new THREE.ExtrudeGeometry(starShape, { depth: 0.012, bevelEnabled: false });
  const glasses = group(skull, [0, 0, 0]);
  for (const [az, el, s] of [[-0.5, 0.17, 1.1], [0.47, 0.2, 0.85]]) {
    const d = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
    const m = mesh(lens, toon(0x1a1622, { rim: 0xff60c0, rimStrength: 0.9 }), glasses);
    m.position.copy(d.clone().multiplyScalar(0.29)); m.lookAt(d.clone().multiplyScalar(2)); m.scale.setScalar(s);
    m.userData.outlineThickness = 0.006;
  }
  mesh(new THREE.TorusGeometry(0.27, 0.008, 4, 24, 1.3), mGold, glasses, [0, 0.06, 0], [Math.PI / 2, 0, -0.65]).userData.noOutline = true;
  // cuello alto de la chaqueta + hombreras doradas con flecos
  mesh(new THREE.CylinderGeometry(0.15, 0.1, 0.14, 18, 1, true, Math.PI * 0.75, Math.PI * 1.5), mats.jacketPlain, chest, [-0.02, 0.13, 0], [0, 0, 0.15]).material.side = THREE.DoubleSide;
  for (const s of ['L', 'R']) {
    const sz = s === 'L' ? -1 : 1;
    mesh(merge([xform(new THREE.SphereGeometry(0.085, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), [0, 0.02, 0]), ...[0, 1, 2, 3, 4].map((i) => xform(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 4), [-0.06 + i * 0.03, -0.02, sz * 0.07]))]), mGold, arms[s].sh).userData.outlineThickness = 0.006;
  }
  // capa roja de forro dorado (lado exterior rojo)
  const capeG = group(chest, [-0.14, 0.08, 0]);
  const capeGeo = new THREE.PlaneGeometry(0.82, 0.95, 8, 8); capeGeo.translate(0, -0.47, 0);
  const capePos = capeGeo.attributes.position, capeBase = capePos.array.slice();
  const mCape = toon(0xb81e2a, { rimStrength: 0.35, side: THREE.DoubleSide });
  const cape = mesh(capeGeo, mCape, capeG, null, [0, Math.PI / 2, 0]);
  cape.userData.outlineThickness = 0.008;
  mesh(new THREE.TorusGeometry(0.2, 0.02, 5, 20, Math.PI), mGold, capeG, [0.04, 0.0, 0], [Math.PI / 2, 0, Math.PI / 2]).userData.outlineThickness = 0.005;

  // ---------- guitarra en V (cuerpo a la cadera, mástil hacia delante-arriba, cara hacia la cámara)
  const gtr = group(rig.spine, [0.2, 0.08, -0.21], [0.0, 0.15, 0.5]); gtr.scale.setScalar(0.85);
  const vShape = new THREE.Shape();
  vShape.moveTo(0, 0); vShape.lineTo(-0.34, 0.16); vShape.lineTo(-0.38, 0.08); vShape.lineTo(-0.12, -0.02); vShape.lineTo(-0.38, -0.12); vShape.lineTo(-0.34, -0.2); vShape.lineTo(0.02, -0.05); vShape.closePath();
  const vGeo = new THREE.ExtrudeGeometry(vShape, { depth: 0.04, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 });
  vGeo.translate(0, 0.02, -0.02);
  const mV = toon(0xffffff, { map: guitarTex(), rim: 0xffffff, rimStrength: 0.45, emissive: 0xff2040, emissiveIntensity: 0 });
  // UV planos para la textura del relámpago
  { const uv = vGeo.attributes.uv, pos = vGeo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + 0.4) / 0.44, (pos.getY(i) + 0.22) / 0.4); }
  mesh(vGeo, mV, gtr).userData.outlineThickness = 0.01;
  mesh(merge([xform(roundedBox(0.5, 0.045, 0.025, 0.01, 1), [0.25, 0, 0]), xform(roundedBox(0.1, 0.07, 0.022, 0.01, 1), [0.53, 0.0, 0], [0, 0, 0.25])]), toon(0x3a2418), gtr).userData.outlineThickness = 0.007;
  mesh(merge([xform(roundedBox(0.05, 0.08, 0.02, 0.006, 1), [-0.12, -0.03, -0.035]), ...[0, 1, 2].map((i) => xform(new THREE.CylinderGeometry(0.008, 0.008, 0.02, 6), [-0.22, -0.1 + i * 0.035, -0.035], [Math.PI / 2, 0, 0]))]), mGold, gtr).userData.outlineThickness = 0.004;
  const strings = mesh(merge([-0.012, 0, 0.012].map((y) => xform(new THREE.CylinderGeometry(0.0025, 0.0025, 0.62, 3), [0.2, y, -0.025], [0, 0, Math.PI / 2]))), glow(0xfff4d0, 1.0), gtr);
  // correa
  mesh(new THREE.TorusGeometry(0.26, 0.016, 4, 24, Math.PI * 1.2), mats.leather, rig.spine, [0, 0.2, 0], [Math.PI / 2 + 0.3, 0.6, 0]).userData.outlineThickness = 0.005;
  const muzzle = group(gtr, [-0.1, 0, -0.05]);

  // onda expansiva + rayos del acorde
  const ringMat = glow(0xff4060, 2.2, { transparent: true, opacity: 0.8, additive: true, depthWrite: false });
  const ring = mesh(new THREE.TorusGeometry(0.4, 0.035, 6, 32), ringMat, rig.root, [0.4, 0.6, 0], [0, Math.PI / 2, 0]);
  ring.visible = false; ring.renderOrder = 5;
  const bolts = sparks(rig.root, 10, 0xffe070, 2.8, new THREE.OctahedronGeometry(1, 0));
  const notes = sparks(rig.root, 4, 0xff70c0, 2.2, new THREE.TorusGeometry(1, 0.35, 4, 8));

  const tmp = new THREE.Vector3();
  z.onUpdate((dt, p, S) => {
    const t = S.time;
    const ch = S.action === 'summon' ? st.chord : 0;
    // capa: ondea más al andar
    const amp = S.action === 'walk' ? 1 : 0.4;
    for (let i = 0; i < capePos.count; i++) {
      const x = capeBase[i * 3], y = capeBase[i * 3 + 1];
      const k = -y / 0.95;
      capePos.setZ(i, -((Math.sin(x * 9 + t * 6) * 0.04 + 0.12 + 0.25 * ch) * k * amp * (1 + ch * 2) + 0.03 * k) + 0.1 * (x / 0.4) * (x / 0.4) * (1 - 0.6 * k));
    }
    capePos.needsUpdate = true; capeGeo.computeVertexNormals();
    capeG.rotation.z = -(p.spineZ + p.chestZ) * 0.8;
    // guitarra y cuerdas brillan con el acorde
    mV.emissiveIntensity = 0.9 * ch;
    strings.scale.set(1, 1 + 3 * ch, 1 + 3 * ch);
    // onda
    ring.visible = ch > 0.02;
    if (ring.visible) {
      const k = smooth(0.44, 1.0, S.at);
      ring.scale.setScalar(0.4 + 3.5 * k); ring.position.x = 0.3 + 1.2 * k; ringMat.opacity = 0.9 * (1 - k);
    }
    rig.root.updateMatrixWorld(true);
    tmp.set(-0.1, 0, -0.03); gtr.localToWorld(tmp); rig.root.worldToLocal(tmp);
    for (let i = 0; i < 10; i++) {
      if (ch < 0.05) { bolts.hide(i); continue; }
      const a = i * 0.63 + t * 13, r = 0.15 + 0.5 * ((t * 3 + i / 10) % 1);
      bolts.set(i, tmp.x + Math.cos(a) * r, tmp.y + Math.sin(a) * r * 0.8, tmp.z + 0.1 * Math.sin(a * 2), 0.03 * ch, t * 9 + i);
    }
    // notitas al rasguear andando
    for (let i = 0; i < 4; i++) {
      const k = ((t * 0.7) + i / 4) % 1;
      if (S.action !== 'walk' || k > 0.6) { notes.hide(i); continue; }
      notes.set(i, tmp.x - 0.1 * k, tmp.y + 0.2 + 0.6 * k, tmp.z - 0.1 - 0.1 * i, 0.03 * (1 - k / 0.6), 0.3 * Math.sin(t * 4 + i));
    }
  });
  const inst = z.finish();
  inst.muzzle = muzzle;
  ring.castShadow = false;
  for (const s of [bolts, notes]) s.mesh.castShadow = false;
  return inst;
}

function lerp(a, b, t) { return a + (b - a) * t; }

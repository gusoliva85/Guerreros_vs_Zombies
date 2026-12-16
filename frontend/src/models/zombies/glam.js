// Zombi Glam: rockero glam zombi con un peinado cardado gigantesco (tanta laca que para las balas),
// rubio platino con mechas rosas, chaqueta de lentejuelas que brilla, boa de plumas celeste, pantalón plateado,
// botas de plataforma, estrellita pintada junto al ojo y un spray de laca en la mano.
//  · Armadura metal = el peinado: setArmorStage(0/1/2) lo va desinflando y despeinando (se caen mechones,
//    se le queda de punta). detach('armor') devuelve el peinado entero; debajo quedan tres pelos tristes.
//  · walk: contoneo de pasarela con pasos cruzados.
import * as THREE from 'three';
import { toon, glow, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, smooth, rng } from './_base.js';
import { sparks } from './_extra.js';

function sequinTex() {
  return paintedTexture('zGlamSequin', 256, (g, S) => {
    const R = rng(161);
    g.fillStyle = '#b0307a'; g.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 9) for (let x = (y / 9) % 2 ? 4 : 0; x < S; x += 9) {
      const k = R();
      g.fillStyle = k < 0.15 ? '#ffe0f4' : k < 0.5 ? '#e04aa0' : k < 0.8 ? '#8a2066' : '#c43a8a';
      g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
    }
    // rayo plateado en diagonal
    g.fillStyle = '#e6e9ee'; g.beginPath(); g.moveTo(S * 0.45, S * 0.15); g.lineTo(S * 0.3, S * 0.5); g.lineTo(S * 0.42, S * 0.5); g.lineTo(S * 0.33, S * 0.85); g.lineTo(S * 0.55, S * 0.42); g.lineTo(S * 0.44, S * 0.42); g.closePath(); g.fill();
  });
}
function silverTex() {
  return paintedTexture('zGlamSilver', 128, (g, S) => {
    const gr = g.createLinearGradient(0, 0, S, 0);
    gr.addColorStop(0, '#9aa2ac'); gr.addColorStop(0.3, '#eef1f5'); gr.addColorStop(0.5, '#aab2bc'); gr.addColorStop(0.8, '#e2e6ec'); gr.addColorStop(1, '#9aa2ac');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.fillStyle = 'rgba(40,40,50,0.15)'; for (let i = 0; i < 200; i++) g.fillRect((i * 37) % S, (i * 53) % S, 2, 2);
  }, { repeat: true });
}

/** Peinado cardado: racimo de bolas. stage 0 enorme, 1 desinflado, 2 despeinado de punta. */
const HAIR = [];
function hairGeo(stage) {
  if (HAIR[stage]) return HAIR[stage];
  const R = rng(170 + stage);
  const sph = new THREE.IcosahedronGeometry(1, 2);
  const parts = [];
  const k = [1, 0.8, 0.62][stage];
  for (let i = 0; i < 22; i++) {
    const az = Math.PI * 0.4 + (i / 22) * Math.PI * 1.2 + (R() - 0.5) * 0.3; // por detrás y los lados (no la cara)
    const el = -0.2 + R() * 1.4;
    const r = (0.2 + R() * 0.1) * k + 0.12;
    const s = (0.11 + R() * 0.07) * (0.6 + 0.4 * k);
    parts.push(xform(sph, [Math.cos(el) * Math.cos(az) * r - 0.04, Math.sin(el) * r * (stage === 2 ? 1.25 : 1) + 0.05 * k, Math.cos(el) * Math.sin(az) * r], null, [s, s * (stage === 2 ? 1.3 : 1), s]));
  }
  // copete sobre la frente
  parts.push(xform(sph, [0.12, 0.25 * k + 0.08, 0], null, [0.14 * k + 0.04, 0.1 * k + 0.04, 0.16 * k + 0.05]));
  if (stage === 2) for (let i = 0; i < 6; i++) parts.push(xform(new THREE.ConeGeometry(0.03, 0.18, 5), [-0.05 + (R() - 0.5) * 0.2, 0.38 + R() * 0.05, (R() - 0.5) * 0.3], [(R() - 0.5) * 0.8, 0, (R() - 0.5) * 0.8]));
  HAIR[stage] = merge(parts);
  return HAIR[stage];
}

export function build(opts = {}) {
  const catwalk = (dt, S, B) => {
    const p = B.walk(dt);
    const w = S.walkPh * Math.PI * 2, s = Math.sin(w);
    p.lHipX = 0.12 * s; p.rHipX = 0.12 * s; // pasos cruzados
    p.spineY = 0.25 * s; p.fallX = 0.1 * s; p.spineZ = 0.0; p.chestZ = 0.06;
    p.headZ = 0.15 + 0.05 * Math.sin(2 * w); p.headX = -0.15 * s; p.jaw = 0.2;
    p.lShZ = 0.4 + 0.2 * Math.sin(w + 1); p.lShY = 0.2; p.lElb = 1.4; p.lWr = 0.8 + 0.4 * Math.sin(w); // mano lánguida
    return p;
  };
  const z = createZombie({
    seed: 93, hair: true, bandaid: false, stubble: false, hunch: 0.5, gait: 'drag', walkPeriod: 1.1, faceTurn: 0.38,
    armPose: [1.2, 0.8], browSlant: [-0.25, 0.4], smallLid: 0.45, bigLid: 0.35, eyeScale: 1.05, bareShin: false, skin: '#a6c4b0',
    uniform: ['#b0307a', '#b0307a', '#b0307a', '#b0307a'], pants: '#c9cfd6',
    actions: { walk: { pose: catwalk, blend: 0.2 } },
    poseMod: (p, S) => { if (S.action === 'die') return; p.rShZ = 0.95 + 0.05 * Math.sin(S.time * 3); p.rElb = 1.1; p.rWr = 0.2; p.rShY = -0.2; },
    ...opts,
  });
  const { skull, rig, arms, legs, chest, mats } = z;
  mats.jacket.map = sequinTex(); mats.jacket.needsUpdate = true;
  mats.jacket.userData.rimStrength.value = 0.7; mats.jacket.userData.rim.value.set(0xffd0f0);
  mats.jacketPlain.color.set(0xe04aa0);
  mats.pants.map = silverTex(); mats.pants.needsUpdate = true;
  mats.pants.userData.rimStrength.value = 0.6;
  mats.boot.color.set(0xe8e2f0); mats.sole.color.set(0x8a2066);
  mats.hair.color.set(0xf4e27a);

  // plataformas en las botas
  for (const s of ['L', 'R']) mesh(roundedBox(0.25, 0.08, 0.16, 0.03, 2), mats.sole, legs[s].ankle, [0.045, -0.1, 0]).userData.outlineThickness = 0.007;
  // boa de plumas celeste alrededor del cuello
  {
    const g = new THREE.TorusGeometry(0.15, 0.05, 8, 26);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), zz = p.getZ(i); const k = 1 + 0.25 * Math.sin(Math.atan2(y, x) * 18 + zz * 80); p.setXYZ(i, x * (1 + 0.04 * (k - 1)), y * (1 + 0.04 * (k - 1)), zz * k); }
    g.computeVertexNormals();
    mesh(g, toon(0x6ad8ff, { rimStrength: 0.5 }), chest, [0.02, 0.1, 0], [Math.PI / 2, 0.2, 0]).userData.outlineThickness = 0.01;
    mesh(new THREE.CapsuleGeometry(0.045, 0.22, 4, 8), toon(0x6ad8ff, { rimStrength: 0.5 }), chest, [0.12, -0.05, -0.17], [0.2, 0, 0.15]).userData.outlineThickness = 0.009;
  }
  // estrellita pintada junto al ojo grande (lado cámara)
  const starShape = new THREE.Shape();
  for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 0.014 : 0.034; const x = Math.cos(a) * r, y = Math.sin(a) * r; k ? starShape.lineTo(x, y) : starShape.moveTo(x, y); }
  const st = mesh(new THREE.ShapeGeometry(starShape), toon(0x5ad0ff, { emissive: 0x104060, emissiveIntensity: 0.6 }), skull);
  st.position.set(0.12, 0.04, -0.2); st.lookAt(new THREE.Vector3(0.12, 0.04, -0.2).multiplyScalar(3)); st.userData.noOutline = true;
  // pintalabios
  mesh(new THREE.TorusGeometry(0.07, 0.012, 6, 16, Math.PI), toon(0xc8206a), skull, [0.2, -0.075, 0], [Math.PI / 2, 0.15, Math.PI / 2]).userData.noOutline = true;
  // spray de laca en la mano derecha
  const can = group(arms.R.wrist, [-0.004, -0.06, 0]);
  mesh(merge([xform(new THREE.CylinderGeometry(0.03, 0.03, 0.13, 12), [0, -0.02, 0]), xform(new THREE.SphereGeometry(0.03, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), [0, 0.045, 0])]), toon(0xffe070, { rim: 0xffffff, rimStrength: 0.5 }), can).userData.outlineThickness = 0.006;
  mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 8), toon(0xffffff), can, [0, 0.08, 0]);
  const mist = sparks(rig.root, 6, 0xffffff, 0.9, new THREE.IcosahedronGeometry(1, 1), { additive: false, opacity: 0.5 });
  const glitter = sparks(chest, 6, 0xffe8ff, 3.0, new THREE.OctahedronGeometry(1, 0));

  // ---------- el peinado (armadura)
  const mHair = toon(0xf0c848, { rim: 0xfff4c0, rimStrength: 0.3 });
  const mStreak = toon(0xff5ab0, { rimStrength: 0.4 });
  const armorG = group(skull, [0, 0.06, 0]);
  const wob = group(armorG);
  const hair = mesh(hairGeo(0), mHair, wob);
  hair.userData.outlineThickness = 0.012;
  const streak = mesh(merge([xform(new THREE.CapsuleGeometry(0.05, 0.25, 4, 8), [-0.05, 0.28, -0.24], [-0.5, 0, 0.9]), xform(new THREE.CapsuleGeometry(0.04, 0.2, 4, 8), [-0.24, 0.1, -0.24], [-0.3, 0, 0.3])]), mStreak, wob);
  streak.userData.outlineThickness = 0.008;
  // mechones que caen en el estado 1
  const locks = mesh(merge([xform(new THREE.CapsuleGeometry(0.05, 0.22, 4, 8), [-0.3, -0.05, 0.2], [0.3, 0, 0.2]), xform(new THREE.CapsuleGeometry(0.05, 0.22, 4, 8), [-0.32, -0.08, -0.15], [-0.3, 0, 0.2])]), mHair, wob);
  locks.userData.outlineThickness = 0.009;
  let stage = 0;
  z.setArmor({
    object: armorG,
    setStage(n) {
      if (n === stage) return;
      stage = n;
      const old = hair.geometry; hair.geometry = hairGeo(n); for (const c of hair.children) if (c.userData.isOutlineMesh) c.geometry = hairGeo(n);
      locks.visible = n < 1; streak.visible = n < 2;
      mHair.color.set(n === 0 ? 0xf0c848 : n === 1 ? 0xdcbc50 : 0xc8b060);
      armorG.rotation.set(0.1 * n, 0, -0.08 * n);
    },
  });

  z.onUpdate((dt, p, S) => {
    const t = S.time;
    // el peinado rebota con retraso
    wob.rotation.z = 0.06 * Math.sin(t * 6 - 0.8) * (S.action === 'walk' ? 1 : 0.3);
    wob.scale.y = 1 + 0.03 * Math.sin(t * 12);
    // destellos de las lentejuelas
    for (let i = 0; i < 6; i++) {
      const k = ((t * 1.3) + i / 6) % 1;
      if (k > 0.25 || p.dead > 0.5) { glitter.hide(i); continue; }
      const a = i * 1.7 + 0.3, y = -0.2 + (i % 3) * 0.1;
      glitter.set(i, Math.cos(a) * 0.21, y, -Math.abs(Math.sin(a)) * 0.2, 0.025 * Math.sin(k / 0.25 * Math.PI), t * 3);
    }
    // de vez en cuando se echa laca (idle)
    can.updateMatrixWorld(true);
    for (let i = 0; i < 6; i++) {
      const k = ((t * 0.9) + i / 6) % 1;
      if (S.action !== 'idle' || k > 0.6) { mist.hide(i); continue; }
      const v = new THREE.Vector3(0, 0.1, 0); can.localToWorld(v); rig.root.worldToLocal(v);
      mist.set(i, v.x + 0.1 * k, v.y + 0.15 * k, v.z, 0.02 + 0.05 * k);
    }
  });
  const inst = z.finish();
  for (const s of [mist, glitter]) s.mesh.castShadow = false;
  return inst;
}

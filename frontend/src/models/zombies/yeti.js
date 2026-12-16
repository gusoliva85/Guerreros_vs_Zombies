// Zombi Yeti Desertor: un yeti enorme (~2 de alto) que se pasó al bando zombi. Pelaje blanco grisáceo con
// calvas y manchas verdes de zombi, mechones en punta en hombros, antebrazos, pantorrillas y coronilla,
// manos y pies grises de cuero con garras. Lleva un casco militar ridículamente pequeño con el barboquejo
// tirante y una cartuchera cruzada; de su cuello sigue colgando la chapa del desertor.
// Usa el cuerpo base con escala 1.65, andar pesado y brazos colgando hasta las rodillas.
import * as THREE from 'three';
import { toon, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, skinTexture, rng } from './_base.js';

function furTex(key, base, dark, seed) {
  return paintedTexture('zYetiFur' + key, 256, (g, S) => {
    const R = rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, S, S);
    // mechones: trazos curvos cortos en dos tonos
    for (let i = 0; i < 900; i++) {
      const x = R() * S, y = R() * S, l = 6 + R() * 12, a = Math.PI / 2 + (R() - 0.5) * 0.9;
      g.strokeStyle = R() < 0.55 ? dark : 'rgba(255,255,255,0.75)'; g.lineWidth = 1.5 + R() * 1.5;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 3, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    // manchas verdes de zombi y calvas
    for (let i = 0; i < 6; i++) {
      const x = R() * S, y = R() * S, r = 14 + R() * 26;
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(110,170,95,0.85)'); gr.addColorStop(0.7, 'rgba(110,170,95,0.5)'); gr.addColorStop(1, 'rgba(110,170,95,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(150,165,175,0.9)'; g.beginPath(); g.ellipse(R() * S, R() * S, 10 + R() * 8, 7, R(), 0, 7); g.fill(); }
    // barro abajo
    const gr = g.createLinearGradient(0, S * 0.8, 0, S); gr.addColorStop(0, 'rgba(90,80,70,0)'); gr.addColorStop(1, 'rgba(90,80,70,0.4)');
    g.fillStyle = gr; g.fillRect(0, S * 0.8, S, S * 0.2);
  }, { repeat: true });
}

/** Mechones en punta (conos curvados) distribuidos en un arco. */
function tufts(list) {
  const cone = new THREE.ConeGeometry(1, 1, 5);
  return merge(list.map(([x, y, z, rx, rz, s, h]) => xform(cone, [x, y, z], [rx, 0, rz], [s * 1.6, h * 1.7, s * 1.6])));
}

export function build(opts = {}) {
  const z = createZombie({
    seed: 75, hair: false, bandaid: false, stubble: false, hunch: 1.3, gait: 'heavy', walkPeriod: 1.8, faceTurn: 0.3,
    scale: 1.62, bodyWidth: 1.38, headScale: 0.86, eyeScale: 0.95, browSlant: [-0.1, 0.55], smallLid: 0.5, bigLid: 0.1, bareShin: false,
    armPose: [0.55, 0.45], skin: '#a4b3bf',
    uniform: ['#e2e6e8', '#cfd5d9', '#eef0f1', '#c2c9ce'], pants: '#d6dadd',
    ...opts,
  });
  const { skull, rig, arms, legs, chest, mats } = z;
  // pelaje en lugar de uniforme
  const fur = furTex('A', '#dfe3e5', 'rgba(120,130,140,0.7)', 7);
  mats.jacket.map = fur; mats.jacket.needsUpdate = true;
  const furL = furTex('B', '#d3d8db', 'rgba(110,120,130,0.75)', 9);
  mats.pants.map = furL; mats.pants.needsUpdate = true;
  mats.jacketPlain.color.set(0xd8dcde);
  // manos y pies de cuero gris azulado
  mats.skin.map = skinTexture('#8494a2', 76); mats.skin.needsUpdate = true;
  mats.boot.color.set(0x6f7c88); mats.sole.color.set(0x56616b);
  mats.leather.color.set(0x5a4a3a);

  const mFur = toon(0xe4e8ea, { map: fur, rim: 0xffffff, rimStrength: 0.35 });
  const mFurD = toon(0xc9d0d4, { map: furL, rim: 0xffffff, rimStrength: 0.3 });
  const mClaw = toon(0x2e2a2c, { rimStrength: 0.3 });

  // melena alrededor de la cara (capucha de pelo detrás del cráneo) + mechones en la coronilla
  mesh(new THREE.SphereGeometry(0.28, 20, 14, Math.PI + 0.9, Math.PI * 2 - 1.8, 0, Math.PI * 0.82), mFur, skull, [-0.04, 0.0, 0], null, [1.0, 1.08, 1.05]).material.side = THREE.DoubleSide;
  mesh(tufts([[-0.02, 0.27, 0.0, 0, 0.3, 0.05, 0.16], [0.05, 0.26, -0.06, -0.4, -0.2, 0.045, 0.13], [-0.08, 0.25, 0.07, 0.5, 0.6, 0.045, 0.14], [-0.12, 0.2, -0.1, -0.5, 0.9, 0.04, 0.12]]), mFur, skull).userData.outlineThickness = 0.008;
  // pecho y hombros peludos
  mesh(tufts([
    [0.19, -0.02, -0.1, -0.3, -1.3, 0.05, 0.14], [0.2, -0.1, 0.05, 0.3, -1.4, 0.05, 0.13], [0.19, -0.2, -0.05, -0.1, -1.6, 0.045, 0.12],
    [0.0, 0.08, -0.26, -1.4, 0.1, 0.06, 0.16], [0.0, 0.08, 0.26, 1.4, 0.1, 0.06, 0.16], [-0.1, 0.1, -0.2, -1.0, 0.6, 0.05, 0.14], [-0.1, 0.1, 0.2, 1.0, 0.6, 0.05, 0.14],
    [-0.18, 0.02, 0.0, 0, 1.2, 0.06, 0.16],
  ]), mFur, chest).userData.outlineThickness = 0.009;
  // mechones en los antebrazos (sustituyen al puño) y en las pantorrillas
  for (const s of ['L', 'R']) {
    const sz = s === 'L' ? -1 : 1;
    mesh(tufts([[0, -0.03, sz * 0.045, sz * 1.2, 0, 0.03, 0.09], [0.04, -0.05, 0, 0, -1.3, 0.03, 0.08], [-0.04, -0.04, 0, 0, 1.3, 0.03, 0.08], [0, -0.02, -sz * 0.04, -sz * 1.2, 0, 0.028, 0.07]]), mFurD, arms[s].fore).userData.outlineThickness = 0.007;
    // garras
    mesh(merge([-0.026, 0, 0.026].map((dz, i) => xform(new THREE.ConeGeometry(0.009, 0.035, 5), [-0.01 - 0.004 * i, -0.125, dz], [0, 0, Math.PI - 0.5]))), mClaw, arms[s].wrist).userData.outlineThickness = 0.004;
    mesh(merge([-0.04, 0, 0.04].map((dz) => xform(new THREE.ConeGeometry(0.014, 0.05, 5), [0.17, -0.03, dz], [0, 0, -Math.PI / 2 - 0.3]))), mClaw, legs[s].ankle).userData.outlineThickness = 0.005;
    mesh(tufts([[0.0, 0.08, sz * 0.05, sz * 1.0, 0, 0.035, 0.1], [0.06, 0.09, 0, 0, -1.2, 0.035, 0.1], [-0.06, 0.09, 0, 0, 1.2, 0.035, 0.1]]), mFurD, legs[s].ankle).userData.outlineThickness = 0.007;
  }

  // casco militar diminuto encasquetado en la coronilla, barboquejo tirante
  const mHelm = toon(0x5c6a58, { rim: 0xe8f2ff, rimStrength: 0.45 });
  const helm = group(skull, [0.02, 0.27, -0.02], [0.1, 0, 0.18]);
  mesh(merge([xform(new THREE.SphereGeometry(0.13, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), [0, 0, 0], null, [1, 0.9, 1]), xform(new THREE.TorusGeometry(0.135, 0.014, 6, 20), [0, 0.004, 0], [Math.PI / 2, 0, 0], [1.08, 1.08, 1])]), mHelm, helm).userData.outlineThickness = 0.01;
  mesh(merge([xform(new THREE.CylinderGeometry(0.006, 0.006, 0.34, 4), [0.02, -0.16, -0.13], [0.35, 0, 0.1]), xform(new THREE.CylinderGeometry(0.006, 0.006, 0.34, 4), [0.02, -0.16, 0.13], [-0.35, 0, 0.1])]), mats.leather, helm).userData.noOutline = true;

  // cartuchera cruzada con balas
  const band = group(chest, [0.0, -0.06, 0], [0.62, 0, 0]);
  mesh(new THREE.TorusGeometry(0.255, 0.03, 6, 28), mats.leather, band, null, [Math.PI / 2, 0, 0], [1, 1.0, 0.5]).userData.outlineThickness = 0.009;
  {
    const shells = [];
    for (let i = 0; i < 9; i++) {
      const a = -0.9 + i * 0.22;
      shells.push(xform(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 6), [Math.cos(a) * 0.275, 0.0, Math.sin(a) * 0.275 * 0.5], [0, 0, 0]));
      shells.push(xform(new THREE.ConeGeometry(0.012, 0.022, 6), [Math.cos(a) * 0.275, 0.04, Math.sin(a) * 0.275 * 0.5]));
    }
    mesh(merge(shells), mats.brass, band).userData.outlineThickness = 0.005;
  }
  // morral en el cinturón (lado cámara)
  mesh(roundedBox(0.11, 0.09, 0.05, 0.02, 2), mats.leather, rig.spine, [0.08, 0.0, -0.2], [0, 0.4, 0]).userData.outlineThickness = 0.008;

  // fuera parches de tela y cordones (no pegan con el pelaje)
  rig.root.traverse((o) => { if (o.isMesh && (o.material === mats.patchA || o.material === mats.patchB || o.material === mats.lace)) o.visible = false; });
  return z.finish();
}

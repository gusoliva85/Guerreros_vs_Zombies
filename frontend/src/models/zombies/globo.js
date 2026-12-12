// Zombi en Globo Sonda: cuelga de un globo meteorológico blanco y rojo con una radiosonda colgando.
// El globo es su "armadura": detach('armor') lo revienta (devuelve el grupo del globo con un jirón de goma).
// Acción extra 'fly': piernas pateando el aire, el cuerpo hace de péndulo bajo el globo.
// Los pies están en el origen; el globo queda por encima de la cabeza.
import * as THREE from 'three';
import { toon, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, rng } from './_base.js';

const BY = 2.0, BR = 0.42; // altura del centro del globo y radio

function balloonTex() {
  // esfera: u=0.25 → +Z, u=0.5 → +X, u=0.75 → -Z (lado cámara)
  return paintedTexture('zBalloon', 512, (g, S) => {
    const R = rng(21);
    const gr = g.createLinearGradient(0, 0, 0, S);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#e2e0da');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    // gajos rojos
    g.fillStyle = '#d23b2f';
    for (const u of [0.125, 0.375, 0.625, 0.875]) g.fillRect(S * (u - 0.045), 0, S * 0.09, S);
    // costuras
    g.strokeStyle = 'rgba(120,110,100,0.35)'; g.lineWidth = 2;
    for (let u = 0; u < 1; u += 0.0625) { g.beginPath(); g.moveTo(S * u, 0); g.lineTo(S * u, S); g.stroke(); }
    // rótulo en el lado cámara
    g.save(); g.translate(S * 0.75, S * 0.47); g.scale(0.55, 1);
    g.fillStyle = '#1d2a4a'; g.font = 'bold 64px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('METEO', 0, 0); g.restore();
    g.fillStyle = '#1d2a4a'; g.fillRect(S * 0.66, S * 0.53, S * 0.18, 6);
    // remiendos de cinta adhesiva
    g.fillStyle = 'rgba(200,190,150,0.85)';
    g.save(); g.translate(S * 0.55, S * 0.3); g.rotate(0.5); g.fillRect(-30, -8, 60, 16); g.rotate(-1.0); g.fillRect(-30, -8, 60, 16); g.restore();
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(80,70,60,${0.06 * R()})`; g.fillRect(R() * S, R() * S, 3, 3); }
  });
}

export function build(opts = {}) {
  let hasBalloon = true;
  const flyPose = (dt, S, B) => {
    const p = B.base(), t = S.time;
    const w = t * Math.PI * 2 / 0.6;
    p.pivY = 1.32; p.fallZ = 0.12 * Math.sin(t * 2.1); p.fallX = 0.07 * Math.sin(t * 1.6 + 1);
    p.spineZ = 0.05; p.chestZ = 0.0; p.hipsY = 0;
    p.headZ = -0.15 + 0.06 * Math.sin(t * 3); p.headX = 0.15 * Math.sin(t * 1.3); p.jaw = 0.45 + 0.1 * Math.sin(t * 7);
    p.lShZ = 2.95; p.rShZ = 2.9; p.lShY = 0.1; p.rShY = -0.1; p.lElb = 0.15; p.rElb = 0.2; p.lWr = 0.3; p.rWr = 0.3;
    // pedaleo desesperado en el aire
    p.lHip = 0.35 + 0.5 * Math.sin(w); p.lKnee = -0.5 - 0.6 * Math.max(0, Math.sin(w + 1.2)); p.lFoot = 0.4;
    p.rHip = 0.35 + 0.5 * Math.sin(w + Math.PI); p.rKnee = -0.5 - 0.6 * Math.max(0, Math.sin(w + Math.PI + 1.2)); p.rFoot = 0.4;
    return p;
  };
  const z = createZombie({
    seed: 11, hair: true, bandaid: false, hunch: 0.8, gait: 'drag', walkPeriod: 1.3, faceTurn: 0.38,
    armPose: [1.7, 1.4], uniform: ['#5b6a80', '#4c596d', '#6c7a8f', '#414b5c'], pants: '#6b5847',
    poseMod: (p, S) => {
      if (!hasBalloon || S.action === 'fly' || S.action === 'die') return;
      p.rShZ = 2.75; p.rShY = -0.1; p.rElb = 0.25; p.rWr = 0.4; // sujeta el cordel en alto
    },
    actions: { fly: { pose: flyPose, blend: 0.3 } },
    ...opts,
  });
  const { rig, arms, mats } = z;
  const root = rig.root;
  const mBal = toon(0xe4e4e4, { map: balloonTex(), rim: 0xffffff, rimStrength: 0.12 });
  const mString = toon(0xe8e2d0, { rimStrength: 0.1 });
  const mBox = toon(0xf2efe6);
  const mOrange = toon(0xe0702a);

  const balloon = group(root, [0.02, 0, 0.06]);
  const bob = group(balloon, [0, BY, 0]);
  // globo en forma de gota
  const bg = new THREE.SphereGeometry(BR, 24, 18);
  { const p = bg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = y < 0 ? 1 - 0.35 * Math.pow(-y / BR, 2.2) : 1; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, y * (y < 0 ? 1.15 : 1.05)); } bg.computeVertexNormals(); }
  const sphere = mesh(bg, mBal, bob);
  sphere.userData.outlineThickness = 0.014;
  // cuello y nudo
  const neck = mesh(merge([xform(new THREE.CylinderGeometry(0.03, 0.06, 0.1, 12), [0, -BR * 1.15 - 0.02, 0]), xform(new THREE.SphereGeometry(0.035, 10, 8), [0, -BR * 1.15 - 0.09, 0])]), mBal, bob);
  // radiosonda colgando (caja con franja, antena) de su propio cordel
  const sonde = group(bob, [0, -BR * 1.15 - 0.09, 0]);
  const sondeSwing = group(sonde);
  mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.5, 4), mString, sondeSwing, [-0.12, -0.24, -0.06], [0.25, 0, -0.45]).userData.noOutline = true;
  const box = group(sondeSwing, [-0.24, -0.5, -0.12]);
  mesh(roundedBox(0.09, 0.11, 0.07, 0.015, 2), mBox, box);
  mesh(roundedBox(0.092, 0.025, 0.072, 0.008, 1), mOrange, box, [0, 0.02, 0]).userData.noOutline = true;
  mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 4), mats.metal, box, [0, -0.13, 0]).userData.noOutline = true;
  // jirón de goma (aparece al reventar)
  const scrapGeo = new THREE.IcosahedronGeometry(0.12, 1);
  { const p = scrapGeo.attributes.position, R = rng(5); for (let i = 0; i < p.count; i++) { const k = 0.5 + R() * 0.8; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.6, p.getZ(i) * k); } scrapGeo.computeVertexNormals(); }
  const scrap = mesh(scrapGeo, toon(0xd23b2f), bob, [0, -0.2, 0]);
  scrap.visible = false;
  // cordeles: del nudo a cada mano (se recalculan cada frame)
  const strings = [];
  for (let i = 0; i < 2; i++) { const s = mesh(new THREE.CylinderGeometry(0.005, 0.005, 1, 4), mString, root); s.userData.noOutline = true; strings.push(s); }

  z.setArmor({
    object: balloon,
    onDetach() {
      hasBalloon = false;
      sphere.visible = false; neck.visible = false; scrap.visible = true;
      strings.forEach((s) => (s.visible = false));
    },
  });

  const knot = new THREE.Vector3(), hand = new THREE.Vector3(), mid = new THREE.Vector3(), dir = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  z.onUpdate((dt, p, S) => {
    if (!hasBalloon) return;
    const t = S.time, fly = S.action === 'fly';
    bob.position.set(0.03 * Math.sin(t * 1.7), BY + 0.05 * Math.sin(t * 2.3) + (fly ? 0 : -0.05), 0.03 * Math.cos(t * 1.3));
    bob.rotation.set(0.08 * Math.sin(t * 1.9), 0, 0.1 * Math.sin(t * 1.5 + 0.5) - (fly ? 0 : 0.05));
    sondeSwing.rotation.set(0.25 * Math.sin(t * 2.6), 0, 0.3 * Math.sin(t * 2.2 + 1));
    // cordeles rectos del nudo a las manos
    root.updateMatrixWorld(true);
    knot.set(0, -BR * 1.15 - 0.1, 0); bob.localToWorld(knot); root.worldToLocal(knot);
    const hands = fly ? [arms.L.wrist, arms.R.wrist] : [arms.R.wrist, arms.R.wrist];
    strings.forEach((s, i) => {
      hands[i].getWorldPosition(hand); root.worldToLocal(hand);
      if (!fly && i === 1) hand.add(new THREE.Vector3(0.02, 0, -0.02));
      dir.subVectors(knot, hand); const len = dir.length();
      mid.addVectors(knot, hand).multiplyScalar(0.5);
      s.position.copy(mid); s.scale.set(1, len, 1);
      s.quaternion.setFromUnitVectors(up, dir.normalize());
      s.visible = !(i === 1 && !fly);
    });
  });
  return z.finish();
}

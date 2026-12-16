// Zombi Caballero: un recluta que se metió en la armadura del museo del castillo y le queda enorme.
// Yelmo de cántaro con la visera de "hocico" levantada (le bambolea al andar), penacho rojo, peto
// gigante que le llega a las rodillas, hombreras desparejas y la cartulina del museo "NO TOCAR" todavía
// colgando. Arrastra una espada oxidada más larga que él.
//  · Armadura metal: setArmorStage(0/1/2) abolla y raya; se pierde el penacho y luego la visera y una hombrera.
//    detach('armor') devuelve yelmo + peto + hombreras juntos.
import * as THREE from 'three';
import { toon, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, dentGeometry, swapGeo, smooth, rng } from './_base.js';
import { tube } from './_extra.js';

function steelTex(stage) {
  return paintedTexture('zKnightSteel' + stage, 256, (g, S) => {
    const R = rng(110 + stage);
    const gr = g.createLinearGradient(0, 0, 0, S);
    gr.addColorStop(0, '#b9c0c6'); gr.addColorStop(0.5, '#8e98a0'); gr.addColorStop(1, '#6f7880');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    // reflejo vertical de metal pulido
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(S * 0.18, 0, S * 0.06, S); g.fillRect(S * 0.68, 0, S * 0.03, S);
    // óxido y polvo de museo
    for (let i = 0; i < 6 + stage * 6; i++) { const x = R() * S, y = R() * S, r = 6 + R() * 18; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(150,80,40,0.55)'); q.addColorStop(1, 'rgba(150,80,40,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    // remaches en los bordes
    g.fillStyle = 'rgba(60,60,70,0.7)'; for (let x = 8; x < S; x += 22) { g.beginPath(); g.arc(x, 8, 3.5, 0, 7); g.fill(); g.beginPath(); g.arc(x, S - 8, 3.5, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.5;
    for (let i = 0; i < 8 + stage * 22; i++) { const x = R() * S, y = R() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 40, y + (R() - 0.5) * 18); g.stroke(); }
    if (stage >= 1) { g.strokeStyle = 'rgba(30,30,35,0.85)'; g.lineWidth = 3; for (let i = 0; i < stage * 4; i++) { let x = R() * S, y = R() * S; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (R() - 0.5) * 30; y += R() * 18; g.lineTo(x, y); } g.stroke(); } }
  });
}
function cardTex() {
  return paintedTexture('zKnightCard', 128, (g, S) => {
    g.fillStyle = '#f2ead2'; g.fillRect(0, 0, S, S);
    g.strokeStyle = '#7a2a22'; g.lineWidth = 6; g.strokeRect(6, 6, S - 12, S - 12);
    g.fillStyle = '#7a2a22'; g.font = 'bold 30px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('NO', S / 2, S * 0.36); g.fillText('TOCAR', S / 2, S * 0.64);
    g.fillStyle = 'rgba(80,60,40,0.4)'; g.font = '11px serif'; g.fillText('Sala 3 · s. XIV', S / 2, S * 0.86);
  });
}

let G = null;
function geos() {
  if (G) return G;
  // yelmo de cántaro con cimera redondeada (torno, abierto abajo)
  const hp = [[0.0, 0.44], [0.12, 0.43], [0.22, 0.39], [0.27, 0.32], [0.285, 0.2], [0.292, 0.1], [0.3, 0.06], [0.33, 0.04], [0.335, 0.025], [0.3, 0.03]].reverse().map(([r, y]) => new THREE.Vector2(r, y));
  const helm = new THREE.LatheGeometry(hp, 28);
  // abertura de la cara: aplastar hacia dentro no; dejamos el yelmo con la parte delantera recortada en la textura? → usamos visera aparte
  const bp = [[0.0, -0.06], [0.235, -0.05], [0.255, 0.05], [0.262, 0.15], [0.255, 0.24], [0.225, 0.31], [0.17, 0.35], [0.1, 0.37]].map(([r, y]) => new THREE.Vector2(r, y));
  const breast = new THREE.LatheGeometry(bp, 26);
  const D = [
    [{ at: [0.25, 0.2, -0.12], r: 0.06, depth: 0.015 }],
    [{ at: [0.25, 0.2, -0.12], r: 0.08, depth: 0.04 }, { at: [0.1, 0.3, -0.25], r: 0.07, depth: 0.035 }, { at: [0.28, 0.05, 0.08], r: 0.06, depth: 0.03 }],
    [{ at: [0.25, 0.2, -0.12], r: 0.1, depth: 0.07 }, { at: [0.1, 0.3, -0.25], r: 0.09, depth: 0.06 }, { at: [0.28, 0.05, 0.08], r: 0.08, depth: 0.05 }, { at: [0.0, 0.4, 0.0], r: 0.1, depth: 0.06 }, { at: [0.15, 0.1, -0.26], r: 0.08, depth: 0.05 }],
  ];
  G = { helm: D.map((d) => dentGeometry(helm, d)), breast: D.map((d) => dentGeometry(breast, d.map((x) => ({ ...x, at: [x.at[0], x.at[1] - 0.1, x.at[2]] })))) };
  // visera de hocico (apunta a +X), con rendijas
  const v = new THREE.ConeGeometry(0.19, 0.26, 16, 1, true);
  v.rotateZ(-Math.PI / 2); v.scale(1, 0.85, 1.1);
  G.visor = v;
  G.slits = merge([-0.035, 0.035].map((y) => xform(roundedBox(0.1, 0.012, 0.2, 0.005, 1), [0.06, y, 0], [0, 0, 0.1])));
  G.pauldron = new THREE.SphereGeometry(0.13, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
  G.fauld = merge([0, 1, 2].map((i) => xform(new THREE.CylinderGeometry(0.29 + i * 0.015, 0.3 + i * 0.015, 0.06, 24, 1, true), [0, -0.09 - i * 0.055, 0])));
  return G;
}

export function build(opts = {}) {
  const z = createZombie({
    seed: 81, hair: false, bandaid: false, stubble: true, mustache: true, hunch: 0.9, gait: 'drag', walkPeriod: 1.5, faceTurn: 0.36,
    armPose: [1.5, 0.6], browSlant: [0.5, -0.25], smallLid: 0.35, eyeScale: 1.0, bareShin: false,
    uniform: ['#6b4f7a', '#5c4369', '#7b5f8a', '#4e3a5a'], pants: '#5a4a62',
    poseMod: (p, S) => {
      // la derecha arrastra la espada
      if (S.action === 'die') return;
      p.rShZ = 0.35 + (S.action === 'walk' ? 0.05 * Math.sin(S.time * 4) : 0); p.rShY = -0.1; p.rElb = 0.25; p.rWr = 0.0;
    },
    ...opts,
  });
  const g = geos();
  const { skull, rig, arms, chest, mats } = z;
  const texes = [steelTex(0), steelTex(1), steelTex(2)];
  const mSteel = toon(0xffffff, { map: texes[0], rim: 0xffffff, rimStrength: 0.55 });
  const mSteelD = toon(0x8a939a, { rim: 0xffffff, rimStrength: 0.5 });
  const mDark = toon(0x1c1618, { rimStrength: 0 }); mDark.side = THREE.BackSide;
  const mPlume = toon(0xc8302a, { rimStrength: 0.35 });
  const mGold = toon(0xd8b25a, { rim: 0xfff0b0, rimStrength: 0.5 });

  // ---------- yelmo (demasiado grande: le cae sobre las cejas y se tambalea)
  const armorG = group(skull, [-0.02, 0.0, 0], [0, 0, 0.16]);
  const wob = group(armorG);
  const helm = mesh(g.helm[0], mSteel, wob, [0, 0, 0], null, [1, 1, 0.98]);
  helm.userData.outlineThickness = 0.013;
  const inner = mesh(g.helm[0], mDark, wob, [0, 0, 0], null, [0.97, 0.99, 0.95]); inner.userData.noOutline = true;
  // franja dorada y cimera
  mesh(merge([xform(new THREE.TorusGeometry(0.29, 0.015, 6, 30), [0, 0.12, 0], [Math.PI / 2, 0, 0]), xform(roundedBox(0.04, 0.34, 0.03, 0.012, 1), [0.2, 0.3, 0], [0, 0, -0.75])]), mGold, wob).userData.outlineThickness = 0.006;
  // agujero de la cara: placa oscura con forma de ventana delante (los ojos asoman bajo la visera)
  // visera de hocico levantada con bisagras a los lados
  const visorG = group(wob, [0.0, 0.2, 0]);
  const visor = group(visorG, [0.22, 0.04, 0], [0, 0, 1.35]);
  mesh(g.visor, mSteel, visor, [0.08, 0, 0]).material.side = THREE.DoubleSide;
  mesh(g.slits, mats.mouth, visor, [0.03, 0, 0]).userData.noOutline = true;
  mesh(merge([xform(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 10), [0.0, 0.22, -0.29], [Math.PI / 2, 0, 0]), xform(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 10), [0.0, 0.22, 0.29], [Math.PI / 2, 0, 0])]), mGold, wob).userData.outlineThickness = 0.005;
  // penacho de plumas
  const plume = group(wob, [-0.05, 0.42, 0], [0, 0, 0.5]);
  mesh(merge([xform(new THREE.CapsuleGeometry(0.05, 0.22, 4, 8), [-0.05, 0.14, 0], [0, 0, 0.6], [1, 1, 0.6]), xform(new THREE.CapsuleGeometry(0.04, 0.18, 4, 8), [-0.11, 0.1, 0.03], [0.3, 0, 1.0], [1, 1, 0.6]), xform(new THREE.CapsuleGeometry(0.035, 0.15, 4, 8), [0.01, 0.1, -0.03], [-0.3, 0, 0.3], [1, 1, 0.6])]), mPlume, plume).userData.outlineThickness = 0.009;
  mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.05, 10), mGold, plume);

  // ---------- peto enorme (sobre la columna) con faldares
  const breastG = group(rig.spine, [0.02, 0.08, 0]);
  const breast = mesh(g.breast[0], mSteel, breastG, null, null, [1, 1, 0.9]);
  breast.userData.outlineThickness = 0.012;
  mesh(g.fauld, mSteelD, breastG, null, null, [1, 1, 0.9]).material.side = THREE.DoubleSide;
  // cartulina del museo colgando de un cordel
  const card = group(breastG, [0.27, 0.2, -0.08]);
  mesh(tube([[0, 0, 0], [0.02, -0.05, -0.01], [0.02, -0.09, 0]], 0.004, 6, 4), mats.leather, card).userData.noOutline = true;
  mesh(roundedBox(0.006, 0.09, 0.09, 0.003, 1), toon(0xffffff, { map: cardTex() }), card, [0.02, -0.14, 0], [0, -0.5, 0]).userData.outlineThickness = 0.005;
  // hombreras desparejas
  const pL = mesh(g.pauldron, mSteel, arms.L.sh, [0, 0.02, -0.02], [-0.4, 0, 0], [1.1, 0.9, 1.1]); pL.userData.outlineThickness = 0.01;
  const pR = mesh(g.pauldron, mSteelD, arms.R.sh, [0, 0.02, 0.02], [0.4, 0, 0], [0.9, 0.8, 0.9]); pR.userData.outlineThickness = 0.01;

  // ---------- espada oxidada en la mano derecha (punta arrastrando)
  const sword = group(arms.R.wrist, [-0.004, -0.05, 0]);
  const mBlade = toon(0xb9b2a8, { rim: 0xffffff, rimStrength: 0.5 });
  mesh(merge([xform(roundedBox(0.06, 0.78, 0.014, 0.006, 1), [0, -0.47, 0]), xform(new THREE.ConeGeometry(0.03, 0.08, 4), [0, -0.9, 0], [Math.PI, Math.PI / 4, 0], [1, 1, 0.3])]), mBlade, sword).userData.outlineThickness = 0.007;
  mesh(merge([xform(roundedBox(0.2, 0.03, 0.03, 0.01, 1), [0, -0.07, 0]), xform(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 8), [0, 0.0, 0]), xform(new THREE.SphereGeometry(0.028, 10, 8), [0, 0.07, 0])]), mGold, sword).userData.outlineThickness = 0.006;

  let stage = 0;
  z.setArmor({
    object: armorG,
    setStage(n) {
      if (n === stage) return;
      stage = n;
      swapGeo(helm, g.helm[n]); swapGeo(breast, g.breast[n]);
      mSteel.map = texes[n]; mSteel.needsUpdate = true;
      plume.visible = n < 1; visorG.visible = n < 2; pR.visible = n < 2;
      armorG.rotation.set(0.08 * n, 0, 0.16 + 0.1 * n);
    },
    onDetach() {
      // el peto y las hombreras salen volando con el yelmo
      armorG.attach(breastG); armorG.attach(pL); armorG.attach(pR);
    },
  });

  // el yelmo y la visera bailan al andar; la espada mantiene la punta hacia el suelo
  let v = 0, x = 0, last = 0;
  z.onUpdate((dt, p, S) => {
    const tgt = p.headZ + p.spineZ + p.hipsY * 5;
    const acc = (tgt - last) / Math.max(dt, 1e-3); last = tgt;
    v += (-x * 150 - v * 8 - acc * 0.6) * dt; x += v * dt; x = Math.max(-0.22, Math.min(0.22, x));
    wob.rotation.z = x; wob.position.y = -0.02 - Math.abs(x) * 0.08;
    visor.rotation.z = 1.35 + x * 2.2;
    if (plume.visible) plume.rotation.z = 0.5 - x * 1.5 + 0.1 * Math.sin(S.time * 6);
    card.rotation.z = -(p.spineZ + p.fallZ) + 0.3 * Math.sin(S.time * 5);
    const chain = p.fallZ + p.spineZ + p.chestZ + p.rShZ + p.rElb + p.rWr;
    sword.rotation.set(-0.15, 0, (S.action === 'die' ? 0.3 : 0.75) - chain);
  });
  return z.finish();
}

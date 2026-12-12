// Zombi Surfista de Asalto: tabla de surf pintada de camuflaje bajo el brazo derecho (armadura tipo 'tabla'),
// mechón decolorado de punta, gafas de sol en la frente, bermudas floreadas y descalzo (dedos verdes).
// Camina relajado, balanceando los hombros y cabeceando "al ritmo de las olas".
//  · setArmorStage: 1 = mordisco en el canto + grieta, 2 = partida y emparchada con cinta, la punta caída.
//  · detach('armor') suelta la tabla; después camina normal.  Acciones: walk, eat, die, hurt, idle.
import * as THREE from 'three';
import { toon, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, rng } from './_base.js';
import { strip, stripFeet } from './_z56.js';

const L = 1.12, W = 0.3, T = 0.05;
let G = null;
function geos() {
  if (G) return G;
  // contorno de la tabla en XY (X = largo, Y = ancho); se parte en dos mitades por x=0
  const half = (side, bite) => {
    const s = new THREE.Shape();
    if (side > 0) { // punta
      s.moveTo(0, -W / 2);
      s.bezierCurveTo(L * 0.25, -W / 2, L * 0.42, -W * 0.3, L / 2, 0);
      s.bezierCurveTo(L * 0.42, W * 0.3, L * 0.25, W / 2, 0, W / 2);
      s.lineTo(0, -W / 2);
    } else { // cola (con mordisco opcional en el canto superior)
      s.moveTo(0, W / 2);
      if (bite) {
        s.lineTo(-L * 0.08, W / 2);
        for (let i = 0; i < 4; i++) { const x0 = -L * 0.08 - i * 0.045; s.quadraticCurveTo(x0 - 0.022, W / 2 - 0.09, x0 - 0.045, W / 2); }
        s.lineTo(-L * 0.3, W / 2 - 0.01);
      }
      s.bezierCurveTo(-L * 0.3, W / 2, -L * 0.46, W * 0.38, -L / 2, W * 0.12);
      s.lineTo(-L / 2, -W * 0.12);
      s.bezierCurveTo(-L * 0.46, -W * 0.38, -L * 0.3, -W / 2, 0, -W / 2);
      s.lineTo(0, W / 2);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.016, bevelSegments: 3, curveSegments: 14 });
    g.translate(0, 0, -T / 2);
    return g;
  };
  G = { nose: half(1), tail: half(-1, false), tailBit: half(-1, true) };
  G.fin = new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(-0.02, -0.09, -0.1, -0.12); s.quadraticCurveTo(-0.06, -0.04, -0.09, 0); s.lineTo(0, 0); return s; })(), { depth: 0.012, bevelEnabled: false });
  return G;
}
function boardTex() {
  return paintedTexture('z56surfCamo', 256, (g, S) => {
    const R = rng(77);
    g.fillStyle = '#7c8a4a'; g.fillRect(0, 0, S, S);
    const cols = ['#55622f', '#a39a62', '#3b3f24'];
    for (const c of cols) { g.fillStyle = c; for (let i = 0; i < 12; i++) { const x = R() * S, y = R() * S, r = 14 + R() * 22; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.beginPath(); for (let a = 0; a < 6.28; a += 0.6) { const rr = r * (0.6 + R() * 0.6); g.lineTo(x + ox + Math.cos(a) * rr * 1.5, y + oy + Math.sin(a) * rr); } g.fill(); } } }
    // larguero blanco a lo largo (y=0 → v=0) y franja naranja de "asalto"
    g.fillStyle = '#f3ecd6'; g.fillRect(0, 0, S, 5); g.fillRect(0, S - 5, S, 5);
    g.fillStyle = '#e8672a'; g.fillRect(S * 0.2, 0, 12, S);
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '30,30,20' : '250,250,230'},${0.08 * R()})`; g.fillRect(R() * S, R() * S, 3, 2); }
  }, { repeat: true });
}
function shortsTex() {
  return paintedTexture('z56shorts', 256, (g, S) => {
    const R = rng(8);
    g.fillStyle = '#2a8fb0'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 16; i++) {
      const x = R() * S, y = R() * S, r = 9 + R() * 8;
      g.fillStyle = R() < 0.5 ? '#f5d24a' : '#f2f0e6';
      for (let k = 0; k < 5; k++) { const a = k * 1.256; g.beginPath(); g.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.75, r * 0.45, a, 0, 7); g.fill(); }
      g.fillStyle = '#e8672a'; g.beginPath(); g.arc(x, y, r * 0.4, 0, 7); g.fill();
    }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(20,30,40,${0.1 * R()})`; g.fillRect(R() * S, R() * S, 3, 2); }
  }, { repeat: true });
}

export function build(opts = {}) {
  let hasBoard = true;
  const z = createZombie({
    seed: 31, hair: false, bandaid: false, hunch: 0.75, gait: 'drag', walkPeriod: 1.25, faceTurn: 0.42, bareShin: false,
    armPose: [1.55, 1.2], browSlant: [-0.1, 0.35], smallLid: 0.6, bigLid: 0.35, stubble: true,
    uniform: ['#6f7d46', '#5b6838', '#8a9156', '#4a5430'], pants: '#2a8fb0',
    poseMod: (p, S) => {
      if (S.action === 'walk' || S.action === 'idle') {
        // vaivén relajado de hombros y cabeceo surfero
        const w = S.time * 4.8;
        p.spineY += 0.12 * Math.sin(w * 0.5); p.headZ += 0.06 * Math.sin(w); p.chestZ += 0.04 * Math.sin(w * 0.5 + 1);
      }
      if (!hasBoard || S.action === 'die') return;
      // brazo derecho abrazando la tabla
      p.rShZ = 0.35; p.rShY = -0.05; p.rShX = 0.35; p.rElb = 1.05; p.rWr = 0.3;
    },
    ...opts,
  });
  const { rig, skull, chest, legs, mats } = z;
  strip(z, { tag: true, chain: true, buttons: true, epaulettes: true, lace: true });
  stripFeet(z);
  const g = geos();

  mats.pants.map = shortsTex(); mats.pants.needsUpdate = true;
  const mHair = toon(0xf2dc78, { rim: 0xffffff, rimStrength: 0.3 });
  const mShade = toon(0x1a1c22, { rim: 0x9fe0ff, rimStrength: 0.9 });
  const mFrame = toon(0xe8672a, { rimStrength: 0.3 });
  const mBoard = toon(0xffffff, { map: boardTex(), rim: 0xf0ffd8, rimStrength: 0.3 });
  const mFin = toon(0x2c2f28);
  const mTape = toon(0xb8bcbf, { rim: 0xffffff, rimStrength: 0.4 });
  const mCrack = toon(0x2a2a20);

  // pies descalzos con dedos
  for (const sd of ['L', 'R']) {
    const a = legs[sd].ankle;
    const toes = [];
    for (let i = 0; i < 4; i++) toes.push(xform(new THREE.SphereGeometry(0.024, 8, 6), [0.15, -0.04, -0.045 + i * 0.03], null, [1.1, 0.8, 0.9]));
    mesh(merge([xform(new THREE.SphereGeometry(0.075, 14, 10), [0.06, -0.035, 0], null, [1.45, 0.5, 0.85]), xform(new THREE.CylinderGeometry(0.04, 0.05, 0.08, 10), [0, 0.02, 0]), ...toes]), mats.skin, a);
  }
  // mechón decolorado de punta
  // tupé en forma de ola que rompe hacia delante
  const spikes = [];
  for (const [x, zz, rz, rx, h, r] of [[0.0, 0, -0.55, 0, 0.3, 0.085], [-0.05, -0.09, -0.45, -0.45, 0.24, 0.065], [-0.05, 0.09, -0.45, 0.45, 0.22, 0.065], [-0.12, 0, -0.2, 0, 0.2, 0.06]]) {
    const c = new THREE.ConeGeometry(r, h, 10); c.translate(0, h / 2, 0);
    // punta curvada hacia abajo (rizo de la ola)
    const pa = c.attributes.position; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i) / h; pa.setX(i, pa.getX(i) + y * y * h * 0.35); pa.setY(i, pa.getY(i) - y * y * y * h * 0.25); }
    c.computeVertexNormals();
    spikes.push(xform(c, [x, 0.21, zz], [rx, 0, rz]));
  }
  mesh(merge(spikes), mHair, skull).userData.outlineThickness = 0.009;
  // gafas de sol subidas a la frente
  const sg = group(skull, [0.18, 0.2, -0.01], [0, 0, -0.75]);
  mesh(merge([xform(new THREE.SphereGeometry(0.06, 14, 10), [0, 0, -0.07], null, [0.35, 0.8, 1.1]), xform(new THREE.SphereGeometry(0.06, 14, 10), [0, 0, 0.07], null, [0.35, 0.8, 1.1])]), mShade, sg);
  mesh(merge([xform(new THREE.CapsuleGeometry(0.01, 0.07, 3, 6), [0.0, 0.03, 0], [Math.PI / 2, 0, 0])]), mFrame, sg).userData.outlineThickness = 0.006;

  // ---------------- la tabla (armadura)
  const board = group(chest, [0.02, -0.2, 0.33], [0.06, 0, 0.12]);
  const noseG = group(board);
  const nose = mesh(g.nose, mBoard, noseG); nose.userData.outlineThickness = 0.012;
  const tail = mesh(g.tail, mBoard, board); tail.userData.outlineThickness = 0.012;
  mesh(g.fin, mFin, board, [-L * 0.44, -W * 0.5 + 0.02, -0.006], [0, 0, 0]).userData.outlineThickness = 0.006;
  mesh(g.fin, mFin, board, [-L * 0.38, -W * 0.5 + 0.03, -0.006], [0, 0, 0], [0.7, 0.7, 1]).userData.outlineThickness = 0.006;
  // grieta (estado 1) y cinta adhesiva (estado 2)
  const crack = mesh(merge([xform(roundedBox(0.12, 0.012, 0.09, 0.004, 1), [0.05, 0.07, 0], [0, 0, -0.6]), xform(roundedBox(0.1, 0.012, 0.09, 0.004, 1), [0.1, 0.0, 0], [0, 0, 0.7])]), mCrack, board);
  crack.userData.noOutline = true; crack.visible = false;
  const tape = mesh(merge([xform(roundedBox(0.07, W + 0.03, T + 0.05, 0.012, 2), [0.0, 0, 0], [0, 0, 0.15]), xform(roundedBox(0.06, W + 0.02, T + 0.05, 0.012, 2), [0.05, 0, 0], [0, 0, -0.25])]), mTape, board);
  tape.visible = false;

  z.setArmor({
    object: board,
    setStage(n) {
      swapGeoSafe(tail, n >= 1 ? g.tailBit : g.tail);
      crack.visible = n === 1;
      tape.visible = n >= 2;
      noseG.rotation.z = n >= 2 ? -0.28 : 0;
      noseG.position.y = n >= 2 ? -0.01 : 0;
    },
    onDetach() { hasBoard = false; },
  });
  function swapGeoSafe(m, geo) { m.geometry = geo; for (const c of m.children) if (c.userData.isOutlineMesh) c.geometry = geo; }

  // la tabla se mece un poco con el paso
  z.onUpdate((dt, p, S) => {
    if (!hasBoard) return;
    board.rotation.x = 0.06 + 0.04 * Math.sin(S.time * 4.8 + 0.5);
  });
  return z.finish();
}

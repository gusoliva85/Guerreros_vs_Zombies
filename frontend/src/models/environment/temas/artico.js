// Mundo 7 — "Frente Ártico": casillas de nieve compacta / hielo azulado, ventisqueros, lago
// helado al fondo con un rompehielos varado, pinos nevados, iglúes, carpa militar blanca con
// estufa humeante, muñeco de nieve con casco y un pingüino que cruza deslizándose de panza.
import {
  THREE, C, toon, glow, outline, paintedTexture, Baker, rng, fbm, smooth, mat4, geo,
  terrain, detailTexture, tileBoard, boardSlab, blot, bevel, skyDome, bake, inst, bagsMesh,
  halos, smoke, makeFlag, signBoard, lettering, tankPads, bunker, finish, lightPools,
} from './kit.js';
import { sandbagWall, crate, ammoBox, drum } from '../props.js';
import { flagTexture } from '../texturas.js';

const LAKE = [8.5, -4.2, 3.6, 1.6];

function height(x, z) {
  const d = Math.hypot(Math.max(-0.62 - x, 0, x - 8.62), Math.max(-0.62 - z, 0, z - 4.62));
  let h = -0.03 + (fbm(x * 0.45 + 3, z * 0.45) - 0.5) * 0.22 * smooth(0.25, 2.0, d);
  h += smooth(-1.8, -4.5, z) * (0.3 + fbm(x * 0.25, z * 0.3) * 0.9);
  h += smooth(-7, -22, z) * (1 + fbm(x * 0.07 + 7, z * 0.09) * 4.5);
  h += smooth(5.6, 8.5, z) * 0.3;
  const q = Math.hypot((x - LAKE[0]) / LAKE[2], (z - LAKE[1]) / LAKE[3]);
  if (q < 1.4) h = h * smooth(0.85, 1.35, q) + 0.02 * (1 - smooth(0.85, 1.35, q));
  return h;
}
function color(x, z, out) {
  const n = fbm(x * 0.35 + 11, z * 0.35 - 4), n2 = fbm(x * 1.3, z * 1.3);
  out.set('#c2d0e2').lerp(C('#adbed6'), smooth(0.35, 0.72, n));
  out.lerp(C('#b8c8e0'), smooth(0.6, 0.75, n2) * 0.35);
  // huellas / nieve pisada en base y camino zombi
  let w = smooth(-0.7, -1.3, x) * smooth(-1.2, -0.7, z) * (1 - smooth(5.0, 5.8, z));
  w = Math.max(w, smooth(8.7, 9.2, x) * smooth(-1.0, -0.6, z) * (1 - smooth(4.7, 5.4, z)));
  w = Math.max(w, (1 - smooth(0.2, 0.4, Math.abs(z - 5.15))) * smooth(-3.5, -2.5, x));
  out.lerp(C('#9cafca'), w * smooth(0.25, 0.5, n2) * 0.8);
  const q = Math.hypot((x - LAKE[0]) / LAKE[2], (z - LAKE[1]) / LAKE[3]);
  out.lerp(C('#8fc4e8'), 1 - smooth(0.85, 1.0, q));
  return out;
}

function paintTile(g, S, v, R) {
  if (v < 2) {
    g.fillStyle = v ? '#cfdcea' : '#d4e0ec'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 9; i++) blot(g, R() * S, R() * S, S * (0.1 + R() * 0.22), R() < 0.5 ? 'rgba(255,255,255,0.3)' : 'rgba(130,155,195,0.2)');
    for (let i = 0; i < 600; i++) { g.fillStyle = R() < 0.6 ? 'rgba(255,255,255,0.8)' : 'rgba(140,165,200,0.3)'; g.fillRect(R() * S, R() * S, 2, 2); }
    // huellas de bota
    if (v) for (let k = 0; k < 3; k++) { g.fillStyle = 'rgba(140,165,205,0.35)'; g.beginPath(); g.ellipse(S * 0.3 + k * S * 0.2, S * (0.6 + (k % 2) * 0.12), 9, 15, 0.3, 0, 7); g.fill(); }
    bevel(g, S, 1.0, 'rgba(110,140,180,0.5)');
  } else {
    // hielo azulado con grietas
    const gr = g.createLinearGradient(0, 0, S, S); gr.addColorStop(0, '#86aed8'); gr.addColorStop(1, v === 2 ? '#6c96c6' : '#7099c8');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 6; i++) blot(g, R() * S, R() * S, S * (0.15 + R() * 0.2), 'rgba(255,255,255,0.18)');
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 2.5; g.lineCap = 'round';
    for (let k = 0; k < 3; k++) { let x = R() * S, y = R() * S, a = R() * 6; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 5; j++) { a += (R() - 0.5) * 1.4; x += Math.cos(a) * 26; y += Math.sin(a) * 26; g.lineTo(x, y); } g.stroke(); }
    // reflejo diagonal
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.moveTo(S * 0.1, S * 0.5); g.lineTo(S * 0.5, S * 0.1); g.lineTo(S * 0.62, S * 0.1); g.lineTo(S * 0.1, S * 0.62); g.fill();
    // escarcha en los bordes
    for (let i = 0; i < 160; i++) { const e = R() * 4 | 0, t = R() * S, d = R() * 14; g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(e === 0 ? t : e === 1 ? t : e === 2 ? d : S - d, e === 0 ? d : e === 1 ? S - d : t, 2.5, 2.5); }
    bevel(g, S, 1.2, 'rgba(60,90,140,0.55)');
  }
}

function snowSign() {
  return paintedTexture('gvz_art_sign', 256, (g, S) => {
    g.fillStyle = '#f2e6c8'; g.fillRect(0, 0, S, S);
    g.strokeStyle = '#c0322a'; g.lineWidth = 14; g.strokeRect(8, 8, S - 16, S - 16);
    lettering(g, 'CUIDADO', S / 2, S * 0.28, 46, '#2a2a2a');
    lettering(g, 'HIELO', S / 2, S * 0.5, 64, '#2f7dc0');
    lettering(g, 'FINO', S / 2, S * 0.72, 52, '#2a2a2a');
  });
}

export function buildArtico() {
  const root = new THREE.Group(); root.name = 'campo_artico';
  const anim = [], uTime = { value: 0 };
  const b = new Baker(), bags = [], trunks = [], cones = [], caps = [], drifts = [];
  const R = rng(707);

  terrain(root, height, color, { map: detailTexture('gvz_art_detail', (g, S, RR) => {
    for (let i = 0; i < 2400; i++) { g.fillStyle = RR() < 0.5 ? 'rgba(255,255,255,0.6)' : 'rgba(170,180,200,0.3)'; g.fillRect(RR() * S, RR() * S, 2, 2); }
  }), matOpts: { rimStrength: 0 } });
  tileBoard(root, {
    key: 'gvz_board_artico_v1', variants: 4, paint: paintTile,
    variant: (c, r) => ((c + r) % 2 ? 2 : 0) + Math.floor(R() * 2),
    tint: (c, r, col) => col.multiplyScalar(0.94 + R() * 0.05),
  });
  boardSlab(b, 0x9ab4d4, 0xdfeaf6);

  // ---- base
  tankPads(b, 0xb8c8de, 0x8aa0c0);
  const tip = bunker(b, { trim: 0xb8c4d2, door: 0x6a7a8a, doorIn: 0x8a9aac, hatch: 0xc8d4e2, light: 0xffc870 });
  // nieve sobre el techo del búnker
  b.add(geo.rbox(1.3, 0.12, 2.72, 0.06, 2), 0xb4c2d4, [-2.45, 0.9, 1.0], 0, 1, 'snow');
  bags.push(...sandbagWall([[-3.55, 5.9], [-3.35, 2.9], [-3.5, -0.6]], 2, 8, (x, z) => height(x, z)));
  crate(b, [-1.8, 0, -0.15], 0.25, 1, 0x9c7a4a);
  ammoBox(b, [-1.95, 0, 0.42], 1.2);
  // carpa militar blanca con estufa
  const tent = [-2.4, 0, 3.8];
  b.group(tent, [0, 0.2, 0], 1, () => {
    const tg = new THREE.CylinderGeometry(1, 1, 1, 16, 1, false, 0, Math.PI); tg.rotateZ(Math.PI / 2);
    b.add(tg, 0xd4dde8, [0, 0, 0], [0, 0, 0], [1.2, 0.55, 0.6], 'snow');
    b.add(geo.cyl(16), 0xd8e0ea, [0.6, 0.0, 0], [0, 0, Math.PI / 2], [0.55, 0.02, 0.55]);
    b.add(geo.rbox(0.04, 0.34, 0.3, 0.01), 0x4a5a6a, [0.62, 0.17, 0]);
    b.add(geo.box(), 0xffc870, [0.63, 0.17, 0], 0, [0.01, 0.26, 0.2], 'glow', 1.2);
    b.add(geo.cyl(8), 0x3c4046, [-0.2, 0.7, -0.25], 0, [0.04, 0.5, 0.04], 'metal');
    b.add(geo.box(), 0xc0322a, [0.0, 0.56, 0.0], 0, [0.2, 0.02, 0.2]);
    b.add(geo.box(), 0xffffff, [0.0, 0.57, 0.0], 0, [0.14, 0.02, 0.05]);
    b.add(geo.box(), 0xffffff, [0.0, 0.57, 0.0], 0, [0.05, 0.02, 0.14]);
  });
  // esquíes clavados y trineo
  for (const [x, r] of [[-1.55, 0.15], [-1.45, -0.1]]) b.add(geo.rbox(0.05, 0.9, 0.012, 0.01), 0xd8402e, [x, 0.42, 4.75], [0, 0.3, r]);
  b.group([-3.2, 0, 2.7], [0, 0.4, 0], 1, () => {
    b.add(geo.rbox(0.7, 0.04, 0.3, 0.02), 0x9c7a4a, [0, 0.12, 0], 0, 1, 'wood');
    for (const z of [-0.14, 0.14]) b.add(geo.rbox(0.8, 0.03, 0.03, 0.01), 0x55585e, [0.02, 0.02, z]);
    crate(b, [0, 0.14, 0], 0, 0.7, 0x7a9ab0);
  });

  // ---- fondo: parapeto de bloques de hielo, iglúes, lago helado, rompehielos, pinos
  for (let x = -4.4; x < 13; x += 0.42) {
    const z = -1.0 + Math.sin(x * 0.9) * 0.06, y = height(x, z);
    b.add(geo.rbox(0.4, 0.22, 0.28, 0.05), R() < 0.5 ? 0xb8d2ea : 0xa6c4e2, [x, y + 0.1, z], [0, (R() - 0.5) * 0.1, 0], 1, 'ice');
    if (R() < 0.7) b.add(geo.rbox(0.38, 0.2, 0.26, 0.05), 0xc4dcf0, [x + 0.21, y + 0.3, z], [0, (R() - 0.5) * 0.1, 0], 1, 'ice');
    if (R() < 0.4) drifts.push(mat4([x, y + 0.42, z], [0, R() * 3, 0], [0.22, 0.08, 0.16]));
  }
  for (const [x, z, s] of [[1.6, -2.4, 0.75], [4.8, -2.7, 0.6], [-3.0, -2.3, 0.65]]) {
    const y = height(x, z);
    b.group([x, y, z], [0, R(), 0], s, () => {
      b.add(geo.hemi(), 0xd8e4f0, [0, 0, 0], 0, [0.8, 0.7, 0.8], 'snow');
      for (let k = 1; k < 4; k++) b.add(geo.torus(0.03, 4, 28), 0xc4d6ec, [0, k * 0.17, 0], [Math.PI / 2, 0, 0], [Math.sqrt(1 - Math.pow(k * 0.17 / 0.7, 2)) * 0.8, Math.sqrt(1 - Math.pow(k * 0.17 / 0.7, 2)) * 0.8, 1]);
      b.add(geo.cyl(16, 1), 0xd8e4f0, [0, 0.16, 0.72], [Math.PI / 2, 0, 0], [0.26, 0.4, 0.3], 'snow');
      b.add(geo.hemi(), 0x2a3a4a, [0, 0.0, 0.93], [Math.PI / 2, 0, 0], [0.18, 0.02, 0.22]);
    });
  }
  // rompehielos varado en el lago (rojo, inclinado)
  b.group([LAKE[0] + 0.6, height(LAKE[0], LAKE[1]) - 0.05, LAKE[1] + 0.1], [0.06, -0.25, 0.1], 1, () => {
    b.add(geo.rbox(3.4, 0.7, 1.1, 0.28, 3), 0xd8402e, [0, 0.3, 0]);
    b.add(geo.cone(4), 0xd8402e, [1.8, 0.3, 0], [0, Math.PI / 4, -Math.PI / 2], [0.56, 0.6, 0.56]);
    b.add(geo.box(), 0x2a2a30, [0, 0.0, 0], 0, [3.5, 0.15, 1.12]);
    b.add(geo.box(), 0xf2f0e6, [0, 0.66, 0], 0, [3.3, 0.04, 1.06]);
    b.add(geo.rbox(1.1, 0.6, 0.8, 0.08), 0xf2f0e6, [-0.5, 0.95, 0]);
    for (let k = 0; k < 4; k++) b.add(geo.box(), 0x2a3a4a, [-0.5 + 0.56, 1.05, -0.27 + k * 0.18], 0, [0.01, 0.14, 0.12]);
    b.add(geo.cyl(12), 0xe8b030, [-1.1, 1.25, 0], 0, [0.18, 0.6, 0.18]);
    b.add(geo.cyl(12), 0x2a2a30, [-1.1, 1.56, 0], 0, [0.19, 0.06, 0.19]);
    b.add(geo.rbox(3.0, 0.08, 1.0, 0.04), 0xdbe6f2, [0.1, 0.71, 0], 0, 1, 'snow');
  });
  // témpanos alrededor
  for (let i = 0; i < 9; i++) { const a = R() * 6.28, x = LAKE[0] + Math.cos(a) * LAKE[2] * 0.8, z = LAKE[1] + Math.sin(a) * LAKE[3] * 0.8; b.add(geo.dode(), 0xbcd6ec, [x, height(x, z) + 0.02, z], [R(), R() * 3, R()], [0.3, 0.12, 0.25], 'ice'); }
  // pinos nevados
  const pine = (x, z, s) => {
    const y = height(x, z) - 0.04;
    trunks.push(mat4([x, y + 0.2 * s, z], 0, [0.07 * s, 0.4 * s, 0.07 * s]));
    for (const [h, r, yy] of [[0.6, 0.4, 0.55], [0.5, 0.31, 0.85], [0.4, 0.22, 1.12]]) {
      cones.push(mat4([x, y + yy * s, z], 0, [r * s, h * s, r * s]));
      caps.push(mat4([x, y + (yy + h * 0.18) * s, z], 0, [r * s * 0.75, h * s * 0.66, r * s * 0.75]));
    }
  };
  for (let i = 0; i < 60; i++) {
    const x = -10 + R() * 26, z = -2.4 - R() * 12;
    if (Math.hypot((x - LAKE[0]) / (LAKE[2] + 0.6), (z - LAKE[1]) / (LAKE[3] + 0.6)) < 1) continue;
    if ([[1.6, -2.4], [4.8, -2.7], [-3.0, -2.3]].some(([a, c]) => Math.hypot(x - a, z - c) < 0.9)) continue;
    pine(x, z, 0.9 + R() * 0.8);
  }
  for (const [x, z, s] of [[-4.6, 1.2, 1.2], [-4.5, 4.2, 1.0], [13.3, 0.8, 1.2], [13.6, 3.8, 1.1], [-2.4, 6.8, 0.9], [11.2, 6.3, 1.0], [12.4, -1.6, 1.1]]) pine(x, z, s);

  // ---- derecha: señal, barriles congelados
  drum(b, [9.5, height(9.5, -0.75), -0.75], 0x2f6fd6);
  b.add(geo.rbox(0.28, 0.05, 0.28, 0.04), 0xdbe6f2, [9.5, height(9.5, -0.75) + 0.42, -0.75], 0, 1, 'snow');
  drum(b, [11.8, height(11.8, 5.3) + 0.12, 5.3], 0xd8402e, [Math.PI / 2, 0.6, 0]);

  // ---- primer plano: muñeco de nieve con casco, sacos nevados, ventisqueros
  b.group([6.6, height(6.6, 6.05), 6.05], [0, -0.3, 0], 1, () => {
    b.add(geo.sph(16, 12), 0xdbe6f2, [0, 0.2, 0], 0, 0.22, 'snow');
    b.add(geo.sph(16, 12), 0xdbe6f2, [0, 0.52, 0], 0, 0.16, 'snow');
    b.add(geo.sph(16, 12), 0xdbe6f2, [0, 0.76, 0], 0, 0.12, 'snow');
    b.add(geo.hemi(), 0x5f6e34, [0, 0.82, 0], [0.15, 0, 0], [0.14, 0.11, 0.14]);
    b.add(geo.cone(8), 0xf28a2a, [0, 0.75, 0.16], [Math.PI / 2, 0, 0], [0.025, 0.12, 0.025]);
    for (const sx of [-1, 1]) b.add(geo.sph(6, 4), 0x2a2a2a, [sx * 0.045, 0.8, 0.105], 0, 0.016);
    for (let k = 0; k < 3; k++) b.add(geo.sph(6, 4), 0x2a2a2a, [0, 0.45 + k * 0.07, 0.155 - k * 0.005], 0, 0.016);
    b.add(geo.torus(0.3, 6, 16), 0xd8402e, [0, 0.66, 0], [Math.PI / 2, 0, 0], [0.13, 0.13, 0.1]);
    for (const sx of [-1, 1]) b.add(geo.cyl(5), 0x5a3a22, [sx * 0.24, 0.6, 0], [0, 0, sx * 1.1], [0.012, 0.3, 0.012]);
  });
  bags.push(...sandbagWall([[0.35, 5.62], [2.55, 5.58]], 2, 41, (x, z) => height(x, z), { skip: (L, k) => L === 1 && k > 4 }));
  for (let x = 0.4; x < 2.5; x += 0.3) drifts.push(mat4([x, height(x, 5.6) + 0.3, 5.6], [0, R(), 0], [0.2, 0.06, 0.14]));
  crate(b, [3.4, height(3.4, 5.7), 5.7], 0.3, 0.95, 0x9c7a4a);
  b.add(geo.rbox(0.42, 0.06, 0.32, 0.04), 0xdbe6f2, [3.4, height(3.4, 5.7) + 0.3, 5.7], [0, 0.3, 0], 1, 'snow');
  for (let i = 0; i < 40; i++) {
    const x = -4.6 + R() * 18.5, z = R() < 0.6 ? 5.8 + R() * 1.8 : -1.4 - R() * 1.2;
    if (Math.hypot(x - 6.6, z - 6.05) < 0.5) continue;
    const s = 0.15 + R() * 0.3;
    drifts.push(mat4([x, height(x, z) - s * 0.25, z], [0, R() * 3, 0], [s * 1.6, s * 0.5, s]));
  }

  const baked = bake(b, root, {
    camo: ['#bcc8d6', '#a0b0c4', '#cad4e0', '#8696ac'],
    outlined: ['plain', 'wood', 'camo', 'metal', 'snow', 'ice'],
    extra: { snow: toon(0xffffff, { rim: 0xffffff, rimStrength: 0.08 }), ice: toon(0xffffff, { rim: 0xffffff, rimStrength: 0.55, emissive: 0x0a1a2a }) },
  });
  bagsMesh(root, bags, ['#e0d4b8', '#d2c4a4', '#ebe2cc', '#c8b898']);
  const snowM = toon(0xd2deec, { rim: 0xffffff, rimStrength: 0.08 });
  inst(root, geo.sph(12, 8), snowM, drifts, null, { line: 0.008 });
  inst(root, geo.cyl(8), toon(0x6a4a32), trunks, null);
  const RT = rng(5);
  inst(root, geo.cone(10), toon(0xffffff, { rim: 0xe8fff0, rimStrength: 0.3 }), cones, cones.map(() => new THREE.Color().setHSL(0.4 + RT() * 0.05, 0.45, 0.2 + RT() * 0.06)), { line: 0.01 });
  inst(root, geo.cone(10), snowM, caps, null, { line: 0 });

  signBoard(root, snowSign(), 0.42, 0.42, [LAKE[0] - 3.3, height(LAKE[0] - 3.3, -2.0) + 0.62, -2.0], [0, 0.2, 0.06], 0x6a5240);
  // humo de la estufa
  smoke(root, anim, [
    { p: [tent[0] - 0.2 * Math.cos(0.2) - 0.25 * Math.sin(0.2), 1.0, tent[2] - 0.25 * Math.cos(0.2) + 0.2 * Math.sin(0.2)], n: 6, life: 3.2, rise: 1.3, size: 0.09, col: '#dfe4ea', drift: 0.4 },
    { p: [LAKE[0] - 0.5, height(LAKE[0], LAKE[1]) + 1.6, LAKE[1] + 0.2], n: 7, life: 4, rise: 1.8, size: 0.14, col: '#4a4a52', drift: 0.6 },
  ]);
  // pingüino que cruza de panza por el primer plano
  {
    const pg = new THREE.Group();
    const body = new THREE.Mesh(geo.sph(14, 10), toon(0x22242c)); body.scale.set(0.09, 0.08, 0.16);
    const belly = new THREE.Mesh(geo.sph(12, 8), toon(0xf6f6f2)); belly.scale.set(0.075, 0.05, 0.13); belly.position.y = -0.03;
    const head = new THREE.Mesh(geo.sph(12, 8), toon(0x22242c)); head.scale.setScalar(0.06); head.position.set(0, 0.02, 0.17);
    const beak = new THREE.Mesh(geo.cone(6), toon(0xf2a22a)); beak.scale.set(0.015, 0.04, 0.015); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.02, 0.24);
    const helm = new THREE.Mesh(geo.hemi(), toon(0x5f6e34)); helm.scale.set(0.065, 0.05, 0.065); helm.position.set(0, 0.05, 0.17);
    pg.add(body, belly, head, beak, helm); outline(pg); root.add(pg);
    anim.push((dt, t) => {
      const k = (t * 0.075 + 0.15) % 1, x = -4 + k * 17, z = 6.45;
      pg.position.set(x, height(x, z) + 0.08, z); pg.rotation.set(0, Math.PI / 2, Math.sin(t * 6) * 0.15);
    });
  }
  {
    const tipM = new THREE.Mesh(geo.sph(10, 8), glow(0xff4a3a, 3)); tipM.scale.setScalar(0.045); tipM.position.set(...tip); root.add(tipM);
    anim.push((dt, t) => { tipM.visible = (t % 1.2) < 0.6; });
    const f = makeFlag(flagTexture(), 0.42, 0.28); f.mesh.position.set(-2.8, 2.25, 0.4); f.mesh.rotation.y = -0.5; root.add(f.mesh);
    anim.push((dt, t) => f.upd(t, 1.4, 8));
  }
  halos(root, anim, [{ p: [tent[0] + 0.62, 0.2, tent[2] + 0.1], color: '#a06020', size: 0.5, flicker: 0.3 }]);
  skyDome(root, 'gvz_sky_art', [[0, '#6fa0d8'], [0.3, '#a8c8ea'], [0.45, '#dcebf8'], [0.5, '#f4f8fc'], [0.55, '#dce6f2'], [1, '#c8d6e8']]);
  return finish(root, anim, uTime, new THREE.Fog(0xd0e2f4, 14, 42));
}

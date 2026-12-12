// Mundo 6 — "Puerto Naval": muelle de tablones a la izquierda (columnas 0-2), playa que se va
// mojando hacia la derecha (el juego dibuja encima el agua de la marea desde x≈3..7 hasta 10.8),
// muelle de contenedores con grúa pórtico, buque amarrado, faro con haz giratorio, boyas, gaviotas
// y un castillo de arena con casco en el primer plano.
import {
  THREE, C, toon, glow, outline, paintedTexture, Baker, rng, fbm, smooth, mat4, geo,
  terrain, detailTexture, tileBoard, boardSlab, blot, bevel, skyDome, bake, inst, bagsMesh, tufts,
  halos, smoke, makeFlag, signBoard, lettering, bunker, finish, lightPools,
} from './kit.js';
import { sandbagWall, crate, ammoBox, drum, tire } from '../props.js';
import { flagTexture, stripeTexture } from '../texturas.js';

const QUAY_Z = -1.1, BASIN_X = 7.4, SEA_Y = 0.03;

function quay(x, z) { return smooth(QUAY_Z + 0.04, QUAY_Z - 0.04, z) * (1 - smooth(BASIN_X - 0.04, BASIN_X + 0.04, x)); }
function height(x, z) {
  let h = -0.03 + (fbm(x * 0.5, z * 0.5) - 0.5) * 0.06 * smooth(0.6, 2, Math.max(0, z - 4.6));
  // playa que baja hacia el mar (derecha) y hacia la dársena (fondo derecha)
  h -= smooth(9.4, 12.5, x) * 0.45;
  h -= smooth(BASIN_X - 0.2, BASIN_X + 0.6, x) * smooth(QUAY_Z + 0.2, QUAY_Z - 0.5, z) * 0.5;
  h += smooth(5.6, 8.5, z) * 0.18 * (1 - smooth(9.5, 12, x));
  // muelle de hormigón (sube)
  h = h * (1 - quay(x, z)) + 0.26 * quay(x, z);
  return h;
}
const PAL = { sand: C('#e4c892'), sand2: C('#d4b27c'), wet: C('#b69a6a'), wet2: C('#9c8460'), concrete: C('#a8a49c'), conc2: C('#8e8a84') };
function color(x, z, out) {
  const n = fbm(x * 0.4 + 5, z * 0.4), n2 = fbm(x * 1.6, z * 1.6);
  out.copy(PAL.sand).lerp(PAL.sand2, smooth(0.35, 0.7, n));
  // arena mojada hacia el agua
  const wet = Math.max(smooth(8.6, 10.2, x), smooth(BASIN_X - 0.6, BASIN_X + 0.3, x) * smooth(QUAY_Z + 0.4, QUAY_Z - 0.3, z));
  out.lerp(PAL.wet, wet * 0.9);
  out.lerp(PAL.wet2, smooth(10.2, 11.2, x) * 0.8);
  // línea de algas / conchas en la marca de marea del frente
  out.lerp(C('#7a8a4a'), (1 - smooth(0.04, 0.12, Math.abs(z - 6.6 - Math.sin(x * 0.8) * 0.1))) * 0.5 * (1 - smooth(9, 10, x)));
  // muelle de hormigón con juntas
  const q = quay(x, z);
  out.lerp(PAL.concrete, q);
  out.lerp(PAL.conc2, q * smooth(0.45, 0.7, n2) * 0.6);
  if (q > 0.5 && (Math.abs(((x + 50) % 1.5) - 0.75) > 0.71)) out.multiplyScalar(0.85);
  return out;
}

function paintTile(g, S, v, R) {
  if (v < 2) {
    // tablones del muelle (corren a lo largo del carril)
    const n = 4, h = S / n;
    for (let i = 0; i < n; i++) {
      const base = v ? [160, 112, 66] : [190, 140, 88];
      const k = (R() - 0.5) * 18;
      g.fillStyle = `rgb(${base[0] + k},${base[1] + k},${base[2] + k * 0.6})`; g.fillRect(0, i * h, S, h);
      g.strokeStyle = 'rgba(90,55,25,0.35)'; g.lineWidth = 2;
      for (let j = 0; j < 4; j++) { const y = i * h + 8 + R() * (h - 16); g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= S; x += 24) g.lineTo(x, y + Math.sin(x * 0.05 + j) * 2); g.stroke(); }
      // nudo
      if (R() < 0.5) { g.fillStyle = 'rgba(90,55,25,0.45)'; g.beginPath(); g.ellipse(R() * S, i * h + h / 2, 7, 4, 0, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(40,25,10,0.7)'; g.fillRect(0, i * h, S, 4);
      g.fillStyle = 'rgba(255,240,210,0.35)'; g.fillRect(0, i * h + 4, S, 2);
      for (const x of [14, S - 14]) { g.fillStyle = 'rgba(50,50,55,0.8)'; g.beginPath(); g.arc(x, i * h + h / 2, 3.5, 0, 7); g.fill(); }
    }
    bevel(g, S, 1.0, 'rgba(40,25,10,0.6)');
  } else {
    // arena de playa
    g.fillStyle = v === 2 ? '#e2c48a' : '#c49e66'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 8; i++) blot(g, R() * S, R() * S, S * (0.12 + R() * 0.2), R() < 0.5 ? 'rgba(255,250,225,0.25)' : 'rgba(170,130,80,0.15)');
    for (let i = 0; i < 900; i++) { g.fillStyle = R() < 0.5 ? 'rgba(140,100,60,0.25)' : 'rgba(255,255,245,0.4)'; g.fillRect(R() * S, R() * S, 1.6, 1.6); }
    // conchas y guijarros
    for (let i = 0; i < 3; i++) {
      const x = 20 + R() * (S - 40), y = 20 + R() * (S - 40);
      if (R() < 0.5) { g.fillStyle = '#f6e6d8'; g.beginPath(); g.moveTo(x, y + 8); g.arc(x, y + 8, 9, Math.PI, 0); g.closePath(); g.fill(); g.strokeStyle = 'rgba(200,140,120,0.7)'; g.lineWidth = 1.5; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x, y + 8); g.lineTo(x + k * 3.5, y); g.stroke(); } }
      else { g.fillStyle = '#b8a890'; g.beginPath(); g.ellipse(x, y, 5, 3.5, R(), 0, 7); g.fill(); }
    }
    // ondulaciones dejadas por el agua
    g.strokeStyle = 'rgba(150,115,70,0.25)'; g.lineWidth = 2.5;
    for (let k = 0; k < 5; k++) { g.beginPath(); for (let y = 0; y <= S; y += 8) { const x = (k + 0.5) * S / 5 + Math.sin(y * 0.04 + k) * 6; y ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    bevel(g, S, 0.9, 'rgba(120,90,50,0.4)');
  }
}

function seaTexture() {
  return paintedTexture('gvz_port_sea', 256, (g, S) => {
    const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, '#2aa0d2'); gr.addColorStop(1, '#2290c6');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    const R = rng(12);
    g.lineCap = 'round';
    for (let i = 0; i < 30; i++) {
      const x = R() * S, y = R() * S, w = 16 + R() * 30;
      g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 2 + R() * 2.5;
      for (const ox of [-S, 0, S]) { g.beginPath(); g.moveTo(x + ox, y); g.quadraticCurveTo(x + ox + w / 2, y - 6, x + ox + w, y); g.stroke(); }
    }
  }, { repeat: true });
}
function harborSign() {
  return paintedTexture('gvz_port_sign', 256, (g, S) => {
    g.fillStyle = '#2f5f9a'; g.fillRect(0, 0, S, S);
    g.strokeStyle = '#f2f0e6'; g.lineWidth = 10; g.strokeRect(10, 10, S - 20, S - 20);
    lettering(g, 'PROHIBIDO', S / 2, S * 0.3, 38, '#f2f0e6');
    lettering(g, 'NADAR', S / 2, S * 0.48, 52, '#ffd23a');
    lettering(g, '(a los zombis)', S / 2, S * 0.7, 28, '#f2f0e6');
  });
}

function container(b, x, y, z, r, col, len = 1.2) {
  b.group([x, y, z], [0, r, 0], 1, () => {
    b.add(geo.box(), col, [0, 0.25, 0], 0, [len, 0.5, 0.48]);
    const dark = new THREE.Color(col).multiplyScalar(0.75);
    for (let k = 0; k < Math.round(len / 0.1); k++) b.add(geo.box(), dark, [-len / 2 + 0.05 + k * 0.1, 0.25, 0.242], 0, [0.03, 0.44, 0.01]);
    b.add(geo.box(), dark, [len / 2 + 0.005, 0.25, 0], 0, [0.01, 0.46, 0.44]);
  });
}

export function buildPuerto() {
  const root = new THREE.Group(); root.name = 'campo_puerto';
  const anim = [], uTime = { value: 0 };
  const b = new Baker(), bags = [], grass = [], halo = [];
  const R = rng(606);

  terrain(root, height, color, { map: detailTexture('gvz_port_detail', (g, S, RR) => {
    for (let i = 0; i < 2200; i++) { g.fillStyle = RR() < 0.5 ? 'rgba(255,255,255,0.4)' : 'rgba(140,130,120,0.35)'; g.fillRect(RR() * S, RR() * S, 2, 2); }
  }) });
  tileBoard(root, {
    key: 'gvz_board_puerto_v1', variants: 4, paint: paintTile, rotate: false,
    variant: (c, r) => (c <= 2 ? 0 : 2) + ((c + r) % 2),
    // arena cada vez más mojada hacia la derecha (más oscura y fría)
    tint: (c, r, col) => {
      const w = c <= 3 ? 0 : (c - 3) / 5;
      col.setRGB(1 - w * 0.38, 1 - w * 0.34, 1 - w * 0.2).multiplyScalar(0.97 + R() * 0.05);
    },
  });
  boardSlab(b, 0x8a6a42, 0xb99a68);
  // borde del muelle sobre las columnas 0-2 (viga de madera al frente y atrás)
  for (const z of [-0.56, 4.56]) b.add(geo.rbox(3.1, 0.06, 0.1, 0.02), 0x7a5232, [1.0, 0.01, z], 0, 1, 'wood');

  // ---- base: plataforma de madera del muelle, búnker naval y bolardos
  for (let x = -4.6; x < -0.6; x += 0.26) {
    b.add(geo.rbox(0.25, 0.05, 6.8, 0.015), new THREE.Color(0xb08454).multiplyScalar(0.88 + R() * 0.2), [x + 0.13, 0.0, 2.1], 0, 1, 'wood');
  }
  for (const z of [-1.0, 1.0, 3.0, 5.2]) b.add(geo.rbox(4.0, 0.08, 0.12, 0.02), 0x6a4a2a, [-2.6, -0.03, z], 0, 1, 'wood');
  for (let r = 0; r < 5; r++) b.group([-0.98, 0, r], 0, 1, () => { // pads: chapas de acero
    b.add(geo.rbox(0.7, 0.03, 0.5, 0.02), 0x7a8088, [0, 0.03, 0], 0, 1, 'metal');
    for (const zz of [-0.17, 0.17]) b.add(geo.box(), 0xf2c83a, [0, 0.05, zz], 0, [0.6, 0.005, 0.04]);
  });
  const tip = bunker(b, { body: 0x8a94a4, trim: 0x6a7484, door: 0x3a4a5a, doorIn: 0x4a5c70, hatch: 0x6a7484, light: 0xffd88a });
  b.group([-2.45, 0, 1.0], 0, 1, () => { // ojo de buey y salvavidas
    for (const z of [-0.6, 0.4]) { b.add(geo.torus(0.25, 6, 16), 0xc8a050, [0.56, 0.42, z], [0, Math.PI / 2, 0], 0.11); b.add(geo.cyl(12), 0x9fd6ee, [0.55, 0.42, z], [0, 0, Math.PI / 2], [0.09, 0.02, 0.09], 'glow', 0.8); }
    b.add(geo.torus(0.3, 8, 18), 0xf04a3a, [0.3, 0.55, 1.28], 0, 0.16);
  });
  bags.push(...sandbagWall([[-3.0, -0.22], [-1.9, -0.22], [-1.9, 2.22], [-3.0, 2.22], [-3.0, -0.22]], 1, 5, () => 0.87));
  for (const [x, z] of [[-0.7, -0.75], [-0.7, 4.85], [-4.4, -0.8], [-4.4, 5.3]]) b.group([x, 0.02, z], 0, 1, () => {
    b.add(geo.cyl(12), 0x3a3f48, [0, 0.12, 0], 0, [0.08, 0.24, 0.08], 'metal');
    b.add(geo.cyl(12), 0x3a3f48, [0, 0.25, 0], 0, [0.11, 0.04, 0.11], 'metal');
  });
  // cuerdas enrolladas, red de pesca, cajas
  b.add(geo.torus(0.4, 6, 18), 0xd8c088, [-1.7, 0.06, 2.65], [Math.PI / 2, 0, 0], [0.16, 0.16, 0.2]);
  b.add(geo.torus(0.4, 6, 18), 0xd8c088, [-1.7, 0.12, 2.65], [Math.PI / 2, 0, 0], [0.13, 0.13, 0.2]);
  crate(b, [-1.8, 0, -0.15], 0.25, 1, 0x9c7a4a);
  ammoBox(b, [-1.95, 0, 0.42], 1.2);
  b.group([-2.4, 0.02, 3.8], [0, 0.3, 0], 1, () => {
    b.add(geo.sph(14, 8), 0x5a7a6a, [0, 0.05, 0], 0, [0.5, 0.08, 0.35], 'thin');
    for (const [x, z] of [[-0.3, 0.1], [0.2, -0.15], [0.35, 0.2]]) b.add(geo.sph(8, 6), 0xf28a2a, [x, 0.12, z], 0, 0.05);
  });
  crate(b, [-3.0, 0.02, 4.5], 0.4, 0.9, 0x7a9ab0, 0xf2f0e6);

  // ---- fondo: muelle de hormigón con contenedores y grúa
  for (let x = -5; x < BASIN_X; x += 0.9) b.add(geo.rbox(0.88, 0.3, 0.12, 0.02), 0x9a968e, [x + 0.45, 0.1, QUAY_Z + 0.02]);
  for (let x = -4.5; x < BASIN_X; x += 1.4) b.add(geo.torus(0.4, 8, 16), 0x2a2a30, [x, 0.12, QUAY_Z + 0.1], 0, 0.11); // defensas
  b.add(geo.rbox(0.12, 0.3, 4, 0.02), 0x9a968e, [BASIN_X + 0.02, 0.1, -3.1]);
  for (const x of [-3.2, 0.4, 4.0, 6.8]) b.group([x, 0.26, QUAY_Z - 0.2], 0, 1, () => { b.add(geo.cyl(12), 0x3a3f48, [0, 0.1, 0], 0, [0.07, 0.2, 0.07], 'metal'); b.add(geo.cyl(12), 0x3a3f48, [0, 0.21, 0], 0, [0.1, 0.035, 0.1], 'metal'); });
  const CCOL = [0xd8402e, 0x2f6fd6, 0xe0a83a, 0x2f9a6a, 0xe86a2a, 0x8a5ab8, 0x3aa8b8];
  for (let i = 0; i < 9; i++) {
    const x = -4.6 + i * 1.35, z = -1.95 - (i % 3) * 0.12;
    const stack = 1 + Math.floor(R() * 3);
    for (let k = 0; k < stack; k++) container(b, x + (R() - 0.5) * 0.1, 0.26 + k * 0.5, z - (i % 2) * 0.6, (R() - 0.5) * 0.06, CCOL[Math.floor(R() * CCOL.length)]);
  }
  // grúa pórtico
  b.group([2.6, 0.26, -2.9], 0, 1, () => {
    for (const [x, z] of [[-1.4, 1.0], [1.4, 1.0], [-1.4, -1.0], [1.4, -1.0]]) b.add(geo.box(), 0xf2b52a, [x, 1.6, z], 0, [0.14, 3.2, 0.14]);
    for (const z of [1.0, -1.0]) b.add(geo.box(), 0xf2b52a, [0, 3.2, z], 0, [3.0, 0.18, 0.16]);
    for (const x of [-1.4, 1.4]) b.add(geo.box(), 0xf2b52a, [x, 3.2, 0], 0, [0.16, 0.18, 2.1]);
    b.add(geo.box(), 0xf2b52a, [0.3, 3.45, 0.6], 0, [0.16, 0.16, 4.6]);
    b.add(geo.rbox(0.5, 0.36, 0.5, 0.06), 0xe8ecf0, [0.3, 3.05, 1.6]);
    b.add(geo.box(), 0x9fd6ee, [0.3, 3.05, 1.86], 0, [0.36, 0.16, 0.01]);
    for (const [x, z] of [[-1.4, 1.0], [1.4, 1.0]]) b.add(geo.box(), 0x2a2a30, [x, 0.05, z], 0, [0.3, 0.1, 0.24]);
  });
  // buque gris amarrado en la dársena (fondo derecha)
  const ship = new THREE.Group(); ship.position.set(10.9, SEA_Y, -2.9); ship.rotation.y = 0.12; root.add(ship);
  {
    const sb = new Baker();
    sb.add(geo.rbox(4.6, 0.7, 1.3, 0.3, 3), 0x6c7888, [0, 0.12, 0]);
    sb.add(geo.cone(4), 0x6c7888, [2.45, 0.12, 0], [0, Math.PI / 4, -Math.PI / 2], [0.66, 0.7, 0.66]);
    sb.add(geo.box(), 0xb8402e, [0, -0.18, 0], 0, [4.7, 0.12, 1.32]);
    sb.add(geo.box(), 0xe8ecf0, [0, 0.43, 0], 0, [4.6, 0.04, 1.28]);
    sb.add(geo.rbox(1.3, 0.55, 0.9, 0.08), 0xb8c0cc, [-0.6, 0.75, 0]);
    sb.add(geo.rbox(0.8, 0.4, 0.8, 0.08), 0xc8d0da, [-0.6, 1.2, 0]);
    for (let k = 0; k < 4; k++) sb.add(geo.box(), 0x2a3a4a, [-0.6 + 0.41, 1.25, -0.27 + k * 0.18], 0, [0.01, 0.12, 0.12]);
    sb.add(geo.cyl(12), 0x3a3f48, [-1.2, 1.2, 0], 0, [0.18, 0.7, 0.18]);
    sb.add(geo.cyl(12), 0xd8402e, [-1.2, 1.5, 0], 0, [0.19, 0.1, 0.19]);
    sb.add(geo.cyl(6), 0x6a7480, [-0.6, 1.8, 0], 0, [0.02, 0.9, 0.02]);
    // cañón de proa (con un pato de goma encima: humor)
    sb.add(geo.cyl(12), 0x8a94a4, [1.4, 0.55, 0], 0, [0.25, 0.2, 0.25]);
    sb.add(geo.cyl(8), 0x5a6474, [1.85, 0.6, 0], [0, 0, Math.PI / 2], [0.04, 0.7, 0.04]);
    sb.add(geo.sph(10, 8), 0xffd23a, [1.4, 0.72, 0], 0, [0.08, 0.07, 0.07]);
    sb.add(geo.sph(10, 8), 0xffd23a, [1.46, 0.8, 0], 0, 0.05);
    sb.add(geo.cone(6), 0xf28a2a, [1.52, 0.8, 0], [0, 0, -Math.PI / 2], [0.02, 0.04, 0.02]);
    // número del casco
    for (const [x, w] of [[0.9, 0.08], [1.05, 0.08]]) sb.add(geo.box(), 0xf2f0e6, [x, 0.18, 0.66], 0, [w, 0.22, 0.01]);
    const sm = sb.build({ plain: toon(0xffffff) }, ship);
    outline(sm.plain); sm.plain.castShadow = true;
    anim.push((dt, t) => { ship.position.y = SEA_Y + Math.sin(t * 0.9) * 0.04; ship.rotation.z = Math.sin(t * 0.7) * 0.02; ship.rotation.x = Math.sin(t * 0.55) * 0.015; });
    halo.push({ p: [10.9 - 0.6, 2.3, -2.9], color: '#c02030', size: 0.4, flicker: 0.9, speed: 3 });
  }
  // faro sobre rocas (derecha, al fondo)
  const LH = [13.8, -1.4];
  b.group([LH[0], height(LH[0], LH[1]), LH[1]], 0, 1, () => {
    for (let k = 0; k < 7; k++) { const a = k * 0.9; b.add(geo.dode(), 0x8a8480, [Math.cos(a) * 0.55, 0.1, Math.sin(a) * 0.45], [k, k * 2, 0], 0.3 + (k % 3) * 0.06); }
    for (let k = 0; k < 5; k++) b.add(geo.cyl(16), k % 2 ? 0xf2f0e6 : 0xd8402e, [0, 0.45 + k * 0.42, 0], 0, [0.34 - k * 0.03, 0.42, 0.34 - k * 0.03]);
    b.add(geo.cyl(16), 0x3a3f48, [0, 2.6, 0], 0, [0.28, 0.06, 0.28], 'metal');
    b.add(geo.cyl(12), 0xfff2b0, [0, 2.82, 0], 0, [0.17, 0.36, 0.17], 'glow', 1.6);
    b.add(geo.cone(16), 0xd8402e, [0, 3.15, 0], 0, [0.24, 0.32, 0.24]);
  });
  halo.push({ p: [LH[0], height(LH[0], LH[1]) + 2.82, LH[1]], color: '#ffe08a', size: 1.2, flicker: 0.05 });

  // ---- derecha: boyas, cartel
  const buoys = [];
  for (const [x, z, c] of [[12.2, 0.6, 0xd8402e], [12.6, 3.1, 0x2f9a6a], [11.6, 5.6, 0xf2b52a]]) buoys.push({ x, z, c });

  // ---- primer plano: playa con sombrilla, castillo de arena con casco, salvavidas, cangrejo
  b.group([1.6, height(1.6, 6.1), 6.1], 0, 1, () => {
    b.add(geo.cyl(12), 0xe2c48a, [0, 0.1, 0], 0, [0.32, 0.2, 0.32]);
    b.add(geo.cyl(12), 0xe2c48a, [0, 0.27, 0], 0, [0.2, 0.16, 0.2]);
    for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.4; b.add(geo.cyl(8), 0xe2c48a, [Math.cos(a) * 0.3, 0.17, Math.sin(a) * 0.3], 0, [0.07, 0.34, 0.07]); b.add(geo.cone(8), 0xd8b47a, [Math.cos(a) * 0.3, 0.38, Math.sin(a) * 0.3], 0, [0.08, 0.1, 0.08]); }
    b.add(geo.hemi(), 0x5f6e34, [0, 0.36, 0], 0, [0.16, 0.12, 0.16]);
    b.add(geo.cyl(6), 0x7a5a36, [0.05, 0.6, 0], 0, [0.008, 0.3, 0.008]);
  });
  b.group([7.25, height(7.25, 6.45), 6.45], [0.15, 0, -0.1], 1, () => b.add(geo.cyl(6), 0xe8e4dc, [0, 0.4, 0], 0, [0.02, 0.8, 0.02]));
  b.add(geo.torus(0.3, 8, 20), 0xf04a3a, [3.4, height(3.4, 6.05) + 0.03, 6.05], [Math.PI / 2, 0, 0.3], 0.17);
  b.add(geo.rbox(0.9, 0.03, 0.4, 0.01), 0x3aa8b8, [6.1, height(6.1, 6.3) + 0.02, 6.3], [0, 0.4, 0]); // toalla
  b.group([8.3, height(8.3, 5.85), 5.85], [0, -0.5, 0], 1, () => { // cangrejo con casco
    b.add(geo.sph(10, 8), 0xe8502e, [0, 0.05, 0], 0, [0.1, 0.05, 0.08]);
    for (const sx of [-1, 1]) { b.add(geo.sph(8, 6), 0xe8502e, [sx * 0.13, 0.06, 0.06], 0, [0.04, 0.03, 0.035]); b.add(geo.cyl(6), 0x2a2a2a, [sx * 0.03, 0.11, 0.05], 0, [0.008, 0.05, 0.008]); b.add(geo.sph(6, 4), 0xffffff, [sx * 0.03, 0.14, 0.05], 0, 0.015); }
    b.add(geo.hemi(), 0x5f6e34, [0, 0.08, -0.01], 0, [0.07, 0.05, 0.07]);
  });
  bags.push(...sandbagWall([[-0.2, 5.65], [1.0, 5.62]], 2, 41, (x, z) => height(x, z)));
  crate(b, [4.3, height(4.3, 5.7), 5.7], 0.3, 0.9, 0x9c7a4a);
  drum(b, [9.0, height(9.0, 5.5), 5.5], 0x2f6fd6, [0, 0.2, 0], 0.9);
  // matas de playa
  for (let i = 0; i < 140; i++) {
    const x = -2 + R() * 11, z = 6.6 + R() * 1.4;
    grass.push([x, height(x, z) - 0.01, z, 0.5 + R() * 0.45, new THREE.Color().setHSL(0.2 + R() * 0.05, 0.4, 0.42 + R() * 0.1)]);
  }

  const baked = bake(b, root, { camo: ['#8a94a4', '#6a7484', '#a4acb8', '#56606e'] });
  bagsMesh(root, bags);
  tufts(root, uTime, grass, { key: 'wind_port', amount: 1.4 });

  // ---- mar (dos franjas: frente al tablero desde x 10.6 y la dársena del fondo)
  {
    const tex = seaTexture(); tex.repeat.set(1, 1);
    const shapes = [[10.55, 44, -1.3, 24], [BASIN_X + 0.08, 44, -30, -1.3]];
    const pos = [], uv = [], idx = [];
    for (const [x0, x1, z0, z1] of shapes) {
      const i0 = pos.length / 3;
      for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) { pos.push(x, SEA_Y, z); uv.push(x / 2.5, -z / 2.5); }
      idx.push(i0, i0 + 3, i0 + 1, i0 + 1, i0 + 3, i0 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const mat = toon(0xffffff, { map: tex, emissive: 0x062a40, rim: 0xbfefff, rimStrength: 0.2, transparent: true, opacity: 0.92 });
    mat.depthWrite = false;
    const sea = new THREE.Mesh(g, mat); sea.receiveShadow = true; sea.renderOrder = 1; sea.userData.noOutline = true; root.add(sea);
    anim.push((dt, t) => { tex.offset.set(t * 0.03, t * 0.015); });
    // espuma en la orilla
    const foam = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false }));
    foam.rotation.x = -Math.PI / 2; foam.position.set(10.6, SEA_Y + 0.005, 10); foam.renderOrder = 2; root.add(foam);
    anim.push((dt, t) => { foam.position.x = 10.62 + Math.sin(t * 1.3) * 0.08; foam.material.opacity = 0.55 + Math.sin(t * 2.6) * 0.25; });
  }
  // boyas que se mecen
  {
    const bm = new THREE.InstancedMesh(geo.cone(12), toon(0xffffff), buoys.length);
    buoys.forEach((q, i) => bm.setColorAt(i, new THREE.Color(q.c)));
    root.add(bm);
    const M = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(0.16, 0.42, 0.16);
    anim.push((dt, t) => {
      buoys.forEach((q, i) => { E.set(Math.sin(t * 1.3 + i) * 0.15, 0, Math.cos(t * 1.1 + i * 2) * 0.15); Q.setFromEuler(E); V.set(q.x, SEA_Y + 0.17 + Math.sin(t * 1.6 + i) * 0.04, q.z); bm.setMatrixAt(i, M.compose(V, Q, S)); });
      bm.instanceMatrix.needsUpdate = true;
    });
    halo.push(...buoys.map((q, i) => ({ p: [q.x, SEA_Y + 0.45, q.z], color: i === 1 ? '#20a040' : '#c03020', size: 0.35, flicker: 0.9, speed: 2.5 })));
  }
  // haz del faro
  {
    const head = new THREE.Group(); head.position.set(LH[0], height(LH[0], LH[1]) + 2.82, LH[1]); root.add(head);
    const g = new THREE.ConeGeometry(0.7, 7, 16, 1, true); g.translate(0, -3.5, 0); g.rotateZ(Math.PI / 2);
    { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = Math.pow(Math.max(0, 1 - p.getX(i) / 7), 1.5); c.set([k, k, k], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(0xfff0b0).multiplyScalar(0.3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
    for (const a of [0, Math.PI]) { const beam = new THREE.Mesh(g, m); beam.rotation.y = a; beam.userData.noOutline = true; head.add(beam); }
    anim.push((dt, t) => { head.rotation.y = t * 0.8; });
  }
  // grúa: gancho que se balancea
  {
    const hook = new THREE.Group(); hook.position.set(2.9, 3.71, -1.4); root.add(hook);
    const cable = new THREE.Mesh(geo.cyl(4), toon(0x2a2a30)); cable.scale.set(0.012, 1.4, 0.012); cable.position.y = -0.7; hook.add(cable);
    const ct = new THREE.Mesh(geo.box(), toon(0x2f9a6a)); ct.scale.set(0.9, 0.38, 0.38); ct.position.y = -1.6; hook.add(ct);
    outline(hook); hook.traverse((o) => { if (o.isMesh && !o.userData.isOutlineMesh) o.castShadow = true; });
    anim.push((dt, t) => { hook.rotation.z = Math.sin(t * 0.9) * 0.06; hook.rotation.x = Math.sin(t * 0.7) * 0.04; });
  }
  // gaviotas
  {
    const birdMat = toon(0xf4f4f0, { rimStrength: 0.1 }), tipMat = toon(0x3a3a40);
    const birds = [];
    for (let i = 0; i < 4; i++) {
      const bird = new THREE.Group();
      const wg = new THREE.BoxGeometry(0.26, 0.012, 0.07); wg.translate(0.13, 0, 0);
      const l = new THREE.Mesh(wg, birdMat), r = new THREE.Mesh(wg, birdMat); r.rotation.y = Math.PI;
      const body = new THREE.Mesh(geo.sph(6, 4), birdMat); body.scale.set(0.05, 0.04, 0.11);
      const beak = new THREE.Mesh(geo.cone(4), toon(0xf2b52a)); beak.scale.set(0.012, 0.04, 0.012); beak.rotation.x = Math.PI / 2; beak.position.z = 0.12;
      bird.add(l, r, body, beak); bird.traverse((o) => (o.userData.noOutline = true)); root.add(bird);
      birds.push({ g: bird, l, r, ph: i * 1.6, rad: 1.6 + i * 0.5 });
    }
    anim.push((dt, t) => {
      for (const bb of birds) {
        const a = t * 0.45 + bb.ph;
        bb.g.position.set(10 + Math.cos(a) * bb.rad * 1.4, 3 + Math.sin(t + bb.ph) * 0.25, -1.5 + Math.sin(a) * bb.rad);
        bb.g.rotation.y = -a; bb.g.rotation.z = 0.25;
        const f = Math.sin(t * 7 + bb.ph * 3) * 0.5; bb.l.rotation.z = f; bb.r.rotation.z = -f;
      }
    });
  }
  // sombrilla a rayas
  {
    const um = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.22, 12, 1, true), toon(0xffffff, { map: stripeTexture('#e8402e', '#f6f0e0', 'gvz_port_umb'), side: THREE.DoubleSide }));
    um.position.set(7.3, height(7.3, 6.5) + 0.82, 6.5); um.scale.setScalar(0.75); um.rotation.set(0.15, 0, -0.1); um.castShadow = true;
    outline(um); root.add(um);
  }
  signBoard(root, harborSign(), 0.42, 0.42, [9.4, height(9.4, -0.8) + 0.62, -0.8], [0, -0.3, 0.04], 0xe8ecf0);
  { const p = new THREE.Mesh(geo.cyl(6), toon(0x8a94a4)); p.scale.set(0.025, 0.6, 0.025); p.position.set(9.4, height(9.4, -0.85) + 0.3, -0.85); outline(p); root.add(p); }
  {
    const tipM = new THREE.Mesh(geo.sph(10, 8), glow(0xff4a3a, 3)); tipM.scale.setScalar(0.045); tipM.position.set(...tip); root.add(tipM);
    anim.push((dt, t) => { tipM.visible = (t % 1.2) < 0.6; });
    const f = makeFlag(flagTexture(), 0.42, 0.28); f.mesh.position.set(-2.8, 2.25, 0.4); f.mesh.rotation.y = -0.5; root.add(f.mesh);
    anim.push((dt, t) => f.upd(t, 1.2, 7));
  }
  halos(root, anim, halo);
  smoke(root, anim, [{ p: [10.9 - 1.2 * Math.cos(0.12), SEA_Y + 1.65, -2.9 + 1.2 * Math.sin(0.12)], n: 7, life: 4, rise: 1.6, size: 0.14, col: '#6a6664', drift: -0.6 }]);
  skyDome(root, 'gvz_sky_port', [[0, '#3f93e0'], [0.3, '#6fbaf0'], [0.45, '#b8e4f8'], [0.5, '#eaf6fa'], [0.53, '#4aa8d8'], [1, '#2a86c0']]);
  return finish(root, anim, uTime, new THREE.Fog(0xb0e0f0, 14, 42));
}

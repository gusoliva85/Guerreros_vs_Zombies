// Mundo 4 — "Desierto Táctico": casillas de arena con ondas de viento, dunas, oasis con palmeras
// al fondo, tanques abandonados medio enterrados, sacos, red de camuflaje, cactus, cartel de
// "¿ESPEJISMO?", buitres en círculo y una planta rodadora que cruza el primer plano.
import {
  THREE, C, toon, glow, outline, paintedTexture, Baker, rng, fbm, smooth, mat4, geo,
  terrain, detailTexture, tileBoard, boardSlab, blot, bevel, skyDome, bake, inst, bagsMesh, tufts,
  halos, smoke, makeFlag, signBoard, lettering, tankPads, bunker, finish, wheel, rubbleAt,
} from './kit.js';
import { sandbagWall, crate, ammoBox, drum, tire, post } from '../props.js';
import { flagTexture } from '../texturas.js';

const OASIS = [6.6, -4.6];
const TANKS = [[11.0, -2.0, 0.6], [-4.6, -2.6, -0.4]];

function height(x, z) {
  const d = Math.hypot(Math.max(-0.62 - x, 0, x - 8.62), Math.max(-0.62 - z, 0, z - 4.62));
  let h = -0.03 + (fbm(x * 0.4 + 3, z * 0.4) - 0.5) * 0.18 * smooth(0.25, 2.0, d);
  // dunas del fondo (crestas suaves en diagonal)
  const back = smooth(-1.6, -4.0, z);
  const dune = Math.pow(0.5 + 0.5 * Math.sin(x * 0.55 + z * 0.35 + fbm(x * 0.2, z * 0.2) * 2.5), 1.6);
  h += back * (0.25 + dune * 0.9);
  h += smooth(-6, -20, z) * (0.8 + fbm(x * 0.08 + 7, z * 0.08) * 3.5);
  // laterales y frente con lomas suaves
  h += smooth(-3.4, -5.5, x) * 0.5 * (0.5 + 0.5 * Math.sin(z * 0.8));
  h += smooth(12.5, 15, x) * 0.5 * (0.5 + 0.5 * Math.sin(z * 0.7 + 1));
  h += smooth(5.5, 8.5, z) * (0.25 + 0.25 * Math.sin(x * 0.6));
  // hoya del oasis
  const o = Math.hypot((x - OASIS[0]) / 2.0, (z - OASIS[1]) / 1.1);
  h -= (1 - smooth(0.6, 1.6, o)) * (back * 0.9 + 0.1);
  // montículos de arena sobre los tanques
  for (const [tx, tz] of TANKS) { const q = Math.hypot(x - tx, z - tz) / 0.9; if (q < 1.4) h += 0.18 * (1 - smooth(0.3, 1.4, q)); }
  return h;
}
const PAL = { s1: C('#e2b878'), s2: C('#d4a463'), s3: C('#f0cf95'), shade: C('#b98653'), wet: C('#9a7a4a'), green: C('#7a9a3a'), road: C('#c99d62') };
function color(x, z, out) {
  const n = fbm(x * 0.3 + 11, z * 0.3 - 4), n2 = fbm(x * 1.4, z * 1.4);
  out.copy(PAL.s1).lerp(PAL.s2, smooth(0.35, 0.7, n));
  // crestas claras de las dunas / valles sombreados
  const dune = 0.5 + 0.5 * Math.sin(x * 0.55 + z * 0.35 + fbm(x * 0.2, z * 0.2) * 2.5);
  const back = smooth(-1.6, -4.0, z);
  out.lerp(PAL.s3, back * smooth(0.75, 0.95, dune) * 0.8);
  out.lerp(PAL.shade, back * (1 - smooth(0.05, 0.35, dune)) * 0.5);
  // ondulaciones/lomas delante y manchas de viento
  const front = smooth(5.5, 6.6, z), fd = 0.5 + 0.5 * Math.sin(x * 0.9 + z * 1.4 + fbm(x * 0.3, z * 0.3) * 2);
  out.lerp(PAL.s3, front * smooth(0.7, 0.95, fd) * 0.7);
  out.lerp(PAL.shade, front * (1 - smooth(0.05, 0.3, fd)) * 0.45);
  out.lerp(C('#c48a50'), smooth(0.58, 0.72, fbm(x * 0.45 + 40, z * 0.45)) * 0.45);
  out.lerp(C('#f2d6a0'), smooth(0.6, 0.75, fbm(x * 0.5 - 20, z * 0.5 + 3)) * 0.4);
  // huellas de oruga en la base y camino de zombis
  let wr = smooth(8.7, 9.2, x) * smooth(-1.0, -0.6, z) * (1 - smooth(4.6, 5.2, z));
  wr = Math.max(wr, smooth(-0.7, -1.3, x) * smooth(-1.0, -0.6, z) * (1 - smooth(4.8, 5.6, z)));
  out.lerp(PAL.road, wr * smooth(0.2, 0.45, n2) * 0.7);
  // oasis: arena húmeda y verde
  const o = Math.hypot((x - OASIS[0]) / 2.0, (z - OASIS[1]) / 1.1);
  out.lerp(PAL.wet, 1 - smooth(0.9, 1.25, o));
  out.lerp(PAL.green, (1 - smooth(1.1, 1.7, o)) * smooth(0.9, 1.15, o) * 0.85);
  return out;
}

function paintTile(g, S, v, R) {
  const A = v < 2;
  g.fillStyle = A ? (v ? '#f0cf8e' : '#f3d496') : (v ? '#d29d58' : '#d6a25c'); g.fillRect(0, 0, S, S);
  for (let i = 0; i < 8; i++) blot(g, R() * S, R() * S, S * (0.12 + R() * 0.22), R() < 0.5 ? 'rgba(255,245,210,0.2)' : 'rgba(150,100,50,0.13)');
  // ondas de viento
  const ph = R() * 6;
  for (let k = 0; k < 9; k++) {
    const y0 = (k + 0.5) * S / 9;
    for (const [c, o, w] of [['rgba(255,240,200,0.45)', -2.5, 3], ['rgba(140,90,40,0.28)', 2, 3]]) {
      g.strokeStyle = c; g.lineWidth = w; g.beginPath();
      for (let x = 0; x <= S; x += 8) { const y = y0 + o + Math.sin(x * 0.03 + k * 0.9 + ph) * S * 0.035; x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
  }
  for (let i = 0; i < 700; i++) { g.fillStyle = R() < 0.5 ? 'rgba(120,80,40,0.25)' : 'rgba(255,255,240,0.35)'; g.fillRect(R() * S, R() * S, 1.6, 1.6); }
  // guijarros
  for (let i = 0; i < 3; i++) { const x = R() * S, y = R() * S, r = 3 + R() * 4; g.fillStyle = 'rgba(100,70,40,0.35)'; g.beginPath(); g.ellipse(x + 1.5, y + 2, r, r * 0.7, 0, 0, 7); g.fill(); g.fillStyle = '#c9b08a'; g.beginPath(); g.ellipse(x, y, r, r * 0.7, 0, 0, 7); g.fill(); }
  bevel(g, S, 1.1, 'rgba(110,70,30,0.45)');
}

function mirageTexture() {
  return paintedTexture('gvz_des_sign', 256, (g, S) => {
    g.fillStyle = '#e8d2a0'; g.fillRect(0, 0, S, S);
    g.fillStyle = 'rgba(120,80,40,0.25)'; for (let y = 0; y < S; y += 64) g.fillRect(0, y, S, 4);
    g.strokeStyle = '#6a4424'; g.lineWidth = 12; g.strokeRect(6, 6, S - 12, S - 12);
    lettering(g, 'OASIS', S / 2, S * 0.28, 66, '#2f7d9a');
    lettering(g, '¿O ESPEJISMO?', S / 2, S * 0.55, 30, '#c0322a');
    g.fillStyle = '#2a2a2a'; g.beginPath(); g.moveTo(S * 0.82, S * 0.82); g.lineTo(S * 0.38, S * 0.82); g.lineTo(S * 0.38, S * 0.74); g.lineTo(S * 0.18, S * 0.86); g.lineTo(S * 0.38, S * 0.98); g.lineTo(S * 0.38, S * 0.9); g.lineTo(S * 0.82, S * 0.9); g.closePath(); g.fill();
  });
}

function palm(b, x, y, z, s, R, lean) {
  b.group([x, y, z], [0, R() * 6.28, 0], s, () => {
    let px = 0, py = 0, a = 0;
    const n = 7;
    for (let i = 0; i < n; i++) {
      const seg = 0.26, r = 0.075 - i * 0.004;
      a += lean / n;
      const nx = px + Math.sin(a) * seg, ny = py + Math.cos(a) * seg;
      b.add(geo.cyl(8), i % 2 ? 0x9a7448 : 0x8a6640, [(px + nx) / 2, (py + ny) / 2, 0], [0, 0, -a], [r, seg * 1.02, r], 'trunk');
      b.add(geo.cyl(8), 0x7a5634, [nx, ny, 0], [0, 0, -a], [r * 1.12, 0.03, r * 1.12], 'trunk');
      px = nx; py = ny;
    }
    // cocos
    for (let k = 0; k < 3; k++) b.add(geo.sph(8, 6), 0x6a4a28, [px + Math.cos(k * 2.1) * 0.07, py - 0.06, Math.sin(k * 2.1) * 0.07], 0, 0.055);
    // hojas: dos tramos (sube y cae)
    for (let k = 0; k < 8; k++) {
      const h = k * 0.785 + R() * 0.3, cx = Math.cos(h), cz = Math.sin(h);
      const col = new THREE.Color().setHSL(0.24 + R() * 0.05, 0.55, 0.32 + R() * 0.08);
      b.group([px, py, 0], [0, -h, 0], 1, () => {
        b.add(geo.cone(4), col, [0.22, 0.06, 0], [0, 0, -1.25], [0.11, 0.5, 0.025], 'leaf');
        b.add(geo.cone(4), col.clone().multiplyScalar(0.9), [0.58, -0.08, 0], [0, 0, -2.1], [0.09, 0.42, 0.022], 'leaf');
      });
    }
  });
}

function cactus(b, x, y, z, s, R) {
  const col = 0x4f8a3a, dark = 0x3f7030;
  b.group([x, y, z], [0, R() * 6.28, 0], s, () => {
    b.add(geo.cyl(10), col, [0, 0.35, 0], 0, [0.09, 0.7, 0.09], 'cactus');
    b.add(geo.sph(10, 8), col, [0, 0.7, 0], 0, [0.09, 0.07, 0.09], 'cactus');
    for (const [sx, hy, len] of [[1, 0.32, 0.26], [-1, 0.45, 0.2]]) {
      b.add(geo.cyl(8), dark, [sx * 0.13, hy, 0], [0, 0, Math.PI / 2], [0.055, 0.16, 0.055], 'cactus');
      b.add(geo.cyl(8), col, [sx * 0.2, hy + len / 2, 0], 0, [0.055, len, 0.055], 'cactus');
      b.add(geo.sph(8, 6), col, [sx * 0.2, hy + len, 0], 0, 0.055, 'cactus');
    }
    // flor
    if (R() < 0.6) b.add(geo.sph(8, 6), 0xff6a8a, [0, 0.78, 0], 0, [0.04, 0.03, 0.04]);
  });
}

function oldTank(b, p, rot, tilt = [0.08, 0, 0.1]) {
  const col = 0xc9a46c, dark = 0x8a6a44, rust = 0xb8672f;
  b.group(p, [tilt[0], rot, tilt[2]], 1.15, () => {
    b.add(geo.rbox(1.0, 0.3, 0.58, 0.09), col, [0, 0.18, 0]);
    b.add(geo.rbox(1.08, 0.07, 0.66, 0.03), dark, [0, 0.34, 0]);
    for (const zz of [-0.33, 0.33]) b.add(geo.rbox(1.12, 0.24, 0.16, 0.1), 0x4a4440, [0, 0.08, zz]);
    b.add(geo.hemi(), col, [-0.05, 0.37, 0], 0, [0.27, 0.19, 0.27]);
    b.add(geo.cyl(8), dark, [0.36, 0.36, 0], [0, 0, Math.PI / 2 - 0.35], [0.035, 0.55, 0.035]);
    for (const [x, z, r] of [[-0.3, 0.2, 0.1], [0.2, -0.18, 0.08]]) b.add(geo.sph(10, 6), rust, [x, 0.375, z], 0, [r, 0.012, r * 0.8]);
    // nido de pájaro en la escotilla (humor)
    b.add(geo.torus(0.4, 6, 14), 0x8a6a3a, [-0.08, 0.56, 0.02], [Math.PI / 2, 0, 0], 0.08);
    for (const k of [0, 1]) b.add(geo.sph(8, 6), 0xf2ead8, [-0.1 + k * 0.04, 0.56, 0.02], 0, [0.022, 0.028, 0.022]);
  });
}

export function buildDesierto() {
  const root = new THREE.Group(); root.name = 'campo_desierto';
  const anim = [], uTime = { value: 0 };
  const b = new Baker(), bags = [], grass = [], rocks = [], rockC = [];
  const R = rng(404);

  terrain(root, height, color, { map: detailTexture('gvz_des_detail', (g, S, RR) => {
    g.lineCap = 'round';
    for (let k = 0; k < 40; k++) { const y0 = RR() * S, x0 = RR() * S, len = 60 + RR() * 120; g.strokeStyle = RR() < 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(150,140,130,0.35)'; g.lineWidth = 2.5; g.beginPath(); for (let x = 0; x < len; x += 6) { const y = y0 + Math.sin((x0 + x) * 0.05) * 6; x ? g.lineTo(x0 + x, y) : g.moveTo(x0 + x, y); } g.stroke(); }
    for (let i = 0; i < 1600; i++) { g.fillStyle = RR() < 0.5 ? 'rgba(255,255,255,0.4)' : 'rgba(140,130,120,0.35)'; g.fillRect(RR() * S, RR() * S, 2, 2); }
  }) });
  tileBoard(root, {
    key: 'gvz_board_desierto_v1', variants: 4, paint: paintTile,
    variant: (c, r) => ((c + r) % 2 ? 2 : 0) + Math.floor(R() * 2),
    tint: (c, r, col) => col.multiplyScalar(0.96 + R() * 0.06),
  });
  boardSlab(b, 0xb08454, 0xc89a60);

  // ---- base
  tankPads(b, 0xb99260, 0x8a6a44);
  const tip = bunker(b, { trim: 0xc8b48a, door: 0x9a8058, doorIn: 0xb09468, hatch: 0xa89068, light: 0xffd08a });
  bags.push(...sandbagWall([[-3.0, -0.22], [-1.9, -0.22], [-1.9, 2.22], [-3.0, 2.22], [-3.0, -0.22]], 1, 5, () => 0.87));
  bags.push(...sandbagWall([[-3.55, 5.9], [-3.35, 2.9], [-3.5, -0.6]], 3, 8, (x, z) => height(x, z)));
  crate(b, [-1.8, 0, -0.15], 0.25, 1, 0xb08a58);
  ammoBox(b, [-1.95, 0, 0.42], 1.2);
  // bidones (jerricans) y tienda con red de camuflaje
  for (const [x, z, c] of [[-1.72, 2.55, 0x8a7a40], [-1.6, 2.78, 0x6a7a3a], [-1.85, 2.8, 0xb84a2a]]) b.group([x, 0, z], [0, R(), 0], 1, () => { b.add(geo.rbox(0.18, 0.26, 0.09, 0.025), c, [0, 0.13, 0]); b.add(geo.rbox(0.1, 0.04, 0.03, 0.01), 0x3a3a1a, [0.02, 0.28, 0]); });
  b.group([-2.35, 0, 3.7], [0, 0.15, 0], 1, () => {
    for (const [px, pz, h] of [[0.45, 0.45, 0.75], [0.45, -0.55, 0.75], [-0.45, 0.45, 1.0], [-0.45, -0.55, 1.0]]) b.add(geo.cyl(6), 0x7a5a36, [px, h / 2, pz], 0, [0.02, h, 0.02], 'wood');
    // red de camuflaje inclinada (cae hacia el tablero) con tiras
    b.add(geo.rbox(1.05, 0.03, 1.15, 0.01), 0xffffff, [0, 0.88, -0.05], [0, 0, -0.28], 1, 'camo');
    for (let k = 0; k < 16; k++) { const px = (R() - 0.5) * 1.0; b.add(geo.box(), [0xb09a68, 0x8a8a50, 0xc8b080][k % 3], [px, 0.86 - px * 0.29 - 0.04, (R() - 0.5) * 1.1], [0, R() * 3, 0], [0.1, 0.08 + R() * 0.1, 0.02], 'thin'); }
    // radio y mesa plegable
    b.add(geo.rbox(0.5, 0.04, 0.3, 0.01), 0x8a7458, [0, 0.42, 0], 0, 1, 'wood');
    for (const lx of [-0.2, 0.2]) b.add(geo.cyl(6), 0x4a4a4a, [lx, 0.21, 0], 0, [0.012, 0.42, 0.012]);
    b.add(geo.rbox(0.2, 0.12, 0.12, 0.02), 0x5a6a3a, [-0.1, 0.5, 0]);
    b.add(geo.cyl(6), 0x2a2a2a, [-0.15, 0.66, -0.03], 0, [0.006, 0.25, 0.006]);
    b.add(geo.cyl(10), 0xf2f0e6, [0.12, 0.48, 0.02], 0, [0.04, 0.08, 0.04]);
  });

  // ---- fondo: línea de sacos sobre la cresta, red de camuflaje, oasis y palmeras
  const pts = [];
  for (let x = -4.3; x <= 12.6; x += 1.4) pts.push([x, -1.05 + Math.sin(x * 1.3) * 0.08]);
  bags.push(...sandbagWall(pts, 2, 12, (x, z) => height(x, z) - 0.02, { skip: (L, k) => L === 1 && R() < 0.35 }));
  for (const [x, z, s] of [[OASIS[0] - 2.0, OASIS[1] + 0.2, 1.15], [OASIS[0] - 1.4, OASIS[1] - 0.9, 1.0], [OASIS[0] + 1.9, OASIS[1] - 0.3, 1.25], [OASIS[0] + 1.2, OASIS[1] + 0.8, 0.9], [OASIS[0] + 0.2, OASIS[1] - 1.3, 1.1], [1.0, -2.6, 0.95], [-2.6, -2.2, 1.05], [13.4, 2.0, 1.1], [13.1, 4.6, 0.95], [-4.4, 4.8, 1.0]]) {
    palm(b, x, height(x, z) - 0.05, z, s, R, 0.5 + R() * 0.4);
  }
  // agua del oasis
  b.add(geo.cyl(32), 0x3fb8d8, [OASIS[0], height(OASIS[0], OASIS[1]) + 0.12, OASIS[1]], 0, [1.6, 0.02, 0.8], 'water');
  for (const [dx, dz] of [[-0.5, -0.2], [0.6, 0.25]]) b.add(geo.cyl(16), 0xbff4ff, [OASIS[0] + dx, height(OASIS[0], OASIS[1]) + 0.135, OASIS[1] + dz], 0, [0.25, 0.01, 0.05], 'glow', 1.1);
  // tanques abandonados medio enterrados
  oldTank(b, [TANKS[0][0], height(TANKS[0][0], TANKS[0][1]) - 0.12, TANKS[0][1]], TANKS[0][2]);
  oldTank(b, [TANKS[1][0], height(TANKS[1][0], TANKS[1][1]) - 0.12, TANKS[1][1]], TANKS[1][2], [-0.12, 0, -0.15]);
  // cactus
  for (const [x, z, s] of [[3.2, -1.7, 0.9], [8.6, -1.8, 1.1], [12.3, 0.4, 1.0], [-0.4, 6.1, 0.8], [9.6, 6.0, 1.05], [-3.9, 2.0, 0.9], [5.6, -2.9, 1.2], [12.0, 3.2, 0.7]]) cactus(b, x, height(x, z) - 0.03, z, s, R);
  // rocas y huesos
  for (let i = 0; i < 30; i++) {
    const x = -4.5 + R() * 18, z = -1.6 + R() * 9;
    if (x > -0.8 && x < 8.8 && z > -0.8 && z < 4.8) continue;
    const s = 0.05 + R() * 0.12;
    rocks.push(mat4([x, height(x, z) + s * 0.2, z], [R() * 3, R() * 3, 0], [s * 1.3, s * 0.7, s]));
    rockC.push(['#a8805a', '#b8946a', '#93704e'][Math.floor(R() * 3)]);
  }
  // mesetas lejanas (cinemática)
  for (let i = 0; i < 9; i++) {
    const x = -24 + i * 6.5 + R() * 3, z = -24 - R() * 8, w = 3 + R() * 4, h = 2.5 + R() * 3.5;
    b.add(geo.cyl(9), 0xc8855a, [x, height(x, z) + h / 2 - 0.6, z], [0, R(), 0], [w, h, w * 0.6], 'far');
    b.add(geo.cyl(9), 0xd99a68, [x, height(x, z) + h - 0.55, z], [0, R(), 0], [w * 1.02, 0.12, w * 0.62], 'far');
  }

  // ---- derecha: poste indicador con flechas
  b.group([9.3, height(9.3, -0.7), -0.7], [0, -0.2, 0.05], 1, () => {
    b.add(geo.cyl(6), 0x8a6a42, [0, 0.55, 0], 0, [0.03, 1.1, 0.03], 'wood');
    for (const [y, r, c] of [[0.95, 0.3, 0xe8d2a0], [0.8, -0.4, 0xd8b070], [0.65, 2.6, 0xc8a060]]) b.add(geo.rbox(0.42, 0.09, 0.02, 0.01), c, [Math.cos(r) * 0.18, y, -Math.sin(r) * 0.18], [0, r, 0], 1, 'wood');
  });
  // calavera con casco (humor) y huesos
  b.group([10.4, height(10.4, 5.2), 5.2], [0, -0.6, 0], 1, () => {
    b.add(geo.sph(12, 10), 0xf2ead8, [0, 0.07, 0], 0, [0.09, 0.08, 0.1]);
    for (const sx of [-1, 1]) b.add(geo.sph(8, 6), 0x2a2420, [sx * 0.035, 0.08, 0.085], 0, [0.022, 0.025, 0.01]);
    b.add(geo.hemi(), 0xa8946a, [0, 0.11, 0], [0.3, 0, 0], [0.12, 0.08, 0.12]);
    b.add(geo.cyl(6), 0xf2ead8, [0.22, 0.02, 0.05], [Math.PI / 2, 0.8, 0], [0.015, 0.25, 0.015]);
  });

  // ---- primer plano
  bags.push(...sandbagWall([[0.35, 5.62], [2.55, 5.58]], 2, 41, (x, z) => height(x, z), { skip: (L, k) => L === 1 && k > 4 }));
  bags.push(...sandbagWall([[4.6, 5.6], [6.3, 5.64]], 2, 42, (x, z) => height(x, z)));
  crate(b, [3.2, height(3.2, 5.72), 5.72], 0.3, 0.95, 0xb08a58, 0x8a3a2a);
  drum(b, [7.4, height(7.4, 5.6), 5.6], 0xc8452f, [0, 0.2, 0], 0.9);
  drum(b, [7.75, height(7.75, 5.75) + 0.12, 5.75], 0xe0b23a, [Math.PI / 2, 0.3, 0], 0.9);
  // huellas de oruga (base → frente → entrada zombi)
  for (let x = -1.6; x < 12.5; x += 0.16) {
    for (const off of [-0.17, 0.17]) {
      const z = 5.08 + Math.sin(x * 0.4) * 0.12 + off;
      b.add(geo.box(), 0xb98a52, [x, height(x, z) + 0.006, z], [0, -Math.cos(x * 0.4) * 0.05, 0], [0.07, 0.01, 0.12], 'soft');
    }
  }
  // casco olvidado y pala clavada en la arena
  b.group([5.2, height(5.2, 6.15) + 0.02, 6.15], [0.3, 0, 0.5], 1, () => {
    b.add(geo.hemi(), 0xa8946a, [0, 0, 0], 0, [0.15, 0.12, 0.15]);
    b.add(geo.cyl(16), 0x8a7a54, [0, 0, 0], 0, [0.17, 0.012, 0.17]);
  });
  b.group([1.2, height(1.2, 6.3), 6.3], [0.25, 0, -0.2], 1, () => {
    b.add(geo.cyl(6), 0x8a6238, [0, 0.3, 0], 0, [0.018, 0.5, 0.018]);
    b.add(geo.rbox(0.1, 0.03, 0.02, 0.008), 0x3a3a3a, [0, 0.55, 0]);
    b.add(geo.rbox(0.13, 0.16, 0.015, 0.02), 0x6e737a, [0, 0.02, 0]);
  });
  cactus(b, 11.6, height(11.6, 5.9) - 0.03, 5.9, 0.85, R);
  // matas secas
  for (let i = 0; i < 170; i++) {
    const x = -4.6 + R() * 18.5, z = R() < 0.55 ? 5.7 + Math.pow(R(), 0.6) * 1.8 : -1.4 - R() * 2.5;
    if (R() < 0.3 && z > 0) continue;
    grass.push([x, height(x, z) - 0.01, z, 0.45 + R() * 0.45, new THREE.Color().setHSL(0.12 + R() * 0.06, 0.45, 0.45 + R() * 0.12)]);
  }

  const baked = bake(b, root, {
    camo: ['#d8c090', '#b89a68', '#e4d0a4', '#a08058'],
    outlined: ['plain', 'wood', 'camo', 'metal', 'trunk', 'cactus'],
    extra: {
      trunk: toon(0xffffff), leaf: toon(0xffffff, { side: THREE.DoubleSide, rim: 0xf4ffb0, rimStrength: 0.3 }), cactus: toon(0xffffff, { rim: 0xe8ffb0, rimStrength: 0.35 }),
      water: toon(0xffffff, { rim: 0xffffff, rimStrength: 0.6, emissive: 0x0a3040 }),
    },
  });
  baked.far.receiveShadow = false;
  baked.leaf.castShadow = true;
  bagsMesh(root, bags, ['#e0c896', '#d4b884', '#e8d4a8', '#c8aa78']);
  inst(root, geo.dode(), toon(0xffffff), rocks, rockC, { line: 0.009 });
  tufts(root, uTime, grass, { rim: 0xfff0c0, key: 'wind_des', amount: 1.2 });

  signBoard(root, mirageTexture(), 0.46, 0.42, [9.5, height(9.5, -1.6) + 0.72, -1.6], [0, -0.35, 0.05], 0x8a6a42);
  { const p = new THREE.Mesh(geo.cyl(6), toon(0x8a6a42)); p.scale.set(0.025, 0.75, 0.025); p.position.set(9.5, height(9.5, -1.65) + 0.37, -1.65); outline(p); root.add(p); }

  // ---- planta rodadora cruzando el primer plano
  {
    const g = new THREE.Group();
    const RT = rng(8);
    const mat = toon(0xa88a50, { rimStrength: 0.2 });
    for (let k = 0; k < 14; k++) {
      const t = new THREE.Mesh(geo.torus(0.06, 4, 14), mat);
      t.rotation.set(RT() * 3, RT() * 3, RT() * 3); t.scale.setScalar(0.17 + RT() * 0.06); g.add(t);
    }
    g.traverse((o) => (o.userData.noOutline = true));
    root.add(g);
    anim.push((dt, t) => {
      const k = (t * 0.09 + 0.3) % 1, x = -5 + k * 19, z = 6.35 + Math.sin(k * 9) * 0.2;
      g.position.set(x, height(x, z) + 0.2 + Math.abs(Math.sin(t * 4.5)) * 0.18, z);
      g.rotation.z = -t * 4; g.rotation.x = t * 0.7;
    });
  }
  // ---- buitres en círculo sobre el oasis
  {
    const birdMat = toon(0x3a2a24, { rimStrength: 0 });
    const birds = [];
    for (let i = 0; i < 3; i++) {
      const bird = new THREE.Group();
      const wg = new THREE.BoxGeometry(0.42, 0.02, 0.12); wg.translate(0.21, 0, 0);
      const l = new THREE.Mesh(wg, birdMat), r = new THREE.Mesh(wg, birdMat); r.rotation.y = Math.PI;
      const body = new THREE.Mesh(geo.sph(6, 4), birdMat); body.scale.set(0.08, 0.06, 0.18);
      const head = new THREE.Mesh(geo.sph(6, 4), toon(0xd8a0a0)); head.scale.setScalar(0.04); head.position.z = 0.18;
      bird.add(l, r, body, head); bird.traverse((o) => (o.userData.noOutline = true)); root.add(bird);
      birds.push({ g: bird, l, r, ph: i * 2.1 });
    }
    anim.push((dt, t) => {
      for (const bb of birds) {
        const a = t * 0.3 + bb.ph;
        bb.g.position.set(OASIS[0] + Math.cos(a) * 2.4, 4.2 + Math.sin(t * 0.8 + bb.ph) * 0.2, OASIS[1] + 1 + Math.sin(a) * 1.6);
        bb.g.rotation.y = -a; bb.g.rotation.z = 0.3;
        const f = Math.sin(t * 2 + bb.ph) * 0.25; bb.l.rotation.z = f; bb.r.rotation.z = -f;
      }
    });
  }
  // bandera y luz del búnker
  {
    const tipM = new THREE.Mesh(geo.sph(10, 8), glow(0xff4a3a, 3)); tipM.scale.setScalar(0.045); tipM.position.set(...tip); root.add(tipM);
    anim.push((dt, t) => { tipM.visible = (t % 1.2) < 0.6; });
    const f = makeFlag(flagTexture(), 0.42, 0.28); f.mesh.position.set(-2.8, 2.25, 0.4); f.mesh.rotation.y = -0.5; root.add(f.mesh);
    anim.push((dt, t) => f.upd(t, 1.2, 7.5));
  }
  smoke(root, anim, [{ p: [TANKS[0][0] - 0.1, height(TANKS[0][0], TANKS[0][1]) + 0.6, TANKS[0][1]], n: 6, life: 3.6, rise: 1.2, size: 0.1, col: '#8a7a6a', drift: -0.4 }]);
  skyDome(root, 'gvz_sky_des', [[0, '#3f8ed8'], [0.3, '#7ab8ea'], [0.45, '#f4dcae'], [0.5, '#ffe6b8'], [0.55, '#e8c08a'], [1, '#c89a60']]);
  return finish(root, anim, uTime, new THREE.Fog(0xe8c08a, 14, 42));
}

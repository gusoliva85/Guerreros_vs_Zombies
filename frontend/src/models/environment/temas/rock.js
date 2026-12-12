// Mundo 9 — "Rock & Roll": festival al aire libre. Pasto pisoteado con vasos y papel picado,
// escenario con estructura de truss, pantalla LED animada, torres de parlantes que laten, haces
// de luz de colores que barren, vallas con carteles, carpa de merchandising y máquina de humo.
import {
  THREE, C, toon, glow, outline, paintedTexture, Baker, rng, fbm, smooth, mat4, geo,
  terrain, detailTexture, tileBoard, boardSlab, blot, bevel, skyDome, bake, inst, bagsMesh, tufts,
  halos, smoke, makeFlag, signBoard, lettering, tankPads, bunker, finish, lightPools,
} from './kit.js';
import { sandbagWall, crate, ammoBox, drum } from '../props.js';
import { flagTexture, stripeTexture } from '../texturas.js';

const STAGE_Z = -2.6;
const LIGHTS = ['#ff3a8a', '#3ad8ff', '#ffd23a', '#8a5aff', '#3aff8a'];

function height(x, z) {
  let h = -0.03 + (fbm(x * 0.5, z * 0.5) - 0.5) * 0.08;
  h += smooth(-8, -22, z) * (1 + fbm(x * 0.08, z * 0.08) * 3);
  h += smooth(5.6, 8.5, z) * 0.18;
  return h;
}
function color(x, z, out) {
  const n = fbm(x * 0.35 + 11, z * 0.35 - 4), n2 = fbm(x * 1.3, z * 1.3);
  out.set('#5a8a3a').lerp(C('#6e9440'), smooth(0.35, 0.7, n));
  // barro pisoteado
  out.lerp(C('#6a5a3a'), smooth(0.6, 0.75, fbm(x * 0.5 + 30, z * 0.5)) * 0.55);
  let w = smooth(-0.7, -1.3, x) * smooth(-1.2, -0.7, z) * (1 - smooth(5.0, 5.8, z));
  w = Math.max(w, smooth(8.7, 9.2, x) * smooth(-1.1, -0.7, z) * (1 - smooth(4.8, 5.6, z)));
  w = Math.max(w, smooth(-0.8, -1.2, z));
  out.lerp(C('#6a4e34'), w * smooth(0.2, 0.45, n2 * 0.7 + 0.3) * 0.85);
  return out;
}

function paintTile(g, S, v, R) {
  const A = v < 2;
  g.fillStyle = A ? '#84c25a' : '#4f8a40'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 7; i++) blot(g, R() * S, R() * S, S * (0.12 + R() * 0.2), R() < 0.5 ? 'rgba(220,240,140,0.2)' : 'rgba(30,60,20,0.16)');
  // pisotones de barro
  if (v % 2) for (let k = 0; k < 2; k++) blot(g, S * (0.2 + R() * 0.6), S * (0.2 + R() * 0.6), S * 0.16, 'rgba(110,80,45,0.45)');
  g.lineCap = 'round';
  for (let i = 0; i < 480; i++) {
    const x = R() * S, y = R() * S, l = 5 + R() * 8, a = R() * 1.2 - 0.6;
    g.strokeStyle = R() < 0.55 ? 'rgba(230,255,170,0.35)' : 'rgba(20,50,10,0.3)';
    g.lineWidth = 1.4 + R(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l * 0.6); g.stroke();
  }
  // papel picado y una púa de guitarra
  for (let i = 0; i < 10; i++) { g.fillStyle = LIGHTS[Math.floor(R() * LIGHTS.length)]; g.save(); g.translate(R() * S, R() * S); g.rotate(R() * 3); g.fillRect(-3, -2, 6, 4); g.restore(); }
  if (v === 0) { g.fillStyle = '#e8402e'; g.beginPath(); g.moveTo(S * 0.7, S * 0.3); g.quadraticCurveTo(S * 0.78, S * 0.28, S * 0.76, S * 0.36); g.lineTo(S * 0.72, S * 0.42); g.quadraticCurveTo(S * 0.64, S * 0.34, S * 0.7, S * 0.3); g.fill(); }
  bevel(g, S, 1.0, 'rgba(20,40,10,0.45)');
}

function screenTexture() {
  return paintedTexture('gvz_rock_screen', 256, (g, S) => {
    const gr = g.createLinearGradient(0, 0, S, 0);
    LIGHTS.concat(LIGHTS[0]).forEach((c, i, a) => gr.addColorStop(i / (a.length - 1), c));
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.fillStyle = 'rgba(0,0,0,0.35)'; for (let y = 0; y < S; y += 8) g.fillRect(0, y, S, 3);
    for (let x = 0; x < S; x += 8) g.fillRect(x, 0, 2, S);
  }, { repeat: true });
}
function bandTexture() {
  return paintedTexture('gvz_rock_band', 512, (g, S) => {
    g.fillStyle = '#1a1424'; g.fillRect(0, 0, S, S);
    lettering(g, 'LOS', S / 2, S * 0.22, 60, '#ffd23a');
    lettering(g, 'DESCOMPUESTOS', S / 2, S * 0.42, 62, '#ff3a8a', '#ffffff', 6);
    lettering(g, 'GIRA "SIN CEREBRO"', S / 2, S * 0.62, 38, '#3ad8ff');
    lettering(g, '¡HOY!', S / 2, S * 0.8, 70, '#ffffff', '#ff3a8a', 8);
  });
}
function posterTexture(i) {
  return paintedTexture('gvz_rock_poster' + i, 256, (g, S) => {
    const bgs = ['#ffd23a', '#3ad8ff', '#ff3a8a'];
    g.fillStyle = bgs[i]; g.fillRect(0, 0, S, S);
    g.fillStyle = '#1a1424'; g.beginPath(); g.arc(S / 2, S * 0.4, S * 0.22, 0, 7); g.fill();
    g.fillStyle = bgs[i]; for (const sx of [-1, 1]) { g.beginPath(); g.arc(S / 2 + sx * S * 0.08, S * 0.38, S * 0.05, 0, 7); g.fill(); }
    lettering(g, ['ROCK', 'MOSH', 'BIS!'][i], S / 2, S * 0.78, 64, '#1a1424');
  });
}
function merchTexture() {
  return paintedTexture('gvz_rock_merch', 256, (g, S) => {
    g.fillStyle = '#1a1424'; g.fillRect(0, 0, S, S);
    lettering(g, 'MERCH', S / 2, S * 0.4, 70, '#ffd23a', '#ff3a8a', 6);
    lettering(g, 'remeras 2x1', S / 2, S * 0.72, 34, '#ffffff');
  });
}

function speakerStack(b, x, z, rows, R) {
  const y = height(x, z);
  b.group([x, y, z], [0, (4 - x) * 0.03, 0], 1, () => {
    for (let k = 0; k < rows; k++) {
      b.add(geo.rbox(0.7, 0.5, 0.5, 0.04), 0x1e1c24, [0, 0.25 + k * 0.52, 0]);
      b.add(geo.box(), 0x3a3844, [0, 0.25 + k * 0.52, 0.252], 0, [0.62, 0.42, 0.01]);
    }
  });
  return y;
}

export function buildRock() {
  const root = new THREE.Group(); root.name = 'campo_rock';
  const anim = [], uTime = { value: 0 };
  const b = new Baker(), bags = [], grass = [], halo = [], pools = [], cups = [], cupC = [], cones = [];
  const R = rng(909);

  terrain(root, height, color, { map: detailTexture('gvz_rock_detail', (g, S, RR) => {
    g.lineCap = 'round';
    for (let i = 0; i < 2400; i++) { const x = RR() * S, y = RR() * S; g.strokeStyle = RR() < 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(120,120,120,0.4)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (RR() - 0.5) * 4, y - 4 - RR() * 6); g.stroke(); }
  }) });
  tileBoard(root, {
    key: 'gvz_board_rock_v1', variants: 4, paint: paintTile,
    variant: (c, r) => ((c + r) % 2 ? 2 : 0) + Math.floor(R() * 2),
    tint: (c, r, col) => col.multiplyScalar(0.95 + R() * 0.07),
  });
  boardSlab(b, 0x5a4230, 0x4a7a30);

  // ---- base: búnker "camerino" con estrella en la puerta
  tankPads(b, 0x7a5a3a, 0x5a4028);
  const tip = bunker(b, { trim: 0x4a4458, door: 0x2a2434, doorIn: 0x3a3048, hatch: 0x5a5468, light: 0xff8ad8 });
  b.add(geo.cyl(5), 0xffd23a, [-2.35, 0.55, 2.31], [Math.PI / 2, 0, 0], [0.12, 0.01, 0.12], 'glow', 1.4);
  bags.push(...sandbagWall([[-3.55, 5.9], [-3.35, 2.9], [-3.5, -0.6]], 2, 8, (x, z) => height(x, z)));
  // estuches de equipo (flight cases)
  for (const [x, z, r] of [[-1.8, -0.15, 0.25], [-1.95, 0.42, 1.2], [-1.7, 2.7, 0.4], [-2.9, 4.6, -0.3]]) b.group([x, 0, z], [0, r, 0], 1, () => {
    b.add(geo.rbox(0.42, 0.3, 0.3, 0.03), 0x2a2834, [0, 0.15, 0]);
    for (const xx of [-0.2, 0.2]) b.add(geo.box(), 0xb8bcc4, [xx, 0.15, 0], 0, [0.025, 0.31, 0.31], 'metal');
    b.add(geo.box(), 0xf2f0e6, [0, 0.2, 0.152], 0, [0.2, 0.06, 0.01]);
  });
  // amplificador gigante de la base
  b.group([-2.3, 0, 3.8], [0, 0.35, 0], 1, () => {
    b.add(geo.rbox(0.8, 0.7, 0.45, 0.05), 0x1e1c24, [0, 0.35, 0]);
    b.add(geo.box(), 0x3a3844, [0, 0.3, 0.226], 0, [0.7, 0.5, 0.01]);
    for (const xx of [-0.18, 0.18]) b.add(geo.cyl(16), 0x14121a, [xx, 0.3, 0.235], [Math.PI / 2, 0, 0], [0.15, 0.02, 0.15]);
    b.add(geo.rbox(0.82, 0.08, 0.47, 0.03), 0xd8c8a0, [0, 0.66, 0]);
    for (let k = 0; k < 6; k++) b.add(geo.cyl(8), 0xe8e4dc, [-0.3 + k * 0.12, 0.66, 0.24], [Math.PI / 2, 0, 0], [0.025, 0.02, 0.025]);
  });

  // ---- fondo: valla anti-público, escenario, truss, pantalla, parlantes
  for (let x = -4.6; x < 13.6; x += 0.9) {
    const z = -1.0, y = height(x, z);
    b.group([x, y, z], 0, 1, () => {
      b.add(geo.box(), 0x8a8e98, [0.45, 0.5, 0], 0, [0.9, 0.04, 0.04], 'metal');
      b.add(geo.box(), 0x8a8e98, [0.45, 0.08, 0], 0, [0.9, 0.04, 0.04], 'metal');
      for (let k = 0; k < 6; k++) b.add(geo.box(), 0x9aa0aa, [0.08 + k * 0.15, 0.29, 0], 0, [0.015, 0.42, 0.015], 'thin');
      b.add(geo.box(), 0x6a6e78, [0, 0.27, 0], 0, [0.04, 0.54, 0.04], 'metal');
      b.add(geo.box(), 0x4a4e58, [0, 0.01, 0], 0, [0.06, 0.02, 0.4]);
    });
  }
  // escenario
  b.add(geo.box(), 0x2a2434, [4, 0.3, STAGE_Z - 1.0], 0, [9.5, 0.6, 2.4]);
  b.add(geo.box(), 0x6a5a4a, [4, 0.61, STAGE_Z - 1.0], 0, [9.5, 0.03, 2.4], 'wood');
  b.add(geo.box(), 0x14121a, [4, 0.3, STAGE_Z + 0.21], 0, [9.5, 0.58, 0.02]);
  // instrumentos en el escenario: batería, micrófonos, amplis
  const sy = 0.62;
  b.group([4, sy, STAGE_Z - 1.4], 0, 1, () => {
    b.add(geo.rbox(1.2, 0.2, 0.8, 0.05), 0x3a3048, [0, 0.1, 0]);
    b.add(geo.cyl(16), 0xd8402e, [0, 0.42, 0], [Math.PI / 2, 0, 0], [0.26, 0.2, 0.26]);
    b.add(geo.cyl(16), 0xf2f0e6, [0, 0.42, 0.105], [Math.PI / 2, 0, 0], [0.22, 0.01, 0.22]);
    for (const [x, y, r] of [[-0.35, 0.5, 0.12], [0.35, 0.5, 0.12], [0.18, 0.62, 0.1]]) b.add(geo.cyl(12), 0xd8402e, [x, y, 0.05], 0, [r, 0.1, r]);
    for (const x of [-0.55, 0.55]) { b.add(geo.cyl(6), 0x8a8e98, [x, 0.5, 0], 0, [0.01, 0.6, 0.01]); b.add(geo.cyl(16), 0xe8c040, [x, 0.8, 0], [0.2, 0, 0], [0.2, 0.01, 0.2], 'metal'); }
  });
  for (const x of [2.2, 4.0, 5.8]) b.group([x, sy, STAGE_Z - 0.3], 0, 1, () => {
    b.add(geo.cyl(6), 0x2a2a2a, [0, 0.4, 0], 0, [0.012, 0.8, 0.012]);
    b.add(geo.cyl(6), 0x2a2a2a, [0, 0.01, 0], 0, [0.1, 0.02, 0.1]);
    b.add(geo.sph(8, 6), 0x8a8e98, [0, 0.83, 0.03], 0, [0.03, 0.04, 0.03], 'metal');
  });
  for (const x of [1.0, 7.0]) b.group([x, sy, STAGE_Z - 0.7], 0, 1, () => {
    b.add(geo.rbox(0.55, 0.45, 0.3, 0.03), 0x1e1c24, [0, 0.22, 0]);
    b.add(geo.box(), 0x3a3844, [0, 0.18, 0.152], 0, [0.48, 0.28, 0.01]);
    b.add(geo.rbox(0.57, 0.1, 0.32, 0.02), 0xd8c8a0, [0, 0.42, 0]);
  });
  // truss: columnas y travesaño
  const trussH = 3.2;
  for (const x of [-0.8, 8.8]) for (const dz of [0, -2.0]) {
    for (const [ox, oz] of [[-0.1, -0.1], [0.1, -0.1], [0.1, 0.1], [-0.1, 0.1]]) b.add(geo.cyl(6), 0xb8bcc4, [x + ox, trussH / 2, STAGE_Z + dz + oz], 0, [0.02, trussH, 0.02], 'metal');
    for (let y = 0.3; y < trussH; y += 0.3) b.add(geo.box(), 0xb8bcc4, [x, y, STAGE_Z + dz + 0.1], [0, 0, 0.8], [0.27, 0.012, 0.012], 'thin');
  }
  for (const dz of [0, -2.0]) for (const [oy, oz] of [[-0.1, -0.1], [0.1, -0.1], [0.1, 0.1], [-0.1, 0.1]]) b.add(geo.cyl(6), 0xb8bcc4, [4, trussH + oy, STAGE_Z + dz + oz], [0, 0, Math.PI / 2], [0.02, 9.8, 0.02], 'metal');
  // focos colgados del truss
  const spots = [];
  for (let k = 0; k < 6; k++) {
    const x = 0.2 + k * 1.55;
    b.group([x, trussH - 0.15, STAGE_Z], 0, 1, () => { b.add(geo.cyl(12), 0x1e1c24, [0, -0.08, 0.05], [0.9, 0, 0], [0.09, 0.2, 0.09]); b.add(geo.box(), 0x2a2a2a, [0, 0.0, 0], 0, [0.2, 0.03, 0.03]); });
    spots.push([x, trussH - 0.2, STAGE_Z + 0.1, LIGHTS[k % LIGHTS.length]]);
  }
  // torres de parlantes
  speakerStack(b, -1.8, STAGE_Z + 0.2, 4, R);
  speakerStack(b, 9.8, STAGE_Z + 0.2, 4, R);
  // valla trasera del campo con carteles (fondo lejano) y torres de iluminación
  for (const x of [-4, 12.4]) b.group([x, height(x, -3.5), -3.5], 0, 1, () => {
    b.add(geo.cyl(8), 0x8a8e98, [0, 2, 0], 0, [0.06, 4, 0.06], 'metal');
    b.add(geo.box(), 0x2a2a2a, [0, 3.9, 0.1], 0, [0.8, 0.5, 0.1]);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) b.add(geo.cyl(10), 0xfff0d0, [-0.25 + i * 0.25, 3.78 + j * 0.24, 0.16], [Math.PI / 2, 0, 0], [0.08, 0.02, 0.08], 'glow', 1.6);
  });
  // carpas y escenario secundario lejos (cinemática)
  for (let i = 0; i < 8; i++) { const x = -18 + i * 5 + R() * 2, z = -12 - R() * 6; b.add(geo.cone(4), [0xd8402e, 0xf2f0e6, 0x3a6ad8, 0xffd23a][i % 4], [x, height(x, z) + 0.7, z], [0, 0.78, 0], [1.4, 1.4, 1.4], 'far'); }

  // ---- derecha: carpa de merchandising y food truck
  const mt = [6.0, height(6.0, 6.5), 6.5];
  b.group(mt, [0, -0.1, 0], 1, () => {
    for (const [px, pz] of [[0.55, 0.45], [0.55, -0.45], [-0.55, 0.45], [-0.55, -0.45]]) b.add(geo.cyl(6), 0xd8dce4, [px, 0.5, pz], 0, [0.025, 1.0, 0.025], 'metal');
    b.add(geo.rbox(1.0, 0.35, 0.4, 0.03), 0x3a3048, [0, 0.18, 0.25]);
    for (let k = 0; k < 4; k++) b.add(geo.box(), LIGHTS[k], [-0.35 + k * 0.23, 0.6, -0.4], 0, [0.18, 0.22, 0.01]);
  });
  b.group([10.6, height(10.6, -0.4), -0.4], [0, -0.2, 0], 1, () => { // camioncito de comida
    b.add(geo.rbox(1.3, 0.7, 0.62, 0.12), 0xf2c83a, [0, 0.5, 0]);
    b.add(geo.box(), 0x2a2434, [-0.1, 0.62, 0.315], 0, [0.7, 0.3, 0.01]);
    b.add(geo.box(), 0xd8402e, [-0.1, 0.82, 0.38], [0.5, 0, 0], [0.8, 0.02, 0.18]);
    for (const x of [-0.42, 0.42]) for (const z of [-0.3, 0.3]) b.add(geo.cyl(12), 0x2a2a2e, [x, 0.12, z], [Math.PI / 2, 0, 0], [0.12, 0.08, 0.12]);
    b.add(geo.cone(12), 0xf2d8a0, [0.1, 1.0, 0], [0, 0, Math.PI], [0.12, 0.25, 0.12]); // cono de helado gigante
    b.add(geo.sph(12, 8), 0xff8ab8, [0.1, 1.15, 0], 0, 0.12);
  });

  // ---- primer plano: vallas con carteles, vasos, conservadora
  for (const [x, i] of [[0.6, 0], [4.2, 1], [7.8, 2]]) {
    b.group([x, height(x, 5.75), 5.75], 0, 1, () => {
      b.add(geo.box(), 0x8a8e98, [0, 0.34, 0], 0, [1.6, 0.03, 0.03], 'metal');
      b.add(geo.box(), 0x8a8e98, [0, 0.06, 0], 0, [1.6, 0.03, 0.03], 'metal');
      for (const xx of [-0.8, 0.8]) b.add(geo.box(), 0x6a6e78, [xx, 0.18, 0], 0, [0.03, 0.36, 0.03], 'metal');
    });
  }
  for (let i = 0; i < 26; i++) {
    const x = -2 + R() * 14, z = R() < 0.6 ? 5.3 + R() * 1.8 : -0.7 - R() * 0.25;
    cups.push(mat4([x, height(x, z) + 0.02, z], [Math.PI / 2, R() * 6, 0], [0.035, 0.08, 0.035]));
    cupC.push(R() < 0.7 ? '#e8402e' : '#3a6ad8');
  }
  drum(b, [9.1, height(9.1, 5.45), 5.45], 0x3a6ad8, [0, 0.2, 0], 0.9);
  for (let i = 0; i < 300; i++) {
    const x = -4.6 + R() * 18.5, z = R() < 0.7 ? 6.0 + Math.pow(R(), 0.6) * 1.6 : -0.75 - R() * 0.2;
    grass.push([x, height(x, z) - 0.01, z, 0.45 + R() * 0.4, new THREE.Color().setHSL(0.24 + R() * 0.05, 0.5, 0.3 + R() * 0.1)]);
  }

  const baked = bake(b, root, { camo: ['#4a4458', '#3a3448', '#5a5468', '#2a2434'] });
  baked.far.receiveShadow = false;
  bagsMesh(root, bags);
  inst(root, geo.cyl(10), toon(0xffffff), cups, cupC, { line: 0.006 });
  tufts(root, uTime, grass, { key: 'wind_rock', amount: 1.2 });

  // ---- carteles: banner del escenario, posters en las vallas, merch
  signBoard(root, bandTexture(), 3.0, 1.0, [4, trussH + 0.65, STAGE_Z + 0.02], [0, 0, 0], 0x1a1424);
  [0.6, 4.2, 7.8].forEach((x, i) => signBoard(root, posterTexture(i), 0.55, 0.28, [x + (i - 1) * 0.3, height(x, 5.75) + 0.2, 5.77], [-0.2, 0, (i - 1) * 0.04], 0x2a2434));
  signBoard(root, merchTexture(), 0.9, 0.38, [mt[0] + 0.1, mt[1] + 1.15, mt[2] + 0.2], [-0.3, -0.1, 0], 0x1a1424);
  {
    const aw = new THREE.Mesh(geo.rbox(1.25, 0.03, 1.1, 0.01), toon(0xffffff, { map: stripeTexture('#ff3a8a', '#1a1424', 'gvz_rock_awn') }));
    aw.position.set(mt[0], mt[1] + 1.03, mt[2]); aw.rotation.set(0.1, -0.1, 0); aw.castShadow = true; outline(aw); root.add(aw);
  }
  // ---- pantalla LED animada
  {
    const tex = screenTexture(); tex.repeat.set(1.5, 1);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1, 1, 1).multiplyScalar(0.9), toneMapped: false }));
    scr.position.set(4, sy + 1.4, STAGE_Z - 2.1); scr.userData.noOutline = true; root.add(scr);
    const frame = new THREE.Mesh(geo.box(), toon(0x14121a)); frame.scale.set(3.35, 1.75, 0.06); frame.position.set(4, sy + 1.4, STAGE_Z - 2.15); outline(frame); root.add(frame);
    anim.push((dt, t) => { tex.offset.x = t * 0.15; tex.offset.y = Math.sin(t * 0.7) * 0.1; });
  }
  // ---- parlantes que laten (conos instanciados)
  {
    const sp = [];
    for (const x of [-1.8, 9.8]) for (let k = 0; k < 4; k++) for (const ox of [-0.16, 0.16]) sp.push([x + ox, height(x, STAGE_Z) + 0.25 + k * 0.52, STAGE_Z + 0.2 + 0.26]);
    const m = new THREE.InstancedMesh(geo.cyl(16), toon(0x14121a, { rim: 0xff8ad8, rimStrength: 0.4 }), sp.length);
    root.add(m);
    const M = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), S = new THREE.Vector3();
    anim.push((dt, t) => {
      const beat = Math.pow(Math.max(0, Math.sin(t * 2 * Math.PI * 2)), 8);
      sp.forEach((p, i) => { const s = 0.13 * (1 + beat * 0.12); V.set(p[0], p[1], p[2] + beat * 0.02); S.set(s, 0.03, s); m.setMatrixAt(i, M.compose(V, Q, S)); });
      m.instanceMatrix.needsUpdate = true;
    });
  }
  // ---- haces de luz que barren (aditivos, se desvanecen) + halos de focos
  {
    const g = new THREE.ConeGeometry(0.35, 4.2, 14, 1, true); g.translate(0, -2.1, 0);
    { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = Math.pow(Math.max(0, 1 + p.getY(i) / 4.2), 1.5); c.set([k, k, k], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
    const beams = spots.map(([x, y, z, col], i) => {
      const m = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(col).multiplyScalar(0.28), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
      const beam = new THREE.Mesh(g, m); beam.position.set(x, y, z); beam.userData.noOutline = true; root.add(beam);
      halo.push({ p: [x, y, z + 0.05], color: col, size: 0.55, flicker: 0.3, speed: 4 + i });
      return { beam, m, i, base: new THREE.Color(col) };
    });
    anim.push((dt, t) => {
      for (const q of beams) {
        // apuntan al público/escenario, nunca bajan sobre el tablero
        q.beam.rotation.set(-0.35 + Math.sin(t * 0.9 + q.i) * 0.2, 0, Math.sin(t * 1.3 + q.i * 1.7) * 0.6);
        const c = LIGHTS[(q.i + Math.floor(t * 0.5)) % LIGHTS.length];
        q.m.color.set(c).multiplyScalar(0.28);
      }
    });
  }
  // pools de colores frente al escenario
  for (let k = 0; k < 5; k++) pools.push({ p: [0.5 + k * 1.8, -1.7], r: 0.8, color: LIGHTS[k], flicker: 0.6, speed: 3 + k });
  for (const x of [-4, 12.4]) halo.push({ p: [x, 3.9, -3.3], color: '#fff0c0', size: 1.4 });
  lightPools(root, anim, pools, height);
  // ---- máquina de humo del escenario
  smoke(root, anim, [
    { p: [1.2, 0.7, STAGE_Z - 0.2], n: 7, life: 5, rise: 0.8, size: 0.3, col: '#8a7aa8', drift: 1.2 },
    { p: [6.8, 0.7, STAGE_Z - 0.2], n: 7, life: 5, rise: 0.8, size: 0.3, col: '#8a7aa8', drift: -1.0 },
  ], { rim: 0xff8ad8, rimStrength: 0.5 });
  {
    const tipM = new THREE.Mesh(geo.sph(10, 8), glow(0xff4a3a, 3)); tipM.scale.setScalar(0.045); tipM.position.set(...tip); root.add(tipM);
    anim.push((dt, t) => { tipM.visible = (t % 1.2) < 0.6; });
    const f = makeFlag(flagTexture(), 0.42, 0.28); f.mesh.position.set(-2.8, 2.25, 0.4); f.mesh.rotation.y = -0.5; root.add(f.mesh);
    anim.push((dt, t) => f.upd(t, 1, 6));
  }
  halos(root, anim, halo);
  skyDome(root, 'gvz_sky_rock', [[0, '#120a2a'], [0.3, '#2a1a5a'], [0.45, '#6a2a8a'], [0.5, '#d85a8a'], [0.54, '#3a2a5a'], [1, '#1a1430']]);
  return finish(root, anim, uTime, new THREE.Fog(0x403060, 14, 42));
}

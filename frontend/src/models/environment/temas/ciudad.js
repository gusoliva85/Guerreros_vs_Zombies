// Mundo 2 — "Ciudad en Ruinas": plaza de losas y adoquines agrietados, veredas rotas, fachadas
// caricaturescas mordidas por la guerra, autos volcados, cartel caído, semáforo loco, hidrante
// que salpica y humo lejano.
import {
  THREE, C, toon, glow, outline, camoTexture, paintedTexture, Baker, rng, fbm, smooth, mat4, geo,
  terrain, detailTexture, tileBoard, boardSlab, blot, bevel, skyDome, bake, inst, bagsMesh, tufts,
  halos, smoke, makeFlag, signBoard, lettering, tankPads, bunker, finish, wheel, rubbleAt,
} from './kit.js';
import { sandbagWall, crate, ammoBox, drum, tire } from '../props.js';
import { stripeTexture, flagTexture } from '../texturas.js';

const SIDE_B = -0.78, SIDE_F = 5.28; // bordillos de las veredas (fondo / frente)

function height(x, z) {
  let h = -0.03 + (fbm(x * 0.6, z * 0.6) - 0.5) * 0.02;
  h += 0.1 * smooth(SIDE_B + 0.02, SIDE_B - 0.04, z);           // vereda del fondo
  h += 0.1 * smooth(SIDE_F - 0.02, SIDE_F + 0.04, z) - 0.06 * smooth(6.35, 6.55, z); // vereda del frente
  h += smooth(6.6, 9, z) * (fbm(x * 0.4, z * 0.4) - 0.3) * 0.5;
  h += smooth(-3, -6, z) * (fbm(x * 0.2, z * 0.2) * 0.6);       // escombros lejanos
  // cráter de bomba en la calle de los zombis
  const d = Math.hypot(x - 11.6, z - 2.6) / 0.65;
  if (d < 1) h += -0.12 + 0.17 * d * d * d; else if (d < 1.6) h += 0.05 * (1 - smooth(1, 1.6, d));
  return h;
}

const PAL = { asf: C('#5c6067'), asf2: C('#4a4e55'), side: C('#b5ad9e'), side2: C('#9c9486'), dirt: C('#7d6a55'), line: C('#f1c63a'), white: C('#e9e6dc') };
function color(x, z, out) {
  const n = fbm(x * 0.4 + 5, z * 0.4), n2 = fbm(x * 1.7, z * 1.7);
  out.copy(PAL.asf).lerp(PAL.asf2, smooth(0.35, 0.7, n));
  // parches de asfalto nuevo y manchas
  out.lerp(C('#3f4349'), smooth(0.62, 0.7, fbm(x * 0.7 + 30, z * 0.7)) * 0.7);
  // veredas
  const sw = Math.max(smooth(SIDE_B + 0.02, SIDE_B - 0.04, z), smooth(SIDE_F - 0.02, SIDE_F + 0.04, z));
  out.lerp(PAL.side, sw);
  out.lerp(PAL.side2, sw * smooth(0.4, 0.7, n2) * 0.6);
  // baldío delante (tierra, pasto ralo)
  const lot = smooth(6.35, 6.6, z);
  out.lerp(C('#8c7b60'), lot);
  out.lerp(C('#6f8a3a'), lot * smooth(0.45, 0.7, fbm(x * 0.5 + 9, z * 0.5)) * 0.7);
  // tierra al pie de los edificios
  out.lerp(PAL.dirt, smooth(-1.9, -2.3, z) * 0.6);
  // hollín del cráter
  const d = Math.hypot(x - 11.6, z - 2.6);
  out.lerp(C('#2c2a2a'), 1 - smooth(0.3, 1.0, d));
  return out;
}

// ---------------------------------------------------------------- tablero: losas claras / adoquines
function paintTile(g, S, v, R) {
  if (v < 2) {
    // losa de hormigón clara con grietas
    g.fillStyle = v ? '#bdb4a3' : '#c3baa8'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 9; i++) blot(g, R() * S, R() * S, S * (0.1 + R() * 0.25), R() < 0.5 ? 'rgba(255,250,235,0.22)' : 'rgba(110,100,85,0.16)');
    for (let i = 0; i < 900; i++) { g.fillStyle = R() < 0.5 ? 'rgba(90,85,75,0.18)' : 'rgba(255,255,255,0.2)'; g.fillRect(R() * S, R() * S, 1.5, 1.5); }
    // grieta
    const crack = (x, y, a, len, w) => {
      g.lineCap = 'round'; g.lineJoin = 'round';
      const pts = [[x, y]];
      for (let k = 0; k < 6; k++) { a += (R() - 0.5) * 1.1; x += Math.cos(a) * len / 6; y += Math.sin(a) * len / 6; pts.push([x, y]); }
      for (const [col, lw, o] of [['rgba(255,255,255,0.35)', w + 2, 1.2], ['rgba(55,48,42,0.75)', w, 0]]) {
        g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px + o, py + o) : g.moveTo(px + o, py + o))); g.stroke();
      }
      return pts;
    };
    const p = crack(S * (0.1 + R() * 0.3), S * (0.1 + R() * 0.3), 0.6 + R(), S * 0.7, 3);
    if (v) crack(p[3][0], p[3][1], -0.4, S * 0.35, 2);
    // mancha de aceite
    if (v === 0) blot(g, S * 0.7, S * 0.65, S * 0.16, 'rgba(60,55,60,0.25)');
    bevel(g, S, 1.2, 'rgba(50,44,38,0.55)');
  } else {
    // adoquines
    g.fillStyle = '#6a625b'; g.fillRect(0, 0, S, S);
    const rows = 5, h = S / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * 0.5, cols = 4, w = S / cols;
      for (let c = -1; c <= cols; c++) {
        const x = (c + off) * w + 3, y = r * h + 3, ww = w - 6, hh = h - 6;
        const base = v === 2 ? [146, 136, 126] : [138, 130, 124];
        const k = (R() - 0.5) * 12;
        g.fillStyle = `rgb(${base[0] + k},${base[1] + k},${base[2] + k + 4})`;
        g.beginPath(); g.roundRect(x, y, ww, hh, 9); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.roundRect(x + 3, y + 3, ww - 10, hh * 0.35, 6); g.fill();
        g.fillStyle = 'rgba(0,0,0,0.14)'; g.beginPath(); g.roundRect(x + 2, y + hh * 0.72, ww - 4, hh * 0.26, 6); g.fill();
      }
    }
    // adoquín que falta / hierbajo
    for (let i = 0; i < 4; i++) blot(g, R() * S, R() * S, S * 0.2, 'rgba(70,60,50,0.12)');
    bevel(g, S, 1.0, 'rgba(30,26,24,0.6)');
  }
}

// ---------------------------------------------------------------- props urbanos
const FACADE = [0xc9744f, 0xdcae52, 0x5f9f98, 0xe3d4ae, 0xa9503f, 0x8d86b8, 0xd98c6a];

function facade(b, x, z, w, h, d, col, R, opts = {}) {
  const dark = new THREE.Color(col).multiplyScalar(0.72);
  b.group([x, 0, z], [0, opts.rot || 0, 0], 1, () => {
    b.add(geo.box(), col, [0, h / 2, -d / 2], 0, [w, h, d]);
    // zócalo
    b.add(geo.box(), dark, [0, 0.18, 0.02], 0, [w + 0.04, 0.36, 0.06]);
    // corona rota escalonada
    const n = 3 + Math.floor(R() * 3), bw = w / n;
    for (let k = 0; k < n; k++) {
      const bh = R() < 0.35 ? 0 : 0.12 + R() * 0.5;
      if (bh) b.add(geo.box(), col, [-w / 2 + bw * (k + 0.5), h + bh / 2 - 0.02, -d / 2], [0, 0, (R() - 0.5) * 0.25], [bw * 0.96, bh, d * 0.96]);
    }
    // cornisa
    b.add(geo.box(), new THREE.Color(col).multiplyScalar(1.12), [0, h * 0.62, 0.03], 0, [w + 0.06, 0.07, 0.1]);
    // ventanas con marco y persiana
    for (let fy = 0.75; fy < h - 0.3; fy += 0.72) for (let fx = -w / 2 + 0.32; fx < w / 2 - 0.2; fx += 0.48) {
      const broken = R();
      b.add(geo.box(), 0xf2ead8, [fx, fy, 0.012], 0, [0.28, 0.4, 0.03]);
      b.add(geo.box(), broken < 0.3 ? 0x1d1b22 : 0x2e3a4c, [fx, fy, 0.02], 0, [0.2, 0.32, 0.03]);
      if (broken > 0.75) b.add(geo.box(), 0x6f8b4e, [fx, fy + 0.05, 0.035], [0, 0, (R() - 0.5) * 0.4], [0.22, 0.2, 0.02]); // persiana caída
      else if (broken > 0.5) b.add(geo.box(), 0xffe9a8, [fx - 0.03, fy + 0.06, 0.033], 0, [0.06, 0.1, 0.01], 'glow', 0.9);
    }
    // boquete con ladrillos y varillas
    if (opts.hole) {
      const [hx, hy, hr] = opts.hole;
      b.add(geo.sph(12, 8), 0x2a2324, [hx, hy, 0.0], 0, [hr, hr * 0.8, 0.06]);
      for (let i = 0; i < 7; i++) { const a = R() * 6.28; b.add(geo.box(), 0xb8553f, [hx + Math.cos(a) * hr, hy + Math.sin(a) * hr * 0.8, 0.03], [0, 0, a], [0.12, 0.06, 0.06]); }
      for (let i = 0; i < 4; i++) b.add(geo.cyl(5), 0x6a4a3a, [hx - hr * 0.5 + i * hr * 0.33, hy + hr * 0.45, 0.04], [0.5, 0, (R() - 0.5)], [0.008, 0.3, 0.008], 'thin');
    }
    // toldo de tienda
    if (opts.awning) b.add(geo.box(), opts.awning, [0, 0.82, 0.18], [0.45, 0, 0], [w * 0.8, 0.03, 0.4]);
  });
}

function car(b, p, rot, col, { roof = false, side = false, burnt = false } = {}) {
  const body = burnt ? 0x4a4442 : col, dark = burnt ? 0x2c2827 : new THREE.Color(col).multiplyScalar(0.7);
  const r = roof ? [Math.PI, rot, 0] : side ? [0, rot, Math.PI / 2] : [0, rot, 0];
  const y = roof ? 0.5 : side ? 0.33 : 0;
  b.group([p[0], p[1] + y, p[2]], r, 1, () => {
    b.add(geo.rbox(1.15, 0.26, 0.58, 0.09), body, [0, 0.24, 0]);
    b.add(geo.rbox(0.62, 0.22, 0.52, 0.09), body, [-0.05, 0.45, 0]);
    for (const zz of [-0.262, 0.262]) b.add(geo.box(), burnt ? 0x1a1716 : 0x9fd6ee, [-0.05, 0.46, zz], 0, [0.5, 0.13, 0.01]);
    b.add(geo.box(), burnt ? 0x1a1716 : 0x9fd6ee, [0.27, 0.46, 0], [0, 0, -0.35], [0.01, 0.13, 0.46]);
    b.add(geo.rbox(1.2, 0.07, 0.6, 0.03), dark, [0, 0.13, 0]);
    for (const xx of [-0.36, 0.38]) for (const zz of [-0.28, 0.28]) wheel(b, [xx, 0.12, zz], 0.12, 0.08, burnt ? 0x3a3434 : 0xb0b4ba);
    // faros y parachoques
    for (const zz of [-0.2, 0.2]) b.add(geo.sph(8, 6), burnt ? 0x2a2626 : 0xfff2c0, [0.58, 0.28, zz], 0, [0.02, 0.04, 0.05]);
    b.add(geo.rbox(0.06, 0.06, 0.62, 0.02), 0xc8ccd2, [0.6, 0.16, 0]);
    if (burnt) for (const [xx, zz] of [[0.2, 0.1], [-0.3, -0.15]]) b.add(geo.sph(8, 6), 0xb0582c, [xx, 0.37, zz], 0, [0.12, 0.015, 0.1]);
  });
}

function billboardTexture() {
  return paintedTexture('gvz_city_board', 512, (g, S) => {
    const gr = g.createLinearGradient(0, 0, S, S * 0.5); gr.addColorStop(0, '#ff6b4a'); gr.addColorStop(1, '#ffbf3a');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.fillStyle = 'rgba(255,255,255,0.25)'; for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(S * 0.75, S * 0.5); g.arc(S * 0.75, S * 0.5, S, i * 0.63, i * 0.63 + 0.3); g.fill(); }
    // lata sonriente
    g.fillStyle = '#d8312a'; g.beginPath(); g.roundRect(S * 0.62, S * 0.2, S * 0.26, S * 0.6, 24); g.fill();
    g.fillStyle = '#f4f0e6'; g.fillRect(S * 0.62, S * 0.42, S * 0.26, S * 0.12);
    g.fillStyle = '#2a1a14'; g.beginPath(); g.arc(S * 0.7, S * 0.32, 9, 0, 7); g.arc(S * 0.8, S * 0.32, 9, 0, 7); g.fill();
    g.lineWidth = 7; g.strokeStyle = '#2a1a14'; g.beginPath(); g.arc(S * 0.75, S * 0.34, 24, 0.3, 2.8); g.stroke();
    lettering(g, 'COLA', S * 0.3, S * 0.3, 96, '#ffffff', '#7a1a10', 16);
    lettering(g, 'BOOM', S * 0.3, S * 0.5, 96, '#ffffff', '#7a1a10', 16);
    lettering(g, '¡SIN CEREBRO!', S * 0.32, S * 0.7, 38, '#2a1a14');
    lettering(g, '¡SIN AZÚCAR!', S * 0.32, S * 0.8, 30, '#7a1a10');
    g.strokeStyle = '#3a2a20'; g.lineWidth = 14; g.strokeRect(7, 7, S - 14, S - 14);
  });
}
function detourTexture() {
  return paintedTexture('gvz_city_detour', 256, (g, S) => {
    g.fillStyle = '#f2b02a'; g.fillRect(0, 0, S, S);
    g.strokeStyle = '#2a2a2a'; g.lineWidth = 10; g.strokeRect(8, 8, S - 16, S - 16);
    lettering(g, 'DESVÍO', S / 2, S * 0.27, 52, '#2a2a2a');
    lettering(g, 'ZOMBI', S / 2, S * 0.5, 60, '#c0322a');
    g.fillStyle = '#2a2a2a'; g.beginPath(); g.moveTo(S * 0.18, S * 0.72); g.lineTo(S * 0.62, S * 0.72); g.lineTo(S * 0.62, S * 0.64); g.lineTo(S * 0.84, S * 0.78); g.lineTo(S * 0.62, S * 0.92); g.lineTo(S * 0.62, S * 0.84); g.lineTo(S * 0.18, S * 0.84); g.closePath(); g.fill();
  });
}
function neonTexture() {
  return paintedTexture('gvz_city_neon', 256, (g, S) => {
    g.clearRect(0, 0, S, S);
    g.font = '900 92px "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 10; g.strokeStyle = '#ffffff'; g.strokeText('PIZZA', S / 2, S * 0.36);
    g.lineWidth = 6; g.strokeText('24h', S / 2, S * 0.72);
  });
}

// ---------------------------------------------------------------- construcción
export function buildCiudad() {
  const root = new THREE.Group(); root.name = 'campo_ciudad';
  const anim = [], uTime = { value: 0 };
  const b = new Baker(), bags = [], rub = [], rubC = [], weeds = [];
  const R = rng(202);

  terrain(root, height, color, { map: detailTexture('gvz_city_detail', (g, S, RR) => {
    for (let i = 0; i < 2600; i++) { g.fillStyle = RR() < 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(90,90,90,0.3)'; g.fillRect(RR() * S, RR() * S, 2, 2); }
    g.strokeStyle = 'rgba(60,60,60,0.45)'; g.lineWidth = 2;
    for (let i = 0; i < 10; i++) { let x = RR() * S, y = RR() * S; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (RR() - 0.5) * 50; y += (RR() - 0.3) * 40; g.lineTo(x, y); } g.stroke(); }
  }) });

  tileBoard(root, {
    key: 'gvz_board_ciudad_v1', variants: 4, paint: paintTile,
    variant: (c, r) => ((c + r) % 2 ? 2 : 0) + Math.floor(R() * 2),
    tint: (c, r, col) => col.multiplyScalar(0.95 + R() * 0.07),
  });
  boardSlab(b, 0x77726b, 0x8f897f);

  // veredas de losetas (fondo y frente): losas sueltas, algunas levantadas o faltantes
  const slabRow = (z0, x0, x1, seed) => {
    const RR = rng(seed);
    for (let x = x0; x < x1; x += 0.62) for (let k = 0; k < 2; k++) {
      if (RR() < 0.07) continue;
      const tilt = RR() < 0.12 ? [(RR() - 0.5) * 0.3, 0, (RR() - 0.5) * 0.3] : [0, (RR() - 0.5) * 0.04, 0];
      const c = new THREE.Color(0xb3a996).multiplyScalar(0.86 + RR() * 0.16);
      b.add(geo.rbox(0.6, 0.06, 0.48, 0.02), c, [x + (k % 2) * 0.31, height(x, z0) + 0.005, z0 + k * 0.5], tilt, 1, 'soft');
    }
  };
  slabRow(-1.08, -6, 15, 3);
  slabRow(SIDE_F + 0.24, -6, 15, 4);
  // bordillos
  for (const [z, x0, x1] of [[SIDE_B - 0.02, -6, 15], [SIDE_F + 0.02, -6, 15]]) {
    for (let x = x0; x < x1; x += 1.0) b.add(geo.rbox(0.98, 0.11, 0.12, 0.025), (x | 0) % 2 ? 0xd9d2c2 : 0xcdc5b4, [x + 0.5, 0.03, z], [0, (R() - 0.5) * 0.03, 0]);
  }

  // pintura vial (gastada): estacionamiento de los mini-tanques, cebra de la entrada zombi, líneas amarillas
  const paint = (px, pz, w, d, c, r = 0) => b.add(geo.box(), c, [px, height(px, pz) + 0.012, pz], [0, r, 0], [w, 0.012, d], 'soft');
  for (let r = 0; r <= 5; r++) paint(-1.1, r - 0.5, 1.0, 0.05, 0xe6e2d6);
  paint(-1.6, 2, 0.05, 5.0, 0xe6e2d6);
  for (let k = 0; k < 9; k++) if (R() > 0.1) paint(9.45, -0.35 + k * 0.6, 0.75, 0.3, 0xe9e5da, (R() - 0.5) * 0.04);
  for (let xx = 10.3; xx < 15; xx += 1.1) for (const zz of [-0.66, -0.56]) paint(xx, zz, 0.7, 0.035, 0xf1c63a);
  for (let xx = -6.2; xx < -1.8; xx += 1.0) paint(xx, 4.98, 0.55, 0.05, 0xf1c63a);
  // tapa de alcantarilla y charco
  b.add(geo.cyl(20), 0x3f4247, [10.5, height(10.5, 3.0) + 0.01, 3.0], 0, [0.22, 0.02, 0.22], 'soft');
  b.add(geo.torus(0.12, 4, 20), 0x2c2f33, [10.5, height(10.5, 3.0) + 0.02, 3.0], [Math.PI / 2, 0, 0], 0.2, 'soft');

  // ---- fachadas en ruinas (fondo)
  let x = -6.5;
  const facXs = [];
  while (x < 16) {
    const w = 1.4 + R() * 1.1, h = 1.5 + R() * 1.9;
    if (R() < 0.16 && x > -2 && x < 12) { // solar derrumbado: montaña de escombros
      rubbleAt(rub, rubC, x + w / 2, 0, -2.4, w * 0.55, 26, R, ['#a99b88', '#8b7f72', '#c4704f', '#b5aa98'], 0.07, 0.18);
      x += w; continue;
    }
    const col = FACADE[Math.floor(R() * FACADE.length)];
    facade(b, x + w / 2, -1.95 - R() * 0.25, w, h, 1.3, col, R, {
      hole: R() < 0.5 ? [(R() - 0.5) * w * 0.5, 0.7 + R() * (h - 1.2), 0.22 + R() * 0.15] : null,
      awning: R() < 0.35 ? [0xd8402e, 0x2f7d6a, 0xe0a83a][Math.floor(R() * 3)] : null,
    });
    facXs.push([x + w / 2, h, w]);
    x += w + 0.04;
  }
  // segunda línea más alta y lejana (asoma por encima)
  for (let i = 0; i < 16; i++) {
    const xx = -8 + i * 1.7 + R() * 0.5, w = 1.3 + R(), h = 3 + R() * 3.5;
    facade(b, xx, -4.2 - R() * 0.8, w, h, 1.5, new THREE.Color(FACADE[i % FACADE.length]).multiplyScalar(0.86), R, { hole: R() < 0.4 ? [0, h * 0.6, 0.35] : null });
  }
  // horizonte para la cinemática (siluetas lejanas)
  for (let i = 0; i < 26; i++) {
    const xx = -26 + i * 2.4 + R(), w = 1.6 + R() * 1.6, h = 3 + R() * 7, zz = -14 - R() * 10;
    b.add(geo.box(), new THREE.Color(0x8b95a8).lerp(C('#a3a9b8'), R()), [xx, h / 2 - 0.3, zz], [0, (R() - 0.5) * 0.3, R() < 0.2 ? (R() - 0.5) * 0.2 : 0], [w, h, 1.6], 'far');
  }
  // escombros al pie de las fachadas y en la vereda
  for (let i = 0; i < 14; i++) rubbleAt(rub, rubC, -5 + R() * 19, height(0, -1.6), -1.55 - R() * 0.3, 0.25 + R() * 0.25, 7, R, ['#a99b88', '#8b7f72', '#c4704f', '#d8cdb8'], 0.04, 0.1);

  // ---- base del jugador
  tankPads(b, 0x6a6e74, 0x4b4f55);
  const tip = bunker(b, { trim: 0x9da1a6, door: 0x4a5560, doorIn: 0x5e6c78, hatch: 0x6a7480 });
  bags.push(...sandbagWall([[-3.0, -0.22], [-1.9, -0.22], [-1.9, 2.22], [-3.0, 2.22], [-3.0, -0.22]], 1, 5, () => 0.87));
  bags.push(...sandbagWall([[-3.5, 5.0], [-3.35, 2.9], [-3.5, -0.6]], 3, 8));
  crate(b, [-1.8, 0, -0.15], 0.25, 1, 0x9c7a4a);
  ammoBox(b, [-1.95, 0, 0.42], 1.2);
  // parada de colectivo reconvertida en puesto de guardia
  b.group([-2.35, 0, 3.55], [0, 0.15, 0], 1, () => {
    for (const [px, pz] of [[-0.45, -0.5], [0.45, -0.5]]) b.add(geo.cyl(8), 0x5a6068, [px, 0.5, pz], 0, [0.03, 1.0, 0.03], 'metal');
    b.add(geo.rbox(1.05, 0.05, 0.7, 0.02), 0xd8402e, [0, 1.02, -0.25], [0.12, 0, 0]);
    b.add(geo.box(), 0x9fd6ee, [0, 0.55, -0.52], 0, [0.9, 0.8, 0.02], 'thin');
    b.add(geo.rbox(0.8, 0.05, 0.2, 0.02), 0x8a6a42, [0, 0.3, -0.4], 0, 1, 'wood');
    b.add(geo.rbox(0.16, 0.34, 0.03, 0.01), 0x2f6fd6, [0.36, 1.3, -0.5]);
    b.add(geo.box(), 0xffffff, [0.36, 1.33, -0.48], 0, [0.08, 0.08, 0.01]);
  });
  // conos de tránsito
  for (const [cx, cz] of [[-1.55, -0.6], [-1.5, 4.75], [8.85, -0.62], [8.95, 4.85], [9.9, 4.9]]) {
    b.group([cx, height(cx, cz), cz], 0, 1, () => {
      b.add(geo.rbox(0.2, 0.03, 0.2, 0.01), 0xd8501e, [0, 0.015, 0]);
      b.add(geo.cone(12), 0xf06a2a, [0, 0.16, 0], 0, [0.07, 0.28, 0.07]);
      b.add(geo.cyl(12), 0xf4f0e6, [0, 0.17, 0], 0, [0.052, 0.05, 0.052]);
    });
  }

  // ---- derecha: entrada de los zombis
  car(b, [10.3, height(10.3, -1.3), -1.3], 0.25, 0x3f78c8, { side: true });
  car(b, [11.9, height(11.9, 5.9), 6.0], -0.5, 0xd8402e, { roof: true, burnt: true });
  // barrera de obra a rayas (rota)
  const barrier = (bx, bz, r, tilt = 0) => b.group([bx, height(bx, bz), bz], [0, r, tilt], 1, () => {
    for (const xx of [-0.35, 0.35]) { b.add(geo.box(), 0xdedad0, [xx, 0.2, 0], 0, [0.04, 0.4, 0.04]); b.add(geo.box(), 0x55585e, [xx, 0.02, 0], 0, [0.04, 0.04, 0.24]); }
    for (let k = 0; k < 5; k++) b.add(geo.box(), k % 2 ? 0xf2f0e8 : 0xd8402e, [-0.32 + k * 0.16, 0.34, 0.025], 0, [0.16, 0.1, 0.03]);
  });
  barrier(9.4, 5.55, 0.1);
  barrier(12.4, -0.9, -0.2, 0.25);
  // hidrante (salpica)
  const hyd = [6.9, height(6.9, 5.75), 5.75];
  b.group(hyd, 0, 1, () => {
    b.add(geo.cyl(12), 0xd8312a, [0, 0.12, 0], 0, [0.07, 0.24, 0.07]);
    b.add(geo.hemi(), 0xd8312a, [0, 0.24, 0], 0, [0.07, 0.06, 0.07]);
    b.add(geo.cyl(8), 0xe8c23a, [0, 0.3, 0], 0, [0.02, 0.04, 0.02]);
    for (const sx of [-1, 1]) b.add(geo.cyl(8), 0xb02822, [sx * 0.08, 0.15, 0], [0, 0, Math.PI / 2], [0.03, 0.05, 0.03]);
    b.add(geo.cyl(12), 0xb02822, [0, 0.01, 0], 0, [0.1, 0.03, 0.1]);
  });
  // charco del hidrante
  b.add(geo.cyl(20), 0x7fb6d6, [7.3, height(7.2, 5.85) + 0.075, 5.85], 0, [0.42, 0.01, 0.2], 'soft');
  // semáforo doblado (detrás de la entrada)
  const tl = [9.3, height(9.3, -1.0), -1.0];
  b.group(tl, [0, 0, -0.12], 1, () => {
    b.add(geo.cyl(8), 0x4a5058, [0, 0.75, 0], 0, [0.035, 1.5, 0.035], 'metal');
    b.add(geo.rbox(0.18, 0.46, 0.16, 0.04), 0x2f3338, [0, 1.6, 0.05], 0, 1, 'metal');
    for (const [y, c] of [[1.74, 0x5a1a16], [1.6, 0x6a4a10], [1.46, 0x1a4a22]]) b.add(geo.cyl(12), c, [0, y, 0.135], [Math.PI / 2, 0, 0], [0.05, 0.02, 0.05]);
  });
  // farola rota y tachos
  b.group([4.2, height(4.2, -1.2), -1.2], [0, 0, 0.18], 1, () => {
    b.add(geo.cyl(8), 0x3c4a44, [0, 0.9, 0], 0, [0.035, 1.8, 0.035], 'metal');
    b.add(geo.cyl(8), 0x3c4a44, [0.15, 1.78, 0], [0, 0, 1.2], [0.025, 0.35, 0.025], 'metal');
    b.add(geo.hemi(), 0x3c4a44, [0.3, 1.86, 0], [Math.PI, 0, 0], [0.12, 0.06, 0.1]);
    b.add(geo.cyl(10), 0xfff0b0, [0.3, 1.84, 0], 0, [0.08, 0.01, 0.07], 'glow', 1.2);
  });
  drum(b, [1.0, height(1.0, -1.25), -1.25], 0x4f7a3c);
  drum(b, [1.35, height(1.35, -1.3) + 0.12, -1.25], 0x2f6fd6, [Math.PI / 2, 0.4, 0]);
  tire(b, [7.4, height(7.4, -1.2) + 0.05, -1.2], [Math.PI / 2 + 0.1, 0, 0]);

  // ---- primer plano: cartel caído, quiosco, sacos y escombros
  bags.push(...sandbagWall([[0.2, 5.75], [2.0, 5.72]], 2, 41, (xx, zz) => height(xx, zz), { skip: (L, k) => L === 1 && k > 3 }));
  bags.push(...sandbagWall([[4.4, 5.72], [5.9, 5.75]], 1, 42, (xx, zz) => height(xx, zz)));
  // buzón azul abollado y banco roto
  b.group([-1.5, height(-1.5, 5.9), 5.9], [0, 0.3, 0.12], 1, () => {
    b.add(geo.rbox(0.26, 0.36, 0.22, 0.06), 0x2f6fd6, [0, 0.36, 0]);
    b.add(geo.hemi(), 0x2f6fd6, [0, 0.54, 0], 0, [0.13, 0.08, 0.11]);
    b.add(geo.box(), 0x1a1a22, [0, 0.46, 0.112], 0, [0.14, 0.025, 0.01]);
    for (const xx of [-0.09, 0.09]) b.add(geo.cyl(6), 0x2a3a5a, [xx, 0.09, 0], 0, [0.02, 0.18, 0.02]);
  });
  b.group([7.9, height(7.9, 6.05), 6.05], [0, -0.1, 0], 1, () => {
    b.add(geo.rbox(0.9, 0.04, 0.22, 0.01), 0x9a6e3e, [0, 0.24, 0], [0, 0, 0.18], 1, 'wood');
    b.add(geo.rbox(0.9, 0.18, 0.04, 0.01), 0x9a6e3e, [0, 0.4, -0.11], [0, 0, 0.18], 1, 'wood');
    for (const xx of [-0.38, 0.38]) b.add(geo.rbox(0.05, 0.24, 0.24, 0.01), 0x2f3338, [xx, 0.12 + xx * 0.15, 0]);
  });
  for (let i = 0; i < 9; i++) { const px = 2.4 + R() * 1.8, pz = 5.85 + R() * 0.6; b.add(geo.box(), R() < 0.5 ? 0xf2eee2 : 0xe4dcc6, [px, height(px, pz) + 0.015, pz], [0, R() * 3, (R() - 0.5) * 0.2], [0.2, 0.01, 0.14], 'soft'); }
  crate(b, [-0.4, height(-0.4, 5.8), 5.8], 0.2, 0.95, 0x9c7a4a);
  for (let i = 0; i < 6; i++) rubbleAt(rub, rubC, -2 + R() * 13, height(0, 6.6), 6.5 + R() * 0.9, 0.3, 6, R, ['#a99b88', '#8b7f72', '#c4704f'], 0.05, 0.12);
  // hierbajos en las grietas de las veredas
  for (let i = 0; i < 260; i++) {
    const wx = -4.5 + R() * 18, wz = R() < 0.4 ? -0.9 - R() * 0.9 : 5.35 + R() * 2.4;
    if (Math.abs(wx - 7.2) < 0.5 && wz > 5.5 && wz < 6.2) continue;
    weeds.push([wx, height(wx, wz), wz, 0.4 + R() * 0.45, new THREE.Color().setHSL(0.2 + R() * 0.06, 0.55, 0.32 + R() * 0.1)]);
  }

  const baked = bake(b, root, { camo: ['#9a9ea4', '#7d8288', '#b6b9bc', '#62676e'] });
  baked.far.receiveShadow = false;
  bagsMesh(root, bags, ['#c9bb9b', '#bcae8c', '#d6c9a8', '#aea080']);
  inst(root, geo.dode(), toon(0xffffff), rub, rubC, { line: 0.009 });
  tufts(root, uTime, weeds, { key: 'wind_ciudad' });

  // ---- cartel publicitario caído (apoyado en escombros, frente derecha)
  {
    // cartel publicitario caído de su estructura: tumbado sobre escombros, inclinado hacia la cámara
    const s = signBoard(root, billboardTexture(), 1.05, 0.8, [5.0, height(5.0, 6.3) + 0.26, 6.3], [-0.85, 0.12, 0.05], 0x55585e);
    s.castShadow = true;
  }
  signBoard(root, detourTexture(), 0.42, 0.42, [12.2, height(12.2, 4.9) + 0.55, 4.9], [0, -0.45, 0.1], 0x2a2a2a);
  {
    const p = new THREE.Mesh(geo.cyl(8), toon(0x55585e)); p.scale.set(0.025, 0.55, 0.025); p.position.set(12.2, height(12.2, 4.9) + 0.27, 4.85); outline(p); root.add(p);
  }

  // ---- neón "PIZZA 24h" en una fachada (parpadea)
  {
    const f = facXs.find((q) => q[0] > 5.5 && q[0] < 8.5) || facXs[6];
    const mat = new THREE.MeshBasicMaterial({ map: neonTexture(), color: new THREE.Color(0xff5fd0).multiplyScalar(1.7), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
    const neon = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), mat);
    neon.position.set(f[0], f[1] + 0.45, -2.1); neon.rotation.x = -0.55; neon.scale.setScalar(1.25); neon.userData.noOutline = true;
    const frame = new THREE.Mesh(geo.box(), toon(0x3a3f46)); frame.scale.set(1.0, 0.04, 0.04); frame.position.set(f[0], f[1] + 0.05, -2.0); root.add(frame);
    root.add(neon);
    anim.push((dt, t) => { const k = (t * 1.7) % 4; mat.opacity = k > 3.2 && (Math.sin(t * 60) > 0) ? 0.2 : 1; });
  }
  // ---- semáforo: ámbar intermitente
  {
    const lamp = new THREE.Mesh(geo.sph(10, 8), glow(0xffb02a, 3));
    lamp.scale.set(0.05, 0.05, 0.02);
    const grp = new THREE.Group(); grp.position.set(...tl); grp.rotation.z = -0.12; lamp.position.set(0, 1.6, 0.15); grp.add(lamp); root.add(grp);
    anim.push((dt, t) => { lamp.visible = (t % 1.0) < 0.5; });
  }
  // ---- chorro del hidrante (gotas instanciadas)
  {
    const N = 26;
    const drops = new THREE.InstancedMesh(geo.sph(8, 6), toon(0xbfe8ff, { rim: 0xffffff, rimStrength: 0.6, emissive: 0x204060 }), N);
    drops.frustumCulled = false; root.add(drops);
    const M = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
    anim.push((dt, t) => {
      for (let i = 0; i < N; i++) {
        const k = ((t * 1.3) + i / N) % 1, spread = ((i * 7) % 5 - 2) * 0.04;
        V.set(hyd[0] + 0.1 + k * 0.55, hyd[1] + 0.16 + k * 0.9 - k * k * 1.05, hyd[2] + spread * k * 3);
        const s = 0.022 * (1 - k * 0.4);
        S.set(s, s, s); M.compose(V, Q, S); drops.setMatrixAt(i, M);
      }
      drops.instanceMatrix.needsUpdate = true;
    });
  }
  // ---- bandera en el búnker
  {
    const fl = makeFlag(flagTexture(), 0.42, 0.28);
    fl.mesh.position.set(-2.8, 2.25, 0.4); fl.mesh.rotation.y = -0.5; root.add(fl.mesh);
    anim.push((dt, t) => fl.upd(t, 1, 6.5));
    const tipM = new THREE.Mesh(geo.sph(10, 8), glow(0xff4a3a, 3)); tipM.scale.setScalar(0.045); tipM.position.set(...tip); root.add(tipM);
    anim.push((dt, t) => { tipM.visible = (t % 1.2) < 0.6; });
  }
  halos(root, anim, [
    { p: [f0(facXs), 2.2, -1.9], color: '#80205a', size: 1.2, flicker: 0.2 },
    { p: [9.3, 1.62, -0.84], color: '#a06010', size: 0.35, flicker: 0.0 },
  ]);

  // ---- humo de incendios
  smoke(root, anim, [
    { p: [11.85, height(11.9, 5.9) + 0.4, 5.95], n: 7, life: 3.2, rise: 1.1, size: 0.11, col: '#5f5b58', drift: -0.4 },
    { p: [0.5, 2.5, -4.6], n: 8, life: 7, rise: 5, size: 0.6, col: '#6e6b6a', drift: 1.6 },
    { p: [6.8, 0.6, -2.6], n: 9, life: 6, rise: 3.2, size: 0.32, col: '#6a6664', drift: 0.9 },
    { p: [9.5, 2.8, -5], n: 8, life: 8, rise: 6, size: 0.7, col: '#7b7773', drift: 2 },
    { p: [-6, 3, -12], n: 7, life: 9, rise: 7, size: 1.1, col: '#827e7b', drift: 2.5 },
  ]);

  skyDome(root, 'gvz_sky_ciudad', [[0, '#5d8fcf'], [0.3, '#86b2e0'], [0.45, '#d8dde0'], [0.5, '#efe0c8'], [0.56, '#a9a49c'], [1, '#8f8b84']]);
  return finish(root, anim, uTime, new THREE.Fog(0xcfe5ee, 32, 120));
}
function f0(facXs) { const f = facXs.find((q) => q[0] > 5.5 && q[0] < 8.5) || facXs[6]; return f[0]; }

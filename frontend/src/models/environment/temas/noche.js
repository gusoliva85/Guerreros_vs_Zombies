// Mundo 3 — "Frente Nocturno": campo embarrado bajo la luna, árboles secos, alambradas,
// antorchas y faroles con charcos de luz cálida, reflector que barre el fondo y guirnalda de
// bombillas sobre el alambre (humor). El tablero se mantiene legible con tonos fríos claros.
import {
  THREE, C, toon, glow, outline, paintedTexture, Baker, rng, fbm, smooth, mat4, geo,
  terrain, detailTexture, tileBoard, boardSlab, blot, bevel, skyDome, bake, inst, bagsMesh, tufts,
  halos, smoke, makeFlag, signBoard, lettering, tankPads, bunker, finish, lightPools, flames, deadTree,
} from './kit.js';
import { sandbagWall, crate, ammoBox, drum, post } from '../props.js';
import { flagTexture } from '../texturas.js';
import { groundDetail } from '../texturas.js';

const PUDDLES = [[10.3, 1.4, 0.45, 0.3], [11.6, 3.6, 0.6, 0.35], [-1.9, 5.9, 0.5, 0.25], [6.2, 6.3, 0.55, 0.22], [2.5, -1.55, 0.5, 0.2], [12.2, 0.2, 0.4, 0.3]];

function height(x, z) {
  const d = Math.hypot(Math.max(-0.62 - x, 0, x - 8.62), Math.max(-0.62 - z, 0, z - 4.62));
  let h = -0.04 + (fbm(x * 0.5 + 3, z * 0.5) - 0.5) * 0.2 * smooth(0.25, 2.2, d);
  h += smooth(-2.2, -5.5, z) * (0.4 + fbm(x * 0.25, z * 0.3) * 1.2);
  h += smooth(-7, -22, z) * (0.6 + fbm(x * 0.07 + 7, z * 0.09) * 3);
  h += smooth(5.6, 8.5, z) * 0.2;
  for (const [px, pz, rx, rz] of PUDDLES) { const q = Math.hypot((x - px) / rx, (z - pz) / rz); if (q < 1.3) h -= 0.05 * (1 - smooth(0.6, 1.3, q)); }
  return h;
}
const PAL = { grass: C('#3a5c44'), grass2: C('#4a6c46'), mud: C('#5e4a3a'), mud2: C('#4a382e'), path: C('#6a5440'), puddle: C('#5c6fa8'), far: C('#2e4050') };
function color(x, z, out) {
  const n = fbm(x * 0.35 + 11, z * 0.35 - 4), n2 = fbm(x * 1.3, z * 1.3);
  out.copy(PAL.grass).lerp(PAL.grass2, smooth(0.3, 0.75, n));
  out.lerp(PAL.far, smooth(-4, -16, z) * 0.6);
  // barro: base, camino de zombis, frente y franja trasera
  let m = smooth(-0.7, -1.3, x) * smooth(-1.3, -0.7, z) * (1 - smooth(5.0, 6.0, z));
  m = Math.max(m, smooth(8.7, 9.2, x) * smooth(-1.3, -0.8, z) * (1 - smooth(4.8, 5.6, z)));
  m = Math.max(m, (1 - smooth(0.25, 0.45, Math.abs(z - 5.15))) * smooth(-3.5, -2.5, x));
  m = Math.max(m, (1 - smooth(0.25, 0.5, Math.abs(z + 1.0))));
  m *= smooth(0.2, 0.45, n2 * 0.7 + 0.3);
  out.lerp(PAL.mud, m * 0.95);
  out.lerp(PAL.mud2, m * smooth(0.5, 0.7, n2) * 0.6);
  for (const [px, pz, rx, rz] of PUDDLES) {
    const q = Math.hypot((x - px) / rx, (z - pz) / rz);
    out.lerp(PAL.mud2, 1 - smooth(1.0, 1.4, q));
    out.lerp(PAL.puddle, 1 - smooth(0.75, 0.95, q));
  }
  return out;
}

// casillas: pasto frío claro / pasto musgoso (legible de noche)
function paintTile(g, S, v, R) {
  const A = v < 2;
  const base = A ? (v ? '#86ad5e' : '#8cb462') : (v ? '#5f8a4a' : '#62904c');
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 8; i++) blot(g, R() * S, R() * S, S * (0.12 + R() * 0.2), R() < 0.5 ? 'rgba(200,230,190,0.13)' : 'rgba(20,40,40,0.14)');
  // barro en algunas casillas
  if (v === 1 || v === 3) { blot(g, S * (0.3 + R() * 0.4), S * (0.3 + R() * 0.4), S * 0.22, 'rgba(70,52,40,0.4)'); }
  g.lineCap = 'round';
  for (let i = 0; i < 520; i++) {
    const x = R() * S, y = R() * S, l = 5 + R() * 9;
    g.strokeStyle = R() < 0.55 ? 'rgba(200,240,200,0.28)' : 'rgba(10,30,30,0.3)';
    g.lineWidth = 1.3 + R(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 4, y - l); g.stroke();
  }
  // gotas de rocío brillantes
  for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(220,240,255,0.55)'; g.beginPath(); g.arc(R() * S, R() * S, 1.6, 0, 7); g.fill(); }
  bevel(g, S, 1.1, 'rgba(10,20,20,0.45)');
}

function warnTexture() {
  return paintedTexture('gvz_noche_sign', 256, (g, S) => {
    g.fillStyle = '#e8d2a0'; g.fillRect(0, 0, S, S);
    g.strokeStyle = '#6a4424'; g.lineWidth = 12; g.strokeRect(6, 6, S - 12, S - 12);
    lettering(g, 'TOQUE DE', S / 2, S * 0.3, 44, '#2a2a2a');
    lettering(g, 'QUEDA', S / 2, S * 0.5, 58, '#c0322a');
    lettering(g, '(zombis no)', S / 2, S * 0.74, 34, '#4a3a2a');
  });
}

export function buildNoche() {
  const root = new THREE.Group(); root.name = 'campo_noche';
  const anim = [], uTime = { value: 0 };
  const b = new Baker(), bags = [], grass = [], pools = [], fl = [], halo = [];
  const R = rng(303);

  terrain(root, height, color, { map: groundDetail() });
  tileBoard(root, {
    key: 'gvz_board_noche_v1', variants: 4, paint: paintTile,
    variant: (c, r) => ((c + r) % 2 ? 2 : 0) + (R() < 0.3 ? 1 : 0),
    tint: (c, r, col) => col.multiplyScalar(0.95 + R() * 0.07),
  });
  boardSlab(b, 0x3f3028, 0x34503c);

  // charcos: superficie brillante (reflejo de luna)
  for (const [px, pz, rx, rz] of PUDDLES) {
    b.add(geo.cyl(24), 0x3a4a78, [px, height(px, pz) + 0.035, pz], [0, R(), 0], [rx * 0.75, 0.01, rz * 0.75], 'puddle');
    b.add(geo.cyl(16), 0x8898c0, [px - rx * 0.25, height(px, pz) + 0.04, pz - rz * 0.2], 0, [rx * 0.16, 0.01, rz * 0.08], 'glow', 0.5);
  }

  // ---- base
  tankPads(b, 0x5a4636, 0x3a2c22);
  const tip = bunker(b, { body: 'camo', trim: 0x5c5a4c, door: 0x3a4030, doorIn: 0x4a5238, light: 0xffb54a, hatch: 0x4a5236 });
  bags.push(...sandbagWall([[-3.0, -0.22], [-1.9, -0.22], [-1.9, 2.22], [-3.0, 2.22], [-3.0, -0.22]], 1, 5, () => 0.87));
  bags.push(...sandbagWall([[-3.55, 5.9], [-3.35, 2.9], [-3.5, -0.6]], 3, 8));
  crate(b, [-1.8, 0, -0.15], 0.25, 1, 0x7a5f3c);
  ammoBox(b, [-1.95, 0, 0.42], 1.2);
  // fogata de campamento con olla (izquierda delante)
  const fire = [-2.3, height(-2.3, 3.75), 3.75];
  b.group(fire, 0, 1, () => {
    for (let k = 0; k < 8; k++) { const a = k * 0.785; b.add(geo.dode(), 0x6a6460, [Math.cos(a) * 0.22, 0.04, Math.sin(a) * 0.22], [k, k * 2, 0], 0.07); }
    for (let k = 0; k < 4; k++) b.add(geo.cyl(6), 0x5a3a22, [0, 0.05, 0], [Math.PI / 2, k * 0.8, 0.2], [0.03, 0.36, 0.03]);
    for (const [px, pz] of [[-0.25, -0.15], [0.25, -0.15]]) b.add(geo.cyl(6), 0x3a3a3a, [px, 0.25, pz], 0, [0.015, 0.5, 0.015]);
    b.add(geo.cyl(6), 0x3a3a3a, [0, 0.5, -0.15], [0, 0, Math.PI / 2], [0.012, 0.5, 0.012]);
    b.add(geo.cyl(14), 0x3c4046, [0, 0.36, -0.15], 0, [0.12, 0.16, 0.12]);
    // troncos para sentarse
    b.add(geo.cyl(10), 0x6a4a2e, [0.55, 0.08, 0.1], [Math.PI / 2, 0.4, 0], [0.08, 0.5, 0.08], 'wood');
    b.add(geo.cyl(10), 0x6a4a2e, [-0.2, 0.08, 0.55], [Math.PI / 2, -0.9, 0], [0.08, 0.45, 0.08], 'wood');
  });
  fl.push({ p: [fire[0], fire[1] + 0.03, fire[2]], s: 0.22 });
  pools.push({ p: [fire[0], fire[2]], r: 1.25, color: '#b8601a', flicker: 0.35 });
  halo.push({ p: [fire[0], fire[1] + 0.25, fire[2]], color: '#ff8a2a', size: 1.0, flicker: 0.4, speed: 9 });

  // ---- alambrada de fondo: caballos de frisa + postes con guirnalda de bombillas
  for (let x = -4.5; x < 14; x += 1.35) {
    const z = -1.05 + Math.sin(x) * 0.08, y = height(x, z);
    b.group([x, y, z], [0, (R() - 0.5) * 0.3, 0], 1, () => {
      for (const a of [-0.7, 0.7]) b.add(geo.cyl(6), 0x5a4432, [0, 0.22, 0], [a, 0, 0], [0.025, 0.62, 0.025]);
      b.add(geo.cyl(6), 0x5a4432, [0, 0.22, 0], [0, 0, Math.PI / 2], [0.025, 1.3, 0.025]);
      for (const a of [-0.7, 0.7]) b.add(geo.cyl(6), 0x5a4432, [0.5, 0.22, 0], [a, 0, 0], [0.025, 0.62, 0.025]);
    });
    // alambre (dos hilos con púas)
    for (const hy of [0.26, 0.42]) b.add(geo.cyl(4), 0x8a8a96, [x + 0.67, y + hy, z], [0, 0, Math.PI / 2], [0.006, 1.35, 0.006], 'thin');
    for (let k = 0; k < 4; k++) b.add(geo.box(), 0x8a8a96, [x + 0.2 + k * 0.32, y + 0.42, z], [R() * 3, R() * 3, R() * 3], [0.05, 0.008, 0.008], 'thin');
  }
  // postes altos con guirnalda (catenaria de bombillas)
  const poles = [-1.6, 2.2, 6.0, 9.8];
  for (const px of poles) post(b, [px, height(px, -1.4), -1.4], 1.25, [0, 0, (R() - 0.5) * 0.1], 0x5a4432);
  for (let i = 0; i < poles.length - 1; i++) {
    const x0 = poles[i], x1 = poles[i + 1];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16, xx = x0 + (x1 - x0) * t, yy = height(xx, -1.4) + 1.18 - Math.sin(t * Math.PI) * 0.35;
      if (k < 16) { const t2 = (k + 0.5) / 16, x2 = x0 + (x1 - x0) * t2, y2 = height(x2, -1.4) + 1.18 - Math.sin(t2 * Math.PI) * 0.35; b.add(geo.box(), 0x222222, [x2, y2, -1.4], [0, 0, Math.cos(t2 * Math.PI) * 0.35 * Math.PI / 16 * 4], [(x1 - x0) / 16, 0.008, 0.008], 'thin'); }
      if (k % 2 === 1) {
        const c = ['#ffcf5a', '#ff7a4a', '#7affc8', '#ffcf5a'][(k + i) % 4];
        b.add(geo.sph(8, 6), c, [xx, yy - 0.04, -1.4], 0, [0.03, 0.04, 0.03], 'glow', 2.2);
        halo.push({ p: [xx, yy - 0.04, -1.38], color: c, size: 0.22, flicker: 0.15, speed: 3 });
      }
    }
  }

  // ---- árboles secos y lápidas viejas al fondo
  for (let i = 0; i < 26; i++) {
    const x = -8 + R() * 24, z = -2.2 - R() * 7;
    deadTree(b, x, height(x, z) - 0.05, z, 0.9 + R() * 0.8, R, 0x4a3e48, 'tree');
  }
  for (const [x, z, s] of [[-4.3, 1.2, 1.1], [-4.6, 4.4, 1.0], [13.4, 0.8, 1.2], [13.0, 4.6, 1.1], [-0.6, 6.9, 0.9], [9.7, 6.9, 1.0]]) deadTree(b, x, height(x, z) - 0.05, z, s, R, 0x3a3038);
  // reflector sobre torre (fondo derecha) — haz animado más abajo
  const st = [11.2, height(11.2, -2.4), -2.4];
  b.group(st, 0, 1, () => {
    for (const [lx, lz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.add(geo.cyl(6), 0x5a4a3a, [lx * 0.22, 0.9, lz * 0.22], [lz * 0.1, 0, -lx * 0.1], [0.04, 1.85, 0.04], 'wood');
    b.add(geo.rbox(0.7, 0.08, 0.7, 0.02), 0x6a5240, [0, 1.8, 0], 0, 1, 'wood');
    for (const k of [0.6, 1.2]) b.add(geo.box(), 0x5a4a3a, [0, k, 0.24], 0, [0.5, 0.04, 0.04], 'wood');
    b.add(geo.rbox(0.6, 0.25, 0.04, 0.02), 0x6a5240, [0, 1.95, 0.33], 0, 1, 'wood');
  });

  // ---- derecha: portón torcido de cementerio y farol
  b.group([9.75, height(9.75, -0.65), -0.65], [0, 0.2, 0.06], 1, () => {
    for (const px of [0, 0.9]) b.add(geo.rbox(0.14, 1.1, 0.14, 0.03), 0x6e6a74, [px, 0.55, 0]);
    for (let k = 0; k < 7; k++) b.add(geo.cyl(5), 0x2a2a30, [0.15 + k * 0.1, 0.45 + Math.sin(k / 6 * Math.PI) * 0.12, 0], 0, [0.012, 0.8, 0.012], 'thin');
    b.add(geo.box(), 0x2a2a30, [0.45, 0.25, 0], 0, [0.8, 0.025, 0.02], 'thin');
    for (const px of [0, 0.9]) b.add(geo.sph(10, 8), 0x7e7a84, [px, 1.15, 0], 0, 0.09);
  });
  // farol en poste (entrada zombi)
  const lp = [9.15, height(9.15, 4.95), 4.95];
  b.group(lp, [0, 0, -0.05], 1, () => {
    b.add(geo.cyl(8), 0x2f2f36, [0, 0.6, 0], 0, [0.03, 1.2, 0.03], 'metal');
    b.add(geo.cyl(6), 0x2f2f36, [0.12, 1.15, 0], [0, 0, Math.PI / 2], [0.015, 0.24, 0.015], 'metal');
    b.add(geo.rbox(0.13, 0.16, 0.13, 0.03), 0x2f2f36, [0.24, 1.05, 0], 0, 1, 'metal');
    b.add(geo.box(), 0xffd27a, [0.24, 1.05, 0], 0, [0.1, 0.12, 0.1], 'glow', 2.2);
  });
  halo.push({ p: [lp[0] + 0.24, lp[1] + 1.05, lp[2]], color: '#ffb84a', size: 0.9, flicker: 0.08, speed: 4 });
  pools.push({ p: [lp[0] + 0.2, lp[2] - 0.1], r: 1.1, color: '#8a5a1a', flicker: 0.05 });

  // ---- antorchas en las esquinas del tablero
  for (const [tx, tz] of [[-0.7, -0.78], [8.75, -0.8], [-0.62, 4.85], [4.0, -0.85]]) {
    const y = height(tx, tz);
    b.group([tx, y, tz], [0, 0, (R() - 0.5) * 0.08], 1, () => {
      b.add(geo.cyl(6), 0x5a3a22, [0, 0.4, 0], 0, [0.025, 0.8, 0.025], 'wood');
      b.add(geo.cyl(8), 0x3a2a1e, [0, 0.82, 0], 0, [0.05, 0.1, 0.04]);
    });
    fl.push({ p: [tx, y + 0.86, tz], s: 0.12 });
    halo.push({ p: [tx, y + 0.95, tz], color: '#ff9a3a', size: 0.75, flicker: 0.35, speed: 8 });
    pools.push({ p: [tx, tz], r: 1.25, color: '#8a4c16', flicker: 0.3 });
  }

  // ---- primer plano
  bags.push(...sandbagWall([[0.35, 5.62], [2.55, 5.58]], 2, 41, (x, z) => height(x, z), { skip: (L, k) => L === 1 && k > 4 }));
  bags.push(...sandbagWall([[4.35, 5.58], [6.0, 5.62]], 2, 42, (x, z) => height(x, z)));
  crate(b, [3.2, height(3.2, 5.7), 5.7], 0.3, 0.95, 0x7a5f3c, 0x8a3a2a);
  drum(b, [8.95, height(8.95, 5.55), 5.55], 0x5a6a3a, [0, 0.2, 0], 0.9);
  // linterna de campaña en el suelo
  b.group([6.6, height(6.6, 5.75), 5.75], 0, 1, () => {
    b.add(geo.cyl(10), 0x3c4a3c, [0, 0.03, 0], 0, [0.07, 0.06, 0.07]);
    b.add(geo.cyl(10), 0xffe2a0, [0, 0.13, 0], 0, [0.05, 0.14, 0.05], 'glow', 1.8);
    b.add(geo.hemi(), 0x3c4a3c, [0, 0.2, 0], 0, [0.07, 0.05, 0.07]);
  });
  halo.push({ p: [6.6, height(6.6, 5.75) + 0.15, 5.75], color: '#ffc870', size: 0.55, flicker: 0.05 });
  pools.push({ p: [6.6, 5.75], r: 0.7, color: '#6a4a18' });

  // espantapájaros con casco (vigía nocturno, humor)
  b.group([7.7, height(7.7, 5.95), 5.95], [0, -0.3, 0.05], 1, () => {
    b.add(geo.cyl(6), 0x5a4432, [0, 0.55, 0], 0, [0.03, 1.1, 0.03], 'wood');
    b.add(geo.cyl(6), 0x5a4432, [0, 0.85, 0], [0, 0, Math.PI / 2], [0.025, 0.8, 0.025], 'wood');
    b.add(geo.rbox(0.36, 0.42, 0.2, 0.06), 0x4f5a34, [0, 0.72, 0]);
    for (const sx of [-1, 1]) b.add(geo.rbox(0.26, 0.11, 0.11, 0.04), 0x4f5a34, [sx * 0.26, 0.85, 0], [0, 0, sx * -0.2]);
    for (const sx of [-1, 1]) b.add(geo.cone(6), 0xd8b860, [sx * 0.42, 0.82, 0], [0, 0, sx * 1.9], [0.05, 0.1, 0.05]);
    b.add(geo.sph(14, 10), 0xc8a878, [0, 1.08, 0], 0, [0.15, 0.16, 0.14]);
    b.add(geo.hemi(), 0x4a5a30, [0, 1.15, 0], 0, [0.19, 0.14, 0.19]);
    for (const sx of [-1, 1]) for (const r of [0.75, -0.75]) b.add(geo.box(), 0x2a1a14, [sx * 0.05, 1.08, 0.13], [0, 0, r], [0.012, 0.05, 0.01]);
    b.add(geo.box(), 0x2a1a14, [0, 1.02, 0.135], 0, [0.08, 0.012, 0.01]);
  });
  deadTree(b, -2.2, height(-2.2, 6.6) - 0.05, 6.6, 0.75, R, 0x3a3038);
  // hierba oscura
  for (let i = 0; i < 520; i++) {
    const x = -4.8 + R() * 18.5, z = R() < 0.55 ? 5.7 + Math.pow(R(), 0.6) * 1.6 : -1.5 - R() * 3;
    if (Math.hypot(x - fire[0], z - fire[2]) < 0.8) continue;
    grass.push([x, height(x, z) - 0.01, z, 0.6 + R() * 0.6, new THREE.Color().setHSL(0.38 + R() * 0.08, 0.35, 0.2 + R() * 0.08)]);
  }
  for (let i = 0; i < 60; i++) { const x = -0.6 + R() * 9.2, z = 4.68 + R() * 0.08; grass.push([x, height(x, z), z, 0.3 + R() * 0.2, new THREE.Color().setHSL(0.38, 0.35, 0.24)]); }

  const baked = bake(b, root, { outlined: ['plain', 'wood', 'camo', 'metal', 'tree'], camo: ['#4e5a44', '#3c4636', '#606a50', '#2e3628'], extra: { tree: toon(0xffffff, { rim: 0x8fa8ff, rimStrength: 0.7 }), puddle: toon(0xffffff, { rim: 0xbfd0ff, rimStrength: 0.6, emissive: 0x060a18 }) } });
  baked.puddle.receiveShadow = true;
  bagsMesh(root, bags, ['#a8987a', '#9a8a6c', '#b4a486', '#8e7e62']);
  tufts(root, uTime, grass, { rim: 0x9fb0ff, key: 'wind_noche', amount: 1.3 });
  lightPools(root, anim, pools, height);
  flames(root, anim, fl);

  // ---- cartel
  signBoard(root, warnTexture(), 0.46, 0.42, [9.25, height(9.25, -0.1) + 0.62, -0.75], [0, -0.3, 0.06], 0x6a5240);
  {
    const p = new THREE.Mesh(geo.cyl(6), toon(0x5a4432)); p.scale.set(0.025, 0.6, 0.025); p.position.set(9.25, height(9.25, -0.8) + 0.3, -0.8); outline(p); root.add(p);
  }

  // ---- reflector: cabezal que gira + haz aditivo barriendo el fondo
  {
    const head = new THREE.Group(); head.position.set(st[0], st[1] + 2.05, st[2]); root.add(head);
    const body = new THREE.Mesh(geo.cyl(14), toon(0x4a4f58, { rimStrength: 0.4 })); body.rotation.x = Math.PI / 2; body.scale.set(0.16, 0.26, 0.16); head.add(body);
    const lens = new THREE.Mesh(geo.cyl(14), glow(0xeaf4ff, 3)); lens.rotation.x = Math.PI / 2; lens.scale.set(0.13, 0.02, 0.13); lens.position.z = 0.135; head.add(lens);
    outline(body);
    const beamG = new THREE.ConeGeometry(1.2, 9, 20, 1, true); beamG.translate(0, -4.5, 0); beamG.rotateX(-Math.PI / 2);
    { const bp = beamG.attributes.position, bc = new Float32Array(bp.count * 3); for (let i = 0; i < bp.count; i++) { const k = Math.pow(Math.max(0, 1 - bp.getZ(i) / 9), 1.6); bc.set([k, k, k], i * 3); } beamG.setAttribute('color', new THREE.BufferAttribute(bc, 3)); }
    const beamM = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(0x9fc8ff).multiplyScalar(0.22), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
    const beam = new THREE.Mesh(beamG, beamM); beam.position.z = 0.14; beam.userData.noOutline = true; head.add(beam);
    anim.push((dt, t) => { head.rotation.y = Math.PI + 0.55 + Math.sin(t * 0.45) * 0.75; head.rotation.x = 0.32 + Math.sin(t * 0.3) * 0.05; });
    halo.push({ p: [st[0], st[1] + 2.05, st[2]], color: '#c8e0ff', size: 0.6 });
  }
  // luz roja intermitente del búnker + banderín
  {
    const tipM = new THREE.Mesh(geo.sph(10, 8), glow(0xff4a3a, 3)); tipM.scale.setScalar(0.045); tipM.position.set(...tip); root.add(tipM);
    anim.push((dt, t) => { tipM.visible = (t % 1.2) < 0.6; });
    const f = makeFlag(flagTexture(), 0.42, 0.28); f.mesh.position.set(-2.8, 2.25, 0.4); f.mesh.rotation.y = -0.5; root.add(f.mesh);
    anim.push((dt, t) => f.upd(t, 0.7, 4));
  }
  halos(root, anim, halo);
  smoke(root, anim, [{ p: [fire[0], fire[1] + 0.5, fire[2] - 0.1], n: 6, life: 3, rise: 1.2, size: 0.09, col: '#4a4a58', drift: 0.3 }], { rim: 0x8fa8ff, rimStrength: 0.3 });

  // ---- cielo, luna y estrellas
  skyDome(root, 'gvz_sky_noche', [[0, '#070b22'], [0.3, '#0f1840'], [0.46, '#24306a'], [0.5, '#3a3f78'], [0.54, '#151a36'], [1, '#0a0d1c']]);
  {
    const moon = new THREE.Mesh(geo.sph(24, 16), glow(0xfff4d6, 1.6)); moon.position.set(18, 30, -70); moon.scale.setScalar(5); root.add(moon);
    const crater = new THREE.Mesh(geo.sph(12, 8), glow(0xd8ccb0, 1.2)); crater.scale.set(1.2, 1.2, 0.4); crater.position.set(16.5, 31, -65.3); root.add(crater);
    halos(root, anim, [{ p: [18, 30, -70], color: '#5a6090', size: 34 }]);
    const n = 260, pos = new Float32Array(n * 3), RS = rng(9);
    for (let i = 0; i < n; i++) { const a = -1.3 + RS() * 2.6, e = 0.15 + RS() * 1.1, r = 170; pos.set([4 + Math.sin(a) * Math.cos(e) * r, -8 + Math.sin(e) * r, -10 - Math.cos(a) * Math.cos(e) * r], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(2), size: 2, sizeAttenuation: false, fog: false, toneMapped: false }));
    root.add(stars);
  }
  return finish(root, anim, uTime, new THREE.Fog(0x161c3a, 14, 42));
}

// Mundo 8 — "Castillo Medieval-Militar": patio de lajas, foso con agua al fondo, muralla almenada
// con torres y estandartes, rastrillo, catapultas, antorchas… mezclado con sacos terreros, una
// radio de campaña y una antena parabólica en la almena (humor anacrónico).
import {
  THREE, C, toon, glow, outline, paintedTexture, Baker, rng, fbm, smooth, mat4, geo,
  terrain, detailTexture, tileBoard, boardSlab, blot, bevel, skyDome, bake, inst, bagsMesh, tufts,
  halos, smoke, makeFlag, signBoard, lettering, tankPads, bunker, finish, lightPools, flames,
} from './kit.js';
import { sandbagWall, crate, ammoBox, drum } from '../props.js';
import { flagTexture } from '../texturas.js';

const MOAT = [-1.35, -2.05], WALL_Z = -2.55;

function height(x, z) {
  let h = -0.03 + (fbm(x * 0.5, z * 0.5) - 0.5) * 0.06;
  const m = smooth(MOAT[0] + 0.05, MOAT[0] - 0.12, z) * (1 - smooth(MOAT[1] + 0.12, MOAT[1] - 0.05, z));
  h -= m * 0.35;
  h += smooth(WALL_Z + 0.2, WALL_Z, z) * 0.1;
  h += smooth(-8, -22, z) * (1 + fbm(x * 0.08, z * 0.08) * 4);
  h += smooth(5.6, 8.5, z) * 0.2;
  return h;
}
function color(x, z, out) {
  const n = fbm(x * 0.35 + 11, z * 0.35 - 4), n2 = fbm(x * 1.4, z * 1.4);
  out.set('#7a9a46').lerp(C('#8aa44c'), smooth(0.35, 0.7, n));
  // tierra apisonada del patio
  let w = smooth(-0.7, -1.3, x) * smooth(-1.2, -0.7, z) * (1 - smooth(5.0, 5.8, z));
  w = Math.max(w, smooth(8.7, 9.2, x) * smooth(-1.1, -0.7, z) * (1 - smooth(4.8, 5.6, z)));
  w = Math.max(w, (1 - smooth(0.25, 0.45, Math.abs(z - 5.15))) * smooth(-3.5, -2.5, x));
  w = Math.max(w, smooth(-0.75, -0.95, z) * (1 - smooth(MOAT[0] + 0.05, MOAT[0] - 0.1, z)));
  out.lerp(C('#a8926e'), w * smooth(0.2, 0.45, n2 * 0.7 + 0.3) * 0.9);
  // orilla del foso
  const m = smooth(MOAT[0] + 0.1, MOAT[0] - 0.12, z) * (1 - smooth(MOAT[1] + 0.12, MOAT[1] - 0.1, z));
  out.lerp(C('#5a4a38'), m);
  return out;
}

function paintTile(g, S, v, R) {
  const A = v < 2;
  g.fillStyle = A ? '#a89878' : '#7c7888'; g.fillRect(0, 0, S, S);
  // lajas irregulares (Voronoi pobre: piedras poligonales)
  const pts = [];
  const n = 4;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) pts.push([(i + 0.2 + R() * 0.6) * S / n, (j + 0.2 + R() * 0.6) * S / n]);
  const cols = A ? [[210, 192, 160], [200, 182, 150], [216, 200, 168]] : [[150, 146, 164], [140, 136, 156], [158, 154, 170]];
  for (const [px, py] of pts) {
    const c = cols[Math.floor(R() * 3)];
    g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    g.beginPath();
    const r = S / n * 0.64;
    for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283 + R() * 0.3, rr = r * (0.82 + R() * 0.2); g.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); }
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.14)'; g.beginPath(); g.ellipse(px - r * 0.2, py - r * 0.25, r * 0.5, r * 0.3, 0, 0, 7); g.fill();
    for (let i = 0; i < 40; i++) { g.fillStyle = R() < 0.5 ? 'rgba(80,60,40,0.18)' : 'rgba(255,255,255,0.2)'; g.fillRect(px + (R() - 0.5) * r, py + (R() - 0.5) * r, 2, 2); }
  }
  // musgo en las juntas
  for (let i = 0; i < 10; i++) blot(g, R() * S, R() * S, 10 + R() * 10, 'rgba(110,140,60,0.35)');
  bevel(g, S, 1.2, 'rgba(40,30,25,0.6)');
}

function bannerTex(a, b2, key) {
  return paintedTexture(key, 128, (g, S) => {
    g.fillStyle = a; g.fillRect(0, 0, S, S);
    g.fillStyle = b2; g.fillRect(0, S * 0.42, S, S * 0.16); g.fillRect(S * 0.42, 0, S * 0.16, S);
    g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(S * 0.5, S * 0.5, S * 0.14, 0, 7); g.fill();
  });
}
function castleSign() {
  return paintedTexture('gvz_cas_sign', 256, (g, S) => {
    g.fillStyle = '#e8d2a0'; g.fillRect(0, 0, S, S);
    g.strokeStyle = '#6a4424'; g.lineWidth = 12; g.strokeRect(6, 6, S - 12, S - 12);
    lettering(g, 'VISITAS', S / 2, S * 0.26, 46, '#2a2a2a');
    lettering(g, 'GUIADAS', S / 2, S * 0.44, 46, '#2a2a2a');
    lettering(g, 'SUSPENDIDAS', S / 2, S * 0.66, 30, '#c0322a');
    lettering(g, '(zombis)', S / 2, S * 0.84, 28, '#4a3a2a');
  });
}

function catapult(b, p, rot) {
  b.group(p, [0, rot, 0], 1, () => {
    for (const z of [-0.22, 0.22]) {
      b.add(geo.rbox(1.0, 0.08, 0.08, 0.02), 0x7a5634, [0, 0.12, z], 0, 1, 'wood');
      b.add(geo.rbox(0.08, 0.5, 0.08, 0.02), 0x7a5634, [0.1, 0.38, z], [0, 0, -0.25], 1, 'wood');
      for (const x of [-0.38, 0.38]) b.add(geo.cyl(12), 0x5a3a22, [x, 0.12, z * 1.25], [Math.PI / 2, 0, 0], [0.12, 0.05, 0.12], 'wood');
    }
    b.add(geo.rbox(0.08, 0.08, 0.5, 0.02), 0x7a5634, [0.18, 0.62, 0], 0, 1, 'wood');
    b.add(geo.rbox(0.08, 0.08, 0.44, 0.02), 0x7a5634, [-0.3, 0.16, 0], 0, 1, 'wood');
  });
}

export function buildCastillo() {
  const root = new THREE.Group(); root.name = 'campo_castillo';
  const anim = [], uTime = { value: 0 };
  const b = new Baker(), bags = [], grass = [], fl = [], halo = [], pools = [];
  const R = rng(808);

  terrain(root, height, color, { map: detailTexture('gvz_cas_detail', (g, S, RR) => {
    g.lineCap = 'round';
    for (let i = 0; i < 2400; i++) { const x = RR() * S, y = RR() * S; g.strokeStyle = RR() < 0.5 ? 'rgba(255,255,255,0.55)' : 'rgba(120,120,120,0.4)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (RR() - 0.5) * 3, y - 5 - RR() * 5); g.stroke(); }
  }) });
  tileBoard(root, {
    key: 'gvz_board_castillo_v1', variants: 4, paint: paintTile,
    variant: (c, r) => ((c + r) % 2 ? 2 : 0) + Math.floor(R() * 2),
    tint: (c, r, col) => col.multiplyScalar(0.94 + R() * 0.08),
  });
  boardSlab(b, 0x6a5a4a, 0x8a7a64);

  // ---- base: tienda de mando "medieval" + búnker de piedra
  tankPads(b, 0x9a7e58, 0x6e5636);
  const tip = bunker(b, { body: 0x9c9284, trim: 0x7a7064, door: 0x6a4a2a, doorIn: 0x7a5a36, hatch: 0x8a8070, light: 0xffb86a });
  // almenas sobre el búnker (piedra)
  for (let k = 0; k < 5; k++) b.add(geo.rbox(0.18, 0.16, 0.18, 0.03), 0xb0a696, [-2.0, 0.95, -0.05 + k * 0.52]);
  bags.push(...sandbagWall([[-3.55, 5.9], [-3.35, 2.9], [-3.5, -0.6]], 2, 8, (x, z) => height(x, z)));
  crate(b, [-1.8, 0, -0.15], 0.25, 1, 0x9c7a4a);
  ammoBox(b, [-1.95, 0, 0.42], 1.2);
  // armadura con casco moderno y radio de campaña sobre un barril (anacronismo)
  b.group([-1.75, 0, 2.7], [0, 0.6, 0], 1, () => {
    b.add(geo.cyl(8), 0x5a3a22, [0, 0.05, 0], 0, [0.12, 0.1, 0.12], 'wood');
    b.add(geo.rbox(0.24, 0.32, 0.16, 0.06), 0xc8ccd4, [0, 0.44, 0], 0, 1, 'metal');
    for (const sx of [-1, 1]) { b.add(geo.cyl(8), 0xb8bcc4, [sx * 0.07, 0.18, 0], 0, [0.04, 0.24, 0.04], 'metal'); b.add(geo.sph(10, 8), 0xb8bcc4, [sx * 0.17, 0.56, 0], 0, 0.06, 'metal'); }
    b.add(geo.sph(12, 10), 0xc8ccd4, [0, 0.7, 0], 0, [0.09, 0.1, 0.09], 'metal');
    b.add(geo.hemi(), 0x5f6e34, [0, 0.74, 0], 0, [0.12, 0.09, 0.12]);
    b.add(geo.cyl(6), 0x8a8a8a, [0.2, 0.45, 0.05], 0, [0.012, 0.9, 0.012], 'metal');
    b.add(geo.cone(6), 0xc8ccd4, [0.2, 0.93, 0.05], 0, [0.03, 0.1, 0.03], 'metal');
  });
  b.group([-2.3, 0, 3.9], [0, 0.3, 0], 1, () => {
    b.add(geo.cyl(14), 0x7a5634, [0, 0.22, 0], 0, [0.17, 0.44, 0.17], 'wood');
    for (const y of [0.08, 0.36]) b.add(geo.torus(0.12, 6, 18), 0x4a4a4a, [0, y, 0], [Math.PI / 2, 0, 0], [0.175, 0.175, 0.15]);
    b.add(geo.rbox(0.26, 0.14, 0.16, 0.02), 0x5a6a3a, [0, 0.52, 0]);
    b.add(geo.cyl(6), 0x2a2a2a, [-0.08, 0.75, 0], 0, [0.006, 0.35, 0.006]);
    b.add(geo.box(), 0x6fe86f, [0.05, 0.53, 0.082], 0, [0.08, 0.04, 0.01], 'glow', 1.4);
  });
  fl.push({ p: [-0.7, height(-0.7, -0.75) + 0.88, -0.75], s: 0.12 }, { p: [-0.65, height(-0.65, 4.85) + 0.88, 4.85], s: 0.12 });

  // ---- fondo: foso, muralla, torres
  for (let x = -6; x < 15; x += 0.55) b.add(geo.dode(), R() < 0.5 ? 0x8a8478 : 0x9a9488, [x, height(x, MOAT[0] - 0.05) - 0.05, MOAT[0] - 0.05], [R(), R() * 3, 0], [0.22, 0.12, 0.14]);
  // muralla almenada
  const wallY = height(0, WALL_Z);
  for (let x = -6; x < 15; x += 1.0) {
    const c = new THREE.Color(0xb4aa98).multiplyScalar(0.92 + R() * 0.12);
    b.add(geo.box(), c, [x + 0.5, wallY + 0.8, WALL_Z - 0.3], 0, [1.0, 1.6, 0.6], 'stone');
    for (let k = 0; k < 2; k++) b.add(geo.box(), c, [x + 0.25 + k * 0.5, wallY + 1.72, WALL_Z - 0.1], 0, [0.3, 0.24, 0.2], 'stone');
    // juntas de sillares
    for (let y = 0.25; y < 1.6; y += 0.32) b.add(geo.box(), 0x8a8274, [x + 0.5, wallY + y, WALL_Z + 0.005], 0, [1.0, 0.025, 0.01]);
    for (let y = 0.1; y < 1.5; y += 0.32) b.add(geo.box(), 0x8a8274, [x + 0.5 + ((y * 3.1) % 1 > 0.5 ? 0.25 : -0.2), wallY + y + 0.16, WALL_Z + 0.005], 0, [0.025, 0.3, 0.01]);
    if (R() < 0.3) b.add(geo.sph(8, 6), 0x6f8a3a, [x + R(), wallY + 0.1 + R() * 0.8, WALL_Z + 0.02], 0, [0.18, 0.12, 0.05]); // hiedra
  }
  // portón con rastrillo y puente levadizo bajado sobre el foso
  b.group([4.2, wallY, WALL_Z], 0, 1, () => {
    b.add(geo.box(), 0x2a2420, [0, 0.55, 0.01], 0, [0.9, 1.1, 0.02]);
    b.add(geo.cyl(16), 0x2a2420, [0, 1.1, 0.01], [Math.PI / 2, 0, 0], [0.45, 0.02, 0.45]);
    for (let k = 0; k < 6; k++) b.add(geo.box(), 0x4a4a4a, [-0.38 + k * 0.15, 0.85, 0.03], 0, [0.03, 0.7, 0.03], 'metal');
    for (let k = 0; k < 3; k++) b.add(geo.box(), 0x4a4a4a, [0, 0.6 + k * 0.25, 0.04], 0, [0.85, 0.03, 0.03], 'metal');
  });
  for (let k = 0; k < 7; k++) b.add(geo.rbox(0.9, 0.05, 0.14, 0.02), 0x8a6a42, [4.2, height(4.2, -1.2) + 0.04 - k * 0.02, MOAT[0] + 0.05 - k * 0.15], [0.12, 0, 0], 1, 'wood');
  for (const sx of [-1, 1]) b.add(geo.cyl(4), 0x3a3a3a, [4.2 + sx * 0.42, wallY + 0.55, WALL_Z + 0.45], [0.95, 0, 0], [0.01, 1.4, 0.01], 'thin');
  // torres redondas con techo cónico
  const towers = [[-3.6, 0.85], [0.8, 0.7], [7.8, 0.7], [11.8, 0.85]];
  for (const [tx, r] of towers) {
    const tz = WALL_Z - 0.35;
    b.add(geo.cyl(18), 0xc0b6a4, [tx, wallY + 1.3, tz], 0, [r, 2.6, r], 'stone');
    for (let k = 0; k < 8; k++) { const a = k * 0.785; b.add(geo.box(), 0xc0b6a4, [tx + Math.cos(a) * r * 0.92, wallY + 2.72, tz + Math.sin(a) * r * 0.92], [0, -a, 0], [0.2, 0.26, 0.2], 'stone'); }
    b.add(geo.cone(18), 0x3a5aa8, [tx, wallY + 3.35, tz], 0, [r * 1.12, 1.2, r * 1.12]);
    b.add(geo.box(), 0x2a2420, [tx, wallY + 1.6, tz + r * 0.98], 0, [0.12, 0.36, 0.02]);
    b.add(geo.cyl(6), 0x6a5a48, [tx, wallY + 4.2, tz], 0, [0.02, 0.6, 0.02]);
  }
  // antena parabólica y sacos en las almenas (anacronismo)
  b.group([9.8, wallY + 1.6, WALL_Z - 0.3], [0, 0.6, 0], 1, () => {
    b.add(geo.cyl(8), 0x55585e, [0, 0.15, 0], 0, [0.03, 0.3, 0.03]);
    b.add(geo.hemi(), 0xdedede, [0.04, 0.42, 0], [0, 0, -1.6], [0.3, 0.1, 0.3]);
  });
  bags.push(...sandbagWall([[-2.5, WALL_Z - 0.2], [-1.3, WALL_Z - 0.2]], 1, 30, () => wallY + 1.6));
  bags.push(...sandbagWall([[5.6, WALL_Z - 0.2], [6.8, WALL_Z - 0.2]], 1, 31, () => wallY + 1.6));
  // antorchas en la muralla
  for (const x of [-1.0, 2.6, 5.8, 9.4]) {
    b.add(geo.cyl(6), 0x3a2a1e, [x, wallY + 1.05, WALL_Z + 0.08], [0.5, 0, 0], [0.025, 0.3, 0.025]);
    fl.push({ p: [x, wallY + 1.2, WALL_Z + 0.16], s: 0.1 });
    halo.push({ p: [x, wallY + 1.3, WALL_Z + 0.18], color: '#ff9a3a', size: 0.6, flicker: 0.35 });
  }
  // colinas lejanas con pinos
  // ---- catapultas
  catapult(b, [10.9, height(10.9, -0.6), -0.7], -0.4);
  catapult(b, [-0.9, height(-0.9, 6.25), 6.25], 0.3);
  // piedras de catapulta apiladas
  for (let k = 0; k < 5; k++) b.add(geo.dode(), 0x8a8478, [11.7 + (k % 3) * 0.16, height(11.7, -0.3) + 0.08 + Math.floor(k / 3) * 0.13, -0.3 + (k % 2) * 0.1], [k, k, 0], 0.09);

  // ---- derecha y frente
  b.group([9.3, height(9.3, 5.0), 5.0], 0, 1, () => {
    b.add(geo.cyl(6), 0x7a5634, [0, 0.45, 0], 0, [0.03, 0.9, 0.03], 'wood');
  });
  // estandarte del frente, heno, barril, escudo y espada clavada
  for (const [x, z, s] of [[2.6, 6.2, 1], [6.9, 6.1, 0.8]]) b.group([x, height(x, z), z], [0, R(), 0], s, () => {
    b.add(geo.rbox(0.55, 0.32, 0.34, 0.1), 0xe0c060, [0, 0.16, 0]);
    for (let k = 0; k < 6; k++) b.add(geo.box(), 0xc8a848, [(R() - 0.5) * 0.5, 0.32, (R() - 0.5) * 0.3], [0, R() * 3, 0.3], [0.2, 0.01, 0.015]);
  });
  b.group([4.6, height(4.6, 5.85), 5.85], [0.3, 0.2, 0.1], 1, () => {
    b.add(geo.cyl(6), 0xc8ccd4, [0, 0.25, 0], 0, [0.02, 0.5, 0.008], 'metal');
    b.add(geo.box(), 0x6a4a2a, [0, 0.48, 0], 0, [0.16, 0.03, 0.03]);
    b.add(geo.sph(8, 6), 0xd8b040, [0, 0.56, 0], 0, 0.025);
  });
  b.group([8.4, height(8.4, 5.75) + 0.05, 5.75], [-1.3, 0, 0.2], 1, () => {
    b.add(geo.cyl(16), 0xd8402e, [0, 0, 0], 0, [0.2, 0.04, 0.2]);
    b.add(geo.cyl(16), 0xf2d23a, [0, 0.021, 0], 0, [0.08, 0.01, 0.08]);
  });
  bags.push(...sandbagWall([[0.6, 5.62], [2.0, 5.6]], 2, 41, (x, z) => height(x, z)));
  for (let i = 0; i < 400; i++) {
    const x = -4.6 + R() * 18.5, z = R() < 0.65 ? 5.7 + Math.pow(R(), 0.6) * 1.8 : -0.7 - R() * 0.55;
    grass.push([x, height(x, z) - 0.01, z, 0.55 + R() * 0.5, new THREE.Color().setHSL(0.22 + R() * 0.05, 0.55, 0.32 + R() * 0.1)]);
  }

  const baked = bake(b, root, {
    camo: ['#a49a88', '#8e8474', '#b4aa98', '#7a7062'],
    outlined: ['plain', 'wood', 'camo', 'metal', 'stone'],
    extra: { stone: toon(0xffffff, { rim: 0xffd8b0, rimStrength: 0.25 }) },
  });
  bagsMesh(root, bags);
  tufts(root, uTime, grass, { key: 'wind_cas' });
  flames(root, anim, fl);
  for (const p of fl.slice(0, 2)) { halo.push({ p: [p.p[0], p.p[1] + 0.1, p.p[2]], color: '#ff9a3a', size: 0.6, flicker: 0.35 }); pools.push({ p: [p.p[0], p.p[2]], r: 0.9, color: '#5a3010', flicker: 0.3 }); }
  for (const [x, z] of [[-0.7, -0.75], [-0.65, 4.85]]) {
    const p = new THREE.Mesh(geo.cyl(6), toon(0x5a3a22)); p.scale.set(0.025, 0.8, 0.025); p.position.set(x, height(x, z) + 0.4, z); outline(p); root.add(p);
  }
  lightPools(root, anim, pools, height);

  // ---- agua del foso (franja animada)
  {
    const tex = paintedTexture('gvz_cas_moat', 128, (g, S) => {
      g.fillStyle = '#3f7a8a'; g.fillRect(0, 0, S, S);
      g.strokeStyle = 'rgba(200,240,240,0.45)'; g.lineWidth = 2.5; const RR = rng(4);
      for (let i = 0; i < 14; i++) { const x = RR() * S, y = RR() * S; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y - 4, x + 18, y); g.stroke(); }
    }, { repeat: true });
    tex.repeat.set(12, 0.4);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(22, MOAT[0] - MOAT[1] + 0.1), toon(0xffffff, { map: tex, emissive: 0x0a2228, rim: 0xffffff, rimStrength: 0.2 }));
    w.rotation.x = -Math.PI / 2; w.position.set(4.5, -0.22, (MOAT[0] + MOAT[1]) / 2); w.receiveShadow = true; w.userData.noOutline = true; root.add(w);
    anim.push((dt, t) => { tex.offset.x = t * 0.05; });
  }
  // ---- estandartes en las torres
  const flagTex = [bannerTex('#d8402e', '#f2e6c8', 'gvz_ban_r'), bannerTex('#2f5fb0', '#f2e6c8', 'gvz_ban_b')];
  towers.forEach(([tx], i) => {
    const f = makeFlag(flagTex[i % 2], 0.55, 0.32, 10, 3);
    f.mesh.position.set(tx + 0.02, wallY + 4.3, WALL_Z - 0.35); f.mesh.rotation.y = -0.3; root.add(f.mesh);
    anim.push((dt, t) => f.upd(t + i, 1.2, 6));
  });
  // brazo de catapulta (con una gallina de goma en la cuchara) que se balancea
  {
    const arm = new THREE.Group(); arm.position.set(10.9, height(10.9, -0.6) + 0.62, -0.7); arm.rotation.y = -0.4; root.add(arm);
    const inner = new THREE.Group(); arm.add(inner);
    const beam = new THREE.Mesh(geo.rbox(0.9, 0.06, 0.06, 0.02), toon(0x8a6640)); beam.position.x = -0.3; inner.add(beam);
    const cup = new THREE.Mesh(geo.hemi(), toon(0x6a4a2a, { side: THREE.DoubleSide })); cup.rotation.x = Math.PI; cup.scale.set(0.12, 0.08, 0.12); cup.position.set(-0.72, 0.05, 0); inner.add(cup);
    const ball = new THREE.Mesh(geo.dode(), toon(0x8a8478)); ball.scale.setScalar(0.09); ball.position.set(-0.72, 0.1, 0); inner.add(ball);
    outline(arm);
    anim.push((dt, t) => { inner.rotation.z = -0.55 + Math.sin(t * 0.8) * 0.05; });
  }
  signBoard(root, castleSign(), 0.42, 0.42, [9.3, height(9.3, 5.0) + 0.68, 5.04], [0, -0.25, 0.04], 0x6a5240);
  {
    const tipM = new THREE.Mesh(geo.sph(10, 8), glow(0xff4a3a, 3)); tipM.scale.setScalar(0.045); tipM.position.set(...tip); root.add(tipM);
    anim.push((dt, t) => { tipM.visible = (t % 1.2) < 0.6; });
    const f = makeFlag(flagTexture(), 0.42, 0.28); f.mesh.position.set(-2.8, 2.25, 0.4); f.mesh.rotation.y = -0.5; root.add(f.mesh);
    anim.push((dt, t) => f.upd(t, 1, 6));
  }
  halos(root, anim, halo);
  smoke(root, anim, [{ p: [-8, 3, -10], n: 6, life: 8, rise: 5, size: 0.7, col: '#8a8078', drift: 1.5 }]);
  skyDome(root, 'gvz_sky_cas', [[0, '#5a6ab8'], [0.3, '#b08ab8'], [0.45, '#f0a878'], [0.5, '#ffd0a0'], [0.55, '#b89a78'], [1, '#8a7a60']]);
  return finish(root, anim, uTime, new THREE.Fog(0xd8a080, 14, 42));
}

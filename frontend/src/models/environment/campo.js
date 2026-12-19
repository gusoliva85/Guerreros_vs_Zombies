// Campo de batalla "Trinchera de día".
// Grilla jugable 9×5 (x 0..8, z 0..4, y=0) limpia y legible; base del jugador a la izquierda,
// trinchera + colinas + ciudad en ruinas al fondo, camino de los zombis a la derecha y franja de
// primer plano delante. Props estáticos horneados en pocas mallas (vertex colors) + InstancedMesh.
import * as THREE from 'three';
import { toon, glow, outline, camoTexture, paintedTexture } from '../../core/toon.js';
import { Baker, instanced, instancedOutline, windify, rng, fbm, smooth, mat4 } from './lib.js';
import { boardTexture, groundDetail, burlapTexture, woodTexture, skyTexture, flagTexture, stripeTexture } from './texturas.js';
import { TEMAS } from './temas/index.js';
import { geo, sandbagGeometry, sandbagWall, crate, ammoBox, drum, tire, post, treeParts, pineParts } from './props.js';

// ---------------------------------------------------------------- terreno
const CRATERS = [[10.05, 1.5, 0.5], [11.4, -0.15, 0.6], [9.45, 3.5, 0.3], [2.0, 6.3, 0.42], [12.2, 3.2, 0.7], [-4.2, 4.6, 0.45], [6.9, 6.55, 0.35]];

function height(x, z) {
  const dx = Math.max(-0.62 - x, 0, x - 8.62), dz = Math.max(-0.62 - z, 0, z - 4.62);
  const d = Math.hypot(dx, dz);
  let h = -0.035 + (fbm(x * 0.5 + 3, z * 0.5) - 0.5) * 0.16 * smooth(0.25, 2.2, d);
  // trinchera detrás del parapeto
  const span = smooth(-9, -6, x) * (1 - smooth(13, 15, x));
  const tr = smooth(-1.1, -1.3, z) * (1 - smooth(-1.95, -2.15, z)) * span;
  h -= 0.5 * tr;
  // terraplén bajo los sacos
  h += 0.05 * smooth(-0.6, -0.75, z) * (1 - smooth(-1.0, -1.12, z)) * span;
  // colinas
  const back = smooth(-2.25, -5.5, z);
  h += back * (0.55 + fbm(x * 0.22, z * 0.3) * 1.1);
  h += smooth(-7, -22, z) * (0.6 + fbm(x * 0.07 + 7, z * 0.09) * 2.6);
  // ligera subida en primer plano
  h += smooth(5.4, 8.5, z) * 0.22;
  for (const [cx, cz, r] of CRATERS) {
    const dd = Math.hypot(x - cx, z - cz) / r;
    if (dd < 1) h += -0.16 + 0.23 * dd * dd * dd;
    else if (dd < 1.7) h += 0.07 * (1 - smooth(1, 1.7, dd));
  }
  return h;
}

const C = (h) => new THREE.Color(h);
const PAL = {
  g1: C('#3f6c27'), g2: C('#748a32'), gFar: C('#7fa860'), gHill: C('#55883a'),
  dirt: C('#9c7a4e'), dirt2: C('#7d5f3c'), mud: C('#4e3826'), road: C('#a5804f'), rut: C('#6e5236'),
};
function groundColor(x, z, out) {
  const n = fbm(x * 0.35 + 11, z * 0.35 - 4);
  const n2 = fbm(x * 1.3, z * 1.3);
  out.copy(PAL.g1).lerp(PAL.g2, smooth(0.3, 0.75, n));
  out.lerp(PAL.gHill, smooth(-2.4, -4, z) * 0.6);
  out.lerp(PAL.gFar, smooth(-6, -20, z) * 0.7);
  const mead = smooth(0.55, 0.7, fbm(x * 0.18 - 5, z * 0.22 + 9)) * smooth(-2.6, -4, z);
  out.lerp(C('#a6a64a'), mead * 0.55);
  const dk = smooth(0.58, 0.72, fbm(x * 0.3 + 20, z * 0.3)) * smooth(-2.6, -4, z);
  out.lerp(C('#2f5a22'), dk * 0.5);
  // base del jugador: tierra apisonada
  let wb = smooth(-0.7, -1.4, x) * smooth(-1.3, -0.7, z) * (1 - smooth(5.0, 6.0, z));
  wb *= smooth(0.25, 0.55, n2 * 0.6 + 0.4 - smooth(-3.2, -4.5, x) * 0.5);
  // carriles de los mini-tanques
  for (let r = 0; r < 5; r++) {
    const lane = (1 - smooth(0.26, 0.4, Math.abs(z - r))) * smooth(-1.75, -1.45, x) * (1 - smooth(-0.62, -0.55, x));
    wb = Math.max(wb, lane);
  }
  out.lerp(PAL.dirt, wb * 0.92);
  // camino de los zombis
  let wr = smooth(8.7, 9.15, x) * smooth(-1.2, -0.7, z) * (1 - smooth(4.7, 5.4, z));
  wr = Math.max(wr, smooth(9.6, 10.3, x) * smooth(-1.6, -1.0, z) * (1 - smooth(5.8, 6.8, z)));
  wr *= smooth(0.2, 0.45, n2 * 0.7 + 0.3) ;
  out.lerp(PAL.road, wr * 0.95);
  const rut = Math.max(1 - smooth(0.03, 0.07, Math.abs(z - 0.78 - Math.sin(x * 0.6) * 0.05)), 1 - smooth(0.03, 0.07, Math.abs(z - 1.22 - Math.sin(x * 0.6) * 0.05)),
    1 - smooth(0.03, 0.07, Math.abs(z - 3.2 + Math.sin(x * 0.5) * 0.06)), 1 - smooth(0.03, 0.07, Math.abs(z - 3.64 + Math.sin(x * 0.5) * 0.06)));
  out.lerp(PAL.rut, rut * wr * 0.6);
  // camino de suministros delante del tablero (base → camino de los zombis)
  const pz = 5.08 + Math.sin(x * 0.45) * 0.08;
  let wp = (1 - smooth(0.22, 0.4, Math.abs(z - pz))) * smooth(-3.5, -2.5, x);
  wp *= smooth(0.15, 0.4, n2 * 0.8 + 0.25);
  out.lerp(PAL.road, wp * 0.85);
  const prut = Math.max(1 - smooth(0.02, 0.05, Math.abs(z - pz + 0.12)), 1 - smooth(0.02, 0.05, Math.abs(z - pz - 0.12)));
  out.lerp(PAL.rut, prut * wp * 0.5);
  // trinchera y terraplén
  const span = smooth(-9, -6, x) * (1 - smooth(13, 15, x));
  const tr = smooth(-0.95, -1.2, z) * (1 - smooth(-2.05, -2.35, z)) * span;
  out.lerp(PAL.dirt2, tr * 0.9);
  out.lerp(PAL.mud, smooth(-1.25, -1.4, z) * (1 - smooth(-1.85, -2.0, z)) * span);
  // cráteres
  for (const [cx, cz, r] of CRATERS) {
    const dd = Math.hypot(x - cx, z - cz) / r;
    out.lerp(PAL.dirt2, 1 - smooth(1.1, 1.6, dd));
    out.lerp(PAL.mud, 1 - smooth(0.35, 0.85, dd));
  }
  // oclusión alrededor del tablero (lo enmarca)
  const dx = Math.max(-0.58 - x, 0, x - 8.58), dz = Math.max(-0.58 - z, 0, z - 4.58);
  const d = Math.hypot(dx, dz);
  out.multiplyScalar(0.72 + 0.28 * smooth(0.0, 0.45, d));
  return out;
}

function buildTerrain(root) {
  const W = 84, D = 64, sx = 252, sz = 192;
  const g = new THREE.PlaneGeometry(W, D, sx, sz);
  g.rotateX(-Math.PI / 2);
  g.translate(4, 0, -10);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3), c = new THREE.Color();
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, height(x, z));
    groundColor(x, z, c);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    uv.setXY(i, x / 1.6, -z / 1.6);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = toon(0xffffff, { map: groundDetail(), rimStrength: 0 });
  m.vertexColors = true;
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true;
  mesh.name = 'terreno';
  root.add(mesh);
}

// ---------------------------------------------------------------- tablero
function buildBoard(root, b) {
  // losa (el canto se lee como corte de tierra)
  b.add(geo.rbox(9.14, 0.2, 5.14, 0.05, 2), 0x6e5232, [4, -0.1, 2]);
  b.add(geo.rbox(9.24, 0.06, 5.24, 0.03, 2), 0x4f8a2c, [4, -0.07, 2]);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), toon(0xffffff, { map: boardTexture(), rimStrength: 0 }));
  top.rotation.x = -Math.PI / 2;
  top.position.set(4, 0.002, 2);
  top.receiveShadow = true;
  top.name = 'tablero';
  root.add(top);
}

// ---------------------------------------------------------------- base del jugador (izquierda)
function buildBase(b, bags, anim, parts) {
  const R = rng(21);
  // rampas de tierra de los mini-tanques (x = -0.95)
  for (let r = 0; r < 5; r++) {
    b.group([-0.98, 0, r], 0, 1, () => {
      b.add(geo.sph(20, 8), 0x8f6e44, [0.02, -0.03, 0], 0, [0.52, 0.06, 0.38], 'soft');
      for (const zz of [-0.17, 0.17]) for (let k = 0; k < 6; k++) b.add(geo.box(), 0x6b4f30, [-0.34 + k * 0.13, 0.018, zz], 0, [0.07, 0.012, 0.1], 'soft');
    });
  }
  // búnker
  b.group([-2.45, 0, 1.0], 0, 1, () => {
    b.add(geo.rbox(1.1, 0.78, 2.5, 0.22, 3), 0xffffff, [0, 0.36, 0], 0, 1, 'camo');
    b.add(geo.rbox(1.28, 0.14, 2.7, 0.06, 2), 0x8e8a70, [0, 0.8, 0]);
    // tronera con luz cálida
    b.add(geo.rbox(0.08, 0.16, 1.5, 0.04), 0x2a2522, [0.55, 0.52, -0.1]);
    b.add(geo.box(), 0xffc86a, [0.54, 0.5, -0.1], 0, [0.03, 0.06, 1.3], 'glow', 1.6);
    b.add(geo.rbox(0.12, 0.05, 1.7, 0.02), 0x77735c, [0.6, 0.42, -0.1]);
    // puerta frontal (+z)
    b.add(geo.rbox(0.56, 0.66, 0.08, 0.03), 0x52602f, [0.1, 0.33, 1.25]);
    b.add(geo.rbox(0.46, 0.56, 0.05, 0.03), 0x667a3a, [0.1, 0.32, 1.28]);
    b.add(geo.sph(10, 8), 0xd8b040, [0.28, 0.32, 1.32], 0, 0.035);
    b.add(geo.rbox(0.62, 0.16, 0.04, 0.02), 0x3a3a3a, [0.1, 0.72, 1.29]);
    // escalones
    b.add(geo.rbox(0.62, 0.06, 0.22, 0.02), 0x9a9680, [0.1, 0.03, 1.38]);
    // antena
    b.add(geo.cyl(8), 0x55585e, [-0.35, 1.6, -0.6], 0, [0.025, 1.6, 0.025]);
    b.add(geo.cyl(8), 0x6a6e75, [-0.35, 0.95, -0.6], 0, [0.07, 0.15, 0.07]);
    for (const y of [1.35, 1.75, 2.1]) b.add(geo.box(), 0x55585e, [-0.35, y, -0.6], 0, [0.3 - (y - 1.3) * 0.15, 0.02, 0.02]);
    // parabólica
    b.group([0.3, 0.88, -0.85], [0, 0.7, 0], 1, () => {
      b.add(geo.cyl(8), 0x55585e, [0, 0.08, 0], 0, [0.03, 0.16, 0.03]);
      b.add(geo.hemi(), 0xdedede, [0.02, 0.26, 0], [0, 0, -1.9], [0.2, 0.08, 0.2]);
      b.add(geo.cyl(6), 0x55585e, [0.14, 0.3, 0], [0, 0, -0.3], [0.01, 0.18, 0.01]);
    });
    // escotilla del techo, paneles solares (toque futurista) y red de camuflaje
    b.add(geo.cyl(18), 0x6d7a45, [-0.1, 0.9, 0.55], 0, [0.2, 0.06, 0.2]);
    b.add(geo.torus(0.25, 6, 16), 0x55585e, [-0.1, 0.94, 0.55], [Math.PI / 2, 0, 0], 0.17);
    for (const [pz, a] of [[-0.35, 0], [0.05, 0]]) b.group([-0.1, 0.95, pz], [0, 0, 0.35], 1, () => {
      b.add(geo.rbox(0.5, 0.025, 0.34, 0.01), 0x3a3f4a, [0, 0, 0]);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) b.add(geo.box(), 0x3c7dff, [-0.18 + i * 0.12, 0.014, -0.1 + j * 0.1], 0, [0.1, 0.006, 0.085], 'glow', 0.55);
      b.add(geo.cyl(6), 0x55585e, [0.18, -0.06, 0], 0, [0.015, 0.12, 0.015]);
    });
    for (const [x, z, sx, sz, r] of [[0.15, 1.0, 0.5, 0.35, 0.3], [-0.25, 0.95, 0.35, 0.28, -0.5]]) b.add(geo.sph(12, 6), 0x55682e, [x, 0.875, z], [0, r, 0], [sx, 0.04, sz]);
    // periscopio
    b.add(geo.rbox(0.1, 0.35, 0.1, 0.03), 0x4f5a30, [0.35, 1.05, 0.5]);
    b.add(geo.rbox(0.1, 0.08, 0.18, 0.03), 0x4f5a30, [0.35, 1.2, 0.56]);
    b.add(geo.box(), 0x9fe8ff, [0.35, 1.2, 0.655], 0, [0.06, 0.04, 0.01], 'glow', 1.2);
  });
  // sacos sobre el techo
  bags.push(...sandbagWall([[-3.0, -0.22], [-1.9, -0.22], [-1.9, 2.22], [-3.0, 2.22], [-3.0, -0.22]], 1, 5, () => 0.87));
  // muro de sacos a la izquierda del búnker y detrás
  bags.push(...sandbagWall([[-3.55, 5.9], [-3.35, 2.9], [-3.5, -0.6]], 3, 8));
  // cajas de suministros
  crate(b, [-1.8, 0, -0.15], 0.25, 1, 0x9c7a4a);
  crate(b, [-1.78, 0.3, -0.12], -0.15, 0.85, 0xa8844f, 0x8a3a2a);
  ammoBox(b, [-1.95, 0, 0.42], 1.2);
  crate(b, [-2.95, 0, 2.75], 0.5, 1.0, 0x96744a);
  ammoBox(b, [-2.5, 0, 2.6], -0.3);
  // bidones de agua/gasolina
  for (const [x, z, c] of [[-1.72, 2.55, 0x4f6a2c], [-1.62, 2.75, 0x4f6a2c]]) {
    b.group([x, 0, z], [0, 0.4, 0], 1, () => {
      b.add(geo.rbox(0.18, 0.26, 0.09, 0.025), c, [0, 0.13, 0]);
      b.add(geo.rbox(0.1, 0.04, 0.03, 0.01), 0x2f3a1a, [0.02, 0.28, 0]);
    });
  }
  // cocina de campaña
  b.group([-1.92, 0, 3.55], [0, 0.25, 0], 1, () => {
    b.add(geo.rbox(0.42, 0.3, 0.34, 0.05), 0x4b5058, [0, 0.15, 0]);
    b.add(geo.rbox(0.2, 0.12, 0.02, 0.03), 0x1e1a18, [0, 0.12, 0.17]);
    b.add(geo.box(), 0xff8a2a, [0, 0.11, 0.17], 0, [0.16, 0.08, 0.02], 'glow', 2.2);
    b.add(geo.cyl(18), 0xb9bcc2, [0, 0.42, 0], 0, [0.2, 0.22, 0.2]);
    b.add(geo.torus(0.2, 6, 20), 0x9a9da3, [0, 0.53, 0], [Math.PI / 2, 0, 0], [0.2, 0.2, 0.2]);
    b.add(geo.cyl(18), 0xd8752a, [0, 0.515, 0], 0, [0.185, 0.01, 0.185]);
    for (const [ax, az] of [[0.05, 0.03], [-0.07, -0.04], [0.02, -0.08]]) b.add(geo.sph(8, 6), 0xe9b04a, [ax, 0.525, az], 0, 0.03);
    // cucharón
    b.add(geo.cyl(6), 0x8a8d93, [0.1, 0.6, -0.02], [0, 0, -0.5], [0.012, 0.3, 0.012]);
    // chimenea
    b.add(geo.cyl(10), 0x3c4046, [-0.16, 0.6, -0.12], 0, [0.04, 0.6, 0.04]);
    b.add(geo.cyl(10), 0x2b2e33, [-0.16, 0.92, -0.12], 0, [0.06, 0.05, 0.06]);
    // mesa con pan
    b.add(geo.rbox(0.36, 0.04, 0.26, 0.01), 0x9b7446, [0.0, 0.3, -0.42], 0, 1, 'wood');
    for (const lx of [-0.15, 0.15]) for (const lz of [-0.1, 0.1]) b.add(geo.cyl(6), 0x6f5130, [lx, 0.14, -0.42 + lz], 0, [0.015, 0.28, 0.015]);
    b.add(geo.capsule ? geo.box() : geo.box(), 0xd99a4a, [0.06, 0.36, -0.42], [0, 0.4, 0], [0.16, 0.07, 0.08]);
    b.add(geo.sph(10, 8), 0xe2a85a, [-0.08, 0.35, -0.4], 0, [0.06, 0.04, 0.06]);
  });
  // toldo de rayas sobre la cocina
  b.group([-1.97, 0, 3.5], [0, 0.25, 0], 1, () => {
    for (const [px, pz] of [[0.38, 0.4], [0.38, -0.6], [-0.4, 0.4], [-0.4, -0.6]]) b.add(geo.cyl(6), 0x6d5434, [px, 0.5, pz], 0, [0.02, 1.0 + (px > 0 ? 0.1 : -0.1), 0.02]);
  });
  // estanteria de latas junto a la cocina
  b.group([-2.95, 0, 4.4], [0, 0.4, 0], 1, () => {
    for (let i = 0; i < 6; i++) b.add(geo.cyl(10), [0xc9c2a0, 0xb84a2a, 0x5d7a35][i % 3], [(i % 3) * 0.1 - 0.1, 0.05 + Math.floor(i / 3) * 0.1, 0], 0, [0.045, 0.09, 0.045]);
  });
  parts.awning = { pos: [-1.97, 0, 3.5], rot: 0.25 };
}

// ---------------------------------------------------------------- fondo (trinchera, colinas, ciudad)
let _tent = null;
function tentGeo() {
  if (_tent) return _tent;
  const g = new THREE.CylinderGeometry(1, 1, 1, 3);
  g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); g.translate(0, 0.5, 0);
  return (_tent = g);
}
function helixCurve(x0, x1, y, z, r, pitch) {
  return new (class extends THREE.Curve {
    getPoint(t, o = new THREE.Vector3()) {
      const x = x0 + (x1 - x0) * t, a = (x - x0) / pitch * Math.PI * 2;
      return o.set(x + Math.sin(a) * r * 0.35, y + Math.cos(a) * r, z + Math.sin(a) * r);
    }
  })();
}

function buildBack(b, bags, trees, anim, root) {
  const R = rng(33);
  // parapeto principal
  const pts = [];
  for (let x = -4.3; x <= 12.6; x += 1.4) pts.push([x, -0.86 + Math.sin(x * 1.7) * 0.035]);
  bags.push(...sandbagWall(pts, 3, 12, (x, z) => height(x, z) - 0.02, { skip: (L, k, n) => L === 2 && R() < 0.25 }));
  // segunda línea al otro lado de la trinchera
  const pts2 = [];
  for (let x = -5; x <= 13; x += 1.5) pts2.push([x, -2.35 + Math.sin(x) * 0.05]);
  bags.push(...sandbagWall(pts2, 2, 13, (x, z) => height(x, z) - 0.03));
  // revestimiento de tablones de la trinchera (cara visible) y pasarela
  for (let x = -6; x < 13.5; x += 0.9) {
    b.add(geo.rbox(0.88, 0.5, 0.05, 0.015), 0x9c7a4c, [x + 0.45, -0.3, -2.02], [0.18, 0, 0], 1, 'wood');
    b.add(geo.cyl(6), 0x6d5132, [x, -0.25, -2.0], 0, [0.025, 0.6, 0.025]);
    b.add(geo.rbox(0.88, 0.03, 0.4, 0.01), 0x8a6a42, [x + 0.45, -0.5, -1.62], 0, 1, 'wood');
  }
  // alambre de espino (bobinas) sobre el parapeto
  const wireMat = toon(0x4a4a52, { rimStrength: 0.4 });
  for (const [a, c] of [[-0.3, 2.9], [4.2, 7.7], [9.1, 11.8]]) {
    const tube = new THREE.TubeGeometry(helixCurve(a, c, 0.5, -0.88, 0.13, 0.16), Math.round((c - a) * 60), 0.008, 4, false);
    const m = new THREE.Mesh(tube, wireMat); m.userData.noOutline = true; m.castShadow = true;
    root.add(m);
    // púas
    for (let x = a + 0.08; x < c; x += 0.16) {
      const pt = helixCurve(a, c, 0.5, -0.88, 0.13, 0.16).getPoint((x - a) / (c - a));
      b.add(geo.box(), 0x3a3a40, [pt.x, pt.y, pt.z], [R() * 3, R() * 3, R() * 3], [0.05, 0.008, 0.008], 'thin');
    }
    // caballetes en los extremos
    for (const x of [a, c]) {
      b.group([x, height(x, -0.88) + 0.33, -0.88], 0, 1, () => {
        b.add(geo.cyl(6), 0x7a5a36, [0, 0.1, 0], [0.6, 0, 0], [0.025, 0.75, 0.025]);
        b.add(geo.cyl(6), 0x7a5a36, [0, 0.1, 0], [-0.6, 0, 0], [0.025, 0.75, 0.025]);
      });
    }
  }
  // cascos asomando de la trinchera (humor) y periscopio
  for (const [x, rz] of [[1.6, 0.2], [5.8, -0.25], [8.4, 0.1]]) {
    b.group([x, -0.12, -1.6], [0, 0, rz], 1, () => {
      b.add(geo.hemi(), 0x5f6e34, [0, 0, 0], 0, [0.17, 0.13, 0.17]);
      b.add(geo.cyl(16), 0x52602c, [0, 0, 0], 0, [0.2, 0.015, 0.2]);
    });
  }
  b.group([3.6, -0.3, -1.65], 0, 1, () => {
    b.add(geo.rbox(0.07, 0.9, 0.07, 0.02), 0x4f5a30, [0, 0.45, 0]);
    b.add(geo.rbox(0.07, 0.08, 0.16, 0.02), 0x4f5a30, [0, 0.9, 0.05]);
    b.add(geo.box(), 0x9fe8ff, [0, 0.9, 0.135], 0, [0.05, 0.04, 0.01], 'glow', 1.4);
  });
  // tiendas de campaña en la colina
  for (const [x, z, r] of [[1.3, -3.6, 1.2], [2.5, -3.9, 1.9], [7.2, -3.7, 1.35]]) {
    const y = height(x, z);
    b.group([x, y, z], [0, r, 0], 1, () => {
      b.add(tentGeo(), 0x6e7e3c, [0, 0, 0], 0, [0.95, 0.3, 0.62]);
      b.add(geo.box(), 0x2f3520, [0.48, 0.13, 0], 0, [0.01, 0.2, 0.2]);
      b.add(geo.cyl(6), 0x6d5132, [0, 0.45, 0], [0, 0, Math.PI / 2], [0.02, 1.05, 0.02]);
    });
  }
  // árboles en las colinas
  const RT = rng(77);
  const treeSpots = [];
  for (let i = 0; i < 70; i++) {
    const x = -10 + RT() * 26, z = -3.2 - RT() * 12;
    if (Math.abs(x - 10.8) < 1.2 && z > -4.5) continue;
    if (Math.abs(x + 3.2) < 1.1 && z > -4.3) continue;
    treeSpots.push([x, z]);
  }
  for (const [x, z] of [[-1.2, -3.0], [4.6, -3.1], [9.0, -3.0], [12.8, -2.8], [-5.4, -2.0], [-5.6, 1.6], [-5.2, 4.4], [13.8, 1.0], [14.2, 4.2]]) treeSpots.push([x, z]);
  for (const [x, z] of treeSpots) {
    const y = height(x, z) - 0.05, s = 0.9 + RT() * 0.7;
    if (RT() < 0.45) { const p = pineParts(x, y, z, s * 1.15); trees.trunks.push(p.trunk); trees.cones.push(...p.cones); }
    else { const p = treeParts(x, y, z, s, RT); trees.trunks.push(p.trunk); trees.crowns.push(...p.crowns); }
  }
  // torre de radar (derecha, al fondo)
  const rx = 10.8, rz = -3.4, ry = height(rx, rz);
  b.group([rx, ry, rz], 0, 1, () => {
    const H = 2.3;
    for (const [lx, lz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const top = [lx * 0.1, H, lz * 0.1], bot = [lx * 0.42, 0, lz * 0.42];
      const mid = [(top[0] + bot[0]) / 2, H / 2, (top[2] + bot[2]) / 2];
      const len = Math.hypot(top[0] - bot[0], H, top[2] - bot[2]);
      b.add(geo.cyl(6), 0x9aa2ad, mid, [lz * Math.atan2(0.32, H) * -1, 0, lx * Math.atan2(0.32, H)], [0.035, len, 0.035]);
    }
    for (let k = 0; k < 5; k++) {
      const y = 0.25 + k * 0.45, w = 0.42 - (0.32 * y) / H;
      for (const [a, sx, sz] of [[0, 1, 0], [Math.PI / 2, 0, 1]]) for (const sgn of [-1, 1]) {
        b.add(geo.box(), 0x8a929d, [sz * sgn * w, y, sx * sgn * w], [0, a, 0], [w * 2, 0.025, 0.025]);
      }
    }
    b.add(geo.rbox(0.36, 0.2, 0.36, 0.05), 0xd9dde2, [0, H + 0.08, 0]);
    b.add(geo.box(), 0x6fe8ff, [0, H + 0.08, 0.181], 0, [0.25, 0.04, 0.01], 'glow', 2);
  });
  parts.radar = { pos: [rx, ry + 2.45, rz] };
  // holo-antena futurista (izquierda, al fondo)
  const hx = -3.2, hz = -3.1, hy = height(hx, hz);
  b.group([hx, hy, hz], 0, 1, () => {
    b.add(geo.rbox(0.7, 0.18, 0.7, 0.07), 0xdfe4ea, [0, 0.09, 0]);
    b.add(geo.cyl(16), 0xeef2f6, [0, 1.0, 0], 0, [0.09, 1.8, 0.09]);
    b.add(geo.cyl(16), 0xc9d0d8, [0, 0.35, 0], 0, [0.2, 0.5, 0.2]);
    b.add(geo.cone(16), 0xeef2f6, [0, 2.05, 0], 0, [0.07, 0.3, 0.07]);
    b.add(geo.cyl(16), 0x7ff0ff, [0, 0.62, 0], 0, [0.205, 0.04, 0.205], 'glow', 2.2);
    b.add(geo.cyl(16), 0x7ff0ff, [0, 1.92, 0], 0, [0.095, 0.03, 0.095], 'glow', 2.2);
  });
  parts.holo = { pos: [hx, hy, hz] };
  // ciudad en ruinas lejana (silueta azulada, edificios mordidos e inclinados)
  const RC = rng(99);
  for (let i = 0; i < 24; i++) {
    const x = -28 + i * 2.6 + RC() * 1.2, z = -30 - RC() * 8, w = 1.4 + RC() * 1.6, h = 2.0 + RC() * 4.5, d = 1.5 + RC() * 1.5;
    const y = height(x, z) - 0.5;
    const tone = new THREE.Color(0x6f7d92).lerp(new THREE.Color(0x8592a6), RC());
    const lean = RC() < 0.25 ? (RC() - 0.5) * 0.25 : 0;
    b.group([x, y, z], [0, (RC() - 0.5) * 0.3, lean], 1, () => {
      b.add(geo.box(), tone, [0, h / 2, 0], 0, [w, h, d], 'far');
      // corona rota: escalones irregulares
      const n = 2 + Math.floor(RC() * 3);
      for (let k = 0; k < n; k++) {
        const bw = w / n, bh = RC() * 1.4;
        if (bh < 0.25) continue;
        b.add(geo.box(), tone, [-w / 2 + bw * (k + 0.5), h + bh / 2, 0], [0, 0, (RC() - 0.5) * 0.5], [bw * 0.95, bh, d * 0.95], 'far');
      }
      // ventanas (pocas) y boquetes
      for (let fy = 0.7; fy < h - 0.4; fy += 0.85) for (let fx = -w / 2 + 0.35; fx < w / 2 - 0.2; fx += 0.5) {
        if (RC() < 0.4) continue;
        b.add(geo.box(), 0x4c566a, [fx, fy, d / 2 + 0.01], 0, [0.22, 0.38, 0.02], 'far');
      }
      if (RC() < 0.5) b.add(geo.sph(8, 6), 0x3e4658, [(RC() - 0.5) * w * 0.6, h * (0.4 + RC() * 0.4), d / 2], 0, [0.5, 0.4, 0.05], 'far');
    });
  }
  // aguja futurista en la ciudad (con brillo)
  b.group([-6, height(-6, -33) - 0.5, -33], 0, 1, () => {
    b.add(geo.cyl(10), 0x7d8ba0, [0, 6, 0], 0, [0.35, 12, 0.35], 'far');
    b.add(geo.torus(0.12, 6, 24), 0x7d8ba0, [0, 9.5, 0], [Math.PI / 2, 0, 0], 1.6, 'far');
    b.add(geo.sph(12, 8), 0x8ff6ff, [0, 12.3, 0], 0, 0.45, 'glow', 2.5);
  });
  b.group([17, height(17, -34) - 0.5, -34], 0, 1, () => {
    b.add(geo.cone(4), 0x7a879b, [0, 5, 0], 0, [1.2, 10, 1.2], 'far');
    b.add(geo.sph(12, 8), 0xff6a5a, [0, 10.1, 0], 0, 0.3, 'glow', 2.5);
  });
}

// ---------------------------------------------------------------- derecha (camino de los zombis)
function buildRight(b, bags, parts) {
  const R = rng(55);
  // bidones
  drum(b, [9.3, height(9.3, -1.05), -1.05], 0xc8452f);
  drum(b, [9.62, height(9.62, -1.2), -1.2], 0xe0b23a, [0, 0.4, 0.06]);
  drum(b, [9.95, height(9.95, -0.85) + 0.13, -0.85], 0x3f6fb0, [Math.PI / 2, 0.3, 0]);
    // neumáticos
  tire(b, [10.6, height(10.6, -1.25) + 0.06, -1.25], [Math.PI / 2 + 0.15, 0, 0]);
  tire(b, [10.75, height(10.75, -1.15) + 0.15, -1.1], [Math.PI / 2 - 0.1, 0, 0.2]);
  // cercas rotas (fondo y delante del camino)
  const fence = (x0, z0, x1, z1, seed) => {
    const RR = rng(seed), n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.55);
    const ang = Math.atan2(-(z1 - z0), x1 - x0);
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      const tilt = [(RR() - 0.5) * 0.4, 0, (RR() - 0.5) * 0.5];
      post(b, [x, height(x, z) - 0.02, z], 0.42 + RR() * 0.12, tilt);
      if (i < n && RR() < 0.75) {
        const xm = x + (x1 - x0) / n / 2, zm = z + (z1 - z0) / n / 2;
        b.add(geo.rbox(0.62, 0.07, 0.025, 0.01), 0xa9824e, [xm, height(xm, zm) + 0.3, zm], [0, ang, (RR() - 0.5) * 0.35], 1, 'wood');
        if (RR() < 0.6) b.add(geo.rbox(0.62, 0.07, 0.025, 0.01), 0x9a7646, [xm, height(xm, zm) + 0.14, zm], [0, ang, (RR() - 0.5) * 0.7], 1, 'wood');
      }
    }
  };
  fence(10.4, -0.55, 13.2, -0.65, 3);
  fence(9.85, 4.95, 12.4, 5.15, 4);
  // tablones caídos y escombros
  b.add(geo.rbox(0.62, 0.025, 0.07, 0.01), 0x9a7646, [11.2, height(11.2, 4.7) + 0.02, 4.7], [0, 0.6, 0], 1, 'wood');
  for (let i = 0; i < 9; i++) {
    const x = 9.1 + R() * 3.5, z = -0.4 + R() * 5;
    if (Math.abs(z - Math.round(z)) < 0.3 && x < 10.6) continue;
    b.add(geo.dode(), 0x7d7368, [x, height(x, z) + 0.02, z], [R() * 3, R() * 3, 0], 0.05 + R() * 0.05);
  }
  // señal de aviso
  const sx = 8.88, sz = 4.78;
  post(b, [sx, height(sx, sz), sz], 0.85, [0, 0, 0.08], 0x7a5a36);
  parts.sign = { pos: [sx + 0.03, height(sx, sz) + 0.72, sz + 0.05], rot: [0, -0.35, 0.08] };
  // tanque enemigo destruido (cómico): la torreta salió disparada como caja sorpresa, sobre un muelle
  const tx = 7.7, tz = 5.98, ty = height(tx, tz);
  const WR = [0.08, 0.22, 0.06];
  b.group([tx, ty, tz], WR, 1, () => {
    const col = 0x9a8a6c, dark = 0x5c5040, rust = 0xb8672f;
    b.add(geo.rbox(1.0, 0.3, 0.58, 0.09), col, [0, 0.25, 0]);
    b.add(geo.rbox(1.08, 0.07, 0.66, 0.03), dark, [0, 0.41, 0]);
    b.add(geo.rbox(0.22, 0.2, 0.5, 0.06), col, [0.5, 0.22, 0], [0, 0, 0.5]);
    for (const zz of [-0.33, 0.33]) {
      b.add(geo.rbox(1.12, 0.24, 0.16, 0.1), 0x34343a, [0, 0.13, zz]);
      for (let k = 0; k < 4; k++) b.add(geo.cyl(12), 0x6a6a72, [-0.39 + k * 0.26, 0.12, zz * 1.1], [Math.PI / 2, 0, 0], [0.085, 0.04, 0.085]);
    }
    // manchas de óxido y quemado
    for (const [x, z, r] of [[-0.3, 0.2, 0.1], [0.2, -0.18, 0.08], [0.35, 0.15, 0.06]]) b.add(geo.sph(10, 6), rust, [x, 0.445, z], 0, [r, 0.012, r * 0.8]);
    b.add(geo.sph(10, 6), 0x2a2522, [-0.05, 0.442, 0.0], 0, [0.2, 0.01, 0.16]);
    // muelle
    const spring = new THREE.TubeGeometry(new (class extends THREE.Curve {
      getPoint(t, o = new THREE.Vector3()) { const a = t * Math.PI * 2 * 4.5; return o.set(Math.cos(a) * 0.08, t * 0.32, Math.sin(a) * 0.08); }
    })(), 90, 0.014, 5, false);
    b.add(spring, 0xb8bcc4, [-0.05, 0.43, 0]);
    // torreta flotando, ladeada, con cañón mustio
    b.group([-0.05, 0.8, 0.02], [0.4, 0, -0.22], 1, () => {
      b.add(geo.hemi(), col, [0, 0, 0], 0, [0.27, 0.19, 0.27]);
      b.add(geo.cyl(16), dark, [0, 0.0, 0], 0, [0.285, 0.03, 0.285]);
      b.add(geo.cyl(12), dark, [0.06, 0.2, 0.08], 0, [0.07, 0.03, 0.07]);
      b.add(geo.sph(10, 6), rust, [-0.12, 0.13, -0.1], 0, [0.06, 0.03, 0.05]);
      b.add(geo.cyl(8), dark, [0.36, 0.05, 0], [0, 0, Math.PI / 2 + 0.1], [0.035, 0.24, 0.035]);
      b.add(geo.cyl(8), dark, [0.52, -0.06, 0], [0, 0, 0.7], [0.035, 0.18, 0.035]);
      b.add(geo.cyl(8), dark, [0.58, -0.2, 0], [0, 0, 0.1], [0.035, 0.14, 0.035]);
      b.add(geo.cyl(8), 0x2a2622, [0.59, -0.28, 0], 0, [0.045, 0.04, 0.045]);
      // ojos de "KO" pintados (X X)
      for (const xx of [-0.08, 0.08]) for (const r of [0.75, -0.75]) b.add(geo.box(), 0xf4ecd8, [xx, 0.1, 0.225], [0, 0, r], [0.022, 0.09, 0.02]);
      // mástil de la bandera blanca
      b.add(geo.cyl(6), 0x7a5a36, [-0.1, 0.36, -0.06], 0, [0.012, 0.45, 0.012]);
    });
  });
  parts.wreck = { smoke: [tx - 0.46, ty + 0.5, tz + 0.12], rot: WR, flag: [tx, ty, tz] };
}

// ---------------------------------------------------------------- primer plano
function buildFront(b, bags) {
  const yA = (x, z) => height(x, z);
  bags.push(...sandbagWall([[0.35, 5.62], [2.55, 5.55]], 2, 41, yA, { skip: (L, k) => L === 1 && k > 4 }));
  bags.push(...sandbagWall([[4.35, 5.55], [6.35, 5.6]], 2, 42, yA, { skip: (L, k) => L === 1 && k < 1 }));
  bags.push(...sandbagWall([[-1.9, 4.65], [-1.6, 4.62]], 2, 43, yA));
  // pila de munición junto a la bandera
  crate(b, [-0.35, yA(-0.35, 5.7), 5.7], 0.2, 0.95, 0x9c7a4a);
  ammoBox(b, [0.05, yA(0.05, 5.75), 5.75], -0.5);
  crate(b, [3.3, yA(3.3, 5.7), 5.7], 0.3, 0.95, 0xa8844f, 0x8a3a2a);
  ammoBox(b, [3.75, yA(3.75, 5.62), 5.62], -0.4);
  drum(b, [8.75, yA(8.75, 5.35), 5.35], 0xe0b23a, [0, 0.2, 0], 0.9);
  drum(b, [9.05, yA(9.05, 5.2), 5.2], 0xc8452f, [0, 0.5, 0.05], 0.9);
  // casco olvidado y pala clavada
  b.group([5.0, yA(5.0, 6.05) + 0.02, 6.05], [0.3, 0, 0.5], 1, () => {
    b.add(geo.hemi(), 0x5f6e34, [0, 0, 0], 0, [0.15, 0.12, 0.15]);
    b.add(geo.cyl(16), 0x52602c, [0, 0, 0], 0, [0.17, 0.012, 0.17]);
  });
  b.group([4.1, yA(4.1, 5.75), 5.75], [0.25, 0, -0.2], 1, () => {
    b.add(geo.cyl(6), 0x8a6238, [0, 0.3, 0], 0, [0.018, 0.5, 0.018]);
    b.add(geo.rbox(0.1, 0.03, 0.02, 0.008), 0x3a3a3a, [0, 0.55, 0]);
    b.add(geo.rbox(0.13, 0.16, 0.015, 0.02), 0x6e737a, [0, 0.02, 0]);
  });
  // casquillos de bala esparcidos en el camino
  const R = rng(61);
  for (let i = 0; i < 18; i++) {
    const x = -0.5 + R() * 9, z = 4.8 + R() * 0.5;
    b.add(geo.cyl(6), 0xd8a83a, [x, yA(x, z) + 0.012, z], [Math.PI / 2, R() * 3, 0], [0.012, 0.05, 0.012], 'thin');
  }
}

// ---------------------------------------------------------------- objetos animados
function makeFlag(tex, w, h, segX = 14, segY = 6) {
  const g = new THREE.PlaneGeometry(w, h, segX, segY);
  g.translate(w / 2, 0, 0);
  const base = g.attributes.position.array.slice();
  const m = new THREE.Mesh(g, toon(0xffffff, { map: tex, side: THREE.DoubleSide, rimStrength: 0.1 }));
  m.castShadow = true;
  m.userData.noOutline = true;
  const upd = (t, amp = 1, speed = 6) => {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1];
      const k = x / w;
      p.setZ(i, Math.sin(x * 7 - t * speed + y * 2) * 0.06 * amp * k + Math.sin(x * 3.1 - t * speed * 0.6) * 0.03 * k);
      p.setY(i, y - k * k * 0.05 * amp);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
  };
  return { mesh: m, upd };
}

function signTexture() {
  return paintedTexture('gvz_sign_v1', 256, (g, S) => {
    g.fillStyle = '#e8d2a0'; g.fillRect(0, 0, S, S);
    g.fillStyle = 'rgba(120,80,40,0.25)'; for (let y = 0; y < S; y += 64) g.fillRect(0, y, S, 4);
    g.strokeStyle = '#6a4424'; g.lineWidth = 12; g.strokeRect(6, 6, S - 12, S - 12);
    g.fillStyle = '#c0322a'; g.font = 'bold 70px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('¡ZONA', S / 2, S * 0.3); g.fillText('ZOMBI!', S / 2, S * 0.58);
    g.fillStyle = '#2a2a2a'; g.beginPath(); g.moveTo(S * 0.3, S * 0.82); g.lineTo(S * 0.66, S * 0.82); g.lineTo(S * 0.66, S * 0.74); g.lineTo(S * 0.8, S * 0.86); g.lineTo(S * 0.66, S * 0.98); g.lineTo(S * 0.66, S * 0.9); g.lineTo(S * 0.3, S * 0.9); g.closePath(); g.fill();
  });
}

const parts = {};

/**
 * Escenario de un mundo. tema ∈ 'trinchera' (Mundo 1, por defecto), 'ciudad', 'noche', 'desierto',
 * 'futuro', 'puerto', 'artico', 'castillo', 'rock' (ver temas/). Devuelve { root, update(dt, t) }.
 */
export function buildField(tema = 'trinchera') {
  const fn = TEMAS[tema];
  return fn ? fn() : buildTrinchera();
}

function buildTrinchera() {
  const root = new THREE.Group();
  root.name = 'campo';
  const anim = [];
  const uTime = { value: 0 };
  const b = new Baker();
  const bags = [];
  const trees = { trunks: [], crowns: [], cones: [] };

  buildTerrain(root);
  buildBoard(root, b);
  buildBase(b, bags, anim, parts);
  buildBack(b, bags, trees, anim, root);
  buildRight(b, bags, parts);
  buildFront(b, bags);

  // ---- mallas horneadas
  const mats = {
    plain: toon(0xffffff),
    wood: toon(0xffffff, { map: woodTexture() }),
    camo: toon(0xffffff, { map: camoTexture(['#aaa383', '#8c8a64', '#bdb795', '#76764e'], 4) }),
    glow: glow(0xffffff, 1),
    far: toon(0xffffff, { rimStrength: 0.05 }),
    thin: toon(0xffffff, { rimStrength: 0.2 }),
    soft: toon(0xffffff, { rimStrength: 0 }),
  };
  const baked = b.build(mats, root);
  for (const k of ['plain', 'wood', 'camo']) { outline(baked[k]); baked[k].castShadow = true; baked[k].receiveShadow = true; }
  baked.thin.castShadow = true;
  baked.soft.receiveShadow = true;
  baked.far.receiveShadow = false;

  // ---- sacos terreros instanciados
  const RB = rng(4);
  const bagCols = bags.map(() => new THREE.Color(['#d6c08e', '#c8b07c', '#ddcb9e', '#bba06e'][Math.floor(RB() * 4)]));
  const bagMesh = instanced(sandbagGeometry(), toon(0xffffff, { map: burlapTexture() }), bags, bagCols);
  bagMesh.castShadow = bagMesh.receiveShadow = true;
  instancedOutline(bagMesh, 0.011);
  root.add(bagMesh);

  // ---- árboles instanciados
  const RT = rng(8);
  const trunkMesh = instanced(geo.cyl(8), toon(0x7a5532), trees.trunks);
  const crownMesh = instanced(geo.sph(16, 12), toon(0xffffff, { rim: 0xe8ffb0, rimStrength: 0.35 }), trees.crowns,
    trees.crowns.map(() => new THREE.Color().setHSL(0.23 + RT() * 0.07, 0.6, 0.27 + RT() * 0.09)));
  const coneMesh = instanced(geo.cone(10), toon(0xffffff, { rim: 0xe8ffb0, rimStrength: 0.3 }), trees.cones,
    trees.cones.map(() => new THREE.Color().setHSL(0.31 + RT() * 0.04, 0.5, 0.2 + RT() * 0.06)));
  for (const m of [trunkMesh, crownMesh, coneMesh]) { m.castShadow = true; m.receiveShadow = true; instancedOutline(m, 0.01); root.add(m); }

  // ---- hierba (instanciada, con viento)
  const tuft = (() => {
    const list = [];
    const R = rng(2);
    for (let i = 0; i < 9; i++) {
      const g = new THREE.ConeGeometry(0.014, 0.22 + R() * 0.14, 3);
      g.translate(0, (0.22) / 2, 0);
      g.rotateZ((R() - 0.5) * 0.7); g.rotateY(R() * 6.28);
      g.translate((R() - 0.5) * 0.08, 0, (R() - 0.5) * 0.08);
      list.push(g.index ? g.toNonIndexed() : g);
    }
    const out = new THREE.BufferGeometry();
    const merged = list.reduce((acc, g) => acc.concat(Array.from(g.attributes.position.array)), []);
    out.setAttribute('position', new THREE.Float32BufferAttribute(merged, 3));
    const cc = new Float32Array(merged.length);
    for (let i = 0; i < merged.length; i += 3) { const k = 0.4 + 0.55 * Math.min(1, Math.max(0, merged[i + 1] / 0.3)); cc[i] = cc[i + 1] = cc[i + 2] = k; }
    out.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    out.computeVertexNormals();
    return out;
  })();
  const grassMats = [], grassCols = [];
  const RG = rng(17);
  const addTuft = (x, z, s, tint = 0) => {
    const y = height(x, z) - 0.01;
    grassMats.push(mat4([x, y, z], [0, RG() * 6.28, 0], [s, s * (0.8 + RG() * 0.5), s]));
    grassCols.push(new THREE.Color().setHSL(0.23 + RG() * 0.05 + tint, 0.62, 0.3 + RG() * 0.1));
  };
  // primer plano: hierba alta
  for (let i = 0; i < 480; i++) {
    const x = -2.5 + RG() * 12.5, z = 5.72 + Math.pow(RG(), 0.6) * 1.0;
    if (Math.hypot(x - 7.75, z - 6.05) < 0.6) continue;
    addTuft(x, z, 0.75 + (z - 5.7) * 0.6 + RG() * 0.45);
  }
  for (let i = 0; i < 60; i++) { const x = -1.5 + RG() * 10.5, z = 5.35 + RG() * 0.3; addTuft(x, z, 0.5 + RG() * 0.3); }
  // borde del tablero (no lo invade)
  for (let i = 0; i < 40; i++) { const x = -0.6 + RG() * 9.2, z = 4.66 + RG() * 0.08; addTuft(x, z, 0.35 + RG() * 0.2); }
  // alrededores de la base, trinchera y camino
  for (let i = 0; i < 160; i++) {
    const x = -5 + RG() * 19, z = -0.7 - RG() * 3.5;
    if (z < -1.0 && z > -2.2) continue;
    addTuft(x, z, 0.7 + RG() * 0.6);
  }
  for (let i = 0; i < 70; i++) {
    const x = -4.6 + RG() * 0.9, z = -0.5 + RG() * 6; addTuft(x, z, 0.8 + RG() * 0.6);
  }
  for (let i = 0; i < 80; i++) {
    const x = 10.6 + RG() * 4, z = -0.5 + RG() * 5.5; addTuft(x, z, 0.7 + RG() * 0.6, -0.02);
  }
  const grassMat = windify(toon(0xffffff, { side: THREE.DoubleSide, rim: 0xf4ffb0, rimStrength: 0.12 }), uTime, { amount: 1.6 });
  grassMat.vertexColors = true;
  const grass = instanced(tuft, grassMat, grassMats, grassCols, { decorativo: true });
  grass.castShadow = false; grass.receiveShadow = true;
  root.add(grass);

  // ---- arbustos redondos de primer plano (enmarcan la composición)
  const bushM = [], bushC = [];
  const RBu = rng(19);
  for (const [x, z, s] of [[-1.75, 6.55, 0.5], [-1.2, 6.9, 0.4], [9.2, 6.6, 0.55], [9.6, 6.1, 0.42], [5.6, 6.85, 0.4], [2.6, 7.0, 0.35], [-4.5, 0.8, 0.5], [-4.3, 3.6, 0.45], [12.6, 1.2, 0.55], [13.2, 3.3, 0.5]]) {
    for (let k = 0; k < 4; k++) {
      const ox = (RBu() - 0.5) * s * 1.3, oz = (RBu() - 0.5) * s * 0.8, r = s * (0.55 + RBu() * 0.35);
      bushM.push(mat4([x + ox, height(x, z) + r * 0.55, z + oz], 0, [r, r * 0.85, r]));
      bushC.push(new THREE.Color().setHSL(0.25 + RBu() * 0.05, 0.55, 0.3 + RBu() * 0.08));
    }
  }
  const bushMesh = instanced(geo.sph(14, 10), toon(0xffffff, { rim: 0xeaffb0, rimStrength: 0.35 }), bushM, bushC);
  bushMesh.castShadow = bushMesh.receiveShadow = true;
  instancedOutline(bushMesh, 0.011);
  root.add(bushMesh);

  // ---- piedras y flores
  const RP = rng(23), pebM = [], pebC = [], flM = [], flC = [];
  for (let i = 0; i < 140; i++) {
    const x = -4.5 + RP() * 18, z = -0.7 + RP() * 7.5;
    if (x > -0.62 && x < 8.62 && z > -0.62 && z < 4.62) continue;
    const s = 0.025 + RP() * 0.035;
    pebM.push(mat4([x, height(x, z) + s * 0.3, z], [RP() * 3, RP() * 3, 0], [s, s * 0.7, s]));
    pebC.push(new THREE.Color().setHSL(0.08, 0.16, 0.22 + RP() * 0.1));
  }
  const pebMesh = instanced(geo.dode(), toon(0xffffff), pebM, pebC, { decorativo: true });
  pebMesh.receiveShadow = true;
  instancedOutline(pebMesh, 0.008);
  root.add(pebMesh);
  for (let i = 0; i < 90; i++) {
    const x = -3 + RP() * 15, z = 5.7 + RP() * 1.4;
    const y = height(x, z) + 0.12 + RP() * 0.12;
    flM.push(mat4([x, y, z], [-0.3, 0, 0], [0.032, 0.01, 0.032]));
    flC.push(new THREE.Color(['#efe3c4', '#f2c440', '#e98aa6', '#d9d2f0'][Math.floor(RP() * 4)]));
  }
  const flowers = instanced(geo.sph(8, 6), toon(0xffffff, { rimStrength: 0.1 }), flM, flC, { decorativo: true });
  root.add(flowers);

  // ---- bandera principal (delante, a la izquierda)
  const fx = -1.2, fz = 5.55, fy = height(fx, fz);
  const pole = new THREE.Group();
  pole.position.set(fx, fy, fz);
  const pm = new THREE.Mesh(geo.cyl(10), toon(0xd9d4c8)); pm.scale.set(0.025, 1.55, 0.025); pm.position.y = 0.775; pole.add(pm);
  const pk = new THREE.Mesh(geo.sph(10, 8), toon(0xf2c24a)); pk.scale.setScalar(0.05); pk.position.y = 1.57; pole.add(pk);
  const pb = new THREE.Mesh(geo.rbox(0.22, 0.1, 0.22, 0.03), toon(0x8e8a70)); pb.position.y = 0.05; pole.add(pb);
  outline(pole);
  const flag = makeFlag(flagTexture(), 0.62, 0.42);
  flag.mesh.position.set(0.02, 1.3, 0);
  flag.mesh.rotation.y = -0.25;
  pole.add(flag.mesh);
  root.add(pole);
  anim.push((dt, t) => flag.upd(t, 1, 6.5));

  // banderín en la antena del búnker
  const pen = makeFlag(stripeTexture('#ffc83a', '#d8402e', 'gvz_pennant'), 0.3, 0.12, 8, 2);
  pen.mesh.position.set(-3.1, 2.3, 0.55);
  pen.mesh.rotation.y = -0.6;
  root.add(pen.mesh);
  anim.push((dt, t) => pen.upd(t + 1, 1.4, 8));
  // banderita blanca del tanque destruido
  const wf = makeFlag(paintedTexture('gvz_white', 32, (g, S) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, S, S); }), 0.22, 0.15, 6, 2);
  {
    const w = parts.wreck.flag;
    const holder = new THREE.Group(); holder.position.set(w[0], w[1], w[2]); holder.rotation.set(...parts.wreck.rot);
    const inner = new THREE.Group(); inner.position.set(-0.05, 0.8, 0.02); inner.rotation.set(0.4, 0, -0.22);
    wf.mesh.position.set(-0.1, 0.53, -0.06); wf.mesh.rotation.y = 0.9;
    inner.add(wf.mesh); holder.add(inner); root.add(holder);
    anim.push((dt, t) => wf.upd(t * 0.8, 0.8, 5));
  }

  // ---- toldo de rayas de la cocina
  {
    const a = parts.awning;
    const aw = new THREE.Mesh(geo.rbox(0.92, 0.03, 1.12, 0.012), toon(0xffffff, { map: stripeTexture('#2f7d3a', '#d9cba6', 'gvz_awn') }));
    aw.position.set(a.pos[0], 1.04, a.pos[2] - 0.1); aw.rotation.set(0, a.rot, -0.12);
    aw.castShadow = true; aw.receiveShadow = true;
    outline(aw); root.add(aw);
  }

  // ---- señal
  {
    const s = parts.sign;
    const sg = new THREE.Mesh(geo.rbox(0.5, 0.46, 0.05, 0.015), toon(0xb08a58));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.42), toon(0xffffff, { map: signTexture(), rimStrength: 0.05 }));
    face.position.z = 0.027; face.userData.noOutline = true;
    sg.material = toon(0xb08a58, { map: woodTexture() });
    sg.add(face);
    sg.position.set(...s.pos); sg.rotation.set(...s.rot);
    sg.castShadow = true;
    outline(sg); root.add(sg);
  }

  // ---- radar giratorio
  {
    const r = parts.radar;
    const dish = new THREE.Group(); dish.position.set(...r.pos);
    const m1 = new THREE.Mesh(geo.hemi(), toon(0xe8ecf0, { side: THREE.DoubleSide }));
    m1.scale.set(0.5, 0.16, 0.5); m1.rotation.x = -Math.PI / 2 - 0.35; m1.position.y = 0.32;
    const m2 = new THREE.Mesh(geo.cyl(8), toon(0x8a929d)); m2.scale.set(0.05, 0.3, 0.05); m2.position.y = 0.12;
    const m3 = new THREE.Mesh(geo.sph(10, 8), glow(0x6fe8ff, 2.5)); m3.scale.setScalar(0.05); m3.position.set(0, 0.4, 0.28);
    dish.add(m1, m2, m3); outline(dish); root.add(dish);
    dish.traverse((o) => { if (o.isMesh && !o.userData.isOutlineMesh) o.castShadow = true; });
    anim.push((dt, t) => { dish.rotation.y = t * 0.9; });
  }

  // ---- holo-antena: anillos flotantes y holograma
  {
    const h = parts.holo;
    const grp = new THREE.Group(); grp.position.set(...h.pos); root.add(grp);
    const rings = [];
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(geo.torus(0.06, 6, 32), glow(0x7ff0ff, 1.8, { transparent: true, opacity: 0.85 }));
      ring.scale.setScalar(0.32 - i * 0.06); ring.rotation.x = Math.PI / 2; ring.position.y = 1.15 + i * 0.32;
      grp.add(ring); rings.push(ring);
    }
    const holoMat = glow(0x7ff0ff, 1.2, { transparent: true, opacity: 0.35, additive: true, depthWrite: false });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.9, 24, 1, true), holoMat);
    cone.position.y = 2.75; cone.rotation.x = Math.PI;
    grp.add(cone);
    const em = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), glow(0xaef8ff, 2.2, { transparent: true, opacity: 0.9 }));
    em.position.y = 3.3; grp.add(em);
    const tip = new THREE.Mesh(geo.sph(10, 8), glow(0xff4a3a, 3)); tip.scale.setScalar(0.04); tip.position.set(-3.1 - h.pos[0], 2.12 - h.pos[1], 0.55 - h.pos[2]);
    anim.push((dt, t) => {
      rings.forEach((r, i) => { r.position.y = 1.15 + i * 0.32 + Math.sin(t * 2 + i) * 0.04; r.rotation.z = t * (1 + i * 0.5); });
      em.rotation.y = t * 1.5; em.position.y = 3.3 + Math.sin(t * 1.7) * 0.06;
      holoMat.opacity = 0.25 + Math.sin(t * 3) * 0.08;
    });
  }
  // luz roja intermitente de la antena del búnker
  {
    const tip = new THREE.Mesh(geo.sph(10, 8), glow(0xff4a3a, 3)); tip.scale.setScalar(0.045); tip.position.set(-3.1, 2.42, 0.55);
    root.add(tip);
    anim.push((dt, t) => { tip.visible = (t % 1.2) < 0.6; });
  }
  // fuego de la cocina (parpadeo)
  {
    const fire = new THREE.Mesh(geo.sph(10, 8), glow(0xff9a3a, 2.5, { transparent: true, opacity: 0.9 }));
    fire.position.set(-1.89, 0.1, 3.73); fire.scale.set(0.09, 0.05, 0.03);
    root.add(fire);
    anim.push((dt, t) => { const k = 1 + Math.sin(t * 13) * 0.15 + Math.sin(t * 7.3) * 0.1; fire.scale.set(0.09 * k, 0.05 * k, 0.03); });
  }

  // ---- humo (instanciado): tanque destruido, cocina y ciudad lejana
  {
    const srcs = [
      { p: parts.wreck.smoke, n: 8, life: 3.4, rise: 1.2, size: 0.11, col: '#7b7773', drift: -0.45 },
      { p: [-2.05, 0.98, 3.41], n: 5, life: 2.2, rise: 0.7, size: 0.08, col: '#f3f1ec', drift: 0.18 },
      { p: [-9, height(-9, -28) + 4, -28], n: 8, life: 9, rise: 7, size: 1.2, col: '#7d7a78', drift: 2.5 },
      { p: [8, height(8, -32) + 5, -32], n: 8, life: 10, rise: 8, size: 1.4, col: '#8a8684', drift: 3 },
      { p: [-0.3, height(-0.3, -24) + 2, -24], n: 7, life: 8, rise: 6, size: 0.9, col: '#6e6b6a', drift: 2 },
    ];
    const puffs = [];
    for (const s of srcs) for (let i = 0; i < s.n; i++) puffs.push({ s, ph: i / s.n });
    const smokeMat = toon(0xffffff, { rim: 0xffffff, rimStrength: 0.3 });
    const sm = new THREE.InstancedMesh(geo.sph(12, 8), smokeMat, puffs.length);
    puffs.forEach((p, i) => sm.setColorAt(i, new THREE.Color(p.s.col)));
    sm.frustumCulled = false;
    root.add(sm);
    const M = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
    anim.push((dt, t) => {
      puffs.forEach((p, i) => {
        const s = p.s, k = ((t / s.life) + p.ph) % 1;
        V.set(s.p[0] + k * s.drift + Math.sin(k * 7 + i * 1.7) * s.size * 0.9 * k, s.p[1] + k * s.rise, s.p[2] - k * s.drift * 0.3 + Math.cos(k * 5 + i * 2.3) * s.size * 0.6 * k);
        const sc = s.size * (0.5 + k * 1.2) * (k < 0.12 ? k / 0.12 : 1) * (k > 0.6 ? Math.max(0.001, (1 - k) / 0.4) : 1) * (0.85 + ((i * 37) % 10) * 0.03);
        S.set(sc, sc * 0.9, sc);
        sm.setMatrixAt(i, M.compose(V, Q, S));
      });
      sm.instanceMatrix.needsUpdate = true;
    });
  }

  // ---- cielo, nubes y pájaros
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, fog: false, depthWrite: false });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(190, 32, 16), skyMat);
  sky.position.set(4, -8, -10); sky.renderOrder = -10; sky.userData.noOutline = true;
  root.add(sky);
  const clouds = [];
  {
    const RC = rng(31);
    const cloudMat = toon(0xffffff, { rim: 0xffffff, rimStrength: 0.25 });
    cloudMat.fog = false;
    for (let i = 0; i < 9; i++) {
      const parts2 = [];
      const n = 5 + Math.floor(RC() * 3);
      for (let k = 0; k < n; k++) {
        const g = new THREE.SphereGeometry(1, 14, 10);
        const r = 1.2 + RC() * 1.4;
        g.scale(r, r * 0.85, r);
        g.translate((k - n / 2) * 1.5 + RC(), Math.sin(k / (n - 1) * Math.PI) * 1.2 + RC() * 0.3, RC() * 1.2);
        parts2.push(g);
      }
      const base = new THREE.SphereGeometry(1, 14, 8); base.scale(n * 0.9, 0.9, 1.6); base.translate(-0.5, -0.2, 0.3);
      parts2.push(base);
      const cg = new THREE.BufferGeometry();
      const pos = [], nor = [];
      for (const g of parts2) { const q = g.toNonIndexed(); pos.push(...q.attributes.position.array); nor.push(...q.attributes.normal.array); }
      cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      cg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      const cm = new THREE.Mesh(cg, cloudMat);
      const ang = -0.9 + i * 0.32 + RC() * 0.2, dist = 70 + RC() * 40;
      cm.position.set(4 + Math.sin(ang) * dist, 10 + RC() * 14, -10 - Math.cos(ang) * dist);
      cm.scale.setScalar(1.2 + RC() * 1.2);
      cm.lookAt(4, cm.position.y, 8);
      cm.userData.noOutline = true;
      root.add(cm);
      clouds.push({ m: cm, sp: 0.5 + RC() * 0.6, x0: cm.position.x });
    }
    anim.push((dt, t) => { for (const c of clouds) c.m.position.x = c.x0 + ((t * c.sp + 60) % 120) - 60; });
  }
  {
    const birdMat = toon(0x2a2a33, { rimStrength: 0 });
    const birds = [];
    for (let i = 0; i < 5; i++) {
      const bird = new THREE.Group();
      const wg = new THREE.BoxGeometry(0.28, 0.015, 0.08); wg.translate(0.14, 0, 0);
      const l = new THREE.Mesh(wg, birdMat), r = new THREE.Mesh(wg, birdMat);
      r.rotation.y = Math.PI;
      const body = new THREE.Mesh(geo.sph(6, 4), birdMat); body.scale.set(0.06, 0.04, 0.12);
      bird.add(l, r, body);
      bird.traverse((o) => (o.userData.noOutline = true));
      root.add(bird);
      birds.push({ g: bird, l, r, ph: i * 1.3, rad: 2.4 + i * 0.5, h: 4.2 + (i % 3) * 0.5 });
    }
    anim.push((dt, t) => {
      for (const b2 of birds) {
        const a = t * 0.35 + b2.ph;
        b2.g.position.set(3 + Math.cos(a) * b2.rad * 1.6, b2.h + Math.sin(t + b2.ph) * 0.2, -6 + Math.sin(a) * b2.rad);
        b2.g.rotation.y = -a;
        const f = Math.sin(t * 9 + b2.ph * 3) * 0.6;
        b2.l.rotation.z = f; b2.r.rotation.z = -f;
      }
    });
  }

  root.userData.fog = new THREE.Fog(0xcfe5ee, 32, 120);

  return {
    root,
    update(dt, t) {
      uTime.value = t;
      const sc = root.parent;
      if (sc && sc.isScene && !sc.fog) sc.fog = root.userData.fog;
      for (const f of anim) f(dt, t);
    },
  };
}

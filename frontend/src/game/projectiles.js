// Mallas de proyectiles y sombra de contacto.
// Cada proyectil usa geometría fusionada con colores por vértice (1 malla + contorno), para que
// 40 proyectiles en pantalla no disparen las draw calls.
import * as THREE from 'three';
import { toon, glow, outline } from '../core/toon.js';

// ---------- utilidades de fusión ----------
function part(geo, color, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], k = 1 } = {}) {
  const g = (geo.index ? geo.toNonIndexed() : geo.clone());
  for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s));
  g.applyMatrix4(m);
  const c = new THREE.Color(color).multiplyScalar(k);
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
function merge(parts) {
  const pos = [], nor = [], col = [];
  for (const g of parts) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); col.push(...g.attributes.color.array); }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.computeBoundingSphere();
  return out;
}
const G = {};
const cache = (k, fn) => G[k] || (G[k] = fn());
const vtoon = (o) => { const m = toon(0xffffff, o); m.vertexColors = true; return m; };

// ---------- sombra ----------
let _shadowTex = null;
function shadowTex() {
  if (_shadowTex) return _shadowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  _shadowTex = new THREE.CanvasTexture(c); return _shadowTex;
}
const _shadowGeo = new THREE.CircleGeometry(0.5, 24);
/** Sombra de contacto suave (blob) para anclar objetos al suelo. */
export function blobShadow(size = 0.6) {
  const m = new THREE.Mesh(_shadowGeo, new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.scale.setScalar(size); m.position.y = 0.025; m.renderOrder = 2;
  return m;
}

// ---------- bala trazadora: núcleo + estela cónica, una sola malla aditiva ----------
export function buildBullet() {
  const geo = cache('bullet', () => {
    const core = new THREE.CapsuleGeometry(0.04, 0.12, 4, 10);
    const halo = new THREE.CapsuleGeometry(0.075, 0.16, 4, 10);
    const tail = new THREE.ConeGeometry(0.06, 0.55, 10, 1, true);
    const tail2 = new THREE.ConeGeometry(0.03, 0.4, 8, 1, true);
    return merge([
      part(core, 0xfff6d0, { r: [0, 0, Math.PI / 2], k: 3.2 }),
      part(halo, 0xff9a30, { p: [-0.02, 0, 0], r: [0, 0, Math.PI / 2], k: 0.9 }),
      part(tail, 0xff6a10, { p: [-0.33, 0, 0], r: [0, 0, Math.PI / 2], k: 0.7 }),
      part(tail2, 0xffd070, { p: [-0.25, 0, 0], r: [0, 0, Math.PI / 2], k: 1.4 }),
    ]);
  });
  const mat = glow(0xffffff, 1, { transparent: true, additive: true, depthWrite: false });
  mat.vertexColors = true; mat.side = THREE.DoubleSide;
  const m = new THREE.Mesh(geo, mat);
  m.renderOrder = 15;
  const g = new THREE.Group(); g.add(m);
  return g;
}

// ---------- obús ----------
export function buildShell() {
  const geo = cache('shell', () => {
    const list = [
      part(new THREE.SphereGeometry(0.11, 18, 14), 0x56662e, { s: [1.25, 1, 1] }),
      part(new THREE.ConeGeometry(0.105, 0.15, 18), 0xe0aa34, { p: [0.18, 0, 0], r: [0, 0, -Math.PI / 2] }),
      part(new THREE.TorusGeometry(0.105, 0.02, 8, 20), 0xd8c070, { p: [0.05, 0, 0], r: [0, Math.PI / 2, 0] }),
      part(new THREE.TorusGeometry(0.1, 0.012, 6, 20), 0xc0302a, { p: [-0.04, 0, 0], r: [0, Math.PI / 2, 0] }),
      part(new THREE.CylinderGeometry(0.05, 0.07, 0.1, 12), 0x3b4520, { p: [-0.15, 0, 0], r: [0, 0, Math.PI / 2] }),
    ];
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; list.push(part(new THREE.BoxGeometry(0.02, 0.1, 0.12), 0x3b4520, { p: [-0.17, Math.cos(a) * 0.07, Math.sin(a) * 0.07], r: [a, 0, 0] })); }
    return merge(list);
  });
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
  const m = new THREE.Mesh(geo, vtoon({ rim: 0xfff0c0, rimStrength: 0.45 }));
  m.castShadow = true;
  body.add(m);
  // brasa trasera
  const ember = new THREE.Mesh(cache('ember', () => new THREE.SphereGeometry(0.045, 10, 8)), glow(0xff7a20, 2.4));
  ember.position.x = -0.22; ember.userData.noOutline = true; body.add(ember);
  outline(g, 0.01);
  g.userData.body = body;
  return g;
}

// ---------- cohete criogénico ----------
export function buildIceRocket() {
  const geo = cache('rocket', () => {
    const list = [
      part(new THREE.CylinderGeometry(0.062, 0.062, 0.26, 16), 0xeaf6ff, { r: [0, 0, Math.PI / 2] }),
      part(new THREE.TorusGeometry(0.064, 0.016, 6, 16), 0x2a7fd0, { p: [0.05, 0, 0], r: [0, Math.PI / 2, 0] }),
      part(new THREE.TorusGeometry(0.064, 0.012, 6, 16), 0x2a7fd0, { p: [-0.07, 0, 0], r: [0, Math.PI / 2, 0] }),
      part(new THREE.CylinderGeometry(0.045, 0.06, 0.05, 12), 0x5a6672, { p: [-0.15, 0, 0], r: [0, 0, Math.PI / 2] }),
    ];
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; list.push(part(new THREE.BoxGeometry(0.02, 0.11, 0.12), 0x2a7fd0, { p: [-0.11, Math.cos(a) * 0.08, Math.sin(a) * 0.08], r: [a, 0, 0] })); }
    return merge(list);
  });
  const g = new THREE.Group();
  const b = new THREE.Mesh(geo, vtoon({ rim: 0x9fe6ff, rimStrength: 0.6 }));
  b.castShadow = true; g.add(b);
  const tip = new THREE.Mesh(cache('rtip', () => new THREE.SphereGeometry(0.075, 16, 12)), glow(0x7fe0ff, 2.6));
  tip.position.x = 0.15; tip.scale.set(1.45, 1, 1); g.add(tip);
  const flameGeo = cache('rflame', () => merge([
    part(new THREE.ConeGeometry(0.07, 0.32, 12, 1, true), 0x2fa8ff, { p: [0, -0.16, 0], r: [Math.PI, 0, 0], k: 1.2 }),
    part(new THREE.ConeGeometry(0.035, 0.2, 10, 1, true), 0xe8fcff, { p: [0, -0.1, 0], r: [Math.PI, 0, 0], k: 3 }),
  ]));
  const fm = glow(0xffffff, 1, { transparent: true, additive: true, depthWrite: false });
  fm.vertexColors = true; fm.side = THREE.DoubleSide;
  const flame = new THREE.Group(); flame.rotation.z = -Math.PI / 2; flame.position.x = -0.17;
  const fl = new THREE.Mesh(flameGeo, fm); fl.userData.noOutline = true; fl.renderOrder = 15;
  flame.add(fl); g.add(flame);
  g.userData.flame = flame;
  outline(g, 0.01);
  return g;
}

// ---------- bumerán ----------
export function buildBoomerang() {
  const geo = cache('boom', () => {
    const arm = new THREE.CapsuleGeometry(0.04, 0.2, 4, 8);
    const list = [];
    for (const s of [-1, 1]) {
      list.push(part(arm, 0xc8893c, { p: [0.07, 0, s * 0.07], r: [0, s * 0.55, Math.PI / 2], s: [1, 1, 0.5] }));
      list.push(part(new THREE.CapsuleGeometry(0.042, 0.04, 4, 8), 0xe8452c, { p: [0.165, 0, s * 0.135], r: [0, s * 0.55, Math.PI / 2], s: [1, 1, 0.55] }));
    }
    list.push(part(new THREE.SphereGeometry(0.045, 10, 8), 0xffd23a, { s: [1, 0.6, 1] }));
    return merge(list);
  });
  const g = new THREE.Group();
  const m = new THREE.Mesh(geo, vtoon({ rimStrength: 0.4 }));
  m.castShadow = true; g.add(m);
  g.rotation.x = 0.25;
  outline(g, 0.008);
  return g;
}

// ---------- pegote amarillo (gelatinoso, tiembla en vuelo) ----------
export function buildGlob() {
  const geo = cache('glob', () => {
    const blob = new THREE.SphereGeometry(0.13, 22, 16);
    const p = blob.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 1 + Math.sin(x * 40 + z * 25) * 0.05 + Math.max(0, -x) * 0.6 * (1 - Math.abs(y) / 0.13) * 0.4;
      p.setXYZ(i, x * k * 1.15, y * 0.9, z * k);
    }
    blob.computeVertexNormals();
    return merge([
      part(blob, 0xffc832),
      part(new THREE.SphereGeometry(0.055, 12, 10), 0xffe27a, { p: [0.07, 0.07, 0.05] }),
      part(new THREE.SphereGeometry(0.045, 10, 8), 0xffc832, { p: [-0.19, -0.02, 0.02], s: [1.3, 0.85, 0.85] }),
      part(new THREE.SphereGeometry(0.028, 8, 6), 0xffc832, { p: [-0.27, -0.04, -0.03] }),
      part(new THREE.SphereGeometry(0.018, 8, 6), 0xffc832, { p: [-0.33, -0.06, 0.02] }),
    ]);
  });
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
  const m = new THREE.Mesh(geo, vtoon({ rim: 0xfff6c0, rimStrength: 0.7, emissive: 0x4a2a00, emissiveIntensity: 0.4 }));
  m.castShadow = true; body.add(m);
  const hl = new THREE.Mesh(cache('glob_hl', () => new THREE.SphereGeometry(0.03, 10, 8)), glow(0xfffbe8, 1.4));
  hl.scale.set(1.4, 0.7, 0.6); hl.position.set(0.02, 0.09, 0.08); hl.userData.noOutline = true; body.add(hl);
  outline(g, 0.01);
  const t0 = Math.random() * 10;
  m.onBeforeRender = () => {
    const t = performance.now() / 1000 + t0;
    body.scale.set(1 + Math.sin(t * 18) * 0.09, 1 - Math.sin(t * 18) * 0.08, 1 + Math.cos(t * 15) * 0.06);
  };
  g.userData.body = body;
  return g;
}

/** Inyección de Adrenalina (pickup): jeringa con líquido verde brillante. Devuelve instancia tipo modelo. */
export function buildSyringe() {
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const vidrio = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.34, 18), toon(0xdff6ff, { transparent: true, opacity: 0.55, rimStrength: 0.6 }));
  const liquido = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.26, 16), glow(0x6dff4a, 1.8)); liquido.position.y = -0.02;
  const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 18), toon(0x3a4419)); tapa.position.y = 0.18;
  const embolo = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 8), toon(0xcfd6da)); embolo.position.y = 0.25;
  const boton = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.025, 16), toon(0xe8452c)); boton.position.y = 0.31;
  const punta = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.06, 14), toon(0x3a4419)); punta.rotation.x = Math.PI; punta.position.y = -0.2;
  const aguja = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6), toon(0xe0e6ea)); aguja.position.y = -0.29;
  const cruz = new THREE.Group();
  for (const [w, h] of [[0.09, 0.03], [0.03, 0.09]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.01), new THREE.MeshBasicMaterial({ color: 0xffffff })); m.userData.noOutline = true; cruz.add(m); }
  cruz.position.set(0, 0.02, 0.08);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), glow(0x6dff4a, 1.2, { transparent: true, opacity: 0.22, additive: true, depthWrite: false }));
  body.add(vidrio, liquido, tapa, embolo, boton, punta, aguja, cruz, halo);
  body.rotation.z = 0.5;
  outline(body, 0.008);
  let t = 0;
  return { root, play() { return 0; }, update(dt) { t += dt; body.rotation.y += dt * 2; body.position.y = Math.sin(t * 3) * 0.05; halo.scale.setScalar(1 + Math.sin(t * 6) * 0.12); } };
}

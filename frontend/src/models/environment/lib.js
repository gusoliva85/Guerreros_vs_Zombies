// Utilidades compartidas del escenario: RNG determinista, "baker" que fusiona props estáticos
// por material (vertex colors → pocas draw calls), contorno para InstancedMesh y viento en shader.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function rng(seed = 1) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export function mat4(p = [0, 0, 0], r = [0, 0, 0], s = 1) {
  if (!p) p = [0, 0, 0];
  if (!r) r = [0, 0, 0]; else if (typeof r === 'number') r = [0, r, 0];
  if (s == null) s = 1;
  _e.set(r[0], r[1], r[2]); _q.setFromEuler(_e);
  if (typeof s === 'number') _s.set(s, s, s); else _s.set(s[0], s[1], s[2]);
  _p.set(p[0], p[1], p[2]);
  return new THREE.Matrix4().compose(_p, _q, _s);
}

/**
 * Acumula geometría estática con color por vértice en "cubos" (uno por material) y al final
 * crea UNA malla por cubo. Soporta una pila de transformaciones para construir props compuestos.
 */
export class Baker {
  constructor() { this.buckets = new Map(); this.stack = [new THREE.Matrix4()]; }
  push(p, r, s) { this.stack.push(this.top().clone().multiply(mat4(p, r, s))); return this; }
  pop() { this.stack.pop(); return this; }
  top() { return this.stack[this.stack.length - 1]; }
  group(p, r, s, fn) { this.push(p, r, s); fn(this); this.pop(); return this; }
  /** add(geo, color, pos, rot, scale, bucket) */
  add(geo, color, p, r, s, bucket = 'plain', intensity = 1) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    g.applyMatrix4(this.top().clone().multiply(mat4(p, r, s)));
    const c = new THREE.Color(color).multiplyScalar(intensity);
    const n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    if (!this.buckets.has(bucket)) this.buckets.set(bucket, []);
    this.buckets.get(bucket).push(g);
    return this;
  }
  /** Crea las mallas: mats = { bucket: material }. Devuelve { bucket: mesh }. */
  build(mats, parent) {
    const out = {};
    for (const [k, list] of this.buckets) {
      const geo = mergeGeometries(list, false);
      geo.computeBoundingSphere();
      const m = mats[k];
      if (!m) throw new Error('Baker: falta material para ' + k);
      m.vertexColors = true;
      const mesh = new THREE.Mesh(geo, m);
      mesh.name = 'baked_' + k;
      parent.add(mesh);
      out[k] = mesh;
      for (const g of list) g.dispose();
    }
    return out;
  }
}

// ---------- Contorno para InstancedMesh (el de toon.js sólo dibuja la primera instancia) ----------
const _ioMats = new Map();
function instOutlineMat(thickness, color) {
  const key = thickness + '_' + color;
  if (_ioMats.has(key)) return _ioMats.get(key);
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
       vec4 _wp = modelViewMatrix * vec4(position, 1.0);
       float _dist = max(1.0, -_wp.z * 0.12);
       transformed += normalize(normal) * ${thickness.toFixed(4)} * _dist;`);
  };
  m.customProgramCacheKey = () => 'ioutline' + key;
  m.userData.isOutline = true;
  _ioMats.set(key, m);
  return m;
}
export function instancedOutline(inst, thickness = 0.012, color = 0x1a1220) {
  if (!ESCENARIO.contornosChicos && thickness < 0.01) return null;
  const hull = new THREE.InstancedMesh(inst.geometry, instOutlineMat(thickness, color), inst.count);
  hull.instanceMatrix = inst.instanceMatrix;
  hull.userData.isOutlineMesh = true;
  hull.castShadow = hull.receiveShadow = false;
  hull.raycast = () => {};
  hull.frustumCulled = false;
  inst.userData.noOutline = true;
  inst.add(hull);
  return hull;
}

// Celular en calidad mínima: menos adornos (pasto, flores, piedras) y sin contorno en los más chicos.
// En PC y en celular normal, densidad 1 (todo igual que siempre).
export const ESCENARIO = { densidad: 1, contornosChicos: true };
export function setEscenario(o) { Object.assign(ESCENARIO, o); }

/**
 * Crea un InstancedMesh a partir de una lista de matrices (y colores opcionales).
 * `decorativo`: se puede raleear según ESCENARIO.densidad (reparto parejo y determinista).
 */
export function instanced(geo, mat, mats, colors, { decorativo = false } = {}) {
  if (decorativo && ESCENARIO.densidad < 1) {
    const keep = (i) => ((i * 0.6180339887) % 1) < ESCENARIO.densidad;
    mats = mats.filter((_, i) => keep(i)); if (colors) colors = colors.filter((_, i) => keep(i));
  }
  const im = new THREE.InstancedMesh(geo, mat, mats.length);
  mats.forEach((m, i) => im.setMatrixAt(i, m));
  if (colors) colors.forEach((c, i) => im.setColorAt(i, new THREE.Color(c)));
  im.instanceMatrix.needsUpdate = true;
  im.computeBoundingSphere();
  return im;
}

/** Inyecta balanceo por viento (vertex shader) en un material toon ya creado. */
export function windify(mat, uTime, { amount = 0.9, key = 'wind' } = {}) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    prev.call(mat, s, r);
    s.uniforms.uTime = uTime;
    s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float _h = max(position.y, 0.0);
      #ifdef USE_INSTANCING
        vec2 _ip = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
      #else
        vec2 _ip = vec2(0.0);
      #endif
      float _w = sin(uTime * 1.6 + _ip.x * 0.7 + _ip.y * 0.45) * 0.6 + sin(uTime * 3.1 + _ip.x * 1.9 - _ip.y) * 0.25;
      transformed.x += _w * _h * _h * ${amount.toFixed(3)};
      transformed.z += _w * _h * _h * ${(amount * 0.35).toFixed(3)};`);
  };
  mat.customProgramCacheKey = () => 'toonRim_' + key;
  return mat;
}

/** Ruido de valor 2D suave (determinista) para alturas y manchas. */
export function noise2(x, y) {
  const h = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, oct = 4) {
  let a = 0.5, f = 1, s = 0;
  for (let i = 0; i < oct; i++) { s += a * noise2(x * f, y * f); f *= 2.03; a *= 0.5; }
  return s;
}
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Motor de partículas por instancias: cada pool = 1 draw call (quads billboard instanciados).
// - Pool "alpha": humo/polvo/fuego/esquirlas con sombreado cel de 2 tonos, contorno caricaturesco
//   y disolución por erosión (el humo "se deshace" en vez de volverse transparente).
// - Pool "add": destellos, chispas estiradas por velocidad, brillos (aditivo, HDR → bloom).
// - DecalPool: marcas planas en el suelo (quemadura, escarcha, pegote, anillos, luz en el suelo).
import * as THREE from 'three';

// ------------------------------------------------------------------ atlas de partículas (4×4)
export const T = { PUFF_A: 0, PUFF_B: 1, PUFF_C: 2, GLOW: 3, STAR: 4, STREAK: 5, SPARKLE: 6, SHARD: 7, CHIP: 8, DROP: 9, CONE: 10, RING: 11, FLAKE: 12, WISP: 13 };
const LIGHT = new THREE.Vector3(-0.55, 0.62, 0.56).normalize();

function noiseFn(seed) {
  const h = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453; return s - Math.floor(s); };
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

let _atlas = null;
export function particleAtlas() {
  if (_atlas) return _atlas;
  const S = 128, N = 4;
  const c = document.createElement('canvas'); c.width = c.height = S * N;
  const g = c.getContext('2d');
  const nz = noiseFn(3);
  const tile = (idx, fn) => {
    const img = g.createImageData(S, S);
    for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
      const x = (px + 0.5) / S * 2 - 1, y = -((py + 0.5) / S * 2 - 1); // y hacia arriba
      const [r, gg, b] = fn(x, y);
      const o = (py * S + px) * 4;
      img.data[o] = Math.round(Math.min(1, Math.max(0, r)) * 255);
      img.data[o + 1] = Math.round(Math.min(1, Math.max(0, gg)) * 255);
      img.data[o + 2] = Math.round(Math.min(1, Math.max(0, b)) * 255);
      img.data[o + 3] = 255;
    }
    g.putImageData(img, (idx % N) * S, Math.floor(idx / N) * S);
  };
  const fbm = (x, y) => nz(x * 3 + 7, y * 3) * 0.55 + nz(x * 7, y * 7 + 3) * 0.3 + nz(x * 15 + 1, y * 15) * 0.15;
  // nubes de esferas: R = densidad (paraboloide), G = sombreado lambert, B = ruido
  const puff = (spheres) => (x, y) => {
    let best = 0, nx = 0, ny = 0, nzv = 1, dens = 0;
    for (const [cx, cy, r] of spheres) {
      const dx = (x - cx) / r, dy = (y - cy) / r, d2 = dx * dx + dy * dy;
      if (d2 >= 1) continue;
      const h = Math.sqrt(1 - d2) * r + cy * 0.15;
      if (h > best) { best = h; nx = dx; ny = dy; nzv = Math.sqrt(1 - d2); }
      dens = Math.max(dens, 1 - d2);
    }
    if (dens <= 0) return [0, 0, fbm(x, y)];
    let sh = nx * LIGHT.x + ny * LIGHT.y + nzv * LIGHT.z;
    sh = sh * 0.5 + 0.5;
    sh *= 0.88 + 0.12 * (y * 0.5 + 0.5); // oclusión suave abajo
    return [dens, sh, fbm(x, y)];
  };
  tile(T.PUFF_A, puff([[0, -0.08, 0.5], [-0.42, -0.2, 0.36], [0.42, -0.18, 0.38], [-0.18, 0.32, 0.4], [0.24, 0.3, 0.36], [0.02, -0.45, 0.3]]));
  tile(T.PUFF_B, puff([[-0.15, 0.0, 0.52], [0.38, -0.12, 0.42], [-0.45, -0.3, 0.3], [0.2, 0.4, 0.34], [-0.3, 0.42, 0.26]]));
  tile(T.PUFF_C, puff([[0, 0, 0.66], [0.5, -0.35, 0.28], [-0.48, -0.4, 0.26]]));
  tile(T.GLOW, (x, y) => { const r = Math.hypot(x, y); const m = Math.exp(-r * r * 5.5) * (1 - sstep(0.85, 1, r)); return [m, m, 0]; });
  tile(T.STAR, (x, y) => {
    const r = Math.hypot(x, y), a = Math.atan2(y, x);
    const rs = 0.32 + 0.6 * Math.pow(Math.abs(Math.cos(a * 4)), 8) + 0.18 * Math.pow(Math.abs(Math.cos(a * 4 + 0.39)), 10);
    const m = Math.max(sstep(rs, rs - 0.12, r), Math.exp(-r * r * 9) * 0.8);
    return [m, m, 0];
  });
  tile(T.STREAK, (x, y) => {
    const t = (x + 1) / 2, w = 0.08 + 0.32 * t;
    const m = Math.exp(-(y * y) / (w * w * 0.5)) * sstep(0, 0.55, t) * sstep(1, 0.88, t) * (0.4 + 0.6 * t);
    return [m, m, 0];
  });
  tile(T.SPARKLE, (x, y) => {
    const ax = Math.abs(x), ay = Math.abs(y);
    const m = Math.max(Math.exp(-ax * 16) * Math.exp(-ay * 2.6), Math.exp(-ay * 16) * Math.exp(-ax * 2.6), Math.exp(-(x * x + y * y) * 14));
    return [m, m, 0];
  });
  // esquirla de hielo facetada
  tile(T.SHARD, (x, y) => {
    const e = Math.abs(x) / 0.34 + Math.abs(y) / 0.95;
    if (e >= 1) return [0, 0, 0];
    const n = new THREE.Vector3(Math.sign(x) * 0.9, Math.sign(y) * 0.35, 0.6).normalize();
    let sh = n.dot(LIGHT) * 0.5 + 0.5;
    if (Math.abs(x) < 0.03) sh = 0.98;
    return [1 - e, sh, fbm(x, y)];
  });
  // terrón / astilla irregular
  tile(T.CHIP, (x, y) => {
    const a = Math.atan2(y, x), r = Math.hypot(x, y);
    const R = 0.62 + 0.22 * Math.cos(a * 3 + 1) + 0.12 * Math.cos(a * 5);
    if (r >= R) return [0, 0, 0];
    const k = Math.floor((a + Math.PI) / (Math.PI * 2) * 5);
    const fa = (k + 0.5) / 5 * Math.PI * 2 - Math.PI;
    const n = new THREE.Vector3(Math.cos(fa) * 0.7, Math.sin(fa) * 0.7, 0.7).normalize();
    return [1 - r / R, n.dot(LIGHT) * 0.5 + 0.5, fbm(x, y)];
  });
  // gota viscosa (con brillo especular en el shader)
  tile(T.DROP, puff([[0, -0.05, 0.72], [0.0, 0.55, 0.22]]));
  // fogonazo cónico que apunta a +x
  tile(T.CONE, (x, y) => {
    const t = (x + 1) / 2;
    const w = 0.62 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.75) * (1 - 0.35 * t) * (0.85 + 0.25 * nz(t * 9, 2));
    const m = sstep(0, 0.14, w - Math.abs(y)) * (1 - 0.35 * t);
    return [m, m, 0];
  });
  tile(T.RING, (x, y) => { const r = Math.hypot(x, y); const m = Math.exp(-Math.pow((r - 0.8) / 0.075, 2)) + Math.exp(-Math.pow((r - 0.8) / 0.2, 2)) * 0.35; return [m, m, 0]; });
  tile(T.FLAKE, (x, y) => {
    const r = Math.hypot(x, y), a = Math.atan2(y, x);
    const arm = Math.exp(-Math.pow(Math.sin(a * 3) * r * 9, 2)) * sstep(0.95, 0.6, r);
    const br = Math.exp(-Math.pow(Math.sin(a * 3 + 0.5) * r * 14, 2)) * sstep(0.55, 0.35, Math.abs(r - 0.5)) * 0.6;
    const m = Math.max(arm, br, Math.exp(-r * r * 30));
    return [m, m, 0];
  });
  tile(T.WISP, puff([[-0.35, 0, 0.42], [0.1, 0.05, 0.46], [0.5, -0.05, 0.36]]));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return (_atlas = t);
}

// ------------------------------------------------------------------ shaders
const VERT = /* glsl */`
attribute vec3 iPos; attribute vec2 iSize; attribute float iRot; attribute vec4 iCol; attribute vec3 iCol2; attribute vec4 iPar; attribute vec3 iVel;
varying vec2 vUv; varying vec4 vCol; varying vec3 vCol2; varying vec4 vPar;
void main(){
  vUv = uv; vCol = iCol; vCol2 = iCol2; vPar = iPar;
  vec4 mv = modelViewMatrix * vec4(iPos, 1.0);
  vec2 c = position.xy;
  if (iPar.w > 0.0) {
    vec3 v = (modelViewMatrix * vec4(iVel, 0.0)).xyz;
    vec2 d = v.xy; float L = length(d);
    vec2 dir = L > 1e-5 ? d / L : vec2(1.0, 0.0);
    vec2 n = vec2(-dir.y, dir.x);
    float len = iSize.y + L * iPar.w;
    mv.xy += dir * c.x * len + n * c.y * iSize.x;
  } else {
    float cs = cos(iRot), sn = sin(iRot);
    mv.xy += vec2(c.x * cs - c.y * sn, c.x * sn + c.y * cs) * iSize;
  }
  gl_Position = projectionMatrix * mv;
}`;
const tileLookup = /* glsl */`
  float tile = floor(vPar.x + 0.5);
  vec2 tuv = vec2((mod(tile, 4.0) + vUv.x) * 0.25, 1.0 - (floor(tile / 4.0) + 1.0 - vUv.y) * 0.25);
  vec4 tx = texture2D(uMap, tuv);`;
const FRAG_ALPHA = /* glsl */`
uniform sampler2D uMap; varying vec2 vUv; varying vec4 vCol; varying vec3 vCol2; varying vec4 vPar;
void main(){
  ${tileLookup}
  float ero = vPar.z;
  float d = tx.r - tx.b * 0.38 * clamp(ero * 2.0 + 0.15, 0.0, 1.0);
  float a = smoothstep(ero, ero + 0.06, d);
  if (a * vCol.a < 0.02) discard;
  float heat = vPar.y;
  // sombreado cel de 2 tonos + franja intermedia
  float sh = tx.g;
  float lit = smoothstep(0.5, 0.56, sh) * 0.75 + smoothstep(0.72, 0.78, sh) * 0.25;
  vec3 col = mix(vCol2, vCol.rgb, lit);
  // brillo especular (gotas, hielo)
  if (tile == 9.0 || tile == 7.0) col += vec3(smoothstep(0.9, 0.94, sh)) * 0.9;
  // fuego: núcleo caliente que se enfría hacia humo
  float hc = heat * (0.4 + 0.6 * tx.r);
  vec3 fire = mix(vec3(0.7, 0.1, 0.03) * 1.5, vec3(1.0, 0.42, 0.07) * 2.3, smoothstep(0.18, 0.45, hc));
  fire = mix(fire, vec3(1.0, 0.8, 0.28) * 3.0, smoothstep(0.58, 0.8, hc));
  fire *= 0.72 + 0.28 * lit;
  col = mix(col, fire, smoothstep(0.03, 0.3, heat));
  // contorno caricaturesco en el borde de la silueta
  float edge = smoothstep(ero + 0.03, ero + 0.11, d);
  col *= mix(0.42, 1.0, edge);
  gl_FragColor = vec4(col, a * vCol.a);
}`;
const FRAG_ADD = /* glsl */`
uniform sampler2D uMap; varying vec2 vUv; varying vec4 vCol; varying vec3 vCol2; varying vec4 vPar;
void main(){
  ${tileLookup}
  float m = tx.r;
  vec3 col = mix(vCol.rgb, vCol2, smoothstep(0.45, 0.95, m)) * m * vCol.a;
  if (m * vCol.a < 0.003) discard;
  gl_FragColor = vec4(col, 1.0);
}`;

const _c = new THREE.Color();
const _v = new THREE.Vector3();

export class QuadPool {
  constructor(parent, max, { additive = false, sorted = false, renderOrder = 10 } = {}) {
    this.max = max; this.additive = additive; this.sorted = sorted;
    const base = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
    const mk = (name, size) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * size), size); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a.array; };
    this.aPos = mk('iPos', 3); this.aSize = mk('iSize', 2); this.aRot = mk('iRot', 1); this.aCol = mk('iCol', 4);
    this.aCol2 = mk('iCol2', 3); this.aPar = mk('iPar', 4); this.aVel = mk('iVel', 3);
    g.instanceCount = 0;
    this.geo = g;
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: additive ? FRAG_ADD : FRAG_ALPHA,
      uniforms: { uMap: { value: particleAtlas() } },
      transparent: true, depthWrite: false,
      blending: additive ? THREE.CustomBlending : THREE.NormalBlending,
    });
    if (additive) { mat.blendEquation = THREE.AddEquation; mat.blendSrc = THREE.OneFactor; mat.blendDst = THREE.OneFactor; }
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = renderOrder;
    this.mesh.name = additive ? 'vfx_add' : 'vfx_alpha';
    parent.add(this.mesh);
    this.p = [];
    this._order = [];
  }
  /**
   * o: { x,y,z, vx,vy,vz, life, delay, size, sizeEnd, ease, aspect, rot, spin, tile, color, colorEnd, shadow,
   *      alpha, heat, heatEnd(0..1 de vida), eroStart(0..1), eroEnd, gravity, drag, bounce, stretch, buoy, fadeIn }
   */
  spawn(o) {
    if (this.p.length >= this.max) this.p.shift();
    const col = new THREE.Color(o.color ?? 0xffffff);
    this.p.push({
      x: o.x, y: o.y, z: o.z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0,
      life: -(o.delay || 0), max: o.life || 0.5,
      s0: o.size ?? 0.3, s1: o.sizeEnd ?? o.size ?? 0.3, ease: o.ease ?? 2, asp: o.aspect ?? 1,
      r: o.rot ?? (Math.random() - 0.5) * 0.6, vr: o.spin || 0, tile: o.tile ?? 0,
      c0: col, c1: o.colorEnd != null ? new THREE.Color(o.colorEnd) : col, c2: new THREE.Color(o.shadow ?? 0x000000),
      a0: o.alpha ?? 1, heat: o.heat || 0, heatEnd: o.heatEnd ?? 0.5, eroS: o.eroStart ?? 0.45, eroE: o.eroEnd ?? 1.0,
      g: o.gravity || 0, drag: o.drag || 0, bounce: o.bounce ?? 0, stretch: o.stretch || 0, buoy: o.buoy || 0,
      fadeIn: o.fadeIn ?? 0.08, hdr: o.hdr ?? 1,
    });
  }
  update(dt, camPos) {
    const arr = this.p; let w = 0;
    for (let i = 0; i < arr.length; i++) {
      const q = arr[i]; q.life += dt;
      if (q.life >= q.max) continue;
      if (q.life >= 0) {
        q.vy += (q.buoy - q.g) * dt;
        const d = Math.max(0, 1 - q.drag * dt); q.vx *= d; q.vy *= d; q.vz *= d;
        q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.r += q.vr * dt;
        if (q.bounce && q.y < 0.02) { q.y = 0.02; q.vy = Math.abs(q.vy) * q.bounce; q.vx *= 0.55; q.vz *= 0.55; q.vr *= 0.5; }
      }
      arr[w++] = q;
    }
    arr.length = w;
    // orden de pintado (de lejos a cerca) para el pool alpha
    const ord = this._order; ord.length = 0;
    for (let i = 0; i < w; i++) if (arr[i].life >= 0) ord.push(i);
    if (this.sorted && camPos) {
      for (const i of ord) { const q = arr[i]; q._d = (q.x - camPos.x) ** 2 + (q.y - camPos.y) ** 2 + (q.z - camPos.z) ** 2; }
      ord.sort((a, b) => arr[b]._d - arr[a]._d);
    }
    const n = Math.min(ord.length, this.max);
    for (let j = 0; j < n; j++) {
      const q = arr[ord[j]], k = q.life / q.max;
      const e = 1 - Math.pow(1 - k, q.ease);
      const s = q.s0 + (q.s1 - q.s0) * e;
      this.aPos[j * 3] = q.x; this.aPos[j * 3 + 1] = q.y; this.aPos[j * 3 + 2] = q.z;
      this.aSize[j * 2] = s * q.asp; this.aSize[j * 2 + 1] = s;
      this.aRot[j] = q.r;
      _c.copy(q.c0).lerp(q.c1, k).multiplyScalar(q.hdr);
      const fin = q.fadeIn > 0 ? Math.min(1, k / q.fadeIn) : 1;
      let a;
      if (this.additive) a = q.a0 * fin * (1 - k) * (1 - k * 0.3);
      else a = q.a0 * Math.min(1, fin * 1.5);
      this.aCol[j * 4] = _c.r; this.aCol[j * 4 + 1] = _c.g; this.aCol[j * 4 + 2] = _c.b; this.aCol[j * 4 + 3] = a;
      this.aCol2[j * 3] = q.c2.r * (this.additive ? q.hdr : 1); this.aCol2[j * 3 + 1] = q.c2.g * (this.additive ? q.hdr : 1); this.aCol2[j * 3 + 2] = q.c2.b * (this.additive ? q.hdr : 1);
      const heat = q.heat * Math.max(0, 1 - k / q.heatEnd);
      const ero = k < q.eroS ? 0 : Math.min(1, (k - q.eroS) / (1 - q.eroS)) * q.eroE;
      this.aPar[j * 4] = q.tile; this.aPar[j * 4 + 1] = heat; this.aPar[j * 4 + 2] = ero; this.aPar[j * 4 + 3] = q.stretch;
      this.aVel[j * 3] = q.vx; this.aVel[j * 3 + 1] = q.vy; this.aVel[j * 3 + 2] = q.vz;
    }
    this.geo.instanceCount = n;
    for (const k of ['iPos', 'iSize', 'iRot', 'iCol', 'iCol2', 'iPar', 'iVel']) {
      const at = this.geo.attributes[k]; at.needsUpdate = true;
      at.clearUpdateRanges(); at.addUpdateRange(0, Math.max(1, n) * at.itemSize);
    }
  }
}

// ------------------------------------------------------------------ calcomanías de suelo
export const D = { SCORCH: 0, FROST: 1, GOO: 2, DIRT: 3 };
let _decalAtlas = null;
export function decalAtlas() {
  if (_decalAtlas) return _decalAtlas;
  const S = 256;
  const c = document.createElement('canvas'); c.width = c.height = S * 2;
  const g = c.getContext('2d');
  const nz = noiseFn(9);
  const jag = (cx, cy, r0, amp, n, seed) => {
    g.beginPath();
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const r = r0 * (1 + amp * (nz(Math.cos(a) * 2 + seed, Math.sin(a) * 2) - 0.5) * 2 + amp * 0.6 * Math.pow(Math.abs(Math.cos(a * n * 0.5 + seed)), 12));
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.closePath();
  };
  // 0: quemadura (centro negro, rayos, borde marrón)
  g.save(); g.translate(0, 0);
  let cx = S / 2, cy = S / 2;
  g.fillStyle = 'rgba(90,60,35,0.45)'; jag(cx, cy, S * 0.44, 0.18, 9, 1); g.fill();
  g.fillStyle = 'rgba(40,28,20,0.8)'; jag(cx, cy, S * 0.34, 0.22, 7, 3); g.fill();
  g.strokeStyle = 'rgba(25,18,14,0.75)'; g.lineCap = 'round';
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + nz(i, 1); const r1 = S * (0.3 + nz(i, 4) * 0.18); g.lineWidth = 4 + nz(i, 7) * 6; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke(); }
  g.fillStyle = 'rgba(18,12,10,0.9)'; jag(cx, cy, S * 0.2, 0.25, 5, 5); g.fill();
  g.fillStyle = 'rgba(255,120,40,0.0)';
  for (let i = 0; i < 18; i++) { const a = nz(i, 2) * 7, r = S * (0.38 + nz(i, 9) * 0.1); g.fillStyle = 'rgba(30,22,16,0.7)'; g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3 + nz(i, 3) * 6, 0, 7); g.fill(); }
  g.restore();
  // 1: escarcha
  cx = S * 1.5; cy = S / 2;
  g.fillStyle = 'rgba(60,140,210,0.55)'; jag(cx, cy, S * 0.43, 0.16, 6, 2); g.fill();
  g.fillStyle = 'rgba(215,245,255,0.92)'; jag(cx, cy, S * 0.4, 0.16, 6, 2); g.fill();
  g.fillStyle = 'rgba(170,225,255,0.9)'; jag(cx, cy, S * 0.27, 0.2, 5, 6); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineCap = 'round';
  for (let k = 0; k < 7; k++) {
    const a0 = nz(k, 11) * 7, r0 = S * (0.08 + nz(k, 5) * 0.22), fx = cx + Math.cos(a0) * r0, fy = cy + Math.sin(a0) * r0, L = 10 + nz(k, 8) * 14;
    g.lineWidth = 3;
    for (let j = 0; j < 3; j++) { const a = j * Math.PI / 3 + a0; g.beginPath(); g.moveTo(fx - Math.cos(a) * L, fy - Math.sin(a) * L); g.lineTo(fx + Math.cos(a) * L, fy + Math.sin(a) * L); g.stroke(); }
  }
  g.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 30; i++) { const a = nz(i, 13) * 7, r = S * nz(i, 17) * 0.38; g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.5 + nz(i, 1) * 2.5, 0, 7); g.fill(); }
  // 2: pegote amarillo
  cx = S / 2; cy = S * 1.5;
  const goo = (col, grow) => {
    g.fillStyle = col; jag(cx, cy, S * 0.27 + grow, 0.22, 6, 4); g.fill();
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + nz(i, 3), r = S * (0.3 + nz(i, 6) * 0.12), rr = 6 + nz(i, 2) * 12; g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, rr + grow * 0.5, 0, 7); g.fill(); g.beginPath(); g.moveTo(cx, cy); g.lineWidth = rr * 0.9 + grow; g.strokeStyle = col; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke(); }
  };
  goo('rgba(150,95,10,0.95)', 5); goo('rgba(255,205,50,1)', 0);
  g.fillStyle = 'rgba(255,240,170,1)'; jag(cx - 12, cy - 14, S * 0.12, 0.2, 4, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.ellipse(cx - 22, cy - 26, 14, 8, -0.5, 0, 7); g.fill();
  // 3: tierra levantada (anillo de suciedad)
  cx = S * 1.5; cy = S * 1.5;
  const gr = g.createRadialGradient(cx, cy, S * 0.1, cx, cy, S * 0.48);
  gr.addColorStop(0, 'rgba(120,90,55,0)'); gr.addColorStop(0.55, 'rgba(120,90,55,0.55)'); gr.addColorStop(1, 'rgba(120,90,55,0)');
  g.fillStyle = gr; g.fillRect(S, S, S, S);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return (_decalAtlas = t);
}

const DVERT = /* glsl */`
attribute vec4 iD; attribute vec3 iC; varying vec2 vUv; varying vec4 vD; varying vec3 vC;
void main(){ vUv = uv; vD = iD; vC = iC;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`;
const DFRAG = /* glsl */`
uniform sampler2D uMap; uniform float uGrid; uniform float uAdd; varying vec2 vUv; varying vec4 vD; varying vec3 vC;
void main(){
  float tile = floor(vD.x + 0.5);
  vec2 tuv = vec2((mod(tile, uGrid) + vUv.x) / uGrid, 1.0 - (floor(tile / uGrid) + 1.0 - vUv.y) / uGrid);
  vec4 t = texture2D(uMap, tuv);
  if (uAdd > 0.5) { float m = t.r * vD.y; if (m < 0.003) discard; gl_FragColor = vec4(vC * m, 1.0); return; }
  float a = t.a * vD.y; if (a < 0.01) discard;
  gl_FragColor = vec4(t.rgb * vC, a);
}`;

/** Pool de quads planos en el suelo (InstancedMesh, 1 draw call). */
export class DecalPool {
  constructor(parent, max, { additive = false, atlas, grid = 2, renderOrder = 3, y = 0.014 } = {}) {
    this.max = max; this.y = y;
    const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
    this.aD = new Float32Array(max * 4); this.aC = new Float32Array(max * 3);
    g.setAttribute('iD', new THREE.InstancedBufferAttribute(this.aD, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('iC', new THREE.InstancedBufferAttribute(this.aC, 3).setUsage(THREE.DynamicDrawUsage));
    const mat = new THREE.ShaderMaterial({
      vertexShader: DVERT, fragmentShader: DFRAG,
      uniforms: { uMap: { value: atlas }, uGrid: { value: grid }, uAdd: { value: additive ? 1 : 0 } },
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    if (additive) { mat.blending = THREE.CustomBlending; mat.blendSrc = THREE.OneFactor; mat.blendDst = THREE.OneFactor; }
    this.mesh = new THREE.InstancedMesh(g, mat, max);
    this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.renderOrder = renderOrder;
    this.mesh.name = additive ? 'vfx_ground_add' : 'vfx_decals';
    parent.add(this.mesh);
    this.list = [];
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._s = new THREE.Vector3(); this._p = new THREE.Vector3();
  }
  /** o: { x, z, tile, size, sizeEnd, life, fade (seg finales), color, alpha, grow (seg de aparición), rot } */
  spawn(o) {
    if (this.list.length >= this.max) this.list.shift();
    this.list.push({ x: o.x, z: o.z, y: (o.y ?? this.y) + this.list.length * 0.0004, tile: o.tile, s0: o.size, s1: o.sizeEnd ?? o.size, life: 0, max: o.life ?? 3,
      fade: o.fade ?? 1, grow: o.grow ?? 0.12, col: new THREE.Color(o.color ?? 0xffffff).multiplyScalar(o.hdr ?? 1), a0: o.alpha ?? 1, rot: o.rot ?? Math.random() * 6.28, ease: o.ease ?? 3 });
  }
  update(dt) {
    let w = 0;
    for (const d of this.list) { d.life += dt; if (d.life < d.max) this.list[w++] = d; }
    this.list.length = w;
    for (let i = 0; i < w; i++) {
      const d = this.list[i], k = d.life / d.max;
      const gk = d.grow > 0 ? Math.min(1, d.life / d.grow) : 1;
      const s = d.s0 + (d.s1 - d.s0) * (1 - Math.pow(1 - k, d.ease));
      const sc = s * (d.s0 === d.s1 ? (1 - Math.pow(1 - gk, 3)) * (gk < 1 ? 1 : 1) : 1);
      this._q.setFromAxisAngle(_up, d.rot);
      this._m.compose(this._p.set(d.x, d.y, d.z), this._q, this._s.set(sc, 1, sc));
      this.mesh.setMatrixAt(i, this._m);
      const tl = d.max - d.life;
      const a = d.a0 * (tl < d.fade ? tl / d.fade : 1);
      this.aD[i * 4] = d.tile; this.aD[i * 4 + 1] = a;
      this.aC[i * 3] = d.col.r; this.aC[i * 3 + 1] = d.col.g; this.aC[i * 3 + 2] = d.col.b;
    }
    this.mesh.count = w;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.geometry.attributes.iD.needsUpdate = true;
    this.mesh.geometry.attributes.iC.needsUpdate = true;
  }
}
const _up = new THREE.Vector3(0, 1, 0);

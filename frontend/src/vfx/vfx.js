// Sistema de efectos visuales "AAA caricaturesco".
// Draw calls fijas (independientes del nº de efectos):
//   vfx_alpha   – humo/polvo/fuego/esquirlas cel-shaded con disolución (ordenado por profundidad)
//   vfx_add     – destellos, chispas estiradas, brillos (aditivo HDR → bloom)
//   vfx_decals  – quemaduras, escarcha y pegotes en el suelo
//   vfx_ground_add – luz de explosión y ondas expansivas sobre el suelo
//   cristales de hielo, terrones y casquillos (InstancedMesh toon con física CPU)
// API pública estable (game.js / comportamientos.js): muzzle, impact, explosion, ice, frostPuff, trail,
// fire, dust, sparkle, eatBits, ring, casing, debris, update, shake.
import * as THREE from 'three';
import { toon } from '../core/toon.js';
import { QuadPool, DecalPool, particleAtlas, decalAtlas, T, D } from './particulas.js';
import { instancedOutline } from '../models/environment/lib.js';

const R = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const PUFFS = [T.PUFF_A, T.PUFF_B, T.PUFF_C];

// ------------------------------------------------------------------ cuerpos 3D instanciados con física
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
class BodyPool {
  constructor(parent, geo, mat, max, { outline = 0, shadows = true } = {}) {
    this.max = max;
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
    this.mesh.count = 0; this.mesh.frustumCulled = false;
    this.mesh.castShadow = shadows; this.mesh.receiveShadow = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, new THREE.Color(1, 1, 1));
    parent.add(this.mesh);
    this.hull = outline ? instancedOutline(this.mesh, outline) : null;
    this.list = [];
  }
  /** o: { x,y,z, vx,vy,vz, wx,wy,wz, scale:[x,y,z], life, color, floor, bounce, grow, sink, rx,ry,rz, static } */
  spawn(o) {
    if (this.list.length >= this.max) this.list.shift();
    this.list.push({ ...o, life: -(o.delay || 0), rx: o.rx ?? R(0, 6), ry: o.ry ?? R(0, 6), rz: o.rz ?? R(0, 6), col: new THREE.Color(o.color ?? 0xffffff), floor: o.floor ?? 0.02, bounce: o.bounce ?? 0.35, landed: false });
  }
  update(dt, onLand) {
    let w = 0;
    for (const b of this.list) {
      b.life += dt;
      if (b.life >= b.max) continue;
      if (b.life >= 0 && !b.static) {
        b.vy -= 9.8 * dt;
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
        b.rx += b.wx * dt; b.ry += b.wy * dt; b.rz += b.wz * dt;
        if (b.y < b.floor) {
          b.y = b.floor;
          if (!b.landed && onLand) onLand(b);
          b.landed = true;
          if (Math.abs(b.vy) > 0.7) b.vy = -b.vy * b.bounce; else b.vy = 0;
          b.vx *= 0.55; b.vz *= 0.55; b.wx *= 0.5; b.wy *= 0.5; b.wz *= 0.5;
        }
      }
      this.list[w++] = b;
    }
    this.list.length = w;
    let n = 0;
    for (const b of this.list) {
      if (b.life < 0) continue;
      const k = b.life / b.max;
      let sc = 1;
      if (b.grow) { const g = Math.min(1, b.life / b.grow); sc = g < 1 ? 1 - Math.pow(1 - g, 3) * 1 + Math.sin(g * Math.PI) * 0.25 : 1; }
      const outK = b.shrinkAt ?? 0.8;
      if (k > outK) sc *= Math.max(0.001, 1 - (k - outK) / (1 - outK));
      let y = b.y;
      if (b.sink && k > outK) y -= (k - outK) / (1 - outK) * b.sink;
      _e.set(b.rx, b.ry, b.rz); _q.setFromEuler(_e);
      _m.compose(_p.set(b.x, y, b.z), _q, _s.set(b.scale[0] * sc, b.scale[1] * sc, b.scale[2] * sc));
      this.mesh.setMatrixAt(n, _m); this.mesh.setColorAt(n, b.col); n++;
    }
    this.mesh.count = n;
    if (this.hull) this.hull.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

function crystalGeo() {
  const top = new THREE.ConeGeometry(0.5, 0.75, 6, 1); top.translate(0, 0.625, 0);
  const mid = new THREE.CylinderGeometry(0.5, 0.42, 0.25, 6, 1); mid.translate(0, 0.125, 0);
  const pos = [];
  for (const g of [top, mid]) { const q = g.toNonIndexed(); pos.push(...q.attributes.position.array); }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.computeVertexNormals();
  return out;
}

export class VFX {
  constructor(scene, camera, renderer) {
    this.scene = scene; this.camera = camera; this.renderer = renderer;
    this.alpha = new QuadPool(scene, 1400, { sorted: true, renderOrder: 10 });
    this.add = new QuadPool(scene, 1200, { additive: true, renderOrder: 20 });
    this.decals = new DecalPool(scene, 48, { atlas: decalAtlas(), grid: 2, renderOrder: 3, y: 0.012 });
    this.ground = new DecalPool(scene, 48, { atlas: particleAtlas(), grid: 4, additive: true, renderOrder: 4, y: 0.02 });
    this.crystals = new BodyPool(scene, crystalGeo(),
      toon(0xffffff, { rim: 0xffffff, rimStrength: 0.85, emissive: 0x2f86c8, emissiveIntensity: 0.45 }), 140, { outline: 0.008 });
    this.chunks = new BodyPool(scene, new THREE.DodecahedronGeometry(1, 0), toon(0xffffff, { rimStrength: 0.3 }), 160, { outline: 0.009 });
    this.casings = new BodyPool(scene, new THREE.CylinderGeometry(1, 1, 1, 8), toon(0xffffff, { rim: 0xffffff, rimStrength: 0.7 }), 80);
    this.debrisList = [];
    this.shake = 0;
    this._camPos = new THREE.Vector3();
    this._inv = new THREE.Matrix4();
  }

  // ------------------------------------------------------------ helpers
  _smoke(p, o) {
    this.alpha.spawn({
      x: p.x + (o.ox || 0), y: p.y + (o.oy || 0), z: p.z + (o.oz || 0), tile: o.tile ?? pick(PUFFS),
      color: o.color ?? 0xe9e5df, shadow: o.shadow ?? 0x958fa6, ...o,
    });
  }
  _spark(p, vx, vy, vz, o = {}) {
    this.add.spawn({ x: p.x, y: p.y, z: p.z, vx, vy, vz, tile: T.STREAK, stretch: o.stretch ?? 0.045, size: o.size ?? 0.035, sizeEnd: o.sizeEnd ?? 0.02,
      aspect: 1, color: o.color ?? 0xff8a20, shadow: o.core ?? 0xfff2b0, hdr: o.hdr ?? 3, life: o.life ?? R(0.15, 0.35), gravity: o.gravity ?? 6, drag: o.drag ?? 1.5, bounce: o.bounce ?? 0, fadeIn: 0 });
  }
  _isGoo(color) { const c = new THREE.Color(color); return c.r > 0.8 && c.g > 0.5 && c.b < 0.5; }

  // ------------------------------------------------------------ API
  muzzle(p, dir = 1, big = 1) {
    const vertical = Math.abs(dir) < 0.99;
    const d = vertical ? new THREE.Vector3(dir, Math.sqrt(Math.max(0, 1 - dir * dir)), 0) : new THREE.Vector3(Math.sign(dir), 0, 0);
    // cono de fogonazo orientado al disparo
    this.add.spawn({ x: p.x + d.x * 0.2 * big, y: p.y + d.y * 0.2 * big, z: p.z, vx: d.x * 0.01, vy: d.y * 0.01, vz: 0, tile: T.CONE, stretch: 0.0001,
      size: 0.42 * big, sizeEnd: 0.5 * big, aspect: 0.62, life: 0.07, color: 0xff6a10, shadow: 0xffe070, hdr: 2.2, fadeIn: 0 });
    this.add.spawn({ x: p.x + d.x * 0.03, y: p.y + d.y * 0.03, z: p.z, tile: T.STAR, size: 0.3 * big, sizeEnd: 0.38 * big, life: 0.06, color: 0xff8a20, shadow: 0xfff0a0, hdr: 2.2, fadeIn: 0, rot: R(0, 6) });
    this.add.spawn({ x: p.x, y: p.y, z: p.z, tile: T.GLOW, size: 0.8 * big, sizeEnd: 0.5 * big, life: 0.1, color: 0xff8a2a, shadow: 0xffd080, hdr: 1.2, alpha: 0.7, fadeIn: 0 });
    this.ground.spawn({ x: p.x + d.x * 0.15, z: p.z, tile: T.GLOW, size: 0.9 * big, life: 0.09, fade: 0.09, grow: 0, color: 0xffa040, hdr: 0.6 });
    // humo de pólvora
    const n = vertical ? 4 : 2;
    for (let i = 0; i < n; i++) {
      this._smoke(p, { ox: d.x * 0.1, oy: d.y * 0.1, vx: d.x * R(0.4, 1.2) + R(-0.1, 0.1), vy: d.y * R(0.4, 1.2) + R(0.15, 0.4), vz: R(-0.15, 0.15), drag: 3.5,
        size: 0.08 * big, sizeEnd: R(0.26, 0.36) * big, life: R(0.5, 0.8), eroStart: 0.25, color: 0xf1ede6, shadow: 0xa59fb4, delay: i * 0.02 });
    }
    for (let i = 0; i < 3; i++) this._spark(p, d.x * R(2, 4) + R(-0.4, 0.4), d.y * R(2, 4) + R(-0.5, 0.8), R(-0.6, 0.6), { life: R(0.08, 0.16), gravity: 3 });
  }

  impact(p, color = 0x9bd25a, metal = false) {
    if (this._isGoo(color)) return this._gooSplash(p, color);
    if (metal) {
      this.add.spawn({ x: p.x, y: p.y, z: p.z + 0.05, tile: T.STAR, size: 0.5, sizeEnd: 0.62, life: 0.09, color: 0xffb040, shadow: 0xffffff, hdr: 3, fadeIn: 0, rot: R(0, 6) });
      this.add.spawn({ x: p.x, y: p.y, z: p.z, tile: T.GLOW, size: 0.6, sizeEnd: 0.3, life: 0.14, color: 0xffa040, shadow: 0xfff0c0, hdr: 1.5, fadeIn: 0 });
      for (let i = 0; i < 11; i++) this._spark(p, R(-3.2, 0.8), R(0.3, 3.4), R(-1.4, 1.4), { life: R(0.25, 0.5), gravity: 9, bounce: 0.4, color: 0xff7a18, core: 0xfff6c0, size: 0.05, stretch: 0.07, hdr: 4 });
      this._smoke(p, { vx: R(-0.4, 0), vy: R(0.2, 0.4), drag: 2, size: 0.08, sizeEnd: 0.26, life: 0.55, eroStart: 0.2, color: 0xd6d3cf, shadow: 0x8c8798 });
      return;
    }
    const c = new THREE.Color(color);
    this.add.spawn({ x: p.x, y: p.y, z: p.z + 0.05, tile: T.STAR, size: 0.26, sizeEnd: 0.34, life: 0.07, color: c.clone().lerp(new THREE.Color(0xffffff), 0.3), shadow: 0xffffff, hdr: 2.2, fadeIn: 0, rot: R(0, 6) });
    for (let i = 0; i < 7; i++) {
      const s = R(0.05, 0.1);
      this.alpha.spawn({ x: p.x, y: p.y, z: p.z, vx: R(-2.2, 0.4), vy: R(0.5, 2.4), vz: R(-0.9, 0.9), gravity: 8, drag: 0.6, bounce: 0.25,
        tile: T.DROP, stretch: 0.05, size: s, sizeEnd: s * 0.8, life: R(0.35, 0.6), eroStart: 0.6, color: c, shadow: c.clone().multiplyScalar(0.5).offsetHSL(0.02, 0, 0) });
    }
    this._smoke(p, { vx: R(-0.4, 0), vy: R(0.1, 0.3), drag: 2, size: 0.06, sizeEnd: 0.2, life: 0.45, eroStart: 0.15, color: c.clone().lerp(new THREE.Color(0xffffff), 0.5), shadow: c.clone().multiplyScalar(0.6) });
  }

  _gooSplash(p, color) {
    const c = new THREE.Color(0xffcd32);
    this.add.spawn({ x: p.x, y: p.y, z: p.z + 0.05, tile: T.STAR, size: 0.45, sizeEnd: 0.6, life: 0.09, color: 0xffb020, shadow: 0xfff6c8, hdr: 2, fadeIn: 0, rot: R(0, 6) });
    for (let i = 0; i < 9; i++) {
      const s = R(0.06, 0.13);
      this.alpha.spawn({ x: p.x, y: p.y, z: p.z, vx: R(-1.6, 1.6), vy: R(0.6, 2.8), vz: R(-1, 1), gravity: 9, drag: 0.5, bounce: 0.15,
        tile: T.DROP, stretch: 0.06, size: s, sizeEnd: s * 0.7, life: R(0.45, 0.8), eroStart: 0.65, color: c, shadow: 0xb87410 });
    }
    // goterón que cae del zombi + pegote en el suelo
    this.alpha.spawn({ x: p.x, y: p.y - 0.1, z: p.z + 0.08, vy: -0.4, gravity: 3, tile: T.DROP, stretch: 0.12, size: 0.1, sizeEnd: 0.07, life: 0.6, eroStart: 0.7, color: c, shadow: 0xb87410, delay: 0.05 });
    if (!this._lastGoo || performance.now() - this._lastGoo > 60) {
      this._lastGoo = performance.now();
      this.decals.spawn({ x: p.x + R(-0.1, 0.1), z: p.z + R(-0.05, 0.1), tile: D.GOO, size: R(0.6, 0.75), life: 3.2, fade: 1.2, grow: 0.15 });
    }
  }

  explosion(p, scale = 1) {
    const s = scale;
    this.shake = Math.max(this.shake, 0.18 * s);
    const gy = 0;
    // destello
    this.add.spawn({ x: p.x, y: p.y + 0.2 * s, z: p.z + 0.1, tile: T.GLOW, size: 2.2 * s, sizeEnd: 2.6 * s, life: 0.12, color: 0xff7a20, shadow: 0xffe0a0, hdr: 1.6, fadeIn: 0 });
    this.add.spawn({ x: p.x, y: p.y + 0.2 * s, z: p.z + 0.15, tile: T.STAR, size: 1.0 * s, sizeEnd: 1.4 * s, life: 0.08, color: 0xff8a20, shadow: 0xfff0b0, hdr: 2.2, fadeIn: 0, rot: R(0, 6) });
    // suelo: luz, onda, quemadura, tierra
    this.ground.spawn({ x: p.x, z: p.z, tile: T.GLOW, size: 3.0 * s, life: 0.5, fade: 0.45, grow: 0, color: 0xff6a18, hdr: 0.8 });
    this.ground.spawn({ x: p.x, z: p.z, tile: T.RING, size: 0.3 * s, sizeEnd: 2.6 * s, life: 0.34, fade: 0.3, grow: 0, color: 0xffb060, hdr: 0.9, ease: 2 });
    this.decals.spawn({ x: p.x, z: p.z, tile: D.SCORCH, size: 1.25 * s + 0.2, life: 7, fade: 2.5, grow: 0.08 });
    this.decals.spawn({ x: p.x, z: p.z, tile: D.DIRT, size: 2.3 * s, life: 2.5, fade: 1.5, grow: 0.25 });
    // bola de fuego que se enfría en humo
    const nf = Math.max(4, Math.round(8 * Math.sqrt(s)));
    for (let i = 0; i < nf; i++) {
      const a = (i / nf) * Math.PI * 2 + R(-0.3, 0.3), r = R(0.05, 0.3) * s;
      this._smoke(p, { ox: Math.cos(a) * r, oy: R(-0.15, 0.25) * s, oz: Math.sin(a) * r * 0.6, vx: Math.cos(a) * R(0.8, 1.6) * s, vy: R(0.2, 1.1) * s, vz: Math.sin(a) * R(0.3, 0.8) * s,
        drag: 3.6, buoy: 0.35 * s, size: R(0.45, 0.65) * s, sizeEnd: R(0.95, 1.3) * s, ease: 3, life: R(0.9, 1.3), heat: 1, heatEnd: R(0.35, 0.5), eroStart: 0.45,
        color: 0x7a706a, shadow: 0x3b3342, delay: i * 0.012 });
    }
    // columna de humo que sube despacio
    const ns = Math.max(3, Math.round(6 * Math.sqrt(s)));
    for (let i = 0; i < ns; i++) {
      this._smoke(p, { ox: R(-0.3, 0.3) * s, oy: R(0.3, 0.7) * s, oz: R(-0.2, 0.2) * s, vx: R(-0.2, 0.3) * s, vy: R(0.5, 1.0) * s, vz: R(-0.1, 0.1),
        drag: 1.2, size: R(0.5, 0.7) * s, sizeEnd: R(1.3, 1.8) * s, life: R(1.7, 2.4), heat: 0.45, heatEnd: 0.2, eroStart: 0.35, eroEnd: 1,
        color: 0x9a918a, shadow: 0x4f475a, delay: R(0.08, 0.22) });
    }
    // polvo rodando por el suelo
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      this._smoke({ x: p.x, y: gy, z: p.z }, { oy: 0.1, vx: Math.cos(a) * R(1.4, 2.2) * s, vy: R(0.1, 0.4), vz: Math.sin(a) * R(1, 1.6) * s, drag: 3,
        size: 0.25 * s, sizeEnd: R(0.6, 0.85) * s, life: R(0.8, 1.2), eroStart: 0.3, color: 0xb89d72, shadow: 0x77604a, delay: 0.03 });
    }
    // chispas y brasas
    const nk = Math.round(16 * s + 4);
    for (let i = 0; i < nk; i++) this._spark({ x: p.x, y: p.y + 0.2 * s, z: p.z }, R(-3.5, 3.5) * s, R(1.5, 5) * s, R(-2, 2) * s, { life: R(0.35, 0.8), gravity: 8, bounce: 0.3, size: 0.05, sizeEnd: 0.02 });
    // terrones 3D
    const nc = Math.round(9 * s + 2);
    for (let i = 0; i < nc; i++) {
      const sz = R(0.04, 0.09) * Math.max(0.6, s);
      this.chunks.spawn({ x: p.x + R(-0.15, 0.15), y: 0.12, z: p.z + R(-0.15, 0.15), vx: R(-2.5, 2.5) * s, vy: R(2.5, 5) * s, vz: R(-1.6, 1.6) * s,
        wx: R(-12, 12), wy: R(-12, 12), wz: R(-12, 12), scale: [sz, sz * 0.8, sz], max: R(1.4, 2), color: pick([0x6e5233, 0x5a4229, 0x7f6644, 0x3e3e3a]), floor: sz * 0.7 });
    }
  }

  ice(p, radius = 0.75) {
    const gx = p.x, gz = p.z;
    this.add.spawn({ x: p.x, y: p.y, z: p.z + 0.1, tile: T.GLOW, size: 1.7, sizeEnd: 2.0, life: 0.18, color: 0x40b8ff, shadow: 0xe8fbff, hdr: 2, fadeIn: 0 });
    this.add.spawn({ x: p.x, y: p.y, z: p.z + 0.12, tile: T.FLAKE, size: 0.6, sizeEnd: 1.3, life: 0.3, color: 0x6fd4ff, shadow: 0xffffff, hdr: 2.6, fadeIn: 0, spin: 2, rot: R(0, 6) });
    this.ground.spawn({ x: gx, z: gz, tile: T.RING, size: 0.2, sizeEnd: radius * 2.6, life: 0.4, fade: 0.35, grow: 0, color: 0x7fdcff, hdr: 1.6, ease: 2 });
    this.ground.spawn({ x: gx, z: gz, tile: T.GLOW, size: radius * 3, life: 0.5, fade: 0.45, grow: 0, color: 0x40a8ff, hdr: 0.9 });
    this.decals.spawn({ x: gx, z: gz, tile: D.FROST, size: radius * 2.1, life: 4.5, fade: 1.6, grow: 0.18 });
    // esquirlas
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2, sp = R(1, 2.8);
      this.alpha.spawn({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * sp, vy: R(1, 3.2), vz: Math.sin(a) * sp * 0.7, gravity: 8, bounce: 0.3, spin: R(-12, 12),
        tile: T.SHARD, size: R(0.08, 0.15), life: R(0.6, 1.0), eroStart: 0.7, color: 0xf2fdff, shadow: 0x5fa8e0 });
    }
    // cristales que brotan del suelo y se quedan unos segundos
    const nc = Math.round(7 + radius * 9);
    for (let i = 0; i < nc; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * radius * 0.85;
      const h = R(0.26, 0.55) * (1.15 - r / (radius + 0.01) * 0.5), w = h * R(0.3, 0.42);
      this.crystals.spawn({ static: true, x: gx + Math.cos(a) * r, y: -0.02, z: gz + Math.sin(a) * r * 0.85, rx: Math.sin(a) * R(0.2, 0.55) * (r / radius), ry: R(0, 6), rz: -Math.cos(a) * R(0.2, 0.55) * (r / radius),
        scale: [w, h, w], max: R(2.6, 3.6), grow: 0.14, delay: r * 0.12, shrinkAt: 0.82, sink: 0.05,
        color: pick([0x9fe0ff, 0x7fd0ff, 0xb8ecff, 0x8ad8ff]) });
    }
    // niebla helada
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      this._smoke({ x: gx, y: 0.06, z: gz }, { ox: Math.cos(a) * radius * 0.7, oz: Math.sin(a) * radius * 0.5, vx: Math.cos(a) * R(0.6, 1.1), vy: R(0.0, 0.15), vz: Math.sin(a) * 0.5, drag: 2.2,
        size: 0.15, sizeEnd: R(0.4, 0.55), life: R(0.8, 1.2), eroStart: 0.15, alpha: 0.8, color: 0xffffff, shadow: 0x9fd0f2, delay: 0.03 });
    }
    for (let i = 0; i < 6; i++) this.add.spawn({ x: gx + R(-radius, radius) * 0.7, y: R(0.15, 0.7), z: gz + R(-0.3, 0.3), tile: T.SPARKLE, size: R(0.12, 0.22), sizeEnd: 0.02, life: R(0.5, 0.9), delay: R(0.05, 0.5), color: 0x8fe0ff, shadow: 0xffffff, hdr: 2.5, rot: 0, fadeIn: 0.2 });
  }

  frostPuff(p) {
    for (let i = 0; i < 2; i++) this._smoke(p, { vx: R(-0.3, 0.1), vy: R(0.05, 0.25), vz: R(-0.1, 0.1), drag: 1.5, size: 0.08, sizeEnd: 0.28, life: 0.7, eroStart: 0.2, color: 0xffffff, shadow: 0xa2d4f4 });
    this.add.spawn({ x: p.x, y: p.y, z: p.z, tile: T.SPARKLE, size: 0.18, sizeEnd: 0.02, life: 0.4, color: 0x8fe0ff, shadow: 0xffffff, hdr: 2.5, rot: 0 });
  }

  trail(p, color = 0xdddddd, size = 0.12) {
    const c = new THREE.Color(color);
    const icy = c.b > c.r + 0.02;
    this._smoke(p, { vx: R(-0.15, 0.05), vy: R(0.05, 0.2), vz: R(-0.05, 0.05), drag: 1.2, size: size * 0.8, sizeEnd: size * 2.6, life: R(0.5, 0.75), eroStart: 0.1, eroEnd: 0.95,
      color: c, shadow: icy ? 0x8cc4ec : 0x8f8a9c, tile: pick([T.PUFF_C, T.PUFF_B]) });
    if (icy && Math.random() < 0.4) this.add.spawn({ x: p.x, y: p.y + R(-0.06, 0.06), z: p.z, tile: T.SPARKLE, size: 0.12, sizeEnd: 0.02, life: 0.35, color: 0x7fd8ff, shadow: 0xffffff, hdr: 2.5, rot: 0 });
    if (!icy) this.add.spawn({ x: p.x, y: p.y, z: p.z, tile: T.GLOW, size: 0.16, sizeEnd: 0.05, life: 0.12, color: 0xff7020, shadow: 0xffd080, hdr: 1.5, fadeIn: 0 });
  }

  fire(p) {
    this._smoke(p, { vx: R(-0.1, 0.1), vy: R(0.5, 0.9), vz: R(-0.05, 0.05), drag: 1, size: 0.1, sizeEnd: 0.16, life: R(0.3, 0.45), heat: 1, heatEnd: 0.75, eroStart: 0.3, color: 0x6a6460, shadow: 0x3a3440, tile: T.PUFF_C });
    this.add.spawn({ x: p.x, y: p.y, z: p.z, tile: T.GLOW, size: 0.3, sizeEnd: 0.1, life: 0.15, color: 0xff6a10, shadow: 0xffd070, hdr: 1.6 });
    if (Math.random() < 0.4) this._spark(p, R(-0.4, 0.4), R(1, 2), R(-0.3, 0.3), { gravity: -0.5, life: R(0.3, 0.5), size: 0.025, stretch: 0.02 });
  }

  dust(p, n = 6, s = 1) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = R(0.4, 1.1) * s;
      this._smoke({ x: p.x, y: Math.max(0.06, p.y), z: p.z }, { ox: Math.cos(a) * 0.12 * s, oy: 0.04, oz: Math.sin(a) * 0.1 * s, vx: Math.cos(a) * sp, vy: R(0.15, 0.6) * s, vz: Math.sin(a) * sp * 0.6,
        drag: 3, size: 0.12 * s, sizeEnd: R(0.32, 0.46) * s, life: R(0.55, 0.95), eroStart: 0.25, color: 0xdcc69a, shadow: 0x987d5c });
    }
    if (n >= 8) for (let i = 0; i < 3; i++) this.alpha.spawn({ x: p.x, y: 0.1, z: p.z, vx: R(-1, 1), vy: R(1, 2.2), vz: R(-0.6, 0.6), gravity: 8, bounce: 0.3, spin: R(-10, 10), tile: T.CHIP, size: R(0.05, 0.08), life: R(0.5, 0.8), eroStart: 0.7, color: 0x8a6a44, shadow: 0x4a3622 });
  }

  sparkle(p, color = 0xffe070, n = 10) {
    const c = new THREE.Color(color);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + R(-0.2, 0.2), sp = R(1.1, 1.9);
      this.add.spawn({ x: p.x, y: p.y, z: p.z + 0.05, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 0, drag: 4.5, life: R(0.4, 0.6), size: R(0.16, 0.24), sizeEnd: 0.02, tile: T.SPARKLE, color: c, shadow: 0xffffff, hdr: 2.6, rot: 0, fadeIn: 0 });
    }
    if (n > 4) this.add.spawn({ x: p.x, y: p.y, z: p.z, tile: T.GLOW, size: 0.7, sizeEnd: 0.9, life: 0.25, color: c, shadow: 0xffffff, hdr: 1.3, fadeIn: 0 });
  }

  eatBits(p) {
    for (let i = 0; i < 2; i++) this.alpha.spawn({ x: p.x, y: p.y, z: p.z, vx: R(-1, 0.4), vy: R(0.6, 1.6), vz: R(-0.5, 0.5), gravity: 8, bounce: 0.3, spin: R(-12, 12),
      tile: pick([T.CHIP, T.DROP]), size: R(0.05, 0.08), life: 0.55, eroStart: 0.7, color: 0x8fb04a, shadow: 0x4f6326 });
    if (Math.random() < 0.5) this._smoke(p, { vy: 0.2, drag: 2, size: 0.05, sizeEnd: 0.16, life: 0.4, eroStart: 0.2, color: 0xd8e6b0, shadow: 0x8a9a6a });
  }

  ring(p, radius, color) {
    this.ground.spawn({ x: p.x, z: p.z, tile: T.RING, size: 0.2, sizeEnd: radius * 2.1, life: 0.45, fade: 0.38, grow: 0, color, hdr: 1.8, ease: 2 });
    this.ground.spawn({ x: p.x, z: p.z, tile: T.GLOW, size: radius * 1.8, life: 0.4, fade: 0.35, grow: 0, color, hdr: 0.7 });
  }

  casing(p, dir = 1) {
    this.casings.spawn({ x: p.x, y: p.y, z: p.z, vx: -dir * R(0.5, 1.1), vy: R(1.3, 2.2), vz: R(0.2, 0.8), wx: R(-18, 18), wy: R(-18, 18), wz: R(-18, 18),
      scale: [0.018, 0.06, 0.018], max: 1.5, floor: 0.02, bounce: 0.45, color: pick([0xe8b844, 0xd9a83a]), shrinkAt: 0.85 });
    this.add.spawn({ x: p.x, y: p.y, z: p.z, tile: T.SPARKLE, size: 0.08, sizeEnd: 0.01, life: 0.15, color: 0xffd070, shadow: 0xffffff, hdr: 2, rot: 0.3 });
  }

  /** Física de una pieza desprendida (debe estar ya en la escena). */
  debris(obj, v, { spin = 8, max = 2.6, floor = 0.08 } = {}) {
    this.debrisList.push({ obj, v: v.clone(), w: new THREE.Vector3(R(-spin, spin), R(-spin, spin), R(-spin, spin)), life: 0, max, floor, puff: false });
  }

  update(dt) {
    this.camera.getWorldPosition(this._camPos);
    this.scene.updateWorldMatrix?.(true, false);
    this._inv.copy(this.scene.matrixWorld).invert();
    this._camPos.applyMatrix4(this._inv);
    this.alpha.update(dt, this._camPos);
    this.add.update(dt);
    this.decals.update(dt);
    this.ground.update(dt);
    this.crystals.update(dt);
    this.chunks.update(dt, (b) => { if (Math.random() < 0.5) this._smoke(b, { oy: 0.02, vy: 0.2, drag: 3, size: 0.06, sizeEnd: 0.2, life: 0.5, eroStart: 0.2, color: 0xe1cda4, shadow: 0x9d8463 }); });
    this.casings.update(dt);
    for (let i = this.debrisList.length - 1; i >= 0; i--) {
      const d = this.debrisList[i]; d.life += dt;
      d.v.y -= 9.8 * dt; d.obj.position.addScaledVector(d.v, dt);
      d.obj.rotation.x += d.w.x * dt; d.obj.rotation.y += d.w.y * dt; d.obj.rotation.z += d.w.z * dt;
      if (d.obj.position.y < d.floor) {
        d.obj.position.y = d.floor;
        if (!d.puff) { d.puff = true; this.dust(d.obj.position, 3, 0.6); }
        if (Math.abs(d.v.y) > 0.6) d.v.y = -d.v.y * 0.38; else d.v.y = 0;
        d.v.x *= 0.6; d.v.z *= 0.6; d.w.multiplyScalar(0.55);
      }
      const k = d.life / d.max;
      if (k > 0.75) d.obj.scale.setScalar(Math.max(0.001, 1 - (k - 0.75) / 0.25));
      if (d.life >= d.max) {
        if (!d.gone) { d.gone = true; this._smoke(d.obj.position, { vy: 0.3, size: 0.1, sizeEnd: 0.3, life: 0.5, eroStart: 0.2, color: 0xd6d0c4, shadow: 0x8e879a }); }
        d.obj.removeFromParent(); this.debrisList.splice(i, 1);
      }
    }
    this.shake = Math.max(0, this.shake - dt * 0.9);
  }
}

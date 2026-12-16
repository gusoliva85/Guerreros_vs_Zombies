// Props reutilizables del escenario. Cada función "hornea" geometría en un Baker (ver lib.js)
// en coordenadas locales (usa b.group para posicionarlos).
import * as THREE from 'three';
import { roundedBox } from '../../core/toon.js';
import { rng } from './lib.js';

// ---------- Geometrías cacheadas ----------
const G = {};
export const geo = {
  box: () => G.box || (G.box = new THREE.BoxGeometry(1, 1, 1)),
  rbox: (w, h, d, r = 0.04, seg = 2) => { const k = `rb${w}_${h}_${d}_${r}_${seg}`; return G[k] || (G[k] = roundedBox(w, h, d, r, seg)); },
  cyl: (seg = 12) => G['cy' + seg] || (G['cy' + seg] = new THREE.CylinderGeometry(1, 1, 1, seg)),
  cone: (seg = 12) => G['co' + seg] || (G['co' + seg] = new THREE.ConeGeometry(1, 1, seg)),
  sph: (w = 16, h = 12) => G['sp' + w + h] || (G['sp' + w + h] = new THREE.SphereGeometry(1, w, h)),
  hemi: () => G.hemi || (G.hemi = new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2)),
  torus: (t = 0.25, rs = 8, ts = 20) => { const k = `to${t}_${rs}_${ts}`; return G[k] || (G[k] = new THREE.TorusGeometry(1, t, rs, ts)); },
  ico: (d = 0) => G['ic' + d] || (G['ic' + d] = new THREE.IcosahedronGeometry(1, d)),
  dode: () => G.dode || (G.dode = new THREE.DodecahedronGeometry(1, 0)),
};

/** Geometría de saco terrero tipo "almohada" (con cintura en los extremos). */
export function sandbagGeometry() {
  if (G.sandbag) return G.sandbag;
  const g = roundedBox(0.36, 0.15, 0.21, 0.07, THREE.getDetalle && THREE.getDetalle() < 1 ? 2 : 3); // hay cientos: en celular, menos caras
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = Math.pow(Math.abs(x) / 0.18, 2.2);
    p.setY(i, y * (1 - k * 0.38) + (y > 0 ? 0.008 : 0));
    p.setZ(i, z * (1 - k * 0.22));
    p.setX(i, x * (1 + (y > 0 ? 0 : 0.03)));
  }
  g.computeVertexNormals();
  return (G.sandbag = g);
}

/** Matrices de un muro de sacos a lo largo de una polilínea. layers: nº de hileras. */
export function sandbagWall(pts, layers = 2, seed = 1, yAt = () => 0, opt = {}) {
  const R = rng(seed);
  const out = [];
  const step = opt.step ?? 0.33;
  const q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(-(z1 - z0), x1 - x0);
    const n = Math.max(1, Math.round(len / step));
    for (let L = 0; L < layers; L++) {
      const off = (L % 2) * 0.5;
      const count = L % 2 ? n - 1 : n;
      for (let k = 0; k < count; k++) {
        if (opt.skip && opt.skip(L, k, n)) continue;
        const t = (k + 0.5 + off) / n;
        const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
        const sc = 0.92 + R() * 0.16;
        e.set((R() - 0.5) * 0.08, ang + (R() - 0.5) * 0.16, (R() - 0.5) * 0.1);
        q.setFromEuler(e); s.set(sc * (len / n) / 0.33, sc, sc);
        v.set(x + (R() - 0.5) * 0.02, yAt(x, z) + 0.065 + L * 0.122, z + (R() - 0.5) * 0.03);
        out.push(new THREE.Matrix4().compose(v, q, s));
      }
    }
  }
  return out;
}

export function crate(b, p, r = 0, s = 1, col = 0x9c7a4a, label = 0x5d6b33) {
  b.group(p, [0, r, 0], s, () => {
    b.add(geo.rbox(0.4, 0.3, 0.3, 0.03), col, [0, 0.15, 0], 0, 1, 'wood');
    // listones
    for (const x of [-0.17, 0.17]) b.add(geo.rbox(0.05, 0.32, 0.32, 0.015), 0x7a5a32, [x, 0.15, 0], 0, 1, 'plain');
    b.add(geo.rbox(0.18, 0.1, 0.01, 0.01), label, [0, 0.16, 0.152], 0, 1, 'plain');
  });
}

export function ammoBox(b, p, r = 0, s = 1) {
  b.group(p, [0, r, 0], s, () => {
    b.add(geo.rbox(0.34, 0.18, 0.18, 0.025), 0x5f6e34, [0, 0.09, 0]);
    b.add(geo.rbox(0.36, 0.04, 0.2, 0.015), 0x4c5a28, [0, 0.185, 0]);
    b.add(geo.rbox(0.1, 0.025, 0.04, 0.01), 0x2b2b2b, [0, 0.215, 0]);
    b.add(geo.rbox(0.12, 0.06, 0.01, 0.005), 0xf2c94a, [-0.08, 0.1, 0.092]);
  });
}

export function drum(b, p, col = 0xc8452f, tilt = [0, 0, 0], s = 1) {
  b.group(p, tilt, s, () => {
    b.add(geo.cyl(16), col, [0, 0.2, 0], 0, [0.13, 0.4, 0.13]);
    for (const y of [0.1, 0.3]) b.add(geo.torus(0.12, 6, 18), new THREE.Color(col).multiplyScalar(0.7), [0, y, 0], [Math.PI / 2, 0, 0], [0.132, 0.132, 0.13]);
    b.add(geo.cyl(16), new THREE.Color(col).multiplyScalar(0.8), [0, 0.401, 0], 0, [0.115, 0.01, 0.115]);
    b.add(geo.cyl(8), 0x333333, [0.06, 0.408, 0.02], 0, [0.022, 0.02, 0.022]);
    b.add(geo.box(), 0xf5f0e0, [0, 0.2, 0.128], 0, [0.12, 0.07, 0.01]);
  });
}

export function tire(b, p, r = [Math.PI / 2, 0, 0], s = 1) {
  b.add(geo.torus(0.42, 8, 18), 0x2c2c30, p, r, [0.16 * s, 0.16 * s, 0.16 * s]);
}

/** Poste de madera con muesca. */
export function post(b, p, h = 0.6, tilt = [0, 0, 0], col = 0x8a6a42) {
  b.group(p, tilt, 1, () => {
    b.add(geo.cyl(8), col, [0, h / 2, 0], 0, [0.035, h, 0.035], 'plain');
    b.add(geo.cone(8), new THREE.Color(col).multiplyScalar(1.15), [0, h + 0.02, 0], 0, [0.035, 0.05, 0.035]);
  });
}

/** Árbol caricaturesco: devuelve matrices de tronco y copa para instanciar. */
export function treeParts(x, y, z, s, R) {
  const trunk = new THREE.Matrix4().compose(new THREE.Vector3(x, y + 0.35 * s, z), new THREE.Quaternion(), new THREE.Vector3(0.09 * s, 0.7 * s, 0.09 * s));
  const crowns = [];
  const blobs = [[0, 0.95, 0, 0.42], [-0.22, 0.8, 0.08, 0.3], [0.22, 0.82, -0.05, 0.32], [0.05, 1.22, 0.02, 0.3]];
  for (const [bx, by, bz, br] of blobs) {
    const rr = br * s * (0.9 + R() * 0.2);
    crowns.push(new THREE.Matrix4().compose(new THREE.Vector3(x + bx * s, y + by * s, z + bz * s), new THREE.Quaternion(), new THREE.Vector3(rr, rr * 0.92, rr)));
  }
  return { trunk, crowns };
}

/** Pino estilizado (conos apilados). */
export function pineParts(x, y, z, s) {
  const trunk = new THREE.Matrix4().compose(new THREE.Vector3(x, y + 0.2 * s, z), new THREE.Quaternion(), new THREE.Vector3(0.07 * s, 0.4 * s, 0.07 * s));
  const cones = [];
  for (const [h, r, yy] of [[0.6, 0.38, 0.55], [0.5, 0.3, 0.85], [0.4, 0.21, 1.12]]) {
    cones.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y + yy * s, z), new THREE.Quaternion(), new THREE.Vector3(r * s, h * s, r * s)));
  }
  return { trunk, cones };
}

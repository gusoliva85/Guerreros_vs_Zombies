// Piezas compartidas de la tercera tanda (Mundo 3 — Frente Nocturno): versiones "horneadas" (pocas mallas)
// de botas y manos para personajes dobles/apilados, llamas caricaturescas con glow(), brasas,
// y un casco M1 caricaturesco reutilizable.
import {
  THREE, toon, glow, roundedBox, capsule, PAL,
  mesh, grp, sph, cyl, lathe, tube, torus, mitten, lumpy,
} from './_comun.js';
import { bake } from './_comun2.js';

/** Piernas + botas de combate horneadas por material: 3–4 mallas en total (en vez de ~16). */
export function bootsBaked(body, { legMat, bootMat, soleMat, laceMat = null, hipY = 0.15, gap = 0.08, legR = 0.055, bootScale = 1, legs = true }) {
  const sides = [-1, 1];
  const out = {};
  if (legs) out.legs = bake(body, legMat, (g) => { for (const s of sides) mesh(g, capsule(legR, Math.max(0.01, hipY - 0.09), 6, 14), legMat, [0, hipY * 0.5 + 0.045, s * gap]); });
  const at = (g, s) => { const bt = grp(g, [0.012, 0, s * gap]); bt.scale.setScalar(bootScale); return bt; };
  out.boot = bake(body, bootMat, (g) => {
    for (const s of sides) {
      const bt = at(g, s);
      mesh(bt, lathe([[0.05, 0.05], [0.056, 0.08], [0.058, 0.115], [0.062, 0.13]], 18), bootMat, [-0.008, 0, 0]);
      mesh(bt, roundedBox(0.16, 0.075, 0.108, 0.036, 3), bootMat, [0.018, 0.048, 0]);
      mesh(bt, sph(0.055, 16, 12), bootMat, [0.072, 0.04, 0], [0, 0, 0], [0.75, 0.68, 0.98]);
    }
  });
  out.sole = bake(body, soleMat, (g) => {
    for (const s of sides) {
      const bt = at(g, s);
      mesh(bt, roundedBox(0.182, 0.026, 0.12, 0.012, 2), soleMat, [0.024, 0.013, 0]);
      mesh(bt, torus(0.061, 0.009, 6, 20), soleMat, [-0.008, 0.128, 0], [Math.PI / 2, 0, 0]);
    }
  }, { outline: 0.008 });
  if (laceMat) out.lace = bake(body, laceMat, (g) => { for (const s of sides) mesh(at(g, s), roundedBox(0.07, 0.016, 0.05, 0.008, 2), laceMat, [0.04, 0.086, 0], [0, 0, -0.45]); }, { outline: 0.005 });
  return out;
}

/** Mano con dedos (como mitten) horneada en UNA malla. Devuelve el grupo (origen = palma). */
export function handBaked(parent, mat, size = 0.05, side = 1, p = [0, 0, 0], o = {}) {
  const h = grp(parent, p);
  bake(h, mat, (g) => mitten(g, mat, size, side, [0, 0, 0], { mitt: o.mitt }), { outline: 0.007 });
  return h;
}

/** Casco M1 caricaturesco: cúpula + ala + banda; 2–3 mallas. Devuelve el grupo. */
export function helmetM1(parent, mat, rimMat, R = 0.24, p = [0, 0, 0], o = {}) {
  const g = grp(parent, p);
  mesh(g, new THREE.SphereGeometry(R, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), mat, [0, 0, 0], [0, 0, 0], [1.02, o.tall ?? 0.9, 1]);
  mesh(g, lathe([[R * 0.97, 0.01], [R * 1.07, -0.012], [R * 1.16, -0.03], [R * 1.11, -0.04], [R * 0.96, -0.02]], 28), rimMat);
  if (o.band) mesh(g, torus(R * 0.99, 0.013, 6, 28), o.band, [0, R * 0.25, 0], [Math.PI / 2, 0, 0]);
  return g;
}

// ---------- Fuego caricaturesco ----------
let _flameGeo = null;
/** Lengua de fuego (gota retorcida), altura 1, base en y=0. Cacheada. */
export function flameGeo() {
  if (_flameGeo) return _flameGeo;
  const g = lathe([[0, 0], [0.32, 0.06], [0.46, 0.2], [0.44, 0.36], [0.33, 0.55], [0.18, 0.76], [0.06, 0.93], [0, 1]], 12);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), x = p.getX(i), z = p.getZ(i);
    const a = y * 2.2, c = Math.cos(a), s = Math.sin(a);
    p.setXYZ(i, x * c - z * s + Math.sin(y * 3.5) * 0.12 * y, y, x * s + z * c);
  }
  g.computeVertexNormals();
  _flameGeo = g;
  return g;
}

/**
 * Racimo de llamas con capas (rojo exterior, naranja, núcleo amarillo) usando glow().
 * o: { n, r (radio de reparto), h (altura), w (anchura), seed }
 * Devuelve { g, update(t, k) } — k = intensidad (0 apagado, 1 normal, >1 avivado).
 */
export function flames(parent, p = [0, 0, 0], o = {}) {
  const g = grp(parent, p);
  const n = o.n ?? 5, R = o.r ?? 0.06, H = o.h ?? 0.3, W = o.w ?? 0.12;
  // capas: exterior y media semitransparentes para que el núcleo amarillo se lea a través
  const mOut = glow(o.outer ?? 0xff4a14, 1.6, { transparent: true, opacity: o.outerA ?? 0.72, depthWrite: false });
  const mMid = glow(o.mid ?? 0xff9a1e, 2.0, { transparent: true, opacity: 0.85, depthWrite: false });
  const mIn = glow(o.inner ?? 0xffe36a, 2.4);
  const tongues = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (o.seed ?? 0), rr = i === 0 ? 0 : R;
    const hh = H * (i === 0 ? 1 : 0.62 + ((i * 37) % 10) / 30);
    const t = grp(g, [Math.cos(a) * rr, 0, Math.sin(a) * rr]);
    mesh(t, flameGeo(), mOut, [0, 0, 0], [0, 0, 0], [W, hh, W]);
    mesh(t, flameGeo(), mMid, [0.004, 0.0, 0.004], [0, 1, 0], [W * 0.72, hh * 0.78, W * 0.72]);
    if (i < (o.cores ?? 3)) mesh(t, flameGeo(), mIn, [0.008, 0.0, 0.008], [0, 2, 0], [W * 0.45, hh * 0.5, W * 0.45]);
    tongues.push({ t, hh, a, ph: i * 1.7 + (o.seed ?? 0), lean: i === 0 ? 0 : 0.25 });
  }
  return {
    g, tongues,
    update(t, k = 1) {
      g.visible = k > 0.01;
      for (const q of tongues) {
        const f = 0.8 + 0.25 * Math.sin(t * 13 + q.ph) + 0.12 * Math.sin(t * 29 + q.ph * 2.3);
        q.t.scale.set(k * (1 + 0.12 * Math.sin(t * 17 + q.ph)), k * f, k * (1 + 0.12 * Math.cos(t * 15 + q.ph)));
        q.t.rotation.set(Math.sin(q.a) * q.lean + Math.sin(t * 7 + q.ph) * 0.12, t * 2 + q.ph, -Math.cos(q.a) * q.lean + Math.cos(t * 9 + q.ph) * 0.12);
      }
    },
  };
}

/** Brasas/chispas que suben: n esferitas glow. update(t, k, up=0.4) */
export function embers(parent, p = [0, 0, 0], n = 6, o = {}) {
  const g = grp(parent, p);
  const list = [];
  for (let i = 0; i < n; i++) {
    const m = mesh(g, sph(o.size ?? 0.012, 6, 5), glow(i % 2 ? 0xffb030 : 0xff6a1a, 3, { transparent: true }));
    m.userData.noOutline = true; list.push(m);
  }
  return {
    g,
    update(t, k = 1, up = o.up ?? 0.45, spread = o.spread ?? 0.08) {
      list.forEach((m, i) => {
        const u = (t * (0.5 + (i % 3) * 0.15) + i / n) % 1;
        m.position.set(Math.sin(u * 7 + i * 2.1) * spread * (0.4 + u), u * up * (0.6 + k * 0.4), Math.cos(u * 5 + i * 1.3) * spread * (0.4 + u));
        m.scale.setScalar((1 - u) * (0.6 + k * 0.5));
        m.material.opacity = 1 - u * u;
        m.visible = k > 0.01;
      });
    },
  };
}

/** Bocadillo de humo/vapor: n bolitas lumpy semitransparentes. update(t, k) */
export function puffs(parent, p = [0, 0, 0], n = 4, o = {}) {
  const g = grp(parent, p);
  const mat = glow(o.color ?? 0xf4f4f0, o.bright ?? 0.95, { transparent: true, opacity: 0.6, depthWrite: false });
  const list = [];
  for (let i = 0; i < n; i++) { const m = mesh(g, lumpy(sph(o.r ?? 0.035, 12, 10), 0.22, 70, i), mat.clone()); m.userData.noOutline = true; list.push(m); }
  return {
    g,
    update(t, k = 1) {
      list.forEach((m, i) => {
        const u = (t * (o.speed ?? 0.5) + i / n) % 1;
        m.position.set(Math.sin(u * 5 + i * 2) * 0.03 + u * (o.drift ?? 0), u * (o.up ?? 0.3), Math.cos(u * 4 + i) * 0.03);
        m.scale.setScalar((0.5 + u * 1.1) * (0.6 + k * 0.4));
        m.material.opacity = (o.alpha ?? 0.45) * Math.sin(u * Math.PI) * k;
        m.visible = k > 0.01;
      });
    },
  };
}

export { bake };

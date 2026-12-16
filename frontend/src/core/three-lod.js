// "three" con nivel de detalle ajustable para los modelos (src/models/**).
// vite.config.js redirige `import * as THREE from 'three'` de los modelos a este módulo: exporta todo three
// igual, pero las geometrías primitivas usan menos segmentos según DETALLE (1 = original).
// Los personajes miden ~80 px en pantalla: la mayoría de los segmentos originales no se llegan a ver.
import * as T from 'three';
export * from 'three';

let DETALLE = 1;
/** Factor de segmentos (0.3–1). Se aplica a las geometrías creadas desde ese momento. */
export function setDetalle(f) { DETALLE = Math.max(0.3, Math.min(1, f)); }
export function getDetalle() { return DETALLE; }
const seg = (v, def, min) => { const n = v === undefined ? def : v; return DETALLE >= 1 ? n : Math.max(min, Math.round(n * DETALLE)); };
const seg1 = (v, def) => { const n = v === undefined ? def : v; return DETALLE >= 1 ? n : Math.max(1, Math.round(n * DETALLE)); };

export class SphereGeometry extends T.SphereGeometry {
  constructor(r, w, h, ...rest) { super(r, seg(w, 32, 6), seg(h, 16, 4), ...rest); }
}
export class CylinderGeometry extends T.CylinderGeometry {
  constructor(rt, rb, h, rad, hs, ...rest) { super(rt, rb, h, seg(rad, 32, 6), seg1(hs, 1), ...rest); }
}
export class ConeGeometry extends T.ConeGeometry {
  constructor(r, h, rad, hs, ...rest) { super(r, h, seg(rad, 32, 5), seg1(hs, 1), ...rest); }
}
export class TorusGeometry extends T.TorusGeometry {
  constructor(R, t, rs, ts, ...rest) { super(R, t, seg(rs, 12, 4), seg(ts, 48, 8), ...rest); }
}
export class TubeGeometry extends T.TubeGeometry {
  constructor(path, ts, r, rs, ...rest) { super(path, seg(ts, 64, 4), r, seg(rs, 8, 4), ...rest); }
}
export class CapsuleGeometry extends T.CapsuleGeometry {
  constructor(r, h, cs, rs, ...rest) { super(r, h, seg(cs, 4, 2), seg(rs, 8, 6), ...rest); }
}
export class CircleGeometry extends T.CircleGeometry {
  constructor(r, s, ...rest) { super(r, seg(s, 32, 6), ...rest); }
}
export class RingGeometry extends T.RingGeometry {
  constructor(a, b, ts, ...rest) { super(a, b, seg(ts, 32, 6), ...rest); }
}
export class LatheGeometry extends T.LatheGeometry {
  constructor(pts, s, ...rest) { super(pts, seg(s, 12, 6), ...rest); }
}
export class BoxGeometry extends T.BoxGeometry {
  constructor(w, h, d, ws, hs, ds) { super(w, h, d, seg1(ws, 1), seg1(hs, 1), seg1(ds, 1)); }
}
export class PlaneGeometry extends T.PlaneGeometry {
  constructor(w, h, ws, hs) { super(w, h, seg1(ws, 1), seg1(hs, 1)); }
}
export class ExtrudeGeometry extends T.ExtrudeGeometry {
  constructor(shapes, o = {}) {
    super(shapes, DETALLE >= 1 ? o : { ...o, curveSegments: seg(o.curveSegments, 12, 3), bevelSegments: seg(o.bevelSegments, 3, 1) });
  }
}
export class ShapeGeometry extends T.ShapeGeometry {
  constructor(shapes, cs) { super(shapes, seg(cs, 12, 3)); }
}

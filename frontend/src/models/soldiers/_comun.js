// Piezas y utilidades compartidas por los 5 soldados (anatomía chibi, cara, brazos "rubber hose",
// botas, manos, envolventes de animación). Todo se construye con la librería toon.js.
import * as THREE from 'three';
import { toon, glow, outline, shadows, roundedBox, capsule, cartoonEyes, camoTexture, paintedTexture } from '../../core/toon.js';

export { THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture };

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

// ---------- Paleta coherente del ejército ----------
export const PAL = {
  skinLight: 0xf7c9a2, skinTan: 0xe4a877, skinDeep: 0xb7754c, skinOld: 0xf0bfa0,
  blush: 0xff7f86, nose: 0xf0a07c,
  olive: 0x6f7d38, oliveDark: 0x4a5426, khaki: 0xc9b37a,
  leather: 0x7b4a2a, leatherDark: 0x4e2e1c, boot: 0x3b2b26, sole: 0x221a1a,
  metal: 0x3e4552, metalLight: 0x8a94a6, brass: 0xe0aa3c, gold: 0xf2c23a,
  mouth: 0x5a1820, tongue: 0xff6d7a, teeth: 0xfffaf0, ink: 0x1a1220,
};

export const CAMO_OLIVE = ['#76863e', '#56632a', '#9c9d5a', '#3d4524'];

// ---------- Construcción ----------
export function mesh(parent, geo, mat, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(p[0], p[1], p[2]);
  m.rotation.set(r[0], r[1], r[2]);
  if (typeof s === 'number') m.scale.setScalar(s); else m.scale.set(s[0], s[1], s[2]);
  parent.add(m);
  return m;
}
export function grp(parent, p = [0, 0, 0], r = [0, 0, 0]) {
  const g = new THREE.Group();
  g.position.set(p[0], p[1], p[2]); g.rotation.set(r[0], r[1], r[2]);
  parent.add(g); return g;
}
export const sph = (r, w = 20, h = 16) => new THREE.SphereGeometry(r, w, h);
export const cyl = (rt, rb, h, seg = 16, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
export const lathe = (pts, seg = 22, phiStart = 0, phiLen = Math.PI * 2) =>
  new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, phiStart, phiLen);
export function tube(pts, r, tub = 24, rad = 8, closed = false) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), closed);
  return new THREE.TubeGeometry(c, tub, r, rad, closed);
}
export const torus = (R, r, rs = 8, ts = 24, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, rs, ts, arc);
/** Clona una textura cacheada con repetición propia (comparte la imagen). */
export function rep(tex, rx, ry) {
  const t = tex.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; return t;
}
/** Deforma una geometría con ruido suave (pelo, nubes, pelusa). */
export function lumpy(geo, amt = 0.15, freq = 9, seed = 1) {
  const p = geo.attributes.position; const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * freq + seed) * Math.sin(v.y * freq * 1.3 + seed * 2) * Math.sin(v.z * freq * 0.9 + seed * 3);
    v.multiplyScalar(1 + n * amt);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}
/** Toro "esponjoso" con festones regulares (pelo de capucha, puños, nubes de humo en anillo). */
export function puffyTorus(R, r, n = 14, amp = 0.35, rs = 10, ts = 64) {
  const g = new THREE.TorusGeometry(R, r, rs, ts);
  const p = g.attributes.position; const v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const th = Math.atan2(v.y, v.x);
    c.set(Math.cos(th) * R, Math.sin(th) * R, 0);
    const f = 1 + amp * (Math.pow(Math.abs(Math.cos(th * n * 0.5)), 1.5) - 0.5);
    v.sub(c).multiplyScalar(f).add(c);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/** Estrella plana (fogonazo) en el plano XY. */
export function starGeo(rOut, rIn, n = 8) {
  const s = new THREE.Shape();
  for (let i = 0; i <= n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2, r = i % 2 ? rIn : rOut;
    i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ShapeGeometry(s);
}

// ---------- Miembros "rubber hose" ----------
/** Malla cápsula estirable entre dos puntos (en el espacio de su padre). */
export function limb(parent, radius, mat, len0 = 0.2) {
  const m = new THREE.Mesh(capsule(radius, len0, 6, 12), mat);
  m.userData.len = len0 + radius * 2;
  parent.add(m); return m;
}
export function stretch(m, a, b, thick = 1) {
  _d.subVectors(b, a); const len = Math.max(1e-4, _d.length());
  m.position.copy(a).addScaledVector(_d, 0.5);
  m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / len));
  m.scale.set(thick, len / m.userData.len, thick);
}
/**
 * Brazo de dos piezas (manga + antebrazo/guante) que une un ancla de hombro con un ancla de mano,
 * vivan donde vivan en la jerarquía. Llamar arm.solve() tras posar (con matrices actualizadas).
 */
export function makeArm(parent, shoulder, hand, sleeveMat, skinMat, { r = 0.045, sleeve = 0.62, sleeveR = 1.25, cuff = null, cuffAt = null, cuffR = null } = {}) {
  const sl = limb(parent, r * sleeveR, sleeveMat);
  const fa = limb(parent, r, skinMat);
  let cf = null;
  if (cuff) { cf = new THREE.Mesh(torus(cuffR ?? r * sleeveR * 0.95, r * 0.35, 6, 14), cuff); parent.add(cf); }
  const A = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Vector3();
  return {
    sleeve: sl, fore: fa,
    solve() {
      shoulder.getWorldPosition(A); parent.worldToLocal(A);
      hand.getWorldPosition(B); parent.worldToLocal(B);
      M.lerpVectors(A, B, sleeve);
      stretch(sl, A, M);
      _a.lerpVectors(A, B, sleeve * 0.85);
      stretch(fa, _a, B);
      if (cf) { cf.position.lerpVectors(A, B, cuffAt ?? sleeve); _b.subVectors(B, A).normalize(); cf.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), _b); }
    },
  };
}

/**
 * Mano caricaturesca con dedos definidos (puño agarrando): palma + 4 dedos curvados + pulgar.
 * Con { mitt: true } hace una manopla (dedos juntos + pulgar). Origen = centro de la palma.
 */
export function mitten(parent, mat, size = 0.055, side = 1, p = [0, 0, 0], o = {}) {
  const h = grp(parent, p);
  const s = size;
  mesh(h, sph(s, 18, 14), mat, [0, 0, 0], [0, 0, 0], [1.0, 0.86, 1.08]);
  if (o.mitt) {
    mesh(h, sph(s * 0.82, 16, 12), mat, [s * 0.45, -s * 0.12, 0], [0, 0, 0], [0.9, 0.85, 1.12]);
  } else {
    for (let i = 0; i < 4; i++) {
      const z = (i - 1.5) * s * 0.46;
      const f = mesh(h, capsule(s * 0.24, s * 0.34, 4, 10), o.fingerMat ?? mat, [s * 0.72, -s * 0.12 - Math.abs(i - 1.5) * s * 0.04, z], [0, 0, Math.PI / 2 + 0.45]);
      f.userData.outlineThickness = 0.006;
    }
    if (o.knuckle) mesh(h, roundedBox(s * 0.5, s * 0.35, s * 1.6, s * 0.15, 1), o.knuckle, [s * 0.35, s * 0.55, 0], [0, 0, -0.3]).userData.outlineThickness = 0.005;
  }
  const th = mesh(h, capsule(s * 0.26, s * 0.4, 4, 10), mat, [s * 0.45, s * 0.42, s * 0.55 * side], [side * 0.5, 0, -0.9]);
  th.userData.outlineThickness = 0.006;
  return h;
}

/** Textura de cuero de bota con pliegues pintados. */
export function bootTex(key, base = '#3b2b26') {
  return paintedTexture('boot_' + key, 256, (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0.25)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 3; g.lineCap = 'round';
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(s * (0.15 + i * 0.13), s * 0.35); g.quadraticCurveTo(s * (0.2 + i * 0.13), s * 0.5, s * (0.12 + i * 0.13), s * 0.62); g.stroke(); }
    g.strokeStyle = 'rgba(255,230,200,0.35)'; g.setLineDash([5, 5]); g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, s * 0.82); g.lineTo(s, s * 0.82); g.stroke();
  });
}
/** Lengüeta con cordones cruzados. */
export function laceTex(key, base = '#3b2b26', lace = '#d8c8a0') {
  return paintedTexture('lace_' + key, 128, (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(s * 0.3, 0, s * 0.4, s);
    g.strokeStyle = lace; g.lineWidth = s * 0.07; g.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const y = s * (0.15 + i * 0.22);
      g.beginPath(); g.moveTo(s * 0.25, y); g.lineTo(s * 0.75, y + s * 0.16); g.stroke();
      g.beginPath(); g.moveTo(s * 0.75, y); g.lineTo(s * 0.25, y + s * 0.16); g.stroke();
    }
    g.fillStyle = '#c8c8c8';
    for (let i = 0; i < 5; i++) for (const x of [0.22, 0.78]) { g.beginPath(); g.arc(s * x, s * (0.15 + i * 0.2), s * 0.04, 0, 7); g.fill(); }
  });
}

/** Piernas cortas + botas de combate con cordones, puntera y tacón. Devuelve {legs:[...], boots:[...]} */
export function legsAndBoots(body, { legMat, bootMat, soleMat, hipY = 0.17, gap = 0.085, legR = 0.055, bootScale = 1, cuffMat = null, laceMat = null, kneeMat = null }) {
  const out = { legs: [], boots: [] };
  for (const s of [-1, 1]) {
    const leg = mesh(body, capsule(legR, Math.max(0.01, hipY - 0.09), 6, 14), legMat, [0, hipY * 0.5 + 0.045, s * gap]);
    const bt = grp(body, [0.012, 0, s * gap]);
    bt.scale.setScalar(bootScale);
    mesh(bt, lathe([[0.05, 0.05], [0.056, 0.08], [0.058, 0.115], [0.062, 0.13]], 18), bootMat, [-0.008, 0, 0]);
    mesh(bt, roundedBox(0.16, 0.075, 0.108, 0.036, 3), bootMat, [0.018, 0.048, 0]);
    mesh(bt, sph(0.055, 16, 12), bootMat, [0.072, 0.04, 0], [0, 0, 0], [0.75, 0.68, 0.98]);
    mesh(bt, roundedBox(0.182, 0.026, 0.12, 0.012, 2), soleMat, [0.024, 0.013, 0]);
    mesh(bt, roundedBox(0.05, 0.02, 0.11, 0.008, 1), soleMat, [-0.045, 0.004, 0]).userData.noOutline = true;
    if (laceMat) mesh(bt, roundedBox(0.07, 0.016, 0.05, 0.008, 2), laceMat, [0.04, 0.086, 0], [0, 0, -0.45]).userData.outlineThickness = 0.005;
    if (cuffMat) mesh(bt, puffyTorus(0.06, 0.024, 10, 0.5, 8, 40), cuffMat, [-0.008, 0.125, 0], [Math.PI / 2, 0, 0]);
    else mesh(bt, torus(0.061, 0.009, 6, 20), soleMat, [-0.008, 0.128, 0], [Math.PI / 2, 0, 0]).userData.outlineThickness = 0.005;
    if (kneeMat) mesh(body, sph(legR * 0.85, 14, 10), kneeMat, [legR * 0.75, hipY * 0.62, s * gap], [0, 0, 0], [0.55, 0.9, 0.95]);
    out.legs.push(leg); out.boots.push(bt);
  }
  return out;
}

// ---------- Equipo (cartucheras, granadas, radios...) ----------
/** Cartuchera con solapa y broche. */
export function pouch(parent, mat, flapMat, p, r = [0, 0, 0], w = 0.06, h = 0.06, d = 0.035, snap = null) {
  const g = grp(parent, p, r);
  mesh(g, roundedBox(d, h, w, Math.min(d, w) * 0.3, 2), mat);
  const f = mesh(g, roundedBox(d * 1.12, h * 0.38, w * 1.06, Math.min(d, w) * 0.25, 2), flapMat, [d * 0.06, h * 0.33, 0]);
  f.userData.outlineThickness = 0.006;
  if (snap) mesh(g, sph(w * 0.09, 8, 6), snap, [d * 0.62, h * 0.18, 0]).userData.noOutline = true;
  return g;
}
/** Granada de mano caricaturesca (cuerpo de piña, espoleta, palanca y anilla). */
export function grenade(parent, bodyMat, metalMat, p, r = [0, 0, 0], sc = 1) {
  const g = grp(parent, p, r); g.scale.setScalar(sc);
  mesh(g, sph(0.03, 16, 12), bodyMat, [0, 0, 0], [0, 0, 0], [0.9, 1.08, 0.9]);
  mesh(g, cyl(0.013, 0.015, 0.022, 10), metalMat, [0, 0.036, 0]);
  const lv = mesh(g, roundedBox(0.008, 0.05, 0.014, 0.003, 1), metalMat, [0.022, 0.018, 0], [0, 0, -0.2]); lv.userData.outlineThickness = 0.004;
  const ring = mesh(g, torus(0.011, 0.0025, 4, 12), metalMat, [-0.016, 0.045, 0], [0, 0.4, 0]); ring.userData.noOutline = true;
  return g;
}
export function grenadeTex() {
  return paintedTexture('grenadeBody', 128, (g, s) => {
    g.fillStyle = '#56632a'; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 4;
    for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, i * s / 6); g.lineTo(s, i * s / 6); g.stroke(); g.beginPath(); g.moveTo(i * s / 6, 0); g.lineTo(i * s / 6, s); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,0.12)';
    for (let x = 0; x < 6; x++) for (let y = 0; y < 6; y++) g.fillRect(x * s / 6 + 4, y * s / 6 + 4, 6, 6);
  }, { repeat: true });
}
/** Radio de campaña con antena flexible. */
export function radio(parent, mat, darkMat, p, r = [0, 0, 0]) {
  const g = grp(parent, p, r);
  mesh(g, roundedBox(0.07, 0.11, 0.1, 0.018, 2), mat);
  mesh(g, roundedBox(0.012, 0.05, 0.06, 0.005, 1), darkMat, [0.035, 0.01, 0]).userData.outlineThickness = 0.004;
  mesh(g, cyl(0.012, 0.012, 0.02, 10), darkMat, [0.0, 0.064, 0.03]);
  const ant = mesh(g, tube([[0, 0.06, -0.03], [-0.01, 0.15, -0.035], [-0.04, 0.24, -0.03], [-0.08, 0.3, -0.02]], 0.0045, 12, 4), darkMat);
  mesh(g, sph(0.009, 8, 6), darkMat, [-0.08, 0.3, -0.02]).userData.noOutline = true;
  return { g, ant };
}
/** Remaches: pequeñas esferas sin contorno. */
export function rivets(parent, mat, pts, r = 0.006) {
  for (const p of pts) mesh(parent, sph(r, 6, 5), mat, p).userData.noOutline = true;
}

/**
 * Tela pintada a mano (≤512 px): base lisa o camuflaje en mosaico, trama, pliegues sombreados,
 * costuras con pespunte, bolsillos con solapa y botón, y un callback `extra(g, s)` para parches/rótulos.
 * Mapeo en torsos lathe: u=0 lado derecho (+Z, cámara), u=0.25 frente (+X), v=0 abajo.
 */
export function fabricTex(key, o = {}) {
  return paintedTexture('fab_' + key, o.size ?? 512, (g, s) => {
    if (o.camo) {
      const img = camoTexture(o.camo, o.seed ?? 1).image; const nx = o.tile ?? 3, ny = o.tileY ?? 2;
      for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) g.drawImage(img, (x * s) / nx, (y * s) / ny, s / nx + 1, s / ny + 1);
    } else { g.fillStyle = o.base ?? '#6f7d38'; g.fillRect(0, 0, s, s); }
    // trama
    for (let i = 0; i < 5000; i++) {
      g.fillStyle = i % 2 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.055)';
      g.fillRect((i * 97.31) % s, (i * 57.17 + (i % 13) * 7) % s, 2, 1.5);
    }
    // sombreado pintado: oscurece abajo y arriba (oclusión), luz en el centro
    const vg = g.createLinearGradient(0, 0, 0, s);
    vg.addColorStop(0, 'rgba(0,0,0,0.18)'); vg.addColorStop(0.18, 'rgba(0,0,0,0)'); vg.addColorStop(0.55, 'rgba(255,255,255,0.05)');
    vg.addColorStop(0.88, 'rgba(0,0,0,0.05)'); vg.addColorStop(1, 'rgba(0,0,0,0.28)');
    g.fillStyle = vg; g.fillRect(0, 0, s, s);
    // pliegues
    g.lineCap = 'round';
    let sd = (o.seed ?? 1) * 7.13;
    const rnd = () => ((sd = (sd * 9301 + 49297) % 233280) / 233280);
    const nf = o.folds ?? 14;
    for (let i = 0; i < nf; i++) {
      const x = rnd() * s, y = s * (0.15 + rnd() * 0.75), len = s * (0.06 + rnd() * 0.1), a = (rnd() - 0.5) * 1.2 + (o.foldAngle ?? 0);
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      g.filter = 'blur(2px)';
      g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 5 + rnd() * 5;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + x2) / 2 + 8, (y + y2) / 2 - 8, x2, y2); g.stroke();
      g.strokeStyle = 'rgba(255,255,240,0.14)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x + 5, y - 5); g.quadraticCurveTo((x + x2) / 2 + 13, (y + y2) / 2 - 13, x2 + 5, y2 - 5); g.stroke();
      g.filter = 'none';
    }
    const stitch = o.stitch ?? 'rgba(255,240,200,0.55)';
    const seam = (x1, y1, x2, y2) => {
      g.setLineDash([]); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      g.setLineDash([7, 6]); g.strokeStyle = stitch; g.lineWidth = 2;
      const dx = y2 - y1 ? 6 : 0, dy = x2 - x1 ? 6 : 0;
      g.beginPath(); g.moveTo(x1 + dx, y1 + dy); g.lineTo(x2 + dx, y2 + dy); g.stroke();
      g.setLineDash([]);
    };
    for (const u of o.seamsU ?? []) seam(u * s, 0, u * s, s);
    for (const v of o.seamsV ?? []) seam(0, (1 - v) * s, s, (1 - v) * s);
    for (const pk of o.pockets ?? []) {
      const w = pk.w * s, h = pk.h * s, x = pk.u * s - w / 2, y = (1 - pk.v) * s - h / 2;
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x + 3, y + 4, w, h);
      g.fillStyle = pk.color ?? 'rgba(255,255,255,0.06)'; g.fillRect(x, y, w, h);
      g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 2.5; g.strokeRect(x, y, w, h);
      g.setLineDash([5, 4]); g.strokeStyle = stitch; g.lineWidth = 1.8; g.strokeRect(x + 5, y + 5, w - 10, h - 10); g.setLineDash([]);
      if (pk.flap !== false) {
        g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x - 2, y - 2, w + 4, h * 0.38 + 5);
        g.fillStyle = pk.flapColor ?? 'rgba(255,255,255,0.05)'; g.fillRect(x - 2, y - 2, w + 4, h * 0.38);
        g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2.5; g.strokeRect(x - 2, y - 2, w + 4, h * 0.38);
        g.fillStyle = pk.button ?? '#2a2418'; g.beginPath(); g.arc(x + w / 2, y + h * 0.3, Math.max(3, w * 0.07), 0, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(x + w / 2 - 1.5, y + h * 0.3 - 1.5, Math.max(1, w * 0.025), 0, 7); g.fill();
      }
    }
    if (o.extra) o.extra(g, s);
  });
}
/** Rótulo bordado (cinta de nombre). */
export function nameTape(key, text, bg = '#3d4524', fg = '#f2e6c8') {
  return paintedTexture('tape_' + key, 256, (g, s) => {
    g.fillStyle = bg; g.fillRect(0, 0, s, s);
    g.fillStyle = fg; g.font = `bold ${s * 0.36}px Arial Black, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, s / 2, s / 2 + 4, s * 0.9);
    g.setLineDash([8, 6]); g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 4; g.strokeRect(10, s * 0.18, s - 20, s * 0.64);
  });
}
/** Torso lathe suave: interpola el perfil (Catmull-Rom) con puntos equiespaciados ⇒ silueta HD y UV v uniforme. */
export function smoothLathe(pts, n = 28, seg = 32, phiStart = 0, phiLen = Math.PI * 2) {
  const c = new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y)));
  const sp = c.getSpacedPoints(n).map((v) => new THREE.Vector2(Math.max(0, v.x), v.y));
  return new THREE.LatheGeometry(sp, seg, phiStart, phiLen);
}

// ---------- Cara ----------
/**
 * Construye ojos, cejas, nariz, boca, orejas y rubor sobre una cabeza esférica de radio R
 * centrada en el origen de `head`. La cara mira a +X.
 */
export function buildFace(head, skinMat, o = {}) {
  const R = o.R ?? 0.19;
  const face = grp(head, [0, 0, 0], [0, Math.PI / 2, 0]); // +Z de la cara = +X del personaje
  // ax > 0 hacia el lado derecho del personaje (+Z local de la cabeza = -X de la cara)
  const at = (ax, ay, out = 0) => {
    const c = Math.cos(ay), rr = R + out;
    return new THREE.Vector3(-Math.sin(ax) * c * rr, Math.sin(ay) * rr, Math.cos(ax) * c * rr);
  };
  const orient = (m, ax, ay, roll = 0) => { m.rotation.order = 'YXZ'; m.rotation.set(-ay, -ax, roll); };
  const place = (m, ax, ay, out = 0, roll = 0) => { m.position.copy(at(ax, ay, out)); orient(m, ax, ay, roll); return m; };

  const res = { face, at, place, R };
  // Ojos
  const es = o.eyeSize ?? 0.058;
  const eyes = cartoonEyes({ size: es, gap: o.eyeGap ?? 0.07, iris: o.iris ?? 0x2a1a10, white: o.white ?? 0xdde2ea });
  const eyeY = o.eyeY ?? 0.18;
  eyes.position.set(0, Math.sin(eyeY) * R, Math.cos(eyeY) * R - es * 0.42 + (o.eyeOut ?? 0));
  face.add(eyes);
  res.eyes = eyes;
  res.eyeL = eyes.children[0]; res.eyeR = eyes.children[1]; // L: -X cara (der. personaje)
  res.blink = (v) => { for (const e of eyes.children) { const b = e.userData.s ?? 1; e.scale.set(b, b * Math.max(0.08, 1 - v), b); } };
  for (const e of eyes.children) {
    e.rotation.y = Math.sign(e.position.x) * 0.22;
    if (o.pupil) e.children[1].scale.multiplyScalar(o.pupil);
  }
  // Párpados (personalidad)
  if (o.lidMat) {
    res.lids = [];
    for (const e of eyes.children) {
      const piv = grp(e, [0, 0, 0]);
      const lid = mesh(piv, new THREE.SphereGeometry(es * 1.1, 16, 8, 0, Math.PI * 2, 0, Math.PI * (o.lid ?? 0.42)), o.lidMat, [0, 0, 0], [0, 0, 0], [1.02, 1.17, 0.85]);
      piv.rotation.x = -0.15;
      piv.rotation.z = Math.sign(e.position.x) * (o.lidTilt ?? 0);
      res.lids.push(piv);
      lid.userData.outlineThickness = 0.008;
    }
  }
  // Cejas
  if (o.browMat) {
    res.brows = [];
    for (const s of [1, -1]) {
      const piv = new THREE.Group(); face.add(piv);
      place(piv, s * (o.browX ?? 0.36), o.browY ?? 0.52, 0.006);
      const len = o.browLen ?? 0.065, th = o.browThick ?? 0.016;
      const b = mesh(piv, capsule(th, len, 4, 8), o.browMat, [0, 0, 0], [0, 0, Math.PI / 2]);
      b.scale.set(1, 1, 0.7);
      piv.rotation.z = s * (o.browTilt ?? 0);
      piv.userData.baseRoll = piv.rotation.z; piv.userData.baseY = piv.position.y;
      res.brows.push(piv);
    }
  }
  // Nariz
  if (o.noseR !== 0) {
    const nr = o.noseR ?? 0.04;
    res.nose = place(mesh(face, sph(nr, 14, 12), o.noseMat ?? skinMat), 0, o.noseY ?? -0.05, -nr * 0.25);
    res.nose.scale.set(1.1, 0.9, 1);
    if (o.nostrils !== false) {
      const nm = toon(0x7a3a30, { rimStrength: 0 });
      for (const sx of [-1, 1]) {
        const n = mesh(res.nose, sph(nr * 0.2, 8, 6), nm, [sx * nr * 0.38, -nr * 0.55, nr * 0.55], [0, 0, 0], [1.2, 0.7, 0.8]);
        n.userData.noOutline = true;
      }
    }
  }
  // Orejas
  if (o.ears !== false) {
    res.ears = [];
    for (const s of [-1, 1]) {
      const e = mesh(head, sph(o.earR ?? 0.05, 16, 12), skinMat, [-0.015, -0.01, s * R * 0.96], [0, 0, 0], [0.6, 1, 0.45]);
      const inner = mesh(e, sph((o.earR ?? 0.05) * 0.62, 12, 8), o.earInner ?? toon(0xd88a70, { rimStrength: 0 }), [0.012, 0, s * 0.012 / 0.45 * 0.6], [0, 0, 0], [0.7, 0.85, 0.6]);
      inner.userData.noOutline = true;
      res.ears.push(e);
    }
  }
  // Rubor
  if (o.blushMat) {
    for (const s of [-1, 1]) {
      const c = place(mesh(face, sph(0.036 * (o.blushSize ?? 1), 12, 8), o.blushMat), s * 0.52, o.blushY ?? -0.12, -0.012);
      c.scale.set(1.25, 0.8, 0.35); c.userData.noOutline = true;
    }
  }
  // Boca
  const mt = o.mouth ?? 'grin';
  if (mt) {
    const mouth = new THREE.Group(); face.add(mouth);
    place(mouth, o.mouthX ?? 0, o.mouthY ?? -0.36, (o.mouthOut ?? 0) - 0.012, o.mouthRoll ?? 0);
    const w = o.mouthW ?? 0.06;
    const mm = toon(PAL.mouth, { rimStrength: 0 });
    if (mt === 'grin') {
      mesh(mouth, new THREE.SphereGeometry(w, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mm, [0, 0, 0], [0, 0, 0], [1, o.mouthH ?? 0.75, 0.42]);
      const teeth = mesh(mouth, roundedBox(w * 1.55, w * 0.26, w * 0.4, w * 0.1, 1), toon(o.teethColor ?? PAL.teeth, { rimStrength: 0.05 }), [0, -w * 0.12, w * 0.12]);
      teeth.userData.noOutline = true; res.teeth = teeth;
      const tg = mesh(mouth, sph(w * 0.42, 10, 8), toon(PAL.tongue, { rimStrength: 0 }), [w * 0.12, -w * (o.mouthH ?? 0.75) * 0.62, w * 0.1], [0, 0, 0], [1.3, 0.6, 0.5]);
      tg.userData.noOutline = true;
    } else if (mt === 'smile') {
      mesh(mouth, torus(w, w * 0.16, 6, 16, Math.PI), mm, [0, w * 0.5, 0], [0, 0, Math.PI]);
    } else if (mt === 'o') {
      mesh(mouth, sph(w * 0.6, 14, 10), mm, [0, 0, 0], [0, 0, 0], [1, 1.2, 0.4]);
    }
    res.mouth = mouth;
  }
  return res;
}

// ---------- Animación ----------
const ss = (u) => u * u * (3 - 2 * u);
/** Envolvente por claves [[t, v], ...] con interpolación suave. */
export function kf(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const k1 = keys[i];
    if (t <= k1[0]) { const k0 = keys[i - 1]; const u = (t - k0[0]) / (k1[0] - k0[0] || 1); return k0[1] + (k1[1] - k0[1]) * ss(u); }
  }
  return keys[keys.length - 1][1];
}
export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export function easeOutBack(x, s = 2.2) { const c = s + 1; return 1 + c * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); }
/** Oscilación amortiguada (sacudidas, rebotes). */
export const wobble = (t, freq = 30, decay = 10) => Math.sin(t * freq) * Math.exp(-t * decay);

let _seed = 0;
export const nextSeed = () => (++_seed) * 1.7317;

/** Parpadeo determinista con doble parpadeo ocasional. Devuelve 0..1. */
export function blinkAt(t, seed = 0) {
  const per = 3.3 + Math.sin(seed * 3.1) * 0.6;
  const ph = (t + seed * 1.37) % (per * 2);
  const one = (x) => (x >= 0 && x < 0.13 ? Math.sin((x / 0.13) * Math.PI) : 0);
  return Math.max(one(ph), one(ph - per), one(ph - per - 0.22));
}

/** Máquina de acciones por canales: el bucle base + capas de un solo disparo superpuestas. */
export function actions(durs, loop = 'idle') {
  const s = { loop, t: 0, ch: {} };
  s.play = (a) => {
    if (durs[a] !== undefined) { s.ch[a] = 0; return durs[a]; }
    s.loop = a; return 0;
  };
  s.tick = (dt) => {
    s.t += dt;
    for (const k in s.ch) { if (s.ch[k] === null) continue; s.ch[k] += dt; if (s.ch[k] > durs[k]) s.ch[k] = null; }
  };
  s.get = (a) => (s.ch[a] == null ? null : s.ch[a]);
  return s;
}

/** Pose de aparición (squash & stretch) aplicada sobre un grupo. Devuelve true si está activa. */
export function placePose(body, pt) {
  if (pt == null) return false;
  const sy = kf(pt, [[0, 0.05], [0.12, 1.25], [0.2, 0.78], [0.29, 1.08], [0.36, 0.97], [0.42, 1]]);
  const sx = kf(pt, [[0, 0.3], [0.12, 0.82], [0.2, 1.2], [0.29, 0.95], [0.36, 1.02], [0.42, 1]]);
  body.scale.set(sx, sy, sx);
  body.position.y += kf(pt, [[0, 0.35], [0.12, 0], [0.42, 0]]);
  return true;
}

/** Cierra el modelo: contornos, sombras (los brillos no proyectan). */
export function finish(root, thickness = 0.011) {
  outline(root, thickness);
  shadows(root, true, false);
  root.traverse((o) => {
    if (o.isMesh && o.material && o.material.userData && (o.material.userData.noFlash || o.material.transparent)) { o.castShadow = false; o.receiveShadow = false; }
  });
}

// ---------- Texturas compartidas ----------
/** Parche bordado con galones (insignia de rango). */
export function chevronPatch(key, bg = '#3d4524', fg = '#f2c23a', n = 2) {
  return paintedTexture('patch_' + key, 128, (g, s) => {
    g.fillStyle = bg; g.fillRect(0, 0, s, s);
    g.strokeStyle = fg; g.lineWidth = s * 0.11; g.lineJoin = 'round'; g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const y = s * (0.38 + i * 0.22);
      g.beginPath(); g.moveTo(s * 0.18, y + s * 0.12); g.lineTo(s * 0.5, y - s * 0.1); g.lineTo(s * 0.82, y + s * 0.12); g.stroke();
    }
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = s * 0.05; g.setLineDash([s * 0.05, s * 0.04]);
    g.strokeRect(s * 0.06, s * 0.06, s * 0.88, s * 0.88);
  });
}
/** Tela con costuras / pespunte para dar acabado a uniformes lisos. */
export function clothTexture(key, base, line = 'rgba(0,0,0,0.18)', rows = 6) {
  return paintedTexture('cloth_' + key, 256, (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      const x = (i * 97.13) % s, y = (i * 57.77 + (i % 7) * 13) % s;
      g.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
      g.fillRect(x, y, 3, 2);
    }
    g.strokeStyle = line; g.lineWidth = 2; g.setLineDash([6, 5]);
    for (let r = 1; r < rows; r++) { g.beginPath(); g.moveTo(0, (r / rows) * s); g.lineTo(s, (r / rows) * s); g.stroke(); }
  }, { repeat: true });
}

// ---------- Esqueleto humanoide reutilizable (lote Mundo 1+) ----------
/**
 * Monta piernas+botas, torso lathe suave, cuello, cabeza con cara y anclas de hombro.
 * o: { legMat, bootMat, soleMat, laceMat?, kneeMat?, hipY, gap, legR, bootScale, torsoY, profile, torsoMat,
 *      torsoScale:[x,y,z], neckY, headY, R, skinMat, headSeg, face:{...opciones de buildFace}, shoulder:[x,y,z] }
 * Devuelve { L, torso, chest, neck, head, skull, F, shR, shL }.
 */
export function humanoid(body, o) {
  const L = legsAndBoots(body, { legMat: o.legMat, bootMat: o.bootMat, soleMat: o.soleMat, laceMat: o.laceMat, kneeMat: o.kneeMat, cuffMat: o.cuffMat,
    hipY: o.hipY ?? 0.15, gap: o.gap ?? 0.08, legR: o.legR ?? 0.055, bootScale: o.bootScale ?? 1 });
  const torso = grp(body, [0, o.torsoY ?? 0.12, 0]);
  const chest = grp(torso);
  const prof = o.profile ?? [[0, 0], [0.11, 0.0], [0.15, 0.04], [0.16, 0.11], [0.15, 0.18], [0.12, 0.235], [0.07, 0.27], [0, 0.28]];
  const ts = o.torsoScale ?? [1, 1, 1.05];
  const tm = mesh(chest, smoothLathe(prof), o.torsoMat, [0, 0, 0], [0, 0, 0], ts);
  const top = prof[prof.length - 1][1];
  const neck = grp(torso, [0.01, o.neckY ?? top - 0.01, 0]);
  const head = grp(neck, [0, o.headY ?? 0.17, 0]);
  const R = o.R ?? 0.19;
  const skull = mesh(head, sph(R, o.headSeg ?? 32, 24), o.skinMat, [0, 0, 0], [0, 0, 0], o.skullScale ?? [1, 0.97, 1.02]);
  const F = buildFace(head, o.skinMat, { R, ...(o.face || {}) });
  const sh = o.shoulder ?? [0.0, top - 0.06, 0.15];
  const shR = new THREE.Object3D(); shR.position.set(sh[0], sh[1], sh[2]); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(sh[0], sh[1], -sh[2]); torso.add(shL);
  return { L, torso, chest, torsoMesh: tm, neck, head, skull, F, shR, shL, R };
}

/** Fogonazo (estrella + núcleo) listo para mostrarse con fire(u 0..1). */
export function muzzleFlash(parent, p = [0, 0, 0], color = 0xffd36a, size = 1) {
  const mFlash = glow(color, 3.2, { transparent: true, additive: true, depthWrite: false });
  const mCore = glow(0xfff6d8, 4, { transparent: true, additive: true, depthWrite: false });
  const g = grp(parent, p);
  const star = mesh(g, starGeo(0.12 * size, 0.05 * size, 7), mFlash, [0.02, 0, 0], [0, -0.6, 0]);
  mesh(g, sph(0.05 * size, 12, 8), mCore, [0.02, 0, 0], [0, 0, 0], [1.6, 1, 1]);
  g.visible = false;
  return {
    g,
    /** u en [0,1] muestra el fogonazo; fuera del rango lo oculta. */
    fire(u) {
      if (u == null || u < 0 || u > 1) { g.visible = false; return; }
      g.visible = true; g.scale.setScalar(0.6 + u * 0.9); star.rotation.z = u * 0.8;
      mFlash.opacity = 1 - u * 0.7; mCore.opacity = 1 - u;
    },
  };
}

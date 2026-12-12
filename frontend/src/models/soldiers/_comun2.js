// Piezas compartidas adicionales (segunda tanda de soldados): fusión de geometrías para follaje/pinchos
// sin disparar el número de mallas, bocas abiertas expresivas, pestañas, párpados de guiño,
// boinas, texturas de hormigón / madera / cinta de peligro / chapa estriada.
import { THREE, toon, glow, roundedBox, capsule, paintedTexture, camoTexture, PAL, mesh, grp, sph, cyl, lathe, tube, torus, lumpy, legsAndBoots, smoothLathe, buildFace, bootTex, laceTex } from './_comun.js';

// ---------- Geometría ----------
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
/** Copia transformada de una geometría (p, r euler, s escalar o [x,y,z]). */
export function xf(geo, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  _e.set(r[0], r[1], r[2], r[3] ?? 'XYZ'); _q.setFromEuler(_e);
  if (typeof s === 'number') _s.setScalar(s); else _s.set(s[0], s[1], s[2]);
  _m4.compose(_v.set(p[0], p[1], p[2]), _q, _s);
  g.applyMatrix4(_m4);
  return g;
}
/** Fusiona geometrías (posición, normal, uv) en una sola: muchas piezas = 1 malla. */
export function merge(list) {
  let n = 0;
  const gs = list.map((g) => { const q = g.index ? g.toNonIndexed() : g; n += q.attributes.position.count; return q; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  let o = 0;
  for (const g of gs) {
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    if (!g.attributes.normal) g.computeVertexNormals();
    nor.set(g.attributes.normal.array, o * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
    o += c;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.computeBoundingSphere();
  return out;
}
/**
 * Hornea en UNA malla todo lo que `fn(g)` construya dentro de un grupo temporal (mismo marco que `parent`).
 * Ideal para pecas, remaches, pespuntes, ranuras: detalle sin gastar mallas. Devuelve la malla.
 */
export function bake(parent, mat, fn, o = {}) {
  const tmp = new THREE.Group();
  fn(tmp);
  tmp.updateMatrixWorld(true);
  const list = [];
  tmp.traverse((m) => { if (m.isMesh) list.push(m.geometry.clone().applyMatrix4(m.matrixWorld)); });
  const out = new THREE.Mesh(merge(list), mat);
  if (o.noOutline) out.userData.noOutline = true;
  if (o.outline) out.userData.outlineThickness = o.outline;
  parent.add(out);
  return out;
}
/** Reasigna las UV de una cara (grupo de material `gi`) de un roundedBox/BoxGeometry a un sub-rectángulo. */
export function remapFaceUV(geo, gi, u0, u1, v0, v1) {
  const gr = geo.groups[gi], uv = geo.attributes.uv, idx = geo.index;
  const seen = new Set();
  for (let i = gr.start; i < gr.start + gr.count; i++) {
    const k = idx ? idx.getX(i) : i; if (seen.has(k)) continue; seen.add(k);
    uv.setXY(k, u0 + uv.getX(k) * (u1 - u0), v0 + uv.getY(k) * (v1 - v0));
  }
  uv.needsUpdate = true;
  return geo;
}
/** Caja con la cara superior rota en dientes irregulares (hormigón partido). */
export function jaggedBox(w, h, d, amp = 0.05, seed = 1) {
  const g = roundedBox(w, h, d, Math.min(w, d) * 0.08, 3);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (y > h * 0.2) {
      const x = p.getX(i), z = p.getZ(i);
      const n = Math.sin(x * 61 + seed) * Math.sin(z * 47 + seed * 2.3) + 0.5 * Math.sin(z * 113 + x * 29 + seed * 5);
      p.setY(i, y + n * amp * ((y - h * 0.2) / (h * 0.3)));
    }
  }
  g.computeVertexNormals();
  return g;
}
/** Hoja puntiaguda (lathe aplanado). Eje largo = Y. */
export function leafGeo(len = 0.06, w = 0.022, seg = 6) {
  const g = lathe([[0, -len * 0.5], [w * 0.7, -len * 0.25], [w, 0], [w * 0.75, len * 0.25], [w * 0.3, len * 0.42], [0, len * 0.5]], seg);
  g.scale(1, 1, 0.28);
  return g;
}
/** Generador pseudoaleatorio determinista. */
export function rng(seed = 1) { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }

// ---------- Cara ----------
/**
 * Boca abierta expresiva sobre la cara de buildFace (F). Cavidad, dientes superiores e inferiores,
 * lengua. Devuelve grupo con set(open 0..1, wide 0..) para animar gritos y muecas.
 */
export function openMouth(F, o = {}) {
  const g = new THREE.Group(); F.face.add(g);
  F.place(g, o.x ?? 0, o.y ?? -0.36, (o.out ?? 0) - 0.014, o.roll ?? 0);
  const w = o.w ?? 0.06, h = o.h ?? 0.05;
  const inner = grp(g);
  const cav = mesh(inner, sph(1, 20, 14), toon(o.cavity ?? 0x8a2030, { rimStrength: 0 }), [0, 0, 0], [0, 0, 0], [w, h, w * 0.4]);
  const teethMat = toon(PAL.teeth, { rimStrength: 0.05 });
  const top = mesh(inner, roundedBox(w * 1.5, h * 0.42, w * 0.4, w * 0.08, 1), teethMat, [0, h * 0.62, w * 0.3]);
  top.userData.noOutline = true;
  let bot = null;
  if (o.bottomTeeth !== false) { bot = mesh(inner, roundedBox(w * 1.2, h * 0.26, w * 0.36, w * 0.07, 1), teethMat, [0, -h * 0.7, w * 0.27]); bot.userData.noOutline = true; }
  const tg = mesh(inner, sph(w * 0.5, 12, 8), toon(PAL.tongue, { rimStrength: 0 }), [w * 0.12, -h * 0.62, w * (o.tongueOut ?? 0.06)], [0, 0, 0], [1.25, 0.5, 0.55]);
  tg.userData.noOutline = true;
  if (o.fangs) for (const sx of [-1, 1]) { const f = mesh(inner, new THREE.ConeGeometry(w * 0.13, h * 0.5, 6), teethMat, [sx * w * 0.55, h * 0.42, w * 0.2], [Math.PI, 0, 0]); f.userData.noOutline = true; }
  const res = { g, inner, cav, top, bot, tongue: tg, w, h };
  res.set = (open = 1, wide = 1) => {
    inner.scale.set(wide, Math.max(0.12, open), 1);
    top.scale.y = 1 / Math.max(0.12, open) * Math.min(1, open + 0.2);
    if (bot) bot.scale.y = top.scale.y;
  };
  res.set(o.open ?? 1, 1);
  return res;
}
/** Pestañas (3 por ojo) sobre los ojos de buildFace: lectura femenina caricaturesca. */
export function lashes(F, mat, o = {}) {
  const out = [];
  F.eyes.children.forEach((e, i) => {
    const side = i === 0 ? 1 : -1;
    const es = o.size ?? 0.06;
    const m = bake(e, mat, (piv) => {
      for (let k = 0; k < (o.n ?? 3); k++) {
        const a = (k - 1) * 0.42 + (o.tilt ?? 0) * -side;
        mesh(piv, capsule(es * 0.07, es * 0.35, 3, 6), mat, [Math.sin(a) * es * 1.02 - side * es * 0.25, Math.cos(a) * es * 1.12, es * 0.25], [0.2, 0, -a - side * 0.5]);
      }
    }, { outline: 0.003 });
    out.push(m);
  });
  return out;
}
/** Fija la apertura de un párpado de buildFace (0 = abierto normal, 1 = cerrado). */
export function setLid(F, i, v) {
  if (!F.lids) return;
  F.lids[i].rotation.x = -1.4 + v * 2.0;
}

// ---------- Prendas ----------
/** Boina militar de lana con badana, borla y escudo. */
export function beret(parent, mat, bandMat, R, p, r, badgeMat = null) {
  const b = grp(parent, p, r);
  mesh(b, torus(R * 0.86, 0.02, 8, 28), bandMat, [0, 0, 0], [Math.PI / 2, 0, 0]);
  const cap = mesh(b, lumpy(sph(R * 1.05, 24, 14), 0.04, 30), mat, [-0.01, 0.035, -0.04], [0, 0, 0.12], [1.12, 0.36, 1.12]);
  mesh(b, cyl(0.006, 0.006, 0.03, 6), bandMat, [-0.01, 0.1, -0.04]).userData.noOutline = true;
  return { g: b, cap };
}

// ---------- Texturas ----------
export function concreteTex(key, stage = 0, o = {}) {
  return paintedTexture('concrete_' + key + stage, 512, (g, s) => {
    g.fillStyle = o.base ?? '#a9a69c'; g.fillRect(0, 0, s, s);
    const r = rng(7);
    for (let i = 0; i < 9000; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)'; g.fillRect(r() * s, r() * s, 2 + r() * 2, 2 + r() * 2); }
    // poros
    for (let i = 0; i < 220; i++) { g.fillStyle = 'rgba(40,36,30,0.35)'; g.beginPath(); g.arc(r() * s, r() * s, 1 + r() * 2.5, 0, 7); g.fill(); }
    // manchas de agua
    g.filter = 'blur(12px)';
    for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(60,58,50,0.18)'; g.fillRect(r() * s, 0, 10 + r() * 30, s * (0.2 + r() * 0.5)); }
    g.filter = 'none';
    if (o.paint) o.paint(g, s, r);
    // grietas
    const crack = (x, y, len, a, w) => {
      g.strokeStyle = 'rgba(25,22,20,0.85)'; g.lineCap = 'round'; g.lineJoin = 'round';
      const pts = [[x, y]];
      for (let k = 0; k < 8; k++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * len / 8; y += Math.sin(a) * len / 8; pts.push([x, y]); }
      g.lineWidth = w; g.beginPath(); pts.forEach(([px, py], k) => (k ? g.lineTo(px, py) : g.moveTo(px, py))); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1.5; g.beginPath(); pts.forEach(([px, py], k) => (k ? g.lineTo(px + 2, py + 2) : g.moveTo(px + 2, py + 2))); g.stroke();
      if (r() > 0.4) { const m = pts[3 + Math.floor(r() * 3)]; return [m[0], m[1]]; }
      return null;
    };
    const nCr = stage === 0 ? 1 : stage === 1 ? 6 : 13;
    for (let i = 0; i < nCr; i++) {
      const sx = r() * s, sy = r() * s * 0.6;
      const b = crack(sx, sy, s * (0.2 + r() * 0.3), Math.PI * (0.3 + r() * 0.4), stage === 0 ? 2 : 3 + r() * 3);
      if (b) crack(b[0], b[1], s * 0.15, r() * 6, 2);
    }
  });
}
export function hazardTex(key = 'haz', a = '#f2c418', b = '#1c1a1e', n = 8) {
  return paintedTexture('hazard_' + key, 256, (g, s) => {
    g.fillStyle = a; g.fillRect(0, 0, s, s);
    g.fillStyle = b;
    for (let i = -n; i < n * 2; i++) { g.beginPath(); const x = (i * s) / n; g.moveTo(x, 0); g.lineTo(x + s / n / 2, 0); g.lineTo(x + s / n / 2 + s * 0.5, s); g.lineTo(x + s * 0.5, s); g.closePath(); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, s * 0.08, s, s * 0.08);
    g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(0, s * 0.86, s, s * 0.14);
    for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(80,60,40,0.18)'; g.fillRect((i * 71.3) % s, (i * 37.9) % s, 3, 2); }
  }, { repeat: true });
}
export function treadPlateTex(key = 'tread', base = '#7d8594') {
  return paintedTexture('tread_' + key, 256, (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    const gr = g.createLinearGradient(0, 0, s, s); gr.addColorStop(0, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(0,0,0,0.25)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    const n = 8, c = s / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const cx = (x + 0.5) * c, cy = (y + 0.5) * c, a = (x + y) % 2 ? 0.7 : -0.7;
      g.save(); g.translate(cx, cy); g.rotate(a);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-c * 0.32 + 2, -c * 0.08 + 2, c * 0.64, c * 0.16);
      g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(-c * 0.32, -c * 0.08, c * 0.64, c * 0.16);
      g.restore();
    }
    const r = rng(3);
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(120,60,20,0.25)'; g.beginPath(); g.arc(r() * s, r() * s, 3 + r() * 10, 0, 7); g.fill(); }
  }, { repeat: true });
}
export function woodTex(key = 'wood', base = '#9a6232', dark = '#5e3518') {
  return paintedTexture('wood_' + key, 256, (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    const r = rng(5);
    g.lineCap = 'round';
    for (let i = 0; i < 40; i++) {
      const y = r() * s; g.strokeStyle = r() > 0.5 ? dark + '88' : 'rgba(255,220,170,0.18)'; g.lineWidth = 1 + r() * 3;
      g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin(x * 0.03 + i) * 4); g.stroke();
    }
    for (let i = 0; i < 3; i++) { const x = r() * s, y = r() * s; g.strokeStyle = dark; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 10, 5, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(x, y, 4, 2, 0, 0, 7); g.stroke(); }
  }, { repeat: true });
}
export function metalTex(key, base = '#4a5268', o = {}) {
  return paintedTexture('metal_' + key, 256, (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, 'rgba(255,255,255,0.2)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    const r = rng(o.seed ?? 2);
    g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 1.2;
    for (let i = 0; i < 25; i++) { const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + r() * 14, y + (r() - 0.5) * 6); g.stroke(); }
    if (o.paint) o.paint(g, s, r);
  }, { repeat: !!o.repeat });
}
/** Brillo estelar para destellos (lente, metal). */
export function sparkleGeo(r = 0.05) {
  const s = new THREE.Shape();
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI * 2, rr = i % 2 ? r * 0.18 : r; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(rr, 0); }
  return new THREE.ShapeGeometry(s);
}
export { THREE, toon, glow, camoTexture };
/** Giro extra de revisión (?spin=rad en el visor); 0 en el juego. */
export const SPIN = (() => { try { return parseFloat(new URLSearchParams(location.search).get('spin')) || 0; } catch { return 0; } })();
/** Revisión: con ?count=1 informa el número de mallas (sin contornos) por consola. */
export function report(root, name) {
  try {
    if (!new URLSearchParams(location.search).get('count')) return;
    let n = 0, tri = 0; root.traverse((o) => { if (o.isMesh && !o.userData.isOutlineMesh) { n++; tri += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
    console.error(`[malla] ${name}: ${n} mallas, ${Math.round(tri)} triángulos`);
  } catch { /* fuera del navegador */ }
}
/** Parámetro de revisión del visor (?clave=valor); null en el juego si no existe. */
export function qp(k) { try { return new URLSearchParams(location.search).get(k); } catch { return null; } }

// ---------- Cuerpo chibi estándar (piernas+botas, torso lathe, cuello, cabeza con cara) ----------
/**
 * o: { shirt, skin, pants, boot?, sole?, lace?, girth=1, R=0.19, face:{...buildFace opts}, legs:{...}, prof? }
 * Devuelve { torso, neck, head, skull, F, shR, shL, R, legs }.
 */
export function chibi(body, o) {
  const g = o.girth ?? 1;
  const legs = legsAndBoots(body, Object.assign({ legMat: o.pants, bootMat: o.boot ?? toon(0xffffff, { map: bootTex('chibi', '#4a3328') }), soleMat: o.sole ?? toon(PAL.sole), laceMat: o.lace ?? toon(0xffffff, { map: laceTex('chibi', '#3e2a20', '#e0d0a8') }), hipY: 0.15, gap: 0.072 * g, legR: 0.05 * Math.sqrt(g) }, o.legs || {}));
  const torso = grp(body, [0, 0.12, 0]);
  const prof = o.prof ?? [[0, 0], [0.105, 0.0], [0.142, 0.035], [0.152, 0.1], [0.145, 0.165], [0.118, 0.22], [0.07, 0.262], [0, 0.272]];
  const tm = mesh(torso, smoothLathe(prof), o.shirt, [0, 0, 0], [0, 0, 0], [g, 1, g * 1.05]);
  const top = prof[prof.length - 1][1];
  const neck = grp(torso, [0.01, top - 0.006, 0]);
  const R = o.R ?? 0.19;
  const head = grp(neck, [0, R * 0.9, 0]);
  const skull = mesh(head, sph(R, 32, 24), o.headMat ?? o.skin, [0, 0, 0], [0, 0, 0], [1, 0.97, 1.02]);
  const F = buildFace(head, o.skin, Object.assign({ R, eyeSize: 0.064, eyeGap: 0.078, eyeY: -0.04, eyeOut: 0.004, pupil: 0.8, lidMat: o.skin, lid: 0.5, mouth: null }, o.face || {}));
  const shR = new THREE.Object3D(); shR.position.set(0.01, top * 0.78, 0.122 * g); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0.01, top * 0.78, -0.122 * g); torso.add(shL);
  return { torso, torsoMesh: tm, neck, head, skull, F, shR, shL, R, legs };
}
/** Reacciones estándar: herida (sacudida + ojos apretados) y aparición. Devuelve {blink, mo, mw} ajustados. */
export function stdReact(st, body, r) {
  const h = st.get('hurt');
  if (h != null) {
    body.position.z += Math.sin(h * 55) * Math.exp(-h * 9) * 0.03;
    body.rotation.z += (h < 0.05 ? h / 0.05 : Math.max(0, 1 - (h - 0.05) / 0.25)) * 0.16;
    r.blink = Math.max(r.blink, h < 0.24 ? 0.9 : 0); r.mo = 1.3; r.mw = 1.2;
  }
  return r;
}

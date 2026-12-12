// Piezas compartidas para los soldados del Mundo 6 (Puerto Naval): marineros chibi con camiseta a rayas
// azul/blanca, cuello marinero, gorras (de marinero, de lana, impermeable), chalecos salvavidas naranjas,
// cuerdas, salvavidas rojo/blanco y efectos de agua. Todo se apoya en _comun*.js y toon.js.
// Presupuesto: el cuerpo base (marinero) usa ~30 mallas para dejar sitio al equipo de cada personaje.
import {
  THREE, toon, glow, roundedBox, capsule, paintedTexture, PAL,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, smoothLathe, buildFace, makeArm, fabricTex, clothTexture,
} from './_comun.js';
import { bake, merge } from './_comun2.js';
import { bootsBaked, handBaked } from './_comun3.js';

export const NAV = {
  navy: 0x24406e, navyDark: 0x16294a, white: 0xf3f1ea, red: 0xd8322a, orange: 0xff7a1a,
  rope: 0xd9bf86, yellow: 0xffc928, brass: 0xe0aa3c, rubber: 0x66705a, rubberDark: 0x454c3c, sea: 0x3aa8e0,
};

// ---------- Texturas (≤256 px, cacheadas por clave) ----------
/** Camiseta a rayas marinera (rayas horizontales en v) con trama y pliegues. */
export function stripeTex(key, o = {}) {
  return fabricTex('navStripe_' + key, {
    size: 256, base: o.base ?? '#dedcd4', seed: o.seed ?? 5, folds: 8, seamsU: o.seamsU ?? [0.75],
    stitch: 'rgba(40,60,110,0.35)',
    extra: (g, s) => {
      const n = o.n ?? 7, col = o.stripe ?? '#24406e';
      g.fillStyle = col;
      for (let i = 0; i < n; i++) { const y = s * ((i + 0.25) / n); g.fillRect(0, y, s, s / n * (o.w ?? 0.42)); }
      g.fillStyle = 'rgba(255,255,255,0.10)';
      for (let i = 0; i < n; i++) { const y = s * ((i + 0.25) / n); g.fillRect(0, y, s, 2); }
      if (o.extra) o.extra(g, s);
    },
  });
}
/** Tela lisa con trama (pantalón, chaqueta). */
export function plainTex(key, base, o = {}) {
  return fabricTex('navPlain_' + key, { size: 256, base, seed: o.seed ?? 3, folds: o.folds ?? 10, seamsU: o.seamsU ?? [0.5], seamsV: o.seamsV ?? [], pockets: o.pockets, extra: o.extra, stitch: o.stitch });
}
/** Cuerda trenzada (repetible): usar con rep(t, n, 1) en tubos. */
export function ropeTex(base = '#d9bf86') {
  return paintedTexture('navRope_' + base, 64, (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    g.lineWidth = s * 0.16;
    for (let i = -4; i < 8; i++) {
      g.strokeStyle = 'rgba(90,60,20,0.45)'; g.beginPath(); g.moveTo(i * s / 4, 0); g.lineTo(i * s / 4 + s, s); g.stroke();
      g.strokeStyle = 'rgba(255,250,220,0.35)'; g.lineWidth = s * 0.05; g.beginPath(); g.moveTo(i * s / 4 + s * 0.08, 0); g.lineTo(i * s / 4 + s * 1.08, s); g.stroke();
      g.lineWidth = s * 0.16;
    }
  }, { repeat: true });
}
/** Salvavidas rojo/blanco por cuartos (u alrededor del aro) con letras. */
export function buoyTex(key = 'buoy', red = '#e0302a', text = '') {
  return paintedTexture('navBuoy_' + key, 256, (g, s) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f6f3ec' : red; g.fillRect(i * s / 8, 0, s / 8 + 1, s); }
    const gr = g.createLinearGradient(0, 0, 0, s);
    gr.addColorStop(0, 'rgba(0,0,0,0.18)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.08)'); gr.addColorStop(1, 'rgba(0,0,0,0.18)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 300; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.06)'; g.fillRect((i * 71.3) % s, (i * 37.1) % s, 3, 2); }
    if (text) {
      g.fillStyle = '#1e2a4a'; g.font = `bold ${s * 0.09}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const u of [1.5, 5.5]) { g.save(); g.translate(u * s / 8, s * 0.5); g.rotate(-Math.PI / 2); g.fillText(text, 0, 0, s * 0.5); g.restore(); }
    }
  });
}
/** Goma de balsa / chaleco: base con costuras termoselladas, parches y rótulo de plantilla. */
export function rubberTex(key, base = '#66705a', o = {}) {
  return paintedTexture('navRubber_' + key, 256, (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, 'rgba(255,255,255,0.16)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.22)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 700; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)'; g.fillRect((i * 97.3) % s, (i * 53.9) % s, 2, 2); }
    g.strokeStyle = 'rgba(0,0,0,0.32)'; g.lineWidth = 3;
    for (const u of o.seams ?? [0.25, 0.5, 0.75]) { g.beginPath(); g.moveTo(u * s, 0); g.lineTo(u * s, s); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.2)'; g.lineWidth = 1.5;
    for (const u of o.seams ?? [0.25, 0.5, 0.75]) { g.beginPath(); g.moveTo(u * s + 3, 0); g.lineTo(u * s + 3, s); g.stroke(); }
    if (o.patch) for (const [u, v, c] of o.patch) {
      g.save(); g.translate(u * s, v * s); g.rotate(0.3);
      g.fillStyle = c ?? '#8a5a3a'; g.fillRect(-14, -10, 28, 20); g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2; g.strokeRect(-14, -10, 28, 20);
      g.setLineDash([4, 3]); g.strokeStyle = 'rgba(255,240,200,0.6)'; g.strokeRect(-10, -6, 20, 12); g.setLineDash([]); g.restore();
    }
    if (o.text) {
      g.fillStyle = o.textColor ?? 'rgba(240,236,220,0.78)'; g.font = `bold ${s * (o.textSize ?? 0.1)}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const u of o.textU ?? [0.125, 0.625]) g.fillText(o.text, u * s, s * 0.5, s * 0.22);
    }
    if (o.extra) o.extra(g, s);
  });
}
/** Chaleco salvavidas naranja con cintas reflectantes. */
export function vestTex(key = 'vest', base = '#ff7a1a') {
  return paintedTexture('navVest_' + key, 256, (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 500; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.07)'; g.fillRect((i * 61.3) % s, (i * 29.9) % s, 3, 2); }
    // acolchado vertical
    g.filter = 'blur(2px)'; g.strokeStyle = 'rgba(120,40,0,0.45)'; g.lineWidth = 4;
    for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(i * s / 12, 0); g.lineTo(i * s / 12, s); g.stroke(); }
    g.filter = 'none';
    // cintas reflectantes
    for (const v of [0.3, 0.62]) { g.fillStyle = '#d8dde4'; g.fillRect(0, v * s, s, s * 0.07); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(0, v * s + 2, s, 3); }
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 3; g.setLineDash([6, 5]); g.strokeRect(4, 4, s - 8, s - 8); g.setLineDash([]);
  });
}
/** Madera de bote pintada (tablas con pintura descascarada). */
export function boatWoodTex(key, paint = '#2a6ab0', o = {}) {
  return paintedTexture('navBoat_' + key, 256, (g, s) => {
    g.fillStyle = paint; g.fillRect(0, 0, s, s);
    const n = o.planks ?? 5;
    for (let i = 0; i < n; i++) {
      const y = i * s / n;
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, y, s, 3);
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, y + 3, s, 2);
    }
    // pintura saltada (madera a la vista)
    let sd = 7;
    const r = () => ((sd = (sd * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 14; i++) {
      const x = r() * s, y = r() * s, w = 6 + r() * 18, h = 3 + r() * 6;
      g.fillStyle = '#9a6a3a'; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(60,30,10,0.5)'; g.lineWidth = 1; g.stroke();
    }
    if (o.stripe) { g.fillStyle = o.stripe; g.fillRect(0, s * (o.stripeY ?? 0.06), s, s * 0.05); }
    if (o.text) {
      g.fillStyle = o.textColor ?? '#f3f1ea'; g.font = `bold ${s * 0.13}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const u of o.textU ?? [0.25]) g.fillText(o.text, u * s, s * (o.textY ?? 0.6), s * 0.4);
    }
  });
}

// ---------- Materiales base por instancia ----------
export function navMats(key, o = {}) {
  return {
    shirt: toon(0xffffff, { map: stripeTex(key, { stripe: o.stripe ?? '#24406e', n: o.n ?? 7 }), rimStrength: 0.1 }),
    sleeve: toon(0xffffff, { map: rep(stripeTex(key + 'S', { stripe: o.stripe ?? '#24406e', n: 4, seamsU: [] }), 1, 1) }),
    pants: toon(0xffffff, { map: plainTex(key + 'P', o.pants ?? '#24406e', { folds: 6 }) }),
    skin: toon(o.skin ?? PAL.skinLight, { rim: 0xffe0c8, rimStrength: 0.3 }),
    nose: toon(o.nose ?? 0xf09a80, { rimStrength: 0.35 }),
    blush: toon(PAL.blush, { rimStrength: 0 }),
    boot: toon(o.boot ?? 0x2c2a30, { rim: 0xa8c8ff, rimStrength: 0.45 }),
    sole: toon(PAL.sole),
    navy: toon(NAV.navy, { rim: 0xb8d0ff, rimStrength: 0.3 }),
    white: toon(0xd6d4cc, { rim: 0xffffff, rimStrength: 0.0 }),
    red: toon(NAV.red),
    brass: toon(NAV.brass, { rim: 0xffffff, rimStrength: 0.5, emissive: 0x140c00 }),
    rope: toon(0xffffff, { map: rep(ropeTex(), 8, 1) }),
    dark: toon(0x14101a, { rimStrength: 0 }),
  };
}

// ---------- Cuerpo de marinero chibi (botas de goma horneadas) ----------
/**
 * o: { R=0.19, girth=1, hipY=0.15, gap, legR, prof, face:{...buildFace}, boots:'rubber'|'combat', bootScale }
 * Devuelve { torso, torsoMesh, neck, head, skull, F, shR, shL, R, top, legs }.
 */
export function marinero(body, M, o = {}) {
  const g = o.girth ?? 1;
  const hipY = o.hipY ?? 0.15;
  const gap = o.gap ?? 0.074 * g;
  const legR = o.legR ?? 0.05 * Math.sqrt(g);
  const B = bootsBaked(body, { legMat: M.pants, bootMat: M.boot, soleMat: M.sole, hipY, gap, legR, bootScale: o.bootScale ?? 1 });
  const torso = grp(body, [0, hipY - 0.03, 0]);
  const prof = o.prof ?? [[0, 0], [0.105, 0.0], [0.142, 0.035], [0.152, 0.1], [0.145, 0.165], [0.118, 0.22], [0.07, 0.262], [0, 0.272]];
  const tm = mesh(torso, smoothLathe(prof), o.shirtMat ?? M.shirt, [0, 0, 0], [0, 0, 0], [g, 1, g * 1.05]);
  const top = prof[prof.length - 1][1];
  const neck = grp(torso, [0.01, top - 0.006, 0]);
  const R = o.R ?? 0.19;
  const head = grp(neck, [0, R * 0.9, 0]);
  const skull = mesh(head, sph(R, 30, 22), M.skin, [0, 0, 0], [0, 0, 0], o.skull ?? [1, 0.97, 1.02]);
  const F = buildFace(head, M.skin, Object.assign({
    R, eyeSize: 0.062, eyeGap: 0.076, eyeY: -0.02, eyeOut: 0.004, pupil: 0.8, lidMat: M.skin, lid: 0.45,
    noseMat: M.nose, noseR: 0.034, noseY: -0.2, nostrils: false, blushMat: M.blush, mouth: 'grin', mouthY: -0.42, mouthW: 0.055,
  }, o.face || {}));
  const shY = o.shY ?? top * 0.78;
  const shR = new THREE.Object3D(); shR.position.set(0.01, shY, 0.122 * g); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0.01, shY, -0.122 * g); torso.add(shL);
  return { torso, torsoMesh: tm, neck, head, skull, F, shR, shL, R, top, prof, girth: g, legs: B };
}

/** Cuello marinero: babero cuadrado a la espalda con ribetes blancos + pañuelo anudado delante. 2–3 mallas. */
export function sailorCollar(torso, M, top, o = {}) {
  const g = o.girth ?? 1;
  const col = paintedTexture('navCollar_' + (o.key ?? 'a'), 128, (c, s) => {
    c.fillStyle = o.color ?? '#24406e'; c.fillRect(0, 0, s, s);
    c.fillStyle = '#f3f1ea'; c.fillRect(0, s * 0.08, s, s * 0.06); c.fillRect(0, s * 0.2, s, s * 0.04);
    c.fillRect(s * 0.06, 0, s * 0.05, s); c.fillRect(s * 0.89, 0, s * 0.05, s);
    if (o.star) { c.fillStyle = '#f3f1ea'; c.font = `bold ${s * 0.3}px Arial`; c.textAlign = 'center'; c.fillText('★', s / 2, s * 0.7); }
  });
  const mCol = toon(0xffffff, { map: col, side: THREE.DoubleSide });
  const grpC = grp(torso);
  // babero trasero (caja curva fina) — cubre la espalda y los hombros
  const bib = mesh(grpC, smoothLathe([[0.13, top - 0.14], [0.135, top - 0.08], [0.11, top - 0.025], [0.075, top + 0.004]], 8, 20, Math.PI / 2 + 0.55, Math.PI * 2 - 1.1), mCol, [0, 0, 0], [0, 0, 0], [g * 1.04, 1, g * 1.08]);
  bib.userData.outlineThickness = 0.006;
  // pañuelo: nudo + dos puntas
  const tie = grp(torso, [0.125 * g, top - 0.08, 0]);
  const mTie = o.tieMat ?? M.red;
  bake(tie, mTie, (t) => {
    mesh(t, sph(0.026, 12, 10), mTie, [0, 0, 0], [0, 0, 0], [0.8, 1, 1.15]);
    for (const s of [-1, 1]) mesh(t, new THREE.ConeGeometry(0.024, 0.075, 6), mTie, [0.006, -0.045, s * 0.014], [0, 0, Math.PI + s * 0.0], [0.5, 1, 1]);
  }, { outline: 0.006 });
  return { g: grpC, tie, bib };
}

/** Gorra de marinero blanca (copa redonda con ala vuelta hacia arriba). 2 mallas. */
export function dixieHat(parent, M, R, p = [0, 0, 0], r = [0, 0, 0]) {
  const h = grp(parent, p, r);
  mesh(h, lathe([[0.148, 0], [0.15, 0.02], [0.145, 0.06], [0.12, 0.1], [0.07, 0.118], [0, 0.12]].map(([x, y]) => [x * R / 0.19, y * R / 0.19]), 26), M.white);
  mesh(h, lathe([[0.15, 0.02], [0.17, 0.03], [0.185, 0.06], [0.2, 0.065], [0.205, 0.04], [0.19, 0.008], [0.15, 0.0]].map(([x, y]) => [x * R / 0.19, y * R / 0.19]), 28), M.white).userData.outlineThickness = 0.009;
  return h;
}

/** Gorro de lana (watch cap) con vuelta. 2 mallas. */
export function watchCap(parent, mat, R, p = [0, 0, 0], r = [0, 0, 0], o = {}) {
  const h = grp(parent, p, r);
  mesh(h, lumpy(new THREE.SphereGeometry(R * 1.06, 26, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), 0.02, 50), mat, [0, 0, 0], [0, 0, 0], [1, o.tall ?? 1.0, 1]);
  const cuffTex = paintedTexture('navRib_' + (o.key ?? 'a'), 64, (g, s) => {
    g.fillStyle = o.cuffColor ?? '#1c3358'; g.fillRect(0, 0, s, s);
    g.fillStyle = 'rgba(0,0,0,0.3)'; for (let i = 0; i < 16; i++) g.fillRect(i * s / 16, 0, s / 32, s);
  });
  mesh(h, cyl(R * 1.1, R * 1.08, R * 0.32, 28, true), toon(0xffffff, { map: rep(cuffTex, 6, 1), side: THREE.DoubleSide }), [0, -R * 0.02, 0]).userData.outlineThickness = 0.008;
  return h;
}

/** Brazos de marinero: manga + antebrazo + puño, con mano horneada (1 malla). */
export function navArms(body, H, M, handR, handL, o = {}) {
  const opt = { r: o.r ?? 0.036, sleeve: o.sleeve ?? 0.42, sleeveR: o.sleeveR ?? 1.3, cuff: o.cuff ?? M.navy, cuffAt: o.sleeve ?? 0.42, cuffR: o.cuffR ?? 0.046 };
  return [makeArm(body, H.shR, handR, o.sleeveMat ?? M.sleeve, o.skinMat ?? M.skin, opt), makeArm(body, H.shL, handL, o.sleeveMat ?? M.sleeve, o.skinMat ?? M.skin, opt)];
}
export { handBaked };

// ---------- Salvavidas ----------
/** Aro salvavidas con cuerda perimetral en festones (2 mallas). Plano XY, eje Z. */
export function lifebuoy(parent, mat, ropeMat, R = 0.12, r = 0.04, p = [0, 0, 0], rot = [0, 0, 0], o = {}) {
  const g = grp(parent, p, rot);
  const ring = mesh(g, torus(R, r, 12, 32), mat);
  let rope = null;
  if (ropeMat) {
    const pts = [];
    const n = 48;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const k = 0.5 + 0.5 * Math.cos(a * 4 * 2);
      const rr = R + r * (0.98 + (1 - k) * 0.22);
      pts.push([Math.cos(a) * rr, Math.sin(a) * rr, (k - 0.5) * r * 0.9 * (o.ropeZ ?? 1)]);
    }
    rope = mesh(g, tube(pts, r * 0.11, 96, 5, true), ropeMat);
    rope.userData.outlineThickness = 0.004;
  }
  return { g, ring, rope };
}

// ---------- Agua ----------
export function waterMats() {
  return {
    water: toon(0x4cc2f4, { transparent: true, opacity: 0.82, rim: 0xffffff, rimStrength: 0.7, emissive: 0x0a3a5a }),
    foam: glow(0xeaf8ff, 1.15, { transparent: true, opacity: 0.9, depthWrite: false }),
    drop: glow(0x9fe2ff, 1.4, { transparent: true, opacity: 0.9, depthWrite: false }),
  };
}
let _dropGeo = null;
/** Gota caricaturesca (punta hacia +Y), altura ~1. */
export function dropGeo() {
  if (_dropGeo) return _dropGeo;
  _dropGeo = lathe([[0, 0.5], [0.12, 0.3], [0.3, 0.02], [0.34, -0.18], [0.26, -0.36], [0.12, -0.46], [0, -0.48]], 12);
  return _dropGeo;
}
/** Anillo de espuma (ondita en el agua) — malla plana. */
export function foamRing(parent, mat, R = 0.3, w = 0.03, p = [0, 0, 0]) {
  const m = mesh(parent, new THREE.RingGeometry(R - w, R, 36), mat, p, [-Math.PI / 2, 0, 0]);
  m.userData.noOutline = true;
  return m;
}

/** Ancla caricaturesca (fusionada en 1 malla). Origen en el arganeo (anilla superior); cuelga hacia -Y. */
export function anchorGeo(s = 1) {
  const parts = [];
  const tmp = new THREE.Group();
  const M = new THREE.MeshBasicMaterial();
  mesh(tmp, torus(0.03 * s, 0.009 * s, 6, 16), M, [0, 0, 0]);
  mesh(tmp, cyl(0.014 * s, 0.016 * s, 0.24 * s, 10), M, [0, -0.15 * s, 0]);
  mesh(tmp, capsule(0.012 * s, 0.11 * s, 4, 8), M, [0, -0.07 * s, 0], [0, 0, Math.PI / 2]);
  for (const e of [-1, 1]) mesh(tmp, sph(0.016 * s, 8, 6), M, [e * 0.07 * s, -0.07 * s, 0]);
  mesh(tmp, torus(0.1 * s, 0.014 * s, 6, 20, Math.PI), M, [0, -0.2 * s, 0], [0, 0, Math.PI]);
  for (const e of [-1, 1]) mesh(tmp, new THREE.ConeGeometry(0.03 * s, 0.06 * s, 4), M, [e * 0.1 * s, -0.19 * s, 0], [0, 0, e * 0.5], [1, 1, 0.5]);
  tmp.updateMatrixWorld(true);
  tmp.traverse((m) => { if (m.isMesh) parts.push(m.geometry.clone().applyMatrix4(m.matrixWorld)); });
  return merge(parts);
}

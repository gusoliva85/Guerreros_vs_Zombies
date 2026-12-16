// Piezas compartidas del Mundo 9 (Rock & Roll — banda militar de rock): cuerpo chibi "rockero" económico
// en mallas (botas y manos horneadas), chaqueta de cuero sobre camuflaje pintada a mano, casco con stickers,
// pelos parados, anteojos de sol, notas musicales, cables, cajones de munición, tolex y rejilla de parlante.
// Todo con toon.js. Texturas ≤256 px y cacheadas por clave.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, tube, torus, makeArm, smoothLathe, buildFace, bootTex, laceTex, clothTexture, rep,
} from './_comun.js';
import { bake, rng, xf, merge } from './_comun2.js';
import { bootsBaked, handBaked } from './_comun3.js';

export const ROCK = {
  leather: 0x2b2733, leatherHi: 0x8a90c8, pink: 0xff4fb0, purple: 0x8a4dff, cyan: 0x3ad8ff,
  yellow: 0xffd23a, chrome: 0xdfe4ee, stud: 0xeef2fa, olive: 0x5d6b2c, red: 0xe0303a,
};

// ---------- Ritmo ----------
/** Pulso que cae en cada golpe (1 en el golpe, decae). bpm por defecto 120. */
export const beat = (t, bpm = 120, sharp = 6) => Math.exp(-((t * bpm) / 60 % 1) * sharp);
/** Fase continua del compás (0..1). */
export const beatPhase = (t, bpm = 120) => ((t * bpm) / 60) % 1;

// ---------- Texturas ----------
/**
 * Chaqueta de cuero (torso lathe: u=0 lado cámara +Z, u=0.25 frente +X; canvas arriba = hombros).
 * o: { base, shirt:'camo'|css, tee (texto en la remera), patches:[{u,v,kind,color,text}], studs, open (ancho abertura) }
 */
export function jacketTex(key, o = {}) {
  return paintedTexture('rockJk_' + key, 256, (g, s) => {
    const base = o.base ?? '#2b2733';
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    const vg = g.createLinearGradient(0, 0, 0, s);
    vg.addColorStop(0, 'rgba(0,0,0,0.3)'); vg.addColorStop(0.3, 'rgba(255,255,255,0.07)'); vg.addColorStop(0.75, 'rgba(0,0,0,0.05)'); vg.addColorStop(1, 'rgba(0,0,0,0.35)');
    g.fillStyle = vg; g.fillRect(0, 0, s, s);
    const r = rng(o.seed ?? 3);
    for (let i = 0; i < 1600; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)'; g.fillRect(r() * s, r() * s, 1.5, 1.5); }
    // arrugas del cuero (brillo + sombra)
    g.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const x = r() * s, y = s * (0.25 + r() * 0.7), l = s * (0.04 + r() * 0.06), a = (r() - 0.5) * 0.8;
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * 0.5, y - 4, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
      g.strokeStyle = 'rgba(200,210,255,0.16)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x + 2, y - 3); g.quadraticCurveTo(x + l * 0.5 + 2, y - 7, x + Math.cos(a) * l + 2, y + Math.sin(a) * l - 3); g.stroke();
    }
    // abertura delantera con la remera / camuflaje
    const cx = s * 0.25, wb = s * (o.open ?? 0.045), wt = s * ((o.open ?? 0.045) + 0.035);
    g.save();
    g.beginPath(); g.moveTo(cx - wb, s); g.lineTo(cx - wt, 0); g.lineTo(cx + wt, 0); g.lineTo(cx + wb, s); g.closePath(); g.clip();
    if ((o.shirt ?? 'camo') === 'camo') {
      const img = camoTexture(CAMO_OLIVE, o.seed ?? 3).image;
      g.drawImage(img, cx - wt, 0, s * 0.4, s * 0.6); g.drawImage(img, cx - wt, s * 0.6, s * 0.4, s * 0.6);
    } else { g.fillStyle = o.shirt; g.fillRect(0, 0, s, s); }
    if (o.tee) { g.fillStyle = o.teeColor ?? '#f2e6c8'; g.font = `900 ${s * 0.05}px Arial Black, Arial`; g.textAlign = 'center'; g.fillText(o.tee, cx, s * 0.55, wb * 2); }
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, s, s * 0.08);
    g.restore();
    // solapas (más claras) y cremalleras
    for (const sd of [-1, 1]) {
      g.fillStyle = 'rgba(255,255,255,0.07)';
      g.beginPath(); g.moveTo(cx + sd * wt, 0); g.lineTo(cx + sd * (wt + s * 0.06), 0); g.lineTo(cx + sd * (wb + s * 0.01), s * 0.35); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(cx + sd * (wt + s * 0.06), 0); g.lineTo(cx + sd * (wb + s * 0.01), s * 0.35); g.stroke();
      g.strokeStyle = '#c8ccd8'; g.lineWidth = 2.5; g.setLineDash([2, 2]);
      g.beginPath(); g.moveTo(cx + sd * (wt + 1), 0); g.lineTo(cx + sd * (wb + 1), s); g.stroke(); g.setLineDash([]);
    }
    // cremallera diagonal de bolsillo (lado cámara)
    g.strokeStyle = '#c8ccd8'; g.lineWidth = 2.5; g.setLineDash([2, 2]);
    g.beginPath(); g.moveTo(s * 0.08, s * 0.58); g.lineTo(s * 0.16, s * 0.72); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#e8ecf4'; g.fillRect(s * 0.155, s * 0.71, 4, 7);
    // tachas en los hombros
    if (o.studs !== false) {
      for (let i = 0; i < 26; i++) {
        const u = (i / 26), x = u * s; if (Math.abs(u - 0.25) < 0.09) continue;
        for (const y of [s * 0.12, s * 0.2]) {
          g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.arc(x + 1, y + 1, 3.2, 0, 7); g.fill();
          g.fillStyle = '#dfe4ee'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill();
          g.fillStyle = '#fff'; g.fillRect(x - 1.5, y - 1.5, 1.5, 1.5);
        }
      }
    }
    // cintura con costura
    g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 1.5; g.setLineDash([4, 3]);
    g.beginPath(); g.moveTo(0, s * 0.88); g.lineTo(s, s * 0.88); g.stroke(); g.setLineDash([]);
    for (const p of o.patches ?? []) drawPatch(g, s, p);
    if (o.extra) o.extra(g, s);
  });
}

/** Parche bordado sobre una textura (kind: bolt | star | text | heart | pick | shield). */
export function drawPatch(g, s, p) {
  const x = p.u * s, y = (1 - p.v) * s, R = (p.r ?? 0.06) * s;
  g.save(); g.translate(x, y); g.rotate(p.rot ?? 0);
  const fg = p.color ?? '#ffd23a';
  if (p.bg !== null) {
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.arc(2, 2, R, 0, 7); g.fill();
    g.fillStyle = p.bg ?? '#1c1a22'; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
    g.strokeStyle = fg; g.lineWidth = 2; g.setLineDash([3, 2]); g.beginPath(); g.arc(0, 0, R - 2.5, 0, 7); g.stroke(); g.setLineDash([]);
  }
  g.fillStyle = fg;
  const k = p.kind ?? 'bolt';
  if (k === 'bolt') { g.beginPath(); g.moveTo(R * 0.15, -R * 0.75); g.lineTo(-R * 0.4, R * 0.1); g.lineTo(-R * 0.02, R * 0.1); g.lineTo(-R * 0.18, R * 0.75); g.lineTo(R * 0.42, -R * 0.12); g.lineTo(R * 0.04, -R * 0.12); g.closePath(); g.fill(); }
  else if (k === 'star') { g.beginPath(); for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? R * 0.32 : R * 0.72; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.fill(); }
  else if (k === 'heart') { g.beginPath(); g.moveTo(0, R * 0.6); g.bezierCurveTo(-R * 0.9, -R * 0.1, -R * 0.4, -R * 0.8, 0, -R * 0.3); g.bezierCurveTo(R * 0.4, -R * 0.8, R * 0.9, -R * 0.1, 0, R * 0.6); g.fill(); }
  else if (k === 'pick') { g.beginPath(); g.moveTo(-R * 0.6, -R * 0.5); g.quadraticCurveTo(0, -R * 0.85, R * 0.6, -R * 0.5); g.quadraticCurveTo(R * 0.5, R * 0.2, 0, R * 0.75); g.quadraticCurveTo(-R * 0.5, R * 0.2, -R * 0.6, -R * 0.5); g.fill(); }
  else if (k === 'shield') { g.beginPath(); g.moveTo(-R * 0.6, -R * 0.6); g.lineTo(R * 0.6, -R * 0.6); g.lineTo(R * 0.6, 0); g.quadraticCurveTo(R * 0.5, R * 0.55, 0, R * 0.8); g.quadraticCurveTo(-R * 0.5, R * 0.55, -R * 0.6, 0); g.closePath(); g.fill(); }
  if (p.text) { g.fillStyle = p.textColor ?? '#1c1a22'; g.font = `900 ${R * (p.textSize ?? 0.55)}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.text, 0, R * (p.textY ?? 0.05), R * 1.6); }
  g.restore();
}

/**
 * Casco con stickers (domo de esfera: u=0.25 lado cámara, u=0.5 frente; canvas arriba = cima).
 * o: { base, stickers:[{u,v,kind,color,text,r,rot,bg}], seed }
 */
export function stickerHelmetTex(key, o = {}) {
  return paintedTexture('rockHelm_' + key, 256, (g, s) => {
    g.fillStyle = o.base ?? '#5d6b2c'; g.fillRect(0, 0, s, s);
    if (o.camo) { const img = camoTexture(o.camo, o.seed ?? 5).image; for (let x = 0; x < 3; x++) g.drawImage(img, (x * s) / 3, 0, s / 3 + 1, s); }
    const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, 'rgba(255,255,230,0.16)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    const r = rng(o.seed ?? 5);
    g.strokeStyle = 'rgba(230,230,210,0.45)'; g.lineWidth = 1.3;
    for (let i = 0; i < 12; i++) { const x = r() * s, y = s * (0.2 + r() * 0.7); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + r() * 10, y + (r() - 0.5) * 6); g.stroke(); }
    for (const st of o.stickers ?? []) {
      const x = st.u * s, y = st.v * s, R = (st.r ?? 0.07) * s;
      g.save(); g.translate(x, y); g.rotate(st.rot ?? 0); g.scale(0.55, 1); // el domo estira en horizontal
      if (st.kind === 'label') {
        const w = R * 2.6, h = R * 0.95;
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-w / 2 + 2, -h / 2 + 2, w, h);
        g.fillStyle = st.bg ?? '#f4f0e6'; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 5); g.fill();
        g.fillStyle = st.color ?? '#1c1a22'; g.font = `900 ${h * 0.7}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(st.text ?? 'ROCK', 0, 1, w * 0.9);
      } else {
        g.fillStyle = 'rgba(255,255,255,0.95)';
        g.beginPath(); g.arc(0, 0, R * 1.05, 0, 7); g.fill();
        drawPatch(g, 1, { u: 0, v: 1, r: R, kind: st.kind, color: st.color, bg: st.bg ?? null, text: st.text, textColor: st.textColor });
      }
      g.restore();
    }
  });
}

/** Tolex negro de amplificador con vivos. */
export function tolexTex(key = 'tolex', base = '#1e1c22') {
  return paintedTexture('tolex_' + key, 256, (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    const r = rng(9);
    for (let i = 0; i < 3000; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.25)'; g.fillRect(r() * s, r() * s, 2, 2); }
    const gr = g.createLinearGradient(0, 0, s, s); gr.addColorStop(0, 'rgba(255,255,255,0.08)'); gr.addColorStop(1, 'rgba(0,0,0,0.2)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
  }, { repeat: true });
}
/** Tela de rejilla de parlante (trama cruzada clara). */
export function grilleTex(key = 'grille', base = '#3a3640', line = 'rgba(220,210,190,0.35)') {
  return paintedTexture('grille_' + key, 256, (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    g.strokeStyle = line; g.lineWidth = 2;
    for (let i = -s; i < s * 2; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + s, s); g.stroke(); g.beginPath(); g.moveTo(i, s); g.lineTo(i + s, 0); g.stroke(); }
    const rg = g.createRadialGradient(s / 2, s / 2, s * 0.1, s / 2, s / 2, s * 0.7); rg.addColorStop(0, 'rgba(255,255,255,0.06)'); rg.addColorStop(1, 'rgba(0,0,0,0.35)');
    g.fillStyle = rg; g.fillRect(0, 0, s, s);
  });
}
/** Cajón de munición de madera verde con estarcido. */
export function crateTex(key, text = 'MUNICIÓN', o = {}) {
  return paintedTexture('rockCrate_' + key, 256, (g, s) => {
    g.fillStyle = o.base ?? '#5f6b34'; g.fillRect(0, 0, s, s);
    const r = rng(o.seed ?? 4);
    for (let i = 0; i < 30; i++) { const y = r() * s; g.strokeStyle = r() > 0.5 ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,220,0.1)'; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin(x * 0.04 + i) * 3); g.stroke(); }
    for (const y of [s * 0.33, s * 0.66]) { g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(0, y - 2, s, 4); }
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 8; g.strokeRect(4, 4, s - 8, s - 8);
    g.fillStyle = o.ink ?? '#e8dca8'; g.font = `900 ${s * (o.size ?? 0.15)}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, s / 2, s * 0.5, s * 0.86);
    if (o.sub) { g.font = `bold ${s * 0.09}px Arial`; g.fillText(o.sub, s / 2, s * 0.78, s * 0.8); }
    for (const [x, y] of [[0.08, 0.08], [0.92, 0.08], [0.08, 0.92], [0.92, 0.92]]) { g.fillStyle = '#2a2a22'; g.beginPath(); g.arc(x * s, y * s, 5, 0, 7); g.fill(); }
  });
}

// ---------- Geometría ----------
let _note = null;
/** Corchea (nota musical) en el plano XY, ~0.12 de alto. Cacheada. */
export function noteGeo() {
  if (_note) return _note;
  _note = merge([
    xf(sph(0.03, 12, 8), [0, 0, 0], [0, 0, 0.45], [1.35, 0.95, 0.6]),
    xf(cyl(0.009, 0.009, 0.1, 6), [0.031, 0.05, 0]),
    xf(roundedBox(0.06, 0.024, 0.014, 0.008, 1), [0.055, 0.082, 0], [0, 0, -0.75]),
  ]);
  return _note;
}
let _vinyl = null;
/** Disco de vinilo (eje Y), radio 1 → escalar. Surcos en relieve. */
export function vinylGeo() {
  if (_vinyl) return _vinyl;
  const pts = [[0.02, -0.02], [0.3, -0.02], [0.32, -0.025], [1, -0.02], [1, 0.02], [0.32, 0.025], [0.3, 0.02], [0.02, 0.02]];
  _vinyl = lathe(pts, 32);
  return _vinyl;
}
/** Textura de etiqueta + surcos de vinilo (mapeo lathe: v radial). */
export function vinylTex(key, label = '#ff4fb0') {
  return paintedTexture('vinyl_' + key, 128, (g, s) => {
    g.fillStyle = '#16141a'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 3) { g.fillStyle = y % 6 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.3)'; g.fillRect(0, y, s, 1); }
    g.fillStyle = label; g.fillRect(0, 0, s, s * 0.14); g.fillRect(0, s * 0.86, s, s * 0.14);
    g.fillStyle = 'rgba(255,255,255,0.5)'; for (let x = 0; x < s; x += 16) g.fillRect(x, s * 0.03, 8, 3);
  }, { repeat: true });
}

/** UV planar (XY normalizado a la caja) para ExtrudeGeometry / ShapeGeometry. */
export function planarUV(geo) {
  geo.computeBoundingBox();
  const b = geo.boundingBox, p = geo.attributes.position, uv = geo.attributes.uv;
  const w = b.max.x - b.min.x || 1, h = b.max.y - b.min.y || 1;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - b.min.x) / w, (p.getY(i) - b.min.y) / h);
  uv.needsUpdate = true;
  return geo;
}
/** Silueta extruida con bisel (centrada en Z). pts: [[x,y],...] */
export function slab(pts, depth = 0.04, bevel = 0.012, curveSeg = 3) {
  const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: curveSeg, curveSegments: 6 });
  g.translate(0, 0, -depth / 2);
  g.computeVertexNormals();
  return planarUV(g);
}
/** Silueta suave a partir de puntos de control (spline cerrada). */
export function smoothShape(pts, n = 48) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'centripetal');
  return c.getSpacedPoints(n).slice(0, n).map((v) => [v.x, v.y]);
}

// ---------- Prendas y accesorios ----------
/**
 * Anteojos de sol sobre la cara de buildFace. style: 'aviator' | 'round' | 'visor'.
 * Devuelve el grupo (se puede bajar por la nariz: g.position.y).
 */
export function shades(F, frameMat, lensMat, o = {}) {
  const R = F.R, eyeY = o.eyeY ?? -0.04, gap = o.gap ?? 0.078, ls = o.size ?? 0.07;
  const g = new THREE.Group(); F.face.add(g);
  g.position.set(0, Math.sin(eyeY) * R, Math.cos(eyeY) * R + (o.out ?? 0.03));
  g.rotation.x = -eyeY * 0.6;
  const style = o.style ?? 'aviator';
  bake(g, lensMat, (b) => {
    if (style === 'visor') mesh(b, roundedBox(gap * 2 + ls * 2.1, ls * 1.1, 0.02, 0.012, 2), lensMat, [0, 0, 0]);
    else for (const sx of [-1, 1]) {
      const l = mesh(b, sph(ls, 16, 12), lensMat, [sx * gap, 0, 0], [0, 0, sx * (style === 'aviator' ? -0.25 : 0)], style === 'aviator' ? [1.12, 0.92, 0.3] : [1, 1, 0.3]);
      if (style === 'aviator') l.position.y = -ls * 0.08;
    }
  }, { outline: 0.006 });
  bake(g, frameMat, (b) => {
    if (style !== 'visor') mesh(b, tube([[-gap + ls * 0.6, ls * 0.45, 0.01], [0, ls * 0.35, 0.012], [gap - ls * 0.6, ls * 0.45, 0.01]], 0.006, 8, 4), frameMat);
    for (const sx of [-1, 1]) {
      const x0 = sx * (gap + ls * (style === 'visor' ? 0.95 : 1.05));
      mesh(b, tube([[x0, ls * 0.3, -0.005], [sx * R * 0.92, ls * 0.25, -R * 0.55], [sx * R * 0.9, 0.0, -R * 0.95]], 0.007, 10, 4), frameMat);
      if (style === 'aviator') mesh(b, torus(ls * 1.02, 0.005, 4, 20), frameMat, [sx * gap, -ls * 0.08, 0.004], [0, 0, 0], [1.12, 0.92, 1]);
    }
  }, { outline: 0.004 });
  const gl = bake(g, glow(0xffffff, 1.0), (b) => {
    for (const sx of [-1, 1]) mesh(b, capsule(0.004, ls * 0.45, 3, 6), null, [sx * gap - ls * 0.3, ls * 0.15, ls * 0.32], [0, 0, -0.7]);
  }, { noOutline: true });
  gl.userData.noOutline = true;
  return g;
}

/** Mechones parados (cono) horneados. o: { n, R, y, spread (arco en rad), len, mohawk, tilt } */
export function spikyHair(parent, mat, o = {}) {
  return bake(parent, mat, (g) => {
    const n = o.n ?? 9, R = o.R ?? 0.19, len = o.len ?? 0.11, r = rng(o.seed ?? 2);
    if (o.mohawk) {
      for (let i = 0; i < n; i++) {
        const a = -0.3 + (i / (n - 1)) * (o.spread ?? 2.6); // de la frente a la nuca (plano XY)
        const L = len * (0.8 + r() * 0.5) * (1 - Math.abs(i / (n - 1) - 0.35) * 0.5);
        const c = mesh(g, new THREE.ConeGeometry(o.w ?? 0.035, L, 6), mat, [Math.cos(a + Math.PI / 2) * -R * 0.0 + Math.sin(a) * R * 0.92, Math.cos(a) * R * 0.92, 0], [0, 0, -a]);
        c.position.addScaledVector(new THREE.Vector3(Math.sin(a), Math.cos(a), 0), L * 0.4);
        c.scale.set(1, 1, 0.55);
      }
    } else {
      // corona de mechones asomando bajo el casco (lados y nuca)
      for (let i = 0; i < n; i++) {
        const a = (o.a0 ?? 0.9) + (i / (n - 1)) * (o.spread ?? 4.5); // ángulo alrededor de Y (0 = frente +X)
        const y = (o.y ?? 0.02) + (r() - 0.5) * 0.03;
        const L = len * (0.75 + r() * 0.5);
        const dir = new THREE.Vector3(Math.cos(a), 0.55 + (o.tilt ?? 0), -Math.sin(a)).normalize();
        const c = mesh(g, new THREE.ConeGeometry(o.w ?? 0.03, L, 6), mat, [Math.cos(a) * R * 0.95, y, -Math.sin(a) * R * 0.95]);
        c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        c.position.addScaledVector(dir, L * 0.35);
      }
    }
  }, { outline: 0.006 });
}

/** Cable con rulos (tubo) entre puntos. */
export function cable(parent, pts, mat, r = 0.008, coils = 0, coilR = 0.012) {
  let P = pts;
  if (coils > 0) {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    P = [];
    const n = coils * 10;
    for (let i = 0; i <= n; i++) {
      const u = i / n, p = c.getPointAt(u), tg = c.getTangentAt(u);
      const side = new THREE.Vector3(0, 1, 0).cross(tg).normalize(); const up = tg.clone().cross(side).normalize();
      const a = u * coils * Math.PI * 2, k = Math.sin(u * Math.PI);
      P.push([p.x + (side.x * Math.cos(a) + up.x * Math.sin(a)) * coilR * k, p.y + (side.y * Math.cos(a) + up.y * Math.sin(a)) * coilR * k, p.z + (side.z * Math.cos(a) + up.z * Math.sin(a)) * coilR * k]);
    }
  }
  const m = mesh(parent, tube(P, r, Math.max(24, P.length * 2), 5), mat);
  m.userData.outlineThickness = 0.004;
  return m;
}

/** Anillos de sonido (ondas) glow: n toros que se expanden. update(u 0..1 | null). */
export function soundRings(parent, p = [0, 0, 0], color = 0xff4fb0, n = 3, o = {}) {
  const g = grp(parent, p, o.rot ?? [0, Math.PI / 2, 0]);
  const list = [];
  for (let i = 0; i < n; i++) {
    const m = mesh(g, torus(o.r ?? 0.1, o.tube ?? 0.012, 6, 28), glow(color, 2.6, { transparent: true, additive: true, depthWrite: false }));
    m.userData.noOutline = true; m.visible = false; list.push(m);
  }
  return {
    g,
    update(u) {
      list.forEach((m, i) => {
        const k = u == null ? -1 : u * 1.25 - i * 0.18;
        m.visible = k > 0 && k < 1;
        if (!m.visible) return;
        m.scale.setScalar(0.4 + k * (o.grow ?? 2.4));
        m.position.z = k * (o.travel ?? 0.35);
        m.material.opacity = 1 - k;
      });
    },
  };
}

// ---------- Cuerpo rockero (≈30 mallas con cara) ----------
/**
 * o: { jacket (mat torso), skin, pants, boot?, sole?, lace?, sleeve, cuff?, glove? (mat manos), girth, R,
 *      face:{...}, prof, collar (mat cuello levantado), belt, buckle, armR, handSize, noArms }
 * Devuelve { torso, torsoMesh, neck, head, skull, F, shR, shL, R, handR, handL, armR, armL, legs }.
 */
export function rocker(body, o) {
  const g = o.girth ?? 1;
  const legs = bootsBaked(body, {
    legMat: o.pants, bootMat: o.boot ?? toon(0xffffff, { map: bootTex('rock', '#2a2228') }), soleMat: o.sole ?? toon(PAL.sole),
    laceMat: o.lace ?? toon(0xffffff, { map: laceTex('rock', '#2a2228', '#d8d0c0') }), hipY: 0.15, gap: 0.072 * g, legR: 0.05 * Math.sqrt(g), bootScale: o.bootScale ?? 1.05,
  });
  const torso = grp(body, [0, 0.12, 0]);
  const prof = o.prof ?? [[0, 0], [0.108, 0.0], [0.145, 0.035], [0.155, 0.1], [0.15, 0.165], [0.124, 0.22], [0.072, 0.262], [0, 0.272]];
  const torsoMesh = mesh(torso, smoothLathe(prof, 24, 28), o.jacket, [0, 0, 0], [0, 0, 0], [g, 1, g * 1.05]);
  const top = prof[prof.length - 1][1];
  if (o.belt) {
    mesh(torso, torus(0.146 * g, 0.018, 6, 28), o.belt, [0, 0.03, 0], [Math.PI / 2, 0, 0], [1, 1.05, 1]);
    if (o.buckle) mesh(torso, roundedBox(0.02, 0.05, 0.075, 0.01, 2), o.buckle, [0.15 * g, 0.03, 0.0]);
  }
  if (o.collar) mesh(torso, lathe([[0.07, 0], [0.085, 0.03], [0.1, 0.07]], 20, Math.PI / 2 + 0.55, Math.PI * 2 - 1.1), o.collar, [0.005, top - 0.035, 0], [0, 0, 0], [1, 1, 1.05]).material.side = THREE.DoubleSide;
  const neck = grp(torso, [0.01, top - 0.006, 0]);
  const R = o.R ?? 0.19;
  const head = grp(neck, [0, R * 0.9, 0]);
  const skull = mesh(head, sph(R, 28, 20), o.headMat ?? o.skin, [0, 0, 0], [0, 0, 0], [1, 0.97, 1.02]);
  const F = buildFace(head, o.skin, Object.assign({ R, eyeSize: 0.064, eyeGap: 0.078, eyeY: -0.04, eyeOut: 0.004, pupil: 0.8, lidMat: o.skin, lid: 0.5, mouth: null, nostrils: false, ears: false }, o.face || {}));
  const shR = new THREE.Object3D(); shR.position.set(0.01, top * 0.78, 0.124 * g); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0.01, top * 0.78, -0.124 * g); torso.add(shL);
  const out = { torso, torsoMesh, neck, head, skull, F, shR, shL, R, legs };
  if (!o.noArms) {
    const hm = o.glove ?? o.skin, hs = o.handSize ?? 0.05;
    out.handR = handBaked(body, hm, hs, 1, [0.2, 0.3, 0.16], { mitt: o.mitt });
    out.handL = handBaked(body, hm, hs, -1, [0.2, 0.3, -0.16], { mitt: o.mitt });
    const aO = { r: o.armR ?? 0.036, sleeve: o.sleeveLen ?? 0.62, cuff: o.cuff ?? null, cuffAt: o.cuffAt ?? 0.62, cuffR: (o.armR ?? 0.036) * 1.3 };
    out.armR = makeArm(body, shR, out.handR, o.sleeve, o.foreMat ?? o.skin, aO);
    out.armL = makeArm(body, shL, out.handL, o.sleeve, o.foreMat ?? o.skin, aO);
  }
  return out;
}

/** Materiales base de la banda (por instancia). */
export function bandMats(key, o = {}) {
  const camo = camoTexture(CAMO_OLIVE, o.seed ?? 7);
  return {
    skin: toon(o.skin ?? PAL.skinLight, { rim: 0xffe0c8, rimStrength: 0.32 }),
    blush: toon(PAL.blush, { rimStrength: 0 }),
    pants: toon(0xffffff, { map: rep(camo, 0.5, 0.6) }),
    sleeve: toon(0xffffff, { map: rep(clothTexture('rockSleeve' + (o.sleeveKey ?? ''), o.sleeveColor ?? '#2b2733', 'rgba(255,255,255,0.08)', 5), 1, 1), rim: 0x9aa8ff, rimStrength: 0.55 }),
    leather: toon(o.leather ?? ROCK.leather, { rim: 0x9aa8ff, rimStrength: 0.55 }),
    chrome: toon(ROCK.chrome, { rim: 0xffffff, rimStrength: 0.8 }),
    ink: toon(0x16141a, { rimStrength: 0.2 }),
    lens: toon(0x1a1830, { rim: 0xff70d0, rimStrength: 0.9 }),
    frame: toon(0x101014, { rimStrength: 0.4 }),
    mouthInk: toon(PAL.mouth, { rimStrength: 0 }),
  };
}

export { bake, rng, xf, merge, bootsBaked, handBaked };

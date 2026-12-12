// Cuerpo zombi compartido y parametrizable ("soldado enemigo zombificado", caricatura HD).
// Cada zombi concreto (recluta, casco, blindado, abanderado) llama a createZombie(cfg),
// añade sus accesorios a los huesos expuestos en z.rig y termina con z.finish().
// Convenciones: el modelo mira a +X; el lado -Z es el que ve la cámara (gags y detalles ahí).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { toon, glow, outline, shadows, roundedBox, capsule, paintedTexture } from '../../core/toon.js';

// ---------------------------------------------------------------- utilidades
export function rng(seed = 1) {
  let s = (seed * 2654435761) % 2147483647 || 7;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const easeOutBack = (t, s = 2.2) => { t = clamp01(t) - 1; return 1 + t * t * ((s + 1) * t + s); };
const lerp = (a, b, t) => a + (b - a) * t;

/** Clona y transforma una geometría (posición, rotación euler, escala). */
export function xform(geo, p, r, s) {
  p = p || [0, 0, 0]; r = r || [0, 0, 0]; s = s || [1, 1, 1];
  const g = geo.clone();
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s));
  g.applyMatrix4(m);
  return g;
}
export function merge(list) {
  // Normaliza atributos (algunas geometrías no traen uv) y fusiona.
  const norm = list.map((g) => { const n = g.index ? g.toNonIndexed() : g; if (!n.attributes.uv) n.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2)); for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; });
  return mergeGeometries(norm, false);
}
export function mesh(geo, mat, parent, p, r, s) {
  const m = new THREE.Mesh(geo, mat);
  if (p) m.position.set(...p);
  if (r) m.rotation.set(...r);
  if (s) m.scale.set(...s);
  if (parent) parent.add(m);
  return m;
}
export function group(parent, p, r) {
  const g = new THREE.Group();
  if (p) g.position.set(...p);
  if (r) g.rotation.set(...r);
  if (parent) parent.add(g);
  return g;
}
/** Cambia la geometría de una malla y de su contorno (inverted hull). */
export function swapGeo(m, geo) {
  m.geometry = geo;
  for (const c of m.children) if (c.userData.isOutlineMesh) c.geometry = geo;
}
/** Dirección unitaria desde azimut (desde +X hacia +Z) y elevación. */
export const dirAE = (az, el) => new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
const ZAXIS = new THREE.Vector3(0, 0, 1), YAXIS = new THREE.Vector3(0, 1, 0);

/** Hendiduras (abolladuras) gaussianas hacia dentro sobre una geometría centrada. */
export function dentGeometry(base, dents) {
  const g = base.clone();
  const p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let push = 0;
    for (const d of dents) {
      c.set(...d.at);
      const dist2 = v.distanceToSquared(c);
      push += d.depth * Math.exp(-dist2 / (d.r * d.r));
    }
    if (push) {
      const n = d3norm(v, g);
      v.addScaledVector(n, -push);
      p.setXYZ(i, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return g;
}
function d3norm(v, g) {
  // normal aproximada radial respecto al eje Y (sirve para cascos y bidones)
  const n = new THREE.Vector3(v.x, g.userData.radialY ? 0 : v.y, v.z);
  if (n.lengthSq() < 1e-8) n.set(0, 1, 0);
  return n.normalize();
}

/** Anillo abierto con borde inferior desgarrado (puños, bajos rotos). */
export function raggedTube(rTop, rBot, h, seg, seed, depth = 0.025) {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, seg, 3, true);
  const p = g.attributes.position, R = rng(seed);
  const jag = [];
  for (let i = 0; i <= seg; i++) jag.push((i % 2 ? 1 : 0.25) * depth * (0.5 + R()));
  jag[seg] = jag[0];
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (y < -h / 2 + 1e-4) {
      const a = Math.atan2(p.getX(i), p.getZ(i));
      const k = Math.round(((a + Math.PI) / (Math.PI * 2)) * seg) % (seg + 1);
      p.setY(i, y + jag[k]);
    }
  }
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- texturas
function noise(g, size, R, n, alpha, light) {
  for (let i = 0; i < n; i++) {
    const a = alpha * R();
    g.fillStyle = light ? `rgba(255,255,240,${a})` : `rgba(20,18,30,${a})`;
    const w = 1 + R() * 4;
    g.fillRect(R() * size, R() * size, w, w * (0.5 + R()));
  }
}
function blot(g, x, y, r, color) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
}
function stitchLine(g, x0, y0, x1, y1, color = 'rgba(30,25,35,0.75)', dash = 7, w = 2) {
  g.save(); g.strokeStyle = color; g.lineWidth = w; g.setLineDash([dash, dash * 0.8]);
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.restore();
}
function hole(g, x, y, rx, ry, R) {
  g.fillStyle = 'rgba(25,20,28,0.95)';
  g.beginPath();
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 7) {
    const k = 0.7 + R() * 0.5;
    g.lineTo(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k);
  }
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(220,215,190,0.55)'; g.lineWidth = 1.5;
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 5) {
    g.beginPath(); g.moveTo(x + Math.cos(a) * rx, y + Math.sin(a) * ry);
    g.lineTo(x + Math.cos(a) * rx * 1.35, y + Math.sin(a) * ry * 1.35); g.stroke();
  }
}

/** Tela de uniforme enemigo: camo apagado + suciedad + costuras + bolsillos + agujeros. */
export function uniformTexture(cols, seed = 3) {
  return paintedTexture('zUniform' + cols.join() + seed, 512, (g, S) => {
    const R = rng(seed);
    g.fillStyle = cols[0]; g.fillRect(0, 0, S, S);
    // camo de manchas suaves
    for (let k = 1; k < cols.length; k++) {
      g.fillStyle = cols[k];
      for (let i = 0; i < 16; i++) {
        const x = R() * S, y = R() * S, r = S * (0.05 + R() * 0.07);
        for (const ox of [-S, 0, S]) {
          g.beginPath();
          for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) { const rr = r * (0.6 + R() * 0.6); g.lineTo(x + ox + Math.cos(a) * rr * 1.5, y + Math.sin(a) * rr); }
          g.closePath(); g.fill();
        }
      }
    }
    noise(g, S, R, 2600, 0.12, false); noise(g, S, R, 1400, 0.10, true);
    // manchas de barro / sangre verde seca
    for (let i = 0; i < 9; i++) blot(g, R() * S, R() * S, 20 + R() * 40, 'rgba(60,45,30,0.35)');
    for (let i = 0; i < 4; i++) blot(g, R() * S, R() * S, 10 + R() * 20, 'rgba(70,110,60,0.35)');
    // desgaste claro
    for (let i = 0; i < 7; i++) blot(g, R() * S, R() * S, 18 + R() * 30, 'rgba(230,230,210,0.16)');
    // barro abajo (v=0 en la base de la chaqueta)
    const gr = g.createLinearGradient(0, S * 0.75, 0, S);
    gr.addColorStop(0, 'rgba(70,52,35,0)'); gr.addColorStop(1, 'rgba(70,52,35,0.55)');
    g.fillStyle = gr; g.fillRect(0, S * 0.75, S, S * 0.25);
    // tapeta frontal (u=0.25 en el torno = +X) con costuras
    g.fillStyle = 'rgba(25,25,40,0.25)'; g.fillRect(S * 0.245, 0, S * 0.012, S);
    stitchLine(g, S * 0.232, 0, S * 0.232, S); stitchLine(g, S * 0.27, 0, S * 0.27, S);
    // bolsillos de pecho
    for (const u of [0.15, 0.35]) {
      const x = S * u, y = S * 0.3, w = S * 0.08, h = S * 0.09;
      g.fillStyle = 'rgba(20,20,35,0.22)'; g.fillRect(x - w / 2, y, w, h);
      g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x - w / 2, y, w, h * 0.35);
      g.strokeStyle = 'rgba(20,20,30,0.7)'; g.lineWidth = 2; g.strokeRect(x - w / 2, y, w, h);
      stitchLine(g, x - w / 2 + 3, y + h * 0.35, x + w / 2 - 3, y + h * 0.35, 'rgba(20,20,30,0.6)', 4, 1.5);
    }
    // costuras laterales y de espalda
    stitchLine(g, S * 0.5, 0, S * 0.5, S, 'rgba(25,25,35,0.5)'); stitchLine(g, 0, S * 0.12, S, S * 0.12, 'rgba(25,25,35,0.45)');
    // agujeros con hilachas
    hole(g, S * 0.62, S * 0.55, 10, 7, R); hole(g, S * 0.42, S * 0.7, 7, 9, R); hole(g, S * 0.9, S * 0.4, 8, 6, R);
    // rasguño de garras
    g.strokeStyle = 'rgba(25,20,30,0.8)'; g.lineWidth = 3;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(S * (0.08 + i * 0.025), S * 0.52); g.lineTo(S * (0.12 + i * 0.025), S * 0.66); g.stroke(); }
  });
}
export function pantsTexture(base, seed = 5) {
  return paintedTexture('zPants' + base + seed, 256, (g, S) => {
    const R = rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, S, S);
    noise(g, S, R, 1500, 0.14, false); noise(g, S, R, 700, 0.1, true);
    for (let i = 0; i < 6; i++) blot(g, R() * S, R() * S, 15 + R() * 30, 'rgba(50,35,25,0.35)');
    const gr = g.createLinearGradient(0, S * 0.6, 0, S);
    gr.addColorStop(0, 'rgba(60,45,30,0)'); gr.addColorStop(1, 'rgba(60,45,30,0.6)');
    g.fillStyle = gr; g.fillRect(0, S * 0.6, S, S * 0.4);
    stitchLine(g, S * 0.5, 0, S * 0.5, S, 'rgba(30,20,15,0.5)', 5, 1.5);
    hole(g, S * 0.2, S * 0.45, 6, 8, R);
  }, { repeat: true });
}
export function patchTexture(base, line, seed = 7, plaid = false) {
  return paintedTexture('zPatch' + base + line + seed + plaid, 128, (g, S) => {
    const R = rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, S, S);
    if (plaid) {
      g.fillStyle = 'rgba(30,20,20,0.35)';
      for (let i = 0; i < S; i += 24) { g.fillRect(i, 0, 9, S); g.fillRect(0, i, S, 9); }
      g.fillStyle = 'rgba(255,240,200,0.25)';
      for (let i = 12; i < S; i += 24) { g.fillRect(i, 0, 2, S); g.fillRect(0, i, S, 2); }
    }
    noise(g, S, R, 300, 0.15, false);
    g.save(); g.strokeStyle = line; g.lineWidth = 4; g.setLineDash([9, 6]);
    g.strokeRect(10, 10, S - 20, S - 20); g.restore();
  });
}
/** Piel de cabeza (mapa esférico: u=0.5 = +X frente, u=0.75 = -Z lado cámara). */
export function headTexture(skin, seed = 11, opts = {}) {
  return paintedTexture('zHead' + skin + seed + JSON.stringify(opts), 512, (g, S) => {
    const R = rng(seed);
    g.fillStyle = skin; g.fillRect(0, 0, S, S);
    noise(g, S, R, 1800, 0.07, false); noise(g, S, R, 900, 0.07, true);
    // manchas de descomposición y moratones violáceos
    for (let i = 0; i < 10; i++) blot(g, R() * S, S * (0.1 + R() * 0.75), 14 + R() * 34, 'rgba(40,80,70,0.30)');
    for (let i = 0; i < 4; i++) blot(g, R() * S, S * (0.15 + R() * 0.6), 10 + R() * 18, 'rgba(110,70,120,0.28)');
    // mejillas hundidas (sombra) y frente más clara
    blot(g, S * 0.5, S * 0.25, 80, 'rgba(235,245,225,0.22)');
    // ojeras oscuras bajo los ojos
    for (const [u, r] of opts.eyes || [[0.58, 46], [0.43, 30]]) blot(g, S * u, S * 0.47, r, 'rgba(60,40,80,0.40)');
    // cicatriz con grapas en la frente/cráneo, hacia el lado cámara
    if (opts.scar !== false) {
      g.strokeStyle = 'rgba(70,30,50,0.85)'; g.lineWidth = 4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(S * 0.52, S * 0.14); g.bezierCurveTo(S * 0.58, S * 0.2, S * 0.62, S * 0.16, S * 0.7, S * 0.27); g.stroke();
      g.strokeStyle = 'rgba(30,20,30,0.9)'; g.lineWidth = 2.5;
      for (let i = 0; i < 7; i++) {
        const t = i / 6, x = S * (0.52 + 0.18 * t), y = S * (0.14 + 0.13 * t) + Math.sin(t * 6) * 3;
        g.beginPath(); g.moveTo(x - 6, y - 7); g.lineTo(x + 6, y + 7); g.stroke();
      }
    }
    // venas
    g.strokeStyle = 'rgba(50,70,90,0.35)'; g.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      let x = R() * S, y = S * (0.2 + R() * 0.5);
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 4; k++) { x += (R() - 0.5) * 30; y += (R() - 0.3) * 20; g.lineTo(x, y); }
      g.stroke();
    }
    // barba de tres días en la zona inferior del frente
    if (opts.stubble) { g.fillStyle = 'rgba(40,55,55,0.35)'; for (let i = 0; i < 500; i++) g.fillRect(S * (0.35 + R() * 0.3), S * (0.6 + R() * 0.15), 2, 2); }
  });
}
export function skinTexture(skin, seed = 13) {
  return paintedTexture('zSkin' + skin + seed, 128, (g, S) => {
    const R = rng(seed);
    g.fillStyle = skin; g.fillRect(0, 0, S, S);
    noise(g, S, R, 400, 0.08, false);
    for (let i = 0; i < 6; i++) blot(g, R() * S, R() * S, 8 + R() * 16, 'rgba(40,80,70,0.3)');
    for (let i = 0; i < 2; i++) blot(g, R() * S, R() * S, 8 + R() * 10, 'rgba(110,70,120,0.25)');
  }, { repeat: true });
}

// ---------------------------------------------------------------- geometrías cacheadas
const G = {};
function geos() {
  if (G.ready) return G;
  G.ready = true;
  // torso en forma de pera (torno): v=0 abajo, u=0.25 frente (+X)
  const prof = [[0.0, -0.05], [0.16, -0.045], [0.2, 0.0], [0.215, 0.08], [0.212, 0.17], [0.195, 0.25], [0.165, 0.305], [0.11, 0.34], [0.05, 0.355], [0.0, 0.36]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  G.torso = new THREE.LatheGeometry(prof, 24);
  G.hem = raggedTube(0.205, 0.222, 0.08, 18, 4, 0.035);
  G.sphere = new THREE.SphereGeometry(1, 20, 14);
  G.sphereHi = new THREE.SphereGeometry(1, 24, 18);
  G.thigh = capsule(0.072, 0.1, 6, 14);
  G.shin = capsule(0.06, 0.07, 6, 14);
  G.shinBare = capsule(0.034, 0.09, 6, 10);
  G.sock = raggedTube(0.042, 0.05, 0.05, 12, 9, 0.012);
  G.pantRag = raggedTube(0.07, 0.074, 0.06, 16, 21, 0.03);
  const boot = roundedBox(0.24, 0.115, 0.15, 0.052, 3);
  { // puntera abombada
    const p = boot.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      if (x > 0) { const k = 1 + x * 1.3; p.setY(i, p.getY(i) * (p.getY(i) > 0 ? k : 1)); p.setZ(i, p.getZ(i) * (1 + x * 0.6)); }
    }
    boot.computeVertexNormals();
  }
  G.boot = boot;
  G.sole = roundedBox(0.255, 0.03, 0.16, 0.014, 2);
  G.shaft = new THREE.CylinderGeometry(0.06, 0.066, 0.08, 14);
  G.sleeve = capsule(0.064, 0.09, 6, 14);
  G.cuff = raggedTube(0.068, 0.074, 0.06, 14, 31, 0.03);
  G.fore = capsule(0.04, 0.1, 6, 12);
  // mano: palma + 3 dedos garra + pulgar
  G.palm = new THREE.SphereGeometry(1, 16, 12);
  const fing = capsule(0.016, 0.045, 4, 8);
  G.fingers = merge([
    xform(fing, [-0.012, -0.085, -0.026], [0.12, 0, -0.55]),
    xform(fing, [-0.016, -0.095, 0.0], [0, 0, -0.6]),
    xform(fing, [-0.012, -0.083, 0.026], [-0.14, 0, -0.5]),
    xform(capsule(0.017, 0.03, 4, 8), [0.02, -0.055, -0.035], [0.5, 0, 0.6]),
  ]);
  G.neck = capsule(0.056, 0.07, 6, 12);
  G.stump = new THREE.CylinderGeometry(1, 1, 1, 14);
  G.tooth = roundedBox(0.034, 0.055, 0.024, 0.01, 2);
  G.epaulette = merge([xform(roundedBox(0.075, 0.018, 0.11, 0.008, 2), [0, 0, 0]), xform(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 8), [0.0, 0.012, 0.03])]);
  G.tag = roundedBox(0.012, 0.07, 0.048, 0.006, 2);
  G.button = new THREE.CylinderGeometry(0.016, 0.016, 0.01, 10);
  G.xmark = merge([xform(roundedBox(0.01, 0.07, 0.012, 0.004, 1), [0, 0, 0], [0, 0, 0.8]), xform(roundedBox(0.01, 0.07, 0.012, 0.004, 1), [0, 0, 0], [0, 0, -0.8])]);
  return G;
}

// ---------------------------------------------------------------- ojo caricaturesco
function makeEye(parent, mats, { r, pupil, dir, dist, lid = 0, lidTilt = 0 }) {
  const e = new THREE.Group();
  e.position.copy(dir.clone().multiplyScalar(dist));
  e.quaternion.setFromUnitVectors(ZAXIS, dir.clone().normalize());
  parent.add(e);
  const inner = group(e); // se escala en el parpadeo
  const ball = mesh(G.sphereHi, mats.eyeWhite, inner, [0, 0, 0], null, [r, r, r * 0.92]);
  const look = group(inner);
  const pup = mesh(G.sphere, mats.pupil, look, [0, 0, r * 0.88], null, [pupil, pupil, pupil * 0.45]);
  const shine = mesh(G.sphere, mats.shine, look, [pupil * 0.45, pupil * 0.55, r * 0.97], null, [pupil * 0.32, pupil * 0.32, pupil * 0.2]);
  shine.userData.noOutline = true;
  const x = mesh(G.xmark, mats.pupil, inner, [0, 0, r * 0.9], null, [r / 0.085, r / 0.085, 1]);
  x.visible = false; x.userData.noOutline = true;
  let lidMesh = null;
  if (lid > 0) {
    // párpado: casquete de piel sobre la parte superior del ojo
    const lg = new THREE.SphereGeometry(r * 1.08, 18, 10, 0, Math.PI * 2, 0, Math.PI * (0.32 + lid * 0.25));
    lidMesh = mesh(lg, mats.skinPlain, inner, [0, 0, 0], [0.9 + lidTilt, 0, 0]);
  }
  return { e, inner, look, pup, shine, x, ball, lidMesh };
}

// ---------------------------------------------------------------- el zombi
/**
 * cfg: {
 *  skin, uniform: [4 colores], pants, hunch (0..1.3), headScale, gait: 'drag'|'strut'|'heavy',
 *  walkPeriod, hair, bandaid, mustache, stubble, smallLid, bigLid, proud, armPose: [rL, rR] (elevación brazos),
 *  holdRight (sostiene algo con la derecha: brazo fijo), seed, dieVariant
 * }
 */
let _dieCounter = 0;
export function createZombie(cfg = {}) {
  geos();
  const C = Object.assign({
    skin: '#8eb59e', uniform: ['#5b6a7d', '#4b5868', '#6c7a8a', '#414b58'], pants: '#6e5a48', hunch: 1, headScale: 1,
    gait: 'drag', walkPeriod: 1.3, hair: true, bandaid: false, mustache: false, stubble: false, smallLid: 0.45, bigLid: 0,
    proud: false, faceTurn: 0.38, eyePush: 0, poseMod: null, actions: {}, scale: 1, bareShin: true, armPose: [1.32, 1.08], holdRight: false, seed: 1, bodyWidth: 1, eyeScale: 1,
  }, cfg);
  const dieVariant = C.dieVariant ?? (_dieCounter++ % 2);
  const skinCol = new THREE.Color(C.skin);

  // ---------- materiales (por instancia)
  const mats = {
    head: toon(0xffffff, { map: headTexture(C.skin, C.seed * 7 + 11, { stubble: C.stubble, scar: C.scar }), rim: 0xd8fff0, rimStrength: 0.18 }),
    skin: toon(0xffffff, { map: skinTexture(C.skin, C.seed + 13), rim: 0xd8fff0, rimStrength: 0.18 }),
    skinPlain: toon(skinCol.clone().multiplyScalar(0.92), { rim: 0xd8fff0, rimStrength: 0.25 }),
    skinDark: toon(skinCol.clone().multiplyScalar(0.62).lerp(new THREE.Color(0x7a4a78), 0.35), { rimStrength: 0.1 }),
    jacket: toon(0xffffff, { map: uniformTexture(C.uniform, C.seed + 3), rim: 0xcfe0ff, rimStrength: 0.25 }),
    jacketPlain: toon(new THREE.Color(C.uniform[0]).multiplyScalar(0.95)),
    pants: toon(0xffffff, { map: pantsTexture(C.pants, C.seed + 5) }),
    boot: toon(0x3a302d, { rimStrength: 0.35 }),
    sole: toon(0x2a2220),
    leather: toon(0x5e4330),
    metal: toon(0xc9d0d2, { rim: 0xffffff, rimStrength: 0.5 }),
    brass: toon(0xd8b25a, { rim: 0xfff0b0, rimStrength: 0.45 }),
    mouth: toon(0x3a0f1c, { rimStrength: 0 }),
    teeth: toon(0xf2e7bd, { rimStrength: 0.15 }),
    tongue: toon(0x9b4f7a),
    eyeWhite: toon(0xe4e0bf, { rimStrength: 0.0 }),
    pupil: toon(0x161216, { rimStrength: 0 }),
    eyeVeins: null,
    shine: glow(0xffffff, 1.1),
    brow: toon(0x2c3430, { rimStrength: 0.04 }),
    hair: toon(0x2a332f, { rimStrength: 0.05 }),
    stache: toon(0x4a4038, { rimStrength: 0.08 }),
    flesh: toon(0x8a2a3a),
    bone: toon(0xf0e8cc),
    patchA: toon(0xffffff, { map: patchTexture('#b59c6a', 'rgba(40,30,20,0.9)', 7) }),
    patchB: toon(0xffffff, { map: patchTexture('#9a4a3a', 'rgba(255,230,190,0.9)', 8, true) }),
    sock: toon(0x8d8a80),
    lace: toon(0xd9cfb0),
  };

  // ---------- jerarquía
  const root = new THREE.Group();
  const fall = group(root);            // pivote de caída (muerte)
  const body = group(fall);
  const HIP = 0.4;
  const hips = group(body, [0, HIP, 0]);
  const rig = { root, fall, body, hips };

  // ---------- piernas
  const legs = {};
  for (const side of ['L', 'R']) {
    const sz = side === 'L' ? -1 : 1;
    const leg = group(hips, [0, -0.01, sz * 0.1 * C.bodyWidth]);
    const knee = group(leg, [0, -0.18, 0]);
    const ankle = group(knee, [0, -0.15, 0]);
    const bareShin = side === 'L' && C.gait !== 'strut' && C.bareShin; // pernera rota en el lado cámara
    mesh(G.thigh, mats.pants, leg, [0, -0.085, 0], null, [1.05, 1, 1.05]);
    if (bareShin) {
      mesh(G.pantRag, mats.pants, knee, [0, -0.005, 0]);
      mesh(G.shinBare, mats.skin, knee, [0, -0.08, 0]);
      mesh(G.sock, mats.sock, ankle, [0, 0.07, 0]);
    } else {
      mesh(G.shin, mats.pants, knee, [0, -0.07, 0]);
    }
    mesh(G.shaft, mats.boot, ankle, [0, 0.025, 0]);
    mesh(G.boot, mats.boot, ankle, [0.045, -0.012, 0]);
    mesh(G.sole, mats.sole, ankle, [0.045, -0.058, 0]);
    legs[side] = { leg, knee, ankle };
  }
  // cordones desatados arrastrando (bota del lado cámara)
  {
    const a = legs.L.ankle;
    const mk = (pts) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 16, 0.007, 5, false);
    const lace = merge([
      mk([[0.07, 0.04, -0.02], [0.04, 0.0, -0.075], [-0.02, -0.055, -0.1], [-0.1, -0.066, -0.08], [-0.16, -0.067, -0.1]]),
      mk([[0.07, 0.04, 0.0], [0.05, -0.01, -0.06], [0.0, -0.062, -0.09], [-0.05, -0.066, -0.13]]),
    ]);
    const lm = mesh(lace, mats.lace, a); lm.userData.outlineThickness = 0.006;
  }

  // ---------- torso
  const spine = group(hips, [0, 0.02, 0]);
  mesh(G.sphere, mats.pants, hips, [0, 0.0, 0], null, [0.17, 0.1, 0.16 * C.bodyWidth]); // pelvis
  const torso = mesh(G.torso, mats.jacket, spine, [0, 0, 0], null, [1, 1, 0.86 * C.bodyWidth]);
  mesh(G.hem, mats.jacket, spine, [0, 0.0, 0], null, [1, 1, 0.86 * C.bodyWidth]);
  // cinturón + hebilla + cantimplora
  mesh(new THREE.TorusGeometry(0.205, 0.022, 8, 28), mats.leather, spine, [0, 0.04, 0], [Math.PI / 2, 0, 0], [1, 0.87 * C.bodyWidth, 1]);
  mesh(roundedBox(0.02, 0.05, 0.06, 0.008), mats.brass, spine, [0.205, 0.04, 0], [0, 0, -0.1]);
  const chest = group(spine, [0, 0.25, 0]);
  rig.spine = spine; rig.chest = chest; rig.torso = torso;
  // joroba
  mesh(G.sphere, mats.jacket, chest, [-0.09, -0.01, 0], [0, 0, 0.3], [0.15 * C.hunch + 0.02, 0.14, 0.16 * C.bodyWidth]);
  // cuello de la chaqueta
  mesh(new THREE.TorusGeometry(0.085, 0.032, 8, 20), mats.jacketPlain, chest, [0.02, 0.085, 0], [Math.PI / 2, 0.25, 0]);
  // botones: dos cosidos y uno colgando de un hilo
  {
    const bg = merge([xform(G.button, [0.203, -0.03, 0], [0, 0, Math.PI / 2]), xform(G.button, [0.209, -0.12, 0], [0, 0, Math.PI / 2])]);
    mesh(bg, mats.brass, chest).userData.noOutline = true;
    const dang = group(chest, [0.208, -0.2, -0.005]);
    const th = mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.05, 4), mats.pupil, dang, [0.0, -0.025, 0]); th.userData.noOutline = true;
    mesh(G.button, mats.brass, dang, [0.004, -0.055, 0], [0, 0, Math.PI / 2 + 0.4]).userData.noOutline = true;
    rig.dangleButton = dang;
  }
  // parches cosidos (lado cámara)
  mesh(roundedBox(0.09, 0.08, 0.02, 0.008), mats.patchB, spine, [0.03, 0.13, -0.183 * C.bodyWidth], [0, 0.15, 0.12]);
  // placa identificativa: cadena + chapa que cuelga
  {
    const pts = [[0.04, 0.09, -0.08], [0.13, 0.03, -0.07], [0.19, -0.06, -0.02], [0.2, -0.085, 0.0], [0.19, -0.06, 0.02], [0.13, 0.03, 0.07], [0.04, 0.09, 0.08]];
    const chain = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 24, 0.0045, 4, false);
    mesh(chain, mats.metal, chest).userData.noOutline = true;
    const tagPivot = group(chest, [0.2, -0.085, 0]);
    mesh(G.tag, mats.metal, tagPivot, [0.008, -0.04, 0], [0, 0, 0.0]).userData.outlineThickness = 0.008;
    rig.tag = tagPivot;
  }

  // ---------- brazos
  const arms = {};
  for (const side of ['L', 'R']) {
    const sz = side === 'L' ? -1 : 1;
    const sh = group(chest, [0.01, 0.03, sz * 0.2 * C.bodyWidth]);
    mesh(G.sphere, mats.jacket, sh, [0, 0, 0], null, [0.078, 0.07, 0.078]); // hombro
    // hombrera (charretera) con botón
    const ep = mesh(G.epaulette, mats.jacketPlain, chest, [0.0, 0.085, sz * 0.15 * C.bodyWidth], [sz * 0.35, 0, 0]);
    ep.userData.outlineThickness = 0.008;
    mesh(G.sleeve, mats.jacket, sh, [0, -0.07, 0]);
    mesh(G.cuff, mats.jacket, sh, [0, -0.135, 0]);
    const elbow = group(sh, [0, -0.15, 0]);
    const fore = group(elbow);
    mesh(G.fore, mats.skin, fore, [0, -0.07, 0]);
    const wrist = group(fore, [0, -0.15, 0]);
    mesh(G.palm, mats.skin, wrist, [-0.004, -0.04, 0], null, [0.04, 0.055, 0.05]);
    mesh(G.fingers, mats.skin, wrist);
    arms[side] = { sh, elbow, fore, wrist };
  }
  // muñón del codo (oculto hasta perder el antebrazo)
  const armStump = group(arms.L.elbow, [0, -0.005, 0]);
  mesh(G.stump, mats.flesh, armStump, [0, -0.012, 0], null, [0.05, 0.018, 0.05]);
  mesh(G.stump, mats.bone, armStump, [0, -0.03, 0], null, [0.018, 0.03, 0.018]);
  armStump.visible = false;
  // parche del hombro (insignia enemiga) en el lado cámara
  mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 16), mats.patchA, arms.L.sh, [0, -0.055, -0.064], [Math.PI / 2, 0, 0]);

  // ---------- cuello y cabeza
  const neck = mesh(G.neck, mats.skin, chest, [0.05, 0.1, 0], [0, 0, -0.35]);
  const headPivot = group(chest, [0.06, 0.15, 0]);
  const neckStump = group(chest, [0.085, 0.15, 0]);
  mesh(G.stump, mats.flesh, neckStump, [0, 0, 0], null, [0.06, 0.02, 0.06]);
  mesh(G.stump, mats.bone, neckStump, [0, 0.02, 0], null, [0.02, 0.03, 0.02]);
  neckStump.visible = false;
  const hs = C.headScale;
  const skull = group(headPivot, [0.0 * hs, 0.2 * hs, 0]);
  skull.scale.setScalar(hs);
  rig.headPivot = headPivot; rig.skull = skull; rig.neck = neck;

  // cráneo con bultos (chichón en el lado cámara)
  {
    const g = new THREE.SphereGeometry(0.23, 24, 18);
    const p = g.attributes.position, v = new THREE.Vector3();
    const bump = dirAE(-0.9, 0.85);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const d = v.clone().normalize();
      let k = 1 + 0.025 * Math.sin(d.x * 5 + 1) * Math.sin(d.y * 4 + 2) + 0.02 * Math.sin(d.z * 6);
      if (d.y > 0) k *= 1 + d.y * 0.07;                    // cráneo alto
      if (d.x < -0.3) k *= 1 - (-d.x - 0.3) * 0.12;          // nuca plana
      if (C.bandaid) k += 0.16 * Math.exp(-d.distanceToSquared(bump) / 0.03); // chichón
      k += 0.03 * Math.exp(-((d.x - 0.75) ** 2 + (d.y - 0.45) ** 2 + d.z * d.z) / 0.05); // ceja prominente
      v.multiplyScalar(k);
      p.setXYZ(i, v.x, v.y * 1.04, v.z * 0.97);
    }
    g.computeVertexNormals();
    rig.cranium = mesh(g, mats.head, skull);
    if (C.bandaid) { // tiritas en cruz sobre el chichón
      const at = bump.clone().multiplyScalar(0.23 * 1.2);
      const bandG = merge([xform(roundedBox(0.11, 0.032, 0.012, 0.006, 2), [0, 0, 0], [0, 0, 0.6]), xform(roundedBox(0.11, 0.032, 0.012, 0.006, 2), [0, 0, 0], [0, 0, -0.6])]);
      const bm = mesh(bandG, toon(0xe8c08e), skull);
      bm.position.copy(at); bm.quaternion.setFromUnitVectors(ZAXIS, bump);
      bm.userData.outlineThickness = 0.008;
    }
  }
  // interior de boca
  mesh(G.sphere, mats.mouth, skull, [0.1, -0.075, 0], null, [0.13, 0.08, 0.12]);
  // mandíbula prognata
  const jaw = group(skull, [0.0, -0.06, 0]);
  mesh(G.sphereHi, mats.head, jaw, [0.088, -0.072, 0], null, [0.18, 0.1, 0.17]);
  rig.jaw = jaw;
  // dientes torcidos: inferiores asomando por encima del labio + un colmillo superior
  if (C.teeth !== false) {
    const low = [];
    const spec = [[-0.5, 0.05, 0.25], [-0.12, 0.034, -0.15], [0.36, 0.058, -0.3]];
    for (const [a, h, tilt] of spec) {
      low.push(xform(G.tooth, [0.088 + 0.168 * Math.cos(a), -0.02 + h * 0.35, 0.16 * Math.sin(a)], [tilt * 0.6, -a, tilt], [1, h / 0.055, 1]));
    }
    mesh(merge(low), mats.teeth, jaw).userData.outlineThickness = 0.007;
    const up = merge([xform(G.tooth, [0.205, -0.085, 0.045], [0, -0.2, 0.25], [1.1, 0.9, 1]), xform(G.tooth, [0.21, -0.08, -0.022], [0, 0.1, -0.15], [0.8, 0.6, 0.9])]);
    mesh(up, mats.teeth, skull).userData.outlineThickness = 0.007;
  }
  // lengua (aparece en la muerte)
  const tongue = mesh(capsule(0.035, 0.06, 4, 10), mats.tongue, jaw, [0.2, -0.04, 0.03], [0.3, 0, -1.2], [1, 1, 0.6]);
  tongue.visible = false;
  // nariz achatada
  mesh(G.sphere, mats.skinDark, skull, [0.228, -0.005, -0.02], [0, 0, 0.4], [0.045, 0.036, 0.04]);
  // orejas (la del lado cámara mordisqueada: más pequeña y caída)
  mesh(G.sphere, mats.skinPlain, skull, [-0.01, 0.0, -0.225], [0.3, 0, 0.5], [0.04, 0.06, 0.022]);
  mesh(G.sphere, mats.skinPlain, skull, [-0.01, 0.01, 0.225], [-0.2, 0, -0.2], [0.042, 0.07, 0.022]);

  // ojos desparejos: uno enorme y saltón (lado cámara) y uno pequeño medio cerrado
  const es = C.eyeScale;
  const eyeBig = makeEye(skull, mats, { r: 0.088 * es, pupil: 0.026 * es, dir: dirAE(-0.5, 0.17), dist: 0.195 + C.eyePush, lid: C.bigLid });
  const eyeSmall = makeEye(skull, mats, { r: 0.055 * es, pupil: 0.028 * es, dir: dirAE(0.47, 0.2), dist: 0.205 + C.eyePush, lid: C.smallLid, lidTilt: 0.1 });
  rig.eyes = [eyeBig, eyeSmall];
  // cejas: la del ojo grande arqueada hacia arriba, la otra caída
  const brows = [];
  const bs = C.browSlant || [C.proud ? -0.15 : 0.35, C.proud ? 0.2 : -0.45];
  for (const [az, el, len, slant, lift] of [[-0.5, 0.52, 0.11, bs[0], 0.03], [0.47, 0.47, 0.085, bs[1], 0]]) {
    const n = dirAE(az, el);
    const t = new THREE.Vector3(-Math.sin(az), 0, Math.cos(az));
    const axis = t.clone().multiplyScalar(Math.cos(slant)).add(new THREE.Vector3(0, Math.sin(slant), 0)).normalize();
    const b = mesh(capsule(0.02, len, 4, 8), mats.brow, skull);
    b.position.copy(n.multiplyScalar(0.238 + lift));
    b.quaternion.setFromUnitVectors(YAXIS, axis);
    brows.push(b);
  }
  rig.brows = brows;
  // pelos sueltos
  if (C.hair) {
    const strands = [];
    const mk = (pts) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 10, 0.0065, 5, false);
    // tres pelos supervivientes: uno de punta, uno caído en tirabuzón, uno corto
    strands.push(mk([[-0.02, 0.24, -0.01], [-0.03, 0.29, -0.02], [-0.01, 0.325, -0.03], [0.03, 0.335, -0.035]]));
    strands.push(mk([[-0.08, 0.225, 0.05], [-0.1, 0.27, 0.06], [-0.14, 0.275, 0.07], [-0.15, 0.25, 0.075], [-0.13, 0.24, 0.07]]));
    strands.push(mk([[0.04, 0.235, 0.05], [0.06, 0.265, 0.06], [0.09, 0.27, 0.065]]));
    mesh(merge(strands), mats.hair, skull).userData.outlineThickness = 0.006;
  }
  if (C.mustache) {
    // bigote ralo y caído
    const mg = merge([xform(G.sphere, [0.236, -0.03, -0.05], [1.1, 0.25, 0.2], [0.014, 0.045, 0.014]), xform(G.sphere, [0.238, -0.03, 0.035], [-1.1, -0.25, 0.2], [0.014, 0.04, 0.014])]);
    mesh(mg, mats.stache, skull).userData.outlineThickness = 0.006;
  }

  // ---------- estado de animación
  const S = {
    action: C.gait === 'none' ? 'idle' : 'walk', at: 0, time: 0, walkPh: 0, eatPh: 0,
    hurtT: 9, from: null, blendT: 1, blendDur: 0.2,
    detached: { arm: false, head: false, armor: false },
    blinkA: 1.3, blinkB: 2.6,
  };
  const P = {}; // pose actual
  const hooks = [];
  let armor = null; // { object, setStage }

  function base() {
    return {
      fallZ: 0, fallX: 0, hipsX: 0, hipsY: 0, spineX: 0, spineY: 0, spineZ: -0.22 * C.hunch, chestZ: -0.12 * C.hunch, sq: 1,
      headX: 0.08, headY: C.faceTurn, headZ: 0.3 * C.hunch, jaw: 0.12,
      lHip: 0, lHipX: 0, lKnee: 0, lFoot: 0, rHip: 0, rHipX: 0, rKnee: 0, rFoot: 0,
      lShZ: C.armPose[0], lShY: 0.18, lShX: 0, lElb: -0.1, lWr: -0.55,
      rShZ: C.armPose[1], rShY: -0.18, rShX: 0, rElb: -0.15, rWr: -0.6,
      dead: 0, tongue: 0, eyeOpen: 1, pivX: 0, pivY: 0,
    };
  }

  function poseWalk(dt) {
    const p = base();
    S.walkPh = (S.walkPh + dt / C.walkPeriod) % 1;
    const w = S.walkPh * Math.PI * 2, s = Math.sin(w), c = Math.cos(w);
    if (C.gait === 'strut') {
      // desfile orgulloso: rodillas altas, pecho fuera, barbilla arriba
      p.spineZ = 0.02 + 0.03 * Math.sin(2 * w); p.chestZ = 0.08;
      p.headZ = 0.12 + 0.05 * Math.sin(2 * w - 0.6); p.headX = 0.06 * Math.sin(w - 0.5);
      p.lHip = 0.55 * s + 0.05; p.lKnee = -Math.max(0, Math.sin(w + 0.6)) * 1.0 - 0.05; p.lFoot = -0.6 * p.lHip - 0.4 * p.lKnee;
      p.rHip = -0.55 * s + 0.05; p.rKnee = -Math.max(0, Math.sin(w + Math.PI + 0.6)) * 1.0 - 0.05; p.rFoot = -0.6 * p.rHip - 0.4 * p.rKnee;
      p.hipsY = -0.015 + 0.03 * Math.abs(Math.cos(w)) - 0.02;
      p.fallX = 0.05 * s; p.spineY = 0.12 * s;
      p.lShZ = 0.15 - 0.7 * s; p.lShY = 0.1; p.lElb = 0.35 + 0.3 * Math.max(0, -s); p.lWr = 0.1;
      p.jaw = 0.06 + 0.04 * Math.max(0, Math.sin(2 * w));
    } else if (C.gait === 'heavy') {
      // pesado y a tientas: pasos anchos, brazos tanteando, cabeza buscando
      p.lHip = 0.32 * s; p.lKnee = -Math.max(0, Math.sin(w + 1.2)) * 0.55 - 0.08; p.lFoot = -(p.lHip + p.lKnee) * 0.7;
      p.rHip = -0.32 * s; p.rKnee = -Math.max(0, Math.sin(w + Math.PI + 1.2)) * 0.55 - 0.08; p.rFoot = -(p.rHip + p.rKnee) * 0.7;
      p.lHipX = 0.08; p.rHipX = -0.08;
      p.hipsY = -0.025 - 0.035 * Math.abs(Math.sin(w)) + 0.01;
      p.fallX = 0.1 * s; p.spineY = -0.08 * s;
      p.spineZ += 0.04 * Math.sin(2 * w + 0.4);
      p.headY = C.faceTurn + 0.35 * Math.sin(w * 0.5); p.headX = 0.1 * Math.sin(w - 0.8) + 0.06;
      p.lShZ = C.armPose[0] + 0.18 * Math.sin(w + 1.0); p.lShY = 0.35 + 0.25 * Math.sin(w * 0.5 + 1);
      p.rShZ = C.armPose[1] + 0.18 * Math.sin(w + Math.PI + 1.0); p.rShY = -0.35 - 0.25 * Math.sin(w * 0.5 + 2);
      p.lWr = -0.3 + 0.3 * Math.sin(w * 2); p.rWr = -0.3 + 0.3 * Math.sin(w * 2 + 1);
      p.jaw = 0.2 + 0.1 * Math.max(0, Math.sin(2 * w));
    } else {
      // arrastra el pie izquierdo (lado cámara, el del cordón desatado)
      p.rHip = 0.12 + 0.48 * s; p.rKnee = -(0.12 + 0.75 * Math.max(0, Math.sin(w + 1.0))); p.rFoot = -(p.rHip + p.rKnee) * 0.8;
      p.lHip = -0.08 - 0.24 * s; p.lKnee = -0.1 - 0.06 * Math.max(0, s); p.lFoot = 0.22 + 0.1 * s; // puntera arrastrando
      p.hipsY = 0.012 * Math.sin(2 * w) - 0.035 * Math.max(0, -s) - 0.01;
      p.fallX = 0.075 * s + 0.03; p.spineY = 0.12 * s; p.spineX = 0.05 * s;
      p.spineZ += 0.05 * Math.sin(2 * w + 0.6);
      p.headZ += 0.09 * Math.sin(2 * w - 0.9); p.headX = 0.14 * Math.sin(w - 0.8) + 0.08; p.headY = C.faceTurn + 0.06 * Math.sin(w);
      p.jaw = 0.14 + 0.14 * Math.max(0, Math.sin(2 * w - 1.2));
      p.lShZ = C.armPose[0] + 0.12 * Math.sin(w + 1.4); p.rShZ = C.armPose[1] + 0.14 * Math.sin(w + Math.PI + 1.6);
      p.lElb = 0.25 + 0.1 * Math.sin(w + 2); p.rElb = 0.15 + 0.12 * Math.sin(w + Math.PI + 2);
      p.lWr = -0.45 + 0.25 * Math.sin(w + 2.4); p.rWr = -0.5 + 0.25 * Math.sin(w + Math.PI + 2.4);
    }
    return p;
  }
  function poseIdle(dt) {
    const p = base();
    const t = S.time, w = t * Math.PI * 2 / 2.6;
    p.hipsY = -0.008 + 0.008 * Math.sin(w * 2);
    p.fallX = 0.035 * Math.sin(w);
    p.spineZ += 0.04 * Math.sin(w * 2 + 0.3); p.spineX = 0.04 * Math.sin(w);
    p.headX = 0.1 + 0.12 * Math.sin(w + 0.9); p.headZ += 0.06 * Math.sin(w * 2 - 0.5); p.headY = C.faceTurn + 0.1 * Math.sin(w * 0.5);
    p.jaw = 0.2 + 0.08 * Math.sin(w * 1.5);
    p.lHip = 0.06; p.rHip = -0.06; p.lKnee = -0.08; p.rKnee = -0.05; p.lFoot = 0.02; p.rFoot = 0.08;
    if (!C.proud) {
      p.lShZ = C.armPose[0] - 0.35 + 0.12 * Math.sin(w + 1.5); p.rShZ = C.armPose[1] - 0.4 + 0.12 * Math.sin(w + 2.5);
      p.lWr = -0.7 + 0.2 * Math.sin(w + 2.2); p.rWr = -0.75 + 0.2 * Math.sin(w + 3.2);
    } else {
      p.spineZ = 0.03; p.chestZ = 0.08; p.headZ = 0.15 + 0.03 * Math.sin(w * 2);
      p.lShZ = 0.1; p.lShX = 0.45; p.lElb = 1.6; p.lWr = 0.3; // mano en la cadera, ufano
      p.jaw = 0.05;
    }
    return p;
  }
  function poseEat(dt) {
    const p = base();
    const per = 0.62;
    S.eatPh = (S.eatPh + dt / per) % 1;
    const e = S.eatPh;
    // k: -1 = cabeza atrás cargando, +1.2 = mordisco con sobrepaso
    let k, jaw;
    if (e < 0.45) { const u = e / 0.45; k = -Math.sin(u * Math.PI / 2); jaw = 0.12 + 0.62 * smooth(0, 1, u); }
    else if (e < 0.6) { const u = (e - 0.45) / 0.15; k = lerp(-1, 1.15, easeOutBack(u, 2.6)); jaw = lerp(0.74, -0.02, smooth(0, 0.6, u)); }
    else { const u = (e - 0.6) / 0.4; k = lerp(1.15, 0, smooth(0, 1, u)); jaw = 0.02 + 0.09 * Math.abs(Math.sin(u * Math.PI * 3)); }
    p.spineZ = -0.2 * C.hunch - 0.16 * k; p.chestZ = -0.1 * C.hunch - 0.08 * k;
    p.headZ = 0.32 * C.hunch + 0.1 - 0.3 * k; p.headX = 0.1 - 0.08 * k; p.headY = C.faceTurn * 0.6; p.jaw = jaw;
    p.hipsX = 0.035 * k; p.hipsY = -0.03 - 0.01 * Math.max(0, k);
    p.sq = 1 - 0.05 * Math.max(0, k) + 0.03 * Math.max(0, -k);
    p.lHip = 0.42; p.lKnee = -0.45; p.lFoot = 0.05; p.rHip = -0.28; p.rKnee = -0.18; p.rFoot = 0.4;
    // garras agarrando alternadas
    const gl = Math.sin(e * Math.PI * 2), gr = Math.sin(e * Math.PI * 2 + 2.2);
    p.lShZ = 1.4 + 0.18 * gl; p.lShY = 0.12; p.lElb = -0.1 + 0.35 * Math.max(0, gl); p.lWr = -0.9 + 0.4 * gl;
    p.rShZ = 1.25 + 0.18 * gr; p.rShY = -0.12; p.rElb = -0.1 + 0.35 * Math.max(0, gr); p.rWr = -0.9 + 0.4 * gr;
    return p;
  }
  function poseDie() {
    const p = base();
    const t = S.at;
    const fwd = dieVariant === 0 ? 1 : -1;
    // 0-0.16 respingo con brazos al cielo
    const j = smooth(0, 0.08, t) * (1 - smooth(0.12, 0.32, t));
    p.spineZ = lerp(p.spineZ, 0.25, j); p.headZ = lerp(p.headZ, 0.55, j);
    p.lShZ = lerp(p.lShZ, 2.6, j); p.rShZ = lerp(p.rShZ, 2.4, j); p.lElb = lerp(-0.1, 0.4, j); p.rElb = lerp(-0.1, 0.5, j);
    p.jaw = lerp(0.12, 0.65, j); p.sq = 1 + 0.06 * j;
    // 0.16-0.55 rodillas que fallan, tambaleo
    const b = smooth(0.14, 0.5, t);
    const wob = Math.sin(t * 22) * 0.12 * b * (1 - smooth(0.45, 0.6, t));
    p.hipsY = -0.17 * b; p.lHip = 0.85 * b; p.rHip = 0.65 * b; p.lKnee = -1.45 * b; p.rKnee = -1.25 * b; p.lFoot = 0.55 * b; p.rFoot = 0.55 * b;
    p.spineX = wob; p.headX = lerp(p.headX, 0.45, b) + wob; p.jaw = lerp(p.jaw, 0.4, b);
    p.lShZ = lerp(p.lShZ, 0.35, b); p.rShZ = lerp(p.rShZ, 0.25, b); p.lWr = lerp(p.lWr, -0.2, b); p.rWr = lerp(p.rWr, -0.2, b);
    // 0.55-0.95 caída (cara o espalda) con aceleración + rebote con sobrepaso
    const f = clamp01((t - 0.55) / 0.38);
    const fall = f * f;
    const bounce = t > 0.93 ? Math.exp(-(t - 0.93) * 9) * Math.sin((t - 0.93) * 26) * 0.13 : 0;
    const ang = fwd > 0 ? -1.36 : 1.42;
    p.fallZ = ang * fall + (t > 0.93 ? -Math.sign(ang) * Math.abs(bounce) : 0);
    // cuerpo recto al caer, piernas estiradas con patadita
    const st = smooth(0.55, 0.9, t);
    p.spineZ = lerp(p.spineZ, fwd > 0 ? 0.05 : 0.05, st); p.chestZ = lerp(p.chestZ, 0, st);
    p.headZ = lerp(p.headZ, fwd > 0 ? 0.55 : 0.0, st); p.headX = lerp(p.headX, fwd > 0 ? 0.25 : -0.3, st); p.headY = lerp(p.headY, fwd > 0 ? 1.0 : 0.6, st);
    p.hipsY = lerp(p.hipsY, -0.17, st);
    p.lHip = lerp(p.lHip, fwd > 0 ? 0.55 : 0.9, st); p.rHip = lerp(p.rHip, fwd > 0 ? 0.45 : 1.1, st);
    const kick = t > 1.0 ? Math.sin((t - 1.0) * 14) * Math.exp(-(t - 1.0) * 5) * 0.5 : 0;
    p.lKnee = lerp(p.lKnee, fwd > 0 ? -1.3 + kick : -0.2, st); p.rKnee = lerp(p.rKnee, fwd > 0 ? -1.0 - kick : -0.6 + kick, st);
    // brazos que vuelan hacia arriba en el impacto y caen
    const flop = t > 0.9 ? Math.exp(-(t - 0.9) * 6) * Math.sin((t - 0.9) * 18) : 0;
    p.lShZ = lerp(p.lShZ, fwd > 0 ? 2.9 : 1.5, st) + flop * 0.4; p.rShZ = lerp(p.rShZ, fwd > 0 ? 2.6 : 1.9, st) - flop * 0.3;
    p.lShY = lerp(p.lShY, 0.6, st); p.rShY = lerp(p.rShY, -0.6, st);
    p.jaw = lerp(p.jaw, 0.45, st) + flop * 0.15;
    p.dead = smooth(0.92, 1.0, t); p.tongue = smooth(0.95, 1.15, t);
    p.sq = t > 0.93 ? 1 - Math.abs(bounce) * 0.6 : p.sq;
    return p;
  }

  function computePose(dt) {
    let p;
    const custom = C.actions[S.action];
    if (custom) { p = custom.pose(dt, S, builtins) || base(); if (C.poseMod) C.poseMod(p, S); return p; }
    switch (S.action) {
      case 'walk': p = poseWalk(dt); break;
      case 'eat': p = poseEat(dt); break;
      case 'die': p = poseDie(); break;
      default: p = poseIdle(dt);
    }
    if (C.poseMod) C.poseMod(p, S);
    return p;
  }

  const builtins = { base, walk: (dt) => poseWalk(dt), idle: (dt) => poseIdle(dt), eat: (dt) => poseEat(dt), die: () => poseDie(), lerp, smooth, easeOutBack };
  fall.scale.setScalar(C.scale);
  // pivote de caída: rodillas al frente
  function applyPose(p) {
    const fwd = dieVariant === 0;
    const piv = S.action === 'die' ? (fwd ? [0.18, 0.16] : [-0.15, 0.17]) : [p.pivX || 0, p.pivY || 0];
    fall.position.set(piv[0] + p.fallX * 0, piv[1], 0);
    body.position.set((-piv[0] + (S.action === 'die' ? 0 : p.fallX * 0.4)) / C.scale, -piv[1] / C.scale, 0);
    fall.rotation.set(S.action === 'die' ? 0 : p.fallX, 0, p.fallZ);
    hips.position.set(p.hipsX, HIP + p.hipsY, 0);
    spine.rotation.set(p.spineX, p.spineY, p.spineZ);
    const sq = p.sq, si = 1 / Math.sqrt(sq);
    spine.scale.set(si, sq, si);
    chest.rotation.set(0, 0, p.chestZ);
    if (!S.detached.head) headPivot.rotation.set(p.headX, p.headY, p.headZ);
    jaw.rotation.z = -p.jaw;
    legs.L.leg.rotation.set(p.lHipX, 0, p.lHip); legs.L.knee.rotation.z = p.lKnee; legs.L.ankle.rotation.z = p.lFoot;
    legs.R.leg.rotation.set(p.rHipX, 0, p.rHip); legs.R.knee.rotation.z = p.rKnee; legs.R.ankle.rotation.z = p.rFoot;
    arms.L.sh.rotation.set(p.lShX, p.lShY, p.lShZ); arms.L.elbow.rotation.z = p.lElb;
    if (!S.detached.arm) arms.L.wrist.rotation.z = p.lWr;
    arms.R.sh.rotation.set(-p.rShX, p.rShY, p.rShZ); arms.R.elbow.rotation.z = p.rElb; arms.R.wrist.rotation.z = p.rWr;
    // chapa identificativa: cuelga por gravedad con péndulo retrasado
    const lean = p.spineZ + p.chestZ + p.fallZ;
    rig.tag.rotation.z = -lean * 0.9 + 0.25 * Math.sin(S.time * 7) * (S.action === 'walk' ? 1 : 0.3);
    rig.tag.rotation.x = -p.spineX - p.fallX + 0.15 * Math.sin(S.time * 5.3);
    rig.dangleButton.rotation.z = -lean + 0.4 * Math.sin(S.time * 6.1 + 1);
    // ojos: muerte → X, lengua fuera
    for (const e of rig.eyes) { e.x.visible = p.dead > 0.5; e.pup.visible = e.shine.visible = p.dead <= 0.5; }
    tongue.visible = p.tongue > 0.02; tongue.scale.set(1, Math.max(0.02, p.tongue) * 1.2, 0.6);
  }

  function eyesUpdate(dt, p) {
    const t = S.time;
    // parpadeos descoordinados (periodos distintos, a veces doble)
    const bl = (ph, per, off) => { const x = (t + off) % per; return x < 0.13 ? Math.sin((x / 0.13) * Math.PI) : 0; };
    const bA = Math.max(bl(0, 3.3, 0.4), bl(0, 3.3, 0.15 + 0.4) * 0.9);
    const bB = bl(0, 4.7, 1.7);
    const hurtWide = S.hurtT < 0.35 ? 1 - S.hurtT / 0.35 : 0;
    const dead = p.dead > 0.5;
    const big = rig.eyes[0], small = rig.eyes[1];
    big.inner.scale.set(1 + hurtWide * 0.25, Math.max(0.08, 1 - bA) * (1 + hurtWide * 0.3), 1);
    small.inner.scale.set(1 + hurtWide * 0.3, Math.max(0.08, 1 - bB) * (1 + hurtWide * 0.4), 1);
    if (dead) { big.inner.scale.set(1, 1, 1); small.inner.scale.set(0.9, 0.9, 1); }
    // pupilas bizcas que vagan
    big.look.rotation.set(0.25 * Math.sin(t * 1.7) - 0.1, -0.35 + 0.25 * Math.sin(t * 1.1 + 1), 0);
    small.look.rotation.set(-0.25 + 0.15 * Math.sin(t * 2.3 + 2), 0.3 + 0.2 * Math.sin(t * 0.9), 0);
    if (S.action === 'eat') { big.look.rotation.set(0.3, 0.2, 0); small.look.rotation.set(0.25, -0.3, 0); }
  }

  const inst = {
    root,
    rig, mats, cfg: C,
    get pose() { return P; },
    get action() { return S.action; },
    get actionTime() { return S.at; },
    get time() { return S.time; },
    update(dt, t) {
      S.time += dt; S.at += dt; S.hurtT += dt;
      const cur = C.actions[S.action];
      if (cur && cur.dur && cur.next && S.at >= cur.dur) inst.play(cur.next);
      let p = computePose(dt);
      // respingo de dolor aditivo
      if (S.hurtT < 0.32 && S.action !== 'die') {
        const u = S.hurtT / 0.32, h = Math.sin(Math.min(1, u * 2.2) * Math.PI) * (1 - u * 0.4);
        p.spineZ += 0.32 * h; p.headZ += 0.35 * h; p.headX += 0.2 * h * Math.sin(S.hurtT * 50);
        p.hipsX -= 0.05 * h; p.sq *= 1 - 0.08 * h; p.jaw += 0.35 * h; p.lShZ += 0.5 * h; p.rShZ += 0.4 * h;
      }
      // mezcla entre acciones
      if (S.from && S.blendT < S.blendDur) {
        S.blendT += dt;
        const k = smooth(0, 1, S.blendT / S.blendDur);
        for (const key in p) p[key] = lerp(S.from[key] ?? p[key], p[key], k);
      }
      Object.assign(P, p);
      applyPose(p);
      eyesUpdate(dt, p);
      for (const h of hooks) h(dt, p, S);
    },
    play(a) {
      if (a === 'hurt') { S.hurtT = 0; return 0.32; }
      if (S.action === 'die' && a !== 'die') { /* revivir desde la muerte (menús) */ }
      S.from = Object.assign({}, P); S.blendT = 0; S.blendDur = a === 'die' ? 0.12 : 0.22;
      const prev = S.action;
      S.action = a; S.at = 0;
      const custom = C.actions[a];
      if (custom) { if (custom.blend != null) S.blendDur = custom.blend; if (custom.onPlay) custom.onPlay(S, prev); return custom.dur || 0; }
      if (a === 'die') return 1.35;
      return 0;
    },
    setArmorStage(n) { if (armor && armor.setStage) armor.setStage(Math.max(0, Math.min(2, n | 0))); },
    detach(part) {
      if (part === 'armor') {
        if (!armor || S.detached.armor || S.detached.head) return null;
        S.detached.armor = true;
        if (armor.onDetach) armor.onDetach();
        return armor.object;
      }
      if (part === 'arm') {
        if (S.detached.arm) return null;
        S.detached.arm = true;
        armStump.visible = true;
        return arms.L.fore;
      }
      if (part === 'head') {
        if (S.detached.head) return null;
        S.detached.head = true;
        neckStump.visible = true;
        return headPivot;
      }
      return null;
    },
  };
  // poses base también tienen pose inicial para no arrancar en T
  Object.assign(P, base());

  return {
    rig, mats, cfg: C, inst, arms, legs, chest, skull, jaw, builtins, state: S,
    setArmor(a) { armor = a; },
    onUpdate(fn) { hooks.push(fn); },
    finish() {
      outline(root); shadows(root);
      inst.update(0, 0);
      return inst;
    },
  };
}

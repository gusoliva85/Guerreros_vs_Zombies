// Helpers compartidos por los zombis de los Mundos 5 (Base Futurista) y 6 (Puerto Naval):
// texturas de chapa/óxido, tubos, limpieza de adornos del cuerpo base, alineado "hacia arriba".
import * as THREE from 'three';
import { paintedTexture } from '../../core/toon.js';
import { rng, mesh } from './_base.js';

/** Chapa pintada con óxido, arañazos, remaches, paneles, franjas y estarcido opcionales (≤256 px, cacheada). */
export function plateTex(key, base, o = {}) {
  return paintedTexture('z56plate' + key, o.size || 256, (g, S) => {
    const R = rng(o.seed || 5);
    g.fillStyle = base; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 1300; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '25,25,20' : '245,245,225'},${0.08 * R()})`; g.fillRect(R() * S, R() * S, 2 + R() * 3, 2); }
    if (o.panel) { g.strokeStyle = 'rgba(20,20,20,0.55)'; g.lineWidth = 3; for (const [x, y, w, h] of o.panel === true ? [[8, 8, S - 16, S - 16]] : o.panel) g.strokeRect(x * S, y * S, w * S, h * S); }
    if (o.rivets) {
      for (const y of o.rivets) for (let x = 10; x < S; x += 22) {
        g.fillStyle = 'rgba(25,22,18,0.65)'; g.beginPath(); g.arc(x, y * S, 3.6, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,245,215,0.45)'; g.beginPath(); g.arc(x - 1, y * S - 1, 1.6, 0, 7); g.fill();
      }
    }
    if (o.hazard) {
      for (const [y0, h] of o.hazard) {
        g.save(); g.beginPath(); g.rect(0, y0 * S, S, h * S); g.clip();
        g.fillStyle = '#e2b437'; g.fillRect(0, y0 * S, S, h * S);
        g.fillStyle = '#1e1a16'; for (let x = -40; x < S + 40; x += 26) { g.beginPath(); g.moveTo(x, y0 * S); g.lineTo(x + 13, y0 * S); g.lineTo(x + 13 + h * S, (y0 + h) * S); g.lineTo(x + h * S, (y0 + h) * S); g.fill(); }
        g.restore();
      }
    }
    if (o.text) {
      for (const t of o.text) {
        g.save(); g.translate(t.x * S, t.y * S); g.rotate(t.rot || 0); g.scale(t.sx || 1, 1);
        g.fillStyle = t.color || '#efe6c8'; g.font = `bold ${t.size || 40}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(t.s, 0, 0); g.restore();
      }
    }
    // óxido en manchas y chorretones
    const rust = o.rust ?? 8;
    for (let i = 0; i < rust; i++) {
      const x = R() * S, y = R() * S, r = 8 + R() * 26;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(150,72,28,0.7)'); gr.addColorStop(0.6, 'rgba(120,58,24,0.3)'); gr.addColorStop(1, 'rgba(120,58,24,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < rust * 0.7; i++) { g.fillStyle = 'rgba(118,56,22,0.4)'; g.fillRect(R() * S, R() * S * 0.6, 2 + R() * 3, 20 + R() * 50); }
    g.strokeStyle = 'rgba(235,235,225,0.5)'; g.lineWidth = 1.5;
    for (let i = 0; i < (o.scratches ?? 14); i++) { const x = R() * S, y = R() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 40, y + (R() - 0.5) * 18); g.stroke(); }
    if (o.paint) o.paint(g, S, R);
  }, { repeat: !!o.repeat });
}

/** Tubo por puntos (CatmullRom). */
export function tube(pts, r = 0.01, seg = 16, rad = 6, closed = false) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), seg, r, rad, closed);
}

/**
 * Quita adornos del cuerpo base que quedan tapados por trajes/armaduras (ahorra mallas).
 * which: { chain, tag, buttons, patches, epaulettes, lace, belt, hem }
 */
export function strip(z, which) {
  const { rig, mats, chest, arms, legs } = z;
  const kill = (m) => { if (m && m.parent) m.parent.remove(m); };
  const kids = (o) => [...o.children].filter((c) => c.isMesh);
  if (which.tag) kids(rig.tag).forEach(kill);
  if (which.buttons) { kids(rig.dangleButton).forEach(kill); kids(chest).filter((m) => m.material === mats.brass).forEach(kill); }
  if (which.chain) kids(chest).filter((m) => m.material === mats.metal && m.geometry.type === 'TubeGeometry').forEach(kill);
  if (which.epaulettes) kids(chest).filter((m) => m.material === mats.jacketPlain && m.geometry.type !== 'TorusGeometry').forEach(kill);
  if (which.patches) { kids(rig.spine).filter((m) => m.material === mats.patchB).forEach(kill); kids(arms.L.sh).filter((m) => m.material === mats.patchA).forEach(kill); }
  if (which.lace) kids(legs.L.ankle).filter((m) => m.material === mats.lace).forEach(kill);
  if (which.belt) kids(rig.spine).filter((m) => m.material === mats.leather || m.material === mats.brass).forEach(kill);
  if (which.hem) kids(rig.spine).filter((m) => m.geometry.type === 'CylinderGeometry' && m.material === mats.jacket).forEach(kill);
}

/** Quita todas las mallas de las piernas (botas incluidas) para sustituirlas. */
export function stripFeet(z) {
  for (const sd of ['L', 'R']) {
    const a = z.legs[sd].ankle;
    [...a.children].filter((c) => c.isMesh).forEach((m) => a.remove(m));
  }
}

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
/** Orienta `obj` (hijo de lo que sea) para que su +Y apunte al +Y de `ref` (normalmente root). k = 0..1 mezcla. */
export function alignUp(obj, ref, k = 1) {
  obj.parent.getWorldQuaternion(_q).invert();
  ref.getWorldQuaternion(_q2);
  _q.multiply(_q2);
  obj.quaternion.identity().slerp(_q, k);
}

/** Rayo en zigzag (para descargas eléctricas): geometría de tubo fino de a a b. */
export function boltGeo(len, seed, kinks = 6, amp = 0.05, r = 0.012) {
  const R = rng(seed);
  const pts = [[0, 0, 0]];
  for (let i = 1; i < kinks; i++) pts.push([(R() - 0.5) * amp * 2, -len * i / kinks, (R() - 0.5) * amp * 2]);
  pts.push([0, -len, 0]);
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.1), kinks * 3, r, 4, false);
}

export { mesh };

// Zombi Antidisturbios: policía militar enemigo zombificado con casco de visera, rodilleras y hombreras,
// escudo antidisturbios transparente y rayado ("POLICÍA MILITAR") y porra con la que golpea el escudo.
// El escudo es la armadura frontal: setArmorStage = grietas/trozos perdidos; detach('armor') lo suelta.
import * as THREE from 'three';
import { toon, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, rng } from './_base.js';

const SW = 0.5, SH = 0.8; // ancho (z) y alto (y) del escudo

function shieldTex(stage) {
  return paintedTexture('zShield' + stage, 256, (g, S) => {
    const R = rng(31 + stage);
    g.clearRect(0, 0, S, S);
    g.fillStyle = 'rgba(190,220,245,0.30)'; g.fillRect(0, 0, S, S);
    // reflejo diagonal
    const gr = g.createLinearGradient(0, 0, S, S);
    gr.addColorStop(0.2, 'rgba(255,255,255,0)'); gr.addColorStop(0.32, 'rgba(255,255,255,0.35)'); gr.addColorStop(0.4, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    // rayones
    g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 1.2;
    for (let i = 0; i < 40; i++) { const x = R() * S, y = R() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 50, y + (R() - 0.5) * 30); g.stroke(); }
    // rotulado (parcialmente rayado)
    g.save(); g.translate(S / 2, S * 0.32); g.scale(1, 1.6);
    g.fillStyle = 'rgba(250,250,245,0.92)'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('POLICÍA', 0, -12); g.fillText('MILITAR', 0, 16); g.restore();
    g.strokeStyle = 'rgba(190,220,245,0.9)'; g.lineWidth = 3;
    for (const [x0, y0, x1, y1] of [[40, 70, 120, 95], [150, 55, 210, 110]]) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
    // franja inferior de goma
    g.fillStyle = 'rgba(30,30,40,0.6)'; g.fillRect(0, S * 0.9, S, S * 0.1);
    // grietas en telaraña
    const web = (cx, cy, rr, n) => {
      g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 2.4;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + R() * 0.4; let x = cx, y = cy; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += Math.cos(a + (R() - 0.5) * 0.6) * rr / 4; y += Math.sin(a + (R() - 0.5) * 0.6) * rr / 4; g.lineTo(x, y); } g.stroke(); }
      g.lineWidth = 1.6; for (const f of [0.35, 0.65]) { g.beginPath(); for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; g.lineTo(cx + Math.cos(a) * rr * f * (0.85 + R() * 0.3), cy + Math.sin(a) * rr * f * (0.85 + R() * 0.3)); } g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(cx, cy, 5, 0, 7); g.fill();
    };
    if (stage >= 1) web(S * 0.38, S * 0.55, 80, 9);
    if (stage >= 2) {
      web(S * 0.7, S * 0.3, 70, 8); web(S * 0.62, S * 0.78, 60, 7);
      g.globalCompositeOperation = 'destination-out';
      g.beginPath(); g.moveTo(S, 0); g.lineTo(S * 0.66, 0); g.lineTo(S * 0.74, S * 0.08); g.lineTo(S * 0.8, S * 0.05); g.lineTo(S * 0.86, S * 0.2); g.lineTo(S, S * 0.24); g.fill();
      g.globalCompositeOperation = 'source-over';
    }
  });
}

export function build(opts = {}) {
  let hasShield = true;
  const holdShield = (p, S) => {
    if (!hasShield || S.action === 'die') return;
    p.lShZ = 0.95; p.lShY = -0.1; p.lShX = 0.05; p.lElb = 1.25; p.lWr = 0.2;
  };
  const tap = (p, S, speed = 1) => {
    // porra: levanta y golpea el canto del escudo con ritmo
    const c = (S.time * 1.6 * speed) % 1;
    const hit = c < 0.7 ? -Math.sin((c / 0.7) * Math.PI / 2) : -1 + ((c - 0.7) / 0.3) * 2.2;
    p.rShZ = 1.3 + 0.35 * Math.max(-1, Math.min(1.2, -hit)); p.rShY = -0.35; p.rElb = 0.9 + 0.5 * Math.max(0, hit); p.rWr = 0.2;
  };
  const z = createZombie({
    seed: 7, hair: false, bandaid: false, hunch: 0.8, gait: 'drag', walkPeriod: 1.4, faceTurn: 0.35, bodyWidth: 1.06,
    browSlant: [-0.25, 0.45], smallLid: 0.5, armPose: [1.0, 1.3],
    uniform: ['#3c4a62', '#34415a', '#46556e', '#2e3a50'], pants: '#3a4252', bareShin: false,
    poseMod: (p, S) => { holdShield(p, S); if (hasShield && S.action === 'walk') tap(p, S); if (hasShield && S.action === 'idle') tap(p, S, 0.6); },
    ...opts,
  });
  const { skull, chest, mats, rig, arms, legs } = z;
  const mNavy = toon(0x2c3648, { rim: 0xbfd2ff, rimStrength: 0.4 });
  const mBlack = toon(0x1c1c22, { rimStrength: 0.25 });
  const mVisor = toon(0x9fc4e8, { transparent: true, opacity: 0.38, rim: 0xffffff, rimStrength: 0.9 });
  mVisor.depthWrite = false; mVisor.side = THREE.DoubleSide;
  const mWhite = toon(0xeeeeea);

  // casco antidisturbios con visera levantada a medias y franja blanca "PM"
  const helmet = group(skull, [-0.01, 0.075, 0], [0, 0, 0.12]);
  mesh(new THREE.SphereGeometry(0.275, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), mNavy, helmet, null, null, [1.02, 1.0, 1.0]);
  mesh(new THREE.TorusGeometry(0.275, 0.02, 6, 30), mBlack, helmet, [0, 0.0, 0], [Math.PI / 2, 0, 0], [1.03, 1, 1]);
  mesh(new THREE.CylinderGeometry(0.27, 0.278, 0.045, 30, 1, true), mWhite, helmet, [0, 0.065, 0], null, [1.02, 1, 1]).userData.noOutline = true;
  const visorG = group(helmet, [0, 0.0, 0], [0, 0, 0.95]);
  // SphereGeometry: phi=π apunta a +X → banda frontal centrada en la cara
  const vg = new THREE.SphereGeometry(0.3, 20, 8, Math.PI - 1.05, 2.1, Math.PI * 0.36, Math.PI * 0.3);
  const visor = mesh(vg, mVisor, visorG);
  visor.userData.noOutline = true; visor.renderOrder = 2;
  const vb = 0.3 * Math.cos(Math.PI * 0.66), vr = 0.3 * Math.sin(Math.PI * 0.66);
  mesh(new THREE.TorusGeometry(vr, 0.013, 5, 24, 2.1), mBlack, visorG, [0, vb, 0], [Math.PI / 2, 0, -1.05]).userData.outlineThickness = 0.006;
  // hombreras y rodilleras
  for (const sd of ['L', 'R']) {
    mesh(new THREE.SphereGeometry(0.095, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mNavy, arms[sd].sh, [0, 0.0, 0], null, [1, 0.9, 1]);
    mesh(roundedBox(0.07, 0.09, 0.09, 0.03, 2), mBlack, legs[sd].knee, [0.06, 0.0, 0]);
  }
  // porra en la mano derecha
  const baton = group(arms.R.wrist, [-0.004, -0.05, 0], [0, 0, -Math.PI / 2 + 0.2]);
  mesh(merge([xform(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 8), [0, 0.12, 0]), xform(new THREE.CylinderGeometry(0.024, 0.024, 0.03, 8), [0, -0.08, 0])]), mBlack, baton);

  // escudo (armadura) sujeto con el brazo izquierdo delante del cuerpo
  const shield = group(chest, [0.33, -0.12, -0.1], [0, 0.7, -0.1]);
  const plateGeo = new THREE.BoxGeometry(0.012, SH, SW, 1, 6, 8);
  { const p = plateGeo.attributes.position; for (let i = 0; i < p.count; i++) { const zz = p.getZ(i); p.setX(i, p.getX(i) - 0.35 * zz * zz); } plateGeo.computeVertexNormals(); }
  const texes = [0, 1, 2].map(shieldTex);
  const mPlate = toon(0xffffff, { map: texes[0], transparent: true, rim: 0xffffff, rimStrength: 0.55 });
  mPlate.depthWrite = false; mPlate.side = THREE.DoubleSide;
  const plate = mesh(plateGeo, mPlate, shield, [0, 0, 0]);
  plate.userData.noOutline = true; plate.renderOrder = 3;
  // marco de goma negra (sigue la curva)
  const edge = (a, b) => { const d = new THREE.Vector3().subVectors(b, a); const len = d.length(); const g = roundedBox(0.03, len + 0.03, 0.03, 0.012, 2); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1))); };
  const cx = (zz) => -0.35 * zz * zz;
  const pts = [];
  for (let i = 0; i <= 4; i++) { const zz = -SW / 2 + (SW * i) / 4; pts.push(new THREE.Vector3(cx(zz), 0, zz)); }
  const frameParts = [];
  for (const y of [-SH / 2, SH / 2]) for (let i = 0; i < 4; i++) frameParts.push(edge(pts[i].clone().setY(y), pts[i + 1].clone().setY(y)));
  for (const zz of [-SW / 2, SW / 2]) frameParts.push(edge(new THREE.Vector3(cx(zz), -SH / 2, zz), new THREE.Vector3(cx(zz), SH / 2, zz)));
  const frameA = mesh(merge(frameParts.slice(0, 6).concat(frameParts.slice(8))), mBlack, shield);
  const frameB = mesh(merge(frameParts.slice(6, 8)), mBlack, shield); // tramo superior derecho: se pierde en estado 2
  frameA.userData.outlineThickness = frameB.userData.outlineThickness = 0.008;
  // asa visible por detrás
  mesh(roundedBox(0.04, 0.16, 0.03, 0.012, 2), mBlack, shield, [-0.05, 0, -0.02]);

  z.setArmor({
    object: shield,
    setStage(n) {
      mPlate.map = texes[n]; mPlate.needsUpdate = true;
      frameB.visible = n < 2;
      shield.rotation.set(n * 0.06, 0.7, -0.1 - n * 0.08);
    },
    onDetach() { hasShield = false; },
  });
  z.onUpdate((dt, p, S) => {
    // el escudo tiembla un poco con cada porrazo
    if (!hasShield) return;
    const c = (S.time * 1.6) % 1;
    shield.position.x = 0.33 + (S.action === 'walk' && c > 0.7 && c < 0.8 ? 0.015 : 0);
  });
  return z.finish();
}

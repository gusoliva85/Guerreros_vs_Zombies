// Zombi Abanderado: anuncia la oleada masiva. Erguido, ufano, con gorra de oficial y medallas de
// chapas de botella; marcha con un asta y una bandera hecha jirones (calavera con casco) que ondea.
import * as THREE from 'three';
import { toon, paintedTexture } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, smooth, rng } from './_base.js';

const FW = 0.7, FH = 0.46, SX = 14, SY = 8; // tamaño y segmentos de la bandera

function flagTexture() {
  return paintedTexture('zFlag', 512, (g, S) => {
    const R = rng(55);
    g.clearRect(0, 0, S, S);
    // silueta de la tela: borde libre (derecha) en jirones, borde inferior desgarrado
    const shape = [];
    shape.push([10, 14]);
    for (let x = 10; x <= S - 60; x += 32) shape.push([x, 12 + R() * 6]);
    const tail = [[S - 30, 24], [S - 6, 70], [S - 70, 120], [S - 18, 175], [S - 90, 215], [S - 12, 275], [S - 60, 320], [S - 22, 380], [S - 95, 430], [S - 60, 470]];
    shape.push(...tail);
    for (let x = S - 110; x >= 10; x -= 34) shape.push([x, S - 40 - R() * 36 - (x % 3 === 0 ? 30 : 0)]);
    shape.push([10, S - 30]);
    g.save();
    g.beginPath(); shape.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
    g.fillStyle = '#7d2a2e'; g.fill();
    g.clip();
    // trama sucia y quemaduras
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '20,10,10' : '255,210,190'},${0.08 * R()})`; g.fillRect(R() * S, R() * S, 3, 2); }
    for (let i = 0; i < 7; i++) {
      const x = R() * S, y = R() * S, r = 30 + R() * 50;
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(40,20,15,0.5)'); gr.addColorStop(1, 'rgba(40,20,15,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // franja junto al asta (vaina)
    g.fillStyle = '#3e4658'; g.fillRect(0, 0, 46, S);
    // calavera caricaturesca con casco
    const cx = S * 0.47, cy = S * 0.52;
    g.lineJoin = 'round';
    // huesos cruzados detrás
    g.strokeStyle = '#1a1012'; g.lineWidth = 34; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx - 150, cy - 20); g.lineTo(cx + 150, cy + 150); g.moveTo(cx + 150, cy - 20); g.lineTo(cx - 150, cy + 150); g.stroke();
    g.strokeStyle = '#efe3c2'; g.lineWidth = 20;
    g.beginPath(); g.moveTo(cx - 150, cy - 20); g.lineTo(cx + 150, cy + 150); g.moveTo(cx + 150, cy - 20); g.lineTo(cx - 150, cy + 150); g.stroke();
    for (const [x, y] of [[cx - 150, cy - 20], [cx + 150, cy + 150], [cx + 150, cy - 20], [cx - 150, cy + 150]]) {
      g.fillStyle = '#1a1012'; g.beginPath(); g.arc(x, y, 22, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#efe3c2'; g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2); g.fill();
    }
    // cráneo
    g.fillStyle = '#efe3c2'; g.strokeStyle = '#1a1012'; g.lineWidth = 9;
    g.beginPath(); g.ellipse(cx, cy, 98, 92, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.roundRect(cx - 52, cy + 55, 104, 62, 18); g.fill(); g.stroke();
    // dientes
    g.lineWidth = 6; for (const dx of [-26, 0, 26]) { g.beginPath(); g.moveTo(cx + dx, cy + 62); g.lineTo(cx + dx, cy + 112); g.stroke(); }
    // cuencas desparejas (guiño a los zombis)
    g.fillStyle = '#1a1012';
    g.beginPath(); g.ellipse(cx - 38, cy + 8, 30, 34, 0.2, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(cx + 40, cy + 14, 20, 22, -0.2, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffd04a'; g.beginPath(); g.arc(cx - 34, cy + 4, 8, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1a1012'; g.beginPath(); g.moveTo(cx, cy + 35); g.lineTo(cx - 12, cy + 55); g.lineTo(cx + 12, cy + 55); g.fill();
    // casco ladeado
    g.fillStyle = '#56636f'; g.lineWidth = 9;
    g.beginPath(); g.moveTo(cx - 128, cy - 34); g.quadraticCurveTo(cx - 100, cy - 165, cx + 12, cy - 160); g.quadraticCurveTo(cx + 112, cy - 150, cx + 128, cy - 50);
    g.lineTo(cx + 150, cy - 40); g.lineTo(cx + 140, cy - 22); g.lineTo(cx - 145, cy - 20); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#a63a2e'; g.fillRect(cx - 108, cy - 72, 214, 16);
    g.restore();
    // contorno caricaturesco de la tela + agujeros de bala
    g.beginPath(); shape.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
    g.strokeStyle = '#1a1220'; g.lineWidth = 8; g.stroke();
    g.globalCompositeOperation = 'destination-out';
    for (const [x, y, r] of [[S * 0.82, S * 0.28, 16], [S * 0.2, S * 0.78, 12], [S * 0.72, S * 0.86, 18]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
    g.globalCompositeOperation = 'source-over';
    g.strokeStyle = '#1a1220'; g.lineWidth = 5;
    for (const [x, y, r] of [[S * 0.82, S * 0.28, 16], [S * 0.2, S * 0.78, 12], [S * 0.72, S * 0.86, 18]]) { g.beginPath(); g.arc(x, y, r + 2, 0, Math.PI * 2); g.stroke(); }
  });
}

export function build(opts = {}) {
  let pole = null;
  const poseMod = (p, S) => {
    // brazo derecho (lado lejano) sujeta el asta en alto, siempre
    const k = S.action === 'die' ? 1 - smooth(0.1, 0.5, S.at) : 1;
    p.rShZ = p.rShZ * (1 - k) + 0.55 * k; p.rShY = p.rShY * (1 - k) + 0.05 * k;
    p.rElb = p.rElb * (1 - k) + 1.35 * k; p.rWr = p.rWr * (1 - k) + 0.1 * k; p.rShX = 0.2 * k;
  };
  const z = createZombie({
    seed: 4, hair: false, bandaid: false, proud: true, hunch: 0.25, gait: 'strut', walkPeriod: 0.92,
    smallLid: 0.7, bigLid: 0.55, faceTurn: 0.3, armPose: [1.0, 0.6], poseMod,
    uniform: ['#55627a', '#46526a', '#66738b', '#3b4459'], pants: '#5d4a3b', scar: false, ...opts,
  });
  const { skull, arms, chest, mats } = z;
  const mCap = toon(0x3f4a5e, { rimStrength: 0.35 });
  const mBand = toon(0xa63a2e);
  const mVisor = toon(0x1c1a1e, { rim: 0xffffff, rimStrength: 0.5 });
  const mPole = toon(0x8a6238);
  const mFlag = toon(0xffffff, { map: flagTexture(), transparent: false, side: THREE.DoubleSide, rimStrength: 0.12 });
  mFlag.alphaTest = 0.5;
  const mRibbonA = toon(0xd8b25a), mRibbonB = toon(0x2f6aa8);

  // gorra de plato de oficial, encasquetada con chulería
  const cap = group(skull, [-0.005, 0.165, 0], [0.12, 0, 0.12]);
  const crownProf = [[0.0, 0.135], [0.17, 0.135], [0.245, 0.125], [0.262, 0.1], [0.24, 0.075], [0.2, 0.05], [0.195, 0.0], [0.198, -0.03], [0.0, -0.03]].reverse().map(([r, y]) => new THREE.Vector2(r, y));
  mesh(new THREE.LatheGeometry(crownProf, 28), mCap, cap);
  mesh(new THREE.CylinderGeometry(0.202, 0.202, 0.05, 28, 1, true), mBand, cap, [0, 0.0, 0]).userData.noOutline = true;
  const visor = new THREE.SphereGeometry(0.22, 20, 6, -Math.PI * 0.42 + Math.PI / 2, Math.PI * 0.84, Math.PI * 0.5, Math.PI * 0.1);
  mesh(visor, mVisor, cap, [0.02, -0.0, 0], null, [1.12, 0.55, 1.05]);
  mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 12), mats.brass, cap, [0.205, 0.07, 0], [0, 0, Math.PI / 2 - 0.15]).userData.outlineThickness = 0.006;

  // medallas: chapas de botella con cinta (lado cámara del pecho)
  const capGeo = (() => { const g = new THREE.CylinderGeometry(0.028, 0.028, 0.01, 18); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); const r = Math.hypot(p.getX(i), p.getZ(i)); if (r > 0.02) { const k = 1 + 0.12 * Math.sign(Math.sin(a * 9)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } } g.computeVertexNormals(); return g; })();
  for (const [z0, y0, mat] of [[-0.075, 0.02, mRibbonA], [-0.13, 0.005, mRibbonB]]) {
    const md = group(chest, [0.185, y0, z0], [0, 0.4, -0.25]);
    mesh(roundedBoxLite(0.012, 0.045, 0.03), mat, md, [0, 0, 0]);
    mesh(capGeo, mats.brass, md, [0.006, -0.045, 0], [0, 0, Math.PI / 2]).userData.outlineThickness = 0.006;
  }

  // asta con punta de lanza, sujeta en la mano derecha
  const wrist = arms.R.wrist;
  pole = group(wrist, [-0.004, -0.05, 0]);
  mesh(new THREE.CylinderGeometry(0.018, 0.02, 1.5, 8), mPole, pole, [0, 0.42, 0]);
  mesh(new THREE.ConeGeometry(0.04, 0.13, 8), mats.brass, pole, [0, 1.23, 0]);
  mesh(new THREE.SphereGeometry(0.034, 10, 8), mats.brass, pole, [0, 1.16, 0]);
  // bandera (vértices animados)
  const flagGeo = new THREE.PlaneGeometry(FW, FH, SX, SY);
  flagGeo.translate(-FW / 2 - 0.015, 1.14 - FH / 2, 0);
  const rest = flagGeo.attributes.position.array.slice();
  const flag = mesh(flagGeo, mFlag, pole);
  flag.userData.noOutline = true;
  flag.castShadow = true;

  z.onUpdate((dt, p, S) => {
    // el asta se mantiene vertical (compensa la cadena del brazo) salvo al morir
    const chain = p.fallZ + p.spineZ + p.chestZ + p.rShZ + p.rElb + p.rWr;
    const k = S.action === 'die' ? 1 - smooth(0.1, 0.55, S.at) : 1;
    const sway = 0.08 * Math.sin(S.time * (S.action === 'walk' ? 6.8 : 2.5));
    pole.rotation.set((p.rShX - p.spineX) * k, 0, (-chain + 0.07 + sway) * k + (1 - k) * 0.4);
    // ondeo: onda viajera desde el asta, más amplia en el borde libre
    const t = S.time, pos = flagGeo.attributes.position;
    const speed = S.action === 'walk' ? 1 : 0.6;
    for (let i = 0; i < pos.count; i++) {
      const x0 = rest[i * 3], y0 = rest[i * 3 + 1];
      const d = Math.min(1, (-x0) / FW);
      const w = Math.sin(d * 7.5 - t * 8.5 * speed + y0 * 3) * 0.06 + Math.sin(d * 3.5 - t * 4.3 * speed) * 0.035;
      pos.setXYZ(i, x0 + d * d * 0.03 * Math.sin(t * 5), y0 - d * d * 0.05 + Math.sin(d * 5 - t * 6) * 0.012 * d, w * d * 1.3);
    }
    pos.needsUpdate = true;
    flagGeo.computeVertexNormals();
  });
  return z.finish();
}

function roundedBoxLite(w, h, d) { return new THREE.BoxGeometry(w, h, d); }

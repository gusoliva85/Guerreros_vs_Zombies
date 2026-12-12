// Zombi Paracaidista: paracaidista enemigo zombificado con casco de cuero acolchado y orejeras, gafas de
// aviador subidas a la frente, arnés en X y paracaídas de reserva en la barriga.
// Acción extra 'fly' (bucle): cuelga del arnés bajo el paracaídas abierto (remendado y agujereado), pataleando
// y gritando. Fuera de 'fly' el paracaídas queda desinflado, arrastrándose detrás como una sábana.
// detach('parachute') devuelve el grupo del paracaídas (con sus cuerdas) para que el motor lo tire.
import * as THREE from 'three';
import { toon, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, rng, smooth } from './_base.js';

const CY = 2.4, CR = 0.68; // altura y radio del paracaídas abierto
const GORES = 12;

let G = null;
function geos() {
  if (G) return G;
  // cúpula con borde festoneado entre cuerdas
  const dome = new THREE.SphereGeometry(CR, 36, 10, 0, Math.PI * 2, 0, Math.PI * 0.46);
  const p = dome.attributes.position, v = new THREE.Vector3();
  const yRim = CR * Math.cos(Math.PI * 0.46);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const a = Math.atan2(v.z, v.x);
    const rimK = 1 - Math.min(1, (v.y - yRim) / (CR - yRim)); // 1 en el borde, 0 en la cima
    // gajos inflados entre cuerdas + festón del borde
    const bulge = 1 + 0.05 * Math.abs(Math.sin(a * GORES / 2)) * rimK;
    v.x *= bulge; v.z *= bulge;
    v.y = v.y * 0.85 + Math.abs(Math.sin(a * GORES / 2)) * 0.07 * Math.pow(rimK, 4);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  dome.computeVertexNormals();
  G = { dome, yRim: yRim * 0.85 };
  // respiradero superior
  G.vent = new THREE.TorusGeometry(0.09, 0.025, 6, 16);
  return G;
}

function canopyTex() {
  // esfera parcial: u recorre el contorno, v=0 arriba
  return paintedTexture('zChute', 512, (g, S) => {
    const R = rng(44);
    for (let i = 0; i < GORES; i++) { g.fillStyle = i % 2 ? '#66753d' : '#c9b47e'; g.fillRect((i / GORES) * S, 0, S / GORES + 1, S); }
    for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '40,40,20' : '255,250,230'},${0.07 * R()})`; g.fillRect(R() * S, R() * S, 3, 2); }
    // costuras de los gajos
    g.strokeStyle = 'rgba(60,55,40,0.6)'; g.lineWidth = 2;
    for (let i = 0; i <= GORES; i++) { g.beginPath(); g.moveTo((i / GORES) * S, 0); g.lineTo((i / GORES) * S, S); g.stroke(); }
    // remiendo a cuadros cosido (lado cámara)
    const pat = (x, y, w, h, rot) => {
      g.save(); g.translate(x, y); g.rotate(rot);
      g.fillStyle = '#b8443a'; g.fillRect(-w / 2, -h / 2, w, h);
      g.fillStyle = 'rgba(255,230,200,0.45)'; for (let k = -w / 2; k < w / 2; k += 12) g.fillRect(k, -h / 2, 4, h);
      for (let k = -h / 2; k < h / 2; k += 12) g.fillRect(-w / 2, k, w, 4);
      g.strokeStyle = '#2a2018'; g.lineWidth = 3; g.setLineDash([7, 5]); g.strokeRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8); g.restore();
    };
    pat(S * 0.74, S * 0.55, 70, 56, 0.2);
    pat(S * 0.2, S * 0.4, 50, 46, -0.3);
    // agujeros de bala con quemadura
    const hole = (x, y, r) => {
      const gr = g.createRadialGradient(x, y, 0, x, y, r * 2.2); gr.addColorStop(0, 'rgba(50,30,15,0.7)'); gr.addColorStop(1, 'rgba(50,30,15,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.2, 0, 7); g.fill();
      g.fillStyle = '#16100c'; g.beginPath(); for (let a = 0; a < 6.28; a += 0.6) g.lineTo(x + Math.cos(a) * r * (0.7 + R() * 0.5), y + Math.sin(a) * r * (0.7 + R() * 0.5)); g.fill();
    };
    hole(S * 0.62, S * 0.35, 9); hole(S * 0.85, S * 0.75, 7); hole(S * 0.4, S * 0.7, 8);
    // estarcido "Z" enemigo
    g.save(); g.translate(S * 0.58, S * 0.62); g.scale(0.8, 1.1); g.fillStyle = 'rgba(30,30,25,0.8)'; g.font = 'bold 90px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Z', 0, 0); g.restore();
    // borde inferior más oscuro (refuerzo)
    g.fillStyle = 'rgba(40,40,25,0.55)'; g.fillRect(0, S * 0.93, S, S * 0.07);
  });
}

export function build(opts = {}) {
  let hasChute = true;
  const st = { open: 0, scream: 0 };

  const flyPose = (dt, S, B) => {
    const p = B.base(), t = S.time;
    const w = t * Math.PI * 2 / 0.55;
    p.pivY = 1.25; p.fallZ = 0.1 * Math.sin(t * 1.9); p.fallX = 0.08 * Math.sin(t * 1.4 + 1);
    p.spineZ = 0.05 + 0.04 * Math.sin(t * 3.2); p.chestZ = 0.05; p.hipsY = 0;
    p.headZ = -0.2 + 0.08 * Math.sin(t * 2.7); p.headX = 0.12 * Math.sin(t * 1.3); p.headY = 0.3;
    p.jaw = 0.55 + 0.12 * Math.sin(t * 9); // ¡AAAAH!
    // agarrado a las bandas del arnés
    p.lShZ = 2.85; p.rShZ = 2.8; p.lShY = 0.1; p.rShY = -0.1; p.lShX = -0.5; p.rShX = -0.5; p.lElb = 0.35 + 0.1 * Math.sin(t * 4); p.rElb = 0.4 + 0.1 * Math.sin(t * 4 + 1); p.lWr = 0.3; p.rWr = 0.3;
    // pataleo de bicicleta desesperado
    p.lHip = 0.4 + 0.55 * Math.sin(w); p.lKnee = -0.45 - 0.7 * Math.max(0, Math.sin(w + 1.2)); p.lFoot = 0.45;
    p.rHip = 0.4 + 0.55 * Math.sin(w + Math.PI); p.rKnee = -0.45 - 0.7 * Math.max(0, Math.sin(w + Math.PI + 1.2)); p.rFoot = 0.45;
    return p;
  };

  const z = createZombie({
    seed: 14, hair: false, bandaid: false, mustache: false, hunch: 0.9, gait: 'drag', walkPeriod: 1.25, faceTurn: 0.38,
    armPose: [1.7, 1.35], browSlant: [0.55, -0.2], smallLid: 0.25, bigLid: 0, eyeScale: 1.05,
    uniform: ['#5f6d44', '#515e39', '#6e7c51', '#46512f'], pants: '#55603e',
    actions: { fly: { pose: flyPose, blend: 0.3 } },
    ...opts,
  });
  const g = geos();
  const { skull, chest, rig, arms, mats } = z;
  const root = rig.root;

  const mLeather = toon(0x6a4a30, { rim: 0xffe0c0, rimStrength: 0.3 });
  const mFleece = toon(0xcdb58a, { rimStrength: 0.15 });
  const mStrap = toon(0x3c3a2e, { rimStrength: 0.25 });
  const mBuckle = toon(0xc9cfd2, { rim: 0xffffff, rimStrength: 0.5 });
  const mGlass = toon(0x9fd8e8, { rim: 0xffffff, rimStrength: 0.8, emissive: 0x204050, emissiveIntensity: 0.4 });
  const mPack = toon(0x6b7650, { rim: 0xe0f0c0, rimStrength: 0.25 });
  const mCanopy = toon(0xffffff, { map: canopyTex(), side: THREE.DoubleSide, rim: 0xffffff, rimStrength: 0.15 });
  const mLine = toon(0xe8e0c8, { rimStrength: 0.1 });

  // ---------- casco de cuero acolchado con orejeras y borde de borrego
  const helm = group(skull, [-0.015, 0.075, 0], [0, 0, 0.14]);
  mesh(new THREE.SphereGeometry(0.255, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), mLeather, helm, [0, 0.0, 0], null, [1.03, 1.0, 1.03]).userData.outlineThickness = 0.013;
  // costura central + orejeras colgando desabrochadas
  mesh(merge([
    xform(new THREE.TorusGeometry(0.262, 0.012, 5, 28, Math.PI), [0, 0.0, 0], [0, 0, 0], [1, 1, 1]),
    xform(roundedBox(0.12, 0.19, 0.035, 0.03, 2), [-0.04, -0.1, -0.25], [0.15, 0, 0.15]),
    xform(roundedBox(0.12, 0.19, 0.035, 0.03, 2), [-0.04, -0.1, 0.25], [-0.15, 0, 0.15]),
  ]), mLeather, helm);
  mesh(merge([
    xform(new THREE.TorusGeometry(0.262, 0.019, 6, 30), [0, 0.0, 0], [Math.PI / 2, 0, 0], [1.03, 1.03, 1]),
    xform(new THREE.SphereGeometry(1, 10, 8), [-0.04, -0.19, -0.262], null, [0.065, 0.025, 0.022]),
    xform(new THREE.SphereGeometry(1, 10, 8), [-0.04, -0.19, 0.262], null, [0.065, 0.025, 0.022]),
  ]), mFleece, helm);
  // gafas de aviador subidas a la frente
  const gog = group(helm, [0.215, 0.1, 0], [0, 0, -0.62]);
  mesh(merge([
    xform(new THREE.CylinderGeometry(0.052, 0.058, 0.045, 14), [0, 0, -0.07], [0, 0, Math.PI / 2]),
    xform(new THREE.CylinderGeometry(0.052, 0.058, 0.045, 14), [0, 0, 0.07], [0, 0, Math.PI / 2]),
    xform(roundedBox(0.03, 0.025, 0.05, 0.01, 1), [0.005, 0, 0]),
  ]), mStrap, gog);
  mesh(merge([xform(new THREE.SphereGeometry(0.046, 12, 8), [0.022, 0, -0.07], null, [0.4, 1, 1]), xform(new THREE.SphereGeometry(0.046, 12, 8), [0.022, 0, 0.07], null, [0.4, 1, 1])]), mGlass, gog).userData.noOutline = true;
  mesh(new THREE.TorusGeometry(0.245, 0.013, 5, 30), mStrap, helm, [0, 0.085, 0], [Math.PI / 2, 0, 0], [1.03, 1.03, 1]);

  // ---------- arnés en X con hebillas + paracaídas de reserva en la barriga + mochila
  const sp = rig.spine;
  const strapPts = (sz) => [[-0.17, 0.33, sz * 0.12], [0.06, 0.32, sz * 0.15], [0.2, 0.2, sz * 0.06], [0.21, 0.06, -sz * 0.08], [0.1, -0.02, -sz * 0.19], [-0.05, 0.0, -sz * 0.2]];
  const tube = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v))), 20, r, 5);
  mesh(merge([tube(strapPts(1), 0.017), tube(strapPts(-1), 0.017),
    // perneras
    tube([[0.14, -0.02, -0.1], [0.06, -0.1, -0.15], [-0.05, -0.08, -0.13]], 0.015), tube([[0.14, -0.02, 0.1], [0.06, -0.1, 0.15], [-0.05, -0.08, 0.13]], 0.015)]), mStrap, sp);
  mesh(merge([xform(roundedBox(0.03, 0.06, 0.06, 0.01, 1), [0.215, 0.13, 0]), xform(roundedBox(0.02, 0.04, 0.04, 0.008, 1), [0.17, -0.0, -0.14]), xform(roundedBox(0.02, 0.04, 0.04, 0.008, 1), [0.17, -0.0, 0.14])]), mBuckle, sp).userData.outlineThickness = 0.006;
  // reserva en la barriga con asa roja (¡que nunca tiró!)
  const res = mesh(roundedBox(0.1, 0.13, 0.24, 0.035, 2), mPack, sp, [0.23, 0.04, 0], [0, 0, 0.1]);
  res.userData.outlineThickness = 0.01;
  mesh(new THREE.TorusGeometry(0.025, 0.009, 6, 12), toon(0xd23a2e), sp, [0.285, 0.06, -0.06], [0, Math.PI / 2, 0]);
  // mochila del principal (vacía, con las bandas que suben a los hombros)
  mesh(roundedBox(0.12, 0.28, 0.3, 0.05, 2), mPack, chest, [-0.2, -0.08, 0], [0, 0, -0.08]).userData.outlineThickness = 0.01;

  // ---------- paracaídas (el grupo que se suelta)
  const chute = group(root);
  const canopy = group(chute, [0, CY, 0]);
  const dome = mesh(g.dome, mCanopy, canopy, [0, -g.yRim, 0]);
  dome.userData.outlineThickness = 0.014;
  mesh(g.vent, mLine, canopy, [0, CR * 0.85 - g.yRim - 0.005, 0], [Math.PI / 2, 0, 0]);
  // cuerdas: 4 haces del borde a los hombros (se recalculan cada frame)
  const lines = [];
  const rimPts = [];
  for (let i = 0; i < 4; i++) {
    const s = mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 4), mLine, chute);
    s.userData.noOutline = true; lines.push(s);
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    rimPts.push(new THREE.Vector3(Math.cos(a) * CR * 0.93, 0.0, Math.sin(a) * CR * 0.93));
  }
  // bandas (risers) desde el arnés: puntos en los hombros
  const riserL = group(chest, [-0.02, 0.1, -0.15]), riserR = group(chest, [-0.02, 0.1, 0.15]);

  const up = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3(), dir = new THREE.Vector3();
  z.onUpdate((dt, p, S) => {
    if (!hasChute) return;
    const t = S.time;
    const target = S.action === 'fly' ? 1 : 0;
    st.open += (target - st.open) * Math.min(1, dt * 5);
    const o = st.open;
    // abierto: arriba, con vaivén; desinflado: sábana caída detrás
    const sway = Math.sin(t * 1.9);
    canopy.position.set(-0.68 * (1 - o) + 0.04 * sway * o, 0.1 + (CY - 0.1) * o + 0.04 * Math.sin(t * 2.4) * o, 0.12 * (1 - o));
    canopy.rotation.set(0.06 * Math.sin(t * 1.4) * o, 0, -0.08 * sway * o + 0.35 * (1 - o) * (1 + 0.1 * Math.sin(t * 3)));
    const breathe = 1 + 0.03 * Math.sin(t * 5) * o;
    canopy.scale.set((0.6 + 0.4 * o) * breathe, (0.18 + 0.82 * o) / breathe, (0.65 + 0.35 * o) * breathe);
    // cuerdas
    root.updateMatrixWorld(true);
    lines.forEach((s, i) => {
      a.copy(rimPts[i]); canopy.localToWorld(a); root.worldToLocal(a);
      (rimPts[i].z < 0 ? riserL : riserR).getWorldPosition(b); root.worldToLocal(b);
      if (o < 0.5) b.lerp(a, 0.0);
      dir.subVectors(a, b); const len = Math.max(0.001, dir.length());
      s.position.addVectors(a, b).multiplyScalar(0.5);
      s.scale.set(1, len, 1);
      s.quaternion.setFromUnitVectors(up, dir.normalize());
    });
  });

  const inst = z.finish();
  const baseDetach = inst.detach;
  inst.detach = (part) => {
    if (part === 'parachute') {
      if (!hasChute) return null;
      hasChute = false;
      return chute;
    }
    return baseDetach(part);
  };
  return inst;
}

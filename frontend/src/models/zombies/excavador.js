// Zombi Excavador (Zapador Enemigo): minero zapador zombi con casco de minero con linterna (la armadura:
// abolladuras, lente rajada y linterna colgando; detach('armor') suelta el casco), pañuelo rojo, cartuchos
// de dinamita en el cinturón y un pico oxidado. Acciones extra:
//  · 'dig'    (bucle) cava hundido en la tierra; un montículo de tierra rodea la cintura (el motor baja root.y a -0.75,
//             así el montículo queda a ras de suelo) y escupe terrones hacia atrás.
//  · 'emerge' (~0.8 s) sale de la tierra de un salto con "¡ta-dá!"; el montículo revienta en terrones.
// Tras emerger camina normal con el pico al hombro.
import * as THREE from 'three';
import { toon, glow, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, dentGeometry, swapGeo, rng, smooth, easeOutBack } from './_base.js';

const DIG_PER = 0.62, EMERGE = 0.8, GROUND = 0.75;

// casco de minero (torno): cúpula alta + ala corta
const PROFILE = [[0.0, 0.3], [0.08, 0.295], [0.15, 0.27], [0.2, 0.225], [0.236, 0.16], [0.254, 0.09], [0.262, 0.03], [0.268, -0.005],
  [0.3, -0.022], [0.318, -0.034], [0.316, -0.048], [0.292, -0.046], [0.262, -0.028], [0.24, -0.015]].reverse().map(([r, y]) => new THREE.Vector2(r, y));
const DENTS = [
  [{ at: [0.05, 0.28, -0.12], r: 0.06, depth: 0.012 }],
  [{ at: [0.05, 0.28, -0.12], r: 0.075, depth: 0.045 }, { at: [-0.15, 0.2, -0.16], r: 0.07, depth: 0.04 }, { at: [-0.18, 0.15, 0.14], r: 0.05, depth: 0.03 }],
  [{ at: [0.05, 0.28, -0.12], r: 0.09, depth: 0.07 }, { at: [-0.15, 0.2, -0.16], r: 0.085, depth: 0.065 }, { at: [-0.18, 0.15, 0.14], r: 0.07, depth: 0.05 },
    { at: [-0.02, 0.3, 0.06], r: 0.08, depth: 0.06 }, { at: [0.14, 0.18, 0.18], r: 0.06, depth: 0.05 }],
];
let GEO = null;
function geos() {
  if (GEO) return GEO;
  const base = new THREE.LatheGeometry(PROFILE, 32);
  GEO = { shells: DENTS.map((d) => dentGeometry(base, d)) };
  // cresta central del casco
  GEO.ridge = roundedBox(0.36, 0.05, 0.05, 0.022, 2);
  // terrón irregular
  const clod = new THREE.IcosahedronGeometry(1, 1);
  { // deformación continua por dirección (los vértices duplicados se mueven igual: sin grietas)
    const p = clod.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), zz = p.getZ(i); const k = 0.85 + 0.18 * Math.sin(x * 4.1 + 1) * Math.sin(y * 3.3 + 2) + 0.12 * Math.sin(zz * 5.2); p.setXYZ(i, x * k, y * k * 0.8, zz * k); }
    clod.computeVertexNormals();
  }
  GEO.clod = clod;
  // montículo: anillo de tierra grumoso + terrones sueltos
  const ring = new THREE.TorusGeometry(0.27, 0.11, 10, 22);
  { const p = ring.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.y, v.x); const k = 1 + 0.18 * Math.sin(a * 5 + 1) + 0.1 * Math.sin(a * 11); const zz = v.z; p.setXYZ(i, v.x * (1 + 0.06 * Math.sin(a * 7)), v.y * (1 + 0.06 * Math.sin(a * 7)), zz > 0 ? zz * k * 1.1 : zz * 0.4); } ring.rotateX(-Math.PI / 2); ring.computeVertexNormals(); }
  const R = rng(7), bits = [];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + R() * 0.4, r = 0.3 + R() * 0.12, s = 0.035 + R() * 0.035; bits.push(xform(clod, [Math.cos(a) * r, 0.07 + R() * 0.05, Math.sin(a) * r], [R() * 3, R() * 3, 0], [s, s, s])); }
  // lomo del túnel que queda detrás (-X)
  for (let i = 0; i < 4; i++) bits.push(xform(clod, [-0.45 - i * 0.13, 0.05 - i * 0.01, (R() - 0.5) * 0.12], [R() * 3, R() * 3, 0], [0.11 - i * 0.015, 0.08 - i * 0.012, 0.13 - i * 0.015]));
  GEO.mound = ring; GEO.moundBits = merge(bits);
  return GEO;
}

function helmetTex(stage) {
  // torno: u=0.25 frente (+X), u=0.5 lado cámara (-Z); arriba del lienzo = cima
  return paintedTexture('zMinerHelmet' + stage, 512, (g, S) => {
    const R = rng(60 + stage);
    g.fillStyle = '#d6a92e'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '60,40,10' : '255,240,190'},${0.09 * R()})`; g.fillRect(R() * S, R() * S, 2 + R() * 4, 2); }
    // barro seco
    for (let i = 0; i < 14; i++) {
      const x = R() * S, y = S * (0.1 + R() * 0.45), r = 12 + R() * 34;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(95,62,32,0.6)'); gr.addColorStop(1, 'rgba(95,62,32,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // goterones de barro desde la cima
    g.fillStyle = 'rgba(90,58,30,0.75)';
    for (let i = 0; i < 9; i++) { const x = R() * S, h = 30 + R() * 80; g.beginPath(); g.ellipse(x, h / 2, 6 + R() * 5, h / 2, 0, 0, 7); g.fill(); }
    // franja negra del ala y número de cuadrilla
    g.fillStyle = '#2a2420'; g.fillRect(0, S * 0.405, S, S * 0.03);
    g.save(); g.translate(S * 0.5, S * 0.3); g.scale(0.75, 1);
    g.fillStyle = '#2a2420'; g.font = 'bold 74px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('Z-6', 0, 0); g.restore();
    g.strokeStyle = 'rgba(255,245,210,0.55)'; g.lineWidth = 2;
    for (let i = 0; i < 12 + stage * 12; i++) { const x = R() * S, y = S * (0.05 + R() * 0.38); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 40, y + (R() - 0.5) * 18); g.stroke(); }
    const crack = (x, y, len) => {
      g.strokeStyle = 'rgba(20,14,10,0.95)'; g.lineWidth = 4; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(x, y); let a = R() * 6.28;
      for (let k = 0; k < len; k++) { a += (R() - 0.5) * 1.6; x += Math.cos(a) * 16; y += Math.sin(a) * 16; g.lineTo(x, y); }
      g.stroke(); g.strokeStyle = 'rgba(255,240,200,0.5)'; g.lineWidth = 1.5; g.stroke();
    };
    if (stage >= 1) { crack(S * 0.45, S * 0.15, 6); crack(S * 0.6, S * 0.28, 5); crack(S * 0.32, S * 0.2, 4); }
    if (stage >= 2) { crack(S * 0.7, S * 0.12, 7); crack(S * 0.22, S * 0.3, 6); crack(S * 0.52, S * 0.36, 5); }
  });
}
function lensTex(stage) {
  return paintedTexture('zMinerLens' + stage, 128, (g, S) => {
    const gr = g.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S / 2);
    gr.addColorStop(0, '#fffbe0'); gr.addColorStop(0.6, '#ffe27a'); gr.addColorStop(1, '#d99a20');
    g.fillStyle = stage >= 2 ? '#5c5a50' : gr; g.fillRect(0, 0, S, S);
    if (stage >= 1) {
      g.strokeStyle = 'rgba(40,30,20,0.9)'; g.lineWidth = 3;
      for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; g.beginPath(); g.moveTo(S * 0.42, S * 0.4); g.lineTo(S * 0.42 + Math.cos(a) * S * 0.5, S * 0.4 + Math.sin(a) * S * 0.5); g.stroke(); }
    }
  });
}

export function build(opts = {}) {
  const st = { pickMode: 'shoulder', theta: Math.PI - 0.55, moundY: GROUND, moundVis: 0, burst: 0, spray: 0 };

  const digPose = (dt, S, B) => {
    const p = B.base();
    S.walkPh = (S.walkPh + dt / DIG_PER) % 1;
    const u = S.walkPh;
    // a: 0 = pico abajo (golpe), 1 = pico arriba (cargando)
    let a;
    if (u < 0.55) a = smooth(0, 0.55, u);
    else if (u < 0.68) a = 1 - easeOutBack((u - 0.55) / 0.13, 1.4);
    else a = 0.04 * Math.sin((u - 0.68) * 60) * (1 - (u - 0.68) / 0.32);
    const hit = u >= 0.66 && u < 0.8 ? 1 - (u - 0.66) / 0.14 : 0;
    p.spineZ = -0.22 + 0.12 * a - 0.12 * hit; p.chestZ = -0.08 + 0.08 * a; p.spineY = 0.1 * Math.sin(u * 6.28);
    p.headZ = 0.05 + 0.12 * a - 0.1 * hit; p.headX = 0.08 * Math.sin(u * 6.28 * 2); p.headY = 0.25; p.jaw = 0.1 + 0.45 * hit + 0.1 * a;
    p.sq = 1 - 0.07 * hit + 0.05 * a;
    p.hipsY = 0.02 - 0.04 * hit + 0.03 * a;
    // golpe: brazos al frente casi horizontales; carga: por encima de la cabeza
    p.lShZ = 1.75 + 1.35 * a; p.rShZ = 1.7 + 1.35 * a; p.lShY = -0.3; p.rShY = 0.3;
    p.lElb = 0.15 + 0.3 * a; p.rElb = 0.1 + 0.3 * a; p.lWr = -0.1; p.rWr = -0.1;
    // pataleo enterrado
    const w = u * Math.PI * 2;
    p.lHip = 0.3 * Math.sin(w); p.rHip = -0.3 * Math.sin(w); p.lKnee = -0.4; p.rKnee = -0.4;
    st.pickMode = 'fore'; st.moundY = GROUND; st.moundVis = 1; st.burst = 0;
    st.spray = u >= 0.66 ? (u - 0.66) / 0.34 : 1 + u; // terrones en vuelo tras cada golpe
    return p;
  };
  const emergePose = (dt, S, B) => {
    const p = B.base(), t = S.at;
    const crouch = 1 - smooth(0.08, 0.22, t);
    const air = smooth(0.12, 0.3, t) * (1 - smooth(0.55, 0.68, t));
    const land = smooth(0.6, 0.66, t) * (1 - smooth(0.66, 0.8, t));
    const ta = smooth(0.25, 0.45, t); // brazos en "¡ta-dá!"
    p.hipsY = -0.18 * crouch + 0.32 * Math.sin(Math.PI * smooth(0.12, 0.66, t)) - 0.12 * land;
    p.sq = 1 - 0.12 * crouch + 0.14 * air - 0.16 * land;
    p.spineZ = -0.45 * crouch + 0.12 * air - 0.1 * land; p.chestZ = 0.05 * air;
    p.headZ = 0.1 + 0.2 * crouch - 0.15 * air + 0.2 * land; p.headX = 0.12 * Math.sin(t * 20) * air; p.jaw = 0.15 + 0.5 * air + 0.2 * ta;
    p.lHip = 0.9 * crouch + 0.95 * air; p.rHip = 0.9 * crouch + 0.75 * air;
    p.lKnee = -1.4 * crouch - 1.3 * air - 0.6 * land; p.rKnee = -1.4 * crouch - 1.1 * air - 0.6 * land;
    p.lFoot = 0.5 * crouch + 0.4 * air; p.rFoot = 0.5 * crouch + 0.4 * air;
    p.lShZ = 2.7 * (1 - ta) + 2.4 * ta; p.lShY = 0.2; p.lShX = 0.9 * ta; p.lElb = 0.3 - 0.2 * ta; p.lWr = 0.3;
    p.rShZ = 2.9 * (1 - ta) + 2.5 * ta; p.rShY = -0.2; p.rShX = 0.7 * ta; p.rElb = 0.2; p.rWr = 0.2;
    st.pickMode = 'fore';
    st.moundY = GROUND * Math.max(0, 1 - t / EMERGE); st.moundVis = 1 - smooth(0.45, 0.8, t); st.burst = smooth(0.0, 0.8, t);
    st.spray = 9;
    return p;
  };

  const z = createZombie({
    seed: 12, hair: false, bandaid: false, mustache: true, stubble: true, hunch: 1.15, gait: 'drag', walkPeriod: 1.3, faceTurn: 0.36,
    armPose: [1.7, 1.2], browSlant: [0.45, -0.35], smallLid: 0.5,
    uniform: ['#7d6a48', '#6b5a3c', '#8a7856', '#5c4d33'], pants: '#5a4a3a', skin: '#94b892',
    poseMod: (p, S) => {
      const a = S.action;
      if (a === 'dig' || a === 'emerge' || a === 'die' || a === 'eat') return;
      // pico al hombro
      p.rShZ = 0.35; p.rShY = -0.1; p.rShX = 0.15; p.rElb = 2.15; p.rWr = 0.25;
      st.pickMode = 'shoulder'; st.theta = Math.PI - 0.55;
    },
    actions: {
      dig: { pose: digPose, blend: 0.15 },
      emerge: { dur: EMERGE, next: 'walk', blend: 0.06, pose: emergePose },
    },
    ...opts,
  });
  const g = geos();
  const { skull, chest, arms, rig, mats } = z;
  const root = rig.root;

  const mHelmet = toon(0xffffff, { map: helmetTex(0), rim: 0xfff0c0, rimStrength: 0.4 });
  const mDark = toon(0x2e2a28, { rimStrength: 0.3 });
  const mLamp = toon(0x8d969a, { rim: 0xffffff, rimStrength: 0.5 });
  const lensTexes = [0, 1, 2].map(lensTex);
  const mLens = toon(0xffffff, { map: lensTexes[0], emissive: 0xffd060, emissiveIntensity: 0.9, rimStrength: 0 });
  const mBeam = glow(0xffe9a0, 0.7, { transparent: true, opacity: 0.1, additive: true, depthWrite: false });
  mBeam.side = THREE.DoubleSide;
  const mWood = toon(0x9a6a38, { rimStrength: 0.3 });
  const mIron = toon(0x7b8287, { rim: 0xffffff, rimStrength: 0.45 });
  const mScarf = toon(0xc23a2e, { rimStrength: 0.3 });
  const mDyn = toon(0xd2402e, { rimStrength: 0.35 });
  const mEarth = toon(0x6e4b2c, { rim: 0xffd9a0, rimStrength: 0.2 });
  const mEarthHi = toon(0x8a613a, { rim: 0xffd9a0, rimStrength: 0.25 });

  // ---------------- casco de minero con linterna (armadura)
  const armorG = group(skull, [-0.01, 0.075, 0], [0.12, 0, 0.1]);
  const shell = mesh(g.shells[0], mHelmet, armorG, null, null, [1.04, 1, 1.0]);
  shell.userData.outlineThickness = 0.014;
  mesh(g.ridge, mHelmet, armorG, [-0.02, 0.285, 0], [0, 0, 0.05], [0.95, 1, 1]);
  // linterna frontal: soporte + carcasa + lente + haz
  const lamp = group(armorG, [0.255, 0.14, 0], [0, 0, -0.08]);
  mesh(merge([
    xform(new THREE.CylinderGeometry(0.058, 0.05, 0.075, 16), [0.03, 0, 0], [0, 0, Math.PI / 2]),
    xform(new THREE.TorusGeometry(0.056, 0.012, 6, 16), [0.068, 0, 0], [0, Math.PI / 2, 0]),
    xform(roundedBox(0.04, 0.07, 0.07, 0.012, 2), [-0.01, -0.01, 0]),
  ]), mLamp, lamp);
  const lens = mesh(new THREE.CircleGeometry(0.05, 16), mLens, lamp, [0.069, 0, 0], [0, Math.PI / 2, 0]);
  lens.userData.noOutline = true;
  const beam = mesh(new THREE.ConeGeometry(0.3, 1.1, 18, 1, true), mBeam, lamp, [0.62, -0.09, 0], [0, 0, Math.PI / 2 + 0.16]);
  beam.userData.noOutline = true; beam.renderOrder = 3; beam.castShadow = false;
  // cable de la linterna hacia la batería de la nuca
  const cable = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.22, 0.16, -0.04], [0.12, 0.24, -0.2], [-0.12, 0.2, -0.24], [-0.27, 0.04, -0.06]].map((v) => new THREE.Vector3(...v))), 18, 0.009, 5);
  mesh(merge([cable, xform(roundedBox(0.06, 0.1, 0.13, 0.02, 2), [-0.285, 0.03, 0], [0, 0, 0.12])]), mDark, armorG).userData.outlineThickness = 0.006;
  // agujeros (estado 2)
  const holes = mesh(merge([[-0.9, 0.5], [-1.9, 0.35], [0.4, 0.8]].map(([az, el]) => {
    const d = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d);
    return new THREE.CircleGeometry(0.03, 8).applyMatrix4(new THREE.Matrix4().compose(d.clone().multiplyScalar(0.265), q, new THREE.Vector3(1, 1, 1)));
  })), mats.mouth, armorG);
  holes.userData.noOutline = true; holes.visible = false;

  let stage = 0, helmetGone = false;
  z.setArmor({
    object: armorG,
    setStage(n) {
      stage = n;
      swapGeo(shell, g.shells[n]);
      mHelmet.map = helmetTex(n); mHelmet.needsUpdate = true;
      mLens.map = lensTexes[n]; mLens.needsUpdate = true;
      holes.visible = n >= 2;
      armorG.rotation.set(0.12 + n * 0.1, n * 0.08, 0.1 + n * 0.1);
    },
    onDetach() { helmetGone = true; beam.visible = false; },
  });

  // ---------------- pañuelo rojo anudado al cuello
  mesh(merge([
    xform(new THREE.TorusGeometry(0.095, 0.028, 8, 20), [0.03, 0.08, 0], [Math.PI / 2, 0.25, 0]),
    xform(new THREE.ConeGeometry(0.07, 0.13, 4), [0.11, 0.02, -0.04], [0.2, 0.6, Math.PI - 0.5], [1, 1, 0.35]),
  ]), mScarf, chest);
  // dinamita en el cinturón (lado cámara): tres cartuchos atados con mecha
  {
    const sp = rig.spine;
    const sticks = [];
    for (const [dx, dy] of [[-0.035, 0], [0, 0.012], [0.035, 0]]) sticks.push(xform(new THREE.CylinderGeometry(0.02, 0.02, 0.13, 10), [0.05 + dx, 0.06 + dy, -0.205], [0.12, 0, 0.1]));
    mesh(merge(sticks), mDyn, sp).userData.outlineThickness = 0.007;
    mesh(merge([
      xform(new THREE.TorusGeometry(0.06, 0.008, 4, 14), [0.05, 0.06, -0.205], [Math.PI / 2, 0, 0.1], [1, 0.4, 1]),
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.05, 0.13, -0.205], [0.07, 0.17, -0.22], [0.1, 0.16, -0.24]].map((v) => new THREE.Vector3(...v))), 6, 0.005, 4),
    ]), mDark, sp).userData.noOutline = true;
  }

  // ---------------- pico (mango a lo largo de +X, agarre en el origen)
  const pick = group(arms.R.wrist, [-0.004, -0.05, 0]);
  const cyl = (r, x0, x1) => xform(new THREE.CylinderGeometry(r, r * 1.1, x1 - x0, 10), [(x0 + x1) / 2, 0, 0], [0, 0, Math.PI / 2]);
  mesh(cyl(0.022, -0.1, 0.62), mWood, pick);
  mesh(merge([cyl(0.026, 0.02, 0.06), cyl(0.026, 0.1, 0.13)]), mDark, pick).userData.outlineThickness = 0.005; // cinta de agarre
  // cabeza del pico: dos puntas curvas
  {
    const pts = [];
    for (let i = 0; i <= 12; i++) { const s = i / 12 * 2 - 1; pts.push(new THREE.Vector3(-0.07 * s * s, s * 0.28, 0)); }
    const head = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.026, 8);
    // afinar las puntas
    const p = head.attributes.position, c = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i); const k = 1 - 0.75 * Math.pow(Math.abs(y) / 0.28, 3);
      const cx = -0.07 * (y / 0.28) ** 2;
      p.setX(i, cx + (p.getX(i) - cx) * k); p.setZ(i, p.getZ(i) * k);
    }
    head.computeVertexNormals();
    mesh(merge([xform(head, [0.64, 0, 0]), xform(roundedBox(0.07, 0.075, 0.065, 0.015, 2), [0.62, 0, 0])]), mIron, pick).userData.outlineThickness = 0.009;
  }

  // ---------------- montículo de tierra (a ras de suelo cuando el motor baja root.y a -0.75)
  const mound = group(root, [0.08, GROUND, 0]);
  const moundRing = mesh(g.mound, mEarth, mound, [0, 0, 0], null, [1, 1, 0.9]);
  moundRing.userData.outlineThickness = 0.012;
  mesh(g.moundBits, mEarthHi, mound);
  // terrones voladores (salpican hacia atrás al picar; revientan al emerger)
  const clods = [];
  const R = rng(9);
  for (let i = 0; i < 3; i++) {
    const c = mesh(g.clod, i % 2 ? mEarthHi : mEarth, mound, null, [R() * 3, R() * 3, 0], [0.05, 0.05, 0.05]);
    clods.push({ m: c, a: -Math.PI * 0.75 + i * 0.7 + R() * 0.2, v: 0.8 + R() * 0.5, up: 1.6 + R() * 0.8, ph: i * 0.17 });
  }
  mound.visible = false;

  const wristPos = new THREE.Vector3();
  z.onUpdate((dt, p, S) => {
    const a = S.action;
    // pico: al hombro con ángulo de mundo fijo, o prolongando el antebrazo
    if (a === 'dig' || a === 'emerge' || a === 'die' || a === 'eat') st.pickMode = 'fore';
    const chain = p.fallZ + p.spineZ + p.chestZ + p.rShZ + p.rElb + p.rWr;
    if (st.pickMode === 'shoulder') pick.rotation.set(0.0, 0.25, st.theta - chain);
    else pick.rotation.set(0, 0, -Math.PI / 2 + (a === 'eat' ? 0.6 : 0.25));
    // montículo
    const showMound = a === 'dig' || (a === 'emerge' && st.moundVis > 0.01);
    mound.visible = showMound;
    if (showMound) {
      mound.position.y = st.moundY;
      const sc = a === 'emerge' ? 0.4 + 0.6 * st.moundVis : 1 + 0.04 * Math.sin(S.time * 18);
      moundRing.scale.set(sc, sc * (a === 'emerge' ? st.moundVis : 1), sc * 0.9);
      mound.children[1].scale.setScalar(a === 'emerge' ? 1 + st.burst * 0.8 : 1);
      mound.children[1].visible = a === 'dig' || st.burst < 0.7;
      for (const c of clods) {
        // dig: parábola hacia atrás tras cada golpe; emerge: estallido radial
        let k, dirA, up, dist;
        if (a === 'dig') { k = st.spray > 1 ? -1 : Math.min(1, st.spray * 1.25 - c.ph * 0.4); dirA = c.a + Math.PI; up = c.up * 0.7; dist = c.v * 0.95; }
        else { k = st.burst; dirA = c.a * 2.2; up = c.up; dist = c.v * 1.2; }
        c.m.visible = k > 0 && k < 1;
        if (!c.m.visible) continue;
        c.m.position.set(Math.cos(dirA) * dist * k + (a === 'dig' ? -0.15 : 0), up * k - 1.9 * k * k * (a === 'dig' ? 0.9 : 1) + 0.1, Math.sin(dirA) * dist * k);
        c.m.rotation.x += dt * 9; c.m.rotation.z += dt * 7;
      }
    }
    // la luz del casco parpadea cuando está dañado; muere con el casco roto
    if (!helmetGone) {
      const flick = stage === 0 ? 1 : stage === 1 ? (Math.sin(S.time * 23) + Math.sin(S.time * 7.3) > -0.6 ? 1 : 0.15) : 0;
      beam.visible = flick > 0.5 && p.dead < 0.5;
      mLens.emissiveIntensity = 0.15 + 0.85 * flick * (p.dead < 0.5 ? 1 : 0);
      // estado 2: la linterna cuelga del cable
      lamp.rotation.set(stage >= 2 ? 0.3 * Math.sin(S.time * 5) : 0, 0, stage >= 2 ? -1.1 + 0.25 * Math.sin(S.time * 6.3) : -0.08);
      lamp.position.y = stage >= 2 ? 0.06 : 0.14;
    }
  });
  const inst = z.finish();
  beam.castShadow = false; beam.receiveShadow = false; lens.castShadow = false;
  return inst;
}

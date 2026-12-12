// Zombi con Casco: recluta con un casco de acero enemigo demasiado grande, abollado, ladeado sobre
// el ojo pequeño, con red de camuflaje y ramitas con hojas. Armadura media con 3 estados.
import * as THREE from 'three';
import { toon, paintedTexture } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, dentGeometry, swapGeo, rng } from './_base.js';

// perfil del casco (torno): cúpula + ala ensanchada con grosor
const PROFILE = [[0.0, 0.27], [0.07, 0.265], [0.14, 0.243], [0.195, 0.2], [0.232, 0.14], [0.252, 0.075], [0.26, 0.02], [0.268, -0.008],
  [0.298, -0.03], [0.318, -0.042], [0.316, -0.056], [0.295, -0.054], [0.262, -0.034], [0.24, -0.018]].reverse().map(([r, y]) => new THREE.Vector2(r, y));
let BASE = null;
function baseGeo() {
  if (!BASE) BASE = new THREE.LatheGeometry(PROFILE, 32);
  return BASE;
}
// abolladuras por estado (acumulativas)
const DENTS = [
  [{ at: [0.12, 0.22, -0.12], r: 0.06, depth: 0.018 }],
  [{ at: [0.12, 0.22, -0.12], r: 0.07, depth: 0.05 }, { at: [-0.1, 0.18, -0.18], r: 0.065, depth: 0.045 }, { at: [0.2, 0.1, 0.12], r: 0.05, depth: 0.03 }],
  [{ at: [0.12, 0.22, -0.12], r: 0.085, depth: 0.075 }, { at: [-0.1, 0.18, -0.18], r: 0.075, depth: 0.065 }, { at: [0.2, 0.1, 0.12], r: 0.06, depth: 0.05 },
    { at: [0.0, 0.27, 0.02], r: 0.08, depth: 0.06 }, { at: [0.2, 0.08, -0.16], r: 0.06, depth: 0.05 }, { at: [-0.2, 0.1, 0.1], r: 0.06, depth: 0.04 }],
];
const GEOS = [];
function stageGeo(n) {
  if (!GEOS[n]) GEOS[n] = dentGeometry(baseGeo(), DENTS[n]);
  return GEOS[n];
}

function helmetTexture(stage) {
  // torno: u=0.25 frente (+X), u=0.5 lado cámara (-Z); canvas arriba = cima, y≈0.46S = borde del ala
  return paintedTexture('zHelmet' + stage, 512, (g, S) => {
    const R = rng(40 + stage);
    g.fillStyle = '#5a6570'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '20,25,30' : '200,210,220'},${0.08 * R()})`; g.fillRect(R() * S, R() * S, 2 + R() * 4, 2); }
    // manchas de óxido
    for (let i = 0; i < 10; i++) {
      const x = R() * S, y = R() * S, r = 10 + R() * 28;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(140,80,40,0.45)'); gr.addColorStop(1, 'rgba(140,80,40,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // franja roja del ejército enemigo + número de la mala suerte
    g.fillStyle = '#b33a2c'; g.fillRect(0, S * 0.385, S, S * 0.045);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, S * 0.43, S, S * 0.008);
    g.save(); g.translate(S * 0.5, S * 0.27); g.scale(0.8, 1);
    g.fillStyle = '#e8e2c8'; g.font = 'bold 70px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('13', 0, 0); g.restore();
    // arañazos
    g.strokeStyle = 'rgba(220,225,230,0.55)'; g.lineWidth = 2;
    for (let i = 0; i < 14 + stage * 10; i++) { const x = R() * S, y = S * (0.05 + R() * 0.4); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 40, y + (R() - 0.5) * 20); g.stroke(); }
    // grietas y agujeros según daño
    const crack = (x, y, len) => {
      g.strokeStyle = 'rgba(15,12,15,0.95)'; g.lineWidth = 4; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(x, y);
      let a = R() * Math.PI * 2;
      for (let k = 0; k < len; k++) { a += (R() - 0.5) * 1.6; x += Math.cos(a) * 16; y += Math.sin(a) * 16; g.lineTo(x, y); if (R() < 0.3) { g.moveTo(x, y); } }
      g.stroke();
      g.strokeStyle = 'rgba(230,235,240,0.5)'; g.lineWidth = 1.5; g.stroke();
    };
    const holeAt = (x, y, r) => {
      g.fillStyle = '#c9d0d6'; g.beginPath(); for (let a = 0; a < Math.PI * 2; a += 0.5) g.lineTo(x + Math.cos(a) * r * (1.35 + R() * 0.4), y + Math.sin(a) * r * (1.35 + R() * 0.4)); g.fill();
      g.fillStyle = '#100c10'; g.beginPath(); for (let a = 0; a < Math.PI * 2; a += 0.6) g.lineTo(x + Math.cos(a) * r * (0.8 + R() * 0.3), y + Math.sin(a) * r * (0.8 + R() * 0.3)); g.fill();
    };
    if (stage >= 1) { crack(S * 0.42, S * 0.18, 6); crack(S * 0.56, S * 0.3, 5); crack(S * 0.3, S * 0.12, 4); }
    if (stage >= 2) { crack(S * 0.62, S * 0.1, 7); crack(S * 0.2, S * 0.25, 6); crack(S * 0.48, S * 0.35, 5); }
  });
}
function netTexture(torn) {
  return paintedTexture('zNet' + torn, 256, (g, S) => {
    const R = rng(77);
    g.clearRect(0, 0, S, S);
    g.strokeStyle = '#4a5530'; g.lineWidth = 2.2;
    const n = 14, d = S / n;
    for (let i = -n; i < n * 2; i++) {
      for (const dir of [1, -1]) {
        g.beginPath();
        let started = false;
        for (let k = 0; k <= n; k++) {
          const x = i * d + dir * k * d, y = k * d;
          const cut = torn && ((i * 7 + k * 3 + (dir > 0 ? 1 : 0)) % 5 === 0 || (y > S * 0.55 && x > S * 0.2 && x < S * 0.55));
          if (cut) { started = false; continue; }
          if (!started) { g.moveTo(x, y); started = true; } else g.lineTo(x, y);
        }
        g.stroke();
      }
    }
    // nudos
    g.fillStyle = '#2d3420';
    for (let i = 0; i < 160; i++) { const x = R() * S, y = R() * S; g.fillRect(x, y, 3, 3); }
  });
}

export function build(opts = {}) {
  const z = createZombie({
    seed: 2, hair: false, bandaid: false, mustache: true, hunch: 1.0, gait: 'drag', walkPeriod: 1.35,
    armPose: [1.78, 1.1], uniform: ['#56657a', '#475466', '#687789', '#3c4655'], pants: '#665443', ...opts,
  });
  const { skull } = z;

  const mHelmet = toon(0xffffff, { map: helmetTexture(0), rim: 0xe8f2ff, rimStrength: 0.45 });
  const mStrap = toon(0x4a3626);
  const mHelmetRaw = toon(0xa9b4bb, { rimStrength: 0.4 });
  const mNet = toon(0xffffff, { map: netTexture(false), transparent: true });
  mNet.alphaTest = 0.4; mNet.side = THREE.DoubleSide; mNet.depthWrite = true;
  const mLeafA = toon(0x7fb446, { rimStrength: 0.3 });
  const mLeafB = toon(0xa5c75a, { rimStrength: 0.3 });
  const mLeafC = toon(0x5f9440, { rimStrength: 0.3 });
  const mTwig = toon(0x6a4a2c);

  // grupo del casco: ladeado hacia atrás y sobre el ojo pequeño (+Z)
  const armorG = group(skull, [0.0, 0.085, 0.01], [0.3, 0, 0.12]);
  const tilt = group(armorG);
  const shell = mesh(stageGeo(0), mHelmet, tilt, null, null, [1.02, 0.98, 1.0]);
  shell.userData.outlineThickness = 0.014;
  // red de camuflaje sobre la cúpula
  const netGeo = new THREE.SphereGeometry(0.272, 22, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const net = mesh(netGeo, mNet, tilt, [0, 0.008, 0], null, [1.02, 1.0, 1.0]);
  net.userData.noOutline = true;
  // hojas y ramitas para camuflarse (silueta inconfundible)
  const leaf = new THREE.SphereGeometry(1, 10, 6);
  const L = (p, r, s = 1) => xform(leaf, p, r, [0.07 * s, 0.012 * s, 0.032 * s]);
  const twig = new THREE.CylinderGeometry(0.007, 0.01, 1, 5);
  // A: se quedan siempre; B: caen en estado 1; C: caen en estado 2
  const leavesA = mesh(merge([L([0.03, 0.33, -0.03], [0.4, 0.3, 1.2], 1.2), L([-0.06, 0.37, 0.03], [-0.3, 1.2, 0.9], 1.1), L([0.07, 0.4, 0.0], [0.2, -0.4, 0.5], 1.0)]), mLeafA, tilt);
  const leavesB = mesh(merge([L([0.16, 0.22, -0.16], [0.9, 0.6, 0.7]), L([-0.17, 0.2, -0.15], [1.1, -0.6, -0.5], 1.1), L([0.0, 0.26, -0.2], [1.3, 0, 0.1], 0.9)]), mLeafB, tilt);
  const leavesC = mesh(merge([L([-0.2, 0.18, 0.1], [-1.0, 0.3, -0.6]), L([0.12, 0.2, 0.19], [-1.1, -0.2, 0.5], 1.05), L([-0.1, 0.25, -0.02], [0.2, 0.5, -0.4])]), mLeafC, tilt);
  // ramita que sobresale por arriba
  const twigs = mesh(merge([xform(twig, [0.02, 0.33, 0.0], [0.2, 0, -0.15], [1, 0.16, 1]), xform(twig, [0.06, 0.38, -0.01], [0.4, 0, -0.9], [0.8, 0.08, 0.8])]), mTwig, tilt);
  leavesA.userData.outlineThickness = leavesB.userData.outlineThickness = leavesC.userData.outlineThickness = 0.008;
  twigs.userData.outlineThickness = 0.006;
  // barboquejo desabrochado colgando (lado cámara) con hebilla
  const strapG = group(tilt, [0.02, -0.03, -0.265]);
  const strapCurve = new THREE.CatmullRomCurve3([[0, 0, 0], [0.01, -0.08, -0.01], [0.03, -0.17, 0.0], [0.04, -0.22, 0.02]].map((p) => new THREE.Vector3(...p)));
  mesh(new THREE.TubeGeometry(strapCurve, 10, 0.011, 5, false), mStrap, strapG).userData.outlineThickness = 0.007;
  mesh(new THREE.TorusGeometry(0.018, 0.006, 6, 10), z.mats.metal, strapG, [0.04, -0.235, 0.02], [0, 0.3, 0]).userData.noOutline = true;

  // agujeros de bala 3D (estado 2): boca oscura + pétalos de metal levantados
  const holes = group(tilt);
  const petal = new THREE.ConeGeometry(0.014, 0.036, 4);
  const holeGeo = new THREE.CircleGeometry(0.03, 9);
  const petals = merge([0, 1, 2, 3, 4].map((i) => { const a = i * 1.26 + 0.3; return xform(petal, [Math.cos(a) * 0.034, Math.sin(a) * 0.034, 0.006], [0, 0, a - Math.PI / 2], [1, 1, 0.5]); }));
  {
    const discs = [], pets = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (const [az, el] of [[-1.0, 0.45], [-0.35, 0.62], [-1.7, 0.3]]) {
      const d = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
      q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d);
      m4.compose(d.clone().multiplyScalar(0.262).add(new THREE.Vector3(0, 0.0, 0)), q, new THREE.Vector3(1, 1, 1));
      discs.push(xform(holeGeo, [0, 0, 0.002]).applyMatrix4(m4)); pets.push(petals.clone().applyMatrix4(m4));
    }
    mesh(merge(discs), z.mats.mouth, holes).userData.noOutline = true;
    mesh(merge(pets), mHelmetRaw, holes).userData.outlineThickness = 0.005;
  }
  holes.visible = false;
  const texes = [helmetTexture(0), helmetTexture(1), helmetTexture(2)];
  let stage = 0;
  z.setArmor({
    object: armorG,
    setStage(n) {
      if (n === stage) return;
      stage = n;
      swapGeo(shell, stageGeo(n));
      mHelmet.map = texes[n]; mHelmet.needsUpdate = true;
      leavesB.visible = n < 1; leavesC.visible = n < 2; holes.visible = n >= 2;
      mNet.map = netTexture(n >= 1); mNet.needsUpdate = true;
      // cada golpe lo deja más torcido
      armorG.rotation.set(0.3 + n * 0.14, n * 0.1, 0.12 + n * 0.12);
    },
  });

  // tambaleo secundario del casco y balanceo del barboquejo
  let wob = 0, wv = 0, last = 0;
  z.onUpdate((dt, p) => {
    const target = p.headZ + p.spineZ;
    const acc = (target - last) / Math.max(dt, 1e-3);
    last = target;
    wv += (-wob * 160 - wv * 9 - acc * 0.6) * dt; wob += wv * dt;
    wob = Math.max(-0.2, Math.min(0.2, wob));
    tilt.rotation.z = wob;
    strapG.rotation.z = -(p.headZ + p.spineZ + p.chestZ + p.fallZ) * 0.8 + 0.3 * Math.sin(z.inst.time * 6.5);
    strapG.rotation.x = 0.25 * Math.sin(z.inst.time * 4.1);
  });
  return z.finish();
}

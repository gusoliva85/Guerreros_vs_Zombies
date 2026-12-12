// Zombi Blindado: un bidón de munición gigante encajado en la cabeza, con una ranura por la que
// asoman sus ojos desparejos y por debajo la mandíbula. Armadura pesada con abolladuras y remaches.
import * as THREE from 'three';
import { toon, paintedTexture } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, dentGeometry, swapGeo, rng } from './_base.js';

const R0 = 0.275;          // radio del bidón
const Y0 = -0.075, Y1 = 0.36; // base y tapa (coords del cráneo)
const SL0 = -0.005, SL1 = 0.09; // ranura de visión
const GAP = 1.95;           // anchura angular de la ranura (rad), centrada en +X

let G = null;
function geos() {
  if (G) return G;
  const cyl = (y0, y1, ts = 0, tl = Math.PI * 2, hs = 6) => {
    const g = new THREE.CylinderGeometry(R0, R0, y1 - y0, 30, hs, true, ts, tl);
    g.translate(0, (y0 + y1) / 2, 0);
    g.userData.radialY = true;
    // v global a lo alto del bidón para que la pintura sea continua entre secciones
    const pa = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, (pa.getY(i) - Y0) / (Y1 - Y0));
    return g;
  };
  // theta: x = r sin(t), z = r cos(t) → +X en t = π/2
  const upper = cyl(SL1, Y1, 0, Math.PI * 2, 7);
  const lower = cyl(Y0, SL0, 0, Math.PI * 2, 3);
  const band = cyl(SL0, SL1, Math.PI / 2 + GAP / 2, Math.PI * 2 - GAP, 2);
  const dents = [
    [{ at: [0.15, 0.25, -0.22], r: 0.06, depth: 0.02 }],
    [{ at: [0.12, 0.22, -0.24], r: 0.085, depth: 0.065 }, { at: [0.25, 0.18, 0.08], r: 0.07, depth: 0.05 }, { at: [-0.12, 0.3, -0.24], r: 0.07, depth: 0.05 }, { at: [0.2, -0.04, -0.18], r: 0.06, depth: 0.04 }],
    [{ at: [0.12, 0.22, -0.24], r: 0.11, depth: 0.1 }, { at: [0.25, 0.18, 0.08], r: 0.09, depth: 0.08 }, { at: [-0.12, 0.3, -0.24], r: 0.09, depth: 0.08 },
      { at: [0.2, -0.04, -0.18], r: 0.08, depth: 0.07 }, { at: [-0.05, 0.16, -0.27], r: 0.07, depth: 0.06 }, { at: [0.27, 0.32, -0.02], r: 0.07, depth: 0.06 }],
  ];
  G = { stages: dents.map((d) => ({ upper: dentGeometry(upper, d), lower: dentGeometry(lower, d), band: dentGeometry(band, d) })) };
  G.inner = new THREE.CylinderGeometry(R0 - 0.012, R0 - 0.012, Y1 - Y0, 24, 1, true); G.inner.translate(0, (Y0 + Y1) / 2, 0);
  G.lid = new THREE.CylinderGeometry(R0 - 0.004, R0 - 0.004, 0.02, 30); G.rim = new THREE.TorusGeometry(R0, 0.016, 8, 36);
  G.rib = new THREE.TorusGeometry(R0 + 0.006, 0.013, 6, 36);
  G.slitLip = new THREE.TorusGeometry(R0 + 0.004, 0.01, 5, 20, GAP + 0.15);
  const rv = new THREE.SphereGeometry(0.011, 8, 6);
  const ring = (y, n, from, to, skipFn) => { const out = []; for (let i = 0; i < n; i++) { const a = from + (to - from) * (i / (n - 1)); if (skipFn && skipFn(i)) continue; out.push(xform(rv, [Math.cos(a) * (R0 + 0.004), y, Math.sin(a) * (R0 + 0.004)])); } return out; };
  // remaches alrededor de la ranura (los del lado cámara saltan con el daño)
  const above = ring(SL1 + 0.025, 7, -GAP / 2 - 0.05, GAP / 2 + 0.05), below = ring(SL0 - 0.025, 7, -GAP / 2 - 0.05, GAP / 2 + 0.05);
  G.rivA = merge([...above.filter((_, i) => i % 2 === 1), ...below.filter((_, i) => i % 3 === 0)]);
  G.rivB = merge([...above.filter((_, i) => i % 2 === 0 && i < 4), ...below.filter((_, i) => i % 3 === 1)]);
  G.rivC = merge([...above.filter((_, i) => i % 2 === 0 && i >= 4), ...below.filter((_, i) => i % 3 === 2)]);
  G.bung = new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12);
  G.hole = new THREE.CircleGeometry(0.036, 9);
  const petal = new THREE.ConeGeometry(0.016, 0.04, 4);
  G.petals = merge([0, 1, 2, 3, 4].map((i) => { const a = i * 1.26 + 0.3; return xform(petal, [Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0.008], [0, 0, a - Math.PI / 2], [1, 1, 0.5]); }));
  return G;
}

function drumTexture(stage) {
  // CylinderGeometry: u=0.25 frente (+X), u=0.5 lado cámara (-Z). v=1 arriba.
  return paintedTexture('zDrum' + stage, 512, (g, S) => {
    const R = rng(90 + stage);
    g.fillStyle = '#b4532f'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '40,20,10' : '255,220,180'},${0.09 * R()})`; g.fillRect(R() * S, R() * S, 2 + R() * 4, 2); }
    // franjas amarillas de peligro
    g.fillStyle = '#e8b93a'; g.fillRect(0, S * 0.1, S, S * 0.09);
    g.fillStyle = '#231a16';
    for (let x = -40; x < S + 40; x += 34) { g.beginPath(); g.moveTo(x, S * 0.1); g.lineTo(x + 17, S * 0.1); g.lineTo(x + 4, S * 0.19); g.lineTo(x - 13, S * 0.19); g.fill(); }
    // estarcido en el lado cámara
    g.fillStyle = '#f0e4c2'; g.font = 'bold 58px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save(); g.scale(0.5, 1); g.fillText('MUNI', S * 0.38 / 0.5, S * 0.37); g.font = 'bold 40px sans-serif'; g.fillText('7.62', S * 0.38 / 0.5, S * 0.47); g.restore();
    g.strokeStyle = '#f0e4c2'; g.lineWidth = 5; g.strokeRect(S * 0.30, S * 0.31, S * 0.16, S * 0.21);
    // lado opuesto: calavera de peligro estarcida
    g.fillStyle = '#f0e4c2'; g.beginPath(); g.arc(S * 0.08, S * 0.33, 24, 0, Math.PI * 2); g.fill(); g.fillRect(S * 0.08 - 13, S * 0.33 + 14, 26, 18);
    g.fillStyle = '#b4532f'; g.beginPath(); g.arc(S * 0.08 - 9, S * 0.33, 7, 0, Math.PI * 2); g.arc(S * 0.08 + 9, S * 0.33, 7, 0, Math.PI * 2); g.fill();
    // chorretones de óxido
    for (let i = 0; i < 16; i++) {
      const x = R() * S, y = R() * S * 0.7, h = 30 + R() * 90;
      const gr = g.createLinearGradient(0, y, 0, y + h);
      gr.addColorStop(0, 'rgba(90,40,20,0.6)'); gr.addColorStop(1, 'rgba(90,40,20,0)');
      g.fillStyle = gr; g.fillRect(x, y, 4 + R() * 8, h);
    }
    // arañazos metálicos
    g.strokeStyle = 'rgba(220,220,215,0.6)'; g.lineWidth = 2;
    for (let i = 0; i < 18 + stage * 16; i++) { const x = R() * S, y = R() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 50, y + (R() - 0.5) * 24); g.stroke(); }
    if (stage >= 1) { // pintura saltada (metal desnudo)
      for (let i = 0; i < 8 + stage * 8; i++) {
        const x = R() * S, y = R() * S, r = 6 + R() * 14;
        g.fillStyle = '#9aa0a2'; g.beginPath(); for (let a = 0; a < Math.PI * 2; a += 0.7) g.lineTo(x + Math.cos(a) * r * (0.6 + R() * 0.6), y + Math.sin(a) * r * (0.6 + R() * 0.6)); g.fill();
      }
    }
  }, {});
}

export function build(opts = {}) {
  const z = createZombie({
    seed: 3, hair: false, bandaid: false, stubble: true, hunch: 0.8, gait: 'heavy', walkPeriod: 1.55, bodyWidth: 1.12,
    armPose: [1.8, 1.72], eyeScale: 0.72, eyePush: 0.045, faceTurn: 0.3,
    uniform: ['#5f6a76', '#4f5965', '#727c87', '#454d57'], pants: '#5e4b3c', ...opts,
  });
  const g = geos();
  const { skull } = z;
  const mDrum = toon(0xffffff, { map: drumTexture(0), rim: 0xffe0c8, rimStrength: 0.4 });
  const mSteel = toon(0x7f8585, { rim: 0xffffff, rimStrength: 0.4 });
  const mDark = toon(0x150d10, { rimStrength: 0 });
  mDark.side = THREE.BackSide;
  const mHole = toon(0x0d0809, { rimStrength: 0 });

  const armorG = group(skull, [0.0, 0, 0], [0.0, 0, 0.06]);
  const wob = group(armorG);
  const upper = mesh(g.stages[0].upper, mDrum, wob);
  const lower = mesh(g.stages[0].lower, mDrum, wob);
  const band = mesh(g.stages[0].band, mDrum, wob);
  mesh(g.inner, mDark, wob).userData.noOutline = true;
  // tapa, aro superior, nervios, boca de llenado
  const lidG = group(wob, [0, Y1, 0]);
  mesh(g.lid, mSteel, lidG, [0, -0.002, 0]);
  mesh(g.rim, mSteel, lidG, [0, 0, 0], [Math.PI / 2, 0, 0]);
  mesh(g.bung, mSteel, lidG, [-0.12, 0.02, 0.1]);
  const ribTop = mesh(g.rib, mSteel, wob, [0, 0.275, 0], [Math.PI / 2, 0, 0]);
  mesh(g.rib, mSteel, wob, [0, Y0 + 0.012, 0], [Math.PI / 2, 0, 0]);
  // labios de la ranura
  mesh(g.slitLip, mSteel, wob, [0, SL1, 0], [Math.PI / 2, 0, -GAP / 2 - 0.075]).userData.outlineThickness = 0.008;
  mesh(g.slitLip, mSteel, wob, [0, SL0, 0], [Math.PI / 2, 0, -GAP / 2 - 0.075]).userData.outlineThickness = 0.008;
  const rivA = mesh(g.rivA, mSteel, wob), rivB = mesh(g.rivB, mSteel, wob), rivC = mesh(g.rivC, mSteel, wob);
  for (const r of [rivA, rivB, rivC]) r.userData.outlineThickness = 0.006;
  // agujeros de bala (estado 2)
  const holes = group(wob);
  {
    const discs = [], pets = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (const [a, y] of [[-1.1, 0.3], [-0.55, 0.19], [0.5, 0.28], [-1.6, 0.0]]) {
      q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
      m4.compose(new THREE.Vector3(Math.cos(a) * (R0 + 0.002), y, Math.sin(a) * (R0 + 0.002)), q, new THREE.Vector3(1, 1, 1));
      discs.push(g.hole.clone().applyMatrix4(m4)); pets.push(g.petals.clone().applyMatrix4(m4));
    }
    mesh(merge(discs), mHole, holes).userData.noOutline = true;
    mesh(merge(pets), mSteel, holes).userData.outlineThickness = 0.005;
  }
  holes.visible = false;

  const texes = [drumTexture(0), drumTexture(1), drumTexture(2)];
  let stage = 0;
  z.setArmor({
    object: armorG,
    setStage(n) {
      if (n === stage) return;
      stage = n;
      const s = g.stages[n];
      swapGeo(upper, s.upper); swapGeo(lower, s.lower); swapGeo(band, s.band);
      mDrum.map = texes[n]; mDrum.needsUpdate = true;
      rivA.visible = n < 1; rivB.visible = n < 2;
      holes.visible = n >= 2;
      lidG.rotation.set(n >= 2 ? 0.18 : 0, 0, n >= 2 ? -0.12 : n * 0.04);
      lidG.position.y = Y1 + (n >= 2 ? 0.02 : 0);
      ribTop.position.y = n >= 2 ? 0.22 : 0.275; ribTop.rotation.y = n >= 2 ? 0.12 : 0;
      armorG.rotation.set(n * 0.05, 0, 0.06 + n * 0.05);
    },
  });

  // el bidón retumba al pisar (vibra con retraso)
  let v = 0, x = 0, last = 0;
  z.onUpdate((dt, p) => {
    const tgt = p.hipsY * 4 + p.headZ;
    const acc = (tgt - last) / Math.max(dt, 1e-3); last = tgt;
    v += (-x * 220 - v * 10 - acc * 0.5) * dt; x += v * dt; x = Math.max(-0.12, Math.min(0.12, x));
    wob.rotation.z = x; wob.position.y = -Math.abs(x) * 0.1;
  });
  return z.finish();
}

// Zombi Granadero: corpulento, embutido en un traje antibombas acolchado con peto, collarín y bandolera
// de granadas; casco blindado con visor (la armadura: setArmorStage = abolladuras y visor agrietado;
// detach('armor') suelta el casco). Corre muy rápido, encorvado y con los brazos hacia atrás.
import * as THREE from 'three';
import { toon, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, dentGeometry, swapGeo, rng } from './_base.js';

const HR = 0.31, GAPL = 2.0, GAP0 = Math.PI + 0.3 - 1.0, T0 = Math.PI * 0.32, T1 = Math.PI * 0.66, TB = Math.PI * 0.8;
let G = null;
function geos() {
  if (G) return G;
  const sp = (ps, pl, ts, tl) => new THREE.SphereGeometry(HR, 26, 16, ps, pl, ts, tl);
  // casco: todo menos la ventana del visor
  const shell = merge([sp(GAP0 + GAPL, Math.PI * 2 - GAPL, 0, TB), sp(GAP0, GAPL, 0, T0), sp(GAP0, GAPL, T1, TB - T1)]);
  shell.computeVertexNormals();
  const dents = [
    [{ at: [0.05, 0.26, -0.16], r: 0.07, depth: 0.02 }],
    [{ at: [0.05, 0.26, -0.16], r: 0.09, depth: 0.045 }, { at: [-0.15, 0.2, -0.2], r: 0.08, depth: 0.04 }, { at: [0.1, 0.28, 0.1], r: 0.07, depth: 0.03 }],
    [{ at: [0.05, 0.26, -0.16], r: 0.11, depth: 0.075 }, { at: [-0.15, 0.2, -0.2], r: 0.1, depth: 0.065 }, { at: [0.1, 0.28, 0.1], r: 0.09, depth: 0.06 },
      { at: [-0.05, 0.31, 0.0], r: 0.09, depth: 0.06 }, { at: [0.18, -0.15, -0.18], r: 0.07, depth: 0.05 }],
  ];
  G = { shells: dents.map((d) => dentGeometry(shell, d)) };
  G.glass = sp(GAP0, GAPL, T0, T1 - T0);
  // marco del visor: arcos superior/inferior y laterales
  const yT = HR * Math.cos(T0), rT = HR * Math.sin(T0), yB = HR * Math.cos(T1), rB = HR * Math.sin(T1);
  const eT = Math.PI / 2 - T0, eB = Math.PI / 2 - T1;
  const parts = [
    xform(new THREE.TorusGeometry(rT + 0.006, 0.018, 6, 20, GAPL), [0, yT, 0], [Math.PI / 2, 0, -GAPL / 2 - 0.3]),
    xform(new THREE.TorusGeometry(rB + 0.006, 0.018, 6, 20, GAPL), [0, yB, 0], [Math.PI / 2, 0, -GAPL / 2 - 0.3]),
  ];
  for (const az of [-GAPL / 2 - 0.3, GAPL / 2 - 0.3]) parts.push(xform(new THREE.TorusGeometry(HR + 0.006, 0.018, 6, 12, eT - eB), [0, 0, 0], [0, -az, eB]));
  G.frame = merge(parts);
  return G;
}
function glassTex(stage) {
  return paintedTexture('zEodGlass' + stage, 256, (g, S) => {
    const R = rng(12 + stage);
    g.clearRect(0, 0, S, S);
    g.fillStyle = 'rgba(120,170,220,0.2)'; g.fillRect(0, 0, S, S);
    const gr = g.createLinearGradient(0, 0, S, S * 0.6);
    gr.addColorStop(0.25, 'rgba(255,255,255,0)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.42, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    const web = (cx, cy, rr, n) => {
      g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 3;
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + R() * 0.4; let x = cx, y = cy; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += Math.cos(a + (R() - 0.5) * 0.7) * rr / 4; y += Math.sin(a + (R() - 0.5) * 0.7) * rr / 4; g.lineTo(x, y); } g.stroke(); }
      g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= n; i++) { const a = (i / n) * 6.28; g.lineTo(cx + Math.cos(a) * rr * 0.45, cy + Math.sin(a) * rr * 0.45); } g.stroke();
    };
    if (stage >= 1) web(S * 0.62, S * 0.45, 110, 9);
    if (stage >= 2) {
      web(S * 0.3, S * 0.6, 90, 8);
      g.globalCompositeOperation = 'destination-out';
      g.beginPath(); for (let a = 0; a < 6.28; a += 0.5) g.lineTo(S * 0.62 + Math.cos(a) * 26 * (0.7 + R() * 0.5), S * 0.45 + Math.sin(a) * 26 * (0.7 + R() * 0.5)); g.fill();
      g.globalCompositeOperation = 'source-over';
    }
  });
}
function padTex() {
  return paintedTexture('zEodPad', 256, (g, S) => {
    const R = rng(3);
    g.fillStyle = '#5d6a7b'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 800; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '20,25,35' : '220,230,240'},${0.1 * R()})`; g.fillRect(R() * S, R() * S, 3, 2); }
    // acolchado en rombos
    g.strokeStyle = 'rgba(25,30,40,0.55)'; g.lineWidth = 4;
    for (let i = -S; i < S * 2; i += 48) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + S, S); g.stroke(); g.beginPath(); g.moveTo(i, S); g.lineTo(i + S, 0); g.stroke(); }
    // franja de peligro
    g.fillStyle = '#e8b93a'; g.fillRect(0, 0, S, 44);
    g.fillStyle = '#1f1a18'; for (let x = -30; x < S + 30; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 16, 0); g.lineTo(x + 2, 44); g.lineTo(x - 14, 44); g.fill(); }
    g.fillStyle = '#f0e6c8'; g.font = 'bold 46px sans-serif'; g.textAlign = 'center'; g.fillText('EOD', S / 2, 130);
    for (let i = 0; i < 6; i++) { const x = R() * S, y = R() * S, r = 20 + R() * 30; const gg = g.createRadialGradient(x, y, 0, x, y, r); gg.addColorStop(0, 'rgba(50,40,30,0.35)'); gg.addColorStop(1, 'rgba(50,40,30,0)'); g.fillStyle = gg; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  });
}

export function build(opts = {}) {
  const runPose = (dt, S, B) => {
    const p = B.base();
    S.walkPh = (S.walkPh + dt / 0.44) % 1;
    const w = S.walkPh * Math.PI * 2, s = Math.sin(w);
    p.spineZ = -0.55 + 0.05 * Math.sin(2 * w); p.chestZ = -0.12; p.spineY = -0.12 * s;
    p.headZ = 0.72 + 0.05 * Math.sin(2 * w - 0.5); p.jaw = 0.35 + 0.15 * Math.sin(2 * w);
    p.lHip = 0.75 * s + 0.15; p.lKnee = -Math.max(0, Math.sin(w + 1)) * 1.25 - 0.15; p.lFoot = -(p.lHip + p.lKnee) * 0.6;
    p.rHip = -0.75 * s + 0.15; p.rKnee = -Math.max(0, Math.sin(w + Math.PI + 1)) * 1.25 - 0.15; p.rFoot = -(p.rHip + p.rKnee) * 0.6;
    p.hipsY = -0.05 + 0.04 * Math.abs(Math.cos(w)); p.fallX = 0.05 * s;
    // brazos estirados hacia atrás, como un avión de juguete
    p.lShZ = -1.0 + 0.1 * s; p.lShY = 0.25; p.lShX = 0.25; p.lElb = 0.05; p.lWr = 0.6;
    p.rShZ = -1.0 - 0.1 * s; p.rShY = -0.25; p.rShX = 0.25; p.rElb = 0.05; p.rWr = 0.6;
    return p;
  };
  const z = createZombie({
    seed: 8, hair: false, bandaid: false, stubble: true, hunch: 1.2, gait: 'heavy', walkPeriod: 1.3, bodyWidth: 1.32, faceTurn: 0.3,
    browSlant: [-0.3, 0.5], smallLid: 0.35, eyePush: 0.025, armPose: [1.5, 1.4], bareShin: false,
    uniform: ['#5a6676', '#525d6c', '#636f80', '#4a5462'], pants: '#4f5866',
    actions: { walk: { pose: runPose } },
    ...opts,
  });
  const g = geos();
  const { skull, chest, arms, legs, rig } = z;
  const mPad = toon(0xffffff, { map: padTex(), rim: 0xcfe0ff, rimStrength: 0.3 });
  const mSlate = toon(0x55606f, { rim: 0xcfe0ff, rimStrength: 0.35 });
  const mBlack = toon(0x1c1d22, { rimStrength: 0.25 });
  const mGren = toon(0x55604a, { rimStrength: 0.35 });
  const mMetal = toon(0xb8bec2, { rim: 0xffffff, rimStrength: 0.5 });

  // traje acolchado: collarín, peto, hombreras, piernas gruesas
  mesh(new THREE.TorusGeometry(0.12, 0.06, 10, 24), mSlate, chest, [0.03, 0.09, 0], [Math.PI / 2, 0.2, 0], [1, 1.1, 1.2]);
  mesh(roundedBox(0.1, 0.3, 0.36, 0.045, 3), mPad, chest, [0.17, -0.1, 0], [0, 0, -0.08]).userData.outlineThickness = 0.01;
  for (const sd of ['L', 'R']) {
    mesh(new THREE.SphereGeometry(0.11, 16, 12), mSlate, arms[sd].sh, [0, -0.01, 0], null, [1, 0.85, 1]);
    legs[sd].leg.scale.set(1.25, 1, 1.25);
    arms[sd].sh.scale.set(1.15, 1, 1.15);
  }
  // bandolera con granadas
  const strap = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.0, 0.1, -0.2], [0.2, 0.0, -0.12], [0.25, -0.12, 0.05], [0.12, -0.25, 0.2]].map((p) => new THREE.Vector3(...p))), 16, 0.016, 5);
  mesh(strap, toon(0x3e2f24), chest);
  const gren = [];
  for (const [x, y, zz] of [[0.235, -0.01, -0.09], [0.255, -0.1, -0.0], [0.23, -0.19, 0.1]]) {
    gren.push(xform(new THREE.SphereGeometry(1, 12, 10), [x + 0.02, y - 0.02, zz], null, [0.035, 0.045, 0.035]));
    gren.push(xform(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 8), [x + 0.02, y + 0.03, zz]));
  }
  mesh(merge(gren), mGren, chest).userData.outlineThickness = 0.006;
  mesh(merge([[0.235, -0.01, -0.09], [0.255, -0.1, -0.0], [0.23, -0.19, 0.1]].map(([x, y, zz]) => xform(new THREE.TorusGeometry(0.012, 0.003, 4, 10), [x + 0.035, y + 0.045, zz], [0, Math.PI / 2, 0]))), mMetal, chest).userData.noOutline = true;

  // casco antibombas con visor (armadura)
  const armorG = group(skull, [0.0, 0.02, 0]);
  const shell = mesh(g.shells[0], mSlate, armorG, null, null, [1, 1.02, 1]);
  shell.userData.outlineThickness = 0.014;
  const glassMats = [0, 1, 2].map(glassTex);
  const mGlass = toon(0xffffff, { map: glassMats[0], transparent: true, rim: 0xffffff, rimStrength: 0.7 });
  mGlass.depthWrite = false; mGlass.side = THREE.DoubleSide;
  const glass = mesh(g.glass, mGlass, armorG, null, null, [1, 1.02, 1]);
  glass.userData.noOutline = true; glass.renderOrder = 2;
  mesh(g.frame, mBlack, armorG, null, null, [1, 1.02, 1]).userData.outlineThickness = 0.006;
  // ventilador trasero y luz en la coronilla
  mesh(roundedBox(0.08, 0.12, 0.14, 0.03, 2), mBlack, armorG, [-0.3, 0.02, 0]);
  const lamp = mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.04, 12), mMetal, armorG, [0.02, 0.315, 0]);
  const bulb = mesh(new THREE.SphereGeometry(0.026, 10, 8), toon(0xffc94a, { emissive: 0xffa020, emissiveIntensity: 0.6 }), lamp, [0, 0.025, 0]);
  bulb.userData.noOutline = true;

  let stage = 0;
  z.setArmor({
    object: armorG,
    setStage(n) {
      stage = n;
      swapGeo(shell, g.shells[n]);
      mGlass.map = glassMats[n]; mGlass.needsUpdate = true;
      bulb.visible = n < 2;
      armorG.rotation.set(n * 0.06, 0, n * 0.07);
    },
  });
  z.onUpdate((dt, p, S) => {
    // la luz parpadea
    bulb.material.emissiveIntensity = 0.3 + 0.5 * (Math.sin(S.time * 9) > 0 ? 1 : 0);
  });
  return z.finish();
}

// Trineo de Asalto: trineo militar (~1.6 de largo) con patines de acero de puntera enroscada, casco de
// madera pintado de verde oliva con estrella y "Z-3", caja de munición atada, faro y banderín hecho jirones.
// Dentro van tres zombis apretujados: el de delante lleva las riendas con cara de pánico, el del medio va
// aplastado entre los dos y el de atrás se sujeta el gorro con una mano y hace el saludo militar con la otra.
//  · walk: se desliza sin pasos, con vibración, cabezas rebotando y nieve que salta de los patines.
//  · eat: frenazo; el de delante muerde y los otros empujan.  · idle: parado, miran alrededor.
//  · hurt: sacudida.  · die (~1.3 s): vuelca de lado y los tres caen fuera.
//  · detach('head'|'arm'): del zombi de delante.
import * as THREE from 'three';
import { toon, glow, outline, shadows, paintedTexture, roundedBox } from '../../core/toon.js';
import { mesh, group, merge, xform, smooth, rng } from './_base.js';
import { tube, sparks, miniZombie, miniMats, poseMini, lerp } from './_extra.js';

const DIE = 1.3;

function hullTex() {
  return paintedTexture('zSledHull', 256, (g, S) => {
    const R = rng(91);
    g.fillStyle = '#5f6b3c'; g.fillRect(0, 0, S, S);
    // tablones
    g.strokeStyle = 'rgba(30,30,15,0.55)'; g.lineWidth = 3;
    for (let y = S / 6; y < S; y += S / 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); }
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '25,25,10' : '230,230,200'},${0.08 * R()})`; g.fillRect(R() * S, R() * S, 4, 1); }
    // pintura saltada → madera
    for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(140,100,60,0.7)'; const x = R() * S, y = R() * S; g.beginPath(); g.ellipse(x, y, 6 + R() * 14, 3 + R() * 5, 0, 0, 7); g.fill(); }
    // estarcido
    g.fillStyle = '#e8e0c0'; g.font = 'bold 48px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('Z-3', S * 0.33, S * 0.5);
    const star = (cx, cy, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fill(); };
    g.fillStyle = '#e8e0c0'; star(S * 0.7, S * 0.5, 34); g.fillStyle = '#b8392c'; star(S * 0.7, S * 0.5, 22);
    // barro y nieve abajo
    const gr = g.createLinearGradient(0, S * 0.7, 0, S); gr.addColorStop(0, 'rgba(240,250,255,0)'); gr.addColorStop(1, 'rgba(240,250,255,0.7)');
    g.fillStyle = gr; g.fillRect(0, S * 0.7, S, S * 0.3);
  });
}
function flagTex() {
  return paintedTexture('zSledFlag', 128, (g, S) => {
    g.clearRect(0, 0, S, S);
    g.fillStyle = '#b8392c';
    g.beginPath(); g.moveTo(0, 8); g.lineTo(S, 20); g.lineTo(S - 20, 50); g.lineTo(S, 70); g.lineTo(S * 0.6, 90); g.lineTo(S * 0.3, 80); g.lineTo(0, 100); g.closePath(); g.fill();
    g.fillStyle = '#f0e4c2'; g.beginPath(); g.arc(S * 0.4, 52, 18, 0, 7); g.fill();
    g.fillStyle = '#1a1012'; g.beginPath(); g.arc(S * 0.35, 50, 5, 0, 7); g.arc(S * 0.47, 50, 4, 0, 7); g.fill();
  });
}

export function build() {
  const root = new THREE.Group();
  const sled = group(root);           // vuelco y sacudida
  const ride = group(sled);           // vibración
  // ---------- materiales
  const M = miniMats({ skin: '#8eb59e', uniform: ['#dfe4e6', '#b9c3c9', '#eef1f2', '#9eabb3'], pants: '#4e5e74', seed: 93 });
  const mHull = toon(0xffffff, { map: hullTex(), rim: 0xe8f0c0, rimStrength: 0.25 });
  const mWood = toon(0x7a5434, { rimStrength: 0.25 });
  const mSteel = toon(0x9aa3a8, { rim: 0xffffff, rimStrength: 0.5 });
  const mDark = toon(0x2e2c28, { rimStrength: 0.3 });
  const mRope = toon(0xc9a86a);
  const mCrate = toon(0x6b7a3a, { rimStrength: 0.3 });
  const mFlag = toon(0xffffff, { map: flagTex(), transparent: true, side: THREE.DoubleSide }); mFlag.alphaTest = 0.4;
  const knit = (k, c1, c2) => paintedTexture('zSledKnit' + k, 64, (g, S) => { g.fillStyle = c1; g.fillRect(0, 0, S, S); g.fillStyle = c2; g.fillRect(0, S * 0.55, S, S * 0.12); g.fillRect(0, S * 0.78, S, S * 0.08); g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 2; for (let x = 0; x < S; x += 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, S); g.stroke(); } }, { repeat: true });
  const mHatB = toon(0xffffff, { map: knit('B', '#d23a32', '#f1e9d6'), rimStrength: 0.25 });
  const mHatC = toon(0xffffff, { map: knit('C', '#2e5f9a', '#e8c23a'), rimStrength: 0.25 });

  // ---------- trineo
  // casco: bañera de madera con borde redondeado
  mesh(roundedBox(1.22, 0.22, 0.56, 0.08, 3), mHull, ride, [-0.05, 0.23, 0]).userData.outlineThickness = 0.013;
  mesh(merge([xform(roundedBox(1.24, 0.045, 0.06, 0.02, 2), [-0.05, 0.345, 0.27]), xform(roundedBox(1.24, 0.045, 0.06, 0.02, 2), [-0.05, 0.345, -0.27]),
    xform(roundedBox(0.06, 0.045, 0.6, 0.02, 2), [0.56, 0.345, 0]), xform(roundedBox(0.06, 0.045, 0.6, 0.02, 2), [-0.66, 0.345, 0])]), mWood, ride).userData.outlineThickness = 0.009;
  // patines con puntera enroscada + montantes
  const runners = [], struts = [];
  for (const sz of [-1, 1]) {
    runners.push(tube([[-0.78, 0.035, sz * 0.25], [-0.2, 0.025, sz * 0.25], [0.45, 0.025, sz * 0.25], [0.72, 0.06, sz * 0.25], [0.84, 0.2, sz * 0.25], [0.8, 0.33, sz * 0.25], [0.7, 0.33, sz * 0.25], [0.68, 0.25, sz * 0.25]], 0.02, 30, 6));
    for (const x of [-0.55, -0.1, 0.35]) struts.push(xform(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 6), [x, 0.08, sz * 0.25]));
  }
  mesh(merge(runners), mSteel, ride).userData.outlineThickness = 0.008;
  mesh(merge(struts), mDark, ride).userData.outlineThickness = 0.005;
  // asa de empuje atrás y faro delante
  mesh(tube([[-0.68, 0.34, -0.24], [-0.82, 0.55, -0.22], [-0.84, 0.58, 0], [-0.82, 0.55, 0.22], [-0.68, 0.34, 0.24]], 0.016, 16, 6), mDark, ride).userData.outlineThickness = 0.006;
  mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.06, 12), mSteel, ride, [0.6, 0.4, -0.18], [0, 0, -Math.PI / 2]);
  mesh(new THREE.CircleGeometry(0.045, 12), glow(0xfff0b0, 1.6), ride, [0.632, 0.4, -0.18], [0, Math.PI / 2, 0]);
  // caja de munición atada a la parte trasera (lado cámara) + cuerdas
  mesh(roundedBox(0.22, 0.14, 0.12, 0.02, 2), mCrate, ride, [-0.5, 0.3, -0.33], [0, 0.1, 0.05]).userData.outlineThickness = 0.008;
  // riendas: del enrosque delantero a las manos del de delante
  const reins = mesh(tube([[0.72, 0.3, -0.24], [0.55, 0.42, -0.14], [0.4, 0.5, -0.08]], 0.008, 8, 4), mRope, ride);
  reins.userData.outlineThickness = 0.004;
  // banderín
  const flagPole = group(ride, [-0.78, 0.55, 0.22]);
  mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 5), mDark, flagPole, [0, 0.25, 0]);
  const flag = group(flagPole, [0, 0.43, 0]);
  const flagGeo = new THREE.PlaneGeometry(0.24, 0.16, 6, 1); flagGeo.translate(-0.12, 0, 0);
  const flagM = mesh(flagGeo, mFlag, flag); flagM.userData.noOutline = true;
  const flagBase = flagGeo.attributes.position.array.slice();

  // ---------- los tres zombis
  const crew = [
    miniZombie(ride, { mats: M, pos: [0.3, -0.04, 0], scale: 1.12, legs: false, hat: 'beanie', hatMat: mHatB, seed: 5, browSlant: [0.7, -0.1] }),
    miniZombie(ride, { mats: M, pos: [-0.02, -0.05, 0], scale: 1.05, legs: false, hat: 'helmet', seed: 9, browSlant: [-0.3, 0.5], eyeBig: 0.075 }),
    miniZombie(ride, { mats: M, pos: [-0.36, -0.03, 0], scale: 1.1, legs: false, hat: 'beanie', hatMat: mHatC, seed: 13, browSlant: [0.3, -0.5] }),
  ];
  crew[1].root.scale.set(1.05, 1.0, 0.82); // aplastado entre los otros dos
  const lead = crew[0];

  const snow = sparks(root, 10, 0xcfe2f0, 0.78, new THREE.IcosahedronGeometry(1, 1), { additive: false, opacity: 0.85 });

  // ---------- estado
  const S = { action: 'walk', at: 0, time: 0, hurtT: 9, from: null, blend: 1, detHead: false, detArm: false };
  const poses = [{}, {}, {}];
  function crewPose(a, t, at) {
    const out = [];
    const bump = Math.sin(t * 31) * 0.5 + Math.sin(t * 19) * 0.5; // vibración de los patines
    for (let i = 0; i < 3; i++) {
      const ph = t * 2.2 - i * 0.5;
      const p = { spineZ: -0.1, headZ: 0.25, headY: 0.35, jaw: 0.2, lSh: 0.6, rSh: 0.6, lElb: 0.6, rElb: 0.6, hipsY: 0 };
      if (a === 'walk') {
        p.y = 0.012 * bump * (1 - i * 0.15); p.headZ = 0.25 + 0.08 * Math.sin(ph * 3 + bump); p.headX = 0.06 * Math.sin(ph);
        p.jaw = 0.25 + 0.15 * Math.abs(bump);
      } else if (a === 'idle') {
        p.headY = 0.35 + 0.6 * Math.sin(t * 0.8 + i * 2); p.headX = 0.1 * Math.sin(t * 1.3 + i); p.jaw = 0.15 + 0.05 * Math.sin(t * 2 + i);
      } else if (a === 'eat') {
        const e = (t / 0.62 + i * 0.2) % 1, k = e < 0.45 ? -Math.sin(e / 0.45 * Math.PI / 2) : e < 0.6 ? lerp(-1, 1.1, (e - 0.45) / 0.15) : lerp(1.1, 0, (e - 0.6) / 0.4);
        p.spineZ = -0.15 - 0.2 * k; p.headZ = 0.3 - 0.3 * k; p.jaw = i === 0 ? 0.4 - 0.35 * Math.max(0, k) : 0.3;
      }
      out.push(p);
    }
    // papeles: riendas / empujón / saludo
    const [f, m, b] = out;
    f.lSh = 1.25; f.rSh = 1.2; f.lElb = 0.6; f.rElb = 0.6; f.lShY = -0.3; f.rShY = 0.3; f.wide = 1.25; f.jaw += 0.2; // pánico
    if (a === 'walk') { f.lSh += 0.08 * Math.sin(t * 7); f.rSh += 0.08 * Math.sin(t * 7 + 1); }
    m.lSh = 1.35; m.rSh = 1.35; m.lElb = 1.0; m.rElb = 1.0; m.lShY = 0.6; m.rShY = -0.6; m.spineZ -= 0.15; m.headZ -= 0.05; // abraza al de delante
    b.lSh = 2.7; b.lShX = -0.5; b.lElb = 1.2 + 0.08 * Math.sin(t * 9); b.lShY = 0.4; // saludo militar muy serio (lado cámara)
    b.rSh = 2.6; b.rElb = 1.9; b.rShY = -0.3; // se sujeta el casco
    if (a === 'eat') { m.lSh = 1.5; m.rSh = 1.5; m.lElb = 0.2; m.rElb = 0.2; b.lSh = 1.5; b.lElb = 0.3; }
    // muerte: vuelco, salen despedidos y quedan tirados
    if (a === 'die') {
      const air = smooth(0.25, 0.55, at), land = smooth(0.75, 0.95, at);
      out.forEach((p, i) => {
        p.lSh = lerp(p.lSh, 2.8 - i * 0.3, air) * (1 - land) + 0.3 * land; p.rSh = lerp(p.rSh, 2.6, air) * (1 - land) + 0.5 * land;
        p.lElb = 0.2; p.rElb = 0.3; p.jaw = 0.5 * air + 0.3 * land; p.wide = 1 + 0.4 * air * (1 - land);
        p.spineZ = -0.1 + 0.5 * air - 0.2 * land; p.headZ = 0.3 + 0.4 * land; p.headY = 0.6;
        p.dead = smooth(0.9, 1.0, at);
      });
    }
    return out;
  }

  let lastA = null;
  function update(dt) {
    S.time += dt; S.at += dt; S.hurtT += dt;
    const t = S.time, a = S.action, at = S.at;
    if (a !== lastA) { lastA = a; if (a !== 'die') { sled.rotation.set(0, 0, 0); sled.position.set(0, 0, 0); crew.forEach((c, i) => { c.root.position.set([0.3, -0.02, -0.36][i], -0.04, 0); c.root.rotation.set(0, 0, 0); }); } }
    const ps = crewPose(a, t, at);
    // respingo de dolor aditivo
    if (S.hurtT < 0.32 && a !== 'die') {
      const h = Math.sin(Math.min(1, S.hurtT / 0.32 * 2.2) * Math.PI) * (1 - S.hurtT / 0.32 * 0.4);
      ps.forEach((p) => { p.spineZ += 0.3 * h; p.headZ += 0.3 * h; p.jaw += 0.3 * h; p.wide = (p.wide || 1) + 0.3 * h; });
      sled.rotation.x = 0.05 * Math.sin(S.hurtT * 60) * (1 - S.hurtT / 0.32);
    }
    // mezcla
    if (S.from && S.blend < 0.22) { S.blend += dt; const k = smooth(0, 1, S.blend / 0.22); ps.forEach((p, i) => { for (const key in p) p[key] = lerp(S.from[i][key] ?? p[key], p[key], k); }); }
    ps.forEach((p, i) => { poses[i] = p; poseMini(crew[i], p, t); });
    // vibración del trineo
    const moving = a === 'walk';
    const amp = moving ? 0.012 : a === 'eat' ? 0.006 : 0.002;
    ride.position.set(0, Math.abs(Math.sin(t * 29)) * amp, 0);
    ride.rotation.set(Math.sin(t * 23) * amp * 0.8, 0, Math.sin(t * 37) * amp * 0.6 + (a === 'eat' ? -0.04 : 0));
    // banderín ondeando
    const fp = flagGeo.attributes.position;
    for (let i = 0; i < fp.count; i++) { const x = flagBase[i * 3]; fp.setZ(i, Math.sin(x * 25 - t * (moving ? 18 : 6)) * 0.03 * (-x / 0.24)); }
    fp.needsUpdate = true;
    flag.rotation.y = moving ? 0.1 : 0.6;
    // nieve de los patines
    for (let i = 0; i < 10; i++) {
      if (!moving) { snow.hide(i); continue; }
      const k = ((t * 2.4) + i / 10) % 1, side = i % 2 ? 1 : -1;
      snow.set(i, -0.75 - 0.5 * k, 0.03 + 0.3 * k - 0.4 * k * k, side * (0.25 + 0.15 * k), 0.03 + 0.05 * Math.sin(k * Math.PI));
    }
    if (a === 'die') {
      const tip = smooth(0.0, 0.45, at), b = at > 0.45 ? Math.exp(-(at - 0.45) * 8) * Math.sin((at - 0.45) * 25) * 0.08 : 0;
      sled.rotation.x = -1.45 * tip + b; // vuelca hacia la cámara
      sled.position.z = -0.25 * tip; sled.position.y = 0.05 * Math.sin(tip * Math.PI);
      crew.forEach((c, i) => {
        const air = smooth(0.2 + i * 0.05, 0.7 + i * 0.05, at);
        const hop = Math.sin(air * Math.PI) * 0.35;
        c.root.position.set([0.3, -0.02, -0.36][i] + 0.1 * air * (i - 1), -0.04 + hop + 0.35 * air, -0.45 * air);
        c.root.rotation.set(1.45 * air - 0.2 * air, 0, 0.3 * (i - 1) * air);
      });
    }
  }

  const inst = {
    root,
    muzzle: lead.skull,
    update(dt) { update(dt); },
    play(a) {
      if (a === 'hurt') { S.hurtT = 0; return 0.32; }
      S.from = poses.map((p) => Object.assign({}, p)); S.blend = 0;
      S.action = a; S.at = 0;
      if (a === 'die') return DIE;
      return 0;
    },
    detach(part) {
      if (part === 'head' && !S.detHead) { S.detHead = true; lead.neckStump.visible = true; return lead.headPivot; }
      if (part === 'arm' && !S.detArm) { S.detArm = true; lead.armStump.visible = true; return lead.arms.L.fore; }
      return null;
    },
  };
  outline(root); shadows(root);
  snow.mesh.castShadow = false;
  update(0);
  return inst;
}

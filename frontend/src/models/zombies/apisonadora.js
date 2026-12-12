// Zombi Apisonadora: un zombi conductor con gorra de faena y gafas de soldador, sentado a los mandos de una
// aplanadora militar oxidada (~1.6 de largo): rodillo delantero remachado, ruedas traseras de tractor,
// boca de tiburón pintada en el morro, faro roto colgando, bidón atado y chimenea que escupe humo.
//  · walk / eat: avanza con el rodillo girando, la máquina traqueteando y bocanadas de humo.
//  · idle: motor al ralentí.  · hurt: respingo del conductor + sacudida de la máquina.
//  · die (~1.4 s): la máquina tiembla, echa humo negro y revienta: el capó y la chimenea salen volando,
//    las ruedas se escapan rodando, el conductor sale despedido y cae tieso sobre la chatarra chamuscada.
import * as THREE from 'three';
import { toon, glow, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, smooth, rng } from './_base.js';

const DIE = 1.4, BOOM = 0.55, SEAT_Y = 0.86, SEAT_X = -0.3, RR = 0.3;

function paintTex(key, base, opts = {}) {
  return paintedTexture('zRoller' + key, 256, (g, S) => {
    const R = rng(opts.seed || 3);
    g.fillStyle = base; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '30,30,20' : '240,240,210'},${0.08 * R()})`; g.fillRect(R() * S, R() * S, 3, 2); }
    // óxido
    for (let i = 0; i < (opts.rust ?? 10); i++) {
      const x = R() * S, y = R() * S, r = 10 + R() * 30;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(150,75,30,0.75)'); gr.addColorStop(0.6, 'rgba(120,60,25,0.35)'); gr.addColorStop(1, 'rgba(120,60,25,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // chorretones de óxido
    g.fillStyle = 'rgba(120,58,22,0.45)';
    for (let i = 0; i < 8; i++) { const x = R() * S, y = R() * S * 0.5; g.fillRect(x, y, 3 + R() * 3, 30 + R() * 60); }
    if (opts.rivets) {
      g.fillStyle = 'rgba(30,25,20,0.6)';
      for (let x = 10; x < S; x += 24) for (const y of opts.rivets) { g.beginPath(); g.arc(x, y * S, 4, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,200,0.4)'; g.beginPath(); g.arc(x - 1, y * S - 1, 2, 0, 7); g.fill(); g.fillStyle = 'rgba(30,25,20,0.6)'; }
    }
    if (opts.panel) { g.strokeStyle = 'rgba(25,25,20,0.6)'; g.lineWidth = 3; g.strokeRect(14, 14, S - 28, S - 28); }
    if (opts.hazard) {
      for (const y0 of [0, S - 26]) {
        g.save(); g.beginPath(); g.rect(0, y0, S, 26); g.clip();
        g.fillStyle = '#e2b437'; g.fillRect(0, y0, S, 26);
        g.fillStyle = '#1e1a16'; for (let x = -30; x < S + 30; x += 28) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x + 14, y0); g.lineTo(x + 40, y0 + 26); g.lineTo(x + 26, y0 + 26); g.fill(); }
        g.restore();
      }
    }
  }, { repeat: !!opts.repeat });
}
function sharkTex() {
  return paintedTexture('zRollerShark', 256, (g, S) => {
    g.clearRect(0, 0, S, S);
    // boca de tiburón pintada
    g.fillStyle = '#8a1e22';
    g.beginPath(); g.moveTo(10, S * 0.35); g.quadraticCurveTo(S / 2, S * 1.05, S - 10, S * 0.35); g.quadraticCurveTo(S / 2, S * 0.55, 10, S * 0.35); g.fill();
    g.fillStyle = '#f2ecd8';
    for (let i = 0; i < 9; i++) { const x = 22 + i * ((S - 44) / 8); const yTop = S * 0.35 + Math.sin((i / 8) * Math.PI) * S * 0.1; g.beginPath(); g.moveTo(x - 12, yTop); g.lineTo(x + 12, yTop); g.lineTo(x, yTop + 30); g.fill(); }
    for (let i = 0; i < 7; i++) { const x = 40 + i * ((S - 80) / 6); const yB = S * 0.35 + Math.sin(((i + 1) / 8) * Math.PI) * S * 0.33; g.beginPath(); g.moveTo(x - 10, yB); g.lineTo(x + 10, yB); g.lineTo(x, yB - 24); g.fill(); }
    g.strokeStyle = '#141010'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(10, S * 0.35); g.quadraticCurveTo(S / 2, S * 1.05, S - 10, S * 0.35); g.quadraticCurveTo(S / 2, S * 0.55, 10, S * 0.35); g.stroke();
    // ojo malvado
    for (const x of [S * 0.2, S * 0.8]) { g.fillStyle = '#f2ecd8'; g.beginPath(); g.ellipse(x, S * 0.17, 26, 18, 0, 0, 7); g.fill(); g.fillStyle = '#141010'; g.beginPath(); g.arc(x + 4, S * 0.19, 10, 0, 7); g.fill(); g.lineWidth = 5; g.beginPath(); g.moveTo(x - 30, S * 0.05); g.lineTo(x + 26, S * 0.13); g.stroke(); }
  });
}
function sideTex() {
  return paintedTexture('zRollerSide', 256, (g, S) => {
    g.clearRect(0, 0, S, S);
    g.fillStyle = 'rgba(235,225,190,0.92)';
    g.font = 'bold 64px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('APLASTA', S / 2, S * 0.32);
    g.font = 'bold 40px sans-serif'; g.fillText('Nº 13 - Z', S / 2, S * 0.62);
    g.fillStyle = 'rgba(235,225,190,0.92)'; g.fillRect(S * 0.12, S * 0.78, S * 0.76, 8);
    // marcas de "victorias": soldaditos tachados
    for (let i = 0; i < 5; i++) { const x = S * 0.18 + i * 40; g.fillRect(x, S * 0.84, 6, 26); g.fillRect(x - 9, S * 0.88, 24, 5); }
    g.strokeStyle = 'rgba(180,40,30,0.95)'; g.lineWidth = 5; g.beginPath(); g.moveTo(S * 0.12, S * 0.95); g.lineTo(S * 0.9, S * 0.83); g.stroke();
  });
}
function tireTex() {
  return paintedTexture('zTractorTire', 128, (g, S) => {
    g.fillStyle = '#2a2726'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#151313';
    for (let y = 0; y < S; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(S * 0.5, y + 8); g.lineTo(S, y); g.lineTo(S, y + 6); g.lineTo(S * 0.5, y + 14); g.lineTo(0, y + 6); g.fill(); }
  }, { repeat: true });
}

export function build(opts = {}) {
  const sitPose = (p, S) => {
    p.hipsY = SEAT_Y - 0.4; p.hipsX = SEAT_X; p.fallX = 0; p.pivX = 0;
    p.lHip = 1.45; p.rHip = 1.45; p.lKnee = -1.45; p.rKnee = -1.45; p.lFoot = 0.05; p.rFoot = 0.05; p.lHipX = 0.08; p.rHipX = -0.08;
  };
  const drivePose = (dt, S, B) => {
    const p = B.base(), t = S.time;
    sitPose(p, S);
    const jit = Math.sin(t * 31) * 0.5 + Math.sin(t * 23) * 0.5;
    p.spineZ = -0.12 + 0.02 * jit; p.chestZ = -0.05; p.spineY = 0.05 * Math.sin(t * 1.3);
    p.headZ = 0.22 + 0.04 * jit; p.headX = 0.08 * Math.sin(t * 1.7); p.jaw = 0.18 + 0.06 * Math.abs(jit); p.headY = 0.35;
    // al volante, girándolo a lo loco
    const steer = 0.25 * Math.sin(t * 2.2);
    p.lShZ = 1.05 + 0.15 * steer; p.rShZ = 1.05 - 0.15 * steer; p.lShY = -0.15; p.rShY = 0.15; p.lElb = 0.55; p.rElb = 0.55; p.lWr = -0.2; p.rWr = -0.2;
    st.steer = steer;
    return p;
  };
  const idlePose = (dt, S, B) => {
    const p = drivePose(dt, S, B), t = S.time;
    // con una mano al volante y la otra saludando con desgana
    p.lShZ = 2.4 + 0.15 * Math.sin(t * 5); p.lElb = 0.6; p.lShY = 0.3; p.lWr = 0.5 * Math.sin(t * 5);
    p.headY = 0.5; p.jaw = 0.25;
    return p;
  };
  const diePose = (dt, S, B) => {
    const p = B.base(), t = S.at;
    sitPose(p, S);
    const panic = smooth(0, 0.2, t) * (1 - smooth(BOOM, BOOM + 0.05, t));
    const air = smooth(BOOM, BOOM + 0.1, t);
    const land = smooth(1.05, 1.15, t);
    p.spineZ = -0.1 + 0.3 * panic + 0.35 * air - 0.1 * land + Math.sin(t * 40) * 0.05 * panic;
    p.headZ = 0.2 + 0.3 * panic + 0.2 * air - 0.6 * land; p.headX = 0.25 * Math.sin(t * 30) * panic; p.headY = 0.3;
    p.jaw = 0.2 + 0.5 * panic + 0.3 * air;
    p.lShZ = 1.0 + 1.8 * panic + 1.6 * air * (1 - land) + 0.4 * land; p.rShZ = 1.0 + 1.6 * panic + 1.8 * air * (1 - land) + 0.3 * land;
    p.lShY = 0.6 * air; p.rShY = -0.6 * air; p.lElb = 0.3; p.rElb = 0.3;
    p.lHip = 1.45 - 0.9 * air + 0.5 * land; p.rHip = 1.45 - 0.5 * air + 0.3 * land; p.lKnee = -1.45 + 1.0 * air - 0.3 * land; p.rKnee = -1.45 + 0.7 * air;
    p.dead = smooth(1.08, 1.15, t); p.tongue = smooth(1.1, 1.3, t);
    p.eyeOpen = 1;
    return p;
  };

  const st = { steer: 0, roll: 0, smoke: 0, boom: 0, black: 0 };
  const z = createZombie({
    seed: 21, hair: false, bandaid: true, stubble: true, mustache: true, hunch: 0.8, gait: 'drag', walkPeriod: 1.3, faceTurn: 0.4,
    armPose: [1.05, 1.05], browSlant: [0.5, -0.3], smallLid: 0.4, bareShin: false,
    uniform: ['#9a8656', '#857245', '#ab9767', '#726239'], pants: '#5f5338',
    actions: {
      walk: { pose: drivePose, blend: 0.2 },
      eat: { pose: drivePose, blend: 0.2 },
      idle: { pose: idlePose, blend: 0.25 },
      die: { dur: DIE, blend: 0.1, pose: diePose },
    },
    ...opts,
  });
  const { skull, rig, mats } = z;
  const root = rig.root;

  // gorra de faena con visera + gafas de soldador en la frente
  const mCap = toon(0x7d6c44, { rimStrength: 0.3 });
  mesh(merge([
    xform(new THREE.CylinderGeometry(0.2, 0.24, 0.14, 20), [0, 0.0, 0]),
    xform(new THREE.CylinderGeometry(0.21, 0.21, 0.03, 20), [0, 0.075, 0]),
    xform(new THREE.CylinderGeometry(0.16, 0.16, 0.016, 18, 1, false, -Math.PI / 2, Math.PI), [0.17, -0.065, 0], [0, 0, -0.18], [1.1, 1, 1.4]),
  ]), mCap, skull, [-0.01, 0.2, 0], [0, 0, 0.12]).userData.outlineThickness = 0.011;
  const mGog = toon(0x2c2a28, { rimStrength: 0.3 });
  const mGogLens = toon(0x3c8a6a, { rim: 0xffffff, rimStrength: 0.8, emissive: 0x103020, emissiveIntensity: 0.5 });
  const gog = group(skull, [0.2, 0.13, 0], [0, 0, -0.45]);
  mesh(merge([xform(new THREE.CylinderGeometry(0.045, 0.05, 0.04, 12), [0, 0, -0.06], [0, 0, Math.PI / 2]), xform(new THREE.CylinderGeometry(0.045, 0.05, 0.04, 12), [0, 0, 0.06], [0, 0, Math.PI / 2])]), mGog, gog);
  mesh(merge([xform(new THREE.CircleGeometry(0.036, 12), [0.021, 0, -0.06], [0, Math.PI / 2, 0]), xform(new THREE.CircleGeometry(0.036, 12), [0.021, 0, 0.06], [0, Math.PI / 2, 0])]), mGogLens, gog).userData.noOutline = true;

  // ---------------- la máquina
  const veh = group(root);
  const shake = group(veh);
  const mBody = toon(0xffffff, { map: paintTex('Body', '#5f6b3c', { panel: true, rivets: [0.08, 0.92], seed: 5 }), rim: 0xe8f0c0, rimStrength: 0.25 });
  const drumTex = paintTex('Drum', '#6a6f52', { rivets: [0.1, 0.9], hazard: true, repeat: true, seed: 9, rust: 14 });
  const mDrum = toon(0xffffff, { map: drumTex, rim: 0xffffff, rimStrength: 0.3 });
  const mDark = toon(0x2e2c28, { rimStrength: 0.3 });
  const mSteel = toon(0x8d9396, { rim: 0xffffff, rimStrength: 0.45 });
  const tt = tireTex(); tt.repeat.set(1, 3);
  const mTire = toon(0xffffff, { map: tt, rimStrength: 0.25 });
  const mHub = toon(0xc9a23a, { rimStrength: 0.35 });
  const mSeat = toon(0x6b3a2a, { rimStrength: 0.3 });
  const mLampGlass = toon(0xfff2b0, { emissive: 0xffd060, emissiveIntensity: 0.6 });
  const mJerry = toon(0xa83a2a, { rimStrength: 0.3 });
  const mShark = toon(0xffffff, { map: sharkTex(), transparent: true }); mShark.alphaTest = 0.4;
  const mSide = toon(0xffffff, { map: sideTex(), transparent: true }); mSide.alphaTest = 0.4;
  const vehMats = [mBody, mDrum, mDark, mSteel, mTire, mHub, mSeat, mJerry];
  const baseCols = vehMats.map((m) => m.color.clone());

  // rodillo delantero (remachado, con franjas de peligro en los bordes) + horquilla
  const rollerG = group(shake, [0.5, RR, 0]);
  const drum = group(rollerG);
  mesh(new THREE.CylinderGeometry(RR, RR, 0.84, 28), mDrum, drum, null, [Math.PI / 2, 0, 0]).userData.outlineThickness = 0.013;
  mesh(merge([xform(new THREE.CylinderGeometry(0.11, 0.11, 0.88, 14), [0, 0, 0], [Math.PI / 2, 0, 0]),
    ...[0, 1, 2, 3, 4, 5].map((i) => xform(roundedBox(0.03, 0.5, 0.02, 0.008, 1), [0, 0, 0.425], [0, 0, i * Math.PI / 6])),
    ...[0, 1, 2, 3, 4, 5].map((i) => xform(roundedBox(0.03, 0.5, 0.02, 0.008, 1), [0, 0, -0.425], [0, 0, i * Math.PI / 6]))]), mDark, drum);
  mesh(merge([
    xform(roundedBox(0.5, 0.07, 0.05, 0.02, 2), [-0.22, 0.2, 0.47], [0, 0, -0.55]), xform(roundedBox(0.5, 0.07, 0.05, 0.02, 2), [-0.22, 0.2, -0.47], [0, 0, -0.55]),
    xform(roundedBox(0.12, 0.08, 1.0, 0.025, 2), [-0.42, 0.35, 0]),
    xform(new THREE.CylinderGeometry(0.06, 0.06, 1.0, 12), [0, 0, 0], [Math.PI / 2, 0, 0]),
  ]), mSteel, rollerG).userData.outlineThickness = 0.009;

  // chasis + capó (sale volando) + decals
  const chassis = group(shake);
  mesh(roundedBox(0.92, 0.36, 0.6, 0.07, 3), mBody, chassis, [-0.28, 0.5, 0]).userData.outlineThickness = 0.013;
  const hood = group(chassis, [-0.02, 0.72, 0]);
  mesh(roundedBox(0.36, 0.14, 0.5, 0.05, 2), mBody, hood).userData.outlineThickness = 0.011;
  mesh(merge([...[0, 1, 2, 3].map((i) => xform(roundedBox(0.3, 0.012, 0.02, 0.005, 1), [0, 0.072, -0.15 + i * 0.1]))]), mDark, hood).userData.noOutline = true;
  mesh(new THREE.PlaneGeometry(0.5, 0.36), mShark, chassis, [0.185, 0.52, 0], [0, Math.PI / 2, 0]).userData.noOutline = true;
  mesh(new THREE.PlaneGeometry(0.36, 0.26), mSide, chassis, [-0.32, 0.52, -0.302], [0, Math.PI, 0]).userData.noOutline = true;
  // faros: uno bien, otro colgando del cable
  mesh(merge([xform(new THREE.CylinderGeometry(0.05, 0.055, 0.05, 14), [0.2, 0.74, 0.2], [0, 0, Math.PI / 2])]), mSteel, chassis);
  const lampHang = group(chassis, [0.19, 0.72, -0.2]);
  mesh(merge([xform(new THREE.CylinderGeometry(0.05, 0.055, 0.05, 14), [0.02, -0.1, 0], [0, 0, Math.PI / 2 + 0.9]), xform(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 4), [0, -0.04, 0])]), mSteel, lampHang);
  mesh(merge([xform(new THREE.CircleGeometry(0.042, 12), [0.226, 0.74, 0.2], [0, Math.PI / 2, 0])]), mLampGlass, chassis).userData.noOutline = true;
  // asiento con muelle, volante y columna
  mesh(merge([xform(roundedBox(0.26, 0.07, 0.3, 0.03, 2), [SEAT_X - 0.02, SEAT_Y - 0.06, 0]), xform(roundedBox(0.06, 0.26, 0.3, 0.03, 2), [SEAT_X - 0.15, SEAT_Y + 0.07, 0], [0, 0, 0.12])]), mSeat, chassis).userData.outlineThickness = 0.009;
  mesh(merge([xform(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 10), [SEAT_X, SEAT_Y - 0.15, 0]),
    xform(new THREE.CylinderGeometry(0.018, 0.018, 0.45, 8), [0.02, 0.85, 0], [0, 0, 0.55])]), mDark, chassis);
  const wheel = group(chassis, [-0.09, 1.04, 0], [0, 0, 0.75]);
  mesh(merge([xform(new THREE.TorusGeometry(0.11, 0.016, 6, 20), [0, 0, 0], [Math.PI / 2, 0, 0]), xform(roundedBox(0.2, 0.014, 0.022, 0.006, 1), [0, 0, 0]), xform(roundedBox(0.022, 0.014, 0.2, 0.006, 1), [0, 0, 0])]), mDark, wheel).userData.outlineThickness = 0.006;
  // bidón atado al lado cámara
  mesh(roundedBox(0.16, 0.2, 0.07, 0.025, 2), mJerry, chassis, [-0.6, 0.5, -0.33], [0, 0, 0.05]).userData.outlineThickness = 0.008;

  // chimenea (sale volando) con tapa que aletea
  const stack = group(chassis, [0.05, 0.78, 0.16]);
  mesh(merge([xform(new THREE.CylinderGeometry(0.035, 0.04, 0.42, 10), [0, 0.21, 0]), xform(new THREE.CylinderGeometry(0.048, 0.04, 0.05, 10), [0, 0.42, 0])]), mDark, stack).userData.outlineThickness = 0.008;
  const flap = group(stack, [-0.045, 0.445, 0]);
  mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 12), mSteel, flap, [0.045, 0, 0]).userData.outlineThickness = 0.005;

  // ruedas traseras de tractor + guardabarros
  const wheels = [];
  for (const sz of [-1, 1]) {
    const w = group(shake, [-0.5, 0.28, sz * 0.4]);
    const spin = group(w);
    mesh(new THREE.TorusGeometry(0.2, 0.085, 12, 24), mTire, spin, null, null, [1, 1, 1.25]).userData.outlineThickness = 0.011;
    mesh(merge([xform(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 16), [0, 0, 0], [Math.PI / 2, 0, 0]), xform(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 8), [0, 0, sz * 0.02], [Math.PI / 2, 0, 0])]), mHub, spin);
    wheels.push({ w, spin, sz, base: w.position.clone() });
  }
  mesh(merge([-1, 1].map((sz) => xform(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 18, 1, true, -Math.PI * 0.55, Math.PI * 0.75), [-0.5, 0.28, sz * 0.4], [Math.PI / 2, 0, 0]))), mBody, shake).material.side = THREE.DoubleSide;

  // humo del escape (4 bocanadas recicladas) y bola de fuego
  const puffs = [];
  for (let i = 0; i < 4; i++) {
    const m = toon(0x9a9a94, { transparent: true, opacity: 0.8, rimStrength: 0.4 });
    m.depthWrite = false;
    const pm = mesh(new THREE.IcosahedronGeometry(1, 2), m, veh);
    pm.userData.noOutline = true; pm.castShadow = false; pm.renderOrder = 2;
    puffs.push({ m: pm, mat: m, ph: i / 4 });
  }
  const fire = mesh(new THREE.IcosahedronGeometry(1, 2), glow(0xff9a30, 2.2, { transparent: true, opacity: 0.9, additive: true, depthWrite: false }), veh, [-0.1, 0.7, 0]);
  fire.userData.noOutline = true; fire.visible = false; fire.renderOrder = 3;

  const stackTop = new THREE.Vector3();
  let lastAction = null;
  z.onUpdate((dt, p, S) => {
    const a = S.action, t = S.time;
    const dying = a === 'die', at = S.at;
    if (a !== lastAction) {
      lastAction = a;
      if (!dying) { // reconstruir la máquina (menús)
        hood.position.set(-0.02, 0.72, 0); hood.rotation.set(0, 0, 0); stack.position.set(0.05, 0.78, 0.16); stack.rotation.set(0, 0, 0); stack.visible = true;
        wheels.forEach((o) => { o.w.position.copy(o.base); o.w.rotation.set(0, 0, 0); });
        chassis.position.set(0, 0, 0); chassis.rotation.set(0, 0, 0); rollerG.position.set(0.5, RR, 0); rollerG.rotation.set(0, 0, 0);
        vehMats.forEach((m, i) => m.color.copy(baseCols[i])); fire.visible = false;
      }
    }
    const moving = a === 'walk' || a === 'eat';
    // rodillo y ruedas giran al avanzar
    if (moving) st.roll -= dt * 1.1;
    drum.rotation.z = st.roll;
    wheels.forEach((o) => { if (!dying) o.spin.rotation.z = st.roll * (RR / 0.28); });
    // traqueteo del motor
    const amp = dying ? 0.012 + 0.03 * smooth(0, BOOM, at) * (at < BOOM ? 1 : 0) : moving ? 0.008 : 0.004;
    shake.position.set(Math.sin(t * 41) * amp * 0.5, Math.abs(Math.sin(t * 29)) * amp, 0);
    shake.rotation.set(Math.sin(t * 23) * amp * 0.6, 0, Math.sin(t * 37) * amp * 0.8);
    // hurt: sacudida de la máquina
    if (S.hurtT < 0.25 && !dying) shake.rotation.z += 0.04 * Math.sin(S.hurtT * 60) * (1 - S.hurtT / 0.25);
    // el volante sigue a las manos; tapa de la chimenea aletea
    wheel.rotation.set(st.steer * 2.5, 0, 0.75);
    flap.rotation.z = 0.25 + 0.4 * Math.abs(Math.sin(t * (moving ? 14 : 8)));
    // el faro roto se bambolea
    lampHang.rotation.set(0.3 * Math.sin(t * 4.1), 0, 0.25 * Math.sin(t * 5.3));
    // el conductor traquetea con la máquina
    rig.body.position.y += shake.position.y;

    // humo
    stack.updateMatrixWorld(true); root.updateMatrixWorld(true);
    stackTop.set(0, 0.46, 0); stack.localToWorld(stackTop); root.worldToLocal(stackTop);
    const per = dying ? 0.45 : moving ? 0.9 : 1.4;
    puffs.forEach((o, i) => {
      let k = ((t / per) + o.ph) % 1;
      const big = dying && at > BOOM;
      const base = big ? new THREE.Vector3(-0.2 + (i - 1.5) * 0.25, 0.6, (i % 2 - 0.5) * 0.4) : stackTop;
      if (big) k = Math.min(1, (at - BOOM) / 0.85 + i * 0.05);
      const s = big ? 0.15 + 0.45 * Math.sqrt(k) : 0.07 + 0.17 * k;
      o.m.position.set(base.x - (big ? 0 : 0.35) * k, base.y + (big ? 0.9 : 0.55) * k, base.z + 0.05 * Math.sin(k * 6 + i));
      o.m.scale.setScalar(s);
      o.mat.opacity = (big ? 0.95 : 0.9) * (1 - k) ** (big ? 0.6 : 0.9);
      o.mat.color.setHex(dying ? 0x2c2826 : 0x8a8780);
      o.m.visible = !(dying && at > BOOM && !big);
    });

    if (!dying) return;
    // ---------------- explosión
    const e = Math.max(0, at - BOOM);
    const blown = at >= BOOM;
    fire.visible = blown && e < 0.4;
    if (fire.visible) { fire.scale.setScalar(0.15 + 0.6 * smooth(0, 0.15, e)); fire.material.opacity = 0.9 * (1 - smooth(0.12, 0.4, e)); }
    const black = smooth(BOOM, BOOM + 0.15, at);
    vehMats.forEach((m, i) => m.color.copy(baseCols[i]).lerp(new THREE.Color(0x2a2522), black * 0.8));
    if (blown) {
      const g = 4.5;
      // capó y chimenea por los aires
      const hy = 0.72 + 2.3 * e - g * e * e;
      hood.position.set(-0.02 - 0.4 * e, Math.max(0.1, hy), -0.6 * e); hood.rotation.set(5 * e, 0, 7 * e);
      const sy = 0.78 + 2.8 * e - g * e * e;
      stack.position.set(0.05 + 0.5 * e, Math.max(0.05, sy), 0.16 + 0.3 * e); stack.rotation.set(-4 * e, 0, -9 * e);
      // ruedas que se escapan rodando
      wheels.forEach((o) => {
        o.w.position.set(o.base.x - 0.25 * e, o.base.y + Math.max(0, 0.9 * e - 3 * e * e), o.base.z + o.sz * 0.7 * e);
        o.spin.rotation.z += dt * 9; o.w.rotation.x = o.sz * 0.5 * smooth(0.3, 0.8, e);
      });
      // chasis cae de morros sobre el rodillo
      chassis.position.y = -0.12 * smooth(0, 0.2, e); chassis.rotation.z = -0.08 * smooth(0, 0.2, e);
      rollerG.position.y = RR - 0.05 * smooth(0, 0.2, e);
      // el conductor sale despedido y cae sobre la chatarra
      rig.body.position.y += Math.max(0, 2.6 * e - 4.6 * e * e);
      rig.body.position.y -= 0.12 * smooth(0, 0.2, e);
    }
  });

  const inst = z.finish();
  puffs.forEach((o) => { o.m.castShadow = false; });
  fire.castShadow = false;
  return inst;
}

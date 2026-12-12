// Zombi Criogénico: técnico zombi con traje térmico acolchado, capucha con ribete de piel, gafas de
// laboratorio y un tanque de nitrógeno a la espalda (escarcha, manómetro, válvula) conectado por una
// manguera a una pistola rociadora con boquilla que brilla celeste.
//  · shoot (~0.7 s): apunta, se le escapa el retroceso y suelta un chorro de niebla helada (muzzle = boquilla).
//  · idle/walk: la boquilla gotea vapor y el piloto parpadea.
import * as THREE from 'three';
import { toon, glow, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, smooth, rng, swapGeo } from './_base.js';
import { tube, sparks } from './_extra.js';

const SHOOT = 0.7;

function tankTex() {
  return paintedTexture('zN2Tank', 256, (g, S) => {
    const R = rng(81);
    g.fillStyle = '#dfe7ea'; g.fillRect(0, 0, S, S);
    // franja azul y franjas de peligro
    g.fillStyle = '#2c6fb0'; g.fillRect(0, S * 0.36, S, S * 0.28);
    g.fillStyle = '#f2f6f8'; g.font = 'bold 46px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('N₂', S * 0.5, S * 0.5); g.fillText('N₂', S * 0.0, S * 0.5); g.fillText('N₂', S * 1.0, S * 0.5);
    g.fillStyle = '#e2b437'; g.fillRect(0, S * 0.86, S, S * 0.08);
    g.fillStyle = '#1e1a16'; for (let x = -20; x < S + 20; x += 22) { g.beginPath(); g.moveTo(x, S * 0.86); g.lineTo(x + 11, S * 0.86); g.lineTo(x + 2, S * 0.94); g.lineTo(x - 9, S * 0.94); g.fill(); }
    // escarcha
    for (let i = 0; i < 26; i++) { const x = R() * S, y = R() * S, r = 6 + R() * 22; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.fillStyle = 'rgba(30,40,50,0.12)'; for (let i = 0; i < 600; i++) g.fillRect(R() * S, R() * S, 2, 2);
  });
}
function gaugeTex() {
  return paintedTexture('zN2Gauge', 64, (g, S) => {
    g.fillStyle = '#f4f1e6'; g.beginPath(); g.arc(S / 2, S / 2, S / 2, 0, 7); g.fill();
    g.strokeStyle = '#c8302a'; g.lineWidth = 6; g.beginPath(); g.arc(S / 2, S / 2, S * 0.38, -0.6, 0.4); g.stroke();
    g.strokeStyle = '#1e1a1c'; g.lineWidth = 3; g.beginPath(); g.moveTo(S / 2, S / 2); g.lineTo(S * 0.85, S * 0.6); g.stroke();
  });
}

export function build(opts = {}) {
  const st = { spray: 0, recoil: 0 };
  const shootPose = (dt, S, B) => {
    const p = B.base(), t = S.at;
    const aim = smooth(0, 0.15, t), fire = smooth(0.15, 0.22, t) * (1 - smooth(0.55, 0.7, t));
    const kick = t > 0.15 ? Math.exp(-(t - 0.15) * 7) * Math.sin((t - 0.15) * 30) : 0;
    p.spineZ = -0.12 + 0.12 * fire + 0.05 * kick; p.headZ = 0.2 + 0.1 * fire; p.headY = 0.3; p.jaw = 0.1 + 0.5 * fire;
    p.hipsX = -0.03 * fire; p.lHip = -0.2; p.rHip = 0.25; p.lKnee = -0.15; p.rKnee = -0.2; p.lFoot = 0.2; p.rFoot = -0.05;
    // las dos manos en la pistola, a la altura del pecho
    p.rShZ = 0.9 + 0.45 * aim + 0.15 * kick; p.rShY = -0.1; p.rElb = 0.9 - 0.4 * aim; p.rWr = -0.1;
    p.lShZ = 1.0 + 0.35 * aim + 0.15 * kick; p.lShY = -0.5; p.lElb = 1.0 - 0.3 * aim; p.lWr = 0;
    st.spray = fire; st.recoil = kick;
    return p;
  };
  const z = createZombie({
    seed: 73, hair: false, bandaid: false, stubble: false, hunch: 0.85, gait: 'drag', walkPeriod: 1.35, faceTurn: 0.34,
    armPose: [1.55, 1.0], browSlant: [0.25, -0.35], smallLid: 0.3, bareShin: false, skin: '#8fb8ac',
    uniform: ['#d6dde0', '#c4ced3', '#e4e9eb', '#b3bec4'], pants: '#8d9aa3',
    actions: { shoot: { dur: SHOOT, next: 'walk', blend: 0.08, pose: shootPose } },
    // la derecha siempre sujeta la pistola
    poseMod: (p, S) => {
      if (S.action === 'shoot' || S.action === 'die') return;
      p.rShZ = 0.75 + 0.05 * Math.sin(S.time * 3); p.rShY = -0.1; p.rElb = 1.0; p.rWr = -0.05;
    },
    ...opts,
  });
  const { skull, rig, arms, chest, mats } = z;
  // traje acolchado: costuras horizontales gruesas (sobre la tela base)
  mats.jacket.map = paintedTexture('zCryoSuit', 256, (g, S) => {
    const R = rng(83);
    g.fillStyle = '#d9e1e4'; g.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 32) { const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, 'rgba(255,255,255,0.35)'); gr.addColorStop(0.7, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(40,60,80,0.35)'); g.fillStyle = gr; g.fillRect(0, y, S, 32); }
    g.strokeStyle = 'rgba(40,55,70,0.5)'; g.lineWidth = 2; g.setLineDash([5, 4]); for (let y = 0; y < S; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); }
    g.setLineDash([]);
    // franja reflectante y parche "CRIO"
    g.fillStyle = '#e8a23a'; g.fillRect(0, S * 0.62, S, 10);
    g.fillStyle = '#2c6fb0'; g.fillRect(S * 0.36, S * 0.26, 46, 30); g.fillStyle = '#fff'; g.font = 'bold 15px sans-serif'; g.fillText('CRIO', S * 0.36 + 4, S * 0.26 + 21);
    for (let i = 0; i < 6; i++) { const x = R() * S, y = R() * S, r = 10 + R() * 20; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(70,110,70,0.35)'); gr.addColorStop(1, 'rgba(70,110,70,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.fillStyle = 'rgba(25,25,30,0.9)'; g.beginPath(); g.ellipse(S * 0.65, S * 0.5, 9, 6, 0, 0, 7); g.fill();
  });
  mats.jacket.needsUpdate = true;
  mats.boot.color.set(0x34506a);

  // ---------- capucha con ribete de piel y gafas
  const mHood = toon(0xc9d3d8, { rimStrength: 0.3 });
  const mFur = toon(0xeee6d4, { rimStrength: 0.35 });
  const hood = group(skull, [-0.03, 0.02, 0], [0, 0, 0.1]);
  mesh(new THREE.SphereGeometry(0.275, 20, 14, Math.PI + 0.8, Math.PI * 2 - 1.6, 0, Math.PI * 0.75), mHood, hood, null, [0, 0, 0], [1.02, 1.08, 1.04]).material.side = THREE.DoubleSide;
  {
    // ribete de piel alrededor de la cara (toro irregular)
    const g = new THREE.TorusGeometry(0.21, 0.055, 8, 22);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + 0.18 * Math.sin(Math.atan2(y, x) * 11) * Math.sin(z * 60); p.setXYZ(i, x, y, z * k); }
    g.computeVertexNormals();
    mesh(g, mFur, hood, [0.19, 0.0, 0], [0, Math.PI / 2, -0.25], [1.12, 1.15, 0.8]).userData.outlineThickness = 0.01;
  }
  // gafas de laboratorio sobre la frente
  const gog = group(skull, [0.17, 0.16, 0], [0, 0, -0.55]);
  mesh(merge([xform(new THREE.CylinderGeometry(0.05, 0.055, 0.045, 12), [0, 0, -0.065], [0, 0, Math.PI / 2]), xform(new THREE.CylinderGeometry(0.05, 0.055, 0.045, 12), [0, 0, 0.065], [0, 0, Math.PI / 2]), xform(roundedBox(0.03, 0.02, 0.05, 0.008, 1), [0, 0, 0])]), toon(0x2c3a46), gog);
  mesh(merge([xform(new THREE.CircleGeometry(0.042, 12), [0.024, 0, -0.065], [0, Math.PI / 2, 0]), xform(new THREE.CircleGeometry(0.042, 12), [0.024, 0, 0.065], [0, Math.PI / 2, 0])]), toon(0x8fe6ff, { rim: 0xffffff, rimStrength: 0.9, emissive: 0x1a6080, emissiveIntensity: 0.6 }), gog).userData.noOutline = true;
  // aliento helado
  const breath = sparks(skull, 4, 0xe6f6ff, 0.85, new THREE.IcosahedronGeometry(1, 1), { additive: false, opacity: 0.6 });

  // ---------- tanque de nitrógeno a la espalda
  const tank = group(chest, [-0.27, -0.12, 0], [0, 0, 0.1]);
  const mTank = toon(0xffffff, { map: tankTex(), rim: 0xffffff, rimStrength: 0.5 });
  const mSteel = toon(0x9aa6ad, { rim: 0xffffff, rimStrength: 0.5 });
  const mDark = toon(0x2a3036);
  mesh(merge([xform(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 18), [0, 0, -0.08]), xform(new THREE.SphereGeometry(0.11, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), [0, 0.21, -0.08]), xform(new THREE.SphereGeometry(0.11, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), [0, -0.21, -0.08])]), mTank, tank).userData.outlineThickness = 0.011;
  mesh(merge([xform(new THREE.CylinderGeometry(0.085, 0.085, 0.36, 14), [0, 0, 0.12]), xform(new THREE.SphereGeometry(0.085, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), [0, 0.18, 0.12])]), mTank, tank).userData.outlineThickness = 0.01;
  // correas, válvula y volante
  mesh(merge([xform(new THREE.CylinderGeometry(0.02, 0.02, 0.06, 8), [0, 0.33, -0.08]), xform(new THREE.TorusGeometry(0.04, 0.009, 5, 12), [0, 0.365, -0.08], [Math.PI / 2, 0, 0]), xform(new THREE.CylinderGeometry(0.018, 0.018, 0.08, 8), [0.0, 0.28, 0.12]),
    xform(new THREE.TorusGeometry(0.15, 0.012, 4, 20), [0.11, 0.08, 0], [Math.PI / 2, 0, 0], [1, 1.25, 1]), xform(new THREE.TorusGeometry(0.15, 0.012, 4, 20), [0.11, -0.12, 0], [Math.PI / 2, 0, 0], [1, 1.25, 1])]), mDark, tank).userData.outlineThickness = 0.006;
  // manómetro (lado cámara)
  mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 14), mSteel, tank, [0, 0.12, -0.19], [Math.PI / 2, 0, 0]);
  mesh(new THREE.CircleGeometry(0.03, 14), toon(0xffffff, { map: gaugeTex() }), tank, [0, 0.12, -0.201], [0, Math.PI, 0]).userData.noOutline = true;
  // vapor que se escapa de la válvula
  const steam = sparks(rig.root, 5, 0xeaf8ff, 0.8, new THREE.IcosahedronGeometry(1, 1), { additive: false, opacity: 0.55 });

  // ---------- pistola rociadora (mano derecha), eje +X local tras compensar
  const gun = group(arms.R.wrist, [0.0, -0.05, 0]);
  const aim = group(gun);
  const mGun = toon(0x2c6fb0, { rimStrength: 0.4 });
  mesh(merge([xform(roundedBox(0.2, 0.07, 0.06, 0.025, 2), [0.05, 0.03, 0]), xform(roundedBox(0.04, 0.1, 0.045, 0.015, 2), [-0.01, -0.03, 0], [0, 0, 0.25])]), mGun, aim).userData.outlineThickness = 0.008;
  mesh(merge([xform(new THREE.CylinderGeometry(0.018, 0.022, 0.18, 10), [0.23, 0.04, 0], [0, 0, -Math.PI / 2]), xform(new THREE.CylinderGeometry(0.04, 0.026, 0.06, 12), [0.34, 0.04, 0], [0, 0, -Math.PI / 2]), xform(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 10), [0.15, 0.04, 0], [0, 0, -Math.PI / 2])]), mSteel, aim).userData.outlineThickness = 0.007;
  const tip = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 12), glow(0x7fe4ff, 2.6), aim, [0.372, 0.04, 0], [0, 0, -Math.PI / 2]);
  const pilot = mesh(new THREE.SphereGeometry(0.014, 8, 6), glow(0x7fe4ff, 3), aim, [0.08, 0.075, 0]);
  const muzzle = group(aim, [0.38, 0.04, 0]);
  // chorro de niebla helada: cono + copos
  const coneMat = glow(0x9fe4ff, 1.6, { transparent: true, opacity: 0.8, additive: false, depthWrite: false });
  const cone = mesh(new THREE.ConeGeometry(0.16, 0.7, 14, 1, true), coneMat, muzzle, [0.35, 0, 0], [0, 0, Math.PI / 2]);
  cone.renderOrder = 4; cone.visible = false;
  const flakes = sparks(muzzle, 12, 0xdff8ff, 2.0, new THREE.OctahedronGeometry(1, 0));

  // ---------- manguera dinámica tanque → pistola
  const mHose = toon(0x23272e, { rimStrength: 0.35 });
  const hoseMesh = mesh(tube([[0, 0, 0], [0, -0.1, 0], [0, -0.2, 0]], 0.017, 10, 5), mHose, rig.root);
  hoseMesh.userData.outlineThickness = 0.006;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c1 = new THREE.Vector3(), c2 = new THREE.Vector3();
  const curve = new THREE.CubicBezierCurve3(a, c1, c2, b);

  z.onUpdate((dt, p, S) => {
    const t = S.time;
    // pistola: eje de mundo casi horizontal hacia delante (algo abajo en reposo)
    const chain = p.fallZ + p.spineZ + p.chestZ + p.rShZ + p.rElb + p.rWr;
    const want = S.action === 'shoot' ? 0.02 + 0.15 * st.recoil : -0.4;
    gun.rotation.set(-p.rShX, 0, want - chain);
    aim.rotation.z = S.action === 'shoot' ? 0.25 * st.recoil : 0;
    // piloto
    pilot.scale.setScalar(0.8 + 0.3 * Math.sin(t * 9));
    // chorro
    const sp = S.action === 'shoot' ? st.spray : 0;
    cone.visible = sp > 0.02;
    if (cone.visible) { cone.scale.set(0.5 + 0.7 * sp + 0.1 * Math.sin(t * 50), 0.4 + 0.8 * sp, 0.5 + 0.7 * sp); cone.position.x = 0.35 * (0.4 + 0.8 * sp); coneMat.opacity = 0.7 * sp; }
    for (let i = 0; i < 12; i++) {
      if (sp < 0.05) { flakes.hide(i); continue; }
      const k = ((t * 3) + i / 12) % 1;
      const ang = i * 2.4;
      flakes.set(i, 0.05 + 0.85 * k, Math.sin(ang) * 0.16 * k, Math.cos(ang) * 0.16 * k, 0.02 + 0.02 * Math.sin(k * Math.PI), t * 5 + i);
    }
    // vapor de la válvula y aliento
    tank.updateMatrixWorld(true); rig.root.updateMatrixWorld(true);
    const v0 = new THREE.Vector3(0, 0.38, -0.08); tank.localToWorld(v0); rig.root.worldToLocal(v0);
    for (let i = 0; i < 5; i++) {
      const k = ((t * 0.7) + i / 5) % 1;
      if (S.action === 'die' && S.at > 1) { steam.hide(i); continue; }
      steam.set(i, v0.x - 0.15 * k, v0.y + 0.3 * k, v0.z + 0.04 * Math.sin(k * 7 + i), 0.02 + 0.06 * k);
    }
    for (let i = 0; i < 4; i++) {
      const k = ((t * 0.8) + i / 4) % 1;
      if (k > 0.5 || p.dead > 0.5) { breath.hide(i); continue; }
      breath.set(i, 0.26 + 0.25 * k, -0.08 + 0.12 * k, 0.02, 0.015 + 0.05 * k);
    }
    // manguera: de la base del tanque a la culata de la pistola, con comba
    a.set(0, -0.26, -0.08); tank.localToWorld(a); rig.root.worldToLocal(a);
    b.set(-0.02, -0.02, 0); gun.localToWorld(b); rig.root.worldToLocal(b);
    c1.copy(a).add(new THREE.Vector3(0.05, -0.25, -0.08));
    c2.copy(b).add(new THREE.Vector3(-0.1, -0.25, -0.05));
    const g = new THREE.TubeGeometry(curve, 10, 0.017, 5, false);
    const old = hoseMesh.geometry;
    swapGeo(hoseMesh, g); old.dispose();
  });
  const inst = z.finish();
  inst.muzzle = muzzle;
  for (const s of [steam, breath, flakes]) s.mesh.castShadow = false;
  cone.castShadow = false;
  return inst;
}

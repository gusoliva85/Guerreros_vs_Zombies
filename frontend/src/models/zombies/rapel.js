// Zombi de Rapel: comando zombi del desierto con gorro de lana (pasamontañas enrollado), pintura de guerra
// en la cara, visor nocturno de un solo tubo subido, guantes sin dedos y arnés con mosquetón y descensor.
// Cuelga de una cuerda que sube fuera de cuadro (~8 u hacia +Y).
// Acciones extra:
//  · 'descend' (bucle): bajando colgado, gira despacio, mano arriba en la cuerda, sonrisa de pillo.
//  · 'grab' (~0.6 s): se lanza hacia abajo y abraza lo que tiene debajo/delante (mantiene la pose).
//  · 'ascend' (bucle): sube abrazando su botín, pataleando feliz.
// En 'die' la cuerda se suelta y sube de golpe.
import * as THREE from 'three';
import { toon, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, smooth, easeOutBack, rng } from './_base.js';

const TOP = 8.5, GRAB = 0.6;

function ropeTex() {
  return paintedTexture('zRope', 64, (g, S) => {
    g.fillStyle = '#c8562e'; g.fillRect(0, 0, S, S);
    g.strokeStyle = '#1f2a3a'; g.lineWidth = 6;
    for (let i = -S; i < S * 2; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + S, S); g.stroke(); }
    g.strokeStyle = 'rgba(255,230,190,0.5)'; g.lineWidth = 2;
    for (let i = -S; i < S * 2; i += 16) { g.beginPath(); g.moveTo(i + 8, 0); g.lineTo(i + 8 + S, S); g.stroke(); }
  }, { repeat: true });
}
function beanieTex() {
  return paintedTexture('zBeanie', 128, (g, S) => {
    g.fillStyle = '#6b6440'; g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 3;
    for (let x = 0; x < S; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, S); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 2;
    for (let x = 4; x < S; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, S); g.stroke(); }
  }, { repeat: true });
}

export function build(opts = {}) {
  const st = { ropeUp: 0, grabK: 0 };
  const descendPose = (dt, S, B) => {
    const p = B.base(), t = S.time;
    p.spineZ = 0.02 + 0.03 * Math.sin(t * 1.7); p.chestZ = 0.02; p.spineY = 0.35 * Math.sin(t * 0.9); p.fallX = 0.06 * Math.sin(t * 1.3);
    p.headZ = 0.3 + 0.05 * Math.sin(t * 2.1); p.headY = 0.35 - 0.25 * Math.sin(t * 0.9); p.headX = 0.08 * Math.sin(t * 1.7); p.jaw = 0.04;
    // mano derecha arriba en la cuerda, izquierda frenando a la altura de la cadera
    const upL = !S.detached.arm;
    p.lShZ = upL ? 2.95 : 0.3; p.lShY = 0.1; p.lShX = upL ? -0.3 : 0; p.lElb = 0.35 + 0.05 * Math.sin(t * 3); p.lWr = 0.2;
    p.rShZ = upL ? -0.25 : 2.95; p.rShY = -0.3; p.rShX = upL ? 0.25 : -0.3; p.rElb = upL ? 1.2 : 0.35; p.rWr = 0.3;
    // piernas juntas, punteras abajo, balanceo tonto
    p.lHip = 0.15 + 0.12 * Math.sin(t * 2.6); p.rHip = 0.05 + 0.12 * Math.sin(t * 2.6 + 0.6); p.lKnee = -0.35; p.rKnee = -0.25; p.lFoot = 0.55; p.rFoot = 0.5;
    p.lHipX = 0.05; p.rHipX = -0.05; p.hipsY = 0;
    st.ropeUp = 0;
    return p;
  };
  const grabPose = (dt, S, B) => {
    const p = B.base(), t = S.at;
    const lunge = smooth(0, 0.25, t), clamp = smooth(0.25, 0.45, t), settle = smooth(0.45, GRAB, t);
    const k = easeOutBack(Math.min(1, t / 0.3), 2);
    p.spineZ = -0.15 - 0.6 * lunge + 0.25 * settle; p.chestZ = -0.1 * lunge; p.hipsY = -0.06 * lunge;
    p.headZ = 0.4 - 0.2 * clamp; p.headY = 0.2; p.jaw = 0.1 + 0.5 * lunge * (1 - clamp) + 0.05;
    // brazos: se abren y se cierran en un abrazo de oso
    p.lShZ = 1.2 + 0.4 * k - 0.3 * clamp; p.rShZ = 1.2 + 0.4 * k - 0.3 * clamp;
    p.lShY = 0.9 * (1 - clamp) - 0.5 * clamp; p.rShY = -0.9 * (1 - clamp) + 0.5 * clamp;
    p.lElb = 0.3 + 1.0 * clamp; p.rElb = 0.3 + 1.0 * clamp; p.lWr = 0.4; p.rWr = 0.4;
    p.lShX = 0.4 * clamp; p.rShX = 0.4 * clamp;
    p.lHip = 0.5 * lunge; p.rHip = 0.3 * lunge; p.lKnee = -0.8 * lunge; p.rKnee = -0.6 * lunge; p.lFoot = 0.3; p.rFoot = 0.3;
    p.sq = 1 - 0.08 * clamp * (1 - settle);
    st.ropeUp = 0;
    return p;
  };
  const ascendPose = (dt, S, B) => {
    const p = B.grab(dt, S, B, GRAB);
    const t = S.time, w = t * Math.PI * 2 / 0.5;
    p.spineZ = -0.25 + 0.04 * Math.sin(t * 6); p.spineY = 0.15 * Math.sin(t * 2);
    p.headZ = 0.15 + 0.08 * Math.sin(t * 5); p.headX = 0.15 * Math.sin(t * 4); p.jaw = 0.45 + 0.1 * Math.sin(t * 10); // ¡JE JE!
    p.lHip = 0.35 + 0.4 * Math.sin(w); p.rHip = 0.35 + 0.4 * Math.sin(w + Math.PI);
    p.lKnee = -0.5 - 0.5 * Math.max(0, Math.sin(w + 1)); p.rKnee = -0.5 - 0.5 * Math.max(0, Math.sin(w + Math.PI + 1));
    p.lFoot = 0.4; p.rFoot = 0.4; p.hipsY = 0.0;
    return p;
  };

  const z = createZombie({
    seed: 19, hair: false, bandaid: false, stubble: false, hunch: 0.7, gait: 'drag', walkPeriod: 1.2, faceTurn: 0.36,
    armPose: [1.6, 1.3], browSlant: [-0.25, 0.6], smallLid: 0.6, bigLid: 0.3, eyeScale: 0.95, bareShin: false,
    uniform: ['#8a7c5c', '#77694a', '#9b8d6a', '#665a3e'], pants: '#5a5244', skin: '#8db59f',
    actions: {
      descend: { pose: descendPose, blend: 0.25 },
      grab: { dur: GRAB, blend: 0.08, pose: grabPose },
      ascend: { pose: ascendPose, blend: 0.2 },
    },
    ...opts,
  });
  // 'grab' congelado en su pose final para reutilizar en 'ascend'
  z.builtins.grab = (dt, S, B, at) => { const s0 = S.at; S.at = at; const p = grabPose(dt, S, B); S.at = s0; return p; };
  const { skull, chest, arms, rig, mats, jaw } = z;
  const sp = rig.spine;

  const mBeanie = toon(0xffffff, { map: beanieTex(), rimStrength: 0.15 });
  const mPaint = toon(0x1c2016, { rimStrength: 0 });
  const mNvg = toon(0x2f3530, { rim: 0xc0ffc0, rimStrength: 0.35 });
  const mLens = toon(0x5ef08a, { emissive: 0x30c060, emissiveIntensity: 0.9, rimStrength: 0 });
  const mWeb = toon(0x2d2f2a, { rimStrength: 0.25 });
  const mAlu = toon(0xd03a2a, { rim: 0xffd0c0, rimStrength: 0.5 });
  const mSteel = toon(0xc9d0d4, { rim: 0xffffff, rimStrength: 0.6 });
  const mGlove = toon(0x2a2826, { rimStrength: 0.25 });
  const rT = ropeTex(); rT.repeat.set(1, 60);
  const mRope = toon(0xffffff, { map: rT, rimStrength: 0.2 });

  // gorro de lana (pasamontañas enrollado) con doblez
  const cap = group(skull, [-0.02, 0.09, 0], [0, 0, 0.12]);
  { // gorro flojo, caído hacia la nuca, con pompón
    const bg = new THREE.SphereGeometry(0.248, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const p = bg.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = Math.max(0, y - 0.12) / 0.13; p.setX(i, p.getX(i) - 0.04 * k); p.setY(i, y + 0.02 * k); }
    bg.computeVertexNormals();
    mesh(bg, mBeanie, cap, null, null, [1.02, 1.06, 1.02]).userData.outlineThickness = 0.012;
  }
  mesh(new THREE.TorusGeometry(0.25, 0.036, 8, 28), mBeanie, cap, [0, 0.01, 0], [Math.PI / 2, 0, 0], [1.03, 1.03, 0.8]);
  mesh(new THREE.SphereGeometry(0.055, 12, 10), toon(0xc8562e, { rimStrength: 0.2 }), cap, [-0.07, 0.28, 0.0]);
  // visor nocturno de un tubo, subido sobre el gorro
  const nvg = group(cap, [0.2, 0.14, -0.05], [0, 0.15, -0.55]);
  mesh(merge([xform(new THREE.CylinderGeometry(0.035, 0.04, 0.12, 12), [0.03, 0, 0], [0, 0, Math.PI / 2]), xform(roundedBox(0.06, 0.05, 0.07, 0.015, 2), [-0.04, 0, 0])]), mNvg, nvg);
  mesh(new THREE.CircleGeometry(0.03, 12), mLens, nvg, [0.091, 0, 0], [0, Math.PI / 2, 0]).userData.noOutline = true;
  // pintura de guerra: dos rayas por mejilla (lado cámara) y una en la otra
  {
    const stripes = [];
    const at = (az, el, rot, len) => {
      const d = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
      const g = new THREE.CapsuleGeometry(0.016, len, 3, 6);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d);
      const q2 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), rot);
      g.scale(1, 1, 0.4);
      g.applyQuaternion(q2).applyQuaternion(q).translate(d.x * 0.232, d.y * 0.232, d.z * 0.232);
      stripes.push(g);
    };
    at(-0.75, 0.02, 1.35, 0.09); at(-0.82, -0.1, 1.35, 0.09); at(0.8, 0.0, -1.3, 0.07); at(0.0, 0.42, 1.57, 0.05);
    mesh(merge(stripes), mPaint, skull).userData.noOutline = true;
  }

  // arnés: cinturón ancho + perneras + mosquetón y descensor en ocho
  mesh(merge([
    xform(new THREE.TorusGeometry(0.215, 0.03, 6, 26), [0, 0.03, 0], [Math.PI / 2, 0, 0], [1, 0.9, 1]),
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.2, 0.01, -0.04], [0.15, -0.09, -0.12], [0.0, -0.13, -0.16], [-0.14, -0.06, -0.13]].map((v) => new THREE.Vector3(...v))), 12, 0.018, 5),
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.2, 0.01, 0.04], [0.15, -0.09, 0.12], [0.0, -0.13, 0.16], [-0.14, -0.06, 0.13]].map((v) => new THREE.Vector3(...v))), 12, 0.018, 5),
  ]), mWeb, sp);
  const crab = group(sp, [0.24, -0.02, 0]);
  mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 14), mSteel, crab, [0, -0.02, 0], [0, Math.PI / 2, 0], [1, 1.4, 1]).userData.outlineThickness = 0.004;
  mesh(merge([xform(new THREE.TorusGeometry(0.03, 0.012, 6, 14), [0, -0.075, 0], [0, Math.PI / 2, 0]), xform(new THREE.TorusGeometry(0.02, 0.012, 6, 12), [0, -0.12, 0], [0, Math.PI / 2, 0])]), mAlu, crab).userData.outlineThickness = 0.005;
  // guantes sin dedos
  for (const sd of ['L', 'R']) mesh(new THREE.SphereGeometry(1, 12, 10), mGlove, arms[sd].wrist, [-0.004, -0.035, 0], null, [0.046, 0.05, 0.056]);
  // cuchillo en la pernera (lado cámara)
  mesh(merge([xform(roundedBox(0.03, 0.11, 0.02, 0.008, 1), [0, -0.03, 0]), xform(roundedBox(0.025, 0.05, 0.024, 0.008, 1), [0, 0.05, 0])]), mWeb, z.legs.L.leg, [0.02, -0.1, -0.08], [0, 0, 0.1]);

  // cuerda: del descensor sube (pasando por la mano derecha al bajar) y sale de cuadro; vertical en el root
  const rope = mesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 8), mRope, rig.root);
  const ropeLow = mesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 8), mRope, rig.root);
  rope.userData.outlineThickness = ropeLow.userData.outlineThickness = 0.006;
  const bot = new THREE.Vector3(), hand = new THREE.Vector3(), dir = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const seg = (m, a, b) => {
    dir.subVectors(b, a); const len = dir.length();
    m.visible = len > 0.02;
    m.position.addVectors(a, b).multiplyScalar(0.5); m.scale.set(1, Math.max(0.001, len), 1);
    m.quaternion.setFromUnitVectors(UP, dir.normalize());
  };
  z.onUpdate((dt, p, S) => {
    const dying = S.action === 'die';
    st.ropeUp = dying ? Math.min(1, st.ropeUp + dt * 1.5) : 0;
    rig.root.updateMatrixWorld(true);
    crab.localToWorld(bot.set(0, -0.12, 0)); rig.root.worldToLocal(bot);
    const viaHand = S.action === 'descend' || S.action === 'idle' || S.action === 'walk';
    if (dying) {
      bot.y += st.ropeUp * st.ropeUp * TOP; ropeLow.visible = false;
      seg(rope, bot, hand.set(bot.x, TOP + 0.01, bot.z));
    } else if (viaHand) {
      (S.detached.arm ? arms.R.wrist : arms.L.wrist).localToWorld(hand.set(-0.01, -0.06, 0)); rig.root.worldToLocal(hand);
      seg(ropeLow, bot, hand);
      const h2 = hand.clone(); seg(rope, h2, hand.set(h2.x, TOP, h2.z));
    } else {
      ropeLow.visible = false;
      seg(rope, bot, hand.set(bot.x, TOP, bot.z));
    }
  });

  return z.finish();
}

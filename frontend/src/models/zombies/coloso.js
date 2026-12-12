// Zombi Coloso: gigante (~2.2 de alto) del desierto con uniforme caqui reventado, cabecita diminuta con un
// casquito ridículo, un neumático de camión como hombrera y una bandolera de munición enorme.
// Arrastra un poste de telégrafo (con travesaño, aisladores de vidrio, cable cortado y cartel de PELIGRO)
// y lleva a un diablillo zombi sentado en una caja de munición a la espalda.
// Acciones extra:
//  · 'smash' (~1.2 s): levanta el poste con las dos manos y lo descarga delante (impacto ~1.0 s).
//  · 'throw' (~1.0 s): agarra al diablillo por encima del hombro y lo arroja hacia delante (lo suelta a 0.6 s);
//    después la caja queda vacía. detach('imp') devuelve el diablillo (y también lo quita de la espalda).
import * as THREE from 'three';
import { toon, glow, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, smooth, easeOutBack, rng } from './_base.js';

const SC = 1.85, SMASH = 1.2, THROW = 1.0, RELEASE = 0.6;

function signTex() {
  return paintedTexture('zColosoSign', 128, (g, S) => {
    g.fillStyle = '#e8c23a'; g.fillRect(0, 0, S, S);
    g.strokeStyle = '#1e1a16'; g.lineWidth = 8; g.strokeRect(6, 6, S - 12, S - 12);
    g.fillStyle = '#1e1a16';
    g.beginPath(); g.moveTo(S * 0.58, S * 0.12); g.lineTo(S * 0.3, S * 0.55); g.lineTo(S * 0.5, S * 0.55); g.lineTo(S * 0.4, S * 0.88); g.lineTo(S * 0.72, S * 0.42); g.lineTo(S * 0.52, S * 0.42); g.closePath(); g.fill();
    g.fillStyle = 'rgba(120,60,20,0.35)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc((i * 37) % S, (i * 59) % S, 8 + i * 2, 0, 7); g.fill(); }
  });
}
function woodTex() {
  return paintedTexture('zPoleWood', 256, (g, S) => {
    const R = rng(8);
    g.fillStyle = '#7a5434'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${R() < 0.5 ? '40,25,12' : '190,150,100'},${0.15 + 0.2 * R()})`; g.lineWidth = 1 + R() * 2; const y = R() * S; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(S * 0.3, y + (R() - 0.5) * 10, S * 0.6, y + (R() - 0.5) * 10, S, y); g.stroke(); }
    for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(35,22,12,0.7)'; g.beginPath(); g.ellipse(R() * S, R() * S, 6, 3, 0, 0, 7); g.fill(); }
  }, { repeat: true });
}

export function build(opts = {}) {
  const st = { theta: Math.PI + 0.32, impState: 'back', poleBoth: 0, shake: 0 };
  let hasImp = true;

  const smashPose = (dt, S, B) => {
    const p = B.base(), t = S.at;
    const raise = smooth(0.0, 0.62, t), slam = smooth(0.88, 1.0, t), rec = smooth(1.04, 1.2, t);
    const tremble = (t > 0.6 && t < 0.88) ? Math.sin(t * 70) * 0.03 : 0;
    const imp = t > 0.98 && t < 1.12 ? 1 - Math.abs(t - 1.04) / 0.08 : 0;
    // inclinación hacia atrás al cargar, latigazo hacia delante
    p.spineZ = -0.25 + 0.45 * raise - 0.62 * slam + 0.2 * rec + tremble; p.chestZ = 0.1 * raise - 0.25 * slam + 0.1 * rec;
    p.headZ = 0.3 - 0.35 * raise + 0.45 * slam - 0.2 * rec; p.headX = tremble * 2; p.jaw = 0.1 + 0.5 * raise * (1 - slam) + 0.2 * imp;
    p.hipsY = -0.03 - 0.08 * slam + 0.05 * rec; p.sq = 1 + 0.05 * raise * (1 - slam) - 0.1 * imp;
    p.lHip = 0.35 * slam - 0.15 * raise; p.rHip = -0.35 + 0.15 * raise; p.lKnee = -0.2 - 0.6 * slam; p.rKnee = -0.15; p.lFoot = 0.2 * slam; p.rFoot = 0.3;
    // los dos brazos sobre la cabeza y abajo de golpe
    const arm = 0.6 + 2.6 * raise - 2.75 * slam + 0.2 * rec;
    p.rShZ = arm; p.lShZ = arm + 0.05; p.rShY = -0.15; p.lShY = 0.5 * raise; p.rElb = 0.5 * raise * (1 - slam); p.lElb = 0.6 * raise * (1 - slam);
    p.rWr = 0; p.lWr = 0;
    st.poleBoth = smooth(0.05, 0.3, t) * (1 - rec);
    st.theta = Math.PI + 0.32 - (Math.PI * 0.5 + 0.3) * raise - 1.75 * slam;
    st.shake = imp;
    return p;
  };
  const throwPose = (dt, S, B) => {
    const p = B.base(), t = S.at;
    const reach = smooth(0.0, 0.3, t), wind = smooth(0.3, 0.5, t), fling = smooth(0.5, 0.64, t), rec = smooth(0.7, 1.0, t);
    p.spineZ = -0.2 + 0.3 * wind - 0.6 * fling + 0.4 * rec; p.spineY = -0.35 * wind + 0.5 * fling - 0.15 * rec; p.chestZ = 0.05 * wind;
    p.headZ = 0.25 - 0.2 * wind + 0.25 * fling; p.headY = 0.3 - 0.4 * reach * (1 - fling); p.jaw = 0.15 + 0.5 * fling * (1 - rec);
    p.hipsY = -0.03 - 0.04 * fling;
    // brazo izquierdo (lado cámara) por encima del hombro hacia la espalda, y lanzamiento
    p.lShZ = 0.4 + 2.6 * reach + 0.4 * wind - 2.3 * fling + 0.3 * rec; p.lShY = 0.2; p.lElb = 1.2 * reach * (1 - fling); p.lWr = 0.4 * reach;
    p.lHip = -0.2 + 0.5 * fling; p.rHip = 0.15; p.lKnee = -0.3 * fling; p.rKnee = -0.2;
    // el poste queda arrastrando
    p.rShZ = 0.55; p.rElb = 0.2; p.rWr = 0;
    st.poleBoth = 0; st.theta = Math.PI + 0.32;
    return p;
  };

  const z = createZombie({
    seed: 17, hair: false, bandaid: true, stubble: true, mustache: false, hunch: 1.3, gait: 'heavy', walkPeriod: 1.9, faceTurn: 0.32,
    scale: SC, bodyWidth: 1.4, headScale: 0.74, eyeScale: 1.05, browSlant: [-0.35, 0.55], smallLid: 0.55, bigLid: 0.15, bareShin: false,
    armPose: [1.2, 0.9],
    uniform: ['#a68d5c', '#927a4c', '#b8a070', '#7d6a42'], pants: '#6b5a40', skin: '#8fb39a',
    poseMod: (p, S) => {
      const a = S.action;
      if (a === 'smash' || a === 'throw' || a === 'die') return;
      // arrastra el poste con la derecha
      p.rShZ = 0.5 + (a === 'walk' ? 0.08 * Math.sin(S.time * 3.3) : 0); p.rShY = -0.15; p.rElb = 0.2; p.rWr = 0.1;
      st.theta = Math.PI + 0.32; st.poleBoth = 0;
    },
    actions: {
      smash: { dur: SMASH, next: 'walk', blend: 0.12, pose: smashPose },
      throw: { dur: THROW, next: 'walk', blend: 0.12, pose: throwPose },
    },
    ...opts,
  });
  const { skull, chest, arms, legs, rig, mats } = z;
  const sp = rig.spine;

  // proporciones de gigante: brazos largos y gruesos, piernas columnas, barriga
  for (const sd of ['L', 'R']) {
    arms[sd].sh.scale.setScalar(1.3);
    legs[sd].leg.scale.set(1.4, 1, 1.4);
  }
  mesh(new THREE.SphereGeometry(0.2, 20, 14), mats.jacket, sp, [0.1, 0.1, 0], null, [0.95, 0.9, 1.15]);

  const mTire = toon(0x2a2828, { rim: 0x9aa0a8, rimStrength: 0.35 });
  const mAmmo = toon(0xc9a24a, { rim: 0xfff0b0, rimStrength: 0.45 });
  const mBelt = toon(0x4a3a28);
  const mHelm = toon(0x6f7a4a, { rimStrength: 0.4 });
  const mWood = toon(0xffffff, { map: woodTex(), rimStrength: 0.25 });
  const mGlassIns = toon(0x7fd0b8, { rim: 0xffffff, rimStrength: 0.8, emissive: 0x1a5040, emissiveIntensity: 0.4 });
  const mWire = toon(0x2a2a2e);
  const mSign = toon(0xffffff, { map: signTex() });
  const mCrate = toon(0x6d7a48, { rim: 0xe8f0c0, rimStrength: 0.25 });

  // casquito diminuto ladeado sobre la cabeza pequeña
  mesh(merge([
    xform(new THREE.SphereGeometry(0.15, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), [0, 0, 0]),
    xform(new THREE.CylinderGeometry(0.19, 0.19, 0.018, 18), [0, 0.0, 0]),
  ]), mHelm, skull, [0.0, 0.23, -0.03], [-0.35, 0, 0.15]).userData.outlineThickness = 0.01;
  // neumático de camión como hombrera (lado cámara)
  mesh(new THREE.TorusGeometry(0.1, 0.042, 10, 22), mTire, arms.L.sh, [0, -0.05, 0], [Math.PI / 2 - 0.45, 0, 0.25], [1, 1, 1.25]).userData.outlineThickness = 0.009;
  // bandolera de munición cruzada
  {
    const pts = [[-0.05, 0.12, -0.24], [0.2, 0.05, -0.17], [0.27, -0.1, 0.02], [0.18, -0.24, 0.22], [-0.05, -0.27, 0.27]];
    const curve = new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v)));
    mesh(new THREE.TubeGeometry(curve, 20, 0.022, 6), mBelt, chest, null, null, [1, 1, 1.25]);
    const bullets = [];
    for (let i = 1; i < 10; i++) {
      const u = i / 10, q = curve.getPoint(u), tg = curve.getTangent(u);
      const n = new THREE.Vector3(q.x, 0, q.z).normalize();
      const b = new THREE.CylinderGeometry(0.014, 0.014, 0.07, 8);
      const m4 = new THREE.Matrix4().compose(q.clone().addScaledVector(n, 0.03).multiply(new THREE.Vector3(1, 1, 1.25)), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3().crossVectors(tg, n).normalize()), new THREE.Vector3(1, 1, 1));
      bullets.push(b.applyMatrix4(m4));
    }
    mesh(merge(bullets), mAmmo, chest).userData.outlineThickness = 0.005;
  }

  // ---------------- poste de telégrafo (eje +X desde la mano)
  const pole = group(arms.R.wrist, [-0.004, -0.05, 0]);
  pole.scale.setScalar(1 / 1.3);
  const cyl = (r0, r1, x0, x1, seg = 12) => xform(new THREE.CylinderGeometry(r1, r0, x1 - x0, seg), [(x0 + x1) / 2, 0, 0], [0, 0, -Math.PI / 2]);
  mesh(merge([cyl(0.05, 0.042, -0.2, 1.1), xform(roundedBox(0.05, 0.05, 0.42, 0.012, 2), [0.92, 0.045, 0]), xform(new THREE.CylinderGeometry(0.03, 0.042, 0.03, 12), [-0.21, 0, 0], [0, 0, Math.PI / 2])]), mWood, pole).userData.outlineThickness = 0.009;
  // aisladores de vidrio en el travesaño
  {
    const ins = [];
    for (const zz of [-0.17, 0, 0.17]) { ins.push(xform(new THREE.CylinderGeometry(0.018, 0.026, 0.04, 10), [0.92, 0.09, zz])); ins.push(xform(new THREE.SphereGeometry(0.019, 10, 6), [0.92, 0.11, zz])); }
    mesh(merge(ins), mGlassIns, pole).userData.outlineThickness = 0.005;
  }
  // cable cortado colgando (de un aislador) + cartel de PELIGRO clavado
  const wireG = group(pole, [0.92, 0.1, -0.17]);
  const wire = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [-0.08, -0.06, -0.03], [-0.14, -0.2, -0.04], [-0.12, -0.32, -0.02], [-0.06, -0.36, 0.0]].map((v) => new THREE.Vector3(...v))), 14, 0.006, 4), mWire, wireG);
  wire.userData.outlineThickness = 0.004;
  const spark = mesh(new THREE.OctahedronGeometry(0.03, 0), glow(0x9fe8ff, 3.5), wireG, [-0.06, -0.36, 0]);
  spark.userData.noOutline = true;
  mesh(roundedBox(0.13, 0.13, 0.012, 0.01, 1), mSign, pole, [0.55, 0.0, -0.048], [0, 0, 0.12]).userData.outlineThickness = 0.006;

  // ---------------- caja de munición a la espalda con el diablillo dentro
  const crate = group(chest, [-0.3, -0.08, 0.02], [0, 0, -0.12]);
  mesh(roundedBox(0.17, 0.2, 0.3, 0.025, 2), mCrate, crate).userData.outlineThickness = 0.009;
  mesh(merge([
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.07, 0.08, -0.12], [0.2, 0.2, -0.16], [0.36, 0.12, -0.18], [0.4, -0.12, -0.15], [0.12, -0.12, -0.13]].map((v) => new THREE.Vector3(...v))), 14, 0.014, 5),
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.07, 0.08, 0.12], [0.2, 0.2, 0.16], [0.36, 0.12, 0.18], [0.4, -0.12, 0.15], [0.12, -0.12, 0.13]].map((v) => new THREE.Vector3(...v))), 14, 0.014, 5),
    xform(roundedBox(0.175, 0.025, 0.305, 0.008, 1), [0, 0.05, 0]),
  ]), mBelt, crate);

  // diablillo (versión simplificada, ~10 mallas)
  const imp = group(crate, [0.02, 0.1, 0]);
  const impBob = group(imp);
  {
    const mImpSkin = toon(0x9cc4a6, { rim: 0xd8fff0, rimStrength: 0.25 });
    const mImpCap = toon(0x7a2a34, { rim: 0xffd0d0, rimStrength: 0.35 });
    const mHorn = toon(0xb3312a, { rimStrength: 0.4 });
    const mImpUni = toon(0x5a6c8a);
    const mMouth = toon(0x2a0a14, { rimStrength: 0 });
    mesh(new THREE.CapsuleGeometry(0.055, 0.05, 4, 10), mImpUni, impBob, [0, 0.05, 0]);
    const head = group(impBob, [0.01, 0.19, 0], [0, 0.35, 0]);
    mesh(new THREE.SphereGeometry(0.1, 18, 14), mImpSkin, head, null, null, [1, 0.95, 1]);
    // gorra del revés con cuernecitos
    mesh(merge([
      xform(new THREE.SphereGeometry(0.104, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), [-0.01, 0.025, 0], [0, 0, 0.25]),
      xform(new THREE.CylinderGeometry(0.075, 0.075, 0.01, 14, 1, false, Math.PI, Math.PI), [-0.09, 0.03, 0], [0, 0, 0.15], [1.2, 1, 1]),
    ]), mImpCap, head);
    mesh(merge([xform(new THREE.ConeGeometry(0.016, 0.055, 8), [0.02, 0.12, -0.05], [-0.5, 0, -0.2]), xform(new THREE.ConeGeometry(0.016, 0.055, 8), [0.02, 0.12, 0.05], [0.5, 0, -0.2])]), mHorn, head);
    // ojos desparejos y pupilas
    mesh(merge([xform(new THREE.SphereGeometry(0.036, 12, 10), [0.075, 0.025, -0.04]), xform(new THREE.SphereGeometry(0.026, 12, 10), [0.085, 0.03, 0.035])]), mats.eyeWhite, head);
    const pup = mesh(merge([xform(new THREE.SphereGeometry(0.014, 8, 6), [0.108, 0.025, -0.045]), xform(new THREE.SphereGeometry(0.012, 8, 6), [0.108, 0.03, 0.035])]), mats.pupil, head);
    pup.userData.noOutline = true;
    // sonrisa malvada con dientes afilados
    const grin = mesh(new THREE.TorusGeometry(0.055, 0.013, 6, 14, Math.PI * 0.9), mMouth, head, [0.085, -0.035, 0], [0, Math.PI / 2, Math.PI + 0.15], [1, 0.6, 0.5]);
    grin.userData.outlineThickness = 0.004;
    const teeth = [];
    for (let i = 0; i < 4; i++) { const a = Math.PI + 0.5 + i * 0.7; teeth.push(xform(new THREE.ConeGeometry(0.007, 0.016, 4), [0.094, -0.035 + Math.sin(a) * 0.035 + 0.008, -Math.cos(a) * 0.05], [Math.PI, 0, 0])); }
    mesh(merge(teeth), mats.teeth, head).userData.noOutline = true;
    // bracitos: uno saluda, el otro agarra el borde de la caja; tirachinas en alto
    const waveArm = group(impBob, [0.0, 0.09, -0.06]);
    mesh(merge([xform(new THREE.CapsuleGeometry(0.018, 0.07, 4, 8), [0, 0.05, 0]), xform(new THREE.SphereGeometry(0.024, 8, 6), [0, 0.1, 0]),
      xform(new THREE.CapsuleGeometry(0.018, 0.06, 4, 8), [0.06, 0.02, 0.07], [0, 0, -1.2])]), mImpSkin, waveArm);
    mesh(merge([xform(new THREE.CylinderGeometry(0.008, 0.009, 0.06, 6), [0, 0.13, 0]), xform(new THREE.CylinderGeometry(0.007, 0.007, 0.05, 6), [0.0, 0.17, -0.018], [0.45, 0, 0]), xform(new THREE.CylinderGeometry(0.007, 0.007, 0.05, 6), [0.0, 0.17, 0.018], [-0.45, 0, 0])]), toon(0x8a5a2e), waveArm).userData.outlineThickness = 0.004;
    imp.userData.waveArm = waveArm; imp.userData.head = head;
  }
  const impHome = { p: imp.position.clone(), q: imp.quaternion.clone(), parent: crate };

  function hideImp() { hasImp = false; imp.visible = false; }

  const tmpV = new THREE.Vector3();
  z.onUpdate((dt, p, S) => {
    const a = S.action, t = S.time;
    // poste: ángulo de mundo, compensando la cadena del brazo derecho
    const chain = p.fallZ + p.spineZ + p.chestZ + p.rShZ + p.rElb + p.rWr;
    if (a === 'die') pole.rotation.set(0, 0, -Math.PI / 2 + 0.3);
    else pole.rotation.set(0, (1 - st.poleBoth) * 0.25, st.theta - chain);
    // chispas del cable
    spark.visible = Math.sin(t * 17) + Math.sin(t * 5.3) > 0.4;
    spark.scale.setScalar(0.6 + 0.6 * Math.abs(Math.sin(t * 31)));
    wireG.rotation.set(0.25 * Math.sin(t * 3.1), 0, 0.3 * Math.sin(t * 2.3));
    // temblor de impacto
    if (!hasImp) return;
    // diablillo: rebota y saluda en la espalda
    if (a !== 'throw') {
      if (imp.parent !== crate) { crate.add(imp); imp.position.copy(impHome.p); imp.quaternion.copy(impHome.q); imp.scale.setScalar(1); }
      impBob.position.y = 0.012 * Math.abs(Math.sin(t * 6));
      imp.userData.waveArm.rotation.set(0.5 * Math.sin(t * 8), 0, 0.3 * Math.sin(t * 8 + 1));
      imp.userData.head.rotation.z = 0.15 * Math.sin(t * 3);
      return;
    }
    const at = S.at;
    if (at < 0.3) return;
    if (at >= RELEASE) { hideImp(); return; }
    // agarrado por la mano izquierda (si todavía la tiene)
    if (!z.state.detached.arm) {
      if (imp.parent !== arms.L.wrist) arms.L.wrist.attach(imp);
      const k = smooth(0.3, 0.42, at);
      imp.position.lerp(tmpV.set(0.0, -0.12, 0), k);
      imp.userData.waveArm.rotation.set(1.5 * Math.sin(t * 25), 0, 1.2);
    } else {
      impBob.position.y = 0.3 * smooth(0.3, 0.6, at); // salta solo
    }
  });

  const inst = z.finish();
  spark.castShadow = false;
  const baseDetach = inst.detach;
  inst.detach = (part) => {
    if (part === 'imp') {
      if (!hasImp) return null;
      hideImp(); imp.visible = true; hasImp = false;
      return imp;
    }
    return baseDetach(part);
  };
  return inst;
}

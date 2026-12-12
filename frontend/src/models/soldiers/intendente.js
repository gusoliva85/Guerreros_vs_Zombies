// "Intendente Medallas" — oficial de logística futurista: gorra de plato blanca con visera y banda de neón,
// bigote engominado, pecho lleno de medallas y un portapapeles holográfico. Revisa listas, grita órdenes y
// cada tanto da un "¡APROBADO!" con el pulgar (aparece un check holográfico). Sin disparo.
import {
  THREE, toon, glow, roundedBox, capsule, paintedTexture, PAL,
  mesh, grp, sph, cyl, torus, lumpy, makeArm, mitten, starGeo,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { NEON, futMats, trooper, holo, holoScreenTex } from './_futuro.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const M = futMats('intend', { accent: NEON.cyan, accent2: NEON.yellow, base: '#d8d4cc' });
  const mHair = toon(0x6a6a72, { rim: 0xd8d8e8, rimStrength: 0.4 });
  const mGold = toon(0xf2c23a, { rim: 0xffffff, rimStrength: 0.5 });
  const mRed = toon(0xd8322a); const mBlue = toon(0x2a5ad8); const mGreen = toon(0x3aa84a);
  const mNose = toon(0xe8907a, { rimStrength: 0.4 });
  const mGlove = toon(0xd8dce2, { rimStrength: 0.3 });
  const mScreen = holo(NEON.cyan, 0.55, 1.1); mScreen.map = holoScreenTex('intendList', ['RACIONES', 0.8, 'COCINAS', 0.55, 'MEDALLAS', 1]); mScreen.side = THREE.DoubleSide;
  const mCheck = glow(NEON.green, 1.8, { transparent: true, opacity: 1, depthWrite: false });

  // ---------- Cuerpo ----------
  const H = trooper(body, M, {
    hipY: 0.16, gap: 0.085, legR: 0.056, helmet: null, backpack: false,
    profile: [[0, 0], [0.12, 0], [0.158, 0.04], [0.172, 0.11], [0.17, 0.18], [0.14, 0.24], [0.08, 0.275], [0, 0.285]],
    torsoScale: [1.05, 1, 1.05], R: 0.18, headY: 0.17,
    face: {
      eyeSize: 0.05, eyeGap: 0.068, eyeY: 0.1, iris: 0x2a3a5a, lidMat: M.skin, lid: 0.42, lidTilt: -0.2,
      browMat: mHair, browY: 0.42, browX: 0.36, browTilt: -0.35, browLen: 0.07, browThick: 0.024,
      noseR: 0.05, noseY: -0.1, noseMat: mNose, earR: 0.05,
      mouth: 'o', mouthY: -0.5, mouthW: 0.05,
    },
    shoulder: [0, 0.225, 0.16],
  });
  const { torso, chest, head, F } = H;
  const R = H.R;
  // charreteras doradas sobre las hombreras
  for (const p of H.pads) for (let i = 0; i < 3; i++) mesh(p, capsule(0.006, 0.03, 3, 6), mGold, [0.03 - i * 0.025, -0.02, 0], [0, 0, 0]).userData.noOutline = true;
  // medallas y cintas (pecho, lado de cámara)
  const medals = [];
  [[mRed, 0.0], [mBlue, 0.035], [mGreen, 0.07], [mRed, 0.105]].forEach(([m, z], i) => {
    const g = grp(chest, [0.172, 0.19 - (i % 2) * 0.012, 0.03 + z * 0.9], [0, 0.35, 0]);
    mesh(g, roundedBox(0.006, 0.03, 0.026, 0.003, 1), m, [0, 0.0, 0]).userData.outlineThickness = 0.003;
    const md = mesh(g, i === 2 ? starGeo(0.016, 0.008, 5) : cyl(0.013, 0.013, 0.005, 14), mGold, [0.004, -0.03, 0], i === 2 ? [0, Math.PI / 2, 0] : [0, 0, Math.PI / 2]);
    md.userData.outlineThickness = 0.003;
    medals.push(md);
  });
  // bigote engominado con puntas
  const st = grp(F.face); F.place(st, 0, -0.3, 0.0);
  mesh(st, lumpy(sph(0.045, 16, 10), 0.08, 40), mHair, [0, 0, 0], [0, 0, 0], [1.6, 0.6, 0.8]);
  for (const s of [-1, 1]) mesh(st, new THREE.ConeGeometry(0.02, 0.07, 8), mHair, [s * 0.09, 0.012, -0.01], [0, 0, s * (Math.PI / 2 + 0.5)]);
  // patillas canosas
  for (const s of [-1, 1]) mesh(head, capsule(0.024, 0.05, 4, 8), mHair, [-0.01, -0.03, s * R * 0.93]);
  // gorra de plato futurista
  const cap = grp(head, [-0.01, R * 0.62, 0], [0, 0, 0.08]);
  mesh(cap, cyl(R * 0.95, R * 0.92, 0.07, 32), M.grey, [0, 0.03, 0]);
  mesh(cap, torus(R * 0.94, 0.008, 6, 40), M.neon, [0, 0.03, 0], [Math.PI / 2, 0, 0]).userData.noOutline = true;
  const mCrown = toon(0xb4bcc8, { rim: 0xd8f8ff, rimStrength: 0.35 });
  mesh(cap, cyl(R * 1.15, R * 1.0, 0.06, 32), mCrown, [-0.02, 0.09, 0], [0, 0, 0.06], [1.05, 1, 1]);
  mesh(cap, cyl(R * 1.15, R * 1.15, 0.012, 32), mCrown, [-0.02, 0.125, 0], [0, 0, 0.06], [1.05, 1, 1]);
  mesh(cap, new THREE.CylinderGeometry(R * 0.95, R * 0.95, 0.012, 24, 1, false, 0, Math.PI), M.dark, [0.06, -0.005, 0], [0.0, Math.PI / 2, -0.25], [1, 1, 0.75]);
  const badge = grp(cap, [R * 1.12, 0.08, 0], [0, 0, -0.1]);
  mesh(badge, starGeo(0.05, 0.022, 5), mGold, [0, 0, 0], [0, Math.PI / 2, 0]);
  mesh(badge, sph(0.01, 8, 6), M.neon2, [0.006, 0, 0]).userData.noOutline = true;

  // ---------- Portapapeles holográfico ----------
  const board = grp(torso, [0.2, 0.15, -0.08], [0, 0.3, 0.5]);
  mesh(board, roundedBox(0.02, 0.17, 0.13, 0.01, 2), M.dark, [0, 0, 0]);
  mesh(board, roundedBox(0.024, 0.02, 0.06, 0.006, 1), M.grey, [0, 0.09, 0]);
  mesh(board, roundedBox(0.004, 0.14, 0.004, 0.001, 1), M.neon, [0.012, 0, 0.06]).userData.noOutline = true;
  const screen = mesh(board, new THREE.PlaneGeometry(0.2, 0.2), mScreen, [0.03, 0.13, 0], [0, Math.PI / 2, 0]);
  screen.userData.noOutline = true;
  const handL = mitten(board, mGlove, 0.045, -1, [-0.02, -0.04, -0.06], {});
  const pen = grp(torso, [0.24, 0.2, 0.12]);
  const handR = mitten(pen, mGlove, 0.045, 1, [0, 0, 0], {});
  mesh(pen, cyl(0.006, 0.004, 0.09, 8), M.grey, [0.03, 0.04, 0], [0, 0, -0.5]);
  mesh(pen, sph(0.007, 8, 6), M.neon, [0.052, 0.08, 0]).userData.noOutline = true;
  // check holográfico "¡APROBADO!"
  const check = grp(body, [0.2, 0.95, 0.12]);
  const ck = new THREE.Shape(); ck.moveTo(0, 0); ck.lineTo(0.04, -0.04); ck.lineTo(0.12, 0.06); ck.lineTo(0.1, 0.08); ck.lineTo(0.04, 0.0); ck.lineTo(0.02, 0.02); ck.closePath();
  const ckm = mesh(check, new THREE.ExtrudeGeometry(ck, { depth: 0.01, bevelEnabled: false }), mCheck, [-0.06, 0, 0], [0, -0.5, 0]); ckm.userData.noOutline = true;
  check.visible = false;
  const armR = makeArm(body, H.shR, handR, M.suit, M.suit, { r: 0.04, sleeve: 0.5, sleeveR: 1.15, cuff: M.neon });
  const armL = makeArm(body, H.shL, handL, M.suit, M.suit, { r: 0.04, sleeve: 0.5, sleeveR: 1.15, cuff: M.neon });

  finish(root);

  // ---------- Animación ----------
  const S = actions({ hurt: 0.3, place: 0.42, shoot: 0.6 });
  return {
    root, muzzle: (() => { const m = new THREE.Object3D(); m.position.set(0.2, 0.9, 0); body.add(m); return m; })(),
    play: S.play,
    update(dt) {
      S.tick(dt);
      const t = S.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.35, 0); body.scale.set(1, 1, 1);
      // --- idle: lee la lista, tacha con el lápiz, grita; cada 5 s "¡APROBADO!" ---
      const cyc = (t % 5) / 5;
      const ok = kf(cyc, [[0, 0], [0.72, 0], [0.78, 1], [0.95, 1], [1, 0]]);
      const yell = kf(cyc, [[0, 0], [0.4, 0], [0.45, 1], [0.6, 1], [0.65, 0], [1, 0]]);
      torso.rotation.set(0, 0, -0.04 + Math.sin(t * 1.5) * 0.02 - yell * 0.06 + ok * 0.04);
      chest.scale.set(1 + yell * 0.03, 1 + Math.sin(t * 1.8) * 0.012 + yell * 0.02, 1 + yell * 0.03);
      head.rotation.set(Math.sin(t * 1.1) * 0.05, -0.2 - (1 - yell) * 0.2 * (1 - ok), -0.18 * (1 - yell) * (1 - ok) + yell * 0.15 + Math.sin(t * 20) * 0.03 * yell);
      const scribble = (1 - yell) * (1 - ok);
      pen.position.set(0.25 + Math.sin(t * 9) * 0.015 * scribble - ok * 0.0, 0.2 + Math.cos(t * 7) * 0.01 * scribble + ok * 0.17, 0.08 + ok * 0.08 + yell * 0.05);
      pen.rotation.set(0, 0, ok * 1.5 + yell * 0.6);
      board.rotation.set(0, 0.3, 0.5 + Math.sin(t * 1.3) * 0.05);
      check.visible = ok > 0.05;
      if (check.visible) { check.scale.setScalar(ok * (1 + Math.sin(t * 12) * 0.05)); check.position.y = 0.92 + ok * 0.06; }
      screen.material.opacity = 0.45 + Math.sin(t * 6) * 0.08;
      medals.forEach((m, i) => { m.rotation.x = Math.sin(t * 3 + i) * 0.2; });
      let mouthS = 0.45 + yell * (1.0 + Math.abs(Math.sin(t * 17)) * 0.5) + ok * 0.3;
      let blink = blinkAt(t, seed) + ok * 0.5;
      const h = S.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.15], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]]));
        mouthS = 1.6;
      }
      placePose(body, S.get('place'));
      F.blink(Math.min(1, blink));
      F.mouth.scale.set(1, mouthS, 1);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

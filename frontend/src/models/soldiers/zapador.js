// "Zapador" — soldado de ingenieros, flaco y concienzudo: anteojos gruesos de culo de botella, lengua
// afuera de concentración, auriculares del detector de minas, casco con lápiz en la banda, detector colgado
// a la espalda con un LED que parpadea, y una pala que no suelta nunca. Se planta sobre una tumba y la
// desarma a paladas. `shoot` (1.6 s): dos paladas (clava, hace palanca y tira la tierra por encima del
// hombro); el montículo de tierra crece. idle: se apoya en la pala, se seca la frente, el detector pita.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, makeArm, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
  fabricTex, smoothLathe, bootTex, laceTex, rivets, pouch,
} from './_comun.js';
import { bake, openMouth, woodTex, metalTex, hazardTex, SPIN, report } from './_comun2.js';
import { bootsBaked, handBaked, helmetM1 } from './_comun3.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const camo = camoTexture(CAMO_OLIVE, 101);
  const mShirt = toon(0xffffff, { map: fabricTex('zapador', {
    camo: CAMO_OLIVE, seed: 101, tile: 4, tileY: 2, folds: 16, seamsU: [0.5], seamsV: [0.2],
    pockets: [{ u: 0.18, v: 0.6, w: 0.08, h: 0.15 }, { u: 0.32, v: 0.6, w: 0.08, h: 0.15 }],
    extra: (g, z) => {
      // barro y parche de ingenieros (castillo)
      g.fillStyle = 'rgba(110,80,40,0.55)'; for (const [x, y, r] of [[0.22, 0.25, 0.04], [0.3, 0.2, 0.025], [0.12, 0.35, 0.03]]) { g.beginPath(); g.arc(x * z, y * z, r * z, 0, 7); g.fill(); }
      g.fillStyle = '#d8322a'; g.fillRect(z * 0.03, z * 0.62, z * 0.08, z * 0.08);
      g.fillStyle = '#f2ead0'; g.fillRect(z * 0.04, z * 0.655, z * 0.06, z * 0.035); for (let i = 0; i < 3; i++) g.fillRect(z * (0.04 + i * 0.025), z * 0.64, z * 0.012, z * 0.02);
      g.fillStyle = '#e8dcb8'; g.fillRect(z * 0.13, z * 0.22, z * 0.1, z * 0.045);
      g.fillStyle = '#2a2418'; g.font = `bold ${z * 0.03}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('ZAPADOR', z * 0.18, z * 0.243, z * 0.09);
    },
  }) });
  const mSleeve = toon(0xffffff, { map: rep(camo, 0.6, 0.5) });
  const mPants = toon(0xffffff, { map: rep(camo, 0.5, 0.6) });
  const mSkin = toon(0xf0c49a, { rim: 0xffe0c8, rimStrength: 0.32 });
  const mDirt = toon(0x7a5432, { rimStrength: 0.15 });
  const mDirtL = toon(0x9a6e42, { rimStrength: 0.2 });
  const mStubble = toon(0xc8a080, { rimStrength: 0 });
  const mBrow = toon(0x4a3020);
  const mHelmet = toon(0xffffff, { map: rep(camoTexture(['#7f9142', '#5d6b2c', '#a7a960', '#424a26'], 102), 2, 1), rimStrength: 0.4 });
  const mHelmetRim = toon(0x4f5a28); const mBand = toon(0x3b3022);
  const mBoot = toon(0xffffff, { map: bootTex('zap', '#4a3328') }); const mSole = toon(PAL.sole);
  const mLace = toon(0xffffff, { map: laceTex('zap', '#3e2a20', '#e0d0a8') });
  const mGlassF = toon(0x2a2a30, { rimStrength: 0.3 });
  const mLens = toon(0xd8f0ff, { rim: 0xffffff, rimStrength: 0.9, transparent: true, opacity: 0.45 });
  const mPhones = toon(0x2a2e3a, { rim: 0x9aa8c0, rimStrength: 0.4 }); const mPad = toon(0xd8322a);
  const mWood = toon(0xffffff, { map: woodTex('zapWood', '#a86a32', '#5e3518') });
  const mBlade = toon(0xffffff, { map: metalTex('zapBlade', '#7d8898'), rim: 0xffffff, rimStrength: 0.55 });
  const mDet = toon(0xd8c84a, { rim: 0xfff8c0, rimStrength: 0.4 }); const mDetD = toon(0x3e4552);
  const mLED = glow(0x40ff60, 3);
  const mWeb = toon(0x6a5a32); const mKhaki = toon(0xb8a26a); const mKhakiD = toon(0x8f7c4a); const mBrass = toon(PAL.brass, { rimStrength: 0.5 });
  const mPencil = toon(0xf2c418); const mHaz = toon(0xffffff, { map: hazardTex('zapHaz', '#f2c418', '#1c1a1e', 4), side: THREE.DoubleSide });

  // ---------- Piernas (un poco abiertas, postura de trabajo) ----------
  bootsBaked(body, { legMat: mPants, bootMat: mBoot, soleMat: mSole, laceMat: mLace, hipY: 0.16, gap: 0.085, legR: 0.05, bootScale: 1.0 });

  // ---------- Torso flaco ----------
  const torso = grp(body, [0, 0.13, 0]);
  mesh(torso, smoothLathe([[0, 0], [0.1, 0], [0.122, 0.04], [0.126, 0.12], [0.12, 0.19], [0.096, 0.24], [0.055, 0.27], [0, 0.276]]), mShirt, [0, 0, 0], [0, 0, 0], [1, 1, 1.1]);
  mesh(torso, torus(0.124, 0.017, 6, 28), mWeb, [0, 0.04, 0], [Math.PI / 2, 0, 0], [1, 1.1, 1]);
  mesh(torso, roundedBox(0.02, 0.04, 0.05, 0.008, 1), mBrass, [0.125, 0.04, 0]);
  pouch(torso, mKhaki, mKhakiD, [0.08, 0.03, 0.11], [0, -0.9, 0], 0.05, 0.05, 0.028, mBrass);
  // banderines de señalización (estaca con cinta de peligro) en el cinturón
  const stake = grp(torso, [-0.06, 0.02, 0.13], [0.2, 0, -0.2]);
  mesh(stake, cyl(0.006, 0.006, 0.2, 6), mWood, [0, 0.06, 0]);
  mesh(stake, roundedBox(0.07, 0.035, 0.003, 0.001, 1), mHaz, [0.035, 0.14, 0]).userData.outlineThickness = 0.003;

  // ---------- Detector de minas a la espalda ----------
  const det = grp(torso, [-0.15, 0.16, 0], [0, 0, 0.35]);
  bake(det, mDetD, (q) => {
    mesh(q, cyl(0.01, 0.01, 0.5, 8), mDetD, [0, 0.0, 0]);
    mesh(q, torus(0.075, 0.014, 6, 24), mDetD, [0, -0.27, 0], [Math.PI / 2, 0, 0], [1, 1.25, 1]);
  }, { outline: 0.006 });
  mesh(det, roundedBox(0.05, 0.08, 0.06, 0.015, 2), mDet, [0.02, 0.12, 0]);
  const led = mesh(det, sph(0.012, 8, 6), mLED, [0.048, 0.14, 0]);

  // ---------- Cabeza ----------
  const neck = grp(torso, [0.01, 0.27, 0]);
  const head = grp(neck, [0, 0.165, 0]);
  const R = 0.18;
  mesh(head, sph(R, 30, 22), mSkin, [0, 0, 0], [0, 0, 0], [0.98, 1.02, 1.0]);
  const F = buildFace(head, mSkin, {
    R, eyeSize: 0.05, eyeGap: 0.07, eyeY: 0.08, pupil: 0.7, iris: 0x2a5a3a,
    browMat: mBrow, browY: 0.42, browX: 0.38, browTilt: 0.25, browLen: 0.05, browThick: 0.013,
    noseR: 0.05, noseY: -0.08, noseMat: toon(0xe08e70, { rimStrength: 0.4 }), earR: 0.05, mouth: null, nostrils: false,
  });
  F.eyes.scale.setScalar(1.25); // agrandados por los anteojos
  const M = openMouth(F, { y: -0.4, w: 0.045, h: 0.03, roll: -0.15, x: -0.05, bottomTeeth: false });
  // barba de tres días + manchas de tierra
  bake(F.face, mStubble, (q) => { for (let i = 0; i < 18; i++) { const m = mesh(q, sph(0.005, 5, 4), mStubble); F.place(m, (i % 6 - 2.5) * 0.12, -0.5 - Math.floor(i / 6) * 0.08 + (i % 2) * 0.03, -0.002); } }, { noOutline: true });
  bake(F.face, mDirt, (q) => { for (const [ax, ay, s] of [[0.55, 0.0, 1.2], [-0.45, -0.2, 0.9], [0.2, 0.62, 0.8]]) { const m = mesh(q, sph(0.025, 8, 6), mDirt); F.place(m, ax, ay, -0.012); m.scale.set(s * 1.3, s * 0.7, 0.3); } }, { noOutline: true });
  // anteojos de culo de botella
  const glasses = grp(F.face); glasses.position.copy(F.eyes.position); glasses.position.z += 0.03;
  bake(glasses, mGlassF, (q) => { for (const sx of [-1, 1]) mesh(q, torus(0.062, 0.01, 6, 20), mGlassF, [sx * 0.072, 0, 0]); mesh(q, cyl(0.006, 0.006, 0.03, 6), mGlassF, [0, 0.01, 0], [0, 0, Math.PI / 2]); }, { outline: 0.005 });
  bake(glasses, mLens, (q) => { for (const sx of [-1, 1]) mesh(q, sph(0.06, 14, 10), mLens, [sx * 0.072, 0, -0.005], [0, 0, 0], [1, 1, 0.3]); }, { noOutline: true });
  // auriculares
  const phones = grp(head);
  mesh(phones, tube([[0, 0, 0.19], [-0.02, 0.17, 0.12], [-0.03, 0.22, 0], [-0.02, 0.17, -0.12], [0, 0, -0.19]], 0.012, 20, 6), mPhones);
  bake(phones, mPad, (q) => { for (const sz of [-1, 1]) mesh(q, cyl(0.05, 0.05, 0.035, 16), mPad, [0, -0.01, sz * 0.19], [Math.PI / 2, 0, 0]); }, { outline: 0.006 });
  mesh(phones, tube([[0, -0.05, 0.2], [-0.05, -0.2, 0.15], [-0.15, -0.25, 0.05], [-0.24, -0.15, 0.0]], 0.005, 14, 4), mPhones).userData.noOutline = true;
  // casco con lápiz
  const helmet = helmetM1(head, mHelmet, mHelmetRim, 0.2, [-0.025, 0.11, 0], { band: mBand });
  const pencil = mesh(helmet, capsule(0.008, 0.1, 3, 6), mPencil, [0.0, 0.07, 0.21], [0.3, 0, 1.3]);

  // ---------- Pala ----------
  const shovel = grp(body);
  mesh(shovel, cyl(0.016, 0.016, 0.5, 10), mWood, [0, -0.25, 0]);
  mesh(shovel, torus(0.03, 0.01, 6, 12), mDetD, [0, 0.02, 0], [0, Math.PI / 2, 0]);
  const blade = grp(shovel, [0, -0.5, 0]); blade.scale.setScalar(1.4);
  const bl = new THREE.Shape(); bl.moveTo(-0.06, 0); bl.lineTo(0.06, 0); bl.lineTo(0.06, -0.09); bl.quadraticCurveTo(0.04, -0.13, 0, -0.16); bl.quadraticCurveTo(-0.04, -0.13, -0.06, -0.09); bl.lineTo(-0.06, 0);
  const bg = new THREE.ExtrudeGeometry(bl, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1 });
  bg.translate(0, 0, -0.006);
  mesh(blade, bg, mBlade, [0, 0, 0], [0, Math.PI / 2, 0], [1, 1, 1]);
  const bladeDirt = mesh(blade, lumpy(sph(0.05, 12, 8), 0.2, 30), mDirtL, [0.0, -0.07, 0], [0, 0, 0], [0.5, 0.8, 1.1]);
  const handR = handBaked(shovel, mSkin, 0.045, 1, [0, -0.02, 0.0]);
  const handL = handBaked(shovel, mSkin, 0.045, -1, [0, -0.3, 0.0]);
  const shR = new THREE.Object3D(); shR.position.set(0, 0.22, 0.12); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0, 0.22, -0.12); torso.add(shL);
  const mCuff = toon(0x5d6b2c);
  const armR = makeArm(body, shR, handR, mSleeve, mSkin, { r: 0.034, sleeve: 0.55, cuff: mCuff, cuffAt: 0.52, cuffR: 0.042 });
  const armL = makeArm(body, shL, handL, mSleeve, mSkin, { r: 0.034, sleeve: 0.55, cuff: mCuff, cuffAt: 0.52, cuffR: 0.042 });

  // ---------- Montículo y terrones ----------
  const mound = mesh(body, lumpy(sph(0.16, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0.15, 18), mDirt, [-0.3, 0, 0.12], [0, 0, 0], [1, 0.5, 1]);
  mound.geometry = lumpy(new THREE.SphereGeometry(0.16, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0.15, 18);
  const clods = [];
  for (let i = 0; i < 3; i++) { const c = mesh(body, lumpy(sph(0.03 + i * 0.006, 10, 8), 0.2, 40, i), mDirtL); c.visible = false; clods.push(c); }
  const hole = mesh(body, new THREE.CircleGeometry(0.12, 20), toon(0x3a2414, { rimStrength: 0 }), [0.4, 0.004, 0.14], [-Math.PI / 2, 0, 0], [1, 0.8, 1]);
  hole.userData.noOutline = true;

  finish(root, 0.011);
  report(root, 'zapador');

  // ---------- Animación ----------
  const st = actions({ shoot: 1.6, hurt: 0.3, place: 0.42 });
  let dug = 0;
  // pose de la pala: [x, y, z, rotZ] del agarre superior y de la inclinación
  const P = {
    rest: [0.1, 0.55, 0.17, 0.45], // apoyado en la pala, hoja clavada adelante
    lift: [0.1, 0.72, 0.17, 0.25],
    stab: [0.16, 0.58, 0.17, 0.5],
    lever: [0.02, 0.5, 0.17, 1.15],
    toss: [-0.06, 0.66, 0.17, 2.6],
  };
  const lerpPose = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
  return {
    root, muzzle: blade,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.5 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: apoyado en la pala, mira el suelo con los auriculares, se seca la frente ---
      const br = Math.sin(t * 2);
      const cyc = (t % 5) / 5;
      const wipe = kf(cyc, [[0, 0], [0.7, 0], [0.76, 1], [0.9, 1], [0.96, 0], [1, 0]]);
      torso.rotation.set(br * 0.02, 0, -0.12 + br * 0.02);
      head.rotation.set(Math.sin(t * 0.7) * 0.06 + wipe * 0.15, -0.35, -0.18 + Math.sin(t * 1.4) * 0.04 + wipe * 0.25);
      let pose = P.rest.slice();
      let open = 0.4, tongue = 1;
      let blink = blinkAt(t, seed);
      led.visible = (t * 2.5) % 1 < 0.35;
      clods.forEach((c) => (c.visible = false));
      bladeDirt.visible = false;

      const s = st.get('shoot');
      if (s != null) {
        const u = s % 0.8, k = Math.floor(s / 0.8);
        // ciclo de palada de 0.8 s
        if (u < 0.15) pose = lerpPose(P.rest, P.lift, u / 0.15);
        else if (u < 0.25) pose = lerpPose(P.lift, P.stab, (u - 0.15) / 0.1);
        else if (u < 0.45) pose = lerpPose(P.stab, P.lever, (u - 0.25) / 0.2);
        else if (u < 0.58) pose = lerpPose(P.lever, P.toss, (u - 0.45) / 0.13);
        else pose = lerpPose(P.toss, P.rest, (u - 0.58) / 0.22);
        bladeDirt.visible = u > 0.3 && u < 0.56;
        torso.rotation.z += kf(u, [[0, 0], [0.15, 0.05], [0.25, -0.2], [0.45, -0.1], [0.56, 0.25], [0.8, 0]]);
        body.position.y += kf(u, [[0, 0], [0.18, 0.05], [0.25, 0], [0.8, 0]]);
        const sq = kf(u, [[0, 1], [0.22, 1], [0.26, 0.9], [0.36, 1.04], [0.8, 1]]);
        body.scale.set(2 - sq, sq, 2 - sq);
        if (u > 0.5 && u < 0.8) clods.forEach((c, i) => {
          const w = (u - 0.5) / 0.3 + i * 0.05;
          c.visible = w < 1;
          c.position.set(0.05 - w * 0.4, 0.62 + Math.sin(w * Math.PI) * 0.25 - w * 0.5, 0.1 + (i - 1) * 0.06 + w * 0.05);
          c.rotation.set(w * 6, w * 4, 0);
        });
        dug = Math.min(1, (k * 0.8 + u) / 1.6);
        open = kf(u, [[0, 0.4], [0.25, 0.9], [0.45, 0.2], [0.8, 0.4]]);
        blink = Math.max(blink, u > 0.22 && u < 0.3 ? 0.7 : 0);
      }
      shovel.position.set(pose[0], pose[1], pose[2]);
      shovel.rotation.set(0, 0, pose[3]);
      mound.scale.set(0.6 + dug * 0.6, 0.3 + dug * 0.5, 0.6 + dug * 0.6);
      hole.scale.set(0.6 + dug * 0.5, 0.5 + dug * 0.5, 1);
      // mano izquierda se separa para secarse la frente (sólo en reposo)
      handL.position.set(0, -0.26, 0);

      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.16], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]]));
        open = 1; tongue = 0;
      }
      placePose(body, st.get('place'));
      F.blink(blink);
      M.set(open, 1);
      M.tongue.position.set(M.w * 0.3, -M.h * 0.2, M.w * (0.3 + tongue * 0.5));
      M.tongue.scale.set(1.25, 0.5, 0.55 + tongue * 0.5);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

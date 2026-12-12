// "Dinamitero Chispas" — zapador con cara de pánico abrazado a un manojo ENORME de dinamita.
// 'fuse' (1 s): rasca un fósforo gigante, enciende la mecha (chispas), deja el manojo en el suelo y se
// tapa los oídos temblando. Tras 'fuse' sigue encendido (chispas + orejas tapadas). muzzle = punta de la mecha.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL, CAMO_OLIVE,
  mesh, grp, sph, cyl, tube, torus, rep, lumpy, makeArm, mitten, starGeo,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, clothTexture,
  fabricTex, bootTex, laceTex, pouch, rivets, humanoid,
} from './_comun.js';

function stickTex() {
  return paintedTexture('tntStick', 256, (g, z) => {
    const gr = g.createLinearGradient(0, 0, z, 0);
    for (let i = 0; i <= 4; i++) gr.addColorStop(i / 4, i % 2 ? '#d8402e' : '#b42a20');
    g.fillStyle = gr; g.fillRect(0, 0, z, z);
    // envoltorio de papel: vetas
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,220,200,0.08)'; g.fillRect(0, (i * 37) % z, z, 2); }
    // etiqueta
    g.fillStyle = '#ecdcb4'; g.fillRect(0, z * 0.38, z, z * 0.24);
    g.fillStyle = '#2a1a14'; g.font = `bold ${z * 0.13}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('TNT', z * 0.25, z * 0.5); g.fillText('TNT', z * 0.75, z * 0.5);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, z * 0.0, z, z * 0.05); g.fillRect(0, z * 0.95, z, z * 0.05);
  });
}
function tapeTex() {
  return paintedTexture('tapeGrey', 128, (g, z) => {
    g.fillStyle = '#8a8e94'; g.fillRect(0, 0, z, z);
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect((i * 29) % z, 0, 2, z); }
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, z, z * 0.12); g.fillRect(0, z * 0.88, z, z * 0.12);
  });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const camo = camoTexture(CAMO_OLIVE, 41);
  const mShirt = toon(0xffffff, { map: fabricTex('dynShirt', {
    camo: CAMO_OLIVE, seed: 41, tile: 4, tileY: 2, folds: 14, seamsU: [0.5], seamsV: [0.12],
    pockets: [{ u: 0.12, v: 0.6, w: 0.1, h: 0.14 }, { u: 0.38, v: 0.6, w: 0.1, h: 0.14 }],
    extra: (g, z) => {
      // banda de peligro cruzada (amarillo/negro) y cinta con nombre
      g.save(); g.translate(z * 0.25, z * 0.45); g.rotate(-0.5);
      g.fillStyle = '#f2c23a'; g.fillRect(-z * 0.3, -z * 0.03, z * 0.6, z * 0.06);
      g.fillStyle = '#1a1612'; for (let i = -10; i < 10; i++) { g.beginPath(); g.moveTo(i * z * 0.03, -z * 0.03); g.lineTo(i * z * 0.03 + z * 0.015, -z * 0.03); g.lineTo(i * z * 0.03 + z * 0.03, z * 0.03); g.lineTo(i * z * 0.03 + z * 0.015, z * 0.03); g.fill(); }
      g.restore();
      g.fillStyle = '#3d4524'; g.fillRect(z * 0.62, z * 0.3, z * 0.12, z * 0.045);
      g.fillStyle = '#f2e6c8'; g.font = `bold ${z * 0.026}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('CHISPAS', z * 0.68, z * 0.323, z * 0.11);
      // manchas de hollín
      g.fillStyle = 'rgba(20,18,16,0.35)'; g.filter = 'blur(6px)';
      g.beginPath(); g.arc(z * 0.2, z * 0.3, z * 0.05, 0, 7); g.fill(); g.beginPath(); g.arc(z * 0.85, z * 0.7, z * 0.04, 0, 7); g.fill();
      g.filter = 'none';
    },
  }) });
  const mPants = toon(0xffffff, { map: rep(camo, 0.5, 0.6) });
  const mSleeve = toon(0xffffff, { map: rep(camo, 0.6, 0.5) });
  const mSkin = toon(0xf0b890, { rim: 0xffe0c8, rimStrength: 0.3 });
  const mSoot = toon(0x9a7a6a, { rimStrength: 0 });
  const mHair = toon(0x3a2418, { rim: 0xa07050, rimStrength: 0.4 });
  const mBoot = toon(0xffffff, { map: bootTex('dyn', '#3a2a24') }); const mSole = toon(PAL.sole);
  const mLace = toon(0xffffff, { map: laceTex('dyn', '#2e201a', '#d8c8a0') });
  const mHelmet = toon(0xffffff, { map: rep(camoTexture(CAMO_OLIVE, 42), 1.5, 1), rim: 0xd8e8a0, rimStrength: 0.4 });
  const mTape = toon(0xffffff, { map: tapeTex() });
  const mStick = toon(0xffffff, { map: stickTex(), rimStrength: 0.3 });
  const mStickEnd = toon(0xe8d8b0);
  const mFuse = toon(0x4a3626);
  const mPouch = toon(0x56622c); const mPouchD = toon(0x404a20);
  const mBrass = toon(PAL.brass, { rimStrength: 0.5 });
  const mWeb = toon(0xffffff, { map: rep(clothTexture('webbing', '#7a6a3e', 'rgba(0,0,0,0.25)', 3), 6, 1) });
  const mWire = toon(0xd8322a); const mSpool = toon(0x8a5a2a);
  const mSweat = toon(0x9ad8ff, { emissive: 0x103040, rim: 0xffffff, rimStrength: 0.8 });
  const mGlove = toon(0x6a5a40, { rimStrength: 0.3 });
  const mMatch = toon(0xe8c890); const mMatchHead = toon(0xd8322a);
  const mSpark = glow(0xffd36a, 3.0, { transparent: true, additive: true, depthWrite: false });
  const mSparkCore = glow(0xfff2c8, 3.5, { transparent: true, additive: true, depthWrite: false });
  const mEmber = glow(0xff7a2a, 2.2);

  // ---------- Cuerpo ----------
  const H = humanoid(body, {
    legMat: mPants, bootMat: mBoot, soleMat: mSole, laceMat: mLace, hipY: 0.16, gap: 0.085, legR: 0.058,
    torsoY: 0.13, torsoMat: mShirt, profile: [[0, 0], [0.12, 0], [0.152, 0.04], [0.162, 0.11], [0.16, 0.18], [0.13, 0.24], [0.075, 0.275], [0, 0.285]],
    R: 0.185, skinMat: mSkin, headY: 0.17,
    face: {
      eyeSize: 0.058, eyeGap: 0.068, eyeY: 0.12, iris: 0x2a3a5a, pupil: 0.8,
      browMat: mHair, browY: 0.55, browX: 0.36, browTilt: 0.5, browLen: 0.06, browThick: 0.02,
      noseR: 0.04, noseY: -0.1, earR: 0.05,
      mouth: 'o', mouthY: -0.45, mouthW: 0.055,
    },
    shoulder: [0.0, 0.225, 0.155],
  });
  const { torso, chest, head, F } = H;
  const R = H.R;
  // tiznajos en la cara y pelo chamuscado saliendo del casco
  for (const [ax, ay, s] of [[0.55, -0.15, 0.016], [-0.6, 0.0, 0.013]]) {
    const m = mesh(F.face, sph(s, 10, 8), mSoot, [0, 0, 0], [0, 0, 0], [1.3, 1, 0.3]); F.place(m, ax, ay, -0.004); m.userData.noOutline = true;
  }
  for (let i = 0; i < 4; i++) {
    const a = 2.2 + i * 0.45;
    mesh(head, new THREE.ConeGeometry(0.018, 0.07, 5), mHair, [Math.cos(a) * R * 0.95, R * 0.25, Math.sin(a) * R * 0.95], [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9]);
  }
  // casco con cinta en X y pegatina TNT
  const helmet = grp(head, [-0.03, R * 0.42, 0], [0, 0, 0.18]);
  mesh(helmet, new THREE.SphereGeometry(R * 1.08, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), mHelmet, [0, 0, 0], [0, 0, 0], [1.04, 0.85, 1.02]);
  mesh(helmet, torus(R * 1.1, 0.013, 6, 36), mHelmet, [0, 0, 0], [Math.PI / 2, 0, 0], [1.06, 1.04, 1]);
  for (const r of [0.5, -0.5]) mesh(helmet, roundedBox(0.03, 0.005, R * 1.3, 0.002, 1), mTape, [0.06, R * 0.95, 0], [r, 0, 0.55]).userData.outlineThickness = 0.004;
  const sticker = mesh(helmet, roundedBox(0.004, 0.05, 0.07, 0.002, 1), mStick, [R * 1.0, R * 0.42, 0.0], [0, 0, 0.55]);
  sticker.userData.noOutline = true;
  for (const sz of [-1, 1]) mesh(helmet, capsule(0.006, 0.12, 3, 6), toon(0x5a4a2a), [0.02, -0.07, sz * R * 1.0], [0, 0, 0.15]).userData.noOutline = true;
  // gotas de sudor
  const sweats = [];
  for (const sz of [1]) {
    const sw = grp(head, [0.02, 0.08, sz * R * 0.95]);
    mesh(sw, sph(0.013, 12, 10), mSweat, [0, 0, 0], [0, 0, 0], [1, 1.3, 1]);
    mesh(sw, new THREE.ConeGeometry(0.011, 0.02, 10), mSweat, [0, 0.02, 0]).userData.noOutline = true;
    sweats.push(sw);
  }
  // cinturón, cartucheras y bobina de cable rojo
  mesh(torso, torus(0.158, 0.02, 8, 32), mWeb, [0, 0.04, 0], [Math.PI / 2, 0, 0], [1, 1.05, 1]);
  mesh(torso, roundedBox(0.02, 0.05, 0.07, 0.01, 2), mBrass, [0.165, 0.04, 0]);
  pouch(torso, mPouch, mPouchD, [0.1, 0.03, -0.13], [0, 0.75, 0], 0.05, 0.05, 0.03, mBrass);
  const spool = grp(torso, [-0.02, 0.03, 0.165], [Math.PI / 2, 0, 0]);
  mesh(spool, cyl(0.045, 0.045, 0.012, 18), mSpool, [0, 0.025, 0]); mesh(spool, cyl(0.045, 0.045, 0.012, 18), mSpool, [0, -0.025, 0]);
  mesh(spool, cyl(0.035, 0.035, 0.04, 18), mWire);

  // ---------- Manojo de dinamita ----------
  const bundle = grp(body);
  const sticks = grp(bundle);
  const pts = [[0, 0], [0.072, 0], [-0.072, 0], [0.036, 0.062], [-0.036, 0.062], [0.036, -0.062], [-0.036, -0.062]];
  const stickGeo = cyl(0.037, 0.037, 0.32, 16);
  for (const [x, z] of pts) {
    mesh(sticks, stickGeo, mStick, [x, 0, z], [0, (x * 31 + z * 17) % 3, 0]);
    mesh(sticks, cyl(0.03, 0.03, 0.004, 12), mStickEnd, [x, 0.161, z]).userData.noOutline = true;
  }
  for (const y of [-0.09, 0.09]) mesh(sticks, cyl(0.118, 0.118, 0.045, 28, true), toon(0xffffff, { map: tapeTex(), side: THREE.DoubleSide }), [0, y, 0], [0, 0, 0], [1, 1, 0.98]);
  // mecha: sale del palo central, hace una curva y termina en punta
  const fusePts = [[0, 0.16, 0], [0.01, 0.22, 0.01], [0.05, 0.27, 0.0], [0.09, 0.28, -0.02], [0.11, 0.33, -0.01]];
  const fuseCurve = new THREE.CatmullRomCurve3(fusePts.map((p) => new THREE.Vector3(...p)));
  const fuse = mesh(bundle, tube(fusePts, 0.008, 28, 6), mFuse);
  fuse.userData.outlineThickness = 0.005;
  const tip = grp(bundle, fusePts[4]);
  const ember = mesh(tip, sph(0.012, 10, 8), mEmber); ember.userData.noOutline = true;
  const spark = grp(tip);
  const sStar = mesh(spark, starGeo(0.07, 0.022, 8), mSpark); sStar.userData.noOutline = true;
  const sStar2 = mesh(spark, starGeo(0.05, 0.015, 6), mSparkCore, [0, 0, 0], [Math.PI / 2, 0, 0]); sStar2.userData.noOutline = true;
  const sparkBits = [];
  for (let i = 0; i < 4; i++) { const b = mesh(spark, sph(0.008, 6, 4), mSparkCore); b.userData.noOutline = true; sparkBits.push(b); }
  spark.visible = false;
  const muzzle = new THREE.Object3D(); tip.add(muzzle);
  const fuseLen = fuseCurve.getLength();

  // ---------- Manos y fósforo ----------
  const handR = mitten(body, mGlove, 0.048, 1, [0, 0, 0], { fingerMat: mSkin });
  const handL = mitten(body, mGlove, 0.048, -1, [0, 0, 0], { fingerMat: mSkin });
  const match = grp(handR, [0.03, 0.02, 0], [0, 0, -0.4]);
  mesh(match, cyl(0.007, 0.007, 0.16, 6), mMatch, [0, 0.07, 0]);
  mesh(match, sph(0.014, 10, 8), mMatchHead, [0, 0.155, 0], [0, 0, 0], [1, 1.3, 1]);
  const flame = mesh(match, new THREE.ConeGeometry(0.022, 0.07, 10), mSpark, [0, 0.19, 0]); flame.userData.noOutline = true;
  match.visible = false;
  const armR = makeArm(body, H.shR, handR, mSleeve, mSkin, { r: 0.042, sleeve: 0.5, sleeveR: 1.2 });
  const armL = makeArm(body, H.shL, handL, mSleeve, mSkin, { r: 0.042, sleeve: 0.5, sleeveR: 1.2 });

  finish(root);

  // ---------- Animación ----------
  const st = actions({ fuse: 1.0, hurt: 0.3, place: 0.42 });
  let lit = false;
  const v = new THREE.Vector3();
  const play = (a) => { if (a === 'fuse') lit = true; else if (a === 'idle') lit = false; return st.play(a); };
  const P = (x, y, z) => v.set(x, y, z);
  // posiciones en el espacio de `body`
  const holdB = [0.22, 0.27, 0.02], groundB = [0.32, 0.16, 0.06];
  return {
    root, muzzle, play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.35, 0); body.scale.set(1, 1, 1);
      const f = st.get('fuse');
      // fase: 0 sostiene el manojo; 1 manojo en el suelo + orejas tapadas
      const down = f != null ? kf(f, [[0, 0], [0.45, 0], [0.62, 1]]) : (lit ? 1 : 0);
      const ears = f != null ? kf(f, [[0, 0], [0.58, 0], [0.72, 1]]) : (lit ? 1 : 0);
      const fear = Math.max(down, f != null ? kf(f, [[0, 0], [0.3, 0.5], [0.4, 1]]) : 0);
      // --- idle: abraza el manojo y tiembla mirándolo de reojo ---
      const tr = Math.sin(t * 38) * (0.004 + fear * 0.01);
      torso.rotation.set(tr * 3, 0, -0.04 + Math.sin(t * 1.6) * 0.03 - ears * 0.12);
      body.position.y = -ears * 0.04;
      head.rotation.set(Math.sin(t * 31) * 0.03 * (1 + fear), -0.35 + Math.sin(t * 0.9) * 0.15 * (1 - fear), -0.08 + Math.sin(t * 1.3) * 0.05 + ears * 0.1);
      // manojo: en brazos → al suelo
      const hb = holdB, gb = groundB;
      bundle.position.set(hb[0] + (gb[0] - hb[0]) * down + tr, hb[1] + (gb[1] - hb[1]) * down + Math.sin(t * 2) * 0.006 * (1 - down), hb[2] + (gb[2] - hb[2]) * down);
      bundle.rotation.set(0, 0.3, -0.15 * (1 - down) + Math.sin(t * 40) * 0.01 * down);
      // manos: sujetan el manojo / tapan las orejas (encendiendo con la derecha antes)
      const holdR = P(0.22, 0.29, 0.14).clone(), holdL = P(0.24, 0.25, -0.11).clone();
      const earR = new THREE.Vector3(), earL = new THREE.Vector3();
      head.updateWorldMatrix(true, false);
      earR.set(-0.04, 0.0, R * 1.05); head.localToWorld(earR); body.worldToLocal(earR);
      earL.set(-0.04, 0.0, -R * 1.05); head.localToWorld(earL); body.worldToLocal(earL);
      let pr = holdR, pl = holdL;
      match.visible = false;
      if (f != null && f < 0.5) {
        // rasca el fósforo y lo acerca a la mecha
        const strike = kf(f, [[0, 0], [0.1, 1], [0.38, 1], [0.5, 0]]);
        const toFuse = kf(f, [[0, 0], [0.15, 0], [0.28, 1], [0.4, 1], [0.5, 0]]);
        pr = holdR.clone().lerp(P(0.3, 0.62, 0.1), strike * (1 - toFuse)).lerp(P(0.34, 0.66, 0.0), toFuse);
        match.visible = f > 0.06 && f < 0.48; flame.scale.setScalar(0.8 + Math.sin(t * 50) * 0.25);
      }
      handR.position.copy(pr.lerp(earR, ears)); handL.position.copy(pl.lerp(earL, ears));
      handR.rotation.set(0, 0, -0.4 - ears * 1.2); handL.rotation.set(0, 0, -0.4 - ears * 1.2);
      // chispas + mecha que se acorta mientras está encendida
      const burning = lit && (f == null || f > 0.3);
      spark.visible = burning; ember.visible = burning;
      const burnU = f != null ? clamp((f - 0.3) / 0.7, 0, 1) * 0.6 : 0.6;
      tip.position.copy(fuseCurve.getPointAt(1 - burnU));
      fuse.scale.set(1, 1, 1);
      if (burning) {
        spark.scale.setScalar(0.8 + Math.abs(Math.sin(t * 37)) * 0.6);
        sStar.rotation.z = t * 9; sStar2.rotation.y = t * 7;
        sparkBits.forEach((b, i) => { const u = (t * 3 + i * 0.25) % 1, a = i * 1.7 + Math.floor(t * 3 + i * 0.25) * 2.3; b.position.set(Math.cos(a) * u * 0.1, u * 0.06 - u * u * 0.08, Math.sin(a) * u * 0.1); b.scale.setScalar(1 - u); });
      }
      // cara: ojos como platos que se cierran apretados al taparse las orejas
      let blink = Math.max(blinkAt(t, seed) * (1 - fear), ears * 0.85);
      let mouthS = 0.9 + fear * 0.8 + Math.abs(Math.sin(t * 22)) * 0.3 * fear;
      F.eyes.scale.setScalar(1 + fear * 0.12 * (1 - ears));
      sweats.forEach((sw, i) => { const u = (t * 0.9 + i * 0.5) % 1; sw.position.y = 0.09 - u * 0.12; sw.scale.setScalar(u < 0.85 ? 1 : (1 - u) / 0.15); });
      // rodillas temblando con la mecha encendida
      H.L.legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 45 + i * 3) * 0.06 * ears; });

      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.15], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]]));
        mouthS = 1.6;
      }
      placePose(body, st.get('place'));
      F.blink(blink);
      F.mouth.scale.set(1, mouthS, 1);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

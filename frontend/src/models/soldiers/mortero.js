// "Coronel Parábola" — veterano rechoncho con bigote blanco descomunal, monóculo, boina con
// insignias y guantes blancos, junto a su mortero. Dispara: mete el obús, se tapa los oídos, el tubo salta.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, starGeo, makeArm, mitten, legsAndBoots, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, clothTexture,
  fabricTex, smoothLathe, bootTex, pouch, rivets,
} from './_comun.js';

function ribbonTex(key, cols) {
  return paintedTexture('ribbon_' + key, 64, (g, s) => {
    const w = s / cols.length;
    cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * w, 0, w + 1, s); });
  });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const col = grp(body, [-0.11, 0, 0.0]);

  // ---------- Materiales ----------
  const mCoat = toon(0xffffff, { map: fabricTex('coatCol', {
    base: '#56623a', seed: 8, folds: 16, seamsU: [0.5], seamsV: [0.2],
    pockets: [{ u: 0.17, v: 0.32, w: 0.09, h: 0.16, button: '#f2c23a' }, { u: 0.33, v: 0.32, w: 0.09, h: 0.16, button: '#f2c23a' },
      { u: 0.31, v: 0.66, w: 0.07, h: 0.12, button: '#f2c23a' }],
    extra: (g, z) => {
      // solapas del cuello
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.beginPath(); g.moveTo(z * 0.2, 0); g.lineTo(z * 0.25, z * 0.2); g.lineTo(z * 0.3, 0); g.fill();
      g.strokeStyle = '#c8a040'; g.lineWidth = 4; g.beginPath(); g.moveTo(z * 0.2, 0); g.lineTo(z * 0.25, z * 0.2); g.lineTo(z * 0.3, 0); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(z * 0.235, z * 0.2); g.lineTo(z * 0.235, z * 0.95); g.stroke();
    },
  }) });
  const mCoatS = toon(0xffffff, { map: rep(clothTexture('coat', '#56623a', 'rgba(0,0,0,0.14)', 8), 1, 2) });
  const mPants = toon(0xffffff, { map: rep(clothTexture('khaki', '#a8956a', 'rgba(0,0,0,0.1)', 6), 1, 1) });
  const mSkin = toon(PAL.skinOld, { rim: 0xffe6d6, rimStrength: 0.3 });
  const mNose = toon(0xf08a7e, { rimStrength: 0.4 });
  const mWhite = toon(0xd6d4d0, { rim: 0xfff8f0, rimStrength: 0.22 });
  const mGlove = toon(0xd8d6d2, { rimStrength: 0.2 });
  const mBoot = toon(0xffffff, { map: bootTex('officer', '#2a2228'), rim: 0xc8d8ff, rimStrength: 0.6 }); const mSole = toon(PAL.sole);
  const mBelt = toon(PAL.leather); const mGold = toon(PAL.gold, { rim: 0xffffff, rimStrength: 0.35, emissive: 0x140c00 });
  const mBeret = toon(0x8a2340, { rimStrength: 0.35 }); const mBeretBand = toon(0x3a1420);
  const mRib1 = toon(0xffffff, { map: ribbonTex('a', ['#d8322a', '#fff3e6', '#2a5ab8', '#fff3e6', '#d8322a']) });
  const mRib2 = toon(0xffffff, { map: ribbonTex('b', ['#2a8a4a', '#f2c23a', '#2a8a4a']) });
  const mRib3 = toon(0xffffff, { map: ribbonTex('c', ['#6a2a8a', '#fff3e6', '#6a2a8a']) });
  const mGlass = toon(0xcff4ff, { transparent: true, opacity: 0.35, rim: 0xffffff, rimStrength: 0.9 });
  const mTube = toon(0x4e5a30, { rim: 0xd8ffc8, rimStrength: 0.35 }); const mTubeD = toon(0x343c20);
  const mMetal = toon(PAL.metal, { rimStrength: 0.4 }); const mDark = toon(0x0e0a12, { rimStrength: 0 });
  const mStripe = toon(0xf2c23a, { rimStrength: 0.3 });
  const mShell = toon(0x6b7a3a, { rimStrength: 0.45 }); const mShellTip = toon(0xd8322a);
  const crateTex = paintedTexture('crateObus', 128, (g, z) => {
    g.fillStyle = '#8a6232'; g.fillRect(0, 0, z, z);
    g.strokeStyle = 'rgba(60,36,14,0.6)'; g.lineWidth = 2; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(0, i * z / 4); g.lineTo(z, i * z / 4); g.stroke(); }
    g.fillStyle = 'rgba(30,20,8,0.85)'; g.font = `bold ${z * 0.17}px Arial Black, Arial`; g.textAlign = 'center'; g.fillText('OBUSES', z / 2, z * 0.58);
    g.fillStyle = '#3a2410'; for (const [x, y] of [[0.08, 0.1], [0.92, 0.1], [0.08, 0.9], [0.92, 0.9]]) { g.beginPath(); g.arc(x * z, y * z, 4, 0, 7); g.fill(); }
  });
  const mCrate = toon(0xffffff, { map: crateTex }); const mCrateD = toon(0x5a3c1e);
  const tubeTex = paintedTexture('mortarTube', 256, (g, z) => {
    g.fillStyle = '#4e5a30'; g.fillRect(0, 0, z, z);
    const gr = g.createLinearGradient(0, 0, z, 0); gr.addColorStop(0, 'rgba(0,0,0,0.2)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.08)'); gr.addColorStop(1, 'rgba(0,0,0,0.2)'); g.fillStyle = gr; g.fillRect(0, 0, z, z);
    g.save(); g.translate(z * 0.0, z * 0.5); g.rotate(-Math.PI / 2);
    g.fillStyle = 'rgba(240,230,200,0.85)'; g.font = `bold ${z * 0.085}px Arial Black, Arial`; g.textAlign = 'center'; g.fillText('PARÁBOLA', 0, z * 0.1); g.font = `bold ${z * 0.05}px Arial`; g.fillText('81 mm', 0, z * 0.17);
    g.restore();
    g.strokeStyle = 'rgba(220,220,200,0.4)'; g.lineWidth = 1.5; [[0.6, 0.3, 0.66, 0.34], [0.2, 0.8, 0.28, 0.78], [0.7, 0.7, 0.72, 0.62]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a * z, b * z); g.lineTo(c * z, d * z); g.stroke(); });
  });
  const mTubeT = toon(0xffffff, { map: tubeTex, rim: 0xd8ffc8, rimStrength: 0.35 });
  const mSand = toon(0xffffff, { map: rep(clothTexture('sandbag', '#c8b07a', 'rgba(80,60,30,0.3)', 4), 2, 1) });
  const mLens = toon(0x6ad8ff, { emissive: 0x0a3a5a, rim: 0xffffff, rimStrength: 0.9 });
  const mHolster = toon(0x6b3e22, { rimStrength: 0.35 });
  const mBino = toon(0x2e3328, { rimStrength: 0.4 });
  const mSmoke = glow(0xe6e2da, 1.0, { transparent: true, opacity: 0.8, depthWrite: false });
  const mFlash = glow(0xffc84a, 3, { transparent: true, additive: true, depthWrite: false });

  // ---------- Coronel ----------
  legsAndBoots(col, { legMat: mPants, bootMat: mBoot, soleMat: mSole, hipY: 0.16, gap: 0.08, legR: 0.06, bootScale: 1.05 });
  const torso = grp(col, [0, 0.13, 0]);
  const chest = grp(torso);
  mesh(chest, smoothLathe([[0, -0.03], [0.17, -0.03], [0.205, 0.04], [0.218, 0.12], [0.205, 0.2], [0.165, 0.262], [0.1, 0.298], [0, 0.305]]), mCoat, [0, 0, 0], [0, 0, 0], [1.05, 1, 1.05]);
  mesh(chest, torus(0.205, 0.022, 8, 28), mBelt, [0, 0.06, 0], [Math.PI / 2, 0, 0], [1.05, 1.05, 1]);
  mesh(chest, roundedBox(0.03, 0.05, 0.07, 0.012, 1), mGold, [0.215, 0.06, 0]);
  // Correaje diagonal (Sam Browne)
  mesh(chest, tube([[0.02, 0.3, 0.17], [0.17, 0.22, 0.12], [0.225, 0.12, -0.02], [0.19, 0.05, -0.14]], 0.014, 20, 5), mBelt);
  // Botones dorados
  for (let i = 0; i < 3; i++) mesh(chest, sph(0.014, 8, 6), mGold, [0.218 - i * 0.004, 0.11 + i * 0.055, -0.05]).userData.noOutline = true;
  // Medallas (lado cámara)
  const medals = grp(chest, [0.19, 0.2, 0.07], [0, -0.75, 0.25]);
  [[mRib1, 0], [mRib2, 0.045], [mRib3, -0.045]].forEach(([m, z], i) => {
    mesh(medals, roundedBox(0.012, 0.036, 0.042, 0.004, 1), m, [0.012, 0, z * 1.05]);
    const d = mesh(medals, i === 0 ? starGeo(0.03, 0.014, 5) : cyl(0.02, 0.02, 0.01, 12), mGold, [0.022, -0.045, z * 1.05], i === 0 ? [0, Math.PI / 2, 0] : [0, 0, Math.PI / 2]);
    d.userData.noOutline = i > 0;
  });
  // Charreteras con flecos
  for (const s of [-1, 1]) {
    mesh(chest, cyl(0.075, 0.08, 0.02, 16), mGold, [-0.005, 0.27, s * 0.16], [s * 0.35, 0, 0]);
    mesh(chest, lumpy(torus(0.07, 0.014, 6, 18), 0.4, 80), mGold, [-0.005, 0.258, s * 0.165], [Math.PI / 2 + s * 0.35, 0, 0]).userData.noOutline = true;
  }

  // Cordón dorado (aiguillette), funda de pistola, prismáticos
  mesh(chest, tube([[0.03, 0.29, 0.17], [0.15, 0.24, 0.15], [0.205, 0.17, 0.09], [0.19, 0.22, 0.05], [0.12, 0.28, 0.08]], 0.008, 24, 5), mGold);
  mesh(chest, tube([[0.03, 0.29, 0.17], [0.13, 0.2, 0.17], [0.2, 0.13, 0.1]], 0.007, 16, 5), mGold);
  const hol = grp(chest, [0.0, 0.0, 0.22], [0, 0, -0.25]);
  mesh(hol, roundedBox(0.09, 0.1, 0.035, 0.015, 2), mHolster);
  mesh(hol, roundedBox(0.095, 0.035, 0.04, 0.012, 2), toon(0x4e2c18), [0, 0.04, 0]);
  mesh(hol, sph(0.006, 6, 5), mGold, [0, 0.03, 0.022]).userData.noOutline = true;
  mesh(hol, roundedBox(0.04, 0.05, 0.025, 0.01, 1), toon(0x3a3028), [-0.04, 0.06, 0], [0, 0, 0.5]);
  const bino = grp(chest, [0.215, 0.11, 0.06], [0, -0.4, 0]);
  for (const z of [-0.025, 0.025]) {
    mesh(bino, cyl(0.02, 0.022, 0.07, 14), mBino, [0, 0, z]);
    mesh(bino, cyl(0.016, 0.016, 0.005, 12), mLens, [0, -0.037, z]).userData.noOutline = true;
  }
  mesh(bino, roundedBox(0.02, 0.03, 0.03, 0.006, 1), mBino, [0, 0.01, 0]);
  mesh(chest, tube([[0.215, 0.15, 0.03], [0.18, 0.26, 0.0], [0.1, 0.3, -0.06]], 0.005, 12, 4), mHolster).userData.noOutline = true;

  // ---------- Cabeza ----------
  const neck = grp(torso, [0.02, 0.29, 0]);
  const head = grp(neck, [0, 0.16, 0]);
  const R = 0.185;
  mesh(head, sph(R, 32, 24), mSkin, [0, 0, 0], [0, 0, 0], [1, 0.97, 1.03]);
  const F = buildFace(head, mSkin, {
    R, eyeSize: 0.05, eyeGap: 0.074, eyeY: 0.12, iris: 0x2a4a7a, pupil: 0.85,
    lidMat: mSkin, lid: 0.47, lidTilt: -0.2,
    browMat: mWhite, browY: 0.47, browX: 0.38, browTilt: 0.25, browLen: 0.08, browThick: 0.024,
    noseR: 0.055, noseY: -0.08, noseMat: mNose, earR: 0.06,
    mouth: null,
  });
  F.brows.forEach((b) => { b.children[0].geometry = lumpy(capsule(0.024, 0.08, 4, 10), 0.2, 90); });
  // Arrugas: patas de gallo, bolsas y frente
  const mWr = toon(0xc88a70, { rimStrength: 0 });
  for (const sx of [-1, 1]) {
    const bag = F.place(mesh(F.face, sph(0.03, 12, 8), mSkin), sx * 0.38, -0.02, -0.012);
    bag.scale.set(1.3, 0.55, 0.5);
  }
  // Ojo del monóculo: más grande y bien abierto (lado cámara)
  const monoEye = F.eyeL;
  monoEye.userData.s = 1.3;
  const monoLid = F.lids[0]; monoLid.rotation.x = -0.75;
  const mono = grp(F.face);
  mono.position.copy(monoEye.position).add(F.eyes.position); mono.position.z += 0.03;
  mesh(mono, torus(0.072, 0.009, 8, 24), mGold);
  mesh(mono, cyl(0.068, 0.068, 0.004, 22), mGlass, [0, 0, 0], [Math.PI / 2, 0, 0]).userData.noOutline = true;
  const chain = mesh(head, tube([[0.16, 0.0, 0.09], [0.2, -0.12, 0.14], [0.18, -0.24, 0.15], [0.17, -0.3, 0.13]], 0.004, 16, 4), mGold);
  chain.userData.noOutline = true;
  // Bigote descomunal (manillar)
  const stache = grp(F.face, [0, 0, 0]);
  F.place(stache, 0, -0.27, 0.0);
  const stCore = mesh(stache, lumpy(sph(0.06, 16, 12), 0.12, 70), mWhite, [0, -0.005, 0.0], [0, 0, 0], [1.9, 0.95, 1.0]);
  const tips = [];
  for (const s of [-1, 1]) {
    const piv = grp(stache, [s * 0.05, 0.0, -0.01]);
    const crv = new THREE.CatmullRomCurve3([[0, 0, 0], [s * 0.07, -0.03, -0.012], [s * 0.13, -0.025, -0.04], [s * 0.175, 0.005, -0.06], [s * 0.18, 0.04, -0.065], [s * 0.155, 0.05, -0.06]].map((q) => new THREE.Vector3(...q)));
    const N = 7;
    for (let k = 0; k < N; k++) {
      const u = k / (N - 1), q = crv.getPoint(u), rr = 0.046 * (1 - u * 0.68);
      const b = mesh(piv, lumpy(sph(rr, 14, 10), 0.08, 120, k), mWhite, [q.x, q.y, q.z], [0, 0, s * u], [1.25, 0.95, 1]);
      if (k > 0) b.userData.outlineThickness = 0.009;
    }
    tips.push(piv);
  }
  // Boina con insignias
  const beret = grp(head, [-0.01, R * 0.62, -0.02], [0.28, 0, 0.12]);
  mesh(beret, torus(R * 0.86, 0.022, 8, 28), mBeretBand, [0, 0, 0], [Math.PI / 2, 0, 0]);
  mesh(beret, lumpy(sph(R * 1.05, 24, 14), 0.04, 30), mBeret, [0.0, 0.035, -0.03], [0, 0, 0], [1.08, 0.38, 1.12]);
  mesh(beret, sph(0.016, 8, 6), mBeret, [0, 0.11, -0.03]);
  const badge = grp(beret, [0.13, 0.04, 0.1], [0, -0.7, -0.35]);
  mesh(badge, starGeo(0.042, 0.02, 5), mGold, [0, 0, 0.0]);
  mesh(badge, cyl(0.03, 0.03, 0.01, 14), mBeretBand, [0, 0, -0.006], [Math.PI / 2, 0, 0]).userData.noOutline = true;
  mesh(beret, cyl(0.016, 0.016, 0.01, 10), mRib2, [0.06, 0.07, 0.15], [1.1, 0, 0]).userData.noOutline = true;
  mesh(beret, cyl(0.014, 0.014, 0.01, 10), mGold, [0.0, 0.075, 0.17], [1.2, 0, 0]).userData.noOutline = true;

  // ---------- Obús en la mano ----------
  const shell = grp(col);
  mesh(shell, lathe([[0, -0.07], [0.025, -0.065], [0.034, -0.03], [0.034, 0.03], [0.022, 0.07], [0, 0.085]], 14), mShell);
  mesh(shell, cyl(0.026, 0.02, 0.02, 10), mShellTip, [0, 0.075, 0]).userData.noOutline = true;
  mesh(shell, cyl(0.02, 0.012, 0.05, 8), mMetal, [0, -0.09, 0]);

  // ---------- Manos ----------
  const handR = mitten(col, mGlove, 0.052, 1);
  const handL = mitten(col, mGlove, 0.052, -1);
  const shR = new THREE.Object3D(); shR.position.set(0.0, 0.265, 0.17); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0.0, 0.265, -0.17); torso.add(shL);
  const armR = makeArm(body, shR, handR, mCoatS, mCoatS, { r: 0.042, sleeve: 0.6, cuff: mGold, cuffAt: 0.85, cuffR: 0.042 });
  const armL = makeArm(body, shL, handL, mCoatS, mCoatS, { r: 0.042, sleeve: 0.6, cuff: mGold, cuffAt: 0.85, cuffR: 0.042 });

  // ---------- Caja de obuses ----------
  const crate = grp(body, [-0.33, 0, -0.14], [0, 0.5, 0]);
  mesh(crate, roundedBox(0.16, 0.1, 0.12, 0.015, 1), mCrate, [0, 0.05, 0]);
  mesh(crate, roundedBox(0.168, 0.02, 0.128, 0.006, 1), mCrateD, [0, 0.085, 0]);
  for (let i = 0; i < 2; i++) mesh(crate, lathe([[0, 0], [0.025, 0.0], [0.03, 0.04], [0.018, 0.07], [0, 0.08]], 12), i ? mShellTip : mShell, [-0.03 + i * 0.06, 0.09, 0], [0, 0, 0.2 - i * 0.4]);

  // ---------- Mortero ----------
  const mortar = grp(body, [0.2, 0, -0.04]);
  mesh(mortar, cyl(0.12, 0.13, 0.03, 20), mTubeD, [0, 0.015, 0]);
  mesh(mortar, cyl(0.06, 0.08, 0.05, 14), mMetal, [0, 0.045, 0]);
  const tubeP = grp(mortar, [0, 0.06, 0], [0, 0, -0.62]);
  const tubeIn = grp(tubeP);
  mesh(tubeIn, cyl(0.055, 0.06, 0.44, 24), mTubeT, [0, 0.22, 0], [0, -Math.PI / 2, 0]);
  rivets(tubeIn, mMetal, [[0, 0.33, 0.066], [0.066, 0.33, 0], [-0.066, 0.33, 0]], 0.007);
  const sight = grp(tubeIn, [0, 0.16, 0.07]);
  mesh(sight, roundedBox(0.04, 0.06, 0.03, 0.008, 1), mTubeD);
  mesh(sight, cyl(0.012, 0.012, 0.05, 10), mMetal, [0, 0.03, 0.02], [0.6, 0, 0]);
  mesh(sight, cyl(0.011, 0.011, 0.004, 10), mLens, [0, 0.052, 0.034], [0.6, 0, 0]).userData.noOutline = true;
  mesh(tubeIn, cyl(0.064, 0.064, 0.04, 20), mStripe, [0, 0.33, 0]);
  mesh(tubeIn, torus(0.056, 0.014, 8, 22), mTubeD, [0, 0.44, 0], [Math.PI / 2, 0, 0]);
  mesh(tubeIn, cyl(0.046, 0.046, 0.01, 16), mDark, [0, 0.435, 0]).userData.noOutline = true;
  mesh(tubeIn, cyl(0.045, 0.06, 0.04, 16), mMetal, [0, 0.02, 0]);
  // Sacos terreros y volante de elevación
  for (const [x, z, a] of [[-0.03, 0.14, 0.3], [0.08, -0.15, -0.3]]) mesh(mortar, lumpy(capsule(0.04, 0.1, 6, 12), 0.06, 40), mSand, [x, 0.04, z], [Math.PI / 2, a, 0], [1, 1, 0.75]);
  const wheel = grp(mortar, [0.14, 0.17, 0.06], [0, 0, 0]);
  mesh(wheel, torus(0.03, 0.006, 6, 18), mMetal);
  mesh(wheel, roundedBox(0.056, 0.006, 0.006, 0.002, 1), mMetal).userData.noOutline = true;
  mesh(wheel, roundedBox(0.006, 0.056, 0.006, 0.002, 1), mMetal).userData.noOutline = true;
  rivets(mortar, mMetal, [[0.0, 0.031, 0.11], [0.09, 0.031, 0.06]], 0.008);
  // Bípode
  for (const s of [-1, 1]) mesh(mortar, tube([[0.12, 0.2, 0], [0.2, 0.1, s * 0.07], [0.25, 0.0, s * 0.11]], 0.011, 10, 5), mMetal);
  mesh(mortar, cyl(0.02, 0.02, 0.09, 8), mMetal, [0.13, 0.19, 0], [Math.PI / 2, 0, 0]);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.47, 0); tubeIn.add(muzzle);
  const puffs = [];
  for (let i = 0; i < 4; i++) { const p = mesh(tubeIn, lumpy(sph(0.05, 12, 10), 0.2, 60, i), mSmoke.clone()); p.visible = false; puffs.push(p); }
  const flash = mesh(tubeIn, starGeo(0.12, 0.05, 7), mFlash, [0, 0.47, 0], [Math.PI / 2, 0, 0]); flash.visible = false;

  finish(root, 0.011);

  // ---------- Animación ----------
  const st = actions({ shoot: 0.55, hurt: 0.3, place: 0.42 });
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // Poses de mano (espacio de `col`)
  const P = {
    rBack: V(-0.2, 0.25, 0.1), lBack: V(-0.2, 0.24, -0.1),
    rShell: V(0.1, 0.22, 0.2),
    rOver: V(0.24, 0.62, 0.03),
    rEar: V(0.02, 0.6, 0.21), lEar: V(0.02, 0.6, -0.21),
  };
  const tmp = new THREE.Vector3(), tipW = new THREE.Vector3();
  const lerp3 = (out, a, b, u) => out.lerpVectors(a, b, u);
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); body.scale.set(1, 1, 1);
      col.rotation.set(0, -0.45, 0); col.position.set(-0.11, 0, 0);
      // --- idle: se balancea talón-punta, saca pecho, bigote que se crispa ---
      const rock = Math.sin(t * 1.6);
      col.rotation.z = rock * 0.035;
      col.position.y = Math.max(0, rock) * 0.008;
      const puff = Math.pow(Math.max(0, Math.sin(t * 0.8)), 8);
      chest.scale.set(1 + puff * 0.05, 1 + puff * 0.02, 1 + puff * 0.05);
      torso.rotation.set(0, 0, -0.04 - puff * 0.08);
      head.rotation.set(0, -0.35 + Math.sin(t * 0.6) * 0.06, 0.08 + puff * 0.1);
      const tw = Math.pow(Math.max(0, Math.sin(t * 2.3 + 1)), 12);
      tips[0].rotation.set(0, 0, tw * 0.35 * Math.sin(t * 40)); tips[1].rotation.set(0, 0, -tw * 0.35 * Math.sin(t * 40 + 1));
      stache.scale.set(1, 1, 1);
      mortar.position.set(0.2, 0, -0.04); mortar.rotation.set(0, 0, 0); tubeIn.position.set(0, 0, 0); tubeIn.scale.set(1, 1, 1);
      lerp3(handR.position, P.rShell, P.rShell, 0); handR.position.y += rock * 0.006;
      handL.position.copy(P.lBack);
      shell.visible = true;
      let blink = blinkAt(t, seed);
      flash.visible = false; puffs.forEach((p) => (p.visible = false));

      // --- disparo ---
      const s = st.get('shoot');
      if (s != null) {
        // mano derecha: sube el obús sobre la boca del tubo y lo suelta
        const up = kf(s, [[0, 0], [0.1, 1], [0.16, 1], [0.24, 0]]);
        lerp3(handR.position, P.rShell, P.rOver, up);
        const ears = kf(s, [[0, 0], [0.14, 0], [0.22, 1], [0.44, 1], [0.55, 0]]);
        if (ears > 0) { handR.position.lerp(P.rEar, ears); handL.position.lerpVectors(P.lBack, P.lEar, ears); }
        col.rotation.z += kf(s, [[0, 0], [0.1, -0.12], [0.18, 0.06], [0.3, 0.1], [0.55, 0]]);
        head.rotation.z += kf(s, [[0, 0], [0.1, -0.15], [0.2, 0.05], [0.55, 0]]);
        const sq = kf(s, [[0, 1], [0.18, 1], [0.22, 0.88], [0.3, 1.06], [0.4, 0.98], [0.55, 1]]);
        col.scale.set(2 - sq, sq, 2 - sq);
        blink = Math.max(blink, kf(s, [[0, 0], [0.16, 0], [0.2, 1], [0.42, 1], [0.5, 0]]));
        tips[0].rotation.z += wobble(Math.max(0, s - 0.18), 45, 6) * 0.5;
        tips[1].rotation.z -= wobble(Math.max(0, s - 0.18), 45, 6) * 0.5;
        stache.scale.setScalar(1 + kf(s, [[0, 0], [0.18, 0], [0.22, 0.25], [0.35, 0], [0.55, 0]]));
        // obús cayendo en el tubo
        if (s > 0.1 && s < 0.17) {
          shell.visible = true;
          muzzle.getWorldPosition(tipW); col.worldToLocal(tipW);
          const u = (s - 0.1) / 0.07;
          shell.position.copy(handR.position).lerp(tipW, Math.min(1, u * 1.4));
          shell.position.y -= u * u * 0.08;
          shell.rotation.set(0, 0, Math.PI - 0.62 * u);
        } else if (s >= 0.17 && s < 0.45) shell.visible = false;
        // el tubo salta
        const rec = kf(s, [[0, 0], [0.17, 0], [0.19, -0.06], [0.26, 0.02], [0.34, 0]]);
        tubeIn.position.y = rec;
        tubeIn.scale.set(1 + Math.max(0, -rec) * 2, 1 + rec * 1.5, 1 + Math.max(0, -rec) * 2);
        mortar.position.y = kf(s, [[0, 0], [0.18, 0], [0.24, 0.07], [0.32, 0], [0.37, 0.015], [0.42, 0]]);
        mortar.rotation.z = kf(s, [[0, 0], [0.18, 0], [0.24, 0.12], [0.33, -0.04], [0.42, 0]]);
        if (s > 0.17 && s < 0.23) { flash.visible = true; flash.scale.setScalar(0.6 + (s - 0.17) * 18); }
        if (s > 0.17) {
          const u = (s - 0.17) / 0.38;
          puffs.forEach((p, i) => {
            p.visible = true;
            p.position.set(Math.sin(i * 2.4) * 0.05 * (1 + u * 3), 0.48 + u * (0.25 + i * 0.05), Math.cos(i * 2.4) * 0.05 * (1 + u * 3));
            p.scale.setScalar(0.8 + u * 2.2 + i * 0.2);
            p.material.opacity = 0.85 * (1 - u);
          });
        }
      } else col.scale.set(1, 1, 1);
      if (shell.visible && (s == null || s < 0.1 || s >= 0.45)) {
        shell.position.copy(handR.position); shell.position.y -= 0.075;
        shell.rotation.set(0, 0, 0);
      }

      const h = st.get('hurt');
      if (h != null) {
        col.position.z += wobble(h, 50, 9) * 0.025;
        col.rotation.z += kf(h, [[0, 0], [0.05, 0.14], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.8], [0.22, 0.8], [0.3, 0]]));
        tips[0].rotation.z += wobble(h, 40, 7) * 0.4; tips[1].rotation.z -= wobble(h, 40, 7) * 0.4;
      }
      placePose(body, st.get('place'));
      F.blink(blink);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

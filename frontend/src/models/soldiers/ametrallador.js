// "Sargento Ráfaga" — sargento fornido con bandana roja, mandíbula cuadrada, puro mordido,
// cananas cruzadas y una ametralladora rotativa cuyos cañones giran al disparar.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL, CAMO_OLIVE,
  mesh, grp, sph, lumpy, cyl, lathe, tube, torus, rep, starGeo, makeArm, mitten, legsAndBoots, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, clothTexture,
  fabricTex, smoothLathe, bootTex, laceTex, pouch, grenade, grenadeTex, rivets, radio,
} from './_comun.js';

function bulletBelt() {
  return paintedTexture('bulletBelt', 128, (g, s) => {
    g.fillStyle = '#3a2618'; g.fillRect(0, 0, s, s);
    const n = 4, w = s / n;
    for (let i = 0; i < n; i++) {
      const x = i * w + w * 0.14, bw = w * 0.72;
      g.fillStyle = '#e8b23e'; g.fillRect(x, 0, bw, s);
      g.fillStyle = '#ffe08a'; g.fillRect(x + bw * 0.15, 0, bw * 0.22, s);
      g.fillStyle = '#a8701e'; g.fillRect(x + bw * 0.8, 0, bw * 0.2, s);
    }
  }, { repeat: true });
}
function bandanaTex() {
  return paintedTexture('bandana2', 256, (g, s) => {
    g.fillStyle = '#d42f2a'; g.fillRect(0, 0, s, s);
    g.strokeStyle = '#8e1a1c'; g.lineWidth = s * 0.02;
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
      const cx = (x + (y % 2) * 0.5) * s / 6, cy = (y + 0.5) * s / 6;
      g.beginPath(); g.arc(cx, cy, s * 0.045, 0.3, Math.PI * 1.6); g.stroke();
    }

  }, { repeat: true });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const camo = camoTexture(CAMO_OLIVE, 7);
  const mTank = toon(0xffffff, { map: fabricTex('tankTop', {
    base: '#56622c', seed: 5, folds: 22, seamsU: [0.5, 0.0], seamsV: [0.04],
    extra: (g, z) => {
      // mancha de sudor y rozaduras
      g.filter = 'blur(10px)'; g.fillStyle = 'rgba(30,40,10,0.35)'; g.beginPath(); g.ellipse(z * 0.25, z * 0.35, z * 0.06, z * 0.09, 0, 0, 7); g.fill(); g.filter = 'none';
      // estarcido de unidad
      g.fillStyle = 'rgba(20,24,8,0.75)'; g.font = `bold ${z * 0.05}px Arial Black, Arial`; g.textAlign = 'center';
      g.fillText('RÁFAGA', z * 0.25, z * 0.62); g.font = `bold ${z * 0.035}px Arial`; g.fillText('3er BATALLÓN', z * 0.25, z * 0.67);
      g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 6; g.beginPath(); g.arc(z * 0.25, z * 0.02, z * 0.1, 0, Math.PI); g.stroke();
    },
  }) });
  const mPants = toon(0xffffff, { map: rep(camo, 0.5, 0.6) });
  const mSkin = toon(PAL.skinTan, { rim: 0xffd8b0, rimStrength: 0.32 });
  const stubTex = paintedTexture('stubble', 256, (g, z) => {
    g.fillStyle = '#ad8676'; g.fillRect(0, 0, z, z);
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(50,30,30,${0.12 + (i % 5) * 0.04})`; g.fillRect((i * 61.7) % z, (i * 37.3 + i % 11) % z, 2, 2); }
  });
  const mStubble = toon(0xffffff, { map: stubTex, rimStrength: 0.15 });
  const mScar = toon(0xe88a80, { rimStrength: 0 });
  const mBrow = toon(0x2e1c14);
  const mBand = toon(0xffffff, { map: rep(bandanaTex(), 3, 0.4), side: THREE.DoubleSide });
  const mBandDark = toon(0x8e1a1c);
  const mHair = toon(0x3a2618, { rimStrength: 0.35 });
  const mBoot = toon(0xffffff, { map: bootTex('sgt', '#3a2a24') }); const mSole = toon(PAL.sole);
  const mLace = toon(0xffffff, { map: laceTex('sgt', '#2e201a', '#c8b890') });
  const mKnee = toon(0x2b2530, { rimStrength: 0.4 });
  const mWeb = toon(0xffffff, { map: rep(clothTexture('webbing', '#7a6a3e', 'rgba(0,0,0,0.25)', 3), 6, 1) });
  const mPouch = toon(0x5d6b30); const mPouchD = toon(0x46522a);
  const mNade = toon(0xffffff, { map: grenadeTex() });
  const mRadio = toon(0x4e5a30); const mRadioD = toon(0x1e1e24);
  const motorTex = paintedTexture('motorVents', 128, (g, z) => {
    g.fillStyle = '#3d4352'; g.fillRect(0, 0, z, z);
    g.fillStyle = '#14101a'; for (let i = 0; i < 5; i++) g.fillRect(z * 0.15, z * (0.15 + i * 0.15), z * 0.7, z * 0.07);
    g.fillStyle = 'rgba(255,255,255,0.15)'; for (let i = 0; i < 5; i++) g.fillRect(z * 0.15, z * (0.22 + i * 0.15), z * 0.7, z * 0.02);
    g.fillStyle = '#b8c0d0'; for (const [x, y] of [[0.07, 0.07], [0.93, 0.07], [0.07, 0.93], [0.93, 0.93]]) { g.beginPath(); g.arc(x * z, y * z, 5, 0, 7); g.fill(); }
  });
  const boxTex = paintedTexture('ammoBox', 128, (g, z) => {
    g.fillStyle = '#5d6b30'; g.fillRect(0, 0, z, z);
    g.fillStyle = '#f2c23a'; g.font = `bold ${z * 0.22}px Arial Black, Arial`; g.textAlign = 'center'; g.fillText('7.62', z / 2, z * 0.55);
    g.font = `bold ${z * 0.1}px Arial`; g.fillText('x 1000', z / 2, z * 0.72);
    g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 5; g.strokeRect(5, 5, z - 10, z - 10);
  });
  const hazTex = paintedTexture('hazard', 64, (g, z) => {
    g.fillStyle = '#f2c23a'; g.fillRect(0, 0, z, z); g.fillStyle = '#1a1220';
    for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i * z / 2, 0); g.lineTo(i * z / 2 + z / 4, 0); g.lineTo(i * z / 2 + z / 4 + z / 2, z); g.lineTo(i * z / 2 + z / 2, z); g.fill(); }
  }, { repeat: true });
  const mHaz = toon(0xffffff, { map: rep(hazTex, 6, 1) });
  const mMotor = toon(0xffffff, { map: motorTex, rimStrength: 0.4 });
  const mBoxT = toon(0xffffff, { map: boxTex });
  const mTape = toon(0x9a9aa0, { rimStrength: 0.2 });
  const mBelt = toon(PAL.leatherDark); const mBrass = toon(PAL.brass, { rimStrength: 0.5 });
  const mAmmo = toon(0xffffff, { map: rep(bulletBelt(), 22, 1), rimStrength: 0.4 });
  const mAmmoShort = toon(0xffffff, { map: rep(bulletBelt(), 6, 1), rimStrength: 0.4 });
  const mGlove = toon(0x2b2530);
  const mGun = toon(0x3d4352, { rim: 0xc8d8ff, rimStrength: 0.45 }); const mGunL = toon(0x8a94a8, { rimStrength: 0.45 });
  const mRed = toon(0xd8322a); const mDark = toon(0x14101a, { rimStrength: 0 });
  const mBox = toon(0x5d6b30); const mStencil = toon(0xf2c23a, { rimStrength: 0 });
  const mCigar = toon(0x7a4320); const mCigarBand = toon(0xd8322a);
  const mEmber = glow(0xff6a1a, 3);
  const mSmoke = glow(0xd4d6de, 0.95, { transparent: true, opacity: 0.6, depthWrite: false });
  const mTag = toon(0xd0d6e0, { rimStrength: 0.6 });
  const mFlash = glow(0xffc84a, 3.2, { transparent: true, additive: true, depthWrite: false });
  const mFlashCore = glow(0xfff6d8, 4, { transparent: true, additive: true, depthWrite: false });

  // ---------- Piernas ----------
  legsAndBoots(body, { legMat: mPants, bootMat: mBoot, soleMat: mSole, laceMat: mLace, kneeMat: mKnee, hipY: 0.17, gap: 0.1, legR: 0.068, bootScale: 1.18 });

  // ---------- Torso ----------
  const torso = grp(body, [0, 0.14, 0]);
  const chest = grp(torso);
  mesh(chest, smoothLathe([[0, -0.01], [0.15, -0.01], [0.19, 0.04], [0.215, 0.12], [0.228, 0.2], [0.205, 0.27], [0.13, 0.318], [0, 0.33]]), mTank, [0, 0, 0], [0, 0, 0], [1, 1, 1.12]);
  // Pantalón (cadera)
  mesh(torso, lathe([[0, -0.03], [0.165, -0.03], [0.19, 0.02], [0.185, 0.07], [0, 0.07]], 22), mPants, [0, 0, 0], [0, 0, 0], [1, 1, 1.12]);
  mesh(torso, torus(0.188, 0.024, 8, 32), mWeb, [0, 0.055, 0], [Math.PI / 2, 0, 0], [1, 1.12, 1]);
  const buckle = grp(torso, [0.192, 0.055, 0]);
  mesh(buckle, roundedBox(0.024, 0.06, 0.085, 0.01, 2), mBrass);
  mesh(buckle, roundedBox(0.012, 0.034, 0.055, 0.006, 1), mDark, [0.007, 0, 0]).userData.noOutline = true;
  // Cartucheras, granadas y radio a la espalda
  pouch(torso, mPouch, mPouchD, [0.13, 0.04, 0.16], [0, -0.85, 0], 0.065, 0.07, 0.035, mBrass);
  pouch(torso, mPouch, mPouchD, [0.13, 0.04, -0.16], [0, 0.85, 0], 0.065, 0.07, 0.035, mBrass);
  grenade(chest, mNade, mGunL, [0.205, 0.17, 0.1], [0, -0.5, 0.2]);
  grenade(chest, mNade, mGunL, [0.17, 0.235, 0.14], [0, -0.7, 0.3]);
  const R0 = radio(torso, mRadio, mRadioD, [-0.235, 0.2, -0.02], [0, 0, 0.08]);
  // Cananas cruzadas
  const R1 = [[0.02, 0.31, 0.17], [0.19, 0.22, 0.09], [0.215, 0.12, -0.08], [0.12, 0.05, -0.2], [-0.08, 0.06, -0.2], [-0.2, 0.17, -0.06], [-0.14, 0.29, 0.12]];
  mesh(chest, tube(R1, 0.028, 48, 6, true), mAmmo);
  const R2 = R1.map(([x, y, z]) => [x, y, -z]);
  mesh(chest, tube(R2, 0.028, 48, 6, true), mAmmo, [0.008, 0, 0]);
  // Chapas
  mesh(chest, tube([[0.12, 0.3, -0.07], [0.215, 0.22, 0], [0.12, 0.3, 0.07]], 0.004, 12, 4), mTag).userData.noOutline = true;
  mesh(chest, roundedBox(0.01, 0.04, 0.028, 0.006, 1), mTag, [0.222, 0.205, 0.0]).userData.noOutline = true;
  // Hombros desnudos (deltoides)
  for (const s of [-1, 1]) mesh(chest, sph(0.085, 16, 12), mSkin, [0.0, 0.27, s * 0.2], [0, 0, 0], [1, 0.9, 1]);

  // ---------- Cabeza ----------
  const neck = grp(torso, [0.02, 0.3, 0]);
  mesh(neck, cyl(0.085, 0.1, 0.08, 14), mSkin, [0, 0.03, 0]);
  const head = grp(neck, [0.01, 0.17, 0]);
  const R = 0.18;
  mesh(head, sph(R, 32, 24), mSkin, [0, 0, 0], [0, 0, 0], [1, 1, 1.04]);
  // Mandíbula cuadrada con barba de tres días
  const jaw = mesh(head, sph(0.15, 28, 18), mStubble, [0.045, -0.085, 0], [0, 0, 0], [1.0, 0.72, 1.2]);
  const chin = mesh(head, sph(0.06, 14, 10), mStubble, [0.15, -0.12, 0], [0, 0, 0], [0.8, 0.9, 1.3]);
  const F = buildFace(head, mSkin, {
    R, eyeSize: 0.05, eyeGap: 0.07, eyeY: 0.08, iris: 0x1e3a5a, pupil: 0.9,
    lidMat: mSkin, lid: 0.44, lidTilt: 0.45,
    browMat: mBrow, browY: 0.33, browX: 0.34, browTilt: -0.42, browLen: 0.07, browThick: 0.02,
    noseR: 0.045, noseY: -0.12, earR: 0.05,
    mouth: 'grin', mouthY: -0.42, mouthW: 0.058, mouthH: 0.42, mouthX: 0.08, mouthRoll: -0.15, mouthOut: 0.03,
  });
  const scar = F.place(mesh(F.face, capsule(0.005, 0.045, 3, 6), mScar), -0.42, 0.08, 0.002, 0.5);
  scar.scale.set(1, 1, 0.4); scar.userData.noOutline = true;
  for (const k of [-0.012, 0.012]) { const st2 = mesh(scar, capsule(0.0025, 0.016, 2, 4), mScar, [0, k, 0.003], [0, 0, Math.PI / 2]); st2.userData.noOutline = true; }
  // Pelo cortado a cepillo + cinta roja anudada (silueta de sargento)
  const hair = mesh(head, new THREE.SphereGeometry(R * 1.035, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.4), mHair, [-0.004, 0.0, 0], [0, 0, 0.06], [1.02, 1.12, 1.02]);
  const band = grp(head, [0, 0.0, 0], [0, 0, 0.1]);
  mesh(band, cyl(R * 1.02, R * 1.04, 0.055, 26, true), mBand, [0, R * 0.42, 0]);
  mesh(band, torus(R * 1.03, 0.012, 6, 28), mBandDark, [0, R * 0.42 + 0.026, 0], [Math.PI / 2, 0, 0]).userData.noOutline = true;
  const knot = grp(band, [-R * 1.0, R * 0.42, 0]);
  mesh(knot, sph(0.034, 12, 10), mBand, [0, 0, 0], [0, 0, 0], [0.8, 1, 1]);
  const tailA = mesh(knot, capsule(0.026, 0.11, 4, 8), mBand, [-0.05, -0.04, 0.04], [0.5, 0, 1.0], [1, 1, 0.4]);
  const tailB = mesh(knot, capsule(0.024, 0.09, 4, 8), mBand, [-0.05, -0.03, -0.04], [-0.6, 0, 0.8], [1, 1, 0.4]);
  // Puro
  const cigar = grp(head, [0.185, -0.092, 0.03], [0, -1.25, 0.25]);
  mesh(cigar, cyl(0.016, 0.014, 0.12, 10), mCigar, [0.06, 0, 0], [0, 0, Math.PI / 2]);
  mesh(cigar, cyl(0.0175, 0.0175, 0.02, 10), mCigarBand, [0.035, 0, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  const ember = mesh(cigar, sph(0.016, 10, 8), mEmber, [0.122, 0, 0], [0, 0, 0], [0.6, 1, 1]);
  cigar.updateMatrix();
  const tip = new THREE.Vector3(0.13, 0, 0).applyMatrix4(cigar.matrix);
  const smoke = [];
  for (let i = 0; i < 3; i++) {
    const m = mesh(head, lumpy(sph(0.026, 10, 8), 0.25, 120, i), mSmoke.clone(), [0.28, 0, 0.12]);
    m.userData.noOutline = true; smoke.push(m);
  }

  // ---------- Ametralladora rotativa ----------
  const gunPivot = grp(torso, [0.16, 0.1, 0.1]);
  const gun = grp(gunPivot);
  mesh(gun, cyl(0.078, 0.078, 0.2, 18), mGun, [0.0, 0, 0], [0, 0, Math.PI / 2]);
  mesh(gun, cyl(0.082, 0.082, 0.03, 18), mRed, [0.05, 0, 0], [0, 0, Math.PI / 2]);
  mesh(gun, roundedBox(0.14, 0.14, 0.13, 0.04, 3), mMotor, [-0.14, 0, 0]);
  mesh(gun, cyl(0.081, 0.081, 0.02, 20), mHaz, [-0.06, 0, 0], [0, 0, Math.PI / 2]);
  rivets(gun, mGunL, [[-0.03, 0.06, 0.05], [0.03, 0.06, 0.05], [-0.03, -0.06, 0.05], [0.03, -0.06, 0.05], [-0.03, 0.078, 0], [0.03, 0.078, 0]], 0.008);
  mesh(gun, cyl(0.03, 0.03, 0.06, 12), mGunL, [-0.23, 0, 0], [0, 0, Math.PI / 2]);
  // asa superior
  mesh(gun, tube([[-0.1, 0.07, 0], [-0.06, 0.15, 0], [0.04, 0.15, 0], [0.07, 0.075, 0]], 0.014, 16, 6), mGunL);
  mesh(gun, cyl(0.02, 0.02, 0.05, 10), mTape, [-0.01, 0.152, 0], [0, 0, Math.PI / 2]).userData.outlineThickness = 0.005;
  mesh(gun, roundedBox(0.05, 0.035, 0.03, 0.008, 1), mGun, [0.0, 0.1, 0.0]);
  mesh(gun, cyl(0.012, 0.012, 0.012, 10), glow(0xff3a2a, 2.5), [0.0, 0.12, 0.0]);
  // empuñadura trasera
  mesh(gun, capsule(0.024, 0.07, 4, 10), mDark, [-0.17, -0.1, 0], [0, 0, 0.35]);
  // cañones giratorios
  const spin = grp(gun, [0.1, 0, 0]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    mesh(spin, cyl(0.017, 0.017, 0.3, 10), mGunL, [0.16, Math.cos(a) * 0.042, Math.sin(a) * 0.042], [0, 0, Math.PI / 2]);
  }
  mesh(spin, cyl(0.03, 0.03, 0.3, 10), mDark, [0.16, 0, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  mesh(spin, cyl(0.068, 0.068, 0.03, 18), mGun, [0.06, 0, 0], [0, 0, Math.PI / 2]);
  mesh(spin, cyl(0.066, 0.066, 0.025, 18), mGun, [0.28, 0, 0], [0, 0, Math.PI / 2]);
  mesh(spin, roundedBox(0.03, 0.03, 0.03, 0.01, 1), mRed, [0.28, 0.07, 0]).userData.noOutline = true;
  // caja de munición y cinta
  mesh(gun, roundedBox(0.13, 0.12, 0.09, 0.025, 2), mBoxT, [-0.04, -0.12, -0.08]);
  mesh(gun, roundedBox(0.06, 0.012, 0.02, 0.005, 1), mGun, [-0.04, -0.055, -0.08]);
  mesh(gun, tube([[-0.02, -0.06, -0.06], [0.0, -0.03, -0.12], [0.03, 0.02, -0.11], [0.03, 0.06, -0.06]], 0.018, 16, 6), mAmmoShort);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.44, 0, 0); gun.add(muzzle);
  const flash = grp(gun, [0.46, 0, 0]);
  const fStar = mesh(flash, starGeo(0.14, 0.05, 6), mFlash, [0.02, 0, 0], [0, -0.6, 0]);
  const fCore = mesh(flash, sph(0.055, 12, 8), mFlashCore, [0.03, 0, 0], [0, 0, 0], [1.8, 1, 1]);
  flash.visible = false;

  // ---------- Brazos ----------
  const handR = mitten(gun, mGlove, 0.058, 1, [-0.17, -0.09, 0.06], { fingerMat: mSkin, knuckle: mKnee });
  const handL = mitten(gun, mGlove, 0.058, -1, [0.04, -0.09, -0.03], { fingerMat: mSkin, knuckle: mKnee });
  mesh(gun, capsule(0.022, 0.06, 4, 10), mDark, [0.04, -0.09, -0.01]);
  const shR = new THREE.Object3D(); shR.position.set(0.0, 0.27, 0.2); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0.0, 0.27, -0.2); torso.add(shL);
  const mBand2 = toon(0x2b2530);
  const armR = makeArm(body, shR, handR, mSkin, mSkin, { r: 0.05, sleeve: 0.55, sleeveR: 1.3, cuff: mBand2, cuffAt: 0.8, cuffR: 0.048 });
  const armL = makeArm(body, shL, handL, mSkin, mSkin, { r: 0.05, sleeve: 0.55, sleeveR: 1.3, cuff: mBand2, cuffAt: 0.8, cuffR: 0.048 });

  finish(root, 0.012);

  // ---------- Animación ----------
  const st = actions({ shoot: 0.36, hurt: 0.3, place: 0.42 });
  let spinV = 2, spinA = 0;
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.38, 0); body.scale.set(1, 1, 1);
      // --- idle: chulería; pecho que respira hondo, cabeceo, mastica el puro ---
      const br = Math.sin(t * 1.8);
      chest.scale.set(1 + br * 0.02, 1 + br * 0.015, 1 + br * 0.025);
      torso.rotation.set(Math.sin(t * 0.9) * 0.03, 0, -0.03 + br * 0.015);
      const nod = Math.pow(Math.max(0, Math.sin(t * 4.2)), 6);
      head.rotation.set(0, -0.42 + Math.sin(t * 0.5) * 0.08, 0.06 - nod * 0.06);
      gunPivot.position.set(0.17, 0.06 + br * 0.006, 0.11);
      gunPivot.rotation.set(0, 0.3, -0.04 + br * 0.01);
      cigar.rotation.set(0, -1.25, 0.25 + Math.sin(t * 2.4) * 0.12 + nod * 0.1);
      
      tailA.rotation.z = 0.9 + Math.sin(t * 3) * 0.1; tailB.rotation.z = 0.7 + Math.sin(t * 3 + 1) * 0.1;
      ember.scale.setScalar(0.85 + Math.sin(t * 5) * 0.15);
      for (let i = 0; i < 3; i++) {
        const u = ((t * 0.45 + i / 3) % 1);
        smoke[i].position.set(tip.x - u * 0.02, tip.y + 0.02 + u * 0.16, tip.z + 0.02 + Math.sin(u * 6 + i) * 0.02);
        smoke[i].scale.setScalar(0.4 + u * 0.9);
        smoke[i].material.opacity = 0.45 * Math.sin(u * Math.PI);
      }
      spinV += (1.2 - spinV) * Math.min(1, dt * 1.5);
      let blink = blinkAt(t, seed), mouthS = 1;
      F.brows.forEach((b) => { b.position.y = b.userData.baseY; b.rotation.z = b.userData.baseRoll; });

      // --- disparo: ráfaga con temblor de todo el cuerpo ---
      const s = st.get('shoot');
      flash.visible = false;
      if (s != null) {
        spinV = Math.max(spinV, 38 * kf(s, [[0, 0.3], [0.05, 1], [0.3, 1], [0.36, 0.6]]));
        const k = kf(s, [[0, 0], [0.04, 1], [0.28, 1], [0.36, 0]]);
        const j1 = Math.sin(s * 170), j2 = Math.sin(s * 133 + 1), j3 = Math.sin(s * 151 + 2);
        body.position.x += (-0.025 + j1 * 0.012) * k;
        body.position.z += j2 * 0.01 * k;
        body.position.y += Math.abs(j3) * 0.012 * k;
        body.rotation.z += (0.08 + j2 * 0.03) * k;
        gunPivot.position.x += (-0.03 + j1 * 0.02) * k;
        gunPivot.rotation.z += (0.06 + j3 * 0.05) * k;
        head.rotation.z += j2 * 0.06 * k;
        head.rotation.x += j1 * 0.05 * k;
        jaw.scale.set(1.0, 0.72 + j3 * 0.04 * k, 1.2 + j1 * 0.05 * k);
        cigar.rotation.z += (0.3 + j1 * 0.15) * k;
        chest.scale.y *= 1 - 0.04 * k;
        mouthS = 1 + 1.3 * k;
        F.brows.forEach((b, i) => { b.position.y -= 0.012 * k; b.rotation.z += (i ? -1 : 1) * 0.12 * k; });
        const fl = Math.floor(s / 0.035);
        if (s > 0.02 && s < 0.32 && fl % 2 === 0) {
          flash.visible = true;
          flash.scale.setScalar(0.8 + ((fl * 37) % 5) * 0.1);
          fStar.rotation.z = fl * 0.9;
        }
      } else jaw.scale.set(1, 0.72, 1.2);
      spinA += spinV * dt;
      spin.rotation.x = spinA;

      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 50, 9) * 0.025;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.12], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.7], [0.2, 0.7], [0.3, 0]]));
        cigar.rotation.z -= kf(h, [[0, 0], [0.05, 0.5], [0.3, 0]]);
      }
      placePose(body, st.get('place'));
      F.blink(blink);
      F.mouth.scale.set(1, mouthS, 1);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

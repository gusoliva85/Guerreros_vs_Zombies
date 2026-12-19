// "Sargento Ráfaga" — artillero rechoncho y bonachón: gorro de lana mostaza con gafas de motorista,
// mostacho pelirrojo enorme, camisa con las mangas remangadas y una caja de munición a la espalda
// que alimenta por una manga flexible su ametralladora rotativa (los cañones giran al disparar).
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL, CAMO_OLIVE,
  mesh, grp, sph, lumpy, cyl, lathe, tube, torus, rep, starGeo, makeArm, mitten, legsAndBoots, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, clothTexture,
  fabricTex, smoothLathe, bootTex, laceTex, pouch, grenade, grenadeTex, rivets,
} from './_comun.js';

function knitTex() {
  return paintedTexture('gunnerKnit', 128, (g, s) => {
    g.fillStyle = '#d29a32'; g.fillRect(0, 0, s, s);
    // canalé vertical: columnas de "uves" de punto
    const n = 8, w = s / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = 'rgba(120,70,10,0.35)'; g.fillRect(i * w + w * 0.82, 0, w * 0.18, s);
      g.strokeStyle = 'rgba(255,235,170,0.35)'; g.lineWidth = 2;
      for (let y = 0; y < s; y += w * 0.6) { g.beginPath(); g.moveTo(i * w + w * 0.12, y); g.lineTo(i * w + w * 0.42, y + w * 0.3); g.lineTo(i * w + w * 0.72, y); g.stroke(); }
    }
  }, { repeat: true });
}
function chuteTex() {
  return paintedTexture('feedChute', 64, (g, s) => {
    g.fillStyle = '#5a6630'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#3a4220'; g.fillRect(0, 0, s * 0.22, s);
    g.fillStyle = 'rgba(255,255,220,0.25)'; g.fillRect(s * 0.3, 0, s * 0.12, s);
  }, { repeat: true });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const camo = camoTexture(CAMO_OLIVE, 7);
  const mShirt = toon(0xffffff, { map: fabricTex('gunnerShirt', {
    base: '#617034', seed: 5, folds: 20, seamsU: [0.5], seamsV: [0.06],
    pockets: [{ u: 0.18, v: 0.6, w: 0.07, h: 0.15 }, { u: 0.32, v: 0.6, w: 0.07, h: 0.15 }],
    extra: (g, z) => {
      // tapeta con botones
      g.fillStyle = '#2a2418'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(z * 0.25, z * (0.28 + i * 0.13), 5, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(z * 0.262, z * 0.2); g.lineTo(z * 0.262, z * 0.9); g.stroke();
      // estarcido de unidad en la espalda
      g.fillStyle = 'rgba(20,24,8,0.7)'; g.font = `bold ${z * 0.05}px Arial Black, Arial`; g.textAlign = 'center';
      g.fillText('RÁFAGA', z * 0.75, z * 0.5);
    },
  }) });
  const mSleeve = toon(0xffffff, { map: rep(clothTexture('gunnerSleeve', '#617034', 'rgba(0,0,0,0.18)', 4), 1, 1) });
  const mRoll = toon(0x8a9650, { rimStrength: 0.35 });
  const mPants = toon(0xffffff, { map: rep(camo, 0.5, 0.6) });
  const mSkin = toon(PAL.skinTan, { rim: 0xffd8b0, rimStrength: 0.32 });
  const mBlush = toon(PAL.blush, { rimStrength: 0 });
  const mHair = toon(0xa8522a, { rimStrength: 0.35 });
  const mStache = toon(0xb85a2c, { rim: 0xffc890, rimStrength: 0.4 });
  const mCap = toon(0xffffff, { map: rep(knitTex(), 4, 1), rimStrength: 0.35 });
  const mCapCuff = toon(0xffffff, { map: rep(knitTex(), 6, 0.6), rimStrength: 0.35 });
  const mPom = toon(0x4e5a2a, { rimStrength: 0.4 });
  const mStrap = toon(0x2b2530, { rimStrength: 0.2 });
  const mLens = toon(0x9fe4ff, { rim: 0xffffff, rimStrength: 0.9, emissive: 0x1a4a6a });
  const mBoot = toon(0xffffff, { map: bootTex('sgt', '#3a2a24') }); const mSole = toon(PAL.sole);
  const mLace = toon(0xffffff, { map: laceTex('sgt', '#2e201a', '#c8b890') });
  const mKnee = toon(0x2b2530, { rimStrength: 0.4 });
  const mWeb = toon(0xffffff, { map: rep(clothTexture('webbing', '#7a6a3e', 'rgba(0,0,0,0.25)', 3), 6, 1) });
  const mPouch = toon(0x5d6b30); const mPouchD = toon(0x46522a);
  const mNade = toon(0xffffff, { map: grenadeTex() });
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
  const mBox = toon(0x5d6b30); const mBoxD = toon(0x46522a);
  const mChute = toon(0xffffff, { map: rep(chuteTex(), 14, 1), rimStrength: 0.35 });
  const mTape = toon(0x9a9aa0, { rimStrength: 0.2 });
  const mBrass = toon(PAL.brass, { rimStrength: 0.5 });
  const mGlove = toon(0x2b2530);
  const mGun = toon(0x3d4352, { rim: 0xc8d8ff, rimStrength: 0.45 }); const mGunL = toon(0x8a94a8, { rimStrength: 0.45 });
  const mRed = toon(0xd8322a); const mDark = toon(0x14101a, { rimStrength: 0 });
  const mTag = toon(0xd0d6e0, { rimStrength: 0.6 });
  const mFlash = glow(0xffc84a, 3.2, { transparent: true, additive: true, depthWrite: false });
  const mFlashCore = glow(0xfff6d8, 4, { transparent: true, additive: true, depthWrite: false });

  // ---------- Piernas ----------
  legsAndBoots(body, { legMat: mPants, bootMat: mBoot, soleMat: mSole, laceMat: mLace, kneeMat: mKnee, hipY: 0.17, gap: 0.1, legR: 0.068, bootScale: 1.18 });

  // ---------- Torso (barrigón) ----------
  const torso = grp(body, [0, 0.14, 0]);
  const chest = grp(torso);
  mesh(chest, smoothLathe([[0, -0.01], [0.16, -0.01], [0.205, 0.04], [0.228, 0.12], [0.228, 0.2], [0.2, 0.27], [0.13, 0.318], [0, 0.33]]), mShirt, [0, 0, 0], [0, 0, 0], [1, 1, 1.12]);
  // Cuello de la camisa
  for (const sz of [-1, 1]) mesh(chest, roundedBox(0.07, 0.014, 0.06, 0.007, 1), mShirt, [0.08, 0.3, sz * 0.055], [0, sz * 0.5, sz * -0.45]).userData.outlineThickness = 0.005;
  // Pantalón (cadera) y cinturón
  mesh(torso, lathe([[0, -0.03], [0.165, -0.03], [0.19, 0.02], [0.185, 0.07], [0, 0.07]], 22), mPants, [0, 0, 0], [0, 0, 0], [1, 1, 1.12]);
  mesh(torso, torus(0.198, 0.024, 8, 32), mWeb, [0, 0.055, 0], [Math.PI / 2, 0, 0], [1, 1.12, 1]);
  const buckle = grp(torso, [0.202, 0.055, 0]);
  mesh(buckle, roundedBox(0.024, 0.06, 0.085, 0.01, 2), mBrass);
  mesh(buckle, roundedBox(0.012, 0.034, 0.055, 0.006, 1), mDark, [0.007, 0, 0]).userData.noOutline = true;
  // Cartucheras y granadas
  pouch(torso, mPouch, mPouchD, [0.13, 0.04, 0.17], [0, -0.85, 0], 0.065, 0.07, 0.035, mBrass);
  pouch(torso, mPouch, mPouchD, [0.13, 0.04, -0.17], [0, 0.85, 0], 0.065, 0.07, 0.035, mBrass);
  grenade(torso, mNade, mGunL, [0.06, 0.07, 0.205], [0, -1.2, 0.1], 0.9);
  // Tirantes rectos de la mochila (no cruzados)
  for (const sz of [-1, 1]) mesh(chest, tube([[-0.17, 0.12, sz * 0.12], [-0.13, 0.3, sz * 0.12], [0.0, 0.335, sz * 0.13], [0.14, 0.27, sz * 0.12], [0.215, 0.13, sz * 0.105], [0.21, 0.07, sz * 0.1]], 0.016, 24, 5), mWeb);
  // Chapas
  mesh(chest, tube([[0.12, 0.3, -0.07], [0.215, 0.22, 0], [0.12, 0.3, 0.07]], 0.004, 12, 4), mTag).userData.noOutline = true;
  mesh(chest, roundedBox(0.01, 0.04, 0.028, 0.006, 1), mTag, [0.226, 0.205, 0.0]).userData.noOutline = true;
  // Hombros con manga
  for (const s of [-1, 1]) mesh(chest, sph(0.092, 16, 12), mSleeve, [0.0, 0.265, s * 0.2], [0, 0, 0], [1, 0.9, 1]);
  // Caja de munición a la espalda (alimenta el arma)
  const pack = grp(torso, [-0.25, 0.17, 0]);
  mesh(pack, roundedBox(0.13, 0.24, 0.27, 0.035, 2), mBoxT);
  mesh(pack, roundedBox(0.145, 0.035, 0.285, 0.014, 2), mBoxD, [0, 0.13, 0]);
  mesh(pack, tube([[0, 0.15, -0.06], [0, 0.19, 0], [0, 0.15, 0.06]], 0.009, 10, 5), mDark);
  for (const z of [-0.1, 0.1]) mesh(pack, roundedBox(0.04, 0.03, 0.03, 0.01, 1), mGunL, [0.0, 0.08, z * 1.33]).userData.noOutline = true;
  mesh(pack, roundedBox(0.06, 0.06, 0.06, 0.015, 1), mBox, [-0.01, -0.02, 0.15]);

  // ---------- Cabeza ----------
  const neck = grp(torso, [0.02, 0.3, 0]);
  mesh(neck, cyl(0.085, 0.1, 0.08, 14), mSkin, [0, 0.03, 0]);
  const head = grp(neck, [0.01, 0.17, 0]);
  const R = 0.18;
  mesh(head, sph(R, 32, 24), mSkin, [0, 0, 0], [0, 0, 0], [1, 1, 1.04]);
  // Mofletes y papada redondita
  const jaw = mesh(head, sph(0.155, 28, 18), mSkin, [0.04, -0.08, 0], [0, 0, 0], [1.0, 0.72, 1.2]);
  mesh(head, sph(0.06, 14, 10), mSkin, [0.14, -0.12, 0], [0, 0, 0], [0.8, 0.85, 1.3]);
  const F = buildFace(head, mSkin, {
    R, eyeSize: 0.052, eyeGap: 0.072, eyeY: 0.1, iris: 0x2a5a3a, pupil: 0.9,
    lidMat: mSkin, lid: 0.3, lidTilt: -0.15,
    browMat: mHair, browY: 0.36, browX: 0.34, browTilt: 0.12, browLen: 0.07, browThick: 0.022,
    noseR: 0.05, noseY: -0.1, earR: 0.05, blushMat: mBlush, blushY: -0.15,
    mouth: 'grin', mouthY: -0.44, mouthW: 0.062, mouthH: 0.55, mouthX: 0.0, mouthRoll: 0, mouthOut: 0.03,
  });
  // Mostacho pelirrojo enorme (dos mechones que se mueven)
  const stache = F.place(grp(F.face), 0, -0.27, 0.025);
  const tufts = [];
  for (const s of [-1, 1]) {
    const piv = grp(stache, [s * 0.008, 0, 0]);
    const t1 = mesh(piv, lumpy(sph(0.038, 14, 10), 0.12, 30, s + 3), mStache, [s * 0.045, -0.006, 0], [0, 0, s * -0.35], [1.6, 0.85, 0.75]);
    mesh(piv, sph(0.024, 10, 8), mStache, [s * 0.095, -0.03, -0.005], [0, 0, s * -0.7], [1.3, 0.8, 0.7]);
    t1.userData.outlineThickness = 0.008;
    tufts.push(piv);
  }
  // Patillas
  for (const s of [-1, 1]) mesh(head, sph(0.03, 10, 8), mHair, [-0.01, -0.0, s * R * 0.98], [0, 0, 0], [0.8, 1.4, 0.4]);
  // Gorro de lana con vuelta, pompón y gafas de motorista
  const cap = grp(head, [0, 0, 0], [0, 0, 0.12]);
  mesh(cap, lumpy(new THREE.SphereGeometry(R * 1.07, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), 0.04, 18, 2), mCap, [-0.005, 0.03, 0], [0, 0, 0], [1, 1.12, 1.04]);
  mesh(cap, cyl(R * 1.1, R * 1.13, 0.075, 28, false), mCapCuff, [0, R * 0.4, 0], [0, 0, 0], [1, 1, 1.04]);
  const pom = mesh(cap, lumpy(sph(0.048, 14, 10), 0.22, 40, 5), mPom, [-0.02, R * 1.2, 0]);
  const gog = grp(cap, [R * 1.08, R * 0.68, 0], [0, 0, -0.35]);
  mesh(cap, torus(R * 1.11, 0.012, 6, 28), mStrap, [0, R * 0.68, 0], [Math.PI / 2, 0, 0], [1, 1.04, 1]).userData.noOutline = true;
  for (const z of [-0.05, 0.05]) {
    mesh(gog, cyl(0.04, 0.042, 0.03, 18), mGunL, [0.0, 0, z], [0, 0, Math.PI / 2]);
    mesh(gog, cyl(0.03, 0.03, 0.01, 18), mLens, [0.016, 0, z], [0, 0, Math.PI / 2]).userData.noOutline = true;
  }
  mesh(gog, roundedBox(0.02, 0.016, 0.03, 0.006, 1), mGunL, [0.004, 0, 0]);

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
  // boca de alimentación y manga flexible que viene de la caja de la espalda
  mesh(gun, roundedBox(0.07, 0.06, 0.04, 0.012, 1), mGun, [-0.13, 0.04, 0.075]);
  mesh(gun, tube([[-0.13, 0.05, 0.09], [-0.17, 0.12, 0.15], [-0.27, 0.16, 0.13], [-0.36, 0.13, 0.04], [-0.39, 0.1, -0.04]], 0.026, 28, 8), mChute);
  for (const p of [[-0.13, 0.05, 0.09]]) mesh(gun, cyl(0.032, 0.032, 0.02, 12), mGunL, p, [0.6, 0, 0.3]);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.44, 0, 0); gun.add(muzzle);
  const flash = grp(gun, [0.46, 0, 0]);
  const fStar = mesh(flash, starGeo(0.14, 0.05, 6), mFlash, [0.02, 0, 0], [0, -0.6, 0]);
  mesh(flash, sph(0.055, 12, 8), mFlashCore, [0.03, 0, 0], [0, 0, 0], [1.8, 1, 1]);
  flash.visible = false;

  // ---------- Brazos (mangas remangadas) ----------
  const handR = mitten(gun, mGlove, 0.058, 1, [-0.17, -0.09, 0.06], { fingerMat: mSkin, knuckle: mKnee });
  const handL = mitten(gun, mGlove, 0.058, -1, [0.04, -0.09, -0.03], { fingerMat: mSkin, knuckle: mKnee });
  mesh(gun, capsule(0.022, 0.06, 4, 10), mDark, [0.04, -0.09, -0.01]);
  const shR = new THREE.Object3D(); shR.position.set(0.0, 0.27, 0.2); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0.0, 0.27, -0.2); torso.add(shL);
  const armR = makeArm(body, shR, handR, mSleeve, mSkin, { r: 0.05, sleeve: 0.5, sleeveR: 1.35, cuff: mRoll, cuffAt: 0.47, cuffR: 0.066 });
  const armL = makeArm(body, shL, handL, mSleeve, mSkin, { r: 0.05, sleeve: 0.5, sleeveR: 1.35, cuff: mRoll, cuffAt: 0.47, cuffR: 0.066 });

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
      // --- idle: bonachón; barriga que respira, cabeceo alegre, mostacho que se menea ---
      const br = Math.sin(t * 1.8);
      chest.scale.set(1 + br * 0.02, 1 + br * 0.015, 1 + br * 0.025);
      torso.rotation.set(Math.sin(t * 0.9) * 0.03, 0, -0.03 + br * 0.015);
      const nod = Math.pow(Math.max(0, Math.sin(t * 4.2)), 6);
      head.rotation.set(0, -0.42 + Math.sin(t * 0.5) * 0.08, 0.06 - nod * 0.06);
      gunPivot.position.set(0.17, 0.06 + br * 0.006, 0.11);
      gunPivot.rotation.set(0, 0.3, -0.04 + br * 0.01);
      const wig = Math.sin(t * 2.4) * 0.08 + nod * 0.08;
      tufts[0].rotation.z = wig; tufts[1].rotation.z = -wig;
      stache.scale.set(1, 1, 1);
      pom.position.y = R * 1.2 + nod * 0.012;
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
        tufts[0].rotation.z += (0.25 + j1 * 0.15) * k; tufts[1].rotation.z -= (0.25 + j1 * 0.15) * k;
        pom.position.y += Math.abs(j2) * 0.02 * k;
        chest.scale.y *= 1 - 0.04 * k;
        mouthS = 1 + 1.3 * k;
        F.brows.forEach((b, i) => { b.position.y += 0.01 * k; b.rotation.z += (i ? 1 : -1) * 0.08 * k; });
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
        const d = kf(h, [[0, 0], [0.05, 0.4], [0.3, 0]]);
        tufts[0].rotation.z -= d; tufts[1].rotation.z += d;
      }
      placePose(body, st.get('place'));
      F.blink(blink);
      F.mouth.scale.set(1, mouthS, 1);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

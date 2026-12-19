// "Soldado Gatillo" — recluta novato chibi: casco enorme que se le cae sobre los ojos,
// pistola desproporcionada, sonrisa nerviosa y una gota de sudor permanente.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, PAL, CAMO_OLIVE,
  paintedTexture, mesh, grp, sph, cyl, lathe, tube, torus, rep, starGeo, makeArm, mitten, legsAndBoots, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, chevronPatch, clothTexture,
  fabricTex, smoothLathe, bootTex, laceTex, pouch, grenade, grenadeTex, rivets,
} from './_comun.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales (por instancia) ----------
  const camo = camoTexture(CAMO_OLIVE, 3);
  const shirtTex = fabricTex('pistolero', {
    camo: CAMO_OLIVE, seed: 3, tile: 4, tileY: 2, seamsU: [0.5], seamsV: [0.18], folds: 18,
    pockets: [{ u: 0.19, v: 0.62, w: 0.075, h: 0.17 }, { u: 0.31, v: 0.62, w: 0.075, h: 0.17 }],
    extra: (g, z) => {
      // cinta de nombre sobre el bolsillo del lado cámara
      g.fillStyle = '#e8dcb8'; g.fillRect(z * 0.145, z * 0.2, z * 0.09, z * 0.045);
      g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2; g.strokeRect(z * 0.145, z * 0.2, z * 0.09, z * 0.045);
      g.fillStyle = '#2a2418'; g.font = `bold ${z * 0.03}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('GATILLO', z * 0.19, z * 0.224, z * 0.085);
      // botones de la tapeta
      g.fillStyle = '#2a2418'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(z * 0.25, z * (0.3 + i * 0.13), 5, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(z * 0.262, z * 0.25); g.lineTo(z * 0.262, z * 0.85); g.stroke();
    },
  });
  const mShirt = toon(0xffffff, { map: shirtTex });
  const mSleeve = toon(0xffffff, { map: rep(camo, 0.6, 0.5) });
  const mPants = toon(0xffffff, { map: rep(camo, 0.5, 0.6) });
  const helmetTex = paintedTexture('helmetNet', 512, (g, z) => {
    const img = camoTexture(['#7f9142', '#5d6b2c', '#a7a960', '#424a26'], 11).image;
    for (let x = 0; x < 3; x++) g.drawImage(img, x * z / 3, 0, z / 3 + 1, z);
    const gr = g.createLinearGradient(0, 0, 0, z); gr.addColorStop(0, 'rgba(255,255,230,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0.25)');
    g.fillStyle = gr; g.fillRect(0, 0, z, z);
    g.strokeStyle = 'rgba(40,32,18,0.75)'; g.lineWidth = 3;
    for (let i = -12; i < 24; i++) {
      g.beginPath(); g.moveTo(i * z / 12, 0); g.lineTo(i * z / 12 + z * 0.5, z); g.stroke();
      g.beginPath(); g.moveTo(i * z / 12, 0); g.lineTo(i * z / 12 - z * 0.5, z); g.stroke();
    }
    g.fillStyle = 'rgba(40,32,18,0.9)';
    for (let i = 0; i < 24; i++) for (let j = 0; j < 12; j++) { g.beginPath(); g.arc(i * z / 24 + (j % 2) * z / 48, j * z / 12, 3.5, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(230,230,210,0.55)'; g.lineWidth = 1.6;
    [[0.1, 0.6, 0.18, 0.55], [0.32, 0.7, 0.36, 0.62], [0.62, 0.5, 0.7, 0.56], [0.8, 0.72, 0.84, 0.66], [0.45, 0.35, 0.5, 0.4]].forEach(([x1, y1, x2, y2]) => { g.beginPath(); g.moveTo(x1 * z, y1 * z); g.lineTo(x2 * z, y2 * z); g.stroke(); });
  });
  const mHelmet = toon(0xffffff, { map: helmetTex, rimStrength: 0.4 });
  const mHelmetRim = toon(0x55612b);
  const mSkin = toon(PAL.skinLight, { rim: 0xffe0c8, rimStrength: 0.32 });
  const mBlush = toon(PAL.blush, { rimStrength: 0 });
  const mBrow = toon(0x6b3d1e);
  const mFreckle = toon(0xc07850, { rimStrength: 0 });
  const mBoot = toon(0xffffff, { map: bootTex('rec', '#4a3328') }); const mSole = toon(PAL.sole);
  const mLace = toon(0xffffff, { map: laceTex('rec', '#3e2a20', '#e0d0a8') });
  const mBelt = toon(0xffffff, { map: rep(clothTexture('webbing', '#7a6a3e', 'rgba(0,0,0,0.25)', 3), 6, 1) });
  const mBrass = toon(PAL.brass, { rimStrength: 0.5 });
  const mKhaki = toon(0xffffff, { map: rep(clothTexture('canvas', '#b8a26a', 'rgba(0,0,0,0.2)', 4), 1, 1) });
  const mKhakiD = toon(0x8f7c4a);
  const mStrap = toon(0x5a4a2a);
  const mNade = toon(0xffffff, { map: grenadeTex() });
  const slideTex = paintedTexture('slidePist', 256, (g, z) => {
    g.fillStyle = '#4a5268'; g.fillRect(0, 0, z, z);
    const gr = g.createLinearGradient(0, 0, 0, z); gr.addColorStop(0, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)'); g.fillStyle = gr; g.fillRect(0, 0, z, z);
    g.fillStyle = 'rgba(10,10,20,0.6)'; for (let i = 0; i < 7; i++) g.fillRect(z * (0.04 + i * 0.03), z * 0.15, z * 0.014, z * 0.7);
    g.fillStyle = '#14101a'; g.fillRect(z * 0.4, z * 0.12, z * 0.2, z * 0.22);
    g.fillStyle = 'rgba(220,230,255,0.55)'; g.font = `bold ${z * 0.13}px Arial`; g.fillText('GV-45', z * 0.62, z * 0.75);
    g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2; g.strokeRect(3, 3, z - 6, z - 6);
  });
  const gripTex = paintedTexture('gripPist', 128, (g, z) => {
    g.fillStyle = '#a85a2a'; g.fillRect(0, 0, z, z);
    g.strokeStyle = 'rgba(60,24,8,0.55)'; g.lineWidth = 2;
    for (let i = -10; i < 20; i++) { g.beginPath(); g.moveTo(i * 10, 0); g.lineTo(i * 10 + z, z); g.stroke(); g.beginPath(); g.moveTo(i * 10, z); g.lineTo(i * 10 + z, 0); g.stroke(); }
    g.strokeStyle = 'rgba(40,16,4,0.8)'; g.lineWidth = 6; g.strokeRect(6, 6, z - 12, z - 12);
    g.fillStyle = '#d8d8e0'; for (const [x, y] of [[0.5, 0.2], [0.5, 0.8]]) { g.beginPath(); g.arc(x * z, y * z, 7, 0, 7); g.fill(); g.strokeStyle = '#555'; g.lineWidth = 2; g.beginPath(); g.moveTo(x * z - 5, y * z); g.lineTo(x * z + 5, y * z); g.stroke(); }
  });
  const mGun = toon(0xffffff, { map: slideTex, rim: 0xc8d8ff, rimStrength: 0.45 }); const mGunL = toon(0x7d889e, { rimStrength: 0.4 });
  const mGunM = toon(0x434a5e, { rim: 0xc8d8ff, rimStrength: 0.45 });
  const mGrip = toon(0xffffff, { map: gripTex }); const mDark = toon(0x14101a, { rimStrength: 0 });
  const mTape = toon(0xb8b4a8, { rimStrength: 0.2 });
  const mOrange = toon(0xff8a24, { emissive: 0x6a2a00 });
  const mSweat = toon(0x9fe0ff, { rim: 0xffffff, rimStrength: 0.8, emissive: 0x1a4a6a });
  const mPatch = toon(0xffffff, { map: chevronPatch('pistolero', '#3d4524', '#f2c23a', 1) });
  const mTag = toon(0xd0d6e0, { rimStrength: 0.6 });
  const mLeaf = toon(0x6a9a2a);
  const mFlash = glow(0xffd36a, 3.2, { transparent: true, additive: true, depthWrite: false });
  const mFlashCore = glow(0xfff6d8, 4, { transparent: true, additive: true, depthWrite: false });

  // ---------- Piernas ----------
  legsAndBoots(body, { legMat: mPants, bootMat: mBoot, soleMat: mSole, laceMat: mLace, hipY: 0.15, gap: 0.075, legR: 0.052 });

  // ---------- Torso ----------
  const torso = grp(body, [0, 0.12, 0]);
  const tMesh = mesh(torso, smoothLathe([[0, 0], [0.105, 0.0], [0.142, 0.035], [0.152, 0.1], [0.145, 0.165], [0.118, 0.22], [0.07, 0.262], [0, 0.272]]), mShirt);
  tMesh.scale.set(1, 1, 1.05);
  mesh(torso, torus(0.148, 0.022, 8, 32), mBelt, [0, 0.045, 0], [Math.PI / 2, 0, 0], [1, 1.05, 1]);
  const buckle = grp(torso, [0.155, 0.045, 0]);
  mesh(buckle, roundedBox(0.022, 0.054, 0.07, 0.01, 2), mBrass);
  mesh(buckle, roundedBox(0.012, 0.03, 0.044, 0.006, 1), mDark, [0.006, 0, 0]).userData.noOutline = true;
  mesh(buckle, roundedBox(0.008, 0.008, 0.05, 0.003, 1), mBrass, [0.012, 0, -0.005]).userData.noOutline = true;
  // Tirantes en Y
  for (const sz of [-1, 1]) mesh(torso, tube([[0.13, 0.05, sz * 0.07], [0.14, 0.16, sz * 0.085], [0.07, 0.245, sz * 0.09], [-0.04, 0.25, sz * 0.08], [-0.11, 0.17, sz * 0.05]], 0.012, 20, 5), mBelt);
  // Cartucheras y granada
  pouch(torso, mKhaki, mKhakiD, [0.11, 0.035, 0.11], [0, -0.75, 0], 0.055, 0.055, 0.03, mBrass);
  pouch(torso, mKhaki, mKhakiD, [0.11, 0.035, -0.11], [0, 0.75, 0], 0.055, 0.055, 0.03, mBrass);
  grenade(torso, mNade, mGunL, [0.135, 0.16, 0.085], [0, -0.6, 0.15], 0.9);
  // Cantimplora con funda
  const cant = mesh(torso, capsule(0.04, 0.035, 8, 16), mKhaki, [-0.02, 0.03, 0.165], [0.25, 0, 0]);
  mesh(cant, cyl(0.016, 0.018, 0.025, 10), mGunL, [0, 0.06, 0]).userData.noOutline = true;
  mesh(cant, torus(0.041, 0.006, 6, 18), mKhakiD, [0, 0.0, 0], [Math.PI / 2, 0, 0]).userData.noOutline = true;
  // Mochila con petate y correas
  const pack = grp(torso, [-0.15, 0.15, 0]);
  mesh(pack, roundedBox(0.12, 0.17, 0.2, 0.04, 2), mKhaki);
  mesh(pack, roundedBox(0.05, 0.08, 0.16, 0.02, 2), mKhakiD, [-0.06, -0.02, 0]);
  for (const z of [-0.05, 0.05]) mesh(pack, roundedBox(0.125, 0.012, 0.02, 0.004, 1), mBelt, [0.002, 0.04, z]).userData.outlineThickness = 0.004;
  const roll = mesh(torso, capsule(0.045, 0.2, 8, 14), toon(0x7a6034), [-0.17, 0.27, 0], [Math.PI / 2, 0, 0]);
  for (const y of [-0.07, 0.07]) mesh(roll, torus(0.046, 0.006, 6, 16), mBelt, [0, y, 0], [Math.PI / 2, 0, 0]).userData.noOutline = true;
  // Parche y chapa de identificación
  mesh(torso, roundedBox(0.008, 0.05, 0.05, 0.004, 1), mPatch, [0.02, 0.19, 0.145], [0, -1.35, 0]).userData.noOutline = true;
  mesh(torso, tube([[0.1, 0.25, -0.07], [0.15, 0.17, 0], [0.1, 0.25, 0.07]], 0.004, 12, 4), mTag).userData.noOutline = true;
  mesh(torso, roundedBox(0.008, 0.035, 0.024, 0.006, 1), mTag, [0.15, 0.155, 0.0]).userData.noOutline = true;
  // Cuello de la camisa
  for (const sz of [-1, 1]) mesh(torso, roundedBox(0.06, 0.012, 0.05, 0.006, 1), mShirt, [0.06, 0.255, sz * 0.045], [0, sz * 0.5, sz * -0.4]).userData.outlineThickness = 0.005;

  // ---------- Cabeza ----------
  const neck = grp(torso, [0.01, 0.265, 0]);
  const head = grp(neck, [0, 0.18, 0]);
  const R = 0.205;
  const skull = mesh(head, sph(R, 32, 24), mSkin, [0, 0, 0], [0, 0, 0], [1, 0.96, 1.02]);
  const F = buildFace(head, mSkin, {
    R, eyeSize: 0.072, eyeGap: 0.082, eyeY: -0.12, eyeOut: 0.004, pupil: 0.78, iris: 0x2a1a10,
    browMat: mBrow, browY: 0.2, browX: 0.42, browTilt: -0.35, browLen: 0.05, browThick: 0.013,
    noseR: 0.032, noseY: -0.27, blushMat: mBlush,
    mouth: 'grin', mouthY: -0.46, mouthW: 0.062, mouthH: 0.7, mouthRoll: 0.14, mouthX: -0.08,
  });
  // Pecas
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) {
    const f = F.place(mesh(F.face, sph(0.0055, 6, 5), mFreckle), sx * (0.4 + i * 0.07), -0.2 + (i % 2) * 0.045, -0.001);
    f.scale.set(1, 1, 0.3); f.userData.noOutline = true;
  }
  // Gota de sudor (lado cámara)
  const drop = mesh(head, lathe([[0, 0.05], [0.012, 0.03], [0.022, 0.008], [0.02, -0.01], [0.01, -0.02], [0, -0.022]], 12), mSweat, [0.06, 0.02, 0.2], [0.3, 0, -0.2]);
  drop.scale.setScalar(1.3);
  // Casco con red, rayones, remaches y ramitas
  const helmet = grp(head, [-0.01, 0.1, 0]);
  const helmetIn = grp(helmet);
  mesh(helmetIn, new THREE.SphereGeometry(0.245, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), mHelmet, [0, 0.0, 0], [0, 0, 0], [1.02, 0.9, 1]);
  mesh(helmetIn, lathe([[0.238, 0.01], [0.262, -0.012], [0.284, -0.03], [0.272, -0.04], [0.236, -0.02]], 32), mHelmetRim);
  mesh(helmetIn, torus(0.243, 0.014, 6, 32), toon(0x3b3022), [0, 0.06, 0], [Math.PI / 2, 0, 0], [1, 1, 1]);
  rivets(helmetIn, mGunL, [[0.0, 0.02, 0.247], [0.0, 0.02, -0.247], [-0.247, 0.02, 0]], 0.009);
  for (const [x, z, a] of [[-0.1, 0.2, 0.5], [-0.16, 0.16, 0.9], [-0.05, -0.22, -0.4]]) {
    const lf = mesh(helmetIn, new THREE.ConeGeometry(0.018, 0.1, 5), mLeaf, [x, 0.12, z], [a * 0.4, 0, 0.5 + a * 0.3], [1, 1, 0.35]);
    lf.userData.outlineThickness = 0.005;
  }
  // Carta de la suerte con un trébol de cuatro hojas, metida en la banda del casco
  const card = mesh(helmetIn, roundedBox(0.075, 0.1, 0.008, 0.01, 1), toon(0xfff6e8), [0.06, 0.1, 0.22], [0, 0.2, 0.25]);
  const clover = grp(card, [0, 0.004, 0.006]); clover.scale.setScalar(0.85);
  const mClover = toon(0x46a82a, { rimStrength: 0 });
  mesh(clover, cyl(0.004, 0.004, 0.04, 6), toon(0x3f8a22), [0.004, -0.03, 0], [0, 0, -0.2]).userData.noOutline = true;
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    mesh(clover, sph(0.021, 10, 8), mClover, [Math.cos(a) * 0.02, Math.sin(a) * 0.02, 0], [0, 0, a], [1.2, 0.95, 0.3]).userData.noOutline = true;
  }
  // Barboquejo suelto con hebillas
  mesh(helmetIn, tube([[-0.03, -0.02, 0.22], [0.04, -0.2, 0.17], [0.12, -0.37, 0], [0.04, -0.2, -0.17], [-0.03, -0.02, -0.22]], 0.008, 28, 5), mStrap);
  mesh(helmetIn, roundedBox(0.02, 0.022, 0.008, 0.004, 1), mBrass, [0.045, -0.2, 0.172], [0, -0.5, 0.6]).userData.noOutline = true;

  // ---------- Pistola enorme ----------
  const gunPivot = grp(torso, [0.14, 0.13, 0.06]);
  const gun = grp(gunPivot, [0.06, 0.02, 0]);
  mesh(gun, roundedBox(0.32, 0.09, 0.075, 0.028, 3), mGun, [0.07, 0.05, 0]);
  mesh(gun, roundedBox(0.26, 0.018, 0.04, 0.008, 1), mGunL, [0.08, 0.098, 0]);
  mesh(gun, roundedBox(0.18, 0.012, 0.077, 0.005, 1), mOrange, [0.1, 0.03, 0]).userData.noOutline = true;
  mesh(gun, roundedBox(0.25, 0.055, 0.068, 0.02, 2), mGunM, [0.04, -0.012, 0]);
  mesh(gun, cyl(0.032, 0.032, 0.06, 18), mGunL, [0.245, 0.05, 0], [0, 0, Math.PI / 2]);
  mesh(gun, torus(0.03, 0.006, 6, 18), mGunM, [0.274, 0.05, 0], [0, Math.PI / 2, 0]).userData.noOutline = true;
  mesh(gun, cyl(0.019, 0.019, 0.01, 12), mDark, [0.276, 0.05, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  mesh(gun, roundedBox(0.085, 0.16, 0.064, 0.028, 2), mGrip, [-0.055, -0.08, 0], [0, 0, -0.28]);
  mesh(gun, roundedBox(0.09, 0.03, 0.066, 0.012, 2), mTape, [-0.035, -0.06, 0], [0, 0, -0.28]).userData.outlineThickness = 0.005;
  mesh(gun, roundedBox(0.075, 0.022, 0.06, 0.008, 1), mGunM, [-0.03, -0.163, 0], [0, 0, -0.28]);
  mesh(gun, torus(0.032, 0.008, 6, 16, Math.PI), mGunM, [0.025, -0.04, 0], [0, 0, Math.PI]);
  mesh(gun, roundedBox(0.012, 0.03, 0.012, 0.004, 1), mDark, [0.02, -0.045, 0], [0, 0, 0.3]).userData.noOutline = true;
  mesh(gun, roundedBox(0.035, 0.035, 0.03, 0.01, 1), mGunM, [-0.09, 0.09, 0], [0, 0, 0.4]);
  mesh(gun, roundedBox(0.02, 0.025, 0.018, 0.006, 1), mOrange, [0.21, 0.11, 0]).userData.noOutline = true;
  mesh(gun, roundedBox(0.022, 0.02, 0.05, 0.006, 1), mGunM, [-0.07, 0.105, 0]);
  rivets(gun, mGunL, [[0.18, -0.01, 0.035], [-0.05, -0.01, 0.035], [0.05, 0.075, 0.039]], 0.006);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.29, 0.05, 0); gun.add(muzzle);
  const flash = grp(gun, [0.31, 0.05, 0]);
  const fStar = mesh(flash, starGeo(0.12, 0.05, 7), mFlash, [0.02, 0, 0], [0, -0.6, 0]);
  mesh(flash, sph(0.05, 12, 8), mFlashCore, [0.02, 0, 0], [0, 0, 0], [1.6, 1, 1]);
  flash.visible = false;

  // ---------- Manos y brazos ----------
  const handR = mitten(gun, mSkin, 0.05, 1, [-0.06, -0.075, 0.05]);
  const handL = mitten(gun, mSkin, 0.05, -1, [-0.02, -0.1, -0.05]);
  const shR = new THREE.Object3D(); shR.position.set(0.01, 0.21, 0.125); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0.01, 0.21, -0.125); torso.add(shL);
  const mCuffP = toon(0x5d6b2c);
  const armR = makeArm(body, shR, handR, mSleeve, mSkin, { r: 0.036, sleeve: 0.55, cuff: mCuffP, cuffAt: 0.52, cuffR: 0.044 });
  const armL = makeArm(body, shL, handL, mSleeve, mSkin, { r: 0.036, sleeve: 0.55, cuff: mCuffP, cuffAt: 0.52, cuffR: 0.044 });

  finish(root);

  // ---------- Animación ----------
  const st = actions({ shoot: 0.4, hurt: 0.3, place: 0.42 });
  const base = { headYaw: -0.3 };
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      // --- idle: nervioso, respiración rápida, pistola temblorosa, casco que se escurre ---
      body.position.set(0, 0, 0); body.rotation.set(0, -0.4, 0); body.scale.set(1, 1, 1);
      const br = Math.sin(t * 3.2);
      torso.scale.set(1 + br * 0.012, 1 + br * 0.025, 1 + br * 0.012);
      torso.rotation.set(Math.sin(t * 1.3) * 0.03, 0, -0.04 + Math.sin(t * 1.6) * 0.02);
      gunPivot.rotation.set(Math.sin(t * 27) * 0.012, 0.3 + Math.sin(t * 2.1) * 0.05, -0.05 + Math.sin(t * 31) * 0.01 + br * 0.02);
      gunPivot.position.set(0.15, 0.085, 0.07);
      const cyc = (t % 4.6) / 4.6;
      let slip = Math.min(1, cyc / 0.82);
      let headUp = 0;
      if (cyc > 0.82) { const u = (cyc - 0.82) / 0.18; slip = 1 - Math.min(1, u * 3); headUp = Math.sin(Math.min(1, u * 1.4) * Math.PI) * 0.28; }
      helmet.rotation.set(0, 0, 0.03 - slip * 0.18 + headUp * 0.4);
      helmet.position.set(-0.01, 0.1 - slip * 0.025, 0);
      head.rotation.set(Math.sin(t * 0.9) * 0.05, base.headYaw + Math.sin(t * 0.55) * 0.12 * Math.pow(Math.abs(Math.sin(t * 0.55)), 4), headUp + Math.sin(t * 3.2 + 0.6) * 0.02);
      drop.position.y = 0.02 - ((t * 0.05) % 0.03);
      let blink = blinkAt(t, seed);
      let eyeS = 1, mouthS = 1;
      F.brows.forEach((b, i) => { b.position.y = b.userData.baseY; b.rotation.z = b.userData.baseRoll; });

      // --- disparo: anticipación, culatazo hacia arriba, el casco salta ---
      const s = st.get('shoot');
      flash.visible = false;
      if (s != null) {
        const kick = kf(s, [[0, 0], [0.04, -0.12], [0.07, 0.78], [0.16, 0.45], [0.26, -0.1], [0.34, 0.04], [0.4, 0]]);
        const back = kf(s, [[0, 0], [0.04, 0.015], [0.07, -0.09], [0.2, -0.03], [0.4, 0]]);
        gunPivot.rotation.z += kick;
        gunPivot.position.x += back;
        gunPivot.position.y += kick * 0.04;
        const lean = kf(s, [[0, 0], [0.04, -0.06], [0.08, 0.28], [0.22, 0.1], [0.32, -0.05], [0.4, 0]]);
        body.rotation.z += lean * 0.6;
        torso.rotation.z += lean * 0.5;
        body.position.x += kf(s, [[0, 0], [0.07, 0], [0.14, -0.04], [0.4, 0]]);
        const sq = kf(s, [[0, 1], [0.04, 0.94], [0.08, 1.08], [0.16, 0.97], [0.4, 1]]);
        body.scale.set(2 - sq, sq, 2 - sq);
        helmet.position.y += kf(s, [[0, 0], [0.07, 0], [0.12, 0.09], [0.22, -0.01], [0.28, 0.01], [0.34, 0]]);
        helmet.rotation.z += kf(s, [[0, 0], [0.07, 0], [0.13, 0.35], [0.24, -0.15], [0.32, 0.03], [0.4, 0]]);
        head.rotation.z += kf(s, [[0, 0], [0.08, 0], [0.12, 0.22], [0.25, -0.05], [0.4, 0]]);
        eyeS = kf(s, [[0, 1], [0.03, 0.6], [0.07, 1.35], [0.25, 1.2], [0.4, 1]]);
        blink = Math.max(blink * 0, s < 0.05 ? 0.55 : 0);
        mouthS = kf(s, [[0, 1], [0.07, 1.6], [0.3, 1.2], [0.4, 1]]);
        if (s > 0.045 && s < 0.12) {
          flash.visible = true;
          const u = (s - 0.045) / 0.075;
          flash.scale.setScalar(0.6 + u * 0.9); fStar.rotation.z = u * 0.8;
          mFlash.opacity = 1 - u * 0.7; mFlashCore.opacity = 1 - u;
        }
        F.brows.forEach((b) => { b.position.y += kf(s, [[0, 0], [0.07, 0.025], [0.4, 0]]); });
      }
      // --- herido: sacudida, ojos apretados ---
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.18], [0.3, 0]]);
        body.rotation.x += wobble(h, 40, 8) * 0.08;
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]]));
        helmet.position.y += kf(h, [[0, 0], [0.06, 0.06], [0.15, 0], [0.3, 0]]);
        mouthS = 1.4;
      }
      if (placePose(body, st.get('place'))) blink = Math.max(blink, st.get('place') < 0.15 ? 0.7 : 0);

      F.eyes.scale.setScalar(eyeS);
      F.blink(blink);
      F.mouth.scale.set(1, mouthS, 1);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

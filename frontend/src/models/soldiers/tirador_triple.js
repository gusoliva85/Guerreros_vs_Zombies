// "Tiradora Tridente" — soldado entusiasta con casco de tres franjas naranjas y un arma de tres cañones
// en abanico (uno por fila: hacia el fondo, al frente y hacia la cámara). Sonrisa de "¡tres por uno!".
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, PAL, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, starGeo, makeArm, mitten, legsAndBoots, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, clothTexture, chevronPatch,
  fabricTex, smoothLathe, bootTex, laceTex, pouch, grenade, grenadeTex, rivets,
} from './_comun.js';
import { bake, xf, merge, openMouth, lashes, setLid, metalTex, SPIN, report } from './_comun2.js';

const CAMO = ['#7a8a44', '#56632c', '#a8a464', '#3d4524'];

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const camo = camoTexture(CAMO, 31);
  const mShirt = toon(0xffffff, { map: fabricTex('tridente', {
    camo: CAMO, seed: 31, tile: 4, tileY: 2, seamsU: [0.5], seamsV: [0.18, 0.62], folds: 18,
    pockets: [{ u: 0.18, v: 0.5, w: 0.08, h: 0.15 }, { u: 0.33, v: 0.5, w: 0.08, h: 0.15 }],
    extra: (g, z) => {
      g.fillStyle = '#e8dcb8'; g.fillRect(z * 0.21, z * 0.27, z * 0.09, z * 0.04);
      g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2; g.strokeRect(z * 0.21, z * 0.27, z * 0.09, z * 0.04);
      g.fillStyle = '#2a2418'; g.font = `bold ${z * 0.026}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('TRIDENTE', z * 0.255, z * 0.291, z * 0.085);
      // cremallera de la chaqueta
      g.strokeStyle = '#2a2418'; g.lineWidth = 4; g.beginPath(); g.moveTo(z * 0.25, z * 0.32); g.lineTo(z * 0.25, z * 0.85); g.stroke();
      g.strokeStyle = '#c8c8c8'; g.setLineDash([3, 3]); g.lineWidth = 3; g.beginPath(); g.moveTo(z * 0.25, z * 0.32); g.lineTo(z * 0.25, z * 0.85); g.stroke(); g.setLineDash([]);
    },
  }) });
  const mSleeve = toon(0xffffff, { map: rep(camo, 0.6, 0.5) });
  const mPants = toon(0xffffff, { map: rep(camo, 0.5, 0.6) });
  const mSkin = toon(PAL.skinTan, { rim: 0xffd8b0, rimStrength: 0.32 });
  const mBlush = toon(PAL.blush, { rimStrength: 0 });
  const mHair = toon(0x2a1a22, { rim: 0x9a7aff, rimStrength: 0.4 });
  const mBrow = toon(0x24141a);
  const mLash = toon(0x1a1220, { rimStrength: 0 });
  const helmetTex = paintedTexture('helmetTri', 512, (g, z) => {
    g.fillStyle = '#5a6a2c'; g.fillRect(0, 0, z, z);
    const gr = g.createLinearGradient(0, 0, 0, z); gr.addColorStop(0, 'rgba(255,255,230,0.18)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)');
    g.fillStyle = gr; g.fillRect(0, 0, z, z);
    for (let i = 0; i < 3000; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)'; g.fillRect((i * 97.3) % z, (i * 53.1) % z, 3, 3); }
    g.strokeStyle = 'rgba(230,230,200,0.6)'; g.lineWidth = 2;
    [[0.1, 0.6, 0.17, 0.55], [0.6, 0.7, 0.66, 0.64], [0.8, 0.5, 0.86, 0.56], [0.3, 0.4, 0.36, 0.45]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a * z, b * z); g.lineTo(c * z, d * z); g.stroke(); });
    // "x3" estarcido en el lateral (u≈0 lado cámara)
    g.fillStyle = 'rgba(255,240,210,0.85)'; g.font = `bold ${z * 0.12}px Arial Black, Arial`; g.textAlign = 'center';
    g.fillText('x3', z * 0.03, z * 0.62); g.fillText('x3', z * 1.03, z * 0.62); g.fillText('x3', z * 0.5, z * 0.62);
  });
  const mHelmet = toon(0xffffff, { map: helmetTex, rimStrength: 0.4 });
  const mHelmetRim = toon(0x45521f);
  const mStripe = toon(0xff8a24, { emissive: 0x3a1400, rimStrength: 0.4 });
  const mStrap = toon(0x5a4a2a);
  const mBoot = toon(0xffffff, { map: bootTex('tri', '#4a3328') }); const mSole = toon(PAL.sole);
  const mLace = toon(0xffffff, { map: laceTex('tri', '#3e2a20', '#e0d0a8') });
  const mWeb = toon(0xffffff, { map: rep(clothTexture('webbing', '#7a6a3e', 'rgba(0,0,0,0.25)', 3), 6, 1) });
  const mBrass = toon(PAL.brass, { rimStrength: 0.5 });
  const mPouch = toon(0x5d6b30); const mPouchD = toon(0x46522a);
  const mNade = toon(0xffffff, { map: grenadeTex() });
  const mPatch = toon(0xffffff, { map: chevronPatch('tridente', '#3d4524', '#ff8a24', 3) });
  const mGunT = toon(0xffffff, { map: metalTex('triRcv', '#3f4658', { paint: (g, s) => {
    g.fillStyle = '#ff8a24'; g.fillRect(0, s * 0.72, s, s * 0.1);
    g.fillStyle = 'rgba(230,235,255,0.7)'; g.font = `bold ${s * 0.16}px Arial Black, Arial`; g.fillText('TRI-3', s * 0.08, s * 0.5);
    g.fillStyle = '#0e0c12'; for (let i = 0; i < 5; i++) g.fillRect(s * (0.6 + i * 0.07), s * 0.2, s * 0.035, s * 0.35);
  } }), rim: 0xc8d8ff, rimStrength: 0.45 });
  const mGun = toon(0x3c4354, { rim: 0xc8d8ff, rimStrength: 0.45 });
  const mGunL = toon(0x8a94a6, { rimStrength: 0.45 });
  const mDark = toon(0x14101a, { rimStrength: 0 });
  const mOrange = toon(0xff8a24, { emissive: 0x5a2200 });
  const mDrum = toon(0xffffff, { map: metalTex('triDrum', '#56622c', { paint: (g, s) => {
    g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 6; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(i * s / 6, 0); g.lineTo(i * s / 6, s); g.stroke(); }
    g.fillStyle = '#ffd36a'; g.font = `bold ${s * 0.2}px Arial Black`; g.fillText('333', s * 0.2, s * 0.6);
  } }) });
  const mGrip = toon(0x6a3a1e);
  const mFlash = glow(0xffd36a, 3.2, { transparent: true, additive: true, depthWrite: false });
  const mFlashCore = glow(0xfff6d8, 4, { transparent: true, additive: true, depthWrite: false });
  const mLed = glow(0x7dff6a, 2.2);

  // ---------- Piernas ----------
  legsAndBoots(body, { legMat: mPants, bootMat: mBoot, soleMat: mSole, laceMat: mLace, hipY: 0.15, gap: 0.075, legR: 0.052, kneeMat: toon(0x2b2530) });

  // ---------- Torso ----------
  const torso = grp(body, [0, 0.12, 0]);
  mesh(torso, smoothLathe([[0, 0], [0.108, 0.0], [0.145, 0.035], [0.153, 0.1], [0.146, 0.165], [0.118, 0.22], [0.07, 0.262], [0, 0.272]]), mShirt, [0, 0, 0], [0, 0, 0], [1, 1, 1.05]);
  mesh(torso, torus(0.15, 0.022, 8, 32), mWeb, [0, 0.045, 0], [Math.PI / 2, 0, 0], [1, 1.05, 1]);
  const buckle = grp(torso, [0.157, 0.045, 0]);
  mesh(buckle, roundedBox(0.022, 0.054, 0.07, 0.01, 2), mBrass);
  mesh(buckle, roundedBox(0.012, 0.03, 0.044, 0.006, 1), mDark, [0.006, 0, 0]).userData.noOutline = true;
  // chaleco táctico: dos tirantes + tres cargadores en el pecho
  for (const sz of [-1, 1]) mesh(torso, tube([[0.135, 0.05, sz * 0.07], [0.145, 0.16, sz * 0.085], [0.07, 0.25, sz * 0.09], [-0.04, 0.255, sz * 0.08], [-0.12, 0.17, sz * 0.05]], 0.013, 20, 5), mWeb);
  for (let i = 0; i < 3; i++) pouch(torso, mPouch, mPouchD, [0.14, 0.13, (i - 1) * 0.05], [0, 0, -0.12], 0.045, 0.06, 0.028, mBrass);
  pouch(torso, mPouch, mPouchD, [0.11, 0.035, 0.115], [0, -0.75, 0], 0.055, 0.055, 0.03, mBrass);
  grenade(torso, mNade, mGunL, [0.08, 0.05, -0.13], [0, 0.6, 0.1], 0.9);
  mesh(torso, roundedBox(0.008, 0.05, 0.05, 0.004, 1), mPatch, [0.02, 0.19, 0.147], [0, -1.35, 0]).userData.noOutline = true;
  // mochila con "tres de todo": tres latas de munición
  const pack = grp(torso, [-0.15, 0.13, 0]);
  mesh(pack, roundedBox(0.11, 0.16, 0.2, 0.035, 2), mPouch);
  bake(pack, mPouchD, (g) => { for (let i = 0; i < 3; i++) mesh(g, roundedBox(0.05, 0.05, 0.05, 0.01, 1), mPouchD, [-0.06, 0.1, (i - 1) * 0.062]); });
  bake(pack, mWeb, (g) => { for (const z of [-0.05, 0.05]) mesh(g, roundedBox(0.115, 0.012, 0.02, 0.004, 1), mWeb, [0.002, 0.03, z]); }, { outline: 0.004 });
  for (const sz of [-1, 1]) mesh(torso, roundedBox(0.06, 0.012, 0.05, 0.006, 1), mShirt, [0.06, 0.255, sz * 0.045], [0, sz * 0.5, sz * -0.4]).userData.outlineThickness = 0.005;

  // ---------- Cabeza ----------
  const neck = grp(torso, [0.01, 0.265, 0]);
  const head = grp(neck, [0, 0.18, 0]);
  const R = 0.2;
  mesh(head, sph(R, 32, 24), mSkin, [0, 0, 0], [0, 0, 0], [1, 0.96, 1.02]);
  const F = buildFace(head, mSkin, {
    R, eyeSize: 0.07, eyeGap: 0.082, eyeY: -0.08, eyeOut: 0.004, pupil: 0.82, iris: 0x4a2a14,
    lidMat: mSkin, lid: 0.5,
    browMat: mBrow, browY: 0.13, browX: 0.42, browTilt: 0.2, browLen: 0.062, browThick: 0.017,
    noseR: 0.03, noseY: -0.24, blushMat: mBlush, blushY: -0.22,
    mouth: null,
  });
  lashes(F, mLash, { size: 0.07 });
  const mouth = openMouth(F, { x: -0.02, y: -0.44, w: 0.07, h: 0.045, roll: 0.06, open: 0.8 });
  // pelo: melena corta negra que asoma bajo el casco + coleta
  mesh(head, new THREE.SphereGeometry(R * 1.04, 28, 16, -Math.PI * 0.7, Math.PI * 1.4, Math.PI * 0.2, Math.PI * 0.42), mHair, [-0.005, 0, 0]);
  bake(head, mHair, (g) => {
    for (const sz of [-1, 1]) mesh(g, lumpy(capsule(0.032, 0.1, 6, 10), 0.08, 50, sz + 5), mHair, [0.03, -0.04, sz * R * 0.9], [sz * 0.15, 0, 0.25], [0.9, 1, 0.55]);
    for (const [z, a] of [[0.07, -0.3], [0.0, 0], [-0.07, 0.3]]) mesh(g, lumpy(sph(0.045, 12, 10), 0.08, 40), mHair, [R * 0.72, 0.1, z], [a, 0, -0.9], [0.4, 0.9, 0.85]);
  });
  const tail = grp(head, [-R * 0.9, 0.02, 0]);
  mesh(tail, torus(0.02, 0.008, 6, 12), mOrange, [0, 0, 0], [0, Math.PI / 2, 0]).userData.noOutline = true;
  const tailM = mesh(tail, lumpy(capsule(0.04, 0.09, 6, 12), 0.1, 40), mHair, [-0.04, -0.06, 0], [0, 0, 0.6]);
  // casco con tres franjas
  const helmet = grp(head, [-0.01, 0.1, 0]);
  const hR = 0.245;
  mesh(helmet, new THREE.SphereGeometry(hR, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), mHelmet, [0, 0, 0], [0, 0, 0], [1.02, 0.9, 1]);
  mesh(helmet, lathe([[0.238, 0.01], [0.262, -0.012], [0.284, -0.03], [0.272, -0.04], [0.236, -0.02]], 32), mHelmetRim);
  bake(helmet, mStripe, (g) => { for (const z of [-0.075, 0, 0.075]) mesh(g, torus(Math.sqrt(hR * hR - z * z), 0.014, 6, 32, Math.PI), mStripe, [0, 0, z], [0, 0, 0], [1.03, 0.92, 1]); }, { outline: 0.006 });
  bake(helmet, mGunL, (g) => rivets(g, mGunL, [[0.0, 0.02, 0.247], [0.0, 0.02, -0.247]], 0.009), { noOutline: true });
  // insignia frontal "III"
  const ins = grp(helmet, [0.2, 0.1, 0], [0, Math.PI / 2, -0.75 + Math.PI / 2 - Math.PI / 2]);
  ins.rotation.set(0, Math.PI / 2, 0); ins.rotateX(-0.7);
  mesh(ins, cyl(0.04, 0.04, 0.01, 18), mBrass, [0, 0, 0], [Math.PI / 2, 0, 0]);
  bake(ins, mDark, (g) => { for (const x of [-0.016, 0, 0.016]) mesh(g, roundedBox(0.008, 0.04, 0.006, 0.002, 1), mDark, [x, 0, 0.006]); }, { noOutline: true });
  mesh(helmet, tube([[-0.03, -0.02, 0.22], [0.04, -0.2, 0.17], [0.12, -0.36, 0], [0.04, -0.2, -0.17], [-0.03, -0.02, -0.22]], 0.008, 28, 5), mStrap);

  // ---------- Arma de tres cañones ----------
  const gunPivot = grp(torso, [0.15, 0.09, 0.07]);
  const gun = grp(gunPivot, [0.04, 0.02, 0]);
  mesh(gun, roundedBox(0.2, 0.085, 0.08, 0.026, 3), mGunT, [0.04, 0.03, 0]);
  mesh(gun, roundedBox(0.16, 0.02, 0.05, 0.008, 1), mGunL, [0.04, 0.08, 0]);
  mesh(gun, roundedBox(0.02, 0.03, 0.02, 0.006, 1), mOrange, [0.11, 0.098, 0]).userData.noOutline = true;
  mesh(gun, cyl(0.005, 0.005, 0.004, 8), mLed, [0.0, 0.07, 0.041], [Math.PI / 2, 0, 0]);
  // culata corta y empuñadura
  mesh(gun, roundedBox(0.12, 0.05, 0.05, 0.02, 2), mGun, [-0.11, 0.02, 0], [0, 0, 0.12]);
  mesh(gun, roundedBox(0.03, 0.08, 0.06, 0.012, 1), toon(0x26222a), [-0.17, 0.008, 0], [0, 0, 0.12]);
  mesh(gun, roundedBox(0.05, 0.11, 0.05, 0.02, 2), mGrip, [-0.03, -0.055, 0], [0, 0, -0.25]);
  mesh(gun, torus(0.028, 0.006, 6, 14, Math.PI), mGun, [0.03, -0.02, 0], [0, 0, Math.PI]);
  // tambor de munición
  const drum = grp(gun, [0.07, -0.05, 0]);
  mesh(drum, cyl(0.06, 0.06, 0.06, 22), mDrum, [0, -0.02, 0], [Math.PI / 2, 0, 0]);
  mesh(drum, cyl(0.03, 0.03, 0.068, 14), mGunL, [0, -0.02, 0], [Math.PI / 2, 0, 0]);
  mesh(drum, roundedBox(0.03, 0.03, 0.04, 0.008, 1), mGun, [0, 0.035, 0]);
  // colector y tres cañones en abanico (fondo / frente / cámara)
  const manifold = grp(gun, [0.16, 0.03, 0]);
  mesh(manifold, roundedBox(0.06, 0.07, 0.12, 0.02, 2), mGun);
  mesh(manifold, roundedBox(0.062, 0.015, 0.122, 0.005, 1), mOrange, [0, 0.02, 0]).userData.noOutline = true;
  const barrels = [];
  const fans = [-0.38, 0, 0.38];
  fans.forEach((a, i) => {
    const b = grp(manifold, [0.02, 0, (i - 1) * 0.03], [0, -a, 0]);
    const inner = grp(b);
    mesh(inner, cyl(0.018, 0.02, 0.2, 14), mGun, [0.11, 0, 0], [0, 0, Math.PI / 2]);
    mesh(inner, cyl(0.026, 0.026, 0.09, 14), mGunL, [0.08, 0, 0], [0, 0, Math.PI / 2]);
    bake(inner, mDark, (g) => { for (let k = 0; k < 3; k++) mesh(g, cyl(0.027, 0.027, 0.008, 14), mDark, [0.05 + k * 0.03, 0, 0], [0, 0, Math.PI / 2]); mesh(g, cyl(0.012, 0.012, 0.004, 10), mDark, [0.231, 0, 0], [0, 0, Math.PI / 2]); }, { noOutline: true });
    mesh(inner, cyl(0.026, 0.022, 0.03, 14), mOrange, [0.215, 0, 0], [0, 0, Math.PI / 2]);
    const fl = grp(inner, [0.25, 0, 0]);
    const st = mesh(fl, starGeo(0.1, 0.04, 7), mFlash, [0.02, 0, 0], [Math.PI / 2, 0, 0]);
    mesh(fl, sph(0.04, 12, 8), mFlashCore, [0.02, 0, 0], [0, 0, 0], [1.8, 1, 1]);
    fl.visible = false;
    barrels.push({ b, inner, fl, st });
  });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.24, 0, 0); barrels[1].inner.add(muzzle);
  // asa superior de transporte
  mesh(gun, tube([[-0.03, 0.07, 0], [0.0, 0.13, 0], [0.1, 0.13, 0], [0.13, 0.07, 0]], 0.009, 14, 6), mGun);

  // ---------- Manos y brazos ----------
  const handR = mitten(gun, mSkin, 0.05, 1, [-0.04, -0.07, 0.05]);
  const handL = mitten(gun, mSkin, 0.05, -1, [0.05, 0.13, -0.02]);
  handL.rotation.set(0, 0, -1.4);
  const shR = new THREE.Object3D(); shR.position.set(0.01, 0.21, 0.128); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0.01, 0.21, -0.128); torso.add(shL);
  const mCuff = toon(0x4a5426);
  const armR = makeArm(body, shR, handR, mSleeve, mSkin, { r: 0.036, sleeve: 0.58, cuff: mCuff, cuffAt: 0.56, cuffR: 0.044 });
  const armL = makeArm(body, shL, handL, mSleeve, mSkin, { r: 0.036, sleeve: 0.58, cuff: mCuff, cuffAt: 0.56, cuffR: 0.044 });

  finish(root);
  report(root, 'tirador_triple');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.45, hurt: 0.3, place: 0.42 });
  const T0 = 0.15;
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.3 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: rebote animado sobre los talones, el arma "cuenta" 1-2-3 apuntando a cada fila ---
      const bob = Math.abs(Math.sin(t * 3));
      body.position.y = bob * 0.012;
      body.scale.set(1 + (1 - bob) * 0.015, 1 - (1 - bob) * 0.02, 1 + (1 - bob) * 0.015);
      const br = Math.sin(t * 2.4);
      torso.scale.set(1 + br * 0.012, 1 + br * 0.022, 1 + br * 0.012);
      torso.rotation.set(Math.sin(t * 1.1) * 0.03, 0, -0.03 + br * 0.012);
      const cyc = (t * 0.5) % 3, idx = Math.floor(cyc), u = cyc - idx;
      const scan = [-0.18, 0, 0.18][idx] * Math.sin(Math.min(1, u * 3) * Math.PI * 0.5) * (u > 0.8 ? (1 - u) / 0.2 : 1);
      gunPivot.position.set(0.15, 0.09 + br * 0.004, 0.07);
      gunPivot.rotation.set(0, 0.25 + scan, -0.06 + Math.sin(t * 2) * 0.02);
      head.rotation.set(scan * 0.5, -0.3 + scan * 0.6, 0.04 + Math.sin(t * 1.5) * 0.03);
      tail.rotation.set(Math.sin(t * 3) * 0.2, 0, bob * 0.15);
      helmet.position.set(-0.01, 0.1, 0); helmet.rotation.set(0, 0, 0);
      barrels.forEach((q) => { q.inner.position.x = 0; q.fl.visible = false; q.inner.scale.set(1, 1, 1); });
      let blink = blinkAt(t, seed), mouthO = 0.8, mouthW = 1, lid = 0.25;
      F.brows.forEach((b) => { b.position.y = b.userData.baseY; b.rotation.z = b.userData.baseRoll; });

      // --- disparo: los tres cañones escupen fuego escalonado, culatazo y casco que salta ---
      const s = st.get('shoot');
      if (s != null) {
        const kick = kf(s, [[0, 0], [T0 - 0.05, -0.08], [T0, -0.1], [T0 + 0.03, 0.4], [T0 + 0.12, 0.2], [0.36, -0.05], [0.45, 0]]);
        const back = kf(s, [[0, 0], [T0, 0.02], [T0 + 0.03, -0.09], [T0 + 0.15, -0.03], [0.45, 0]]);
        gunPivot.rotation.z += kick; gunPivot.position.x += back;
        const lean = kf(s, [[0, 0], [T0, -0.08], [T0 + 0.04, 0.24], [T0 + 0.15, 0.08], [0.4, -0.03], [0.45, 0]]);
        body.rotation.z += lean * 0.55; torso.rotation.z += lean * 0.4;
        const sq = kf(s, [[0, 1], [T0, 0.92], [T0 + 0.04, 1.09], [T0 + 0.14, 0.97], [0.45, 1]]);
        body.scale.set(2 - sq, sq, 2 - sq);
        helmet.position.y += kf(s, [[0, 0], [T0 + 0.02, 0], [T0 + 0.07, 0.08], [T0 + 0.18, -0.01], [T0 + 0.24, 0]]);
        helmet.rotation.z += kf(s, [[0, 0], [T0 + 0.02, 0], [T0 + 0.08, 0.3], [T0 + 0.2, -0.1], [0.45, 0]]);
        head.rotation.z += kf(s, [[0, 0], [T0, -0.04], [T0 + 0.05, 0.18], [0.45, 0]]);
        tail.rotation.z += kf(s, [[0, 0], [T0 + 0.02, 0], [T0 + 0.1, 0.9], [0.45, 0]]);
        lid = kf(s, [[0, 0.25], [T0, 0.55], [T0 + 0.02, 0.0], [0.35, 0.0], [0.45, 0.25]]);
        mouthO = kf(s, [[0, 0.8], [T0, 0.3], [T0 + 0.04, 1.6], [0.35, 1.2], [0.45, 0.8]]);
        mouthW = kf(s, [[0, 1], [T0, 1.2], [T0 + 0.04, 0.9], [0.45, 1]]);
        F.brows.forEach((b) => { b.position.y += kf(s, [[0, 0], [T0, -0.012], [T0 + 0.04, 0.03], [0.45, 0]]); });
        barrels.forEach((q, i) => {
          const t0 = T0 + (i === 1 ? 0 : i === 0 ? 0.012 : 0.024);
          const r = kf(s, [[0, 0], [t0, 0], [t0 + 0.02, -0.05], [t0 + 0.12, 0]]);
          q.inner.position.x = r;
          if (s > t0 && s < t0 + 0.09) {
            q.fl.visible = true;
            const v = (s - t0) / 0.09;
            q.fl.scale.setScalar(0.7 + v * 1.0); q.st.rotation.y = v;
            mFlash.opacity = 1 - v * 0.6; mFlashCore.opacity = 1 - v;
          }
        });
      }
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.16], [0.3, 0]]);
        body.rotation.x += wobble(h, 40, 8) * 0.08;
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]]));
        helmet.position.y += kf(h, [[0, 0], [0.06, 0.06], [0.15, 0], [0.3, 0]]);
        mouthO = 1.3; mouthW = 1.2;
      }
      if (placePose(body, st.get('place'))) blink = Math.max(blink, st.get('place') < 0.15 ? 0.7 : 0);
      setLid(F, 0, Math.max(lid, blink)); setLid(F, 1, Math.max(lid, blink));
      F.blink(blink * 0.5);
      mouth.set(mouthO, mouthW);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

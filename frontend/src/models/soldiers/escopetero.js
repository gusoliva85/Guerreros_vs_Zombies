// "Escopetero Rústico" — soldado de campo veterano: sombrero de ala ancha con cinta militar, camisa
// a cuadros arremangada, chaleco con canana de cartuchos rojos, bigotazo de manillar y una escopeta de
// dos caños con culata de nogal. 'shoot' = culatazo brutal: el bigote se despeina y salen dos vainas.
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, starGeo, makeArm, mitten,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, clothTexture, fabricTex, rivets,
} from './_comun.js';
import { bake, chibi, stdReact, openMouth, setLid, woodTex, metalTex, SPIN, report } from './_comun2.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const plaid = paintedTexture('plaidEsc', 256, (g, s) => {
    g.fillStyle = '#b8402a'; g.fillRect(0, 0, s, s);
    g.fillStyle = 'rgba(40,20,20,0.45)'; for (let i = 0; i < 4; i++) { g.fillRect(i * s / 4, 0, s / 12, s); g.fillRect(0, i * s / 4, s, s / 12); }
    g.fillStyle = 'rgba(255,220,160,0.25)'; for (let i = 0; i < 4; i++) { g.fillRect(i * s / 4 + s / 8, 0, 3, s); g.fillRect(0, i * s / 4 + s / 8, s, 3); }
  }, { repeat: true });
  const mShirt = toon(0xffffff, { map: fabricTex('escopetero', {
    base: '#8a7a4a', seed: 81, seamsU: [0.5], seamsV: [0.2], folds: 18,
    pockets: [{ u: 0.16, v: 0.6, w: 0.08, h: 0.14 }, { u: 0.34, v: 0.6, w: 0.08, h: 0.14 }],
    extra: (g, z) => {
      // camisa a cuadros asomando por el escote del chaleco
      g.drawImage(plaid.image, z * 0.2, z * 0.0, z * 0.1, z * 0.3);
      g.fillStyle = '#e8dcb8'; g.fillRect(z * 0.12, z * 0.25, z * 0.09, z * 0.04);
      g.fillStyle = '#2a2418'; g.font = `bold ${z * 0.026}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('PERDIGÓN', z * 0.165, z * 0.271, z * 0.085);
    },
  }) });
  const mSleeve = toon(0xffffff, { map: rep(plaid, 1, 1) });
  const mPants = toon(0xffffff, { map: rep(clothTexture('escPants', '#3e4a6a', 'rgba(0,0,0,0.15)', 4), 1, 1) });
  const mSkin = toon(PAL.skinTan, { rim: 0xffd8b0, rimStrength: 0.32 });
  const mBlush = toon(PAL.blush, { rimStrength: 0 });
  const mStache = toon(0x7a4a24, { rim: 0xffc890, rimStrength: 0.35 });
  const mHat = toon(0xffffff, { map: rep(clothTexture('escHat', '#b89a5a', 'rgba(60,40,10,0.2)', 6), 2, 1) });
  const mHatBand = toon(0x4e5a2a);
  const mWood = toon(0xffffff, { map: rep(woodTex('escopeta', '#8a4a22', '#4a2410'), 1, 1), rimStrength: 0.35 });
  const mGun = toon(0xffffff, { map: metalTex('escCanon', '#3a3e4a', { paint: (g, s) => { g.strokeStyle = 'rgba(200,210,230,0.6)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(s * 0.3 + i * 18, s * 0.5, 8, 0, Math.PI); g.stroke(); } } }), rim: 0xc8d8ff, rimStrength: 0.5 });
  const mGunL = toon(0x9aa4b6, { rimStrength: 0.5 });
  const mDark = toon(0x0c0a10, { rimStrength: 0 });
  const mShell = toon(0xd4302a, { rimStrength: 0.4 });
  const mBrass = toon(PAL.brass, { rimStrength: 0.55 });
  const mLeather = toon(0x6a3e1c);
  const mStraw = toon(0xe8c860);
  const mFlash = glow(0xffd36a, 3.2, { transparent: true, additive: true, depthWrite: false });
  const mFlashCore = glow(0xfff6d8, 4, { transparent: true, additive: true, depthWrite: false });
  const mSmoke = toon(0xe8e4dc, { transparent: true, opacity: 0.8, rimStrength: 0.1 });

  const C = chibi(body, { shirt: mShirt, skin: mSkin, pants: mPants, girth: 1.06, R: 0.19,
    face: { eyeSize: 0.058, eyeGap: 0.076, eyeY: 0.02, pupil: 0.75, iris: 0x3a2a14, browMat: mStache, browY: 0.34, browX: 0.4, browLen: 0.07, browThick: 0.02, browTilt: 0.15, noseR: 0.058, noseY: -0.14, noseMat: toon(0xd88a60), blushMat: mBlush, blushY: -0.14 } });
  const { torso, head, F } = C;
  F.brows.forEach((b) => { b.children[0].geometry = lumpy(capsule(0.02, 0.07, 4, 10), 0.18, 90); });
  // chaleco con canana de cartuchos
  mesh(torso, torus(0.16, 0.022, 8, 32), mLeather, [0, 0.05, 0], [Math.PI / 2, 0, 0], [1, 1.05, 1]);
  mesh(torso, roundedBox(0.022, 0.05, 0.066, 0.01, 2), mBrass, [0.165, 0.05, 0]);
  mesh(torso, tube([[0.02, 0.27, 0.13], [0.14, 0.2, 0.1], [0.165, 0.11, 0.0], [0.14, 0.05, -0.1]], 0.02, 22, 6), mLeather);
  bake(torso, mShell, (g) => { for (let i = 0; i < 7; i++) { const u = i / 6; mesh(g, cyl(0.011, 0.011, 0.04, 8), mShell, [0.06 + u * 0.1, 0.255 - u * 0.18, 0.13 - u * 0.2], [0.3, 0, 0.6 + u * 0.4]); } });
  bake(torso, mBrass, (g) => { for (let i = 0; i < 7; i++) { const u = i / 6; mesh(g, cyl(0.012, 0.012, 0.01, 8), mBrass, [0.06 + u * 0.1 + 0.012, 0.255 - u * 0.18 - 0.012, 0.13 - u * 0.2], [0.3, 0, 0.6 + u * 0.4]); } }, { noOutline: true });
  // ramita de paja en la boca
  const straw = mesh(head, capsule(0.005, 0.11, 3, 6), mStraw, [0.17, -0.1, 0.08], [0.3, 0, -1.2]);
  // bigote de manillar (mechones animables)
  const stache = grp(F.face); F.place(stache, 0, -0.32, 0.012);
  const tufts = [];
  for (const sx of [-1, 1]) {
    const piv = grp(stache, [sx * 0.02, 0, 0]);
    bake(piv, mStache, (g) => { for (let k = 0; k < 4; k++) mesh(g, lumpy(sph(0.034 - k * 0.006, 12, 10), 0.12, 70, k), mStache, [sx * (0.02 + k * 0.03), -0.004 + k * k * 0.004, -k * 0.01], [0, 0, sx * (0.3 + k * 0.3)], [1.35, 0.8, 0.8]); }, { outline: 0.008 });
    tufts.push(piv);
  }
  const mouth = openMouth(F, { x: 0.0, y: -0.5, w: 0.05, h: 0.03, open: 0.4 });
  // sombrero de ala ancha
  const hat = grp(head, [-0.01, 0.12, 0], [0, 0, 0.08]);
  mesh(hat, lathe([[0.31, 0.0], [0.3, 0.018], [0.2, 0.02], [0.17, 0.04]], 32), mHat, [0, -0.02, 0], [0, 0, 0], [1, 1, 0.95]);
  mesh(hat, lathe([[0.17, 0.0], [0.175, 0.06], [0.16, 0.12], [0.1, 0.15], [0.0, 0.13]], 28), mHat, [0, 0, 0], [0, 0, 0], [1.05, 1, 0.9]);
  mesh(hat, cyl(0.176, 0.176, 0.035, 28, true), mHatBand, [0, 0.025, 0], [0, 0, 0], [1.05, 1, 0.9]);
  mesh(hat, cyl(0.012, 0.012, 0.03, 8), mShell, [0.04, 0.03, 0.16], [Math.PI / 2, 0, 0.2]);
  mesh(hat, lumpy(sph(0.03, 10, 8), 0.3, 40), toon(0xd8c040), [-0.05, 0.04, 0.16], [0, 0, 0], [1, 0.4, 1.4]);

  // ---------- Escopeta ----------
  const gunPivot = grp(torso, [0.14, 0.11, 0.08]);
  const gun = grp(gunPivot);
  const stockSh = new THREE.Shape();
  stockSh.moveTo(-0.26, -0.05); stockSh.lineTo(-0.26, 0.04); stockSh.quadraticCurveTo(-0.14, 0.045, -0.04, 0.02); stockSh.lineTo(0.0, 0.02); stockSh.lineTo(0.0, -0.025); stockSh.quadraticCurveTo(-0.08, -0.03, -0.12, -0.07); stockSh.quadraticCurveTo(-0.2, -0.075, -0.26, -0.05);
  const stockG = new THREE.ExtrudeGeometry(stockSh, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 8 });
  stockG.translate(0, 0, -0.02);
  mesh(gun, stockG, mWood);
  mesh(gun, roundedBox(0.02, 0.1, 0.05, 0.008, 1), mLeather, [-0.27, -0.005, 0]);
  mesh(gun, roundedBox(0.09, 0.05, 0.05, 0.014, 2), mGunL, [0.03, 0.0, 0]);
  mesh(gun, roundedBox(0.16, 0.035, 0.05, 0.014, 2), mWood, [0.15, -0.02, 0]);
  const barrels = grp(gun, [0.07, 0.014, 0]);
  for (const sz of [-1, 1]) mesh(barrels, cyl(0.02, 0.02, 0.4, 16), mGun, [0.2, 0, sz * 0.02], [0, 0, Math.PI / 2]);
  mesh(barrels, roundedBox(0.4, 0.012, 0.01, 0.004, 1), mGunL, [0.2, 0.022, 0]);
  bake(barrels, mDark, (g) => { for (const sz of [-1, 1]) mesh(g, cyl(0.014, 0.014, 0.004, 12), mDark, [0.402, 0, sz * 0.02], [0, 0, Math.PI / 2]); }, { noOutline: true });
  mesh(barrels, sph(0.007, 8, 6), mBrass, [0.39, 0.03, 0]).userData.noOutline = true;
  const hammers = bake(gun, mGunL, (g) => { for (const sz of [-1, 1]) mesh(g, roundedBox(0.012, 0.03, 0.01, 0.003, 1), mGunL, [0.0, 0.035, sz * 0.02], [0, 0, 0.4]); }, { outline: 0.004 });
  mesh(gun, torus(0.022, 0.005, 6, 14, Math.PI), mGunL, [0.01, -0.03, 0], [0, 0, Math.PI]);
  mesh(gun, tube([[-0.24, -0.06, 0.03], [-0.1, -0.13, 0.035], [0.1, -0.08, 0.035], [0.22, -0.04, 0.03]], 0.008, 18, 4), mLeather).userData.outlineThickness = 0.004;
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.48, 0.014, 0); gun.add(muzzle);
  const flash = grp(gun, [0.5, 0.014, 0]);
  const fStar = mesh(flash, starGeo(0.16, 0.06, 8), mFlash, [0.03, 0, 0], [0, -Math.PI / 2 + 0.5, 0]);
  mesh(flash, sph(0.06, 12, 8), mFlashCore, [0.03, 0, 0], [0, 0, 0], [2, 1.2, 1.4]);
  flash.visible = false;
  const casings = [];
  for (let i = 0; i < 2; i++) { const c = mesh(gun, cyl(0.011, 0.011, 0.04, 8), mShell, [0.0, 0.04, 0]); c.visible = false; c.userData.noOutline = true; casings.push(c); }
  const puffs = [];
  for (let i = 0; i < 3; i++) { const p = mesh(gun, lumpy(sph(0.04, 12, 8), 0.2, 60, i), mSmoke.clone()); p.userData.noOutline = true; p.visible = false; puffs.push(p); }

  const handR = mitten(gun, mSkin, 0.05, 1, [-0.02, -0.04, 0.05]); handR.rotation.z = -0.3;
  const handL = mitten(gun, mSkin, 0.05, -1, [0.16, -0.03, -0.05]);
  const mCuff = toon(0x8a2a1a);
  const armR = makeArm(body, C.shR, handR, mSleeve, mSkin, { r: 0.038, sleeve: 0.45, cuff: mCuff, cuffAt: 0.45, cuffR: 0.044 });
  const armL = makeArm(body, C.shL, handL, mSleeve, mSkin, { r: 0.038, sleeve: 0.45, cuff: mCuff, cuffAt: 0.45, cuffR: 0.044 });

  finish(root);
  report(root, 'escopetero');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.5, hurt: 0.3, place: 0.42 });
  const T0 = 0.17;
  return {
    root, muzzle, play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.3 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: masca la paja, se balancea en los talones, mira de reojo ---
      const br = Math.sin(t * 1.9);
      torso.scale.set(1 + br * 0.012, 1 + br * 0.022, 1 + br * 0.012);
      torso.rotation.set(0, 0, -0.04 + br * 0.015);
      body.rotation.z = Math.sin(t * 1.1) * 0.02;
      gunPivot.position.set(0.14, 0.11, 0.08); gunPivot.rotation.set(0, 0.15, -0.05 + Math.sin(t * 1.3) * 0.02);
      const chew = Math.sin(t * 5);
      straw.rotation.set(0.3 + chew * 0.08, 0, -1.2 + chew * 0.12);
      head.rotation.set(Math.sin(t * 0.7) * 0.04, -0.25 + Math.sin(t * 0.45) * 0.1, 0.05);
      hat.position.set(-0.01, 0.12, 0); hat.rotation.set(0, 0, 0.08);
      tufts.forEach((tf, i) => { tf.rotation.set(0, 0, (i ? -1 : 1) * (Math.sin(t * 2 + i) * 0.04)); tf.scale.set(1, 1, 1); });
      let blink = blinkAt(t, seed), lid = 0.42, mo = 0.4 + Math.max(0, chew) * 0.1, mw = 0.9;
      F.brows.forEach((b) => { b.position.y = b.userData.baseY; b.rotation.z = b.userData.baseRoll; });
      flash.visible = false; casings.forEach((c) => (c.visible = false)); puffs.forEach((p) => (p.visible = false));
      barrels.position.set(0.07, 0.014, 0);

      // --- disparo ---
      const s = st.get('shoot');
      if (s != null) {
        const kick = kf(s, [[0, 0], [T0 - 0.04, -0.06], [T0, -0.08], [T0 + 0.05, 0.5], [T0 + 0.13, 0.32], [0.4, -0.06], [0.5, 0]]);
        const back = kf(s, [[0, 0], [T0, 0.015], [T0 + 0.03, -0.12], [T0 + 0.15, -0.04], [0.5, 0]]);
        gunPivot.rotation.z += kick; gunPivot.position.x += back;
        const lean = kf(s, [[0, 0], [T0, -0.07], [T0 + 0.04, 0.34], [T0 + 0.15, 0.12], [0.45, -0.04], [0.5, 0]]);
        body.rotation.z += lean * 0.6; torso.rotation.z += lean * 0.4;
        body.position.x += kf(s, [[0, 0], [T0, 0], [T0 + 0.05, -0.06], [0.5, 0]]);
        const sq = kf(s, [[0, 1], [T0, 0.92], [T0 + 0.04, 1.08], [T0 + 0.14, 0.97], [0.5, 1]]);
        body.scale.set(2 - sq, sq, 2 - sq);
        hat.position.y += kf(s, [[0, 0], [T0 + 0.02, 0], [T0 + 0.09, 0.13], [T0 + 0.22, -0.01], [T0 + 0.28, 0]]);
        hat.rotation.z += kf(s, [[0, 0], [T0 + 0.02, 0], [T0 + 0.1, 0.6], [T0 + 0.24, -0.12], [0.5, 0]]);
        // el bigote se despeina: puntas hacia arriba y temblando
        const mess = kf(s, [[0, 0], [T0, 0], [T0 + 0.03, 1], [0.42, 0.6], [0.5, 0]]);
        tufts.forEach((tf, i) => { const sx = i ? -1 : 1; tf.rotation.z = sx * (mess * 0.7 + wobble(Math.max(0, s - T0), 45, 7) * 0.4); tf.scale.set(1 + mess * 0.2, 1 + mess * 0.4, 1); });
        lid = kf(s, [[0, 0.42], [T0, 0.75], [T0 + 0.02, 0.0], [0.38, 0.0], [0.5, 0.42]]);
        mo = kf(s, [[0, 0.4], [T0, 0.2], [T0 + 0.04, 1.4], [0.4, 0.9], [0.5, 0.4]]);
        F.brows.forEach((b) => { b.position.y += kf(s, [[0, 0], [T0, -0.01], [T0 + 0.04, 0.035], [0.5, 0]]); });
        straw.rotation.z += kf(s, [[0, 0], [T0, 0], [T0 + 0.05, 1.2], [0.5, 0]]);
        if (s > T0 && s < T0 + 0.1) {
          flash.visible = true; const u = (s - T0) / 0.1;
          flash.scale.setScalar(0.7 + u * 1.1); fStar.rotation.z = u; mFlash.opacity = 1 - u * 0.6; mFlashCore.opacity = 1 - u;
        }
        if (s > T0) {
          const u = Math.min(1, (s - T0) / 0.34);
          puffs.forEach((p, i) => { p.visible = u < 1; p.position.set(0.5 + u * (0.08 + i * 0.05), 0.02 + u * (0.06 + i * 0.03), (i - 1) * 0.03 * u); p.scale.setScalar(0.7 + u * 2 + i * 0.2); p.material.opacity = 0.8 * (1 - u); });
        }
        // quiebre: abre el arma y saltan las dos vainas
        const brk = kf(s, [[0, 0], [T0 + 0.14, 0], [T0 + 0.2, 1], [0.44, 1], [0.5, 0]]);
        barrels.rotation.z = -brk * 0.35;
        if (s > T0 + 0.18) {
          const u = (s - T0 - 0.18) / 0.17;
          casings.forEach((c, i) => { c.visible = u < 1; c.position.set(0.02 - u * 0.12, 0.05 + u * 0.18 - u * u * 0.25, (i - 0.5) * 0.04 + u * 0.08 * (i - 0.5)); c.rotation.set(u * 8, 0, u * 6 + i); });
        }
      } else barrels.rotation.z = 0;
      const r = stdReact(st, body, { blink, mo, mw });
      if (placePose(body, st.get('place'))) r.blink = Math.max(r.blink, st.get('place') < 0.15 ? 0.7 : 0);
      setLid(F, 0, Math.max(lid, r.blink)); setLid(F, 1, Math.max(lid, r.blink));
      F.blink(r.blink * 0.5);
      mouth.set(r.mo, r.mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

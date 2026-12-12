// "Cadete Gratis" — recluta jovencísimo que llegó al frente en pijama de rayas con estrellitas, con el
// chaleco de combate encima, un casco tan grande que le baja hasta la nariz y un osito de peluche asomando
// de la mochila. Bosteza todo el tiempo. Su arma es una pistola de corcho de juguete (el corcho sale atado
// a un cordel y vuelve). `shoot` = ¡POP!; `sleep` (bucle) = se queda dormido con burbuja de baba.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, makeArm, buildFace, starGeo,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
  fabricTex, smoothLathe, bootTex, laceTex, rivets, clothTexture, pouch,
} from './_comun.js';
import { bake, openMouth, SPIN, report, qp } from './_comun2.js';
import { bootsBaked, handBaked } from './_comun3.js';

function pajamaTex() {
  return paintedTexture('cadetePijama', 256, (g, s) => {
    g.fillStyle = '#bcd8f0'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#7aa6d8';
    for (let i = 0; i < 8; i++) g.fillRect(i * s / 8, 0, s / 20, s);
    g.fillStyle = '#ffd84a';
    const star = (x, y, r) => { g.beginPath(); for (let k = 0; k <= 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); };
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) star((i + 0.55 + (j % 2) * 0.5) * s / 4, (j + 0.5) * s / 4, s * 0.035);
    for (let i = 0; i < 400; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.06)'; g.fillRect((i * 73.1) % s, (i * 41.7) % s, 3, 2); }
  }, { repeat: true });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const pj = pajamaTex();
  const mPj = toon(0xffffff, { map: rep(pj, 2, 1) });
  const mPjLeg = toon(0xffffff, { map: rep(pj, 0.8, 0.6) });
  const mPjSleeve = toon(0xffffff, { map: rep(pj, 0.6, 0.5) });
  const camo = camoTexture(CAMO_OLIVE, 41);
  const mVest = toon(0xffffff, { map: fabricTex('cadeteVest', {
    camo: CAMO_OLIVE, seed: 41, tile: 4, tileY: 2, folds: 10, seamsV: [0.2, 0.85],
    pockets: [{ u: 0.18, v: 0.45, w: 0.08, h: 0.16 }, { u: 0.32, v: 0.45, w: 0.08, h: 0.16 }],
    extra: (g, z) => {
      g.fillStyle = '#e8dcb8'; g.fillRect(z * 0.14, z * 0.66, z * 0.11, z * 0.05);
      g.fillStyle = '#2a2418'; g.font = `bold ${z * 0.032}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('CADETE', z * 0.195, z * 0.687, z * 0.1);
    },
  }) });
  const mHelmet = toon(0xffffff, { map: rep(camoTexture(['#7f9142', '#5d6b2c', '#a7a960', '#424a26'], 43), 2, 1), rimStrength: 0.4 });
  const mHelmetRim = toon(0x4f5a28);
  const mStrap = toon(0x5a4a2a);
  const mSkin = toon(0xffd2b0, { rim: 0xffe8d8, rimStrength: 0.35 });
  const mBlush = toon(0xff8a94, { rimStrength: 0 });
  const mHair = toon(0x5a3a1e, { rim: 0xa07850, rimStrength: 0.3 });
  const mBoot = toon(0xffffff, { map: bootTex('cad', '#4a3328') }); const mSole = toon(PAL.sole);
  const mLace = toon(0xffffff, { map: laceTex('cad', '#3e2a20', '#e0d0a8') });
  const mBelt = toon(0x7a6a3e);
  const mBrass = toon(PAL.brass, { rimStrength: 0.5 });
  const mKhaki = toon(0xb8a26a); const mKhakiD = toon(0x8f7c4a);
  const mBear = toon(0xb07840, { rim: 0xffd8a0, rimStrength: 0.35 }); const mBearL = toon(0xe8c890); const mInk = toon(0x1a1220, { rimStrength: 0.2 });
  const mToy = toon(0xff8a1e, { rim: 0xffe0b0, rimStrength: 0.5 }); const mToyY = toon(0xffd23a, { rimStrength: 0.45 }); const mToyB = toon(0x3a8ae0, { rimStrength: 0.45 });
  const mCork = toon(0xc89050); const mString = toon(0xf4f0e6);
  const mBubble = glow(0xc8ecff, 1.3, { transparent: true, opacity: 0.55, depthWrite: false });
  const mFlash = glow(0xfff2a0, 2.6, { transparent: true, depthWrite: false });

  // ---------- Piernas: pantalón de pijama metido en botas ----------
  bootsBaked(body, { legMat: mPjLeg, bootMat: mBoot, soleMat: mSole, laceMat: mLace, hipY: 0.14, gap: 0.07, legR: 0.05, bootScale: 0.95 });

  // ---------- Torso: pijama + chaleco ----------
  const torso = grp(body, [0, 0.11, 0]);
  const prof = [[0, 0], [0.1, 0.0], [0.128, 0.035], [0.134, 0.1], [0.126, 0.16], [0.1, 0.21], [0.06, 0.238], [0, 0.245]];
  mesh(torso, smoothLathe(prof), mPj, [0, 0, 0], [0, 0, 0], [1, 1, 1.05]);
  mesh(torso, lathe([[0.142, 0.02], [0.146, 0.08], [0.14, 0.15], [0.118, 0.2]], 22, 0, Math.PI * 2), mVest, [0, 0, 0], [0, 0, 0], [1, 1, 1.05]);
  mesh(torso, torus(0.135, 0.016, 6, 28), mBelt, [0, 0.025, 0], [Math.PI / 2, 0, 0], [1, 1.05, 1]);
  mesh(torso, roundedBox(0.02, 0.04, 0.05, 0.008, 1), mBrass, [0.14, 0.025, 0]);
  pouch(torso, mKhaki, mKhakiD, [0.1, 0.02, 0.1], [0, -0.8, 0], 0.045, 0.045, 0.025, mBrass);
  // cuello de pijama con botón
  mesh(torso, torus(0.06, 0.014, 6, 18), mPj, [0.005, 0.235, 0], [Math.PI / 2, 0, 0]);

  // ---------- Mochila con osito ----------
  const pack = grp(torso, [-0.15, 0.12, 0]);
  mesh(pack, roundedBox(0.1, 0.15, 0.17, 0.035, 2), mKhaki);
  mesh(pack, roundedBox(0.04, 0.07, 0.13, 0.018, 2), mKhakiD, [-0.055, -0.02, 0]);
  const bear = grp(pack, [0.02, 0.12, 0.06], [0.3, -0.5, 0.15]);
  bake(bear, mBear, (g) => {
    mesh(g, sph(0.05, 14, 12), mBear, [0, 0.03, 0]);
    for (const sz of [-1, 1]) mesh(g, sph(0.02, 10, 8), mBear, [0, 0.075, sz * 0.038]);
    for (const sz of [-1, 1]) mesh(g, capsule(0.016, 0.03, 4, 8), mBear, [0.02, -0.01, sz * 0.05], [sz * 0.9, 0, 0]);
  }, { outline: 0.006 });
  bake(bear, mBearL, (g) => { mesh(g, sph(0.022, 10, 8), mBearL, [0.042, 0.02, 0], [0, 0, 0], [0.6, 0.8, 1]); for (const sz of [-1, 1]) mesh(g, sph(0.011, 8, 6), mBearL, [0.008, 0.08, sz * 0.04]); }, { outline: 0.004 });
  bake(bear, mInk, (g) => { for (const sz of [-1, 1]) mesh(g, sph(0.007, 6, 5), mInk, [0.044, 0.045, sz * 0.018]); mesh(g, sph(0.008, 6, 5), mInk, [0.055, 0.028, 0]); }, { noOutline: true });

  // ---------- Cabeza ----------
  const neck = grp(torso, [0.01, 0.24, 0]);
  const head = grp(neck, [0, 0.17, 0]);
  const R = 0.19;
  mesh(head, sph(R, 32, 24), mSkin, [0, 0, 0], [0, 0, 0], [1, 0.96, 1.02]);
  const F = buildFace(head, mSkin, {
    R, eyeSize: 0.056, eyeGap: 0.07, eyeY: -0.02, pupil: 0.9, iris: 0x3a2a1a,
    lidMat: mSkin, lid: 0.5, lidTilt: 0.12,
    browMat: mHair, browY: 0.3, browX: 0.38, browTilt: 0.2, browLen: 0.045, browThick: 0.012,
    noseR: 0.026, noseY: -0.2, blushMat: mBlush, blushY: -0.2, blushSize: 1.2, earR: 0.06, mouth: null, nostrils: false,
  });
  const M = openMouth(F, { y: -0.42, w: 0.045, h: 0.035, bottomTeeth: false });
  // mechón que asoma
  bake(head, mHair, (g) => { for (let i = 0; i < 3; i++) mesh(g, new THREE.ConeGeometry(0.028, 0.07, 6), mHair, [0.15, 0.06 - i * 0.004, (i - 1) * 0.05], [(i - 1) * 0.3, 0, -2.3], [1, 1, 0.6]); }, { outline: 0.006 });
  // Casco enorme (le baja hasta las cejas) con barboquejo colgando
  const helmet = grp(head, [-0.03, 0.08, 0]);
  mesh(helmet, new THREE.SphereGeometry(0.262, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), mHelmet, [0, 0.0, 0], [0, 0, 0], [1.02, 0.92, 1]);
  mesh(helmet, lathe([[0.255, 0.01], [0.278, -0.012], [0.3, -0.03], [0.288, -0.042], [0.252, -0.02]], 32), mHelmetRim);
  rivets(helmet, mHelmetRim, [[0.0, 0.03, 0.265], [0.0, 0.03, -0.265]], 0.01);
  mesh(helmet, tube([[-0.02, -0.02, 0.25], [0.0, -0.1, 0.25], [0.02, -0.17, 0.24], [0.045, -0.2, 0.235]], 0.008, 12, 5), mStrap);
  mesh(helmet, roundedBox(0.022, 0.024, 0.008, 0.004, 1), mBrass, [0.045, -0.205, 0.236], [0, 0, 0.4]).userData.noOutline = true;
  mesh(helmet, tube([[-0.02, -0.02, -0.25], [0.0, -0.1, -0.25], [0.03, -0.16, -0.24]], 0.008, 10, 5), mStrap);
  // pegatina de estrella dorada (premio a la puntualidad)
  const stk = mesh(helmet, starGeo(0.05, 0.022, 5), toon(0xffd84a, { rimStrength: 0.3, side: THREE.DoubleSide }), [0.17, 0.17, 0.12], [-0.55, 0.85, 0.3]);
  stk.userData.outlineThickness = 0.004;
  // burbuja de sueño
  const bubble = mesh(head, sph(0.04, 16, 12), mBubble, [0.17, -0.11, 0.06]);
  bubble.userData.noOutline = true; bubble.visible = false;

  // ---------- Pistola de corcho de juguete ----------
  const gunPivot = grp(torso, [0.16, 0.12, 0.08]);
  const gun = grp(gunPivot);
  mesh(gun, roundedBox(0.2, 0.06, 0.05, 0.022, 3), mToy, [0.07, 0.04, 0]);
  mesh(gun, cyl(0.026, 0.022, 0.09, 16), mToyY, [0.2, 0.04, 0], [0, 0, Math.PI / 2]);
  mesh(gun, torus(0.026, 0.007, 6, 16), mToyB, [0.245, 0.04, 0], [0, Math.PI / 2, 0]).userData.outlineThickness = 0.004;
  mesh(gun, roundedBox(0.06, 0.12, 0.045, 0.02, 2), mToyB, [-0.02, -0.03, 0], [0, 0, -0.3]);
  mesh(gun, torus(0.024, 0.006, 6, 14, Math.PI), mToyY, [0.04, -0.01, 0], [0, 0, Math.PI]).userData.outlineThickness = 0.004;
  bake(gun, mToyY, (g) => { for (let i = 0; i < 3; i++) mesh(g, sph(0.008, 6, 5), mToyY, [0.02 + i * 0.045, 0.072, 0]); }, { noOutline: true });
  const cork = grp(gun, [0.25, 0.04, 0]);
  mesh(cork, cyl(0.02, 0.016, 0.035, 12), mCork, [0.012, 0, 0], [0, 0, -Math.PI / 2]);
  const cordGeo = (x) => tube([[0.24, 0.04, 0], [0.24 + x * 0.33, 0.04 - 0.03 * Math.sin(Math.min(1, x / 0.08) * Math.PI), 0.005], [0.24 + x * 0.66, 0.04 - 0.02, 0.0], [0.25 + x, 0.04, 0]], 0.0035, 12, 3);
  const cord = mesh(gun, cordGeo(0.02), mString); cord.userData.noOutline = true;
  let cordX = 0.02;
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.27, 0.04, 0); gun.add(muzzle);
  const pop = mesh(gun, starGeo(0.07, 0.03, 6), mFlash, [0.3, 0.04, 0], [0, -0.6, 0]); pop.visible = false;

  // ---------- Manos y brazos ----------
  const handR = handBaked(gun, mSkin, 0.042, 1, [-0.03, -0.045, 0.04]);
  const handL = handBaked(gun, mSkin, 0.042, -1, [0.0, -0.06, -0.04]);
  const shR = new THREE.Object3D(); shR.position.set(0.0, 0.2, 0.12); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0.0, 0.2, -0.12); torso.add(shL);
  const mCuff = toon(0x7aa6d8);
  const armR = makeArm(body, shR, handR, mPjSleeve, mSkin, { r: 0.032, sleeve: 0.62, cuff: mCuff, cuffAt: 0.6, cuffR: 0.038 });
  const armL = makeArm(body, shL, handL, mPjSleeve, mSkin, { r: 0.032, sleeve: 0.62, cuff: mCuff, cuffAt: 0.6, cuffR: 0.038 });

  finish(root, 0.011);
  report(root, 'cadete');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.4, hurt: 0.3, place: 0.42 });
  if (qp('sleep')) st.play('sleep');
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.45 + SPIN, 0); body.scale.set(1, 1, 1);
      const sleeping = st.loop === 'sleep';
      // --- idle: somnoliento; cada ~5 s un bostezo enorme que le tumba el casco ---
      const br = Math.sin(t * 1.8);
      torso.scale.set(1 + br * 0.015, 1 + br * 0.02, 1 + br * 0.015);
      torso.rotation.set(Math.sin(t * 0.9) * 0.04, 0, -0.02 + br * 0.02);
      const cyc = (t % 5.2) / 5.2;
      const yawn = sleeping ? 0 : kf(cyc, [[0, 0], [0.62, 0], [0.7, 1], [0.84, 1], [0.92, 0], [1, 0]]);
      head.rotation.set(Math.sin(t * 0.7) * 0.05, -0.35, -0.1 + yawn * 0.35 + br * 0.03);
      helmet.position.set(-0.03, 0.08, 0); helmet.rotation.set(0.06, 0, 0.32 - yawn * 0.45);
      gunPivot.position.set(0.16, 0.11, 0.08);
      gunPivot.rotation.set(0, 0.25, -0.15 + br * 0.03 - yawn * 0.25);
      let lid = 0.52 + Math.sin(t * 0.6) * 0.1, open = 0.2, wide = 0.8;
      lid = Math.max(lid, yawn);
      open = Math.max(open, yawn * 1.4);
      let blink = blinkAt(t, seed);
      bubble.visible = false;
      cork.position.set(0.25, 0.04, 0); cork.rotation.set(0, 0, 0);
      let cx = 0.02;

      if (sleeping) {
        const nod = Math.sin(t * 1.1);
        head.rotation.set(0.05, -0.3, 0.35 + nod * 0.06);
        torso.rotation.z = -0.1 + nod * 0.03;
        gunPivot.rotation.set(0.1, 0.25, -0.9);
        lid = 1; open = 0.25;
        bubble.visible = true; bubble.scale.setScalar(0.5 + (Math.sin(t * 1.1) * 0.5 + 0.5) * 1.1);
      }

      // --- disparo: ¡POP! el corcho sale con el cordel y vuelve ---
      pop.visible = false;
      const s = st.get('shoot');
      if (s != null) {
        const kick = kf(s, [[0, 0], [0.04, -0.1], [0.07, 0.6], [0.18, 0.2], [0.3, -0.05], [0.4, 0]]);
        gunPivot.rotation.z += kick;
        gunPivot.position.x += kf(s, [[0, 0], [0.07, -0.05], [0.25, 0], [0.4, 0]]);
        body.rotation.z += kick * 0.25;
        const sq = kf(s, [[0, 1], [0.04, 0.92], [0.09, 1.08], [0.2, 0.98], [0.4, 1]]);
        body.scale.set(2 - sq, sq, 2 - sq);
        cx = kf(s, [[0, 0.02], [0.05, 0.02], [0.14, 0.3], [0.2, 0.32], [0.32, 0.02], [0.4, 0.02]]);
        cork.position.x = 0.25 + cx - 0.02; cork.rotation.x = s * 30;
        lid = kf(s, [[0, lid], [0.05, 0], [0.3, 0], [0.4, lid]]);
        open = kf(s, [[0, 0.2], [0.08, 1], [0.3, 0.8], [0.4, 0.3]]); wide = 1;
        helmet.position.y += kf(s, [[0, 0], [0.08, 0.05], [0.2, 0], [0.4, 0]]);
        helmet.rotation.z += kf(s, [[0, 0], [0.08, 0.2], [0.25, -0.05], [0.4, 0]]);
        if (s > 0.05 && s < 0.13) { pop.visible = true; const u = (s - 0.05) / 0.08; pop.scale.setScalar(0.5 + u); pop.rotation.z = u; }
      }
      if (Math.abs(cx - cordX) > 0.004) { cord.geometry.dispose(); cord.geometry = cordGeo(cx); cordX = cx; }
      cord.visible = cx > 0.03;

      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.18], [0.3, 0]]);
        helmet.position.y += kf(h, [[0, 0], [0.06, 0.07], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]]));
        open = 1; wide = 1.1; lid = 0;
      }
      if (placePose(body, st.get('place'))) lid = 0;
      F.blink(blink);
      F.lids.forEach((l) => (l.rotation.x = -1.4 + Math.min(1, Math.max(lid, blink)) * 2.0));
      M.set(open, wide);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

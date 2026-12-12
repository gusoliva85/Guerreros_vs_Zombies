// "Cabo Espalda-con-Espalda" — dos soldados atados por un mismo cinturón, espalda con espalda:
// adelante el Cabo Larguirucho (carabina, mentón cuadrado y un espejito retrovisor en el casco) y atrás
// el Soldado Retaco (bigotazo, pañuelo rojo y DOS pistolas). Nadie los sorprende por la espalda.
// `shoot` = dispara el de adelante (muzzle); `shoot_back` = el de atrás dispara dos veces (muzzleBack).
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, makeArm, buildFace, starGeo,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
  fabricTex, smoothLathe, bootTex, laceTex, rivets, chevronPatch, muzzleFlash,
} from './_comun.js';
import { bake, SPIN, report, woodTex, metalTex } from './_comun2.js';
import { bootsBaked, handBaked, helmetM1 } from './_comun3.js';

function trooper(parent, M, o) {
  const g = grp(parent, o.p, [0, o.yaw, 0]);
  const body = grp(g);
  bootsBaked(body, { legMat: M.pants, bootMat: M.boot, soleMat: M.sole, hipY: o.hipY, gap: o.gap, legR: o.legR, bootScale: o.bootScale });
  const torso = grp(body, [0, o.hipY - 0.03, 0]);
  mesh(torso, smoothLathe(o.profile), o.shirt, [0, 0, 0], [0, 0, 0], o.tScale);
  const top = o.profile[o.profile.length - 1][1];
  const neck = grp(torso, [0.01, top - 0.01, 0]);
  const head = grp(neck, [0, o.headY, 0]);
  const R = o.R;
  mesh(head, sph(R, 28, 20), M.skin, [0, 0, 0], [0, 0, 0], o.skull ?? [1, 0.97, 1.02]);
  bake(head, M.skin, (q) => { for (const sz of [-1, 1]) mesh(q, sph(0.048, 12, 10), M.skin, [-0.015, -0.01, sz * R * 0.96], [0, 0, 0], [0.6, 1, 0.45]); }, { outline: 0.008 });
  const F = buildFace(head, M.skin, { R, ears: false, nostrils: false, ...o.face });
  const shR = new THREE.Object3D(); shR.position.set(0, top - 0.05, o.shW); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0, top - 0.05, -o.shW); torso.add(shL);
  return { g, body, torso, neck, head, F, shR, shL, R, top };
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const camo = camoTexture(CAMO_OLIVE, 61);
  const shirtA = toon(0xffffff, { map: fabricTex('espaldaA', {
    camo: CAMO_OLIVE, seed: 61, tile: 4, tileY: 2, folds: 14, seamsU: [0.5], seamsV: [0.2],
    pockets: [{ u: 0.18, v: 0.6, w: 0.08, h: 0.16 }, { u: 0.32, v: 0.6, w: 0.08, h: 0.16 }],
    extra: (g, z) => {
      g.fillStyle = '#e8dcb8'; g.fillRect(z * 0.13, z * 0.22, z * 0.1, z * 0.045);
      g.fillStyle = '#2a2418'; g.font = `bold ${z * 0.03}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('ESPALDA', z * 0.18, z * 0.243, z * 0.09);
    },
  }) });
  const shirtB = toon(0xffffff, { map: fabricTex('espaldaB', {
    camo: ['#8a7a4a', '#6a5a32', '#a8986a', '#4a3e24'], seed: 62, tile: 4, tileY: 2, folds: 14, seamsU: [0.5], seamsV: [0.2],
    pockets: [{ u: 0.25, v: 0.55, w: 0.1, h: 0.16 }],
    extra: (g, z) => {
      g.fillStyle = '#e8dcb8'; g.fillRect(z * 0.2, z * 0.24, z * 0.1, z * 0.045);
      g.fillStyle = '#2a2418'; g.font = `bold ${z * 0.03}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('CON-ESPALDA', z * 0.25, z * 0.263, z * 0.095);
    },
  }) });
  const M = {
    pants: toon(0xffffff, { map: rep(camo, 0.5, 0.6) }),
    boot: toon(0xffffff, { map: bootTex('esp', '#3b2b26') }), sole: toon(PAL.sole),
    skin: toon(PAL.skinLight, { rim: 0xffe0c8, rimStrength: 0.32 }),
  };
  const MB = { ...M, skin: toon(PAL.skinDeep, { rim: 0xffc8a0, rimStrength: 0.34 }), pants: toon(0xffffff, { map: rep(camoTexture(['#8a7a4a', '#6a5a32', '#a8986a', '#4a3e24'], 62), 0.5, 0.6) }) };
  const mSleeveA = toon(0xffffff, { map: rep(camo, 0.6, 0.5) });
  const mSleeveB = toon(0xffffff, { map: rep(camoTexture(['#8a7a4a', '#6a5a32', '#a8986a', '#4a3e24'], 62), 0.6, 0.5) });
  const mHelmet = toon(0xffffff, { map: rep(camoTexture(['#7f9142', '#5d6b2c', '#a7a960', '#424a26'], 63), 2, 1), rimStrength: 0.4 });
  const mHelmetRim = toon(0x4f5a28);
  const mHair = toon(0x2a1a14, { rim: 0x8a6a5a, rimStrength: 0.35 });
  const mBlond = toon(0xd8a040, { rim: 0xffe0a0, rimStrength: 0.35 });
  const mBelt = toon(0x6a5a32); const mBrass = toon(PAL.brass, { rimStrength: 0.5 });
  const mWood = toon(0xffffff, { map: woodTex('espWood', '#9a6232', '#5e3518') });
  const mGun = toon(0xffffff, { map: metalTex('espGun', '#4a5268'), rim: 0xc8d8ff, rimStrength: 0.45 }); const mGunD = toon(0x2a2e3a, { rimStrength: 0.35 });
  const mMirror = toon(0xd8f0ff, { rim: 0xffffff, rimStrength: 0.9, emissive: 0x3a5a6a });
  const mScarf = toon(0xd8322a);
  const mPatch = toon(0xffffff, { map: chevronPatch('espalda', '#3d4524', '#f2c23a', 2) });
  const mSweat = toon(0x9fe0ff, { rim: 0xffffff, rimStrength: 0.8, emissive: 0x1a4a6a });
  const mRope = toon(0xc8b080);

  // ---------- Cabo Larguirucho (mira a +X) ----------
  const A = trooper(body, M, {
    p: [0.1, 0, 0], yaw: 0, hipY: 0.17, gap: 0.065, legR: 0.045, bootScale: 0.9,
    profile: [[0, 0], [0.09, 0], [0.115, 0.04], [0.12, 0.12], [0.122, 0.2], [0.1, 0.25], [0.055, 0.28], [0, 0.287]],
    tScale: [1, 1, 1.12], shirt: shirtA, headY: 0.165, R: 0.17, shW: 0.115, skull: [1, 1.05, 0.98],
    face: { eyeSize: 0.048, eyeGap: 0.06, eyeY: 0.1, iris: 0x2a5a8a, browMat: mBlond, browY: 0.42, browX: 0.36, browTilt: -0.25, browLen: 0.05, browThick: 0.014, noseR: 0.035, noseY: -0.08, mouth: 'grin', mouthY: -0.36, mouthW: 0.052, mouthH: 0.45, mouthRoll: -0.12 },
  });
  // mentón cuadrado
  mesh(A.head, roundedBox(0.12, 0.08, 0.17, 0.04, 2), M.skin, [0.07, -0.1, 0], [0, 0, 0.35]);
  const hA = helmetM1(A.head, mHelmet, mHelmetRim, 0.215, [-0.01, 0.07, 0]);
  hA.rotation.z = -0.08;
  // espejo retrovisor en un alambre
  const mir = grp(hA, [-0.02, 0.15, 0.13], [0, 0, 0]);
  mesh(mir, tube([[0, 0, 0], [0.0, 0.08, 0.03], [-0.04, 0.13, 0.05]], 0.006, 10, 4), mGunD);
  const mirHead = grp(mir, [-0.05, 0.14, 0.05], [0, 0.4, 0]);
  mesh(mirHead, cyl(0.04, 0.04, 0.012, 18), mGunD, [0, 0, 0], [0, 0, Math.PI / 2]);
  mesh(mirHead, cyl(0.032, 0.032, 0.004, 18), mMirror, [-0.008, 0, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  mesh(A.torso, roundedBox(0.008, 0.05, 0.05, 0.004, 1), mPatch, [0.0, 0.22, 0.125], [0, -1.4, 0]).userData.noOutline = true;
  // carabina
  const rifleP = grp(A.torso, [0.12, 0.12, 0.06]);
  const rifle = grp(rifleP);
  mesh(rifle, roundedBox(0.2, 0.05, 0.04, 0.015, 2), mWood, [0.0, 0, 0]);
  mesh(rifle, roundedBox(0.09, 0.07, 0.035, 0.015, 2), mWood, [-0.12, -0.015, 0], [0, 0, 0.15]);
  mesh(rifle, roundedBox(0.16, 0.035, 0.034, 0.01, 2), mGun, [0.06, 0.035, 0]);
  bake(rifle, mGunD, (q) => {
    mesh(q, cyl(0.012, 0.012, 0.2, 10), mGunD, [0.22, 0.03, 0], [0, 0, Math.PI / 2]);
    mesh(q, cyl(0.017, 0.017, 0.03, 10), mGunD, [0.32, 0.03, 0], [0, 0, Math.PI / 2]);
    mesh(q, roundedBox(0.03, 0.06, 0.02, 0.006, 1), mGunD, [0.04, -0.04, 0], [0, 0, -0.15]);
    mesh(q, roundedBox(0.008, 0.025, 0.008, 0.002, 1), mGunD, [0.3, 0.055, 0]);
  }, { outline: 0.006 });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.34, 0.03, 0); rifle.add(muzzle);
  const flashA = muzzleFlash(rifle, [0.35, 0.03, 0], 0xffd36a, 0.9);
  const hRA = handBaked(rifle, M.skin, 0.042, 1, [-0.04, -0.035, 0.035]);
  const hLA = handBaked(rifle, M.skin, 0.042, -1, [0.13, -0.015, -0.03]);
  const armsA = [makeArm(body, A.shR, hRA, mSleeveA, M.skin, { r: 0.032, sleeve: 0.6 }), makeArm(body, A.shL, hLA, mSleeveA, M.skin, { r: 0.032, sleeve: 0.6 })];

  // ---------- Soldado Retaco (mira a -X) ----------
  const B = trooper(body, MB, {
    p: [-0.11, 0, 0], yaw: Math.PI, hipY: 0.14, gap: 0.08, legR: 0.055, bootScale: 1.0,
    profile: [[0, 0], [0.12, 0], [0.155, 0.04], [0.165, 0.1], [0.155, 0.17], [0.12, 0.22], [0.06, 0.245], [0, 0.25]],
    tScale: [1, 1, 1.08], shirt: shirtB, headY: 0.16, R: 0.18, shW: 0.15, skull: [1.02, 0.95, 1.04],
    face: { eyeSize: 0.05, eyeGap: 0.068, eyeY: 0.1, iris: 0x2a1a10, browMat: mHair, browY: 0.4, browX: 0.36, browTilt: 0.3, browLen: 0.06, browThick: 0.02, noseR: 0.048, noseY: -0.08, noseMat: toon(0xa8603e, { rimStrength: 0.4 }), mouth: 'o', mouthY: -0.48, mouthW: 0.04 },
  });
  // bigotazo y pañuelo rojo en la cabeza
  const st2 = grp(B.F.face); B.F.place(st2, 0, -0.26, 0);
  bake(st2, mHair, (q) => { for (const sx of [-1, 1]) mesh(q, lumpy(capsule(0.03, 0.06, 6, 10), 0.1, 60), mHair, [sx * 0.045, -0.01, 0], [0, 0, sx * 1.2], [1, 1, 0.7]); }, { outline: 0.008 });
  const bandana = grp(B.head, [0, 0.0, 0]);
  mesh(bandana, new THREE.SphereGeometry(0.188, 26, 12, 0, Math.PI * 2, 0, Math.PI * 0.4), mScarf, [-0.005, 0.02, 0], [0, 0, 0.12]);
  const knot = grp(bandana, [-0.17, 0.04, 0]);
  bake(knot, mScarf, (q) => { mesh(q, sph(0.025, 10, 8), mScarf); for (const sz of [-1, 1]) mesh(q, new THREE.ConeGeometry(0.03, 0.09, 6), mScarf, [-0.04, -0.03, sz * 0.02], [sz * 0.4, 0, 2.2], [1, 1, 0.4]); }, { outline: 0.006 });
  // dos pistolas
  const pist = (side) => {
    const pv = grp(B.torso, [0.14, 0.12, side * 0.13]);
    const gg = grp(pv);
    mesh(gg, roundedBox(0.15, 0.05, 0.035, 0.014, 2), mGun, [0.06, 0.02, 0]);
    bake(gg, mGunD, (q) => {
      mesh(q, roundedBox(0.045, 0.09, 0.03, 0.012, 2), mGunD, [-0.005, -0.035, 0], [0, 0, -0.3]);
      mesh(q, cyl(0.012, 0.012, 0.03, 10), mGunD, [0.145, 0.025, 0], [0, 0, Math.PI / 2]);
      mesh(q, torus(0.02, 0.005, 5, 12, Math.PI), mGunD, [0.03, -0.01, 0], [0, 0, Math.PI]);
    }, { outline: 0.005 });
    const hand = handBaked(gg, MB.skin, 0.045, side, [-0.01, -0.04, 0]);
    const fl = muzzleFlash(gg, [0.17, 0.025, 0], 0xffd36a, 0.7);
    return { pv, gg, hand, fl };
  };
  const pR = pist(1), pL = pist(-1); // en el marco local del retaco (+Z = su derecha)
  const muzzleBack = new THREE.Object3D(); muzzleBack.position.set(0.17, 0.025, 0); pR.gg.add(muzzleBack);
  const armsB = [makeArm(body, B.shR, pR.hand, mSleeveB, MB.skin, { r: 0.038, sleeve: 0.55 }), makeArm(body, B.shL, pL.hand, mSleeveB, MB.skin, { r: 0.038, sleeve: 0.55 })];

  // ---------- Cinturón compartido con hebillón y cuerda ----------
  const belt = grp(body, [0, 0.19, 0]);
  mesh(belt, torus(0.2, 0.022, 8, 36), mBelt, [0, 0, 0], [Math.PI / 2, 0, 0], [1.2, 0.68, 1]);
  mesh(belt, roundedBox(0.03, 0.06, 0.08, 0.012, 2), mBrass, [0, 0, 0.142], [0, Math.PI / 2, 0]);
  mesh(belt, tube([[0.0, 0.03, 0.145], [0.03, -0.02, 0.16], [0.0, -0.08, 0.17], [-0.03, -0.13, 0.16]], 0.009, 12, 5), mRope);

  finish(root, 0.011);
  report(root, 'espalda');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.4, shoot_back: 0.5, hurt: 0.3, place: 0.42 });
  return {
    root, muzzle, muzzleBack,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, 0.02 + SPIN + Math.sin(t * 0.7) * 0.1, 0); body.scale.set(1, 1, 1);
      // --- idle: vigilan en direcciones opuestas; de vez en cuando el cabo mira por el espejito ---
      const br = Math.sin(t * 2.2);
      A.torso.rotation.set(Math.sin(t * 1.1) * 0.03, 0, 0.04 + br * 0.015);
      B.torso.rotation.set(Math.sin(t * 1.1 + 2) * 0.03, 0, 0.06 - br * 0.015);
      A.torso.scale.set(1, 1 + br * 0.015, 1); B.torso.scale.set(1 + br * 0.02, 1 - br * 0.01, 1 + br * 0.02);
      const peek = kf((t % 6) / 6, [[0, 0], [0.55, 0], [0.62, 1], [0.8, 1], [0.86, 0], [1, 0]]);
      A.head.rotation.set(peek * 0.15, -0.25 + peek * 0.5, 0.05 + peek * 0.15);
      B.head.rotation.set(Math.sin(t * 0.9) * 0.05, 0.25 + Math.sin(t * 0.6) * 0.3, 0.03);
      rifleP.position.set(0.12, 0.12, 0.06); rifleP.rotation.set(0, 0.12, -0.02 + br * 0.02);
      pR.pv.position.set(0.15, 0.14, 0.13); pL.pv.position.set(0.15, 0.14, -0.13);
      pR.pv.rotation.set(-0.15, -0.1, 0.25 + Math.sin(t * 2.2) * 0.04); pL.pv.rotation.set(0.15, 0.1, 0.25 + Math.sin(t * 2.2 + 1) * 0.04);
      A.body.position.set(0, 0, 0); B.body.position.set(0, 0, 0); A.body.scale.set(1, 1, 1); B.body.scale.set(1, 1, 1);
      let bA = blinkAt(t, seed), bB = blinkAt(t + 1.3, seed + 2), eyeA = 1, eyeB = 1, mB = 1;
      flashA.fire(null); pR.fl.fire(null); pL.fl.fire(null);

      // --- disparo adelante: culatazo que aplasta al compañero contra su espalda ---
      const s = st.get('shoot');
      if (s != null) {
        const kick = kf(s, [[0, 0], [0.04, -0.1], [0.07, 0.55], [0.18, 0.2], [0.3, -0.05], [0.4, 0]]);
        rifleP.rotation.z += kick * 0.6; rifleP.position.x -= kick * 0.05;
        A.body.position.x = -kick * 0.04;
        const sq = kf(s, [[0, 1], [0.07, 1], [0.12, 0.8], [0.22, 1.08], [0.32, 0.97], [0.4, 1]]);
        B.body.scale.set(2 - sq, sq, 2 - sq);
        eyeB = kf(s, [[0, 1], [0.08, 1], [0.12, 1.45], [0.3, 1.2], [0.4, 1]]);
        mB = kf(s, [[0, 1], [0.1, 1], [0.14, 2], [0.4, 1]]);
        A.head.rotation.z += kick * 0.2;
        bA = s < 0.06 ? 0.6 : 0;
        flashA.fire(s > 0.05 && s < 0.13 ? (s - 0.05) / 0.08 : null);
      }
      // --- disparo atrás: el retaco suelta dos tiros (pistola derecha, luego izquierda) ---
      const b = st.get('shoot_back');
      if (b != null) {
        const k1 = kf(b, [[0, 0], [0.03, -0.1], [0.06, 0.6], [0.16, 0.1], [0.25, 0]]);
        const k2 = kf(b, [[0, 0], [0.16, 0], [0.19, -0.1], [0.22, 0.6], [0.32, 0.1], [0.42, 0]]);
        pR.pv.rotation.z += k1 * 0.8; pR.pv.position.x -= k1 * 0.05;
        pL.pv.rotation.z += k2 * 0.8; pL.pv.position.x -= k2 * 0.05;
        B.body.position.x = -(k1 + k2) * 0.03;
        B.torso.rotation.y += (k1 - k2) * 0.15;
        const sq = kf(b, [[0, 1], [0.07, 1], [0.1, 0.88], [0.2, 1.04], [0.24, 0.88], [0.34, 1.04], [0.5, 1]]);
        A.body.scale.set(2 - sq, sq, 2 - sq);
        eyeA = kf(b, [[0, 1], [0.08, 1.35], [0.4, 1.2], [0.5, 1]]);
        mB = 1.8; bB = 0;
        pR.fl.fire(b > 0.05 && b < 0.13 ? (b - 0.05) / 0.08 : null);
        pL.fl.fire(b > 0.21 && b < 0.29 ? (b - 0.21) / 0.08 : null);
      }
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 50, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.12], [0.3, 0]]);
        const c = kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]]);
        bA = Math.max(bA, c); bB = Math.max(bB, c); mB = 1.6;
      }
      placePose(body, st.get('place'));
      A.F.eyes.scale.setScalar(eyeA); B.F.eyes.scale.setScalar(eyeB);
      A.F.blink(bA); B.F.blink(bB);
      B.F.mouth.scale.set(1, mB, 1);
      body.updateWorldMatrix(true, true);
      for (const a of armsA) a.solve();
      for (const a of armsB) a.solve();
    },
  };
}

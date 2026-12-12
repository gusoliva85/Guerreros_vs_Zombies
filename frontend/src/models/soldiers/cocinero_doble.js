// "Hermanos Sartén" — gemelos cocineros que discuten sin parar con una sartén cada uno:
// Flaco (alto, gorro altísimo, bigote fino) y Gordo (bajito, barrigón, bigotazo y huevo frito en la sartén).
// `produce` (0.8 s): chocan las sartenes en alto ¡CLANG! y salen volando dos raciones (muzzle sobre las sartenes).
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, torus, rep, lumpy, makeArm, mitten, starGeo,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
  fabricTex, smoothLathe, bootTex, laceTex, humanoid, clothTexture,
} from './_comun.js';

function jacketTex(key, name) {
  return fabricTex(key, {
    base: '#ddd6c6', seed: key.length, folds: 14, seamsU: [0.5], seamsV: [0.1],
    extra: (g, z) => {
      // doble botonadura cruzada
      g.fillStyle = 'rgba(60,50,40,0.18)'; g.fillRect(z * 0.2, z * 0.12, z * 0.012, z * 0.78);
      for (let i = 0; i < 4; i++) for (const du of [0.17, 0.33]) {
        g.fillStyle = '#5a4a3a'; g.beginPath(); g.arc(z * du, z * (0.25 + i * 0.16), z * 0.016, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.arc(z * du - 2, z * (0.25 + i * 0.16) - 2, z * 0.005, 0, 7); g.fill();
      }
      // manchas de salsa
      g.fillStyle = 'rgba(170,60,36,0.7)'; g.beginPath(); g.arc(z * 0.3, z * 0.62, z * 0.025, 0, 7); g.fill();
      g.beginPath(); g.arc(z * 0.33, z * 0.58, z * 0.008, 0, 7); g.fill();
      g.fillStyle = 'rgba(120,90,40,0.55)'; g.beginPath(); g.arc(z * 0.12, z * 0.4, z * 0.018, 0, 7); g.fill();
      // cinta con nombre
      g.fillStyle = '#3d4524'; g.fillRect(z * 0.05, z * 0.16, z * 0.1, z * 0.045);
      g.fillStyle = '#f2e6c8'; g.font = `bold ${z * 0.026}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(name, z * 0.1, z * 0.183, z * 0.09);
    },
  });
}

function pan(parent, m, p, r) {
  const g = grp(parent, p, r);
  // el origen es el agarre del mango; la sartén se abre hacia +X
  mesh(g, capsule(0.016, 0.07, 4, 10), m.wood, [0.0, 0, 0], [0, 0, Math.PI / 2]);
  mesh(g, cyl(0.009, 0.009, 0.07, 8), m.iron, [0.07, 0.006, 0], [0, 0, Math.PI / 2 - 0.15]);
  const dish = grp(g, [0.2, 0.012, 0]);
  mesh(dish, lathe([[0, -0.012], [0.085, -0.012], [0.1, 0.0], [0.108, 0.018], [0.1, 0.018], [0.092, 0.002], [0, 0.0]], 28), m.iron);
  mesh(dish, cyl(0.09, 0.09, 0.004, 24), m.ironIn, [0, 0.002, 0]).userData.noOutline = true;
  return { g, dish };
}

function cook(parent, M, o) {
  const cg = grp(parent, o.p, [0, o.yaw, 0]);
  cg.scale.setScalar(o.scale);
  const H = humanoid(cg, {
    legMat: M.pants, bootMat: M.boot, soleMat: M.sole, laceMat: M.lace,
    hipY: o.hipY, gap: o.gap, legR: o.legR, bootScale: o.bootScale,
    torsoY: o.hipY - 0.03, torsoMat: o.jacket, profile: o.profile, torsoScale: o.torsoScale,
    R: o.R, skinMat: M.skin, headY: o.headY, face: o.face, shoulder: o.shoulder,
  });
  const top = o.profile[o.profile.length - 1][1];
  // pañuelo rojo
  mesh(H.chest, lumpy(torus(o.scarfR, 0.022, 8, 20), 0.1, 50), M.scarf, [0.01, top - 0.01, 0], [Math.PI / 2, 0, 0]);
  mesh(H.chest, new THREE.ConeGeometry(0.035, 0.065, 4), M.scarf, [o.scarfR + 0.015, top - 0.035, 0.0], [0, 0, Math.PI - 0.5], [1, 1, 0.5]);
  // delantal (cuarto frontal)
  const ap = o.profile.slice(1, 4).map(([r, y]) => [r + 0.008, y]);
  mesh(H.chest, lathe(ap, 12, Math.PI / 2 - 0.95, 1.9), M.apron, [0, 0, 0], [0, 0, 0], o.torsoScale);
  mesh(H.chest, torus(o.profile[2][0] + 0.004, 0.01, 6, 28), M.apronTie, [0, o.profile[2][1], 0], [Math.PI / 2, 0, 0], [o.torsoScale[0], o.torsoScale[2], 1]).userData.outlineThickness = 0.005;
  // gorro de chef
  const hat = grp(H.head, [-0.01, o.R * 0.72, 0], [0, 0, -0.08]);
  mesh(hat, cyl(o.R * 0.86, o.R * 0.8, 0.06, 28, true), M.hatBand, [0, 0.03, 0]);
  const puffs = grp(hat, [0, 0.06, 0]);
  for (const [x, y, z, s] of o.puffs) mesh(puffs, lumpy(sph(s, 18, 14), 0.08, 30), M.hat, [x, y, z]);
  // brazos: mano derecha en la sartén, izquierda gesticulando
  const P = pan(H.torso, M, o.panP, o.panR);
  const hR = mitten(P.g, M.skin, 0.04, 1, [-0.02, 0, 0], {});
  const hL = mitten(H.torso, M.skin, 0.04, -1, o.handL, {});
  const aR = makeArm(cg, H.shR, hR, M.sleeve, M.skin, { r: o.armR, sleeve: 0.55, sleeveR: 1.25, cuff: M.cuff });
  const aL = makeArm(cg, H.shL, hL, M.sleeve, M.skin, { r: o.armR, sleeve: 0.55, sleeveR: 1.25, cuff: M.cuff });
  return { cg, H, hat, P, hL, aR, aL };
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales (por instancia) ----------
  const camo = camoTexture(CAMO_OLIVE, 6);
  const M = {
    pants: toon(0xffffff, { map: rep(camo, 0.5, 0.6) }),
    boot: toon(0xffffff, { map: bootTex('twins', '#3a2a24') }), sole: toon(PAL.sole),
    lace: toon(0xffffff, { map: laceTex('twins', '#2e201a', '#d8c8a0') }),
    skin: toon(0xf2b48a, { rim: 0xffe0c8, rimStrength: 0.3 }),
    sleeve: toon(0xffffff, { map: rep(clothTexture('twinSleeve', '#ddd6c6', 'rgba(0,0,0,0.1)', 3), 1, 1) }),
    cuff: toon(0xc8bfae),
    scarf: toon(0xd8322a),
    apron: toon(0xffffff, { map: rep(camo, 0.7, 0.5), side: THREE.DoubleSide }),
    apronTie: toon(0x46502a),
    hat: toon(0xe2ddd2, { rim: 0xffffff, rimStrength: 0.22 }),
    hatBand: toon(0xffffff, { map: rep(camoTexture(['#8a9a4c', '#647432', '#b0b46c', '#46502a'], 22), 2, 0.3), side: THREE.DoubleSide }),
    wood: toon(0x7a4422), iron: toon(0x2e323c, { rim: 0x9ab0d0, rimStrength: 0.55 }), ironIn: toon(0x4a505e),
  };
  const mHair = toon(0x2a1a14, { rim: 0x8a6a5a, rimStrength: 0.35 });
  const mNose = toon(0xe8705e, { rimStrength: 0.45 });
  const mBlush = toon(0xff6f76, { rimStrength: 0 });
  const mEggW = toon(0xe6e2d8, { rimStrength: 0.15 }); const mYolk = toon(0xffb81a, { emissive: 0x3a2000 });
  const mBacon = toon(0xc0503a); const mSteam = glow(0xf0f0ea, 0.9, { transparent: true, opacity: 0.55, depthWrite: false });
  const mClang = glow(0xffe27a, 2.2, { transparent: true, opacity: 1, depthWrite: false });

  // ---------- Flaco (alto, detrás) ----------
  const tall = cook(body, M, {
    p: [-0.22, 0, -0.03], yaw: -0.2, scale: 0.86,
    hipY: 0.32, gap: 0.065, legR: 0.044, bootScale: 0.95,
    jacket: toon(0xffffff, { map: jacketTex('twinTallJ', 'FLACO') }),
    profile: [[0, 0], [0.09, 0], [0.115, 0.04], [0.122, 0.13], [0.12, 0.21], [0.1, 0.27], [0.06, 0.3], [0, 0.305]],
    torsoScale: [1, 1, 1.0], R: 0.155, headY: 0.155, armR: 0.032, scarfR: 0.065,
    face: {
      eyeSize: 0.046, eyeGap: 0.058, eyeY: 0.12, iris: 0x3a2214, lidMat: M.skin, lid: 0.45, lidTilt: 0.3,
      browMat: mHair, browY: 0.47, browX: 0.36, browTilt: -0.55, browLen: 0.06, browThick: 0.02,
      noseR: 0.04, noseY: -0.08, noseMat: mNose, earR: 0.045,
      mouth: 'o', mouthY: -0.5, mouthW: 0.04,
    },
    shoulder: [0, 0.255, 0.12],
    puffs: [[0, 0.05, 0, 0.1], [0.02, 0.13, 0, 0.095], [0.0, 0.21, 0, 0.085]],
    panP: [0.2, 0.5, 0.2], panR: [0.2, 0, 1.0], handL: [0.15, 0.17, -0.12],
  });
  // bigote fino de lápiz y perilla
  const tF = tall.H.F;
  const tSt = grp(tF.face); tF.place(tSt, 0, -0.3, 0.0);
  for (const s of [-1, 1]) mesh(tSt, capsule(0.008, 0.055, 4, 8), mHair, [s * 0.032, 0, 0], [0, 0, Math.PI / 2 + s * 0.35]);
  const goatee = mesh(tF.face, new THREE.ConeGeometry(0.018, 0.04, 8), mHair); tF.place(goatee, 0, -0.78, 0.0); goatee.rotation.x += Math.PI;

  // ---------- Gordo (bajito, delante) ----------
  const short = cook(body, M, {
    p: [0.19, 0, 0.05], yaw: -0.9, scale: 0.76,
    hipY: 0.13, gap: 0.09, legR: 0.062, bootScale: 1.08,
    jacket: toon(0xffffff, { map: jacketTex('twinFatJ', 'GORDO') }),
    profile: [[0, -0.03], [0.16, -0.03], [0.21, 0.03], [0.232, 0.11], [0.222, 0.19], [0.18, 0.25], [0.11, 0.285], [0, 0.295]],
    torsoScale: [1.06, 1, 1.04], R: 0.175, headY: 0.15, armR: 0.042, scarfR: 0.1,
    face: {
      eyeSize: 0.05, eyeGap: 0.07, eyeY: 0.12, iris: 0x3a2214, lidMat: M.skin, lid: 0.35, lidTilt: 0.25,
      browMat: mHair, browY: 0.47, browX: 0.38, browTilt: -0.5, browLen: 0.07, browThick: 0.024,
      noseR: 0.058, noseY: -0.08, noseMat: mNose, earR: 0.052, blushMat: mBlush,
      mouth: 'o', mouthY: -0.6, mouthW: 0.05,
    },
    shoulder: [0, 0.22, 0.19],
    puffs: [[0, 0.03, 0, 0.13], [0.06, 0.06, 0.06, 0.09], [0.06, 0.06, -0.06, 0.09], [-0.05, 0.07, 0, 0.1]],
    panP: [0.3, 0.24, 0.1], panR: [0, -0.3, 0.15], handL: [0.24, 0.16, -0.18],
  });
  const sF = short.H.F;
  // bigotazo de morsa
  const sSt = grp(sF.face); sF.place(sSt, 0, -0.27, 0.0);
  mesh(sSt, lumpy(sph(0.055, 18, 12), 0.1, 60), mHair, [0, 0, 0], [0, 0, 0], [1.7, 0.7, 0.85]);
  for (const s of [-1, 1]) mesh(sSt, lumpy(capsule(0.035, 0.05, 6, 10), 0.12, 70), mHair, [s * 0.085, -0.03, -0.01], [0, 0, s * 0.6], [1, 1, 0.75]);
  // huevo frito + panceta en la sartén del Gordo
  const egg = grp(short.P.dish, [0, 0.006, 0]);
  mesh(egg, lumpy(sph(0.06, 20, 8), 0.15, 8), mEggW, [-0.01, 0, 0.01], [0, 0, 0], [1, 0.12, 1]).userData.noOutline = true;
  mesh(egg, sph(0.024, 16, 12), mYolk, [-0.005, 0.006, 0.012], [0, 0, 0], [1, 0.7, 1]);
  mesh(egg, roundedBox(0.09, 0.008, 0.022, 0.004, 1), mBacon, [0.02, 0.006, -0.045], [0, 0.3, 0.05]).userData.noOutline = true;
  // vapor del huevo
  const steam = [];
  for (let i = 0; i < 3; i++) { const s = mesh(short.P.dish, sph(0.022, 10, 8), mSteam); s.userData.noOutline = true; steam.push(s); }

  // ---------- ¡CLANG! y muzzle ----------
  const clang = grp(body, [0.0, 0.88, 0.02]);
  const star = mesh(clang, starGeo(0.16, 0.06, 8), mClang, [0, 0, 0.02]); star.userData.noOutline = true;
  clang.visible = false;
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.0, 0.84, 0); body.add(muzzle);

  finish(root);

  // ---------- Animación ----------
  const st = actions({ produce: 0.8, hurt: 0.3, place: 0.42 });
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); body.scale.set(1, 1, 1);
      // --- idle: discusión por turnos (cada 1.4 s cambia quién grita) ---
      const turn = Math.floor(t / 1.4) % 2; // 0 grita Flaco, 1 grita Gordo
      const ph = (t % 1.4) / 1.4;
      const yell = Math.sin(Math.min(1, ph / 0.85) * Math.PI);
      const jab = Math.sin(t * 13) * yell;
      const T = tall.H, S = short.H;
      const aT = turn === 0 ? yell : 0, aS = turn === 1 ? yell : 0;
      // Flaco: se inclina sobre el Gordo, sartén en alto
      tall.cg.rotation.set(-aT * 0.08, -0.2, -aT * 0.05);
      T.torso.rotation.set(-0.12 - aT * 0.12, 0, -aT * 0.08 + Math.sin(t * 1.7) * 0.02);
      T.head.rotation.set(-0.08 - aT * 0.08, -0.3, -0.28 - aT * 0.08 + jab * 0.06);
      tall.P.g.rotation.set(0.2, 0, 1.0 + jab * 0.35 * (aT > 0 ? 1 : 0.3));
      tall.hL.position.set(0.17 + aT * 0.05, 0.2 + jab * aT * 0.04, -0.06);
      tall.hL.rotation.set(0, 0, -0.6);
      // Gordo: mira hacia arriba a su hermano, sartén apuntando
      short.cg.rotation.set(aS * 0.06, -0.9, aS * 0.04);
      S.torso.rotation.set(0.1 + aS * 0.1, 0, aS * 0.08 + Math.sin(t * 1.9) * 0.02);
      S.head.rotation.set(0.06 + aS * 0.06, 0.45, 0.25 + aS * 0.08 + jab * 0.05);
      short.P.g.rotation.set(0, -0.3, 0.15 + jab * 0.25 * (aS > 0 ? 1 : 0.3));
      short.hL.position.set(0.06 + aS * 0.14, 0.1 + aS * 0.2, -0.23);
      short.hL.rotation.set(0, 0, aS * 0.8);
      S.chest.scale.set(1, 1 + Math.sin(t * 2.2) * 0.015, 1);
      let mT = 0.45 + aT * (0.7 + Math.abs(Math.sin(t * 17)) * 0.6), mS = 0.45 + aS * (0.7 + Math.abs(Math.sin(t * 15)) * 0.6);
      let blT = blinkAt(t, seed), blS = blinkAt(t + 0.7, seed + 3);
      tall.hat.rotation.z = -0.08 - jab * aT * 0.05;
      steam.forEach((s, i) => {
        const u = (t * 0.6 + i / 3) % 1;
        s.position.set(Math.sin(t * 2 + i) * 0.02, 0.03 + u * 0.18, (i - 1) * 0.02);
        s.scale.setScalar(0.5 + u * 1.3); s.material.opacity = 0.55 * (1 - u);
      });

      // --- produce: chocan sartenes en alto (0.3 s ¡CLANG!) y lanzan las raciones (0.68 s) ---
      const p = st.get('produce');
      clang.visible = false;
      if (p != null) {
        const up = kf(p, [[0, 0], [0.22, 1], [0.32, 1.05], [0.42, 0.9], [0.6, 1.1], [0.7, 0.4], [0.8, 0]]);
        const flip = kf(p, [[0, 0], [0.55, 0], [0.66, 1], [0.8, 0]]);
        T.torso.rotation.set(-0.05 + up * 0.15, 0, -up * 0.25);
        T.head.rotation.set(-0.05, -0.4, 0.1 + 0.2 * up);
        tall.P.g.rotation.set(0.2 - up * 0.2, 0, 1.1 + up * 0.35 - flip * 0.8);
        tall.P.g.position.set(0.2 + up * 0.03, 0.5 + up * 0.08, 0.2 + up * 0.04);
        S.torso.rotation.set(0.05 - up * 0.2, 0, up * 0.2);
        S.head.rotation.set(0.05, 0.1, 0.25 + up * 0.15);
        short.P.g.rotation.set(up * 0.5, -0.3 * (1 - up), 0.15 + up * 1.4 - flip * 0.9);
        short.P.g.position.set(0.3 - up * 0.24, 0.24 + up * 0.28, 0.1 + up * 0.14);
        short.cg.position.y = 0.14 * 0 + kf(p, [[0, 0], [0.2, 0.05], [0.32, 0.07], [0.45, 0]]);
        short.hL.position.set(0.12, 0.2 + up * 0.15, -0.2); tall.hL.position.set(0.12, 0.24 + up * 0.15, -0.12);
        mT = mS = 0.6 + kf(p, [[0, 0], [0.3, 1.2], [0.5, 0.6], [0.66, 1.2], [0.8, 0]]);
        if (p > 0.28 && p < 0.46) {
          const u = (p - 0.28) / 0.18;
          clang.visible = true; clang.scale.setScalar(0.4 + u * 1.2); clang.rotation.z = u * 0.6;
          mClang.opacity = 1 - u * u;
        }
        blT = blS = kf(p, [[0, 0], [0.26, 0], [0.3, 0.9], [0.42, 0.9], [0.48, 0]]);
      } else {
        short.cg.position.y = 0;
        tall.P.g.position.set(0.2, 0.5, 0.2); short.P.g.position.set(0.3, 0.24, 0.1);
      }
      const h = st.get('hurt');
      if (h != null) {
        const w = wobble(h, 55, 9) * 0.03;
        body.position.z += w;
        T.head.rotation.z += kf(h, [[0, 0], [0.05, 0.25], [0.3, 0]]);
        S.head.rotation.z -= kf(h, [[0, 0], [0.05, 0.25], [0.3, 0]]);
        blT = blS = kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]]);
        mT = mS = 1.3;
      }
      placePose(body, st.get('place'));
      T.F.blink(blT); S.F.blink(blS);
      T.F.mouth.scale.set(1, mT, 1); S.F.mouth.scale.set(1, mS, 1);
      body.updateWorldMatrix(true, true);
      tall.aR.solve(); tall.aL.solve(); short.aR.solve(); short.aL.solve();
    },
  };
}

// "Doble Gatillo" — pistolero chulesco: tupé engominado, gafas de aviador, palillo en la boca,
// chaleco táctico y dos pistolas cromadas. `shoot` dispara la derecha y 0.16 s después la izquierda
// (el `muzzle` se mueve al cañón que dispara). En idle hace girar una pistola en el dedo.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, makeArm, mitten, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, clothTexture,
  fabricTex, smoothLathe, bootTex, laceTex, pouch, grenade, grenadeTex, rivets, humanoid, muzzleFlash,
} from './_comun.js';

function pistol(parent, m, side) {
  const g = grp(parent);
  mesh(g, roundedBox(0.24, 0.07, 0.056, 0.022, 3), m.slide, [0.06, 0.04, 0]);
  mesh(g, roundedBox(0.2, 0.012, 0.03, 0.005, 1), m.gold, [0.07, 0.078, 0]).userData.outlineThickness = 0.004;
  mesh(g, roundedBox(0.19, 0.045, 0.05, 0.016, 2), m.frame, [0.03, -0.005, 0]);
  mesh(g, cyl(0.024, 0.024, 0.04, 16), m.frame, [0.19, 0.04, 0], [0, 0, Math.PI / 2]);
  mesh(g, cyl(0.014, 0.014, 0.008, 12), m.dark, [0.212, 0.04, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  mesh(g, roundedBox(0.065, 0.13, 0.05, 0.022, 2), m.pearl, [-0.045, -0.065, 0], [0, 0, -0.28]);
  rivets(g, m.gold, [[-0.04, -0.06, side * 0.027], [-0.055, -0.1, side * 0.027]], 0.006);
  mesh(g, torus(0.024, 0.006, 6, 14, Math.PI), m.frame, [0.02, -0.03, 0], [0, 0, Math.PI]);
  mesh(g, roundedBox(0.028, 0.026, 0.022, 0.008, 1), m.frame, [-0.07, 0.07, 0], [0, 0, 0.4]);
  mesh(g, roundedBox(0.014, 0.018, 0.012, 0.004, 1), m.gold, [0.165, 0.083, 0]).userData.noOutline = true;
  const tip = new THREE.Object3D(); tip.position.set(0.225, 0.04, 0); g.add(tip);
  const fl = muzzleFlash(g, [0.24, 0.04, 0], 0xffd36a, 0.85);
  return { g, tip, fl };
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const camo = camoTexture(CAMO_OLIVE, 13);
  const mTee = toon(0xffffff, { map: fabricTex('dgTee', { base: '#c9b98a', seed: 13, folds: 16, seamsU: [0.5], seamsV: [0.06] }) });
  const vestTex = fabricTex('dgVest', {
    camo: ['#5a6630', '#465024', '#77804a', '#353c1c'], seed: 14, tile: 4, tileY: 2, folds: 10, seamsV: [0.3, 0.62],
    pockets: [{ u: 0.12, v: 0.42, w: 0.12, h: 0.2 }, { u: 0.38, v: 0.42, w: 0.12, h: 0.2 }, { u: 0.13, v: 0.75, w: 0.08, h: 0.12 }],
    extra: (g, z) => {
      g.fillStyle = '#1a1220'; g.fillRect(z * 0.32, z * 0.18, z * 0.1, z * 0.05);
      g.fillStyle = '#f2c23a'; g.font = `bold ${z * 0.03}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('DOBLE G', z * 0.37, z * 0.205, z * 0.095);
    },
  });
  const mVest = toon(0xffffff, { map: vestTex, side: THREE.DoubleSide });
  const mPants = toon(0xffffff, { map: rep(camo, 0.5, 0.6) });
  const mSleeve = toon(0xffffff, { map: rep(clothTexture('dgSleeve', '#c9b98a', 'rgba(0,0,0,0.14)', 3), 1, 1) });
  const mSkin = toon(PAL.skinTan, { rim: 0xffd8b0, rimStrength: 0.32 });
  const mHair = toon(0x2a1a14, { rim: 0x9ab0ff, rimStrength: 0.55 });
  const mBoot = toon(0xffffff, { map: bootTex('dg', '#3a2a24') }); const mSole = toon(PAL.sole);
  const mLace = toon(0xffffff, { map: laceTex('dg', '#2e201a', '#d8c8a0') });
  const mWeb = toon(0xffffff, { map: rep(clothTexture('webbing', '#7a6a3e', 'rgba(0,0,0,0.25)', 3), 6, 1) });
  const mPouch = toon(0x56622c); const mPouchD = toon(0x404a20);
  const mBrass = toon(PAL.brass, { rimStrength: 0.5 });
  const mLens = toon(0x1a2030, { rim: 0x9ad8ff, rimStrength: 1.0 });
  const mGoldF = toon(0xf2c23a, { rim: 0xffffff, rimStrength: 0.5 });
  const mPick = toon(0xe8c890);
  const mGlove = toon(0x2b2530, { rimStrength: 0.35 });
  const mNade = toon(0xffffff, { map: grenadeTex() });
  const gm = {
    slide: toon(0xc8d0dc, { rim: 0xffffff, rimStrength: 0.7 }), frame: toon(0x5a6274, { rim: 0xc8d8ff, rimStrength: 0.45 }),
    gold: toon(0xf2c23a, { rim: 0xffffff, rimStrength: 0.4 }), dark: toon(0x14101a, { rimStrength: 0 }),
    pearl: toon(0xf4ece0, { rim: 0xffe8f0, rimStrength: 0.6 }),
  };

  // ---------- Cuerpo ----------
  const H = humanoid(body, {
    legMat: mPants, bootMat: mBoot, soleMat: mSole, laceMat: mLace, hipY: 0.16, gap: 0.08, legR: 0.056,
    torsoY: 0.13, torsoMat: mTee, profile: [[0, 0], [0.11, 0], [0.145, 0.04], [0.158, 0.11], [0.162, 0.18], [0.13, 0.24], [0.075, 0.275], [0, 0.285]],
    R: 0.19, skinMat: mSkin, headY: 0.17,
    face: {
      eyeSize: 0.056, eyeGap: 0.07, eyeY: 0.06, iris: 0x2a4a2a, lidMat: mSkin, lid: 0.5, lidTilt: 0.1,
      browMat: mHair, browY: 0.42, browX: 0.36, browTilt: -0.2, browLen: 0.065, browThick: 0.021,
      noseR: 0.036, noseY: -0.15, mouth: 'grin', mouthY: -0.42, mouthW: 0.055, mouthH: 0.38, mouthX: 0.12, mouthRoll: -0.22,
    },
    shoulder: [0.0, 0.225, 0.15],
  });
  const { torso, chest, head, F } = H;
  // Chaleco abierto por delante
  mesh(chest, smoothLathe([[0.13, 0.03], [0.162, 0.08], [0.17, 0.15], [0.168, 0.2], [0.14, 0.25], [0.1, 0.27]], 20, 28, Math.PI / 2 + 0.28, Math.PI * 2 - 0.56), mVest, [0, 0, 0], [0, 0, 0], [1.03, 1, 1.08]);
  for (const sz of [-1, 1]) mesh(chest, roundedBox(0.01, 0.2, 0.012, 0.004, 1), toon(0x353c1c), [0.155, 0.15, sz * 0.045], [0, 0, 0.12]).userData.outlineThickness = 0.004;
  // Cinturón, cartucheras, granada
  mesh(torso, torus(0.152, 0.02, 8, 32), mWeb, [0, 0.04, 0], [Math.PI / 2, 0, 0], [1, 1.05, 1]);
  const bk = grp(torso, [0.158, 0.04, 0]);
  mesh(bk, roundedBox(0.02, 0.05, 0.07, 0.01, 2), mBrass);
  mesh(bk, roundedBox(0.01, 0.028, 0.045, 0.005, 1), gm.dark, [0.007, 0, 0]).userData.noOutline = true;
  pouch(torso, mPouch, mPouchD, [0.1, 0.03, 0.125], [0, -0.75, 0], 0.05, 0.05, 0.03, mBrass);
  pouch(torso, mPouch, mPouchD, [0.1, 0.03, -0.125], [0, 0.75, 0], 0.05, 0.05, 0.03, mBrass);
  grenade(chest, mNade, gm.frame, [0.12, 0.17, -0.11], [0, 0.6, 0.2], 0.85);
  // Pañuelo rojo al cuello (chulería)
  mesh(chest, lumpy(torus(0.08, 0.022, 8, 20), 0.1, 50), toon(0xd8322a), [0.02, 0.27, 0], [Math.PI / 2, 0, 0]);
  mesh(chest, new THREE.ConeGeometry(0.035, 0.07, 4), toon(0xd8322a), [0.1, 0.245, 0.02], [0, 0, Math.PI - 0.5], [1, 1, 0.5]);

  // ---------- Cabeza: tupé, patillas, gafas, palillo ----------
  const R = H.R;
  mesh(head, new THREE.SphereGeometry(R * 1.04, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.4), mHair, [-0.01, 0.0, 0], [0, 0, 0.12]);
  const quiff = grp(head, [0.06, R * 0.86, 0], [0, 0, -0.5]);
  mesh(quiff, lumpy(capsule(0.07, 0.1, 8, 14), 0.06, 40), mHair, [0.03, 0.03, 0], [0, 0, -0.7], [1, 1, 1.15]);
  mesh(quiff, sph(0.06, 16, 12), mHair, [0.1, 0.07, 0], [0, 0, 0], [1.1, 0.9, 1.1]);
  for (const sz of [-1, 1]) mesh(head, capsule(0.022, 0.05, 4, 8), mHair, [0.0, -0.04, sz * R * 0.93], [0, 0, 0.1]);
  const shades = grp(F.face); const shBase = F.eyes.position.clone().add(new THREE.Vector3(0, 0.004, 0.045)); shades.position.copy(shBase);
  for (const sx of [-1, 1]) {
    const l = mesh(shades, sph(0.05, 18, 12), mLens, [sx * 0.07, -0.004, -0.012], [0, sx * 0.25, sx * 0.25], [1.2, 0.95, 0.35]);
    mesh(shades, torus(0.05, 0.006, 6, 20), mGoldF, [sx * 0.07, -0.004, -0.004], [0, sx * 0.25, sx * 0.25], [1.2, 0.95, 1]).userData.noOutline = true;
  }
  mesh(shades, capsule(0.005, 0.03, 3, 6), mGoldF, [0, 0.022, 0.006], [0, 0, Math.PI / 2]).userData.noOutline = true;
  for (const sx of [-1, 1]) mesh(shades, capsule(0.005, 0.12, 3, 6), mGoldF, [sx * 0.13, 0.01, -0.07], [Math.PI / 2, sx * 0.4, 0]).userData.noOutline = true;
  mesh(F.teeth, roundedBox(0.016, 0.016, 0.012, 0.004, 1), mGoldF, [0.018, 0, 0.012]).userData.noOutline = true;
  const pick = grp(F.face); F.place(pick, 0.32, -0.43, 0.0);
  mesh(pick, cyl(0.005, 0.003, 0.11, 6), mPick, [0.05, 0, 0.02], [0, 0.6, Math.PI / 2 + 0.25]);

  // ---------- Dos pistolas cromadas ----------
  const gpR = grp(torso, [0.2, 0.16, 0.17]), gpL = grp(torso, [0.2, 0.15, -0.15]);
  const PR = pistol(gpR, gm, 1), PL = pistol(gpL, gm, -1);
  const handR = mitten(PR.g, mGlove, 0.046, 1, [-0.05, -0.06, 0.0], { fingerMat: mSkin });
  const handL = mitten(PL.g, mGlove, 0.046, -1, [-0.05, -0.06, 0.0], { fingerMat: mSkin });
  const muzzle = new THREE.Object3D(); PR.tip.add(muzzle);
  const armR = makeArm(body, H.shR, handR, mSleeve, mSkin, { r: 0.04, sleeve: 0.42, sleeveR: 1.2 });
  const armL = makeArm(body, H.shL, handL, mSleeve, mSkin, { r: 0.04, sleeve: 0.42, sleeveR: 1.2 });

  finish(root);

  // ---------- Animación ----------
  const st = actions({ shoot: 0.42, hurt: 0.3, place: 0.42 });
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.4, 0); body.scale.set(1, 1, 1);
      // --- idle: chulería, balanceo con ritmo, gira una pistola cada pocos segundos ---
      const sw = Math.sin(t * 2.4);
      torso.rotation.set(sw * 0.05, 0, -0.06 + Math.abs(sw) * 0.02);
      chest.scale.set(1, 1 + Math.sin(t * 1.8) * 0.015, 1);
      head.rotation.set(sw * 0.07, -0.3, 0.12 + Math.sin(t * 1.2) * 0.04);
      gpR.position.set(0.2, 0.15, 0.17); gpL.position.set(0.22, 0.17, -0.15);
      gpR.rotation.set(-0.35 + sw * 0.05, 0.25, -0.05);
      gpL.rotation.set(0.35 - sw * 0.05, 0.1, -0.05);
      const cyc = (t % 6) / 6;
      if (cyc > 0.82) { const u = (cyc - 0.82) / 0.18; PR.g.rotation.z = -Math.sin(u * Math.PI) * 0.4 - u * Math.PI * 4; }
      else PR.g.rotation.z = 0;
      pick.rotation.z = Math.sin(t * 3.1) * 0.25;
      // se baja las gafas y guiña de vez en cuando
      const peek = kf(((t + 3) % 9) / 9, [[0, 0], [0.62, 0], [0.66, 1], [0.76, 1], [0.8, 0], [1, 0]]);
      shades.position.set(shBase.x, shBase.y - peek * 0.05, shBase.z + peek * 0.01);
      let blink = blinkAt(t, seed);
      const wink = peek > 0.9 ? Math.max(0, Math.sin(((t + 3) % 9) * 5)) : 0;

      const s = st.get('shoot');
      PR.fl.fire(null); PL.fl.fire(null);
      if (s != null) {
        const kR = kf(s, [[0, 0], [0.025, 0.5], [0.12, 0.12], [0.2, 0]]);
        const kL = kf(s, [[0, 0], [0.16, 0], [0.185, 0.5], [0.28, 0.12], [0.38, 0]]);
        gpR.rotation.z += kR; gpR.position.x -= kR * 0.06;
        gpL.rotation.z += kL; gpL.position.x -= kL * 0.06;
        torso.rotation.z += (kR + kL) * 0.2;
        torso.rotation.y = (kR - kL) * 0.12;
        head.rotation.z += (kR + kL) * 0.12;
        if (s < 0.09) PR.fl.fire(s / 0.09);
        if (s > 0.16 && s < 0.25) PL.fl.fire((s - 0.16) / 0.09);
        // el muzzle salta a la pistola que dispara
        if (s >= 0.14 && muzzle.parent !== PL.tip) PL.tip.add(muzzle);
      } else {
        torso.rotation.y = 0;
        if (muzzle.parent !== PR.tip) PR.tip.add(muzzle);
      }
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.15], [0.3, 0]]);
        shades.position.y -= kf(h, [[0, 0], [0.05, 0.04], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.8], [0.22, 0.8], [0.3, 0]]));
      }
      placePose(body, st.get('place'));
      F.blink(Math.max(blink, 0));
      F.eyeL.scale.y *= 1 - wink * 0.9;
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

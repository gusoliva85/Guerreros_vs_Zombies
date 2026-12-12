// "Mina Topo" — topo-soldado minero con casco de minero y una mina antitanque atada encima.
// Al colocarlo está ENTERRADO: montículo de tierra con un solo ojo asomando y un cartel "¡NO PISAR!".
// 'armed' (0.7 s): revienta el montículo y asoma medio cuerpo con cara malvada; la mina del casco
// parpadea en rojo. Después queda armado (idle armado con la luz parpadeando). muzzle = la mina.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, buildFace, makeArm, mitten,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, easeOutBack, clamp01,
  fabricTex, rivets,
} from './_comun.js';

function dirtTex() {
  return paintedTexture('moleDirt', 256, (g, z) => {
    g.fillStyle = '#7a5434'; g.fillRect(0, 0, z, z);
    for (let i = 0; i < 500; i++) {
      const c = ['rgba(60,38,22,0.5)', 'rgba(150,110,70,0.45)', 'rgba(40,26,14,0.4)'][i % 3];
      g.fillStyle = c; g.beginPath(); g.arc((i * 73.7) % z, (i * 41.3) % z, 1.5 + (i % 4), 0, 7); g.fill();
    }
  }, { repeat: true });
}
function signTex() {
  return paintedTexture('noPisar', 128, (g, z) => {
    g.fillStyle = '#c89a5a'; g.fillRect(0, 0, z, z);
    for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(90,60,30,0.25)'; g.fillRect(0, i * z / 8 + 3, z, 2); }
    g.fillStyle = '#b8281e'; g.font = `bold ${z * 0.24}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('¡NO', z * 0.5, z * 0.33, z * 0.9); g.fillText('PISAR!', z * 0.5, z * 0.64, z * 0.94);
  });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const mDirt = toon(0xffffff, { map: rep(dirtTex(), 1.5, 1), rimStrength: 0.12 });
  const mDirtD = toon(0x4a3020, { rimStrength: 0 });
  const mPebble = toon(0x8a8478); const mGrass = toon(0x5a9a2a);
  const mFur = toon(0x5a4a48, { rim: 0xb8a8c8, rimStrength: 0.45 });
  const mFurL = toon(0x8a7470, { rimStrength: 0.2 });
  const mPink = toon(0xf08a9a, { rim: 0xffd0d8, rimStrength: 0.4 });
  const mClaw = toon(0xe0d6c0, { rimStrength: 0.2 });
  const mVest = toon(0xffffff, { map: fabricTex('moleVest', {
    camo: CAMO_OLIVE, seed: 51, tile: 4, tileY: 2, folds: 10, seamsU: [0.5],
    pockets: [{ u: 0.14, v: 0.55, w: 0.12, h: 0.16 }, { u: 0.36, v: 0.55, w: 0.12, h: 0.16 }],
  }) });
  const mHelmet = toon(0xf2c23a, { rim: 0xfff0b0, rimStrength: 0.35 });
  const mHelmetD = toon(0xb8862a);
  const mLamp = toon(0x3a3a40); const mLens = glow(0xffd88a, 0.9);
  const mMine = toon(0x5a6630, { rim: 0xd8e8a0, rimStrength: 0.4 }); const mMineD = toon(0x3d4524);
  const mMetal = toon(0x9aa4b0, { rim: 0xffffff, rimStrength: 0.5 });
  const mLed = glow(0xff2a1a, 2.5);
  const mLedOff = toon(0x5a1a14);
  const mStrap = toon(0x4a3a26);
  const mWood = toon(0x8a5a2a); const mSign = toon(0xffffff, { map: signTex() });
  const mWhite = toon(0xdde2ea); const mIris = toon(0x1a1410);

  // ---------- Tierra: montículo (enterrado) y anillo (armado) ----------
  const ground = grp(body);
  const mound = grp(ground);
  mesh(mound, lumpy(new THREE.SphereGeometry(0.3, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), 0.1, 14), mDirt, [0, 0, 0], [0, 0, 0], [1, 0.55, 1]);
  for (const [x, z, s] of [[0.18, 0.18, 0.06], [-0.2, 0.12, 0.05], [0.05, -0.24, 0.055], [-0.12, -0.18, 0.045]]) mesh(mound, lumpy(sph(s, 12, 8), 0.25, 20), mDirt, [x, s * 0.3, z], [0, 0, 0], [1, 0.7, 1]);
  for (const [x, z] of [[0.27, -0.05], [-0.06, 0.3], [-0.28, -0.04]]) mesh(mound, lumpy(sph(0.022, 8, 6), 0.3, 30), mPebble, [x, 0.015, z]);
  for (const [x, z] of [[0.26, -0.1], [-0.25, -0.15]]) for (let i = 0; i < 3; i++) mesh(mound, new THREE.ConeGeometry(0.01, 0.06, 4), mGrass, [x + i * 0.015, 0.06, z], [0, 0, (i - 1) * 0.4]).userData.noOutline = true;
  // ojo asomando por una grieta del montículo
  const peek = grp(mound, [0.1, 0.11, 0.2], [0, -1.1, 0]);
  mesh(peek, sph(0.05, 16, 10), mDirtD, [-0.01, 0, 0], [0, 0, 0], [0.7, 0.75, 1.3]).userData.noOutline = true;
  const pEye = grp(peek, [0.02, 0.0, 0]);
  mesh(pEye, sph(0.05, 16, 12), mWhite);
  const pIris = mesh(pEye, sph(0.024, 12, 8), mIris, [0.035, 0, 0], [0, 0, 0], [0.6, 1, 1]); pIris.userData.noOutline = true;
  mesh(pIris, sph(0.007, 8, 6), glow(0xffffff, 1.1), [0.02, 0.01, 0.008]).userData.noOutline = true;
  const pLid = mesh(pEye, new THREE.SphereGeometry(0.054, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mFur, [0, 0, 0], [0, 0, -0.5]);
  // cartel ¡NO PISAR!
  const sign = grp(mound, [-0.12, 0.1, 0.16], [0, -0.6, 0.08]);
  mesh(sign, cyl(0.008, 0.008, 0.26, 6), mWood, [0, 0.08, 0]);
  mesh(sign, roundedBox(0.012, 0.09, 0.11, 0.004, 1), mSign, [0.01, 0.19, 0]);
  // anillo de tierra para el estado armado
  const rim = grp(ground);
  mesh(rim, lumpy(torus(0.2, 0.07, 10, 32), 0.15, 12), mDirt, [0, 0.02, 0], [Math.PI / 2, 0, 0], [1, 1, 0.6]);
  mesh(rim, cyl(0.19, 0.19, 0.01, 28), mDirtD, [0, 0.005, 0]).userData.noOutline = true;
  for (const [x, z] of [[0.3, 0.1], [-0.2, 0.26], [0.1, -0.3]]) mesh(rim, lumpy(sph(0.04, 10, 8), 0.25, 20), mDirt, [x, 0.015, z], [0, 0, 0], [1, 0.6, 1]);
  // terrones que salen volando al emerger
  const clods = [];
  for (let i = 0; i < 5; i++) { const c = mesh(ground, lumpy(sph(0.035, 10, 8), 0.3, 20, i), mDirt); c.visible = false; clods.push({ c, a: i * 1.26 + 0.3 }); }

  // ---------- Topo ----------
  const mole = grp(body);
  const torso = grp(mole, [0, 0, 0]);
  mesh(torso, sph(0.17, 28, 20), mFur, [0, 0.05, 0], [0, 0, 0], [0.95, 1.2, 1.05]);
  mesh(torso, lathe([[0.15, -0.1], [0.172, 0.0], [0.176, 0.08], [0.155, 0.16], [0.11, 0.2]], 28), mVest, [0, 0, 0], [0, 0, 0], [0.97, 1, 1.07]);
  mesh(torso, sph(0.1, 16, 12), mFurL, [0.12, 0.1, 0], [0, 0, 0], [0.4, 0.8, 0.9]).userData.noOutline = true;
  // bandolera con cartuchos de dinamita pequeños
  mesh(torso, torus(0.17, 0.014, 6, 30), mStrap, [0.0, 0.08, 0], [Math.PI / 2 + 0.6, 0.0, 0.3], [1, 1.05, 1]);
  const head = grp(torso, [0.04, 0.27, 0]);
  const R = 0.15;
  mesh(head, sph(R, 32, 24), mFur, [0, 0, 0], [0, 0, 0], [1.08, 0.95, 1]);
  // hocico alargado
  mesh(head, sph(0.08, 20, 14), mFurL, [0.12, -0.04, 0], [0, 0, 0], [1.1, 0.8, 0.95]);
  const F = buildFace(head, mFur, {
    R, eyeSize: 0.05, eyeGap: 0.056, eyeY: 0.1, iris: 0x1a1410, pupil: 0.9, lidMat: mFur, lid: 0.5, lidTilt: -0.35,
    browMat: toon(0x2a2020), browY: 0.5, browX: 0.3, browTilt: -0.55, browLen: 0.05, browThick: 0.016,
    noseR: 0.045, noseY: -0.18, noseMat: mPink, earR: 0.035, earInner: mPink,
    mouth: 'grin', mouthY: -0.5, mouthW: 0.065, mouthH: 0.5, mouthOut: 0.06, teethColor: 0xe0dccc,
  });
  F.nose && F.nose.position.add(new THREE.Vector3(0, 0, 0.06));
  // bigotes
  for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) {
    const w = mesh(F.face, capsule(0.0025, 0.09, 2, 4), toon(0x2a2020), [0, 0, 0]); F.place(w, sx * 0.32, -0.25 - i * 0.07, 0.05);
    w.rotation.z += Math.PI / 2 + sx * (0.15 - i * 0.3); w.userData.noOutline = true;
  }
  // paletas
  mesh(F.face, roundedBox(0.04, 0.035, 0.012, 0.005, 1), toon(0xe6e0cc), [0, 0, 0]).position.copy(F.at(0, -0.6, 0.075));
  // casco de minero amarillo con lámpara
  const helmet = grp(head, [-0.03, R * 0.68, 0], [0, 0, 0.18]);
  mesh(helmet, new THREE.SphereGeometry(R * 1.08, 32, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), mHelmet, [0, 0, 0], [0, 0, 0], [1.05, 0.8, 1.02]);
  mesh(helmet, cyl(R * 1.25, R * 1.25, 0.012, 32), mHelmet, [0.015, 0.0, 0], [0, 0, 0], [1.08, 1, 1]);
  mesh(helmet, roundedBox(R * 2.0, 0.02, 0.03, 0.01, 2), mHelmetD, [0, R * 0.85, 0]).userData.outlineThickness = 0.004;
  const lamp = grp(helmet, [R * 1.0, R * 0.42, 0], [0, 0, -0.35]);
  mesh(lamp, cyl(0.035, 0.03, 0.04, 16), mLamp, [0.0, 0, 0], [0, 0, Math.PI / 2]);
  mesh(lamp, cyl(0.028, 0.028, 0.006, 16), mLens, [0.022, 0, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  // mina antitanque atada encima
  const mine = grp(helmet, [-0.01, R * 0.8, 0]); mine.scale.setScalar(1.25);
  mesh(mine, lathe([[0, -0.02], [0.1, -0.02], [0.112, 0.0], [0.11, 0.028], [0.09, 0.036], [0, 0.036]], 32), mMine);
  mesh(mine, torus(0.106, 0.008, 6, 32), mMineD, [0, 0.006, 0], [Math.PI / 2, 0, 0]).userData.outlineThickness = 0.004;
  mesh(mine, cyl(0.04, 0.045, 0.02, 20), mMetal, [0, 0.045, 0]);
  rivets(mine, mMetal, [[0.07, 0.036, 0.04], [-0.07, 0.036, 0.04], [0.07, 0.036, -0.04], [-0.07, 0.036, -0.04]], 0.007);
  const led = mesh(mine, sph(0.016, 12, 8), mLed, [0, 0.062, 0]); led.userData.noOutline = true;
  const ledOff = mesh(mine, sph(0.016, 12, 8), mLedOff, [0, 0.062, 0]); ledOff.userData.noOutline = true;
  const ledHalo = mesh(mine, sph(0.04, 12, 8), glow(0xff3a2a, 1.4, { transparent: true, opacity: 0.35, depthWrite: false }), [0, 0.062, 0]);
  ledHalo.userData.noOutline = true;
  for (const sz of [-1, 1]) mesh(helmet, capsule(0.007, 0.12, 3, 6), mStrap, [0.0, R * 0.55, sz * 0.09], [sz * 0.5, 0, 0]).userData.noOutline = true;
  // brazos con garras apoyadas en el borde del agujero
  const shR = new THREE.Object3D(); shR.position.set(0.02, 0.14, 0.14); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0.02, 0.14, -0.14); torso.add(shL);
  const paws = [];
  for (const sz of [1, -1]) {
    const p = grp(mole, [0.2, 0.06, sz * 0.17]);
    mesh(p, sph(0.05, 16, 12), mPink, [0, 0, 0], [0, 0, 0], [1.1, 0.6, 1.2]);
    for (let i = 0; i < 4; i++) mesh(p, new THREE.ConeGeometry(0.011, 0.05, 6), mClaw, [0.05, -0.005, (i - 1.5) * 0.022], [0, 0, -Math.PI / 2 - 0.4]).userData.outlineThickness = 0.004;
    paws.push(p);
  }
  const armR = makeArm(mole, shR, paws[0], mFur, mFur, { r: 0.04, sleeve: 0.5, sleeveR: 1.1 });
  const armL = makeArm(mole, shL, paws[1], mFur, mFur, { r: 0.04, sleeve: 0.5, sleeveR: 1.1 });

  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.05, 0); mine.add(muzzle);

  finish(root);

  // ---------- Animación ----------
  const st = actions({ armed: 0.7, hurt: 0.3, place: 0.42 });
  let armed = false;
  const play = (a) => { if (a === 'armed') armed = true; return st.play(a); };
  return {
    root, muzzle, play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.35, 0); body.scale.set(1, 1, 1);
      const a = st.get('armed');
      const em = a != null ? a / 0.7 : (armed ? 1 : 0); // 0 enterrado → 1 fuera
      // --- montículo / anillo ---
      const burst = a != null ? clamp01(a / 0.15) : (armed ? 1 : 0);
      mound.visible = burst < 1; rim.visible = burst > 0;
      mound.scale.set(1 + burst * 0.3, 1 - burst * 0.8, 1 + burst * 0.3);
      rim.scale.setScalar(0.6 + burst * 0.4);
      // enterrado: respira, el ojo mira a los lados y parpadea
      if (!armed) {
        mound.scale.y *= 1 + Math.sin(t * 1.8) * 0.03;
        const look = Math.sin(t * 0.7) > 0.3 ? 0.6 : (Math.sin(t * 0.7) < -0.5 ? -0.6 : 0);
        pIris.position.set(Math.cos(look) * 0.037, -0.004, Math.sin(look) * 0.037); pIris.rotation.y = -look;
        const b = blinkAt(t, seed);
        pLid.rotation.z = 0.55 - b * 1.3;
        peek.position.y = 0.1 + kf((t % 5) / 5, [[0, 0], [0.7, 0], [0.75, 0.03], [0.9, 0.03], [0.95, 0], [1, 0]]);
        sign.rotation.z = 0.08 + Math.sin(t * 2.3) * 0.03;
      }
      // terrones volando
      clods.forEach(({ c, a: ang }, i) => {
        if (a == null || a > 0.6) { c.visible = false; return; }
        const u = a / 0.6; c.visible = true;
        c.position.set(Math.cos(ang) * (0.1 + u * 0.35), 0.1 + u * 0.55 - u * u * 0.6, Math.sin(ang) * (0.1 + u * 0.35));
        c.rotation.set(u * 6, u * 4, 0);
      });
      // --- topo emergiendo (medio cuerpo fuera) ---
      mole.visible = em > 0.05;
      const rise = a != null ? easeOutBack(clamp01((a - 0.05) / 0.45)) : em;
      mole.position.y = -0.42 + rise * 0.42;
      // idle armado: se frota las garras, ríe malvado, la mina parpadea
      const cackle = Math.max(0, Math.sin(t * 0.9)) ** 4;
      torso.rotation.set(Math.sin(t * 1.4) * 0.04, -0.2 + Math.sin(t * 0.6) * 0.15, -0.05 + cackle * 0.1);
      head.rotation.set(Math.sin(t * 1.1) * 0.06, -0.15, -0.05 + Math.sin(t * 18) * 0.03 * cackle);
      const rub = Math.sin(t * 9) * 0.03 * (0.3 + cackle);
      paws[0].position.set(0.22, 0.06 + rub, 0.15); paws[1].position.set(0.22, 0.06 - rub, -0.15);
      paws[0].rotation.set(0, 0, -0.2); paws[1].rotation.set(0, 0, -0.2);
      const blinkOn = armed && ((t * 2.2) % 1) < 0.45;
      led.visible = blinkOn; ledHalo.visible = blinkOn; ledOff.visible = !blinkOn;
      if (blinkOn) ledHalo.scale.setScalar(1 + Math.sin(t * 20) * 0.15);
      let mouthS = 0.8 + cackle * 0.6 + Math.abs(Math.sin(t * 20)) * cackle * 0.4;
      let blink = blinkAt(t, seed);
      if (a != null) { mouthS = 1.2; head.rotation.z += kf(a, [[0, 0], [0.3, 0.2], [0.7, 0]]); }

      const h = st.get('hurt');
      if (h != null) {
        const w = wobble(h, 55, 9) * 0.03;
        if (armed) { mole.position.x += w; blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]])); mouthS = 1.4; }
        else { mound.position.x = w; pLid.rotation.z = -0.6; }
      } else mound.position.x = 0;
      placePose(body, st.get('place'));
      F.blink(blink);
      F.mouth.scale.set(1, mouthS, 1);
      if (mole.visible) { body.updateWorldMatrix(true, true); armR.solve(); armL.solve(); }
      armR.sleeve.visible = armR.fore.visible = mole.visible; armL.sleeve.visible = armL.fore.visible = mole.visible;
    },
  };
}

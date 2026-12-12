// "Lanzador de Pegamento" — artillero pícaro con peto manchado, gafas de soldador y guantes de goma amarillos,
// junto a una catapulta de cuchara de madera y un bidón de pegamento amarillo burbujeante.
// `shoot` = tira de la palanca, el brazo dispara la cuchara hacia +X (muzzle = cuchara) y se recarga.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, makeArm, mitten, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, clothTexture,
  fabricTex, smoothLathe, bootTex, laceTex, rivets, humanoid,
} from './_comun.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const camo = camoTexture(CAMO_OLIVE, 31);
  const overallTex = fabricTex('pegOverall', {
    base: '#55602e', seed: 31, folds: 16, seamsU: [0.5], seamsV: [0.35],
    pockets: [{ u: 0.25, v: 0.62, w: 0.12, h: 0.14, flap: false }],
    extra: (g, z) => {
      const splat = (x, y, r) => { g.fillStyle = 'rgba(255,214,40,0.95)'; g.beginPath(); for (let a = 0; a <= 6.3; a += 0.4) { const rr = r * (0.7 + 0.4 * Math.abs(Math.sin(a * 3 + x))); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); g.fillRect(x - 3, y, 6, r * 1.6); };
      splat(z * 0.2, z * 0.5, z * 0.035); splat(z * 0.33, z * 0.7, z * 0.025); splat(z * 0.1, z * 0.8, z * 0.02); splat(z * 0.7, z * 0.4, z * 0.03);
    },
  });
  const mOverall = toon(0xffffff, { map: overallTex });
  const mShirt = toon(0xffffff, { map: rep(clothTexture('pegShirt', '#d8c89a', 'rgba(0,0,0,0.14)', 3), 1, 1) });
  const mPants = toon(0xffffff, { map: rep(clothTexture('pegPants', '#55602e', 'rgba(0,0,0,0.2)', 4), 1, 1) });
  const mSkin = toon(PAL.skinLight, { rim: 0xffe0c8, rimStrength: 0.3 });
  const mGlove = toon(0xffd02a, { rim: 0xffffff, rimStrength: 0.45 });
  const mHair = toon(0x6a3a1e, { rimStrength: 0.35 });
  const mBoot = toon(0xffffff, { map: bootTex('peg', '#3a2a24') }); const mSole = toon(PAL.sole);
  const mLace = toon(0xffffff, { map: laceTex('peg', '#2e201a', '#ffd02a') });
  const mGog = toon(0x2b2530); const mGogL = toon(0x6ad8b0, { emissive: 0x0a3a2a, rim: 0xffffff, rimStrength: 0.9 });
  const mStrap = toon(0x3a3028);
  const mBuckle = toon(PAL.brass, { rimStrength: 0.5 });
  const woodTex = paintedTexture('woodPlank', 128, (g, z) => {
    g.fillStyle = '#a8743a'; g.fillRect(0, 0, z, z);
    g.strokeStyle = 'rgba(90,50,20,0.55)'; g.lineWidth = 2;
    for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(0, i * 15 + 4); g.bezierCurveTo(z * 0.3, i * 15 + 9, z * 0.6, i * 15 - 2, z, i * 15 + 5); g.stroke(); }
    g.fillStyle = 'rgba(70,36,12,0.7)'; g.beginPath(); g.ellipse(z * 0.6, z * 0.45, 6, 3, 0, 0, 7); g.fill();
  }, { repeat: true });
  const mWood = toon(0xffffff, { map: woodTex }); const mWoodD = toon(0x6a4422);
  const mMetal = toon(PAL.metal, { rimStrength: 0.45 }); const mMetalL = toon(PAL.metalLight, { rimStrength: 0.4 });
  const mRope = toon(0xc8a86a);
  const mGlue = toon(0xffc81a, { emissive: 0x2a1800, rim: 0xfff4b0, rimStrength: 0.45 });
  const mGlueGlow = glow(0xffe060, 1.6);
  const drumTex = paintedTexture('glueDrum', 256, (g, z) => {
    g.fillStyle = '#4e5a30'; g.fillRect(0, 0, z, z);
    for (const y of [0.2, 0.5, 0.8]) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, y * z - 5, z, 10); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, y * z - 5, z, 3); }
    g.fillStyle = '#ffd02a'; g.fillRect(z * 0.1, z * 0.3, z * 0.32, z * 0.16);
    g.fillStyle = '#1a1220'; g.font = `bold ${z * 0.055}px Arial Black, Arial`; g.textAlign = 'center'; g.fillText('PEGAMENTO', z * 0.26, z * 0.4);
    g.font = `bold ${z * 0.04}px Arial`; g.fillText('¡NO TOCAR!', z * 0.26, z * 0.44);
    g.strokeStyle = 'rgba(220,220,200,0.4)'; g.lineWidth = 1.5; [[0.6, 0.6, 0.66, 0.66], [0.8, 0.3, 0.84, 0.36]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a * z, b * z); g.lineTo(c * z, d * z); g.stroke(); });
  });
  const mDrum = toon(0xffffff, { map: drumTex, rimStrength: 0.4 });

  // ---------- Artillero (detrás, a la izquierda) ----------
  const sol = grp(body, [-0.2, 0, -0.12]);
  const H = humanoid(sol, {
    legMat: mPants, bootMat: mBoot, soleMat: mSole, laceMat: mLace, hipY: 0.15, gap: 0.075, legR: 0.052,
    torsoY: 0.12, torsoMat: mOverall, profile: [[0, 0], [0.11, 0], [0.142, 0.04], [0.15, 0.11], [0.145, 0.17], [0.12, 0.225], [0.07, 0.26], [0, 0.27]],
    R: 0.18, skinMat: mSkin, headY: 0.165,
    face: {
      eyeSize: 0.058, eyeGap: 0.07, eyeY: 0.02, iris: 0x3a2a10, lidMat: mSkin, lid: 0.4, lidTilt: 0.25,
      browMat: mHair, browY: 0.3, browX: 0.37, browTilt: 0.35, browLen: 0.055, browThick: 0.016,
      noseR: 0.034, noseY: -0.17, mouth: 'grin', mouthY: -0.44, mouthW: 0.06, mouthH: 0.75, mouthX: 0.06, mouthRoll: -0.1,
      blushMat: toon(PAL.blush, { rimStrength: 0 }),
    },
    shoulder: [0.0, 0.21, 0.14],
  });
  const { torso, chest, head, F } = H;
  // tirantes del peto y camisa
  mesh(chest, smoothLathe([[0.12, 0.225], [0.07, 0.262], [0.0, 0.272]], 8, 24), mShirt, [0, 0.002, 0], [0, 0, 0], [1.02, 1, 1.07]);
  for (const sz of [-1, 1]) {
    mesh(chest, tube([[0.14, 0.16, sz * 0.06], [0.11, 0.24, sz * 0.075], [0.0, 0.272, sz * 0.08], [-0.12, 0.2, sz * 0.06]], 0.012, 16, 5), mOverall);
    mesh(chest, roundedBox(0.012, 0.026, 0.026, 0.006, 1), mBuckle, [0.148, 0.16, sz * 0.06]).userData.noOutline = true;
  }
  // gafas de soldador en la frente, pelo
  const R = H.R;
  mesh(head, new THREE.SphereGeometry(R * 1.03, 28, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), mHair, [-0.01, 0, 0], [0, 0, 0.18]);
  mesh(head, lumpy(sph(0.05, 12, 10), 0.2, 60), mHair, [0.06, R * 0.95, 0.02]);
  const gog = grp(head, [0.0, R * 0.4, 0], [0, 0, -0.35]);
  mesh(gog, new THREE.CylinderGeometry(R * 0.93, R * 0.93, 0.022, 30, 1, true), toon(0x3a3028, { side: THREE.DoubleSide }), [0, 0, 0]);
  for (const sz of [-1, 1]) {
    mesh(gog, cyl(0.036, 0.04, 0.04, 16), mGog, [R * 0.93, 0, sz * 0.05], [0, 0, Math.PI / 2]);
    mesh(gog, cyl(0.03, 0.03, 0.006, 16), mGogL, [R * 0.93 + 0.022, 0, sz * 0.05], [0, 0, Math.PI / 2]).userData.noOutline = true;
  }
  // gota de pegamento en la mejilla
  const dropG = F.place(mesh(F.face, sph(0.016, 10, 8), mGlue), -0.5, -0.2, -0.004);
  dropG.scale.set(1, 1.4, 0.5);

  // ---------- Catapulta de cuchara ----------
  const cat = grp(body, [0.12, 0, 0.08]);
  for (const sz of [-1, 1]) {
    mesh(cat, roundedBox(0.34, 0.04, 0.035, 0.01, 2), mWood, [0.0, 0.035, sz * 0.08]);
    mesh(cat, roundedBox(0.035, 0.2, 0.03, 0.01, 2), mWood, [0.0, 0.14, sz * 0.08], [0, 0, 0.12]);
    mesh(cat, roundedBox(0.03, 0.3, 0.03, 0.01, 2), mWood, [0.13, 0.17, sz * 0.08], [0, 0, -0.18]);
    rivets(cat, mMetal, [[0.0, 0.035, sz * 0.1], [0.12, 0.035, sz * 0.1], [-0.12, 0.035, sz * 0.1]], 0.008);
  }
  mesh(cat, roundedBox(0.035, 0.035, 0.2, 0.01, 2), mWood, [-0.14, 0.035, 0]);
  mesh(cat, roundedBox(0.035, 0.035, 0.2, 0.01, 2), mWood, [0.14, 0.035, 0]);
  const stopBar = mesh(cat, cyl(0.03, 0.03, 0.22, 12), toon(0x8a2a22), [0.105, 0.31, 0], [Math.PI / 2, 0, 0]);
  mesh(cat, cyl(0.012, 0.012, 0.2, 10), mMetal, [0.0, 0.2, 0], [Math.PI / 2, 0, 0]);
  // cuerdas de torsión
  for (const sz of [-1, 1]) mesh(cat, lumpy(torus(0.026, 0.012, 6, 14), 0.15, 200), mRope, [0.0, 0.2, sz * 0.045], [0, 0, 0]);
  // brazo con cuchara
  const armPiv = grp(cat, [0.0, 0.2, 0]);
  mesh(armPiv, roundedBox(0.34, 0.032, 0.035, 0.01, 2), mWood, [0.16, 0, 0]);
  mesh(armPiv, torus(0.022, 0.006, 6, 12), mMetal, [0.08, 0, 0], [0, Math.PI / 2, 0]).userData.noOutline = true;
  const spoon = grp(armPiv, [0.34, -0.02, 0], [0, 0, Math.PI]);
  mesh(spoon, new THREE.SphereGeometry(0.065, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mMetalL, [0, 0.03, 0], [0, 0, 0], [1, 0.7, 1]);
  mesh(spoon, torus(0.065, 0.007, 6, 22), mMetal, [0, 0.03, 0], [Math.PI / 2, 0, 0]);
  const blob = grp(spoon, [0, 0.035, 0]);
  mesh(blob, lumpy(sph(0.055, 18, 14), 0.12, 70), mGlue, [0, 0.0, 0], [0, 0, 0], [1, 0.75, 1]);
  mesh(blob, sph(0.012, 8, 6), mGlueGlow, [0.02, 0.03, 0.03]).userData.noOutline = true;
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.06, 0); spoon.add(muzzle);
  // palanca de disparo (lado cámara)
  const lever = grp(cat, [-0.15, 0.06, -0.11]);
  mesh(lever, cyl(0.009, 0.009, 0.14, 8), mMetal, [0, 0.07, 0]);
  mesh(lever, sph(0.02, 10, 8), toon(0xd8322a), [0, 0.145, 0]);

  // ---------- Bidón de pegamento ----------
  const drum = grp(body, [-0.3, 0, 0.2]);
  mesh(drum, smoothLathe([[0.0, 0.0], [0.1, 0.0], [0.11, 0.02], [0.115, 0.15], [0.11, 0.28], [0.1, 0.3], [0.09, 0.3]], 16, 28), mDrum, [0, 0, 0], [0, -1.2, 0]);
  const glueTop = mesh(drum, cyl(0.095, 0.095, 0.02, 24), mGlue, [0, 0.296, 0]);
  for (const [a, l] of [[0.6, 0.14], [1.6, 0.09], [2.6, 0.18]]) {
    mesh(drum, tube([[Math.cos(a) * 0.105, 0.3, Math.sin(a) * 0.105], [Math.cos(a) * 0.118, 0.28 - l * 0.4, Math.sin(a) * 0.118], [Math.cos(a) * 0.118, 0.3 - l, Math.sin(a) * 0.118]], 0.012, 8, 6), mGlue);
    mesh(drum, sph(0.016, 8, 6), mGlue, [Math.cos(a) * 0.118, 0.3 - l, Math.sin(a) * 0.118]);
  }
  const bubbles = [];
  for (let i = 0; i < 4; i++) { const b = mesh(drum, sph(0.018, 10, 8), mGlue, [0, 0.31, 0]); b.userData.outlineThickness = 0.005; bubbles.push(b); }
  // un charco en el suelo
  mesh(body, lumpy(sph(0.09, 16, 8), 0.15, 30), mGlue, [-0.14, 0.0, 0.3], [0, 0, 0], [1.4, 0.08, 1]).userData.noOutline = true;

  // ---------- Manos ----------
  const handR = mitten(sol, mGlove, 0.048, 1);
  const handL = mitten(sol, mGlove, 0.048, -1);
  const armR = makeArm(sol, H.shR, handR, mShirt, mGlove, { r: 0.038, sleeve: 0.5, sleeveR: 1.2 });
  const armL = makeArm(sol, H.shL, handL, mShirt, mGlove, { r: 0.038, sleeve: 0.5, sleeveR: 1.2 });
  const leverTip = new THREE.Object3D(); leverTip.position.set(0, 0.145, 0); lever.add(leverTip);

  finish(root);

  // ---------- Animación ----------
  const st = actions({ shoot: 0.55, hurt: 0.3, place: 0.42 });
  const REST = Math.PI - 0.32, FIRE = 1.0;
  const tmp = new THREE.Vector3();
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.3, 0); body.scale.set(1, 1, 1);
      sol.rotation.set(0, -0.25, 0); sol.position.set(-0.18, 0, -0.12); sol.scale.set(1, 1, 1);
      // --- idle: se frota las manos, el pegote tiembla, burbujas en el bidón ---
      const sw = Math.sin(t * 2);
      torso.rotation.set(sw * 0.04, 0, -0.05);
      head.rotation.set(sw * 0.05, -0.4, 0.06 + Math.sin(t * 1.3) * 0.04);
      armPiv.rotation.z = REST + Math.sin(t * 3) * 0.015;
      lever.rotation.z = 0.3;
      blob.scale.set(1 + Math.sin(t * 5) * 0.06, 1 - Math.sin(t * 5) * 0.06, 1 + Math.sin(t * 5 + 1) * 0.06);
      blob.visible = true;
      bubbles.forEach((b, i) => {
        const u = (t * 0.8 + i * 0.27) % 1;
        b.position.set(Math.cos(i * 2.1) * 0.05, 0.305 + u * 0.01, Math.sin(i * 2.1) * 0.05);
        b.scale.setScalar(u < 0.85 ? 0.3 + u * 0.9 : (1 - u) * 6);
      });
      glueTop.scale.set(1, 1 + Math.sin(t * 4) * 0.3, 1);
      // manos: derecha en la palanca; izquierda frotándose
      body.updateWorldMatrix(true, true);
      leverTip.getWorldPosition(tmp); sol.worldToLocal(tmp);
      handR.position.copy(tmp);
      handL.position.set(0.18, 0.28 + Math.sin(t * 8) * 0.01, -0.06 + Math.sin(t * 8) * 0.02);
      let blink = blinkAt(t, seed), mouthS = 1;

      const s = st.get('shoot');
      if (s != null) {
        // tira de la palanca (anticipación) → suelta → el brazo golpea el tope con rebote
        lever.rotation.z = kf(s, [[0, 0.3], [0.1, -0.5], [0.2, -0.5], [0.4, 0.3]]);
        const a = kf(s, [[0, REST], [0.1, REST + 0.12], [0.13, REST + 0.12], [0.18, FIRE - 0.1], [0.24, FIRE + 0.25], [0.3, FIRE - 0.05], [0.36, FIRE + 0.05], [0.44, REST - 0.1], [0.55, REST]]);
        armPiv.rotation.z = a;
        blob.visible = s < 0.18 || s > 0.46;
        if (s > 0.46) blob.scale.setScalar(Math.min(1, (s - 0.46) / 0.09));
        stopBar.scale.set(1, 1, 1);
        const shake = s > 0.17 && s < 0.32 ? wobble(s - 0.17, 60, 12) : 0;
        cat.position.y = Math.abs(shake) * 0.02;
        sol.rotation.z = kf(s, [[0, 0], [0.1, -0.08], [0.2, 0.1], [0.4, 0]]);
        const sq = kf(s, [[0, 1], [0.1, 0.94], [0.2, 1.06], [0.3, 0.98], [0.45, 1]]);
        sol.scale.set(2 - sq, sq, 2 - sq);
        handL.position.y += kf(s, [[0, 0], [0.2, 0], [0.26, 0.2], [0.45, 0.2], [0.55, 0]]);
        handL.position.x -= kf(s, [[0, 0], [0.2, 0], [0.26, 0.08], [0.55, 0]]);
        blink = Math.max(blink, kf(s, [[0, 0], [0.08, 0.6], [0.16, 0.6], [0.2, 0], [0.55, 0]]));
        mouthS = kf(s, [[0, 1], [0.18, 0.7], [0.24, 1.6], [0.5, 1.2], [0.55, 1]]);
        body.updateWorldMatrix(true, true);
        leverTip.getWorldPosition(tmp); sol.worldToLocal(tmp); handR.position.copy(tmp);
      } else cat.position.y = 0;
      const h = st.get('hurt');
      if (h != null) {
        sol.position.z += wobble(h, 55, 9) * 0.03;
        sol.rotation.z += kf(h, [[0, 0], [0.05, 0.15], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]]));
        mouthS = 1.4;
      }
      placePose(body, st.get('place'));
      F.blink(blink);
      F.mouth.scale.set(1, mouthS, 1);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

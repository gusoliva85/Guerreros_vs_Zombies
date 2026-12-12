// "Boxeador Puñetazo" — soldado cachas con casco de sparring oliva, protector bucal verde, tirita en la nariz,
// calzón de camuflaje y guantes de boxeo enormes. `shoot` = jab/gancho hacia +X, `shoot_back` = giro y golpe hacia -X.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, makeArm, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, clothTexture,
  fabricTex, smoothLathe, bootTex, laceTex, rivets, humanoid,
} from './_comun.js';

function glove(parent, m, side) {
  const g0 = grp(parent); const g = grp(g0); g.scale.setScalar(1.25);
  mesh(g, sph(0.08, 24, 18), m.glove, [0.02, 0, 0], [0, 0, 0], [1.15, 1.0, 1.0]);
  mesh(g, sph(0.04, 14, 10), m.glove, [0.0, 0.035, side * 0.06], [0, 0, 0], [1.2, 0.9, 0.8]);
  mesh(g, roundedBox(0.03, 0.06, 0.1, 0.015, 2), m.gloveD, [0.06, 0.03, 0], [0, 0, -0.5]).userData.outlineThickness = 0.005;
  mesh(g, cyl(0.055, 0.06, 0.07, 18), m.glove, [-0.08, 0, 0], [0, 0, Math.PI / 2]);
  mesh(g, cyl(0.062, 0.062, 0.025, 18), m.tape, [-0.105, 0, 0], [0, 0, Math.PI / 2]);
  mesh(g, tube([[-0.07, 0.05, 0], [-0.05, 0.062, 0.015], [-0.03, 0.06, -0.015], [-0.01, 0.065, 0.01]], 0.005, 10, 4), m.tape).userData.noOutline = true;
  return g0;
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const camo = camoTexture(CAMO_OLIVE, 17);
  const mTank = toon(0xffffff, { map: fabricTex('boxTank', {
    base: '#3e4524', seed: 17, folds: 14, seamsU: [0.5], seamsV: [0.05],
    extra: (g, z) => {
      g.fillStyle = 'rgba(242,194,58,0.9)'; g.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? z * 0.03 : z * 0.07; g.lineTo(z * 0.25 + Math.cos(a) * r, z * 0.42 + Math.sin(a) * r); }
      g.fill();
      g.fillStyle = 'rgba(20,24,8,0.8)'; g.font = `bold ${z * 0.045}px Arial Black, Arial`; g.textAlign = 'center'; g.fillText('K.O.', z * 0.25, z * 0.56);
    },
  }) });
  const shortsTex = fabricTex('boxShorts', { camo: CAMO_OLIVE, seed: 18, tile: 4, tileY: 2, folds: 12, seamsU: [0.25, 0.75] });
  const mShorts = toon(0xffffff, { map: shortsTex });
  const mBand = toon(0xffffff, { map: rep(paintedTexture('boxBand', 64, (g, z) => {
    g.fillStyle = '#d8322a'; g.fillRect(0, 0, z, z); g.fillStyle = '#fff3e6'; g.fillRect(0, z * 0.4, z, z * 0.2);
  }, { repeat: true }), 4, 1) });
  const mSkin = toon(PAL.skinDeep, { rim: 0xffc8a0, rimStrength: 0.35 });
  const mBoot = toon(0xffffff, { map: bootTex('box', '#4a5426') }); const mSole = toon(0xe8e4da);
  const mLace = toon(0xffffff, { map: laceTex('box', '#3a4220', '#f4f0e6') });
  const mHead = toon(0x6a4a2a, { rimStrength: 0.4 }); const mHeadD = toon(0x3a2818);
  const mBrow = toon(0x1e1410);
  const mHair = toon(0x1e1410, { rimStrength: 0.4 });
  const mPlaster = toon(0xf0d8b8, { rimStrength: 0.1 });
  const mBruise = toon(0x8a5a8a, { rimStrength: 0 });
  const gm = { glove: toon(0x8a9e3a, { rim: 0xf0ffc8, rimStrength: 0.55 }), gloveD: toon(0x5a6a24), tape: toon(0xf4f0e6, { rimStrength: 0.2 }) };
  const mTag = toon(0xd0d6e0, { rimStrength: 0.6 });

  // ---------- Cuerpo ----------
  const H = humanoid(body, {
    legMat: mSkin, bootMat: mBoot, soleMat: mSole, laceMat: mLace, hipY: 0.17, gap: 0.09, legR: 0.058, bootScale: 1.08,
    torsoY: 0.15, torsoMat: mTank, torsoScale: [1, 1, 1.12],
    profile: [[0, 0], [0.12, 0], [0.145, 0.04], [0.16, 0.1], [0.195, 0.18], [0.2, 0.24], [0.14, 0.29], [0, 0.3]],
    R: 0.175, skinMat: mSkin, headY: 0.16, neckY: 0.28,
    face: {
      eyeSize: 0.048, eyeGap: 0.066, eyeY: 0.08, iris: 0x2a1a10, lidMat: mSkin, lid: 0.47, lidTilt: 0.35,
      browMat: mBrow, browY: 0.36, browX: 0.34, browTilt: 0.4, browLen: 0.06, browThick: 0.019,
      noseR: 0.04, noseY: -0.12, mouth: 'grin', mouthY: -0.42, mouthW: 0.06, mouthH: 0.5, teethColor: 0x6ad84a,
    },
    shoulder: [0.0, 0.24, 0.19],
  });
  const { torso, chest, head, F, L } = H;
  // Deltoides y bíceps
  for (const sz of [-1, 1]) mesh(chest, sph(0.075, 18, 14), mSkin, [0, 0.245, sz * 0.2], [0, 0, 0], [1, 0.85, 1]);
  mesh(chest, cyl(0.09, 0.11, 0.06, 18), mSkin, [0.02, 0.29, 0]);
  // Calzón con cintura de rayas
  const shorts = mesh(torso, smoothLathe([[0, -0.07], [0.12, -0.08], [0.17, -0.04], [0.175, 0.03], [0.162, 0.06], [0, 0.06]], 16, 28), mShorts, [0, -0.01, 0], [0, 0, 0], [1, 1, 1.12]);
  mesh(torso, torus(0.163, 0.018, 8, 32), mBand, [0, 0.05, 0], [Math.PI / 2, 0, 0], [1, 1.12, 1]);
  for (const sz of [-1, 1]) mesh(torso, cyl(0.075, 0.085, 0.09, 18), mShorts, [0, -0.07, sz * 0.09]);
  // Chapas
  mesh(chest, tube([[0.1, 0.28, -0.07], [0.19, 0.2, 0], [0.1, 0.28, 0.07]], 0.004, 12, 4), mTag).userData.noOutline = true;
  mesh(chest, roundedBox(0.01, 0.036, 0.026, 0.006, 1), mTag, [0.198, 0.19, 0.0]).userData.noOutline = true;

  // ---------- Cabeza: casco de sparring, tirita, moratón ----------
  const R = H.R;
  mesh(head, new THREE.SphereGeometry(R * 1.02, 28, 10, 0, Math.PI * 2, 0, Math.PI * 0.3), mHair, [0, 0.005, 0]);
  const hg = grp(head);
  mesh(hg, new THREE.SphereGeometry(R * 1.1, 28, 14, Math.PI * 0.35, Math.PI * 1.3, 0, Math.PI * 0.62), mHead, [-0.005, 0.0, 0], [0, Math.PI, 0]);
  mesh(hg, lumpy(capsule(0.038, 0.12, 6, 14), 0.03, 30), mHead, [R * 0.72, R * 0.6, 0], [Math.PI / 2, 0, 0.75], [1, 1, 0.7]);
  for (const sz of [-1, 1]) {
    mesh(hg, sph(0.058, 18, 14), mHead, [R * 0.5, -R * 0.15, sz * R * 0.84], [0, sz * -0.6, 0], [1.1, 1.3, 0.55]);
    rivets(hg, mHeadD, [[R * 0.56, -R * 0.15, sz * R * 0.9]], 0.009);
  }
  mesh(hg, cyl(0.012, 0.012, R * 2.1, 8), mHeadD, [-R * 0.1, -R * 0.55, 0], [Math.PI / 2, 0, 0]);
  const plaster = grp(F.face); F.place(plaster, 0.05, -0.06, 0.03);
  mesh(plaster, roundedBox(0.06, 0.018, 0.008, 0.004, 1), mPlaster, [0, 0, 0], [0, 0, 0.7]).userData.outlineThickness = 0.004;
  mesh(plaster, roundedBox(0.06, 0.018, 0.008, 0.004, 1), mPlaster, [0, 0, 0.002], [0, 0, -0.7]).userData.outlineThickness = 0.004;
  const bruise = F.place(mesh(F.face, sph(0.028, 12, 8), mBruise), -0.4, 0.05, -0.016);
  bruise.scale.set(1.2, 0.9, 0.35); bruise.userData.noOutline = true;

  // ---------- Guantes y brazos ----------
  const gR = glove(body, gm, 1), gL = glove(body, gm, -1);
  const armR = makeArm(body, H.shR, gR, mSkin, mSkin, { r: 0.052, sleeve: 0.5, sleeveR: 1.25 });
  const armL = makeArm(body, H.shL, gL, mSkin, mSkin, { r: 0.052, sleeve: 0.5, sleeveR: 1.25 });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.12, 0, 0); gR.add(muzzle);
  // estrellita de impacto
  const pow = mesh(body, (() => { const sh = new THREE.Shape(); for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 0.05 : 0.11; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(sh); })(),
    glow(0xfff08a, 2.2, { transparent: true, depthWrite: false }));
  pow.visible = false;

  finish(root, 0.012);

  // ---------- Animación ----------
  const st = actions({ shoot: 0.26, shoot_back: 0.34, hurt: 0.3, place: 0.42 });
  const play0 = st.play;
  let combo = 0;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const guardR = V(0.23, 0.37, 0.12), guardL = V(0.25, 0.43, -0.1);
  const tmp = new THREE.Vector3();
  return {
    root, muzzle,
    play(a) { if (a === 'shoot') combo++; return play0(a); },
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      // --- idle: botecitos sobre las puntas, guardia que se mece ---
      const hop = Math.abs(Math.sin(t * 6));
      body.position.set(0, hop * 0.022, 0); body.rotation.set(0, -0.35, 0); body.scale.set(1, 1 - hop * 0.02, 1);
      L.boots[0].position.y = 0; L.boots[1].position.y = 0;
      torso.rotation.set(Math.sin(t * 3) * 0.06, Math.sin(t * 1.5) * 0.08, -0.12);
      head.rotation.set(Math.sin(t * 3 + 1) * 0.05, -0.3, 0.1);
      gR.position.copy(guardR).add(tmp.set(0, Math.sin(t * 6) * 0.015, 0));
      gL.position.copy(guardL).add(tmp.set(0, Math.sin(t * 6 + 1.5) * 0.015, 0));
      gR.rotation.set(0, 0, 0.3); gL.rotation.set(0, 0, 0.35);
      let blink = blinkAt(t, seed), mouthS = 1;
      pow.visible = false;

      // --- golpe adelante: jab (impar) o gancho (par) ---
      const s = st.get('shoot');
      if (s != null) {
        const ext = kf(s, [[0, 0], [0.03, -0.15], [0.08, 1], [0.13, 1], [0.26, 0]]);
        const hook = combo % 2 === 0;
        const g = hook ? gL : gR;
        g.position.x += ext * 0.27; g.position.y += ext * (hook ? 0.03 : -0.02);
        g.position.z += ext * (hook ? 0.12 : -0.05);
        g.rotation.z -= ext * 0.3;
        torso.rotation.y += ext * (hook ? 0.45 : -0.35);
        body.position.x += ext * 0.04;
        body.scale.set(1 + ext * 0.05, 1 - ext * 0.05, 1);
        mouthS = 1 + ext * 0.5;
        if (s > 0.07 && s < 0.14) { pow.visible = true; g.getWorldPosition(pow.position); body.worldToLocal(pow.position); pow.position.x += 0.1; pow.scale.setScalar(0.6 + (s - 0.07) * 8); pow.rotation.set(0, -0.2, s * 6); }
        if (muzzle.parent !== g) g.add(muzzle);
      }
      // --- golpe atrás: gira el torso y suelta un revés hacia -X ---
      const b = st.get('shoot_back');
      if (b != null) {
        const turn = kf(b, [[0, 0], [0.08, 1], [0.22, 1], [0.34, 0]]);
        const ext = kf(b, [[0, 0], [0.06, 0], [0.12, 1], [0.18, 1], [0.32, 0]]);
        body.rotation.y += turn * 1.9;
        gL.position.x += ext * 0.26; gL.position.z -= ext * 0.04;
        torso.rotation.y -= ext * 0.4;
        body.position.x -= turn * 0.03;
        mouthS = 1 + ext * 0.5;
        if (b > 0.11 && b < 0.19) { pow.visible = true; gL.getWorldPosition(pow.position); body.worldToLocal(pow.position); pow.scale.setScalar(0.6 + (b - 0.11) * 8); pow.rotation.set(0, 0, b * 6); }
        if (muzzle.parent !== gL) gL.add(muzzle);
      }
      if (s == null && b == null && muzzle.parent !== gR) gR.add(muzzle);
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 50, 9) * 0.03;
        head.rotation.z += kf(h, [[0, 0], [0.05, 0.3], [0.3, 0]]);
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

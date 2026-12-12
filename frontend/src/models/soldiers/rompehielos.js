// "Rompehielos con Pico" — minero-zapador grandote y bonachón: casco de minero blanco con linterna que
// brilla, orejeras de piel, barbaza pelirroja con escarcha, nariz roja y un piolet gigante con mango
// encintado y cabeza de acero (pico curvo + azuela). `shoot` = golpe de pico hacia +X con esquirlas de
// hielo; `shoot_back` = media vuelta y golpe hacia -X. `muzzle` en la punta del pico.
import {
  THREE, toon, glow, roundedBox, capsule, paintedTexture, PAL,
  mesh, grp, sph, cyl, lathe, tube, torus, lumpy,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, rivets,
} from './_comun.js';
import { SPIN, report, woodTex, metalTex, hazardTex } from './_comun2.js';
import { arcMats, arctic, arcArm, snowPatch, bake, handBaked, iceTex } from './_artico.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const M = arcMats('rompe', { seed: 19, name: 'ROMPE', mitt: '#5a4a3a', mittStripe: '#e0a020', scarfA: '#e0a020', scarfB: '#2a2a2a', skin: 0xf0b896, brow: 0xb04a1e, camo: ['#d4dde5', '#a8b6c3', '#7e90a2', '#c0ccd7'] });
  const mHelmet = toon(0xf2f2ee, { rim: 0xffffff, rimStrength: 0.45 });
  const mHaz = toon(0xffffff, { map: hazardTex('rompe', '#f2c418', '#1c1a1e', 10) });
  const mLamp = glow(0xfff2a0, 2.4);
  const mLampBeam = glow(0xfff2a0, 0.9, { transparent: true, opacity: 0.18, depthWrite: false, additive: true });
  const mBeard = toon(0xc8562a, { rim: 0xffb080, rimStrength: 0.45 });
  const mFrost = toon(0xeef6fc, { rim: 0xffffff, rimStrength: 0.5 });
  const mShaft = toon(0xffffff, { map: woodTex('piolet', '#9a5a2a', '#5a3214') });
  const mSteel = toon(0xffffff, { map: metalTex('piolet', '#7a8494'), rim: 0xd8e8ff, rimStrength: 0.6 });
  const mSteelD = toon(0x3a4250, { rim: 0xc8d8ff, rimStrength: 0.45 });
  const mGrip = toon(0x2a2a2e);
  const mChip = toon(0xffffff, { map: iceTex('chip', '#a8dcf8'), rim: 0xffffff, rimStrength: 0.8, emissive: 0x0a3550 });

  // ---------- Cuerpo ----------
  const A = arctic(body, M, {
    seed, hat: null, girth: 1.26, R: 0.195, bootScale: 1.2,
    prof: [[0, -0.03], [0.14, -0.03], [0.18, 0.02], [0.19, 0.1], [0.182, 0.17], [0.152, 0.226], [0.09, 0.262], [0, 0.272]],
    face: { iris: 0x2a4a6a, browTilt: 0.3, browThick: 0.024, browLen: 0.075, browY: 0.26, eyeY: -0.0, noseR: 0.044, noseY: -0.18 },
    mouth: { y: -0.43, w: 0.06, h: 0.04, open: 0.7 },
    scarf: false,
  });
  const { torso, chest, head, F, mouth, R } = A;
  snowPatch(body, M, 0.34, [0.04, 0, 0], 11);
  // barbaza con escarcha
  const beard = grp(F.face); F.place(beard, 0, -0.5, -0.02);
  mesh(beard, lumpy(sph(0.11, 18, 14), 0.12, 30), mBeard, [0, -0.03, -0.02], [0, 0, 0], [1.3, 1.0, 0.75]);
  const stache = grp(F.face); F.place(stache, 0, -0.3, 0.004);
  for (const s of [-1, 1]) mesh(stache, lumpy(capsule(0.03, 0.06, 5, 10), 0.1, 60, s + 2), mBeard, [s * 0.045, -0.01, 0], [0, 0, s * 1.1], [1, 1, 0.7]);
  bake(beard, mFrost, (t) => { for (const [x, y] of [[-0.08, -0.08], [-0.02, -0.12], [0.05, -0.1], [0.09, -0.04], [-0.1, 0.0]]) mesh(t, lumpy(sph(0.018, 8, 6), 0.3, 60), mFrost, [x, y, 0.07]); }, { noOutline: true });
  // casco de minero con linterna + orejeras de piel
  const hat = grp(head, [-0.01, R * 0.32, 0], [0, 0, 0.12]);
  mesh(hat, new THREE.SphereGeometry(R * 1.08, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), mHelmet, [0, 0, 0], [0, 0, 0], [1.02, 0.82, 1.02]);
  mesh(hat, lathe([[R * 1.06, 0.01], [R * 1.2, -0.01], [R * 1.25, -0.022], [R * 1.18, -0.03], [R * 1.04, -0.01]], 28), mHelmet);
  mesh(hat, torus(R * 1.07, 0.016, 6, 36), mHaz, [0, 0.025, 0], [Math.PI / 2, 0, 0]);
  mesh(hat, roundedBox(0.03, 0.02, R * 2.0, 0.01, 1), mHelmet, [-0.02, R * 0.84, 0]);
  const lamp = grp(hat, [R * 1.02, 0.07, 0], [0, 0, -0.25]);
  mesh(lamp, cyl(0.04, 0.034, 0.045, 16), mSteelD, [0, 0, 0], [0, 0, -Math.PI / 2]);
  mesh(lamp, cyl(0.032, 0.032, 0.006, 16), mLamp, [0.024, 0, 0], [0, 0, -Math.PI / 2]);
  const beam = mesh(lamp, new THREE.ConeGeometry(0.12, 0.4, 16, 1, true), mLampBeam, [0.22, 0, 0], [0, 0, Math.PI / 2]);
  beam.userData.noOutline = true;
  const flaps = [];
  for (const s of [-1, 1]) {
    const piv = grp(head, [-0.01, R * 0.2, s * R * 1.0]);
    mesh(piv, lumpy(capsule(0.056, 0.07, 6, 12), 0.05, 40, s + 3), M.furB, [0.0, -0.08, s * 0.014], [0, 0, 0], [1, 1, 0.42]);
    flaps.push(piv);
  }

  // ---------- Piolet gigante ----------
  const pickP = grp(torso, [0.06, 0.22, 0.12]);
  const pick = grp(pickP);
  mesh(pick, cyl(0.02, 0.022, 0.62, 10), mShaft, [0.2, 0, 0], [0, 0, Math.PI / 2]);
  mesh(pick, cyl(0.026, 0.026, 0.12, 10), mGrip, [-0.03, 0, 0], [0, 0, Math.PI / 2]);
  mesh(pick, cyl(0.016, 0.02, 0.05, 10), mSteelD, [-0.11, 0, 0], [0, 0, Math.PI / 2]);
  const head2 = grp(pick, [0.5, 0, 0]);
  mesh(head2, roundedBox(0.07, 0.06, 0.05, 0.012, 2), mSteel);
  mesh(head2, tube([[0, -0.02, 0], [0.01, -0.09, 0], [-0.01, -0.17, 0], [-0.05, -0.23, 0]], 0.02, 14, 6), mSteel).scale.set(1, 1, 0.75);
  mesh(head2, new THREE.ConeGeometry(0.018, 0.05, 6), mSteel, [-0.06, -0.25, 0], [0, 0, Math.PI + 0.7], [1, 1, 0.75]);
  mesh(head2, roundedBox(0.05, 0.12, 0.04, 0.012, 2), mSteel, [0.005, 0.075, 0], [0, 0, 0.12], [1, 1, 0.9]);
  rivets(head2, mSteelD, [[0, 0, 0.026], [0, 0, -0.026]], 0.009);
  const muzzle = new THREE.Object3D(); muzzle.position.set(-0.05, -0.25, 0); head2.add(muzzle);
  const handR = handBaked(pick, M.mitt, 0.052, 1, [-0.05, 0.0, 0.03], { mitt: true });
  const handL = handBaked(pick, M.mitt, 0.052, -1, [0.1, 0.0, -0.03], { mitt: true });
  handR.rotation.set(Math.PI / 2, 0, 0); handL.rotation.set(-Math.PI / 2, 0, 0);
  const armR = arcArm(body, A.shR, handR, M, { r: 0.042 });
  const armL = arcArm(body, A.shL, handL, M, { r: 0.042 });
  // esquirlas de hielo
  const chips = [];
  for (let i = 0; i < 4; i++) { const c = mesh(body, new THREE.OctahedronGeometry(0.025 + (i % 2) * 0.01), mChip); c.visible = false; c.userData.outlineThickness = 0.004; chips.push(c); }

  finish(root);
  report(root, 'rompehielos');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.42, shoot_back: 0.5, hurt: 0.3, place: 0.42 });
  const P = new THREE.Vector3();
  const strike = (u, imp) => ({
    a: kf(u, [[0, 0.95], [imp * 0.55, 2.3], [imp, -0.45], [imp + 0.08, -0.35], [0.42, 0.95]]),
    lean: kf(u, [[0, 0], [imp * 0.55, 0.12], [imp, -0.28], [imp + 0.12, -0.2], [0.42, 0]]),
  });
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.3 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: se apoya el piolet en el hombro, respira hondo y silba; la linterna barre ---
      const br = Math.sin(t * 1.8);
      torso.scale.set(1 + br * 0.012, 1 + br * 0.02, 1 + br * 0.012);
      torso.rotation.set(0, 0, -0.04 + br * 0.015);
      head.rotation.set(Math.sin(t * 0.9) * 0.05, -0.15 + Math.sin(t * 0.6) * 0.1, 0.06 + br * 0.02);
      let a = 0.95 + Math.sin(t * 1.8) * 0.04, lean = 0, blink = blinkAt(t, seed), mo = 0.45 + Math.max(0, Math.sin(t * 6)) * 0.12, mw = 0.8;
      let chipU = -1;
      flaps.forEach((f, i) => { const s = i ? 1 : -1; f.rotation.set(s * (0.1 + Math.sin(t * 2.6 + i) * 0.08), 0, Math.sin(t * 3.1 + i) * 0.1); });
      mLampBeam.opacity = 0.14 + Math.sin(t * 3) * 0.03;
      F.brows.forEach((b) => { b.rotation.z = b.userData.baseRoll; });

      const s = st.get('shoot'), sb = st.get('shoot_back');
      const u = s != null ? s : sb;
      if (u != null) {
        const imp = s != null ? 0.1 : 0.16;
        if (sb != null) body.rotation.y += kf(sb, [[0, 0], [0.1, Math.PI], [0.38, Math.PI], [0.5, 0]]);
        const k = strike(u, imp); a = k.a; lean = k.lean;
        const sq = kf(u, [[0, 1], [imp * 0.55, 1.08], [imp, 0.86], [imp + 0.1, 1.03], [0.42, 1]]);
        body.scale.set(2 - sq, sq, 2 - sq);
        body.position.y += kf(u, [[0, 0], [imp * 0.55, 0.03], [imp, 0], [0.42, 0]]);
        mo = kf(u, [[0, 0.5], [imp * 0.55, 0.3], [imp, 1.5], [0.3, 1.1], [0.42, 0.5]]); mw = 1.3;
        blink = u > imp - 0.02 && u < imp + 0.08 ? 0.85 : blink;
        F.brows.forEach((b, i) => { b.rotation.z += (i ? 1 : -1) * 0.35; });
        chipU = (u - imp) / 0.3;
      }
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 50, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.12], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]])); mo = 1.3;
      }
      placePose(body, st.get('place'));
      pickP.rotation.set(0, 0, a);
      torso.rotation.z += lean;
      head.rotation.z += lean * 0.5;
      // esquirlas en la punta del pico tras el impacto
      body.updateWorldMatrix(true, true);
      if (chipU >= 0 && chipU <= 1) {
        muzzle.getWorldPosition(P); body.worldToLocal(P);
        chips.forEach((c, i) => {
          const ang = i * 1.6 + 0.4;
          c.visible = true;
          c.position.set(P.x + Math.cos(ang) * chipU * 0.18, Math.max(0.02, 0.04 + chipU * 0.3 - chipU * chipU * 0.35 + i * 0.02), P.z + Math.sin(ang) * chipU * 0.18);
          c.rotation.set(chipU * 8 + i, chipU * 6, 0);
          c.scale.setScalar(1 - chipU * 0.5);
        });
      } else chips.forEach((c) => (c.visible = false));
      A.idle(t, 1, 0.6);
      F.blink(blink);
      mouth.set(mo, mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

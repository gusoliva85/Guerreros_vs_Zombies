// "Granada Aturdidora" — granada flash cilíndrica (cuerpo perforado, cuchara y anilla) clavada en un
// montoncito de arena con un cable trampa, y al lado un soldadito diminuto en cuclillas que se tapa los
// oídos con los ojos apretados esperando el estallido. 'shoot' = destello cegador + anillo de choque.
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, starGeo, mitten, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, rivets,
} from './_comun.js';
import { bake, metalTex, hazardTex, sparkleGeo, openMouth, setLid, SPIN, report } from './_comun2.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const mCan = toon(0xffffff, { map: metalTex('flashbang', '#4a5a3a', { paint: (g, s) => {
    g.fillStyle = '#e8c018'; g.fillRect(0, s * 0.02, s, s * 0.08);
    g.fillStyle = '#f4f0e0'; g.font = `900 ${s * 0.13}px Arial Black`; g.textAlign = 'center';
    g.fillText('FLASH', s * 0.25, s * 0.56); g.fillText('FLASH', s * 0.75, s * 0.56);
    g.font = `bold ${s * 0.06}px Arial`; g.fillText('M84 · NO MIRAR', s * 0.25, s * 0.66); g.fillText('M84 · NO MIRAR', s * 0.75, s * 0.66);
  } }), rim: 0xd8e4ff, rimStrength: 0.5 });
  const mSteel = toon(0x9aa4b6, { rim: 0xffffff, rimStrength: 0.55 });
  const mHole = toon(0x141218, { rimStrength: 0 });
  const mSand = toon(0xd8c08a, { rimStrength: 0.25 });
  const mWire = toon(0x6a5a3a);
  const mSkin = toon(PAL.skinTan, { rim: 0xffd8b0, rimStrength: 0.3 });
  const mShirt = toon(0xffffff, { map: paintedTexture('aturShirt', 128, (g, s) => {
    g.fillStyle = '#6f7d38'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#4a5424'; for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse((i * 37) % s, (i * 53) % s, 14, 8, i, 0, 7); g.fill(); }
    g.fillStyle = '#8a6a3a'; for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse((i * 71) % s, (i * 29) % s, 10, 6, -i, 0, 7); g.fill(); }
  }) });
  const mPants = toon(0x4e5a2a);
  const mBoot = toon(0x3a2a1e);
  const mHelmet = toon(0x5e6c2e, { rimStrength: 0.45 });
  const mBrow = toon(0x3a2416);
  const mBlush = toon(PAL.blush, { rimStrength: 0 });
  const mFlash = glow(0xffffff, 5, { transparent: true, additive: true, depthWrite: false });
  const mFlashY = glow(0xfff0a0, 3, { transparent: true, additive: true, depthWrite: false });
  const mRing = glow(0xfff4c0, 2, { transparent: true, additive: true, depthWrite: false, side: THREE.DoubleSide });
  const mSmoke = toon(0xe8e4dc, { transparent: true, opacity: 0.8, rimStrength: 0.1 });
  const mStar = glow(0xffe060, 1.6, { side: THREE.DoubleSide });

  // ---------- Montículo de arena y granada ----------
  mesh(body, lumpy(new THREE.SphereGeometry(0.2, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0.12, 20, 3), mSand, [0.05, -0.02, -0.03], [0, 0, 0], [1.2, 0.35, 1.1]);
  const gren = grp(body, [0.06, 0.04, -0.04], [0.12, 0, -0.18]);
  const gIn = grp(gren);
  mesh(gIn, cyl(0.07, 0.07, 0.22, 24), mCan, [0, 0.11, 0]);
  mesh(gIn, cyl(0.074, 0.074, 0.025, 24), mSteel, [0, 0.012, 0]);
  mesh(gIn, cyl(0.074, 0.074, 0.025, 24), mSteel, [0, 0.21, 0]);
  bake(gIn, mHole, (g) => { for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + r * 0.4; mesh(g, cyl(0.011, 0.011, 0.01, 10), mHole, [Math.cos(a) * 0.069, 0.045 + r * 0.14, Math.sin(a) * 0.069], [0, -a, Math.PI / 2]); } }, { noOutline: true });
  // espoleta, cuchara y anilla
  mesh(gIn, cyl(0.03, 0.035, 0.04, 16), mSteel, [0, 0.245, 0]);
  const spoon = grp(gIn, [0.03, 0.26, 0]);
  mesh(spoon, roundedBox(0.012, 0.18, 0.03, 0.005, 1), mSteel, [0.01, -0.08, 0], [0, 0, -0.08]);
  mesh(spoon, roundedBox(0.04, 0.012, 0.03, 0.005, 1), mSteel, [-0.01, 0.0, 0]);
  const ring = grp(gIn, [-0.03, 0.265, 0.03]);
  mesh(ring, torus(0.032, 0.006, 6, 20), mSteel, [0, 0, 0.032], [0.3, 0, 0]);
  // cable trampa atado a la anilla
  mesh(body, tube([[0.03, 0.31, 0.0], [0.15, 0.12, 0.12], [0.3, 0.03, 0.2], [0.42, 0.02, 0.22]], 0.004, 16, 4), mWire).userData.outlineThickness = 0.002;
  mesh(body, cyl(0.008, 0.01, 0.08, 6), mWire, [0.42, 0.02, 0.22]);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.28, 0); gIn.add(muzzle);
  // destello
  const flash = grp(body, [0.06, 0.25, -0.04]);
  mesh(flash, sph(0.2, 24, 16), mFlash);
  const fStar = mesh(flash, starGeo(0.6, 0.12, 12), mFlashY, [0, 0, 0], [0, 0.4, 0]);
  const fStar2 = mesh(flash, starGeo(0.45, 0.1, 8), mFlashY, [0, 0, 0], [Math.PI / 2, 0, 0]);
  flash.children.forEach((c) => (c.userData.noOutline = true));
  flash.visible = false;
  const shock = mesh(body, new THREE.RingGeometry(0.2, 0.26, 40), mRing, [0.06, 0.02, -0.04], [-Math.PI / 2, 0, 0]); shock.userData.noOutline = true; shock.visible = false;
  const puffs = [];
  for (let i = 0; i < 4; i++) { const p = mesh(body, lumpy(sph(0.06, 12, 8), 0.2, 50, i), mSmoke.clone()); p.userData.noOutline = true; p.visible = false; puffs.push(p); }

  // ---------- Soldadito en cuclillas tapándose los oídos ----------
  const kid = grp(body, [-0.14, 0, 0.2], [0, -0.5, 0]);
  const kIn = grp(kid);
  // botas y piernas flexionadas
  for (const sz of [-1, 1]) {
    mesh(kIn, roundedBox(0.09, 0.045, 0.055, 0.02, 2), mBoot, [0.03, 0.022, sz * 0.045]);
    mesh(kIn, capsule(0.028, 0.06, 4, 10), mPants, [0.04, 0.08, sz * 0.05], [0, 0, -0.9]);
  }
  const torso = grp(kIn, [-0.02, 0.1, 0]);
  mesh(torso, lathe([[0.0, 0.0], [0.07, 0.01], [0.085, 0.05], [0.075, 0.1], [0.04, 0.13], [0.0, 0.135]], 20), mShirt, [0, 0, 0], [0, 0, 0.3]);
  const head = grp(torso, [0.04, 0.2, 0]);
  const R = 0.105;
  mesh(head, sph(R, 28, 20), mSkin);
  const F = buildFace(head, mSkin, { R, eyeSize: 0.034, eyeGap: 0.04, eyeY: 0.0, pupil: 0.8, lidMat: mSkin, lid: 0.5, browMat: mBrow, browY: 0.32, browX: 0.4, browLen: 0.04, browThick: 0.012, browTilt: 0.35, noseR: 0.026, noseY: -0.12, noseMat: toon(0xd88a60), blushMat: mBlush, blushY: -0.15, ears: false, mouth: null });
  const mouth = openMouth(F, { x: 0, y: -0.45, w: 0.035, h: 0.018, open: 0.2 });
  const helm = grp(head, [-0.005, 0.02, 0]);
  mesh(helm, new THREE.SphereGeometry(R * 1.14, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), mHelmet, [0, 0, 0], [0, 0, 0.1], [1.05, 1, 1.05]);
  mesh(helm, torus(R * 1.14, 0.008, 6, 28), mHelmet, [0, 0.008, 0], [Math.PI / 2, 0, 0.1], [1.05, 1.05, 1]);
  // manos sobre las orejas, brazos como tubos
  const hands = [];
  for (const sz of [-1, 1]) {
    const h = mitten(head, mSkin, 0.046, sz, [-0.01, -0.005, sz * R * 1.02], { mitt: true });
    h.rotation.set(sz * Math.PI / 2, 0, 0.3);
    hands.push(h);
  }
  const arms = [];
  for (const sz of [-1, 1]) { const a = mesh(torso, tube([[0, 0.11, sz * 0.07], [0.04, 0.06, sz * 0.12], [0.05, 0.17, sz * 0.12]], 0.024, 10, 8), mShirt); arms.push(a); }
  // estrellitas de mareo (tras el destello)
  const stars = grp(head, [0, 0.17, 0]);
  const sg = starGeo(0.025, 0.011, 5);
  for (let i = 0; i < 3; i++) mesh(stars, sg, mStar, [Math.cos(i * 2.1) * 0.09, 0, Math.sin(i * 2.1) * 0.09], [0, i * 2.1, 0], 1.6).userData.noOutline = true;
  stars.visible = false;

  finish(root);
  report(root, 'aturdidor');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.9, hurt: 0.3, place: 0.42 });
  return {
    root, muzzle, play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.2 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: la granada tiembla impaciente; el soldadito espía con un ojo y vuelve a apretarlos ---
      const tick = Math.pow(Math.max(0, Math.sin(t * 6)), 10);
      gIn.position.set(0, tick * 0.008, 0); gIn.rotation.set(0, 0, Math.sin(t * 40) * 0.02 * tick);
      gIn.scale.set(1 - tick * 0.04, 1 + tick * 0.05, 1 - tick * 0.04);
      ring.rotation.set(Math.sin(t * 2.3) * 0.3, 0, 0);
      const shiver = Math.sin(t * 22) * 0.006;
      kIn.position.set(0, 0, shiver); kIn.scale.set(1, 1 + Math.sin(t * 2) * 0.015, 1);
      head.rotation.set(0, 0, 0.05);
      const peek = Math.max(0, Math.sin(t * 0.8 + 1)) > 0.85 ? 1 : 0;
      let lidL = 1, lidR = peek ? 0.35 : 1;
      head.rotation.y = peek ? 0.35 : 0;
      hands.forEach((h, i) => { h.position.y = -0.005 + Math.sin(t * 3 + i) * 0.004; });
      let mo = 0.15 + Math.sin(t * 8) * 0.03, mw = 1.1;
      F.brows.forEach((b) => { b.position.y = b.userData.baseY; b.rotation.z = b.userData.baseRoll; });
      flash.visible = false; shock.visible = false; puffs.forEach((p) => (p.visible = false)); stars.visible = false;
      gren.visible = true; spoon.rotation.set(0, 0, 0);

      const s = st.get('shoot');
      if (s != null) {
        const T0 = 0.08;
        // la cuchara salta, destello cegador, onda, humo; el soldadito sale despeinado y mareado
        spoon.rotation.z = kf(s, [[0, 0], [T0, -1.5], [0.9, -1.5]]);
        spoon.position.y = 0.26 + kf(s, [[0, 0], [T0, 0.15], [0.3, 0.05], [0.9, 0.05]]);
        if (s < T0) { const k = s / T0; gIn.scale.set(1 + k * 0.15, 1 - k * 0.1, 1 + k * 0.15); }
        if (s > T0 && s < T0 + 0.25) {
          const u = (s - T0) / 0.25;
          flash.visible = true; flash.scale.setScalar(0.6 + u * 1.6); fStar.rotation.y = u * 2; fStar2.rotation.z = -u * 2;
          mFlash.opacity = 1 - u; mFlashY.opacity = 1 - u * 0.8;
        }
        if (s > T0 && s < T0 + 0.4) { const u = (s - T0) / 0.4; shock.visible = true; shock.scale.setScalar(0.5 + u * 4); mRing.opacity = 1 - u; }
        if (s > T0) {
          const u = Math.min(1, (s - T0) / 0.8);
          puffs.forEach((p, i) => { p.visible = u < 1; const a = i * 1.6; p.position.set(0.06 + Math.cos(a) * u * 0.25, 0.1 + u * 0.3 + i * 0.03, -0.04 + Math.sin(a) * u * 0.25); p.scale.setScalar(0.8 + u * 2.2); p.material.opacity = 0.8 * (1 - u); });
          gIn.scale.set(1, 1, 1);
          // salto del soldadito
          kIn.position.y = kf(s, [[T0, 0], [T0 + 0.08, 0.12], [T0 + 0.22, 0], [0.9, 0]]);
          kIn.scale.set(1, kf(s, [[T0, 1], [T0 + 0.05, 1.2], [T0 + 0.22, 0.85], [T0 + 0.32, 1.03], [0.9, 1]]), 1);
          kIn.position.z += wobble(s - T0, 40, 6) * 0.02;
          lidL = lidR = 1; mo = kf(s, [[T0, 0.2], [T0 + 0.05, 1.5], [0.9, 0.8]]);
          if (s > T0 + 0.3) { stars.visible = true; stars.rotation.y = s * 9; lidL = 0.3; lidR = 0.55; head.rotation.z = Math.sin(s * 10) * 0.15; mo = 0.5; }
        }
      }
      const h = st.get('hurt');
      if (h != null) { gIn.rotation.z += wobble(h, 50, 9) * 0.12; kIn.position.z += wobble(h, 60, 10) * 0.02; lidL = lidR = 1; mo = 1.2; }
      const pl = st.get('place');
      if (placePose(body, pl)) { lidL = lidR = 1; }
      const b = blinkAt(t, seed);
      setLid(F, 0, Math.max(lidR, b)); setLid(F, 1, Math.max(lidL, b));
      mouth.set(mo, mw);
    },
  };
}

// "Soprano de Guerra" — diva de la banda militar: chaqueta de gala oliva con charreteras doradas, banda
// rosa en diagonal y una fila de medallas; falda acampanada de camuflaje, trenzas rubias y un casco con
// cuernos estilo ópera (y stickers, claro). idle: manos juntas sobre el pecho, tararea balanceándose con los
// ojos entornados; 'shoot' = do de pecho: toma aire (se infla), abre los brazos de par en par, boca enorme y
// ondas de sonido rosadas que salen de la boca (muzzle).
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture, camoTexture, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, smoothLathe,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { openMouth, setLid, stdReact, lashes, SPIN, report, sparkleGeo } from './_comun2.js';
import { helmetM1 } from './_comun3.js';
import { ROCK, beat, stickerHelmetTex, rocker, bandMats, soundRings, bake, drawPatch } from './_rock.js';

function jacketGala() {
  return paintedTexture('operaJacket', 256, (g, s) => {
    g.fillStyle = '#4f5c2a'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 1200; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)'; g.fillRect((i * 97.3) % s, (i * 41.9) % s, 2, 2); }
    const vg = g.createLinearGradient(0, 0, 0, s); vg.addColorStop(0, 'rgba(0,0,0,0.2)'); vg.addColorStop(0.4, 'rgba(255,255,255,0.06)'); vg.addColorStop(1, 'rgba(0,0,0,0.3)');
    g.fillStyle = vg; g.fillRect(0, 0, s, s);
    // botonadura dorada doble y vivos
    for (const dx of [-0.035, 0.035]) for (let i = 0; i < 4; i++) { const x = s * (0.25 + dx), y = s * (0.3 + i * 0.13); g.fillStyle = '#7a5a10'; g.beginPath(); g.arc(x + 1, y + 1, 5, 0, 7); g.fill(); g.fillStyle = '#f2c23a'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.fillStyle = '#fff6c0'; g.fillRect(x - 2, y - 2, 2, 2); }
    g.fillStyle = '#f2c23a'; g.fillRect(0, s * 0.9, s, s * 0.04); g.fillRect(0, s * 0.04, s, s * 0.03);
    // banda rosa diagonal (lado cámara → frente)
    g.save(); g.translate(s * 0.16, s * 0.5); g.rotate(-0.9); g.fillStyle = '#ff4fb0'; g.fillRect(-s * 0.4, -s * 0.035, s * 0.8, s * 0.07); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(-s * 0.4, -s * 0.035, s * 0.8, s * 0.015); g.restore();
  });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const M = bandMats('opera', { seed: 81, skin: 0xfcd2b4, sleeveColor: '#4f5c2a', sleeveKey: 'op' });
  const mJacket = toon(0xffffff, { map: jacketGala(), rim: 0xe0ffb0, rimStrength: 0.4 });
  const mSkirt = toon(0xffffff, { map: rep(camoTexture(CAMO_OLIVE, 18), 3, 1), rim: 0xe0ffb0, rimStrength: 0.35 });
  const mGold = toon(0xf2c23a, { rim: 0xfff6c0, rimStrength: 0.8 });
  const mHair = toon(0xffd860, { rim: 0xffffff, rimStrength: 0.5 });
  const mHorn = toon(0xf4ead0, { rim: 0xffffff, rimStrength: 0.5 });
  const mHelmet = toon(0xffffff, { map: stickerHelmetTex('opera', { seed: 19, stickers: [
    { u: 0.3, v: 0.5, kind: 'label', text: 'DO DE PECHO', bg: '#ff4fb0', r: 0.08, rot: -0.15 },
    { u: 0.47, v: 0.36, kind: 'heart', color: '#e0303a', bg: '#f4f0e6', r: 0.06 },
    { u: 0.57, v: 0.6, kind: 'star', color: '#ffd23a', bg: '#1c1a22', r: 0.06 },
  ] }), rimStrength: 0.45 });
  const mBrow = toon(0xc89a30); const mLash = toon(0x1c1a22);
  const mLip = toon(0xff3a6a, { rim: 0xffd0e0, rimStrength: 0.6 });
  const mShadow = toon(0xb06ad8, { rimStrength: 0 });
  const mGlove = toon(0xf4f0e6, { rim: 0xffffff, rimStrength: 0.4 });
  const mRib = [toon(0xe0303a), toon(0x3a6ad8), toon(0xffd23a)];
  const mPink = toon(0xff4fb0, { rim: 0xffd0f0, rimStrength: 0.5 });
  const mSpark = glow(0xffd0ff, 3, { transparent: true, additive: true, depthWrite: false });

  // ---------- Cuerpo ----------
  const C = rocker(body, {
    jacket: mJacket, skin: M.skin, pants: M.pants, sleeve: M.sleeve, cuff: mGold, glove: mGlove, girth: 1.22, R: 0.195,
    prof: [[0, 0], [0.12, 0.0], [0.15, 0.04], [0.165, 0.11], [0.16, 0.17], [0.13, 0.225], [0.075, 0.262], [0, 0.272]],
    face: { eyeSize: 0.068, eyeGap: 0.08, eyeY: -0.02, iris: 0x3a6ad8, pupil: 0.8, browMat: mBrow, browY: 0.32, browX: 0.42, browLen: 0.055, browThick: 0.012, browTilt: -0.2, noseR: 0.03, noseY: -0.2, blushMat: M.blush, blushY: -0.24, blushSize: 1.2 },
  });
  const { torso, head, F, handR, handL, armR, armL } = C;
  lashes(F, mLash, { size: 0.068 });
  bake(F.face, mShadow, (g) => { for (const sx of [-1, 1]) F.place(mesh(g, sph(0.045, 12, 8), null), sx * 0.42, 0.12, -0.02).scale.set(1.3, 0.6, 0.3); }, { noOutline: true });
  const mouth = openMouth(F, { x: 0, y: -0.42, w: 0.05, h: 0.04, open: 0.4, bottomTeeth: false });
  mesh(mouth.inner, torus(0.05, 0.008, 8, 24), mLip, [0, 0, 0.012], [0, 0, 0], [1.05, 0.85, 1]).userData.outlineThickness = 0.004;
  // falda acampanada (tapa las piernas, asoman las botas)
  const skirt = mesh(body, smoothLathe([[0.0, 0.03], [0.265, 0.03], [0.26, 0.045], [0.22, 0.12], [0.17, 0.22], [0.13, 0.3]], 16, 30), mSkirt, [0, 0, 0], [0, 0, 0], [1, 1, 1.05]);
  mesh(body, torus(0.262, 0.012, 6, 36), mGold, [0, 0.04, 0], [Math.PI / 2, 0, 0], [1, 1.05, 1]).userData.outlineThickness = 0.005;
  // charreteras con flecos
  bake(torso, mGold, (g) => {
    for (const sz of [-1, 1]) {
      mesh(g, sph(0.055, 14, 10), null, [0.0, 0.225, sz * 0.15], [0, 0, 0], [1.1, 0.45, 1]);
      for (let i = 0; i < 6; i++) { const a = (i / 5 - 0.5) * 2.2; mesh(g, capsule(0.007, 0.04, 2, 5), null, [Math.sin(a) * 0.05, 0.19, sz * (0.15 + Math.cos(a) * 0.035)]); }
    }
  }, { outline: 0.004 });
  // medallas
  const med = grp(torso, [0.165, 0.13, 0.06], [0, -0.55, 0]);
  mRib.forEach((m, i) => bake(med, m, (g) => mesh(g, roundedBox(0.012, 0.03, 0.022, 0.004, 1), null, [0, 0.02, -0.03 + i * 0.027]), { outline: 0.003 }));
  bake(med, mGold, (g) => { for (let i = 0; i < 3; i++) { mesh(g, cyl(0.012, 0.012, 0.006, 12), null, [0.004, -0.01, -0.03 + i * 0.027], [0, 0, Math.PI / 2]); } }, { outline: 0.003 });
  // casco con cuernos
  const helmet = helmetM1(head, mHelmet, mGold, 0.216, [-0.015, 0.09, 0], { tall: 0.9 });
  bake(helmet, mHorn, (g) => {
    for (const sz of [-1, 1]) {
      let p = new THREE.Vector3(0, 0.08, sz * 0.19), d = new THREE.Vector3(0, 0.35, sz * 1).normalize();
      for (let i = 0; i < 4; i++) {
        const r = 0.04 * (1 - i * 0.22), L = 0.06;
        const c = mesh(g, new THREE.CylinderGeometry(r * 0.78, r, L, 10), null);
        c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); c.position.copy(p).addScaledVector(d, L / 2);
        p.addScaledVector(d, L * 0.95); d.applyAxisAngle(new THREE.Vector3(1, 0, 0), -sz * 0.45).normalize();
      }
      const tip = mesh(g, new THREE.ConeGeometry(0.013, 0.05, 8), null); tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); tip.position.copy(p).addScaledVector(d, 0.02);
    }
  }, { outline: 0.006 });
  mesh(helmet, torus(0.212, 0.012, 6, 28), mGold, [0, 0.05, 0], [Math.PI / 2, 0, 0]).userData.outlineThickness = 0.004;
  // pelo: flequillo y trenzas con moños
  bake(head, mHair, (g) => {
    mesh(g, sph(0.2, 20, 12), null, [-0.03, 0.03, 0], [0, 0, 0], [1.0, 0.95, 1.05]);
    for (const sz of [-1, 1]) for (let i = 0; i < 5; i++) mesh(g, sph(0.042 - i * 0.003, 10, 8), null, [-0.06 - i * 0.012, -0.12 - i * 0.055, sz * (0.2 - i * 0.005)], [0, 0, 0], [1, 1.2, 1]);
  }, { outline: 0.006 });
  bake(head, mPink, (g) => { for (const sz of [-1, 1]) { mesh(g, sph(0.025, 8, 6), null, [-0.13, -0.38, sz * 0.18], [0, 0, 0], [0.6, 0.8, 1.6]); } }, { outline: 0.004 });
  // ondas y destellos
  const rings = soundRings(F.face, [0, 0, 0], 0xff70d0, 3, { rot: [0, 0, 0], r: 0.06, tube: 0.008, grow: 3.2, travel: 0.7 });
  F.place(rings.g, 0, -0.42, 0.02);
  const sparks = [];
  for (let i = 0; i < 3; i++) { const sp = mesh(head, sparkleGeo(0.05), mSpark, [0.25, 0.1 + i * 0.08, (i - 1) * 0.15]); sp.userData.noOutline = true; sp.visible = false; sparks.push(sp); }
  const muzzle = new THREE.Object3D(); F.face.add(muzzle); F.place(muzzle, 0, -0.42, 0.04);

  finish(root);
  report(root, 'opera');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.9, hurt: 0.3, place: 0.42 });
  const T = 0.22;
  return {
    root, muzzle, play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.45 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: tararea con vibrato, manos juntas, balanceo lento ---
      const sw = Math.sin(t * 1.6), vib = Math.sin(t * 22) * 0.04;
      torso.rotation.set(sw * 0.05, 0, -0.02 + Math.sin(t * 0.8) * 0.02); torso.scale.set(1, 1, 1);
      head.rotation.set(sw * 0.08, -0.3, 0.12 + Math.sin(t * 0.8) * 0.04);
      skirt.rotation.y = sw * 0.05;
      let open = 0, mo = 0.45 + vib, mw = 0.7, lid = 0.55, eyeS = 1, chest = 0;
      let blink = blinkAt(t, seed);
      rings.update(null); sparks.forEach((s) => (s.visible = false));
      const s = st.get('shoot');
      if (s != null) {
        chest = kf(s, [[0, 0], [T, 1], [T + 0.06, 0.6], [0.75, 0.5], [0.9, 0]]);
        open = kf(s, [[0, 0], [T - 0.05, 0.3], [T + 0.06, 1], [0.75, 1], [0.9, 0]]);
        mo = kf(s, [[0, 0.45], [T, 0.2], [T + 0.05, 2.4], [0.75, 2.2], [0.9, 0.45]]) + (s > T && s < 0.75 ? Math.sin(s * 70) * 0.12 : 0);
        mw = kf(s, [[0, 0.7], [T + 0.05, 1.5], [0.75, 1.4], [0.9, 0.7]]);
        lid = kf(s, [[0, 0.55], [T, 0.8], [T + 0.05, 0], [0.75, 0], [0.9, 0.55]]);
        eyeS = kf(s, [[0, 1], [T + 0.05, 1.3], [0.75, 1.2], [0.9, 1]]);
        head.rotation.z += kf(s, [[0, 0], [T, -0.1], [T + 0.06, 0.28], [0.75, 0.25], [0.9, 0]]);
        head.rotation.x += s > T && s < 0.75 ? Math.sin(s * 60) * 0.02 : 0;
        torso.rotation.z += kf(s, [[0, 0], [T, -0.05], [T + 0.06, 0.12], [0.75, 0.1], [0.9, 0]]);
        body.position.y += kf(s, [[0, 0], [T, 0.0], [T + 0.06, 0.03], [0.75, 0.02], [0.9, 0]]);
        rings.update(s > T ? ((s - T) * 2.2) % 1 : null);
        sparks.forEach((sp, i) => { sp.visible = s > T + 0.05 + i * 0.08 && s < 0.8; sp.scale.setScalar(0.5 + Math.abs(Math.sin(s * 30 + i)) * 0.8); sp.rotation.z = s * 8; });
        blink = 0;
      }
      torso.scale.set(1 + chest * 0.08, 1 + chest * 0.05, 1 + chest * 0.08);
      // manos: juntas al pecho → brazos abiertos
      const a = open;
      handR.position.set(0.21 - a * 0.06, 0.33 + a * 0.22, 0.03 + a * 0.3); handR.rotation.set(-a * 0.8, 0, -1.2 + a * 1.4);
      handL.position.set(0.21 - a * 0.06, 0.33 + a * 0.22, -0.03 - a * 0.3); handL.rotation.set(a * 0.8, 0, -1.2 + a * 1.4);
      const r = stdReact(st, body, { blink, mo, mw });
      if (placePose(body, st.get('place'))) r.blink = Math.max(r.blink, st.get('place') < 0.15 ? 0.7 : 0);
      setLid(F, 0, Math.max(lid, r.blink)); setLid(F, 1, Math.max(lid, r.blink));
      F.eyes.scale.setScalar(eyeS);
      F.brows.forEach((b) => { b.position.y = b.userData.baseY + (eyeS - 1) * 0.08; b.rotation.z = b.userData.baseRoll; });
      mouth.set(r.mo, r.mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

// "Bajista Lanza-Discos" — soldado bajista melenudo con pañuelo de camuflaje, anteojos redondos subidos a la
// frente, chaqueta de cuero con tachas y un bajo violeta cruzado al pecho. En la cadera lleva una cartuchera
// llena de vinilos. idle: punteo lento y cabeceo largo de metalero (la melena acompaña);
// 'shoot' = saca un disco de la cartuchera, lo revolea por encima de la cabeza y lo lanza en arco
// (el disco sale del muzzle a los 0.18 s).
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture, camoTexture, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, tube, torus, lumpy, rep,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { openMouth, setLid, stdReact, SPIN, report } from './_comun2.js';
import { ROCK, beat, jacketTex, rocker, bandMats, shades, slab, smoothShape, vinylGeo, vinylTex, cable, bake } from './_rock.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const M = bandMats('bajista', { seed: 61, skin: PAL.skinLight });
  const mJacket = toon(0xffffff, { map: jacketTex('bajista', { seed: 61, shirt: '#e0303a', tee: 'BAJO', patches: [{ u: 0.12, v: 0.6, kind: 'heart', color: '#e0303a', r: 0.05, text: '' }, { u: 0.03, v: 0.45, kind: 'star', color: '#3ad8ff', r: 0.04 }] }), rim: 0x9aa8ff, rimStrength: 0.5 });
  const mHair = toon(0x5a3420, { rim: 0xffc890, rimStrength: 0.45 });
  const mBandana = toon(0xffffff, { map: rep(camoTexture(CAMO_OLIVE, 14), 1.5, 0.6), rimStrength: 0.35 });
  const mBrow = toon(0x3a2014);
  const mBass = toon(0x8a4dff, { rim: 0xe0c0ff, rimStrength: 0.6 });
  const mGuard = toon(0x16141a, { rim: 0xffffff, rimStrength: 0.4 });
  const mNeck = toon(0xffffff, { map: paintedTexture('bassNeck', 128, (g, s) => {
    g.fillStyle = '#6a3a1c'; g.fillRect(0, 0, s, s);
    for (let i = 1; i < 12; i++) { g.fillStyle = '#d8dce6'; g.fillRect(s * (1 - Math.pow(0.85, i)), 0, 2, s); }
    g.fillStyle = '#f4f0e6'; for (const i of [3, 5, 7]) { g.beginPath(); g.arc(s * (1 - Math.pow(0.85, i - 0.5)), s / 2, 5, 0, 7); g.fill(); }
  }), rimStrength: 0.3 });
  const mPouch = toon(0xffffff, { map: paintedTexture('vinylPouch', 128, (g, s) => {
    g.fillStyle = '#6a5a32'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 300; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)'; g.fillRect((i * 37.3) % s, (i * 71.7) % s, 3, 2); }
    g.setLineDash([5, 4]); g.strokeStyle = 'rgba(255,240,200,0.6)'; g.lineWidth = 2; g.strokeRect(6, 6, s - 12, s - 12);
    g.fillStyle = '#1c1a22'; g.font = `900 ${s * 0.18}px Arial Black`; g.textAlign = 'center'; g.fillText('33⅓', s / 2, s * 0.62);
  }) });
  const mVinyl = toon(0xffffff, { map: vinylTex('bajista', '#ffd23a'), rim: 0xc0a0ff, rimStrength: 0.6 });
  const mVinyl2 = toon(0xffffff, { map: vinylTex('bajista2', '#3ad8ff'), rim: 0xc0a0ff, rimStrength: 0.6 });
  const mStrap = toon(0x1c1a22, { rim: 0x8a4dff, rimStrength: 0.5 });
  const mTrail = glow(0xffd23a, 2.2, { transparent: true, additive: true, depthWrite: false });

  // ---------- Cuerpo ----------
  const C = rocker(body, {
    jacket: mJacket, skin: M.skin, pants: M.pants, sleeve: M.sleeve, cuff: M.leather, belt: toon(0x1c1a22), buckle: M.chrome, collar: M.leather,
    face: { eyeSize: 0.064, eyeGap: 0.08, eyeY: -0.06, iris: 0x2a5a2a, browMat: mBrow, browY: 0.2, browX: 0.42, browLen: 0.055, browThick: 0.015, browTilt: -0.25, noseR: 0.036, noseY: -0.26, blushMat: M.blush, blushY: -0.27 },
  });
  const { torso, head, F, handR, handL, armR, armL } = C;
  const mouth = openMouth(F, { x: -0.03, y: -0.46, w: 0.058, h: 0.035, open: 0.45, roll: 0.1, tongueOut: 0.2 });
  // melena (masa trasera + mechones laterales) que se mueve con el cabeceo
  const mane = grp(head, [-0.04, 0.0, 0]);
  bake(mane, mHair, (g) => {
    mesh(g, lumpy(sph(0.2, 20, 14), 0.06, 14, 2), null, [-0.03, 0.03, 0], [0, 0, 0.2], [0.95, 1.05, 1.08]);
    for (const sz of [-1, 1]) for (let i = 0; i < 3; i++) mesh(g, capsule(0.035 - i * 0.004, 0.16, 4, 8), null, [-0.02 - i * 0.05, -0.16 - i * 0.01, sz * (0.16 - i * 0.015)], [sz * 0.1, 0, 0.15 + i * 0.1]);
    for (let i = 0; i < 3; i++) mesh(g, capsule(0.04, 0.18, 4, 8), null, [-0.16, -0.16, (i - 1) * 0.08], [0, 0, 0.35]);
  }, { outline: 0.007 });
  const tips = grp(mane, [-0.12, -0.26, 0]);
  bake(tips, mHair, (g) => { for (let i = 0; i < 5; i++) mesh(g, new THREE.ConeGeometry(0.03, 0.1, 6), null, [-0.02 * (i % 2), -0.02, (i - 2) * 0.06], [Math.PI, 0, -0.3]); }, { outline: 0.006 });
  // flequillo de costado
  bake(head, mHair, (g) => { mesh(g, capsule(0.04, 0.12, 4, 8), null, [0.12, 0.12, 0.07], [0.6, 0, -1.1]); mesh(g, capsule(0.034, 0.09, 4, 8), null, [0.14, 0.1, -0.05], [-0.4, 0, -1.2]); }, { outline: 0.006 });
  // pañuelo camuflado con nudo
  bake(head, mBandana, (g) => {
    mesh(g, new THREE.SphereGeometry(0.198, 26, 12, 0, Math.PI * 2, 0, Math.PI * 0.36), null, [0, 0.02, 0], [0, 0, 0.1], [1.03, 1, 1.03]);
    mesh(g, sph(0.035, 10, 8), null, [-0.2, 0.05, -0.03]);
    mesh(g, capsule(0.025, 0.08, 3, 6), null, [-0.24, 0.0, -0.06], [0.4, 0, 0.6], [1, 1, 0.5]);
    mesh(g, capsule(0.025, 0.07, 3, 6), null, [-0.24, 0.0, 0.0], [-0.3, 0, 0.8], [1, 1, 0.5]);
  }, { outline: 0.007 });
  const sh = shades(F, M.frame, toon(0xe0303a, { rim: 0xffd0d0, rimStrength: 0.8 }), { eyeY: 0.62, gap: 0.075, size: 0.05, style: 'round', out: 0.035 });

  // ---------- Bajo cruzado (cara a +X, mástil hacia -Z y arriba) ----------
  const bassP = grp(torso, [0.165, 0.06, 0.04], [0, Math.PI / 2, 0]);
  const bass = grp(bassP, [0, 0, 0], [0, 0, 0.55]);
  mesh(bass, slab(smoothShape([[-0.13, 0.0], [-0.11, 0.08], [-0.03, 0.06], [0.04, 0.1], [0.09, 0.05], [0.06, 0.0], [0.09, -0.05], [0.03, -0.08], [-0.04, -0.06], [-0.11, -0.08]], 44), 0.035, 0.01), mBass);
  bake(bass, mGuard, (g) => { mesh(g, roundedBox(0.03, 0.08, 0.012, 0.006, 1), null, [-0.03, 0, 0.026]); mesh(g, roundedBox(0.03, 0.06, 0.012, 0.006, 1), null, [-0.085, 0, 0.026]); for (const [x, y] of [[-0.1, -0.05], [-0.07, -0.06]]) mesh(g, cyl(0.01, 0.011, 0.014, 8), null, [x, y, 0.024], [Math.PI / 2, 0, 0]); }, { outline: 0.004 });
  mesh(bass, roundedBox(0.4, 0.034, 0.024, 0.01, 2), mNeck, [0.26, 0, 0.006]);
  mesh(bass, roundedBox(0.09, 0.05, 0.02, 0.012, 2), mBass, [0.5, 0.01, 0]);
  bake(bass, M.chrome, (g) => { for (let i = 0; i < 4; i++) mesh(g, cyl(0.007, 0.007, 0.03, 6), null, [0.47 + (i % 2) * 0.04, i < 2 ? 0.045 : -0.025, 0], [0, 0, 0]); for (let i = 0; i < 4; i++) mesh(g, cyl(0.0015, 0.0015, 0.56, 3), null, [0.18, -0.012 + i * 0.008, 0.022], [0, 0, Math.PI / 2]); }, { noOutline: true });
  mesh(torso, tube([[0.16, 0.0, 0.14], [0.05, 0.05, 0.18], [-0.08, 0.17, 0.14], [-0.1, 0.27, 0.0], [0.02, 0.27, -0.13], [0.15, 0.24, -0.12]], 0.012, 26, 5), mStrap);

  // ---------- Cartuchera de vinilos (cadera, lado cámara) ----------
  const pouch = grp(body, [-0.03, 0.2, 0.17], [0, 0, 0.15]);
  mesh(pouch, roundedBox(0.16, 0.13, 0.05, 0.02, 2), mPouch, [0, 0, 0]);
  const stock = [];
  for (let i = 0; i < 3; i++) { const v = mesh(pouch, vinylGeo(), i % 2 ? mVinyl2 : mVinyl, [-0.04 + i * 0.04, 0.07, 0], [Math.PI / 2, 0, 0.1 * (i - 1)], [0.07, 0.4, 0.07]); v.userData.outlineThickness = 0.004; stock.push(v); }
  // disco en mano para el lanzamiento
  const disc = grp(handR, [0.03, 0.02, 0]);
  const discM = mesh(disc, vinylGeo(), mVinyl, [0.05, 0, 0], [0, 0, 0], [0.085, 0.5, 0.085]); discM.userData.outlineThickness = 0.004;
  const trail = mesh(disc, torus(0.1, 0.01, 4, 24, Math.PI * 1.2), mTrail, [0.05, 0, 0], [Math.PI / 2, 0, 0]); trail.userData.noOutline = true;
  disc.visible = false;
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.22, 0.78, 0.1); body.add(muzzle);

  finish(root);
  report(root, 'bajista');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.5, hurt: 0.3, place: 0.42 });
  const R0 = 0.18; // suelta el disco
  const pR = new THREE.Vector3(), pL = new THREE.Vector3();
  return {
    root, muzzle, play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.4 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: groove lento a 90 bpm, cabeceo largo, punteo ---
      const b = beat(t, 90, 4), ph = Math.sin(t * Math.PI * 1.5);
      body.position.y = -b * 0.01;
      torso.rotation.set(ph * 0.03, 0, -0.04 + b * 0.06);
      head.rotation.set(ph * 0.05, -0.28, 0.06 - b * 0.22);
      mane.rotation.set(0, 0, b * 0.25 - 0.05); tips.rotation.z = wobble((t * 1.5) % 1, 18, 5) * 0.3;
      bassP.rotation.set(0, Math.PI / 2, 0); bass.rotation.z = 0.55 + b * 0.03;
      // manos: izquierda en el mástil, derecha punteando sobre las pastillas
      pL.set(0.2, 0.34, -0.2); pR.set(0.24, 0.17 + b * 0.02, 0.06 + Math.sin(t * 9) * 0.008);
      let rR = [0, 0, -1.4], disc0 = false;
      let blink = blinkAt(t, seed), mo = 0.4 + b * 0.25, mw = 1.1, eyeS = 1;
      F.brows.forEach((br) => { br.position.y = br.userData.baseY; br.rotation.z = br.userData.baseRoll; });
      stock.forEach((v, i) => (v.visible = true));

      // --- lanzamiento de vinilo ---
      const s = st.get('shoot');
      if (s != null) {
        // 0–0.07 agarra de la cartuchera · 0.07–0.16 atrás y arriba · 0.18 suelta · seguimiento
        const k = [[0, 0], [0.07, 1], [0.15, 2], [R0, 3], [0.3, 4], [0.5, 5]];
        const u = kf(s, k);
        const path = [[0.24, 0.17, 0.06], [0.0, 0.2, 0.22], [-0.14, 0.62, 0.2], [0.16, 0.72, 0.14], [0.3, 0.38, 0.1], [0.24, 0.17, 0.06]];
        const i0 = Math.min(4, Math.floor(u)), f = u - i0;
        pR.set(...path[i0].map((v, j) => v + (path[i0 + 1][j] - v) * f));
        rR = [0, 0, -1.4 + kf(s, [[0, 0], [0.15, 1.6], [R0, -0.4], [0.3, -0.8], [0.5, 0]])];
        disc0 = s > 0.05 && s < R0;
        stock[2].visible = s < 0.06;
        torso.rotation.y = kf(s, [[0, 0], [0.15, 0.35], [R0 + 0.03, -0.3], [0.5, 0]]);
        torso.rotation.z += kf(s, [[0, 0], [0.15, 0.12], [R0 + 0.03, -0.15], [0.5, 0]]);
        head.rotation.z += kf(s, [[0, 0], [0.15, 0.15], [R0 + 0.03, -0.12], [0.5, 0]]);
        mane.rotation.z += kf(s, [[0, 0], [0.15, -0.2], [R0 + 0.05, 0.4], [0.5, 0]]);
        const sq = kf(s, [[0, 1], [0.15, 0.95], [R0 + 0.02, 1.06], [0.3, 0.98], [0.5, 1]]);
        body.scale.set(2 - sq, sq, 2 - sq);
        mo = kf(s, [[0, 0.4], [0.15, 0.3], [R0 + 0.02, 1.5], [0.4, 1], [0.5, 0.4]]); mw = 1.3;
        eyeS = kf(s, [[0, 1], [0.15, 0.9], [R0 + 0.02, 1.25], [0.5, 1]]);
        blink = s > 0.08 && s < 0.16 ? 0.6 : 0;
        F.brows.forEach((br) => { br.position.y += kf(s, [[0, 0], [0.15, -0.01], [R0, 0.03], [0.5, 0]]); });
      }
      disc.visible = disc0;
      if (disc0) { disc.rotation.set(0.3, t * 25, 0); trail.visible = s > 0.12; }
      handR.position.copy(pR); handR.rotation.set(...rR);
      handL.position.copy(pL); handL.rotation.set(-1.3, 0, 0.6);
      const r = stdReact(st, body, { blink, mo, mw });
      if (placePose(body, st.get('place'))) r.blink = Math.max(r.blink, st.get('place') < 0.15 ? 0.7 : 0);
      setLid(F, 0, Math.max(0.3, r.blink)); setLid(F, 1, Math.max(0.3, r.blink));
      F.eyes.scale.setScalar(eyeS);
      mouth.set(r.mo, r.mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

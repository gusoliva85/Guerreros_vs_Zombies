// "Farero Encandilador" — viejo farero chibi con sombrero impermeable amarillo, barba blanca de espuma,
// pipa y chubasquero. A su lado, un faro portátil a rayas rojas y blancas con linterna giratoria (glow) que
// él hace girar con una manivela. Disparo: se pone unas gafas de sol, da manivela a tope y el faro gira y
// destella con fuerza. Idle: el haz barre suave, él fuma y saluda con la cabeza.
import {
  THREE, toon, glow, roundedBox, capsule, paintedTexture, PAL,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, smoothLathe,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { report, bake } from './_comun2.js';
import { puffs } from './_comun3.js';
import { NAV, navMats, marinero, navArms, handBaked, plainTex } from './_naval.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const keeper = grp(body, [-0.14, 0, 0.02]);

  // ---------- Materiales ----------
  const M = navMats('faro', { skin: 0xf2c4a8, nose: 0xe88070 });
  M.shirt = toon(0xffffff, { map: plainTex('faroCoat', '#f2c22a', { folds: 14, seamsU: [0.25], stitch: 'rgba(120,80,0,0.5)', extra: (g, s) => { g.fillStyle = '#2a2418'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(s * 0.27, s * (0.25 + i * 0.14), 6, 0, 7); g.fill(); } g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 3; g.beginPath(); g.moveTo(s * 0.25, 0); g.lineTo(s * 0.25, s); g.stroke(); } }), rimStrength: 0.15 });
  M.sleeve = toon(0xf2c22a);
  M.boot = toon(0x2a3a5a, { rim: 0xa8c8ff, rimStrength: 0.4 });
  const mHat = toon(0xf2c22a, { rim: 0xfff0b0, rimStrength: 0.25 });
  const mHatD = toon(0xd8a414);
  const mBeard = toon(0xcfd0d4, { rim: 0xffffff, rimStrength: 0.04 });
  const mPipe = toon(0x6a3a1a); const mShade = toon(0x14101a, { rim: 0x8ab0ff, rimStrength: 0.6 });
  const stripeT = paintedTexture('faroTower', 128, (g, s) => {
    for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#f2f0e8' : '#d8302a'; g.fillRect(0, i * s / 4, s, s / 4 + 1); }
    g.fillStyle = 'rgba(0,0,0,0.1)'; for (let i = 0; i < 200; i++) g.fillRect((i * 37.3) % s, (i * 71.7) % s, 3, 2);
    g.fillStyle = '#2a3a5a'; g.fillRect(s * 0.2, s * 0.56, s * 0.08, s * 0.14);
  });
  const mTower = toon(0xffffff, { map: stripeT, rimStrength: 0.2 });
  const mIron = toon(0x2a3440, { rim: 0xa8c8ff, rimStrength: 0.4 });
  const mGlass = toon(0xfff6c8, { transparent: true, opacity: 0.45, rim: 0xffffff, rimStrength: 0.8, emissive: 0x403010 });
  const mLamp = glow(0xffe890, 2.2);
  const mBeam = glow(0xfff2a0, 1.3, { transparent: true, opacity: 0.35, additive: true, depthWrite: false, side: THREE.DoubleSide });
  const mHalo = glow(0xfff6c0, 2, { transparent: true, opacity: 0.0, additive: true, depthWrite: false });

  // ---------- Farero ----------
  const H = marinero(keeper, M, {
    R: 0.18, girth: 1.06,
    prof: [[0, -0.03], [0.12, -0.03], [0.15, 0.03], [0.156, 0.1], [0.148, 0.17], [0.12, 0.225], [0.07, 0.262], [0, 0.272]],
    face: {
      eyeSize: 0.05, eyeGap: 0.07, eyeY: 0.08, iris: 0x3a5a8a, lid: 0.55, lidTilt: 0.15,
      browMat: mBeard, browY: 0.42, browX: 0.4, browTilt: 0.35, browLen: 0.07, browThick: 0.024,
      noseR: 0.05, noseY: -0.08, mouth: null, blushSize: 1.1,
    },
  });
  const { torso, head, F, R } = H;
  // barba de espuma + bigote
  const beard = grp(F.face); F.place(beard, 0, -0.52, -0.05);
  bake(beard, mBeard, (g) => {
    mesh(g, lumpy(sph(0.095, 18, 12), 0.15, 36), mBeard, [0, -0.03, -0.03], [0, 0, 0], [1.3, 1.05, 0.85]);
    mesh(g, lumpy(sph(0.05, 12, 8), 0.12, 50, 3), mBeard, [0, 0.07, 0.04], [0, 0, 0], [1.7, 0.55, 0.7]);
  }, { outline: 0.009 });
  // pipa
  const pipe = grp(F.face); F.place(pipe, -0.3, -0.36, 0.02);
  mesh(pipe, cyl(0.006, 0.006, 0.07, 6), mPipe, [0.0, 0, 0.03], [Math.PI / 2, 0, 0]);
  mesh(pipe, cyl(0.02, 0.016, 0.04, 10), mPipe, [0.0, 0.015, 0.065]);
  const smoke = puffs(pipe, [0, 0.04, 0.065], 3, { r: 0.022, up: 0.22, speed: 0.4, alpha: 0.5 });
  // sombrero impermeable (ala larga atrás)
  const hat = grp(head, [-0.02, R * 0.52, 0], [0, 0, 0.2]);
  mesh(hat, new THREE.SphereGeometry(R * 1.08, 26, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mHat, [0, 0, 0], [0, 0, 0], [1, 0.75, 1]);
  mesh(hat, lathe([[R * 1.04, 0.005], [R * 1.3, -0.02], [R * 1.5, -0.06], [R * 1.48, -0.07], [R * 1.02, -0.01]], 28), mHatD, [-0.07, 0, 0], [0, 0, 0.12], [1.2, 1, 1]);
  // gafas de sol (aparecen al disparar)
  const shades = grp(F.face); F.place(shades, 0, 0.08, 0.025);
  bake(shades, mShade, (g) => { for (const s of [-1, 1]) mesh(g, roundedBox(0.07, 0.045, 0.012, 0.015, 2), mShade, [s * 0.042, 0, 0]); mesh(g, roundedBox(0.03, 0.008, 0.01, 0.003, 1), mShade, [0, 0.01, 0]); }, { outline: 0.004 });
  shades.visible = false;

  // ---------- Faro portátil ----------
  const tower = grp(body, [0.16, 0, -0.04]);
  mesh(tower, cyl(0.12, 0.13, 0.05, 20), mIron, [0, 0.025, 0]);
  mesh(tower, smoothLathe([[0.115, 0.05], [0.1, 0.2], [0.085, 0.36], [0.08, 0.4]], 10, 22), mTower);
  bake(tower, mIron, (g) => {
    mesh(g, cyl(0.105, 0.095, 0.025, 20), mIron, [0, 0.41, 0]);                      // balcón
    mesh(g, torus(0.1, 0.006, 4, 22), mIron, [0, 0.45, 0], [Math.PI / 2, 0, 0]);   // barandilla
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; mesh(g, cyl(0.004, 0.004, 0.04, 4), mIron, [Math.cos(a) * 0.1, 0.435, Math.sin(a) * 0.1]); }
    mesh(g, cyl(0.04, 0.05, 0.06, 10), mIron, [0, 0.12, 0.11], [Math.PI / 2, 0, 0]); // caja de la manivela
  }, { outline: 0.005 });
  mesh(tower, cyl(0.062, 0.062, 0.12, 16, true), mGlass, [0, 0.485, 0]).userData.noOutline = true;
  mesh(tower, lathe([[0.075, 0], [0.07, 0.03], [0.04, 0.06], [0.0, 0.08]], 16), M.red, [0, 0.545, 0]);
  mesh(tower, sph(0.012, 8, 6), M.brass, [0, 0.63, 0]);
  const lampG = grp(tower, [0, 0.485, 0]);
  mesh(lampG, sph(0.04, 14, 10), mLamp);
  const beams = grp(lampG);
  for (const s of [1, -1]) { const b = mesh(beams, new THREE.ConeGeometry(0.11, 0.55, 16, 1, true), mBeam, [s * 0.3, 0, 0], [0, 0, s * Math.PI / 2]); b.userData.noOutline = true; }
  const halo = mesh(lampG, sph(0.12, 14, 10), mHalo); halo.userData.noOutline = true;
  const muzzle = new THREE.Object3D(); lampG.add(muzzle);
  // manivela
  const crank = grp(tower, [0, 0.12, 0.14]);
  bake(crank, M.brass, (g) => { mesh(g, roundedBox(0.012, 0.07, 0.012, 0.004, 1), M.brass, [0, 0.03, 0]); mesh(g, cyl(0.008, 0.008, 0.04, 6), M.brass, [0, 0.065, 0.02], [Math.PI / 2, 0, 0]); }, { outline: 0.004 });
  const crankTip = new THREE.Object3D(); crankTip.position.set(0, 0.065, 0.045); crank.add(crankTip);

  const handR = handBaked(body, M.skin, 0.046, 1);
  const handL = handBaked(tower, M.skin, 0.046, -1, [-0.09, 0.4, -0.02]);
  handL.rotation.set(0, 0, 1.2);
  const [armR, armL] = navArms(body, H, M, handR, handL, { r: 0.036, sleeve: 0.55, sleeveR: 1.25, cuff: mHatD, cuffR: 0.05 });

  finish(root);
  report(root, 'faro');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.9, hurt: 0.3, place: 0.42 });
  let spinA = 0, crankA = 0;
  const P = new THREE.Vector3();
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.45, 0); body.scale.set(1, 1, 1);
      keeper.position.set(-0.14, 0, 0.02); keeper.rotation.set(0, -0.45, 0);
      // --- idle: da manivela despacio, fuma en pipa, el haz barre ---
      const br = Math.sin(t * 1.6);
      torso.rotation.set(br * 0.02, 0, -0.03 + br * 0.015);
      torso.scale.set(1 + br * 0.012, 1 + br * 0.02, 1 + br * 0.012);
      head.rotation.set(0.04, -0.2 + Math.sin(t * 0.6) * 0.15, 0.06 + Math.sin(t * 1.6) * 0.04);
      hat.position.y = R * 0.52; hat.rotation.set(0, 0, 0.2);
      let spinV = 1.6, crankV = 3, flash = 0, blink = blinkAt(t, seed) * 0.6;
      shades.visible = false;
      tower.scale.set(1, 1, 1); tower.rotation.set(0, 0, 0);
      const s = st.get('shoot');
      if (s != null) {
        shades.visible = s > 0.08;
        crankV = kf(s, [[0, 3], [0.15, 22], [0.7, 22], [0.9, 3]]);
        spinV = kf(s, [[0, 2], [0.2, 26], [0.7, 26], [0.9, 2]]);
        flash = kf(s, [[0, 0], [0.18, 0], [0.26, 1.6], [0.45, 1.0], [0.6, 1.3], [0.9, 0]]);
        tower.rotation.z = wobble(Math.max(0, s - 0.2), 45, 5) * 0.06;
        const sq = kf(s, [[0, 1], [0.18, 0.9], [0.26, 1.12], [0.4, 0.98], [0.9, 1]]);
        tower.scale.set(2 - sq, sq, 2 - sq);
        torso.rotation.z += kf(s, [[0, 0], [0.18, 0.1], [0.3, -0.06], [0.9, 0]]);
        hat.position.y += kf(s, [[0, 0], [0.24, 0], [0.3, 0.06], [0.45, 0], [0.9, 0]]);
        hat.rotation.z += kf(s, [[0, 0], [0.25, 0], [0.32, 0.3], [0.5, 0.05], [0.9, 0]]);
      }
      spinA += spinV * dt; crankA += crankV * dt;
      beams.rotation.y = spinA;
      crank.rotation.z = crankA;
      mBeam.opacity = 0.3 + flash * 0.4;
      beams.scale.set(1 + flash * 0.8, 1 + flash * 0.5, 1 + flash * 0.5);
      mHalo.opacity = Math.min(0.45, flash * 0.3);
      halo.scale.setScalar(1 + flash * 0.5);
      mLamp.color.setRGB(2.2 + flash * 2, 2.0 + flash * 2, 1.2 + flash * 1.5);
      smoke.update(t, s != null ? 0.3 : 1);
      const h = st.get('hurt');
      if (h != null) {
        keeper.position.z += wobble(h, 55, 9) * 0.03;
        torso.rotation.z += kf(h, [[0, 0], [0.05, 0.14], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]]));
        hat.position.y += kf(h, [[0, 0], [0.06, 0.05], [0.3, 0]]);
      }
      placePose(body, st.get('place'));
      F.blink(blink);
      body.updateWorldMatrix(true, true);
      crankTip.getWorldPosition(P); body.worldToLocal(P); handR.position.copy(P);
      handR.rotation.set(0, 0, -0.4);
      armR.solve(); armL.solve();
    },
  };
}

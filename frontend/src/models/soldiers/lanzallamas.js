// "Lanzallamas Toasty" — soldado retaco y feliz con gorro de cuero con orejeras, gafas de soldador en la
// frente, cejas chamuscadas que humean y la cara tiznada. A la espalda, dos tanques rojos con rayas de peligro
// y manómetro; en las manos, una lanza con llama piloto siempre encendida… y una salchicha pinchada en la
// boquilla para ir tostándola. `shoot` = llamarada corta (sale de muzzle) con retroceso.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, makeArm, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
  fabricTex, smoothLathe, bootTex, laceTex, rivets,
} from './_comun.js';
import { bake, openMouth, hazardTex, metalTex, SPIN, report } from './_comun2.js';
import { bootsBaked, handBaked, flames, puffs } from './_comun3.js';

function tankTex() {
  return paintedTexture('toastyTank', 256, (g, s) => {
    g.fillStyle = '#c8302a'; g.fillRect(0, 0, s, s);
    const gr = g.createLinearGradient(0, 0, s, 0);
    gr.addColorStop(0, 'rgba(0,0,0,0.2)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.15)'); gr.addColorStop(0.6, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.25)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    // banda de peligro
    g.fillStyle = '#f2c418'; g.fillRect(0, s * 0.58, s, s * 0.14);
    g.fillStyle = '#1c1a1e'; for (let i = -2; i < 18; i++) { g.beginPath(); g.moveTo(i * s / 12, s * 0.58); g.lineTo(i * s / 12 + s / 24, s * 0.58); g.lineTo(i * s / 12 + s / 24 + s * 0.06, s * 0.72); g.lineTo(i * s / 12 + s * 0.06, s * 0.72); g.fill(); }
    // rótulo y llama pintada
    g.fillStyle = '#f4ead0'; g.font = `bold ${s * 0.09}px Arial Black, Arial`; g.textAlign = 'center';
    g.fillText('¡CALIENTE!', s * 0.25, s * 0.45, s * 0.45); g.fillText('¡CALIENTE!', s * 0.75, s * 0.45, s * 0.45);
    // rayones y desconchones
    g.strokeStyle = 'rgba(255,230,200,0.45)'; g.lineWidth = 1.5;
    for (let i = 0; i < 18; i++) { const x = (i * 53) % s, y = (i * 97) % s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10, y + 3); g.stroke(); }
    g.fillStyle = 'rgba(60,60,70,0.6)'; for (const [x, y] of [[0.1, 0.2], [0.55, 0.85], [0.85, 0.15]]) { g.beginPath(); g.arc(x * s, y * s, 5, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(20,10,10,0.3)'; g.filter = 'blur(5px)'; g.fillRect(0, s * 0.88, s, s * 0.12); g.filter = 'none';
  });
}
function gaugeTex() {
  return paintedTexture('toastyGauge', 128, (g, s) => {
    g.fillStyle = '#f4f0e6'; g.beginPath(); g.arc(s / 2, s / 2, s * 0.48, 0, 7); g.fill();
    g.lineWidth = s * 0.12;
    g.strokeStyle = '#4aa83a'; g.beginPath(); g.arc(s / 2, s / 2, s * 0.32, Math.PI * 0.8, Math.PI * 1.4); g.stroke();
    g.strokeStyle = '#f2c418'; g.beginPath(); g.arc(s / 2, s / 2, s * 0.32, Math.PI * 1.4, Math.PI * 1.8); g.stroke();
    g.strokeStyle = '#d8322a'; g.beginPath(); g.arc(s / 2, s / 2, s * 0.32, Math.PI * 1.8, Math.PI * 2.2); g.stroke();
    g.fillStyle = '#222'; g.font = `bold ${s * 0.16}px Arial`; g.textAlign = 'center'; g.fillText('BAR', s / 2, s * 0.78);
  });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const camo = camoTexture(CAMO_OLIVE, 51);
  const mJacket = toon(0xffffff, { map: fabricTex('toastyJacket', {
    camo: CAMO_OLIVE, seed: 51, tile: 4, tileY: 2, folds: 16, seamsU: [0.5], seamsV: [0.2],
    pockets: [{ u: 0.18, v: 0.55, w: 0.08, h: 0.15 }],
    extra: (g, z) => {
      // quemaduras y hollín
      g.fillStyle = 'rgba(30,20,15,0.45)'; g.filter = 'blur(6px)';
      for (const [x, y, r] of [[0.3, 0.3, 0.05], [0.24, 0.7, 0.035], [0.4, 0.5, 0.03]]) { g.beginPath(); g.arc(x * z, y * z, r * z, 0, 7); g.fill(); }
      g.filter = 'none';
      g.fillStyle = '#e8dcb8'; g.fillRect(z * 0.27, z * 0.38, z * 0.1, z * 0.045);
      g.fillStyle = '#2a2418'; g.font = `bold ${z * 0.03}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('TOASTY', z * 0.32, z * 0.403, z * 0.09);
    },
  }) });
  const mSleeve = toon(0xffffff, { map: rep(camo, 0.6, 0.5) });
  const mPants = toon(0xffffff, { map: rep(camo, 0.5, 0.6) });
  const mSkin = toon(PAL.skinTan, { rim: 0xffd8b0, rimStrength: 0.32 });
  const mSoot = toon(0x3a3030, { rimStrength: 0 });
  const mBlush = toon(0xff6a5a, { rimStrength: 0 });
  const mLeather = toon(0x8a5a32, { rim: 0xffc890, rimStrength: 0.35 }); const mLeatherD = toon(0x5a3a1e);
  const mFur = toon(0xe8d8b8);
  const mGoggle = toon(0x2a3a3a, { rim: 0x9adcff, rimStrength: 0.6, emissive: 0x0a1a1a }); const mBrass = toon(PAL.brass, { rimStrength: 0.5 });
  const mBrow = toon(0x2a1a14);
  const mBoot = toon(0xffffff, { map: bootTex('toasty', '#3b2b26') }); const mSole = toon(PAL.sole);
  const mLace = toon(0xffffff, { map: laceTex('toasty', '#2e201a', '#d8c8a0') });
  const mTank = toon(0xffffff, { map: tankTex(), rim: 0xffd0c0, rimStrength: 0.45 });
  const mSteel = toon(0xffffff, { map: metalTex('toastySteel', '#7d8898'), rim: 0xffffff, rimStrength: 0.5 }); const mSteelD = toon(0x3e4552, { rimStrength: 0.35 });
  const mGauge = toon(0xffffff, { map: gaugeTex(), rimStrength: 0.1 });
  const mHose = toon(0x2e2a2a, { rim: 0x8a8a9a, rimStrength: 0.3 });
  const mWeb = toon(0x6a5a32);
  const mGlove = toon(0xb8b0a0, { rim: 0xffffff, rimStrength: 0.4 });
  const mSausage = toon(0xb0502a, { rim: 0xffb080, rimStrength: 0.4 }); const mSausageB = toon(0x5a2412);
  const mRed = toon(0xd8322a);

  // ---------- Piernas ----------
  bootsBaked(body, { legMat: mPants, bootMat: mBoot, soleMat: mSole, laceMat: mLace, hipY: 0.15, gap: 0.085, legR: 0.06, bootScale: 1.08 });

  // ---------- Torso retaco ----------
  const torso = grp(body, [0, 0.12, 0]);
  const prof = [[0, 0], [0.13, 0.0], [0.17, 0.04], [0.182, 0.11], [0.172, 0.18], [0.14, 0.24], [0.08, 0.275], [0, 0.283]];
  mesh(torso, smoothLathe(prof), mJacket, [0, 0, 0], [0, 0, 0], [1, 1, 1.08]);
  mesh(torso, torus(0.174, 0.02, 8, 32), mWeb, [0, 0.05, 0], [Math.PI / 2, 0, 0], [1, 1.08, 1]);
  mesh(torso, roundedBox(0.022, 0.05, 0.065, 0.01, 2), mBrass, [0.18, 0.05, 0]);
  // arnés en X de los tanques
  bake(torso, mWeb, (g) => {
    for (const sz of [-1, 1]) mesh(g, tube([[-0.15, 0.05, sz * 0.1], [-0.08, 0.27, sz * 0.1], [0.06, 0.27, sz * 0.09], [0.16, 0.16, sz * 0.05], [0.18, 0.06, -sz * 0.02]], 0.014, 24, 5), mWeb);
  }, { outline: 0.006 });
  // cuello de piel de borrego
  mesh(torso, lumpy(torus(0.085, 0.03, 8, 22), 0.1, 40), mFur, [0.005, 0.27, 0], [Math.PI / 2, 0, 0]);

  // ---------- Tanques de combustible ----------
  const tanks = grp(torso, [-0.2, 0.14, 0]);
  bake(tanks, mTank, (g) => { for (const sz of [-1, 1]) mesh(g, capsule(0.075, 0.2, 8, 20), mTank, [0, 0, sz * 0.08]); });
  bake(tanks, mSteelD, (g) => {
    for (const sz of [-1, 1]) { mesh(g, cyl(0.025, 0.03, 0.04, 12), mSteelD, [0, 0.19, sz * 0.08]); mesh(g, torus(0.03, 0.008, 6, 14), mSteelD, [0, 0.22, sz * 0.08], [Math.PI / 2, 0, 0]); }
    mesh(g, roundedBox(0.04, 0.03, 0.1, 0.01, 1), mSteelD, [0.02, 0.0, 0]);
    mesh(g, cyl(0.012, 0.012, 0.12, 8), mSteelD, [0, 0.22, 0], [Math.PI / 2, 0, 0]);
  }, { outline: 0.006 });
  const gauge = grp(tanks, [0.0, 0.23, 0.0], [0, 0, 0]);
  mesh(gauge, cyl(0.035, 0.035, 0.02, 18), mSteel, [0, 0.0, 0], [0, 0, 0]);
  mesh(gauge, cyl(0.03, 0.03, 0.004, 18), mGauge, [0, 0.011, 0]).userData.noOutline = true;
  const needle = grp(gauge, [0, 0.014, 0]);
  mesh(needle, roundedBox(0.004, 0.003, 0.026, 0.001, 1), mRed, [0, 0, 0.011]).userData.noOutline = true;
  // manguera
  const hose = mesh(torso, tube([[-0.2, -0.04, 0.08], [-0.14, -0.1, 0.16], [0.0, -0.06, 0.2], [0.14, 0.02, 0.17], [0.2, 0.08, 0.1]], 0.016, 28, 8), mHose);

  // ---------- Cabeza ----------
  const neck = grp(torso, [0.015, 0.28, 0]);
  const head = grp(neck, [0, 0.16, 0]);
  const R = 0.185;
  mesh(head, sph(R, 32, 24), mSkin, [0, 0, 0], [0, 0, 0], [1.04, 0.95, 1.04]);
  const F = buildFace(head, mSkin, {
    R, eyeSize: 0.05, eyeGap: 0.068, eyeY: 0.06, pupil: 0.9, iris: 0x2a1a10,
    browMat: mBrow, browY: 0.38, browX: 0.37, browTilt: -0.2, browLen: 0.035, browThick: 0.015,
    noseR: 0.038, noseY: -0.1, noseMat: toon(0xd89070, { rimStrength: 0.4 }), blushMat: mBlush, blushY: -0.16, earR: 0.05, mouth: null, nostrils: false,
  });
  const M = openMouth(F, { y: -0.38, w: 0.07, h: 0.04, roll: 0.1 });
  // tizne en mejillas y frente
  bake(F.face, mSoot, (g) => {
    for (const [ax, ay, sx, sy] of [[0.5, -0.05, 1.4, 0.8], [-0.55, 0.0, 1.0, 0.7], [0.15, 0.55, 1.6, 0.5], [-0.2, -0.6, 1.1, 0.6]]) {
      const m = mesh(g, sph(0.03, 10, 8), mSoot); F.place(m, ax, ay, -0.016); m.scale.set(sx, sy, 0.3);
    }
  }, { noOutline: true });
  // humito de cejas chamuscadas
  const browSmoke = puffs(head, [0.13, 0.14, 0.0], 2, { r: 0.018, up: 0.18, speed: 0.6, color: 0x8a8580, bright: 0.8, alpha: 0.6 });
  // gorro de cuero con orejeras y gafas de soldador en la frente
  const cap = grp(head, [-0.005, 0.0, 0]);
  mesh(cap, new THREE.SphereGeometry(R * 1.07, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), mLeather, [0, 0.005, 0], [0, 0, 0.15]);
  bake(cap, mLeather, (g) => {
    for (const sz of [-1, 1]) mesh(g, roundedBox(0.11, 0.15, 0.03, 0.03, 2), mLeather, [-0.01, -0.06, sz * 0.18], [sz * 0.18, 0, 0.1]);
  }, { outline: 0.007 });
  bake(cap, mFur, (g) => {
    for (const sz of [-1, 1]) mesh(g, lumpy(capsule(0.02, 0.09, 4, 8), 0.12, 50), mFur, [-0.01, -0.13, sz * 0.19], [0, 0, Math.PI / 2 + 0.1], [1, 1, 0.8]);
  }, { outline: 0.006 });
  const gband = grp(head, [0, 0.05, 0], [0, 0, 0.5]);
  mesh(gband, torus(R * 1.09, 0.013, 6, 30), mLeatherD, [0, 0, 0], [Math.PI / 2, 0, 0]);
  const goggles = grp(gband, [R * 1.1, 0.0, 0], [0, 0, 0]);
  for (const sz of [-1, 1]) {
    mesh(goggles, cyl(0.042, 0.042, 0.045, 16), mSteelD, [0, 0, sz * 0.058], [0, 0, Math.PI / 2]);
    mesh(goggles, cyl(0.034, 0.034, 0.01, 16), mGoggle, [0.024, 0, sz * 0.058], [0, 0, Math.PI / 2]).userData.noOutline = true;
  }

  // ---------- Lanzallamas ----------
  const gunPivot = grp(torso, [0.16, 0.07, 0.07]);
  const gun = grp(gunPivot);
  mesh(gun, cyl(0.03, 0.03, 0.34, 16), mSteel, [0.12, 0, 0], [0, 0, Math.PI / 2]);
  mesh(gun, cyl(0.042, 0.042, 0.1, 16), mTank, [-0.02, 0, 0], [0, 0, Math.PI / 2]);
  bake(gun, mSteelD, (g) => {
    mesh(g, cyl(0.04, 0.03, 0.05, 16), mSteelD, [0.31, 0, 0], [0, 0, Math.PI / 2]);
    mesh(g, torus(0.034, 0.008, 6, 16), mSteelD, [0.12, 0, 0], [0, Math.PI / 2, 0]);
    mesh(g, roundedBox(0.035, 0.09, 0.035, 0.012, 2), mSteelD, [-0.02, -0.06, 0], [0, 0, -0.2]);
    mesh(g, roundedBox(0.035, 0.08, 0.035, 0.012, 2), mSteelD, [0.17, -0.055, 0], [0, 0, 0.2]);
    mesh(g, cyl(0.008, 0.008, 0.1, 6), mSteelD, [0.3, 0.05, 0], [0, 0, 0.5]);
  }, { outline: 0.006 });
  // salchicha pinchada en un alambre sobre la boquilla
  const sausage = grp(gun, [0.36, 0.09, 0], [0, 0, 0.2]);
  mesh(sausage, capsule(0.018, 0.07, 6, 10), mSausage, [0, 0, 0], [0, 0, Math.PI / 2 + 0.1]);
  bake(sausage, mSausageB, (g) => { for (const x of [-0.02, 0.0, 0.02]) mesh(g, roundedBox(0.004, 0.02, 0.03, 0.002, 1), mSausageB, [x, 0.012, 0], [0, 0, 0.5]); }, { noOutline: true });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.35, 0, 0); gun.add(muzzle);
  const pilot = flames(gun, [0.345, 0.0, 0], { n: 1, r: 0.006, h: 0.07, w: 0.035 });
  pilot.g.rotation.z = -1.2;
  // chorro de fuego: bolas de fuego (núcleo amarillo + envoltura naranja translúcida) que salen y crecen
  const jetG = grp(gun, [0.34, 0, 0]);
  const mJo = glow(0xff5a14, 1.7, { transparent: true, opacity: 0.75, depthWrite: false });
  const mJm = glow(0xffa020, 2.1, { transparent: true, opacity: 0.9, depthWrite: false });
  const mJi = glow(0xffec80, 2.6);
  const balls = [];
  for (let i = 0; i < 4; i++) {
    const b = grp(jetG);
    mesh(b, lumpy(sph(0.07, 14, 10), 0.18, 22, i), mJo);
    mesh(b, lumpy(sph(0.05, 12, 10), 0.15, 25, i + 3), mJm);
    if (i < 3) mesh(b, sph(0.03, 10, 8), mJi);
    balls.push(b);
  }
  const tipG = grp(jetG, [0.0, 0, 0], [0, 0, -Math.PI / 2]);
  const tip = flames(tipG, [0, 0, 0], { n: 2, r: 0.03, h: 0.3, w: 0.12, seed: 2, cores: 1 });
  const smoke = puffs(gun, [0.6, 0.05, 0], 2, { r: 0.05, up: 0.35, speed: 1.2, color: 0x5a5250, bright: 0.7, alpha: 0.55, drift: 0.15 });
  // guantes ignífugos
  const handR = handBaked(gun, mGlove, 0.05, 1, [-0.02, -0.06, 0.045], { mitt: true });
  const handL = handBaked(gun, mGlove, 0.05, -1, [0.17, -0.04, -0.045], { mitt: true });

  // ---------- Brazos ----------
  const shR = new THREE.Object3D(); shR.position.set(0.0, 0.23, 0.17); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0.0, 0.23, -0.17); torso.add(shL);
  const mCuff = toon(0x8a8478);
  const armR = makeArm(body, shR, handR, mSleeve, mGlove, { r: 0.042, sleeve: 0.6, cuff: mCuff, cuffAt: 0.6, cuffR: 0.052 });
  const armL = makeArm(body, shL, handL, mSleeve, mGlove, { r: 0.042, sleeve: 0.6, cuff: mCuff, cuffAt: 0.6, cuffR: 0.052 });

  finish(root, 0.011);
  report(root, 'lanzallamas');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.5, hurt: 0.3, place: 0.42 });
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.42 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: tararea, gira la salchicha sobre la llama piloto, sopla la boquilla de vez en cuando ---
      const br = Math.sin(t * 2.4);
      torso.scale.set(1 + br * 0.012, 1 + br * 0.02, 1 + br * 0.012);
      torso.rotation.set(Math.sin(t * 1.2) * 0.04, 0, -0.04 + br * 0.015);
      head.rotation.set(Math.sin(t * 1.2 + 0.5) * 0.06, -0.3, 0.05 + Math.sin(t * 2.4 + 0.8) * 0.04);
      gunPivot.position.set(0.15, 0.07, 0.07);
      gunPivot.rotation.set(Math.sin(t * 2.4) * 0.03, 0.15, 0.12 + Math.sin(t * 1.2) * 0.04);
      sausage.rotation.set(t * 3, 0, 0.2);
      tanks.position.set(-0.2, 0.14, 0); tanks.rotation.set(0, 0, 0);
      needle.rotation.y = 0.2 + Math.sin(t * 5) * 0.08;
      let blink = blinkAt(t, seed), open = 0.5 + Math.abs(Math.sin(t * 4.8)) * 0.15, wide = 1;
      let jetK = 0, pilotK = 1, smokeK = 0;

      // --- disparo: anticipación, llamarada con retroceso que le hace patinar hacia atrás ---
      const s = st.get('shoot');
      if (s != null) {
        jetK = kf(s, [[0, 0], [0.05, 0], [0.1, 1.15], [0.3, 1.0], [0.42, 0.2], [0.5, 0]]);
        smokeK = kf(s, [[0, 0], [0.15, 1], [0.5, 0]]);
        pilotK = jetK > 0.3 ? 0 : 1;
        const kick = kf(s, [[0, 0], [0.05, -0.04], [0.1, 1], [0.32, 0.8], [0.5, 0]]);
        body.position.x -= kick * 0.05;
        gunPivot.position.x -= kick * 0.03;
        gunPivot.rotation.z += wobble(Math.max(0, s - 0.08), 45, 4) * 0.06 + kick * 0.05;
        torso.rotation.z += kick * 0.1;
        tanks.position.y += Math.abs(wobble(s, 40, 6)) * 0.03;
        tanks.rotation.z = wobble(s, 30, 6) * 0.1;
        needle.rotation.y = kf(s, [[0, 0.2], [0.1, -1.0], [0.4, -0.6], [0.5, 0.2]]);
        const sq = kf(s, [[0, 1], [0.05, 0.93], [0.12, 1.05], [0.4, 1], [0.5, 1]]);
        body.scale.set(2 - sq, sq, 2 - sq);
        open = kf(s, [[0, 0.5], [0.1, 1.2], [0.4, 1.1], [0.5, 0.6]]); wide = 1.2;
        head.rotation.z += kf(s, [[0, 0], [0.1, 0.12], [0.5, 0]]);
      }
      jetG.visible = jetK > 0.01;
      balls.forEach((b, i) => {
        const u = ((t * 2.6 + i / balls.length) % 1);
        const L = 0.75 * jetK;
        b.position.set(u * L, Math.sin(u * 9 + i) * 0.02 + u * u * 0.05, Math.cos(u * 7 + i) * 0.02);
        b.scale.setScalar((0.45 + u * 1.3) * Math.min(1, jetK * 1.3));
        b.rotation.set(t * 5 + i, t * 3, 0);
      });
      tipG.position.x = 0.0;
      tip.update(t * 1.5, jetK * 1.1);
      pilot.update(t, pilotK);
      smoke.update(t, smokeK);
      browSmoke.update(t, 0.8);

      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 50, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.14], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]]));
        open = 1.2; wide = 0.8;
      }
      placePose(body, st.get('place'));
      F.blink(blink);
      M.set(open, wide);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

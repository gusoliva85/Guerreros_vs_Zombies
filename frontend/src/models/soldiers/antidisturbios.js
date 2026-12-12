// "Antidisturbios" — soldado de la policía militar con equipo antidisturbios completo: casco con visera
// levantada y cubrenuca, hombreras, peto, rodilleras y un escudo de policarbonato enorme con la banda
// "ANTI-ZOMBI". Con la porra en la otra mano da golpecitos de advertencia. 'shoot' = empujón de escudo
// (lo hace cada vez que lo muerden). setDamageStage(0/1/2): el escudo se raja, el casco se abolla, curitas.
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, starGeo, makeArm, mitten,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, clothTexture, fabricTex, rivets,
} from './_comun.js';
import { bake, chibi, stdReact, openMouth, setLid, metalTex, rng, SPIN, report, qp } from './_comun2.js';

function shieldTex(stage) {
  return paintedTexture('antiShield' + stage, 512, (g, s) => {
    const gr = g.createLinearGradient(0, 0, s, s); gr.addColorStop(0, '#d8f0ff'); gr.addColorStop(0.5, '#9ccbe8'); gr.addColorStop(1, '#c8e6fa');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    // reflejos diagonales
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.moveTo(s * 0.1, 0); g.lineTo(s * 0.22, 0); g.lineTo(s * 0.02, s * 0.5); g.lineTo(0, s * 0.5); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(s * 0.28, 0); g.lineTo(s * 0.33, 0); g.lineTo(s * 0.1, s * 0.6); g.lineTo(s * 0.06, s * 0.6); g.fill();
    // rayones
    const r = rng(5 + stage);
    g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.5;
    for (let i = 0; i < 10 + stage * 14; i++) { const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 50, y + (r() - 0.5) * 30); g.stroke(); }
    // marcas de dientes / baba verde
    g.fillStyle = 'rgba(120,170,60,0.55)';
    for (let i = 0; i < stage * 3; i++) { const x = s * (0.3 + r() * 0.5), y = s * (0.15 + r() * 0.4); g.beginPath(); g.ellipse(x, y, 14, 9, r(), 0, 7); g.fill(); g.fillRect(x - 2, y, 4, 22 + r() * 20); }
    // grietas radiales con impacto
    const star = (cx, cy, n, len) => {
      g.strokeStyle = 'rgba(30,50,70,0.85)'; g.lineWidth = 3; g.lineCap = 'round';
      for (let k = 0; k < n; k++) { let a = (k / n) * 6.28 + r(), x = cx, y = cy; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { a += (r() - 0.5) * 0.6; x += Math.cos(a) * len / 4; y += Math.sin(a) * len / 4; g.lineTo(x, y); } g.stroke(); }
      g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, len * 0.25, 0, 6.28); g.stroke();
      g.beginPath(); g.arc(cx, cy, len * 0.5, 0.4, 2.5); g.stroke();
    };
    if (stage >= 1) star(s * 0.62, s * 0.3, 8, s * 0.22);
    if (stage >= 2) { star(s * 0.3, s * 0.62, 9, s * 0.26); star(s * 0.75, s * 0.75, 6, s * 0.16); }
  });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const mShirt = toon(0xffffff, { map: fabricTex('antidist', {
    base: '#2e3c5a', seed: 51, seamsU: [0.5], seamsV: [0.22], folds: 18,
    pockets: [{ u: 0.66, v: 0.58, w: 0.08, h: 0.12 }],
    extra: (g, z) => {
      g.fillStyle = '#e8dcb8'; g.fillRect(z * 0.15, z * 0.3, z * 0.1, z * 0.04);
      g.fillStyle = '#1c2438'; g.font = `bold ${z * 0.026}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('MURALLA', z * 0.2, z * 0.321, z * 0.09);
    },
  }) });
  const mSleeve = toon(0xffffff, { map: rep(clothTexture('antiSleeve', '#2e3c5a', 'rgba(0,0,0,0.18)', 5), 1, 1) });
  const mPants = toon(0xffffff, { map: rep(clothTexture('antiPants', '#26304a', 'rgba(0,0,0,0.18)', 4), 1, 1) });
  const mArmor = toon(0x1e2436, { rim: 0x9ab4ff, rimStrength: 0.5 });
  const mArmorL = toon(0x3a4660, { rim: 0x9ab4ff, rimStrength: 0.45 });
  const mHelmet = toon(0xffffff, { map: metalTex('antiHelm', '#26324e', { paint: (g, s) => { g.fillStyle = '#f4f0e0'; g.font = `900 ${s * 0.12}px Arial Black`; g.textAlign = 'center'; g.fillText('PM', s * 0.5, s * 0.6); } }), rim: 0xb4c8ff, rimStrength: 0.6 });
  const mVisor = toon(0x8ac8f0, { transparent: true, opacity: 0.45, rim: 0xffffff, rimStrength: 1.0, depthWrite: false, side: THREE.DoubleSide });
  const mSkin = toon(PAL.skin, { rim: 0xffd8b0, rimStrength: 0.32 });
  const mBlush = toon(PAL.blush, { rimStrength: 0 });
  const mBrow = toon(0x3a2416);
  const mShieldTex = [0, 1, 2].map(shieldTex);
  const mShield = toon(0xffffff, { map: mShieldTex[0], transparent: true, opacity: 0.72, rim: 0xffffff, rimStrength: 0.9, depthWrite: false, side: THREE.DoubleSide });
  const mRubber = toon(0x1a1c22, { rimStrength: 0.4 });
  const mBand = toon(0xffffff, { map: paintedTexture('antiBand', 256, (g, s) => {
    g.fillStyle = '#16181e'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#f2c418'; g.fillRect(0, 0, s, s * 0.08); g.fillRect(0, s * 0.92, s, s * 0.08);
    g.font = `900 ${s * 0.5}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save(); g.scale(1, 1); g.fillStyle = '#ffffff'; g.fillText('ANTI-ZOMBI', s * 0.5, s * 0.54, s * 0.94); g.restore();
  }) });
  const mBaton = toon(0x22242a, { rim: 0xa0b0d0, rimStrength: 0.5 });
  const mGold = toon(PAL.brass, { rimStrength: 0.55 });
  const mWhite = toon(0xf4f2ea);
  const mBandaid = toon(0xe8b890);
  const mSweat = toon(0xa8e0ff, { rim: 0xffffff, rimStrength: 0.9 });

  const C = chibi(body, { shirt: mShirt, skin: mSkin, pants: mPants, girth: 1.18, R: 0.19,
    legs: { kneeMat: mArmor, bootScale: 1.08, legR: 0.058 },
    face: { eyeSize: 0.058, eyeGap: 0.078, eyeY: 0.0, pupil: 0.78, iris: 0x2a4a7a, browMat: mBrow, browY: 0.3, browX: 0.4, browLen: 0.075, browThick: 0.024, browTilt: -0.35, noseR: 0.05, noseY: -0.12, noseMat: toon(0xf0a07a), blushMat: mBlush, blushY: -0.12 } });
  const { torso, head, F } = C;
  const mouth = openMouth(F, { x: 0.0, y: -0.44, w: 0.07, h: 0.03, open: 0.3, bottomTeeth: true });
  // peto, hombreras, cinturón con esposas y radio
  mesh(torso, roundedBox(0.07, 0.2, 0.22, 0.03, 3), mArmor, [0.15, 0.14, 0]);
  bake(torso, mArmorL, (g) => {
    for (let i = 0; i < 3; i++) mesh(g, roundedBox(0.02, 0.04, 0.2, 0.01, 1), mArmorL, [0.19, 0.08 + i * 0.05, 0]);
  }, { outline: 0.005 });
  mesh(torso, roundedBox(0.012, 0.028, 0.09, 0.005, 1), mWhite, [0.188, 0.215, 0]).userData.noOutline = true;
  for (const sz of [-1, 1]) {
    const sh = grp(torso, [0.0, 0.2, sz * 0.15]);
    mesh(sh, new THREE.SphereGeometry(0.085, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mArmor, [0, 0, 0], [sz * 0.6, 0, 0], [1.1, 0.8, 1]);
    mesh(sh, new THREE.SphereGeometry(0.07, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mArmorL, [0, -0.045, sz * 0.03], [sz * 0.8, 0, 0], [1.05, 0.6, 0.95]);
  }
  mesh(torso, torus(0.172, 0.022, 8, 32), mArmor, [0, 0.03, 0], [Math.PI / 2, 0, 0], [1.02, 1.04, 1]);
  mesh(torso, roundedBox(0.02, 0.04, 0.06, 0.008, 1), mGold, [0.18, 0.03, 0]);
  bake(torso, mGold, (g) => { mesh(g, torus(0.018, 0.004, 6, 14), mGold, [0.05, 0.0, 0.17], [0, 0, 0]); mesh(g, torus(0.018, 0.004, 6, 14), mGold, [0.08, 0.0, 0.165], [0, 0.3, 0]); }, { noOutline: true });
  mesh(torso, roundedBox(0.04, 0.07, 0.03, 0.008, 1), mArmor, [-0.05, 0.03, 0.17]);
  mesh(torso, cyl(0.004, 0.004, 0.06, 6), mArmor, [-0.06, 0.09, 0.17]);

  // casco antidisturbios con visera levantada y cubrenuca
  const helm = grp(head, [0, 0.03, 0]);
  const helmMesh = mesh(helm, new THREE.SphereGeometry(0.215, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.55), mHelmet, [-0.005, 0.0, 0], [0, 0, 0.05], [1.03, 1.0, 1.04]);
  mesh(helm, torus(0.205, 0.016, 8, 36), mArmor, [-0.01, -0.03, 0], [Math.PI / 2, 0, 0.12], [1.03, 1.06, 1]);
  mesh(helm, new THREE.CylinderGeometry(0.22, 0.25, 0.12, 24, 1, true, Math.PI * 1.1, Math.PI * 0.8), mArmor, [-0.01, -0.09, 0], [0, 0, 0.1]);
  const visorPiv = grp(helm, [0, 0.02, 0]);
  const visor = mesh(visorPiv, new THREE.SphereGeometry(0.235, 24, 10, Math.PI * 0.65, Math.PI * 0.7, Math.PI * 0.08, Math.PI * 0.3), mVisor, [0, 0, 0], [0, 0, 0]);
  visor.userData.noOutline = true;
  for (const sz of [-1, 1]) mesh(helm, cyl(0.02, 0.02, 0.012, 12), mGold, [0.0, -0.02, sz * 0.22], [Math.PI / 2, 0, 0]);
  // abolladura (stage ≥1) y curitas/sudor (stage 2)
  const dent = mesh(helm, sph(0.05, 12, 8), toon(0x1a2238), [0.05, 0.17, 0.1], [0, 0, 0], [1, 0.3, 1]); dent.userData.noOutline = true;
  const bandaid = grp(head);
  bake(bandaid, mBandaid, (g) => { mesh(g, roundedBox(0.012, 0.024, 0.07, 0.008, 1), mBandaid, [0, 0, 0], [0, 0, 0.6]); mesh(g, roundedBox(0.012, 0.024, 0.07, 0.008, 1), mBandaid, [0, 0, 0], [0, 0, -0.6]); }, { outline: 0.004 });
  F.place(bandaid, 0.55, 0.3, 0.004, 0);
  const sweat = mesh(head, lumpy(sph(0.018, 10, 8), 0.05, 10), mSweat, [0.08, 0.08, -0.17], [0, 0, 0], [0.8, 1.3, 0.8]);

  // ---------- Escudo ----------
  const shield = grp(body, [0.25, 0.36, -0.01]);
  const shIn = grp(shield);
  const RS = 0.55, TH = 0.82, SH = 0.56;
  const shGeo = new THREE.CylinderGeometry(RS, RS, SH, 24, 1, true, Math.PI / 2 - TH / 2, TH);
  mesh(shIn, shGeo, mShield, [-RS, 0, 0]).userData.noOutline = true;
  const bandGeo = new THREE.CylinderGeometry(RS + 0.004, RS + 0.004, 0.1, 24, 1, true, Math.PI / 2 - TH * 0.46, TH * 0.92);
  mesh(shIn, bandGeo, mBand, [-RS, 0.12, 0]).userData.outlineThickness = 0.004;
  // borde de goma
  const edge = [];
  const ang = (a) => [-RS + Math.sin(a) * RS, Math.cos(a) * RS];
  const a0 = Math.PI / 2 - TH / 2, a1 = Math.PI / 2 + TH / 2;
  for (let i = 0; i <= 16; i++) { const a = a0 + (a1 - a0) * i / 16; const [x, z] = ang(a); edge.push([x, SH / 2, z]); }
  for (let i = 16; i >= 0; i--) { const a = a0 + (a1 - a0) * i / 16; const [x, z] = ang(a); edge.push([x, -SH / 2, z]); }
  edge.push(edge[0]);
  const rim = [];
  for (const sy of [1, -1]) { const pts = []; for (let i = 0; i <= 16; i++) { const a = a0 + (a1 - a0) * i / 16; const [x, z] = ang(a); pts.push([x, sy * SH / 2, z]); } rim.push(pts); }
  for (const a of [a0, a1]) { const [x, z] = ang(a); rim.push([[x, -SH / 2, z], [x, SH / 2, z]]); }
  bake(shIn, mRubber, (g) => { rim.forEach((pts) => mesh(g, tube(pts, 0.014, pts.length > 2 ? 32 : 4, 6), mRubber)); }, { outline: 0.006 });
  // asa y refuerzos (lado interior)
  mesh(shIn, roundedBox(0.03, 0.18, 0.03, 0.01, 1), mRubber, [-0.05, -0.02, -0.04]);
  bake(shIn, mGold, (g) => rivets(g, mGold, [[0.006, 0.22, 0.18], [0.006, 0.22, -0.18], [0.006, -0.22, 0.18], [0.006, -0.22, -0.18], [0.004, 0.12, 0.2], [0.004, 0.12, -0.2]], 0.01), { noOutline: true });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.04, 0, 0); shIn.add(muzzle);
  // onda del empujón
  const mWave = glow(0xcfefff, 1.6, { transparent: true, additive: true, depthWrite: false, side: THREE.DoubleSide });
  const wave = mesh(shIn, new THREE.CylinderGeometry(RS, RS, SH * 0.9, 20, 1, true, Math.PI / 2 - TH / 2, TH), mWave, [-RS + 0.05, 0, 0]);
  wave.userData.noOutline = true; wave.visible = false;
  const lines = [];
  for (let i = 0; i < 4; i++) { const l = mesh(shIn, capsule(0.008, 0.14, 3, 6), mWave, [0.12, -0.18 + i * 0.12, (i % 2 ? 1 : -1) * 0.1], [0, 0, Math.PI / 2]); l.userData.noOutline = true; l.visible = false; lines.push(l); }

  // brazos: izquierdo sostiene el escudo, derecho la porra
  const handL = mitten(shIn, mSkin, 0.05, -1, [-0.08, -0.02, -0.04]); handL.rotation.set(0, 0, Math.PI / 2);
  const batonG = grp(body, [0.12, 0.3, 0.24]);
  const handR = mitten(batonG, mSkin, 0.05, 1, [0, 0, 0]);
  const baton = grp(handR, [0, 0, 0]);
  mesh(baton, cyl(0.016, 0.018, 0.3, 12), mBaton, [0, 0.1, 0]);
  mesh(baton, cyl(0.014, 0.014, 0.1, 10), mBaton, [0.05, -0.04, 0], [0, 0, Math.PI / 2]);
  mesh(baton, sph(0.02, 10, 8), mBaton, [0, 0.25, 0]);
  bake(baton, mGold, (g) => { for (const y of [0.04, 0.07, 0.1]) mesh(g, torus(0.018, 0.003, 4, 12), mGold, [0, y, 0], [Math.PI / 2, 0, 0]); }, { noOutline: true });
  const mGlove = toon(0x1a1c22, { rimStrength: 0.4 });
  handL.children.forEach((c) => { c.material = mGlove; }); handR.children.forEach((c) => { c.material = mGlove; });
  const armR = makeArm(body, C.shR, handR, mSleeve, mGlove, { r: 0.04, sleeve: 0.5, cuff: mArmor, cuffAt: 0.72, cuffR: 0.05 });
  const armL = makeArm(body, C.shL, handL, mSleeve, mGlove, { r: 0.04, sleeve: 0.5, cuff: mArmor, cuffAt: 0.72, cuffR: 0.05 });

  finish(root);
  report(root, 'antidisturbios');

  let stage = 0;
  function setDamageStage(n) {
    stage = Math.max(0, Math.min(2, n | 0));
    mShield.map = mShieldTex[stage]; mShield.needsUpdate = true;
    dent.visible = stage >= 1; bandaid.visible = stage >= 2; sweat.visible = stage >= 1;
    helmMesh.rotation.z = stage >= 2 ? 0.16 : 0.05;
  }
  setDamageStage(qp('stage') ? +qp('stage') : 0);

  // ---------- Animación ----------
  const st = actions({ shoot: 0.5, hurt: 0.3, place: 0.42 });
  const T0 = 0.16;
  return {
    root, muzzle, setDamageStage, play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.3 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: firme tras el escudo, golpecitos de porra, mirada de "ni lo intentes" ---
      const tired = stage * 0.5;
      const br = Math.sin(t * (1.8 + tired * 0.8));
      torso.scale.set(1 + br * 0.012, 1 + br * (0.02 + tired * 0.012), 1 + br * 0.012);
      torso.rotation.set(0, 0, -0.03 + br * 0.012 + tired * 0.03);
      body.rotation.z = Math.sin(t * 1.0) * 0.015;
      shield.position.set(0.25, 0.36, -0.01); shield.rotation.set(0, 0.12, Math.sin(t * 1.4) * 0.015);
      shIn.position.set(0, 0, 0); shIn.scale.set(1, 1, 1);
      const tap = Math.max(0, Math.sin(t * 3.2));
      const tapS = Math.pow(tap, 6);
      batonG.position.set(0.12, 0.3 + tapS * 0.03, 0.24); batonG.rotation.set(0.2, 0, -0.5 - tapS * 0.5);
      head.rotation.set(Math.sin(t * 0.6) * 0.03, -0.2 + Math.sin(t * 0.4) * 0.12, 0.03);
      visorPiv.rotation.set(0, 0, 0.0);
      sweat.position.set(0.08, 0.08 - ((t * 0.4) % 1) * 0.08, -0.17);
      let blink = blinkAt(t, seed), lid = 0.3 + stage * 0.14, mo = 0.2 + stage * 0.15, mw = 1.0;
      F.brows.forEach((b) => { b.position.y = b.userData.baseY; b.rotation.z = b.userData.baseRoll; });
      wave.visible = false; lines.forEach((l) => (l.visible = false));

      // --- empujón de escudo ---
      const s = st.get('shoot');
      if (s != null) {
        const push = kf(s, [[0, 0], [T0 - 0.06, -0.07], [T0, -0.08], [T0 + 0.05, 0.2], [T0 + 0.12, 0.15], [0.42, -0.01], [0.5, 0]]);
        shield.position.x += push; shield.position.y += kf(s, [[0, 0], [T0, -0.02], [T0 + 0.05, 0.03], [0.5, 0]]);
        shield.rotation.z += kf(s, [[0, 0], [T0, 0.08], [T0 + 0.05, -0.12], [0.4, 0], [0.5, 0]]);
        const lean = kf(s, [[0, 0], [T0, 0.12], [T0 + 0.05, -0.3], [T0 + 0.14, -0.2], [0.45, 0.02], [0.5, 0]]);
        body.rotation.z += lean * 0.6; torso.rotation.z += lean * 0.4;
        body.position.x += kf(s, [[0, 0], [T0, -0.03], [T0 + 0.05, 0.09], [0.45, 0], [0.5, 0]]);
        const sq = kf(s, [[0, 1], [T0, 0.9], [T0 + 0.05, 1.08], [T0 + 0.15, 0.97], [0.5, 1]]);
        body.scale.set(2 - sq, sq, 2 - sq);
        const sx = kf(s, [[0, 1], [T0 + 0.04, 1], [T0 + 0.06, 0.85], [T0 + 0.12, 1.06], [T0 + 0.2, 1]]);
        shIn.scale.set(sx, 2 - sx, 2 - sx);
        lid = kf(s, [[0, lid], [T0, 0.75], [T0 + 0.03, 0.0], [0.4, 0.1], [0.5, lid]]);
        mo = kf(s, [[0, mo], [T0, 0.1], [T0 + 0.04, 1.5], [0.4, 1.0], [0.5, mo]]);
        mw = kf(s, [[0, 1], [T0 + 0.04, 1.4], [0.5, 1]]);
        F.brows.forEach((b) => { b.position.y += kf(s, [[0, 0], [T0, -0.02], [T0 + 0.05, 0.01], [0.5, 0]]); b.rotation.z += kf(s, [[0, 0], [T0, -0.15], [0.5, 0]]) * (b === F.brows[0] ? 1 : -1); });
        visorPiv.rotation.z = kf(s, [[0, 0], [T0 + 0.04, 0], [T0 + 0.08, -0.25], [T0 + 0.2, 0.05], [0.5, 0]]);
        batonG.rotation.z += kf(s, [[0, 0], [T0, 0.4], [T0 + 0.06, -0.6], [0.5, 0]]);
        if (s > T0 + 0.03 && s < T0 + 0.25) {
          const u = (s - T0 - 0.03) / 0.22;
          wave.visible = true; wave.position.x = -RS + 0.05 + u * 0.22; wave.scale.set(1, 1 + u * 0.4, 1 + u * 0.4); mWave.opacity = 0.65 * (1 - u);
          lines.forEach((l, i) => { l.visible = true; l.position.x = 0.12 + u * 0.25 + (i % 2) * 0.05; l.scale.set(1, 1 - u * 0.6, 1); });
        }
      }
      const r = stdReact(st, body, { blink, mo, mw });
      if (st.get('hurt') != null) { shield.rotation.z += wobble(st.get('hurt'), 50, 9) * 0.05; }
      if (placePose(body, st.get('place'))) r.blink = Math.max(r.blink, st.get('place') < 0.15 ? 0.7 : 0);
      setLid(F, 0, Math.max(lid, r.blink)); setLid(F, 1, Math.max(lid, r.blink));
      F.blink(r.blink * 0.5);
      mouth.set(r.mo, r.mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

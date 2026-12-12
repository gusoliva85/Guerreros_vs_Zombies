// "Bombardeo de Línea" — radioperador flacucho que carga una radio de mochila más grande que él:
// gorra de campaña, auriculares enormes, gafas de aviador en la frente y un auricular con cable en espiral.
// 'fuse' (~1 s): toma aire, grita la orden al micrófono y señala el cielo mientras la antena chisporrotea.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, PAL, paintedTexture, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, makeArm, mitten, legsAndBoots, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, clothTexture,
  fabricTex, smoothLathe, bootTex, laceTex, pouch, rivets,
} from './_comun.js';
import { bake, openMouth, setLid, metalTex, sparkleGeo, SPIN, report } from './_comun2.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const camo = camoTexture(CAMO_OLIVE, 51);
  const mShirt = toon(0xffffff, { map: fabricTex('radioOp', {
    base: '#6a7a3a', seed: 51, seamsU: [0.5], seamsV: [0.2], folds: 20,
    pockets: [{ u: 0.18, v: 0.58, w: 0.075, h: 0.15 }, { u: 0.32, v: 0.58, w: 0.075, h: 0.15 }],
    extra: (g, z) => {
      g.fillStyle = '#e8dcb8'; g.fillRect(z * 0.14, z * 0.24, z * 0.09, z * 0.04);
      g.fillStyle = '#2a2418'; g.font = `bold ${z * 0.026}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('CHISPAS', z * 0.185, z * 0.261, z * 0.085);
      // rayo de transmisiones en la manga/pecho
      g.fillStyle = '#f2c23a'; g.beginPath(); g.moveTo(z * 0.3, z * 0.22); g.lineTo(z * 0.33, z * 0.22); g.lineTo(z * 0.315, z * 0.25); g.lineTo(z * 0.335, z * 0.25); g.lineTo(z * 0.3, z * 0.3); g.lineTo(z * 0.31, z * 0.26); g.lineTo(z * 0.295, z * 0.26); g.fill();
      g.fillStyle = '#2a2418'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(z * 0.25, z * (0.3 + i * 0.13), 5, 0, 7); g.fill(); }
    },
  }) });
  const mSleeve = toon(0xffffff, { map: rep(clothTexture('radioSleeve', '#6a7a3a', 'rgba(0,0,0,0.15)', 4), 1, 1) });
  const mPants = toon(0xffffff, { map: rep(camo, 0.5, 0.6) });
  const mSkin = toon(PAL.skinOld, { rim: 0xffe0c8, rimStrength: 0.32 });
  const mBlush = toon(PAL.blush, { rimStrength: 0 });
  const mBrow = toon(0x8a5a2a);
  const mHair = toon(0xc8903a, { rim: 0xffe0a0, rimStrength: 0.4 });
  const mCap = toon(0xffffff, { map: rep(clothTexture('radioCap', '#5d6b2c', 'rgba(0,0,0,0.15)', 4), 1, 1) });
  const mCapD = toon(0x45521f);
  const mBoot = toon(0xffffff, { map: bootTex('radio', '#4a3328') }); const mSole = toon(PAL.sole);
  const mLace = toon(0xffffff, { map: laceTex('radio', '#3e2a20', '#e0d0a8') });
  const mWeb = toon(0xffffff, { map: rep(clothTexture('webbing', '#7a6a3e', 'rgba(0,0,0,0.25)', 3), 6, 1) });
  const mBrass = toon(PAL.brass, { rimStrength: 0.55 });
  const mPhones = toon(0x2a2a32, { rim: 0xa8b8ff, rimStrength: 0.5 });
  const mCushion = toon(0x6a4a3a);
  const mLensG = toon(0x2a5a7a, { emissive: 0x0a1a2a, rim: 0xbfefff, rimStrength: 1.0 });
  const mLeather = toon(0x7b4a2a);
  const radioTex = paintedTexture('radioFace', 512, (g, s) => {
    g.fillStyle = '#56632a'; g.fillRect(0, 0, s, s);
    const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, 'rgba(255,255,230,0.15)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)'); g.fillStyle = gr; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 6; g.strokeRect(14, 14, s - 28, s - 28);
    // rejilla del altavoz
    g.fillStyle = '#1e2018'; for (let y = 0; y < 6; y++) for (let x = 0; x < 9; x++) { g.beginPath(); g.arc(s * 0.18 + x * s * 0.032, s * 0.62 + y * s * 0.045, s * 0.011, 0, 7); g.fill(); }
    // estarcido
    g.fillStyle = '#f4efe0'; g.font = `900 ${s * 0.07}px Arial Black, Arial`; g.textAlign = 'left';
    g.fillText('RADIO-BOMBA', s * 0.1, s * 0.16); g.font = `bold ${s * 0.05}px Arial`; g.fillText('MOD. 3000 · ¡NO TOCAR!', s * 0.1, s * 0.23);
    // escala de frecuencias
    g.fillStyle = '#e8e0c0'; g.fillRect(s * 0.55, s * 0.32, s * 0.34, s * 0.12);
    g.strokeStyle = '#222'; g.lineWidth = 2; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(s * (0.57 + i * 0.027), s * 0.33); g.lineTo(s * (0.57 + i * 0.027), s * (i % 3 ? 0.36 : 0.38)); g.stroke(); }
    g.fillStyle = '#d4202a'; g.fillRect(s * 0.7, s * 0.32, 4, s * 0.12);
    // pegatinas: bomba sonriente y calavera tachada
    g.fillStyle = '#20141a'; g.beginPath(); g.arc(s * 0.8, s * 0.72, s * 0.07, 0, 7); g.fill();
    g.fillStyle = '#f2c23a'; g.fillRect(s * 0.79, s * 0.62, s * 0.02, s * 0.04);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(s * 0.78, s * 0.71, 5, 0, 7); g.arc(s * 0.82, s * 0.71, 5, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(s * 0.8, s * 0.735, 10, 0.2, Math.PI - 0.2); g.stroke();
    for (const [x, y] of [[0.06, 0.06], [0.94, 0.06], [0.06, 0.94], [0.94, 0.94]]) { g.fillStyle = '#b8c0d0'; g.beginPath(); g.arc(x * s, y * s, 9, 0, 7); g.fill(); }
  });
  const mRadioF = toon(0xffffff, { map: radioTex, rimStrength: 0.3 });
  const mRadio = toon(0xffffff, { map: metalTex('radioBox', '#56632a'), rimStrength: 0.3 });
  const mRadioD = toon(0x2e3420);
  const mKnob = toon(0x1e1e24, { rimStrength: 0.4 });
  const mMetal = toon(0x8a94a6, { rimStrength: 0.5 });
  const mScreen = glow(0x7dff6a, 1.6);
  const mLedR = glow(0xff4030, 2.5), mLedG = glow(0x6aff6a, 2.5);
  const mCord = toon(0x1e1e24);
  const mSpark = glow(0xfff2a0, 3.5, { transparent: true, additive: true, depthWrite: false });
  const mWave = glow(0x9fe8ff, 2.2, { transparent: true, additive: true, depthWrite: false });

  // ---------- Piernas ----------
  legsAndBoots(body, { legMat: mPants, bootMat: mBoot, soleMat: mSole, laceMat: mLace, hipY: 0.15, gap: 0.072, legR: 0.048 });

  // ---------- Torso ----------
  const torso = grp(body, [0, 0.12, 0]);
  mesh(torso, smoothLathe([[0, 0], [0.1, 0.0], [0.132, 0.035], [0.14, 0.1], [0.134, 0.165], [0.11, 0.22], [0.066, 0.258], [0, 0.266]]), mShirt, [0, 0, 0], [0, 0, 0], [1, 1, 1.05]);
  mesh(torso, torus(0.138, 0.02, 8, 32), mWeb, [0, 0.045, 0], [Math.PI / 2, 0, 0], [1, 1.05, 1]);
  mesh(torso, roundedBox(0.02, 0.05, 0.064, 0.01, 2), mBrass, [0.146, 0.045, 0]);
  // tirantes de la mochila con hebillas
  for (const sz of [-1, 1]) mesh(torso, tube([[-0.1, 0.06, sz * 0.08], [0.1, 0.07, sz * 0.085], [0.135, 0.15, sz * 0.085], [0.08, 0.245, sz * 0.085], [-0.06, 0.25, sz * 0.08]], 0.015, 22, 5), mWeb);
  bake(torso, mBrass, (g) => { for (const sz of [-1, 1]) mesh(g, roundedBox(0.012, 0.03, 0.036, 0.005, 1), mBrass, [0.137, 0.14, sz * 0.085]); }, { outline: 0.004 });
  pouch(torso, mCapD, mCap, [0.1, 0.04, -0.11], [0, 0.75, 0], 0.05, 0.05, 0.03, mBrass);
  for (const sz of [-1, 1]) mesh(torso, roundedBox(0.06, 0.012, 0.05, 0.006, 1), mShirt, [0.06, 0.25, sz * 0.045], [0, sz * 0.5, sz * -0.4]).userData.outlineThickness = 0.005;

  // ---------- Radio de mochila gigante ----------
  const radio = grp(torso, [-0.25, 0.24, 0]);
  radio.scale.set(1.15, 1.25, 1.12);
  const radioIn = grp(radio);
  mesh(radioIn, roundedBox(0.2, 0.36, 0.32, 0.03, 3), [mRadio, mRadio, mRadio, mRadio, mRadioF, mRadio]);
  mesh(radioIn, roundedBox(0.21, 0.04, 0.33, 0.012, 1), mRadioD, [0, 0.12, 0]);
  mesh(radioIn, roundedBox(0.21, 0.04, 0.33, 0.012, 1), mRadioD, [0, -0.15, 0]);
  // perillas, interruptores y pantalla en la cara lateral (lado cámara +Z)
  const knobs = [];
  for (const [x, y, r] of [[-0.05, 0.05, 0.025], [0.045, 0.05, 0.02]]) {
    const k = grp(radioIn, [x, y, 0.165]);
    mesh(k, cyl(r, r * 1.1, 0.025, 14), mKnob, [0, 0, 0.01], [Math.PI / 2, 0, 0]);
    mesh(k, roundedBox(0.004, r * 1.6, 0.006, 0.002, 1), mMetal, [0, r * 0.3, 0.024]).userData.noOutline = true;
    knobs.push(k);
  }
  bake(radioIn, mMetal, (g) => {
    for (let i = 0; i < 3; i++) { mesh(g, cyl(0.004, 0.004, 0.03, 6), mMetal, [-0.06 + i * 0.03, -0.11, 0.172], [Math.PI / 2 - 0.4, 0, 0]); mesh(g, sph(0.008, 8, 6), mMetal, [-0.06 + i * 0.03, -0.105, 0.186]); }
  }, { outline: 0.004 });
  const screen = mesh(radioIn, roundedBox(0.07, 0.04, 0.006, 0.006, 1), mScreen, [0.0, -0.035, 0.162]);
  const ledR = mesh(radioIn, sph(0.01, 8, 6), mLedR, [0.07, -0.08, 0.163]);
  const ledG = mesh(radioIn, sph(0.01, 8, 6), mLedG, [0.07, -0.1, 0.163]);
  // manivela de dinamo y caja de baterías
  const crank = grp(radioIn, [-0.1, -0.05, 0.1]);
  mesh(crank, cyl(0.012, 0.012, 0.04, 8), mMetal, [-0.02, 0, 0], [0, 0, Math.PI / 2]);
  mesh(crank, roundedBox(0.012, 0.06, 0.012, 0.004, 1), mMetal, [-0.04, -0.025, 0]);
  mesh(crank, cyl(0.01, 0.01, 0.03, 8), mKnob, [-0.05, -0.055, 0], [0, 0, Math.PI / 2]);
  mesh(radioIn, roundedBox(0.12, 0.08, 0.26, 0.02, 2), mRadioD, [-0.03, -0.22, 0]);
  // antena segmentada (cada tramo un grupo para que se doble como un látigo)
  const ant = [];
  let parent = radioIn; const base = grp(radioIn, [-0.05, 0.18, -0.1]);
  mesh(base, cyl(0.018, 0.022, 0.03, 10), mKnob, [0, 0.015, 0]);
  parent = base;
  for (let i = 0; i < 5; i++) {
    const seg = grp(parent, [0, i ? 0.095 : 0.03, 0]);
    mesh(seg, cyl(0.007 - i * 0.0009, 0.008 - i * 0.0009, 0.1, 6), mMetal, [0, 0.05, 0]);
    ant.push(seg); parent = seg;
  }
  const tip = grp(parent, [0, 0.1, 0]);
  mesh(tip, sph(0.018, 12, 8), toon(0xe0302a, { rimStrength: 0.5 }));
  const muzzle = new THREE.Object3D(); tip.add(muzzle);
  const sparks = grp(tip);
  const spk = [];
  for (let i = 0; i < 3; i++) { const sp = mesh(sparks, sparkleGeo(0.06), mSpark, [0, 0, 0], [0, 0, i]); spk.push(sp); }
  const waves = [];
  for (let i = 0; i < 2; i++) { const w = mesh(tip, torus(0.05, 0.006, 6, 24), mWave, [0, 0, 0], [Math.PI / 2, 0, 0]); waves.push(w); }
  sparks.visible = false; waves.forEach((w) => (w.visible = false));

  // ---------- Cabeza ----------
  const neck = grp(torso, [0.01, 0.262, 0]);
  const head = grp(neck, [0, 0.17, 0]);
  const R = 0.19;
  mesh(head, sph(R, 32, 24), mSkin, [0, 0, 0], [0, 0, 0], [1, 0.98, 1]);
  const F = buildFace(head, mSkin, {
    R, eyeSize: 0.064, eyeGap: 0.076, eyeY: -0.02, eyeOut: 0.004, pupil: 0.7, iris: 0x3a6a9a,
    lidMat: mSkin, lid: 0.5,
    browMat: mBrow, browY: 0.27, browX: 0.4, browLen: 0.055, browThick: 0.014, browTilt: -0.2,
    noseR: 0.05, noseY: -0.2, blushMat: mBlush, blushY: -0.2, earR: 0.055,
    mouth: null,
  });
  const mouth = openMouth(F, { x: 0, y: -0.48, w: 0.07, h: 0.05, open: 0.4, fangs: false });
  // pecas de la nariz y bigotito incipiente
  bake(F.face, mBrow, (g) => { for (let i = 0; i < 5; i++) F.place(mesh(g, sph(0.007, 6, 5), mBrow), (i - 2) * 0.06, -0.36 + Math.abs(i - 2) * 0.01, -0.002).scale.set(1.3, 0.7, 0.3); }, { noOutline: true });
  // flequillo rubio
  bake(head, mHair, (g) => { for (const [z, a] of [[0.08, -0.4], [0.02, -0.1], [-0.05, 0.2]]) mesh(g, lumpy(sph(0.045, 12, 10), 0.1, 40), mHair, [R * 0.7, 0.08, z], [a, 0, -0.8], [0.45, 1, 0.8]); }, { outline: 0.007 });
  // gorra de campaña
  const cap = grp(head, [0, 0.07, 0], [0, 0, 0.05]);
  mesh(cap, new THREE.SphereGeometry(0.205, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mCap, [0, 0.01, 0], [0, 0, 0], [1.02, 0.62, 1.0]);
  mesh(cap, new THREE.CylinderGeometry(0.22, 0.22, 0.012, 28, 1, false, -Math.PI * 0.35, Math.PI * 0.7), mCapD, [0.05, 0.005, 0], [0, 0, 0.12]);
  // gafas de aviador en la frente de la gorra
  const gog = grp(cap, [0.16, 0.1, 0], [0, 0, -0.75]);
  bake(gog, mBrass, (g) => { for (const sz of [-1, 1]) mesh(g, torus(0.034, 0.008, 6, 18), mBrass, [0, 0, sz * 0.042], [0, Math.PI / 2, 0]); mesh(g, roundedBox(0.012, 0.012, 0.03, 0.004, 1), mBrass, [0, 0, 0]); });
  bake(gog, mLensG, (g) => { for (const sz of [-1, 1]) mesh(g, sph(0.033, 14, 10), mLensG, [0.002, 0, sz * 0.042], [0, 0, 0], [0.4, 1, 1]); }, { noOutline: true });
  mesh(cap, torus(0.205, 0.009, 6, 30), mLeather, [0, 0.02, 0], [Math.PI / 2, 0, 0]);
  // auriculares enormes
  const phones = grp(head, [-0.01, 0.0, 0]);
  mesh(phones, torus(0.215, 0.014, 6, 30, Math.PI), mPhones, [0, 0.02, 0], [0, Math.PI / 2, 0]);
  const cups = [];
  for (const sz of [-1, 1]) {
    const c = grp(phones, [0, 0, sz * 0.205]);
    mesh(c, cyl(0.07, 0.075, 0.05, 20), mPhones, [0, 0, 0], [Math.PI / 2, 0, 0]);
    mesh(c, torus(0.055, 0.02, 8, 18), mCushion, [0, 0, -sz * 0.03], [0, 0, 0]);
    cups.push(c);
  }
  mesh(cups[1], cyl(0.035, 0.035, 0.012, 14), mMetal, [0, 0, 0.03], [Math.PI / 2, 0, 0]).userData.noOutline = true;
  // micrófono de pértiga
  mesh(phones, tube([[0.0, -0.03, 0.22], [0.09, -0.13, 0.2], [0.17, -0.17, 0.12]], 0.006, 12, 5), mPhones);
  mesh(phones, sph(0.02, 10, 8), mKnob, [0.175, -0.172, 0.115], [0, 0, 0], [1.3, 1, 1]);

  // ---------- Auricular de mano y cable en espiral ----------
  const handset = grp(torso, [0.12, 0.24, 0.12]);
  mesh(handset, roundedBox(0.03, 0.13, 0.035, 0.012, 2), mKnob, [0, 0, 0]);
  mesh(handset, cyl(0.025, 0.022, 0.025, 12), mKnob, [0.0, 0.07, 0], [0, 0, 0]);
  mesh(handset, cyl(0.025, 0.022, 0.025, 12), mKnob, [0.0, -0.07, 0], [0, 0, 0]);
  const ptt = mesh(handset, roundedBox(0.012, 0.03, 0.02, 0.004, 1), toon(0xe0302a), [0.018, 0.0, 0]);
  const coilPts = [];
  for (let i = 0; i <= 80; i++) { const u = i / 80; coilPts.push(new THREE.Vector3(-0.1 - u * 0.12 + Math.cos(u * 60) * 0.012, 0.08 - u * 0.12 + Math.sin(u * 60) * 0.012, 0.05 + u * 0.03)); }
  mesh(torso, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 160, 0.004, 4), mCord).userData.outlineThickness = 0.003;

  // ---------- Manos y brazos ----------
  const handR = mitten(handset, mSkin, 0.046, 1, [-0.01, -0.01, 0.025]);
  handR.rotation.set(0, 0, Math.PI / 2);
  const handLp = grp(torso, [0.12, 0.08, -0.13]);
  const handL = mitten(handLp, mSkin, 0.046, -1, [0, 0, 0]);
  const finger = mesh(handL, capsule(0.012, 0.045, 4, 8), mSkin, [0.045, 0.02, 0], [0, 0, -Math.PI / 2 + 0.2]);
  finger.userData.outlineThickness = 0.005;
  const shR = new THREE.Object3D(); shR.position.set(0.01, 0.21, 0.12); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0.01, 0.21, -0.12); torso.add(shL);
  const mCuff = toon(0x4a5426);
  const armR = makeArm(body, shR, handR, mSleeve, mSkin, { r: 0.033, sleeve: 0.6, cuff: mCuff, cuffAt: 0.58, cuffR: 0.04 });
  const armL = makeArm(body, shL, handL, mSleeve, mSkin, { r: 0.033, sleeve: 0.6, cuff: mCuff, cuffAt: 0.58, cuffR: 0.04 });

  finish(root);
  report(root, 'bombardeo');

  // ---------- Animación ----------
  const st = actions({ fuse: 1.0, shoot: 0.4, hurt: 0.3, place: 0.42 });
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const P = { setMouth: V(0.16, 0.36, 0.1), setLow: V(0.15, 0.13, 0.13), lKnob: V(-0.06, 0.18, 0.2), lHip: V(0.11, 0.06, -0.14), lSky: V(0.24, 0.6, -0.1), lEar: V(0.0, 0.42, -0.2) };
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.35 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: escucha atento, responde por el auricular ("¿me copian?"), gira perillas; la antena se mece ---
      const cyc = (t % 5.2) / 5.2;
      const talk = kf(cyc, [[0, 0], [0.45, 0], [0.5, 1], [0.85, 1], [0.9, 0]]);
      const br = Math.sin(t * 2.6);
      torso.scale.set(1 + br * 0.012, 1 + br * 0.02, 1 + br * 0.012);
      torso.rotation.set(Math.sin(t * 1.2) * 0.025, 0, -0.08 + br * 0.015 + talk * 0.05);
      radio.rotation.set(0, 0, 0.05 + Math.sin(t * 2.6 + 0.6) * 0.02);
      handset.position.lerpVectors(P.setLow, P.setMouth, talk);
      handset.rotation.set(-talk * 0.3, 0, -0.2 + talk * 0.5);
      const ear = kf(cyc, [[0, 0], [0.08, 1], [0.38, 1], [0.44, 0]]);
      handLp.position.copy(P.lHip).lerp(P.lKnob, kf(cyc, [[0.86, 0], [0.92, 1], [1, 0]])).lerp(P.lEar, ear);
      handL.rotation.set(0, 0, ear * 1.2);
      finger.scale.setScalar(0.001);
      knobs[0].rotation.z = Math.sin(t * 0.8) * 2;
      head.rotation.set(Math.sin(t * 0.7) * 0.04 - ear * 0.12, -0.3 + Math.sin(t * 0.5) * 0.08, 0.05 + ear * 0.1);
      cups[0].scale.setScalar(1);
      const sway = Math.sin(t * 1.9);
      ant.forEach((a, i) => { a.rotation.set(sway * 0.05 + Math.sin(t * 2.6 + i * 0.5) * 0.03, 0, -0.05 - sway * 0.03 * (i + 1) / 2); });
      const yak = talk * Math.max(0, Math.sin(t * 16) * Math.sin(t * 5.3));
      let mo = 0.35 + yak * 0.9, mw = 1, lid = 0.32 - ear * 0.15;
      let blink = blinkAt(t, seed);
      F.brows.forEach((b) => { b.position.y = b.userData.baseY + ear * 0.012; b.rotation.z = b.userData.baseRoll; });
      screen.scale.set(1, 0.7 + Math.abs(Math.sin(t * 9)) * 0.3 * (talk + 0.3), 1);
      ledR.visible = Math.sin(t * 6) > 0; ledG.visible = !ledR.visible || talk > 0.5;
      sparks.visible = false; waves.forEach((w) => (w.visible = false));

      // --- 'fuse': inspira, grita la orden y señala el cielo; la antena chisporrotea y emite ondas ---
      const f = st.get('fuse');
      if (f != null) {
        const inhale = kf(f, [[0, 0], [0.18, 1], [0.24, 0]]);
        const yell = kf(f, [[0, 0], [0.18, 0], [0.25, 1], [0.92, 1], [1, 0.6]]);
        handset.position.lerpVectors(P.setLow, P.setMouth, Math.max(inhale, yell));
        handset.rotation.set(-0.3, 0, 0.3);
        torso.rotation.z += -inhale * 0.15 + yell * 0.22;
        torso.scale.multiplyScalar(1 + inhale * 0.05);
        body.position.x += yell * 0.02;
        const point = kf(f, [[0, 0], [0.2, 0], [0.3, 1.1], [0.36, 1], [1, 1]]);
        handLp.position.lerpVectors(P.lHip, P.lSky, point);
        handL.rotation.set(0, 0, point * 1.9);
        finger.scale.setScalar(Math.max(0.001, point));
        head.rotation.set(Math.sin(f * 60) * 0.04 * yell, -0.15, -inhale * 0.15 + yell * 0.22);
        mo = 0.3 + yell * (1.7 + Math.sin(f * 40) * 0.15) - inhale * 0.2; mw = 1 + yell * 0.25 - inhale * 0.3;
        lid = 0.3 - yell * 0.4 + inhale * 0.3; blink = 0;
        F.brows.forEach((b) => { b.position.y += yell * 0.03; b.rotation.z += yell * 0.25 * Math.sign(b.userData.baseRoll || 1); });
        cups[0].scale.setScalar(1 + yell * Math.abs(Math.sin(f * 30)) * 0.08);
        ant.forEach((a, i) => { a.rotation.z += Math.sin(f * 50 + i) * 0.06 * yell; a.rotation.x += Math.sin(f * 37 + i * 2) * 0.05 * yell; });
        if (f > 0.25) {
          sparks.visible = true;
          spk.forEach((sp, i) => { const k = (f * 7 + i / 3) % 1; sp.scale.setScalar(0.3 + Math.sin(k * Math.PI) * 1.0); sp.rotation.z = f * 20 + i * 2; });
          waves.forEach((w, i) => { const k = (f * 2.6 + i * 0.5) % 1; w.visible = true; w.scale.setScalar(0.5 + k * 3.2); mWave.opacity = 0.9; });
        }
        ledR.visible = true; ledG.visible = true;
        screen.scale.y = 1;
      }
      const s = st.get('shoot');
      if (s != null) { mo = Math.max(mo, kf(s, [[0, 0.3], [0.1, 1.5], [0.4, 0.4]])); }
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.16], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]]));
        mo = 1.3; mw = 1.2;
        ant.forEach((a, i) => { a.rotation.z += wobble(h, 40, 6) * 0.15; });
      }
      if (placePose(body, st.get('place'))) blink = Math.max(blink, st.get('place') < 0.15 ? 0.7 : 0);
      setLid(F, 0, Math.max(lid, blink)); setLid(F, 1, Math.max(lid, blink));
      F.blink(blink * 0.5);
      mouth.set(mo, mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

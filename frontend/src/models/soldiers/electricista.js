// "Electricista Chispa" — técnico de transmisiones con casco amarillo con lámpara, pelo chamuscado de punta,
// mono con franjas de peligro, guantes de goma y una bobina Tesla de mochila con toroide cromado.
// Pequeños arcos le recorren la bobina en reposo; 'shoot' = descarga: gran arco desde el toroide (muzzle),
// el electricista se electrocuta un poco (pelo erizado, ojos como platos, humito).
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, makeArm, mitten,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, clothTexture, fabricTex, rivets,
} from './_comun.js';
import { bake, chibi, stdReact, openMouth, setLid, metalTex, sparkleGeo, rng, SPIN, report } from './_comun2.js';

function zigzag(a, b, n, amp, seed) {
  const r = rng(seed), pts = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, p = new THREE.Vector3().lerpVectors(a, b, u);
    if (i > 0 && i < n) p.add(new THREE.Vector3((r() - 0.5) * amp, (r() - 0.5) * amp, (r() - 0.5) * amp));
    pts.push(p);
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.0), n * 4, 0.006, 4);
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const mSuit = toon(0xffffff, { map: fabricTex('electricista', {
    base: '#c89a2a', seed: 101, seamsU: [0.5], seamsV: [0.2], folds: 20,
    pockets: [{ u: 0.18, v: 0.6, w: 0.08, h: 0.14 }],
    extra: (g, z) => {
      for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#1c1a1e' : '#f2c418'; g.fillRect(i * z / 14, z * 0.84, z / 14, z * 0.06); }
      // parche de rayo
      g.fillStyle = '#1c1a1e'; g.beginPath(); g.arc(z * 0.32, z * 0.36, z * 0.045, 0, 7); g.fill();
      g.fillStyle = '#f2e040'; g.beginPath(); g.moveTo(z * 0.325, z * 0.325); g.lineTo(z * 0.305, z * 0.365); g.lineTo(z * 0.322, z * 0.365); g.lineTo(z * 0.31, z * 0.395); g.lineTo(z * 0.34, z * 0.35); g.lineTo(z * 0.323, z * 0.35); g.fill();
      g.fillStyle = '#e8dcb8'; g.fillRect(z * 0.13, z * 0.24, z * 0.09, z * 0.04);
      g.fillStyle = '#2a2418'; g.font = `bold ${z * 0.026}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('CHISPA', z * 0.175, z * 0.261, z * 0.085);
      g.filter = 'blur(4px)'; g.fillStyle = 'rgba(30,20,10,0.4)'; g.beginPath(); g.arc(z * 0.7, z * 0.3, 20, 0, 7); g.fill(); g.filter = 'none';
    },
  }) });
  const mSleeve = toon(0xffffff, { map: rep(clothTexture('elecSleeve', '#c89a2a', 'rgba(0,0,0,0.15)', 4), 1, 1) });
  const mPants = toon(0xffffff, { map: rep(clothTexture('elecPants', '#b08824', 'rgba(0,0,0,0.15)', 4), 1, 1) });
  const mSkin = toon(PAL.skinLight, { rim: 0xffe0c8, rimStrength: 0.32 });
  const mBlush = toon(PAL.blush, { rimStrength: 0 });
  const mHair = toon(0x3a2a24, { rim: 0xffd080, rimStrength: 0.5 });
  const mBrow = toon(0x2a1a14);
  const mSoot = toon(0x2a2420, { rimStrength: 0 });
  const mHelmet = toon(0xffffff, { map: paintedTexture('elecHelm', 256, (g, s) => {
    g.fillStyle = '#f2c418'; g.fillRect(0, 0, s, s);
    const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, 'rgba(255,255,230,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0.2)'); g.fillStyle = gr; g.fillRect(0, 0, s, s);
    g.fillStyle = '#1c1a1e'; g.font = `900 ${s * 0.12}px Arial Black`; g.textAlign = 'center'; g.fillText('⚡ 10 kV', s * 0.25, s * 0.68); g.fillText('⚡ 10 kV', s * 0.75, s * 0.68);
    g.fillStyle = 'rgba(40,30,20,0.4)'; for (let i = 0; i < 8; i++) g.fillRect((i * 67) % s, (i * 41) % s * 0.5 + s * 0.2, 12, 4);
  }), rimStrength: 0.45 });
  const mHelmetD = toon(0xc89a10);
  const mLampGlow = glow(0xfff2b0, 2.6);
  const mGlove = toon(0xe8602a, { rim: 0xffd0a0, rimStrength: 0.4 });
  const mBox = toon(0xffffff, { map: metalTex('teslaBox', '#4a5262', { paint: (g, s) => {
    g.fillStyle = '#f2c418'; g.beginPath(); g.moveTo(s * 0.5, s * 0.15); g.lineTo(s * 0.85, s * 0.75); g.lineTo(s * 0.15, s * 0.75); g.fill();
    g.fillStyle = '#1c1a1e'; g.font = `900 ${s * 0.3}px Arial Black`; g.textAlign = 'center'; g.fillText('⚡', s * 0.5, s * 0.68);
  } }), rimStrength: 0.45 });
  const mCoil = toon(0xffffff, { map: paintedTexture('teslaCoil', 128, (g, s) => {
    g.fillStyle = '#b8642a'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 4) { g.fillStyle = y % 8 ? '#e08a3a' : '#8a4418'; g.fillRect(0, y, s, 2); }
  }, { repeat: true }), rim: 0xffc890, rimStrength: 0.55 });
  const mChrome = toon(0xd8e0ec, { rim: 0xffffff, rimStrength: 0.8 });
  const mCable = toon(0x1e1e24, { rimStrength: 0.3 });
  const mCableR = toon(0xd4302a, { rimStrength: 0.3 });
  const mArc = glow(0xa8e8ff, 3.2, { transparent: true, additive: true, depthWrite: false });
  const mArcCore = glow(0xffffff, 4, { transparent: true, additive: true, depthWrite: false });
  const mLed = glow(0x6aff6a, 2.2), mLedR = glow(0xff4030, 2.4);
  const mSmoke = toon(0x6a6460, { transparent: true, opacity: 0.7, rimStrength: 0.1 });

  const C = chibi(body, { shirt: mSuit, skin: mSkin, pants: mPants, R: 0.19,
    face: { eyeSize: 0.068, eyeGap: 0.08, eyeY: -0.07, pupil: 0.88, iris: 0x2a6a9a, browMat: mBrow, browY: 0.2, browX: 0.42, browLen: 0.05, browThick: 0.014, browTilt: -0.3, noseR: 0.032, noseY: -0.25, blushMat: mBlush, blushY: -0.22 } });
  const { torso, head, F } = C;
  mesh(torso, torus(0.15, 0.02, 8, 32), mCable, [0, 0.045, 0], [Math.PI / 2, 0, 0], [1, 1.05, 1]);
  // cinturón de herramientas: alicates y destornillador
  const tools = grp(torso, [0.06, 0.03, 0.14], [0, -0.4, 0]);
  mesh(tools, roundedBox(0.05, 0.06, 0.03, 0.01, 1), toon(0x6a4a2a));
  bake(tools, mCableR, (g) => { mesh(g, capsule(0.008, 0.05, 3, 6), mCableR, [-0.01, 0.05, 0.0], [0, 0, 0.2]); mesh(g, capsule(0.008, 0.05, 3, 6), mCableR, [0.01, 0.05, 0.0], [0, 0, -0.2]); }, { outline: 0.004 });
  mesh(tools, cyl(0.006, 0.006, 0.06, 6), mChrome, [0.02, 0.06, 0.012], [0, 0, -0.3]);
  // hollín en la cara + pelo chamuscado de punta (grupo que se eriza)
  bake(F.face, mSoot, (g) => { F.place(mesh(g, sph(0.03, 10, 8), mSoot), 0.48, -0.1, -0.008).scale.set(1.4, 0.7, 0.3); F.place(mesh(g, sph(0.022, 8, 6), mSoot), -0.35, -0.28, -0.006).scale.set(1.3, 0.6, 0.3); F.place(mesh(g, sph(0.018, 8, 6), mSoot), 0.1, 0.05, -0.006).scale.set(1.5, 0.5, 0.3); }, { noOutline: true });
  const mouth = openMouth(F, { x: -0.02, y: -0.45, w: 0.06, h: 0.035, open: 0.6, roll: 0.1 });
  const hair = grp(head, [0, 0, 0]);
  bake(hair, mHair, (g) => {
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.25 + i * 0.19); mesh(g, new THREE.ConeGeometry(0.03, 0.09, 6), mHair, [-Math.cos(a) * 0.17 + 0.02, 0.06 + (i % 2) * 0.01, Math.sin(a) * 0.19], [Math.sin(a) * 0.9, 0, Math.cos(a) * 0.9]); }
  }, { outline: 0.006 });
  // casco con lámpara
  const helmet = grp(head, [-0.005, 0.09, 0], [0, 0, 0.06]);
  mesh(helmet, lathe([[0.225, 0.0], [0.215, 0.06], [0.17, 0.14], [0.09, 0.19], [0.0, 0.2]], 30), mHelmet);
  mesh(helmet, lathe([[0.22, -0.02], [0.29, -0.022], [0.28, -0.012], [0.225, 0.0]], 30), mHelmetD, [0.02, 0, 0], [0, 0, 0], [1.08, 1, 1]);
  mesh(helmet, roundedBox(0.3, 0.03, 0.04, 0.012, 2), mHelmetD, [0, 0.19, 0], [0, 0, 0], [1, 1, 1]);
  const lamp = grp(helmet, [0.2, 0.08, 0], [0, 0, -0.35]);
  mesh(lamp, cyl(0.035, 0.03, 0.05, 16), toon(0x2a2a32, { rimStrength: 0.5 }), [0, 0, 0], [0, 0, Math.PI / 2]);
  const lampL = mesh(lamp, cyl(0.03, 0.03, 0.006, 16), mLampGlow, [0.027, 0, 0], [0, 0, Math.PI / 2]);

  // ---------- Bobina Tesla de mochila ----------
  const pack = grp(torso, [-0.2, 0.08, 0]);
  mesh(pack, roundedBox(0.14, 0.2, 0.2, 0.025, 2), mBox, [0, 0.05, 0]);
  bake(pack, mChrome, (g) => { for (const sz of [-1, 1]) mesh(g, roundedBox(0.15, 0.012, 0.02, 0.004, 1), mChrome, [0, 0.12, sz * 0.07]); rivets(g, mChrome, [[0.071, 0.13, 0.08], [0.071, 0.13, -0.08], [0.071, -0.03, 0.08], [0.071, -0.03, -0.08]], 0.008); }, { outline: 0.004 });
  const gauge = grp(pack, [0.0, 0.05, 0.102]);
  mesh(gauge, cyl(0.035, 0.035, 0.012, 18), toon(0xf2ece0), [0, 0, 0], [Math.PI / 2, 0, 0]);
  const needle = mesh(gauge, roundedBox(0.004, 0.03, 0.004, 0.001, 1), toon(0xd4202a), [0, 0.012, 0.008]); needle.userData.noOutline = true;
  const leds = [mesh(pack, sph(0.009, 8, 6), mLed, [0.05, -0.02, 0.102]), mesh(pack, sph(0.009, 8, 6), mLedR, [0.05, -0.045, 0.102])];
  const coil = grp(pack, [0.0, 0.15, 0.1], [0.3, 0, -0.1]);
  mesh(coil, cyl(0.04, 0.05, 0.4, 18), mCoil, [0, 0.2, 0]);
  mesh(coil, cyl(0.05, 0.05, 0.02, 18), mBox, [0, 0.0, 0]);
  const toroid = grp(coil, [0, 0.44, 0]);
  mesh(toroid, torus(0.085, 0.04, 12, 28), mChrome, [0, 0, 0], [Math.PI / 2, 0, 0]);
  mesh(toroid, sph(0.04, 14, 10), mChrome, [0, 0.01, 0]);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.06, 0.03, 0); toroid.add(muzzle);
  // arcos pequeños (3 variantes que parpadean) y gran descarga
  const small = [];
  for (let i = 0; i < 3; i++) { const a = i * 2.1; const m = mesh(toroid, zigzag(new THREE.Vector3(Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1), new THREE.Vector3(Math.cos(a + 1.2) * 0.13, 0.08, Math.sin(a + 1.2) * 0.13), 5, 0.05, i + 3), mArc); m.visible = false; small.push(m); }
  const big = [];
  for (let i = 0; i < 3; i++) { const m = mesh(toroid, zigzag(new THREE.Vector3(0.06, 0.02, 0), new THREE.Vector3(0.55, 0.12 - i * 0.05, (i - 1) * 0.08), 8, 0.12, i + 11), mArcCore); m.visible = false; big.push(m); }
  const glowBall = mesh(toroid, sph(0.07, 14, 10), mArc, [0, 0.02, 0]); glowBall.visible = false;
  const star = mesh(toroid, sparkleGeo(0.18), mArcCore, [0.04, 0.03, 0.05]); star.visible = false;
  // cables de los guantes
  mesh(torso, tube([[-0.14, 0.1, 0.09], [-0.05, 0.02, 0.17], [0.08, 0.04, 0.18], [0.18, 0.1, 0.14]], 0.009, 20, 5), mCableR).userData.outlineThickness = 0.004;
  mesh(torso, tube([[-0.14, 0.1, -0.09], [-0.05, 0.02, -0.17], [0.08, 0.05, -0.18], [0.16, 0.12, -0.14]], 0.009, 20, 5), mCable).userData.outlineThickness = 0.004;
  const smoke = [];
  for (let i = 0; i < 3; i++) { const p = mesh(head, lumpy(sph(0.04, 12, 8), 0.2, 60, i), mSmoke.clone()); p.userData.noOutline = true; p.visible = false; smoke.push(p); }

  // manos: guantes de goma; la derecha apunta hacia delante
  const handRp = grp(torso, [0.2, 0.13, 0.13]);
  const handR = mitten(handRp, mGlove, 0.05, 1, [0, 0, 0], { mitt: true });
  const handLp = grp(torso, [0.16, 0.08, -0.14]);
  const handL = mitten(handLp, mGlove, 0.05, -1, [0, 0, 0], { mitt: true });
  const armR = makeArm(body, C.shR, handR, mSleeve, mGlove, { r: 0.035, sleeve: 0.62, cuff: mGlove, cuffAt: 0.68, cuffR: 0.046 });
  const armL = makeArm(body, C.shL, handL, mSleeve, mGlove, { r: 0.035, sleeve: 0.62, cuff: mGlove, cuffAt: 0.68, cuffR: 0.046 });

  finish(root);
  report(root, 'electricista');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.5, hurt: 0.3, place: 0.42 });
  const T0 = 0.14;
  return {
    root, muzzle, play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.35 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: inquieto, chispitas que recorren el toroide y un respingo cada tanto ---
      const br = Math.sin(t * 2.6);
      torso.scale.set(1 + br * 0.012, 1 + br * 0.02, 1 + br * 0.012);
      const zap = Math.pow(Math.max(0, Math.sin(t * 0.9)), 30);
      torso.rotation.set(Math.sin(t * 40) * 0.02 * zap, 0, -0.04 + br * 0.015);
      head.rotation.set(Math.sin(t * 0.8) * 0.04, -0.25 + Math.sin(t * 0.5) * 0.1, 0.05);
      handRp.position.set(0.2, 0.13, 0.13); handRp.rotation.set(0, 0, 0);
      handLp.position.set(0.16, 0.08 + Math.sin(t * 3) * 0.01, -0.14);
      hair.scale.set(1, 1 + zap * 0.5, 1); helmet.position.set(-0.005, 0.09 + zap * 0.02, 0);
      needle.rotation.z = Math.sin(t * 1.3) * 0.6 + Math.sin(t * 17) * 0.05;
      leds[0].visible = Math.sin(t * 5) > -0.3; leds[1].visible = Math.sin(t * 7 + 1) > 0.5;
      small.forEach((m, i) => { m.visible = Math.sin(t * 23 + i * 2.1) > 0.55; m.rotation.y = t * 3 + i; });
      big.forEach((m) => (m.visible = false)); glowBall.visible = false; star.visible = false;
      smoke.forEach((p) => (p.visible = false));
      lampL.scale.setScalar(0.9 + Math.sin(t * 13) * 0.05);
      let blink = blinkAt(t, seed), lid = 0.25, mo = 0.55, mw = 1;
      F.brows.forEach((b) => { b.position.y = b.userData.baseY + zap * 0.02; b.rotation.z = b.userData.baseRoll; });
      if (zap > 0.3) { lid = 0; mo = 1.2; }

      // --- descarga ---
      const s = st.get('shoot');
      if (s != null) {
        const ch = kf(s, [[0, 0], [T0, 1], [T0 + 0.02, 0]]);
        const sq = kf(s, [[0, 1], [T0, 0.9], [T0 + 0.03, 1.12], [T0 + 0.15, 0.96], [0.5, 1]]);
        body.scale.set(2 - sq, sq, 2 - sq);
        handRp.position.set(0.2 + kf(s, [[0, 0], [T0, -0.04], [T0 + 0.03, 0.1], [0.45, 0]]), 0.13 + kf(s, [[0, 0], [T0 + 0.03, 0.12], [0.45, 0]]), 0.13);
        glowBall.visible = s < T0 + 0.02; glowBall.scale.setScalar(0.3 + ch * 1.2);
        const on = s > T0 && s < T0 + 0.22;
        big.forEach((m, i) => { m.visible = on && Math.floor(s * 60 + i) % 3 === 0; });
        if (on) big[Math.floor(s * 60) % 3].visible = true;
        star.visible = on; star.rotation.z = s * 30; star.scale.setScalar(on ? 0.8 + Math.sin(s * 90) * 0.3 : 0);
        small.forEach((m, i) => { m.visible = s < 0.42 && Math.sin(s * 120 + i) > -0.2; });
        // electrocución cómica
        const jolt = s > T0 && s < 0.4 ? 1 : 0;
        body.position.x += jolt * Math.sin(s * 140) * 0.01;
        torso.rotation.x = jolt * Math.sin(s * 120) * 0.06;
        hair.scale.set(1, 1 + kf(s, [[0, 0], [T0, 0], [T0 + 0.04, 1.1], [0.4, 0.8], [0.5, 0]]), 1);
        helmet.position.y += kf(s, [[0, 0], [T0, 0], [T0 + 0.05, 0.09], [0.32, 0.02], [0.5, 0]]);
        lid = jolt ? 0 : 0.25; blink = 0; mo = kf(s, [[0, 0.55], [T0, 0.3], [T0 + 0.03, 1.5], [0.4, 1.2], [0.5, 0.55]]); mw = 1 + jolt * 0.2;
        F.brows.forEach((b) => { b.position.y += jolt * 0.03; });
        F.eyes.scale.setScalar(1 + jolt * 0.2);
        if (s > T0 + 0.1) smoke.forEach((p, i) => { const u = (s - T0 - 0.1) / 0.26; p.visible = u < 1; p.position.set(-0.03 + i * 0.03, 0.3 + u * 0.15 + i * 0.03, (i - 1) * 0.05); p.scale.setScalar(0.5 + u * 1.3); p.material.opacity = 0.7 * (1 - u); });
      } else F.eyes.scale.setScalar(1);
      const r = stdReact(st, body, { blink, mo, mw });
      if (placePose(body, st.get('place'))) r.blink = Math.max(r.blink, st.get('place') < 0.15 ? 0.7 : 0);
      setLid(F, 0, Math.max(lid, r.blink)); setLid(F, 1, Math.max(lid, r.blink));
      F.blink(r.blink * 0.5);
      mouth.set(r.mo, r.mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

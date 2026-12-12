// "Repostero Explosivo" — pastelero militar fornido: gorro de chef alto con camuflaje, chaqueta cruzada,
// delantal de camuflaje con un bolsillo canguro repleto de raciones, bigote rizado, manopla de horno y un
// bol con varillas. 'produce' (~0.6 s) saca una ración del delantal y la lanza; al morderlo ('hurt') le
// saltan raciones del bolsillo. Robusto: 600 de vida, se planta ancho y con barriga.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, PAL, paintedTexture, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, makeArm, mitten,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, clothTexture, fabricTex, rivets,
} from './_comun.js';
import { bake, chibi, stdReact, openMouth, setLid, metalTex, SPIN, report } from './_comun2.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const camo = camoTexture(['#c8b07a', '#9a7a4a', '#e0cfa0', '#7a6038'], 91);
  const mJacket = toon(0xffffff, { map: fabricTex('repostero', {
    base: '#f2ece0', seed: 91, seamsU: [0.5], seamsV: [0.2], folds: 22, stitch: 'rgba(120,100,70,0.6)',
    extra: (g, z) => {
      // botones dobles de la chaqueta cruzada
      for (let i = 0; i < 3; i++) for (const u of [0.2, 0.3]) { g.fillStyle = '#c8a040'; g.beginPath(); g.arc(z * u, z * (0.3 + i * 0.1), 7, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(z * u - 2, z * (0.3 + i * 0.1) - 2, 2, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 3; g.beginPath(); g.moveTo(z * 0.33, z * 0.2); g.lineTo(z * 0.33, z * 0.9); g.stroke();
      // mancha de chocolate y harina
      g.fillStyle = '#5a3418'; g.beginPath(); g.ellipse(z * 0.12, z * 0.35, 12, 8, 0.4, 0, 7); g.fill();
      g.filter = 'blur(5px)'; g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(z * 0.38, z * 0.45, 18, 0, 7); g.fill(); g.filter = 'none';
    },
  }) });
  const mSleeve = toon(0xffffff, { map: rep(clothTexture('repSleeve', '#f2ece0', 'rgba(0,0,0,0.1)', 4), 1, 1) });
  const mPants = toon(0xffffff, { map: rep(clothTexture('repPants', '#3a3a40', 'rgba(255,255,255,0.08)', 8), 1, 1) });
  const mApron = toon(0xffffff, { map: paintedTexture('repApron', 256, (g, s) => {
    g.drawImage(camo.image, 0, 0, s, s);
    g.strokeStyle = 'rgba(255,240,200,0.6)'; g.setLineDash([7, 5]); g.lineWidth = 3; g.strokeRect(10, 10, s - 20, s - 20); g.setLineDash([]);
    g.fillStyle = '#7a2a1a'; g.font = `900 ${s * 0.11}px Arial Black`; g.textAlign = 'center'; g.fillText('RANCHO', s / 2, s * 0.22);
    g.font = `bold ${s * 0.07}px Arial`; g.fillText('EXPLOSIVO', s / 2, s * 0.3);
  }) });
  const mPocket = toon(0xffffff, { map: rep(camo, 1, 0.5) });
  const mSkin = toon(PAL.skinLight, { rim: 0xffe0c8, rimStrength: 0.32 });
  const mBlush = toon(PAL.blush, { rimStrength: 0 });
  const mStache = toon(0x3a2418, { rim: 0xa08070, rimStrength: 0.35 });
  const mHat = toon(0xffffff, { map: rep(camo, 1.5, 1) });
  const mHatBand = toon(0xf2ece0);
  const mRation = toon(0xffffff, { map: paintedTexture('racionBox', 128, (g, s) => {
    g.fillStyle = '#6a7a3a'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#f2e6c8'; g.fillRect(s * 0.1, s * 0.3, s * 0.8, s * 0.4);
    g.fillStyle = '#7a2a1a'; g.font = `900 ${s * 0.17}px Arial Black`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RACIÓN', s / 2, s / 2);
    g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 6; g.strokeRect(3, 3, s - 6, s - 6);
  }) });
  const mBowl = toon(0xffffff, { map: metalTex('repBowl', '#a8b0c0'), rim: 0xffffff, rimStrength: 0.6 });
  const mDough = toon(0xf0d8a0, { rimStrength: 0.3 });
  const mWhisk = toon(0xc8d0dc, { rimStrength: 0.6 });
  const mMitt = toon(0xd4402a);
  const mBelt = toon(0x6a4a2a);
  const mBrass = toon(PAL.brass, { rimStrength: 0.5 });

  const C = chibi(body, { shirt: mJacket, skin: mSkin, pants: mPants, girth: 1.45, R: 0.2,
    prof: [[0, 0], [0.11, 0.0], [0.15, 0.04], [0.162, 0.11], [0.15, 0.18], [0.12, 0.23], [0.07, 0.268], [0, 0.276]],
    legs: { gap: 0.1, legR: 0.06, bootScale: 1.15 },
    face: { eyeSize: 0.058, eyeGap: 0.078, eyeY: 0.02, pupil: 0.82, iris: 0x4a2a14, browMat: mStache, browY: 0.32, browX: 0.4, browLen: 0.06, browThick: 0.018, browTilt: -0.2, noseR: 0.05, noseY: -0.13, noseMat: toon(0xf0a080), blushMat: mBlush, blushY: -0.13, blushSize: 1.4 } });
  const { torso, head, F } = C;
  // cuello de la chaqueta y pañuelo
  mesh(torso, torus(0.08, 0.024, 8, 20), mHatBand, [0.01, 0.262, 0], [Math.PI / 2, 0, 0]);
  mesh(torso, lumpy(sph(0.035, 10, 8), 0.2, 50), toon(0xd4302a), [0.1, 0.245, 0], [0, 0, 0], [0.6, 1.2, 1.3]);
  // delantal + bolsillo canguro lleno de raciones
  const apron = grp(torso, [0, 0, 0]);
  mesh(apron, new THREE.CylinderGeometry(0.232, 0.245, 0.2, 24, 1, true, Math.PI * 0.15, Math.PI * 0.7), mApron, [0, 0.09, 0], [0, 0, 0], [1, 1, 1.05]);
  mesh(apron, torus(0.224, 0.016, 6, 32), mBelt, [0, 0.19, 0], [Math.PI / 2, 0, 0], [1, 1.05, 1]);
  mesh(apron, tube([[0.17, 0.2, 0.1], [0.12, 0.27, 0.11], [0.03, 0.29, 0.1]], 0.012, 10, 4), mBelt);
  const pocket = grp(apron, [0.235, 0.06, 0.0]);
  mesh(pocket, roundedBox(0.04, 0.08, 0.2, 0.02, 2), mPocket, [0.02, 0, 0]);
  const peek = [];
  for (const [z, a] of [[-0.05, 0.2], [0.0, -0.1], [0.055, 0.25]]) { const r = mesh(pocket, roundedBox(0.03, 0.07, 0.05, 0.008, 1), mRation, [0.0, 0.045, z], [a, 0, 0.1]); peek.push(r); }
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.03, 0.06, 0); pocket.add(muzzle);
  // raciones voladoras (para 'hurt' y 'produce')
  const flying = [];
  for (let i = 0; i < 3; i++) { const r = mesh(torso, roundedBox(0.05, 0.07, 0.07, 0.01, 1), mRation); r.visible = false; flying.push(r); }
  // bigote rizado y boca
  const stache = grp(F.face); F.place(stache, 0, -0.3, 0.01);
  bake(stache, mStache, (g) => { for (const sx of [-1, 1]) { mesh(g, lumpy(sph(0.032, 12, 10), 0.08, 60), mStache, [sx * 0.03, 0, 0], [0, 0, 0], [1.4, 0.8, 0.8]); mesh(g, torus(0.022, 0.009, 6, 14, Math.PI * 1.4), mStache, [sx * 0.075, 0.012, -0.004], [0, 0, sx > 0 ? -0.6 : Math.PI - 0.4 + 0.6]); } }, { outline: 0.007 });
  const mouth = openMouth(F, { x: 0, y: -0.47, w: 0.055, h: 0.035, open: 0.6 });
  // gorro de chef de camuflaje
  const hat = grp(head, [-0.01, 0.12, 0], [0, 0, 0.1]);
  mesh(hat, cyl(0.17, 0.18, 0.09, 26, true), mHatBand, [0, 0.03, 0]);
  mesh(hat, cyl(0.17, 0.16, 0.08, 26, true), mHat, [0, 0.11, 0]);
  const puff = mesh(hat, lumpy(sph(0.17, 24, 16), 0.12, 14), mHat, [0, 0.19, 0], [0, 0, 0], [1.18, 0.6, 1.18]);
  mesh(hat, roundedBox(0.008, 0.045, 0.06, 0.006, 1), toon(0xffffff, { map: paintedTexture('repInsig2', 64, (g, s) => { g.fillStyle = '#2a3a6a'; g.fillRect(0, 0, s, s); g.strokeStyle = '#f2c23a'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(s * 0.25, s * 0.75); g.lineTo(s * 0.75, s * 0.25); g.moveTo(s * 0.25, s * 0.25); g.lineTo(s * 0.75, s * 0.75); g.stroke(); g.fillStyle = '#f2c23a'; g.beginPath(); g.arc(s * 0.75, s * 0.25, 7, 0, 7); g.arc(s * 0.25, s * 0.25, 7, 0, 7); g.fill(); }) }), [0.18, 0.04, 0], [0, 0, 0]).userData.noOutline = true;

  // ---------- Bol y varillas ----------
  const bowlG = grp(torso, [0.2, 0.1, -0.1]);
  mesh(bowlG, lathe([[0.0, 0.0], [0.05, 0.0], [0.085, 0.03], [0.1, 0.075], [0.095, 0.078], [0.08, 0.035], [0.045, 0.01], [0, 0.01]], 24), mBowl);
  const dough = mesh(bowlG, lumpy(sph(0.08, 16, 10), 0.08, 30), mDough, [0, 0.055, 0], [0, 0, 0], [1, 0.3, 1]);
  const whisk = grp(bowlG, [0.0, 0.06, 0.0]);
  bake(whisk, mWhisk, (g) => { for (let i = 0; i < 4; i++) mesh(g, torus(0.03, 0.003, 4, 16), mWhisk, [0, 0.03, 0], [0, i * Math.PI / 4, 0], [0.6, 1.3, 1]); mesh(g, cyl(0.008, 0.01, 0.1, 8), mBrass, [0, 0.1, 0]); }, { outline: 0.003 });
  const handL = mitten(bowlG, mMitt, 0.055, -1, [0.0, -0.02, -0.06], { mitt: true });
  const handR = mitten(whisk, mSkin, 0.05, 1, [0.0, 0.15, 0.0]);
  const armR = makeArm(body, C.shR, handR, mSleeve, mSkin, { r: 0.042, sleeve: 0.5, cuff: mHatBand, cuffAt: 0.5, cuffR: 0.05 });
  const armL = makeArm(body, C.shL, handL, mSleeve, mMitt, { r: 0.042, sleeve: 0.55, cuff: mHatBand, cuffAt: 0.55, cuffR: 0.05 });

  finish(root);
  report(root, 'repostero');

  // ---------- Animación ----------
  const st = actions({ produce: 0.6, hurt: 0.35, place: 0.42 });
  const tmp = new THREE.Vector3();
  return {
    root, muzzle, play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.35 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: bate la masa con brío y tararea ---
      const beat = t * 9;
      const br = Math.sin(t * 2);
      torso.scale.set(1 + br * 0.015, 1 + br * 0.02, 1 + br * 0.015);
      torso.rotation.set(0, 0, -0.03 + Math.sin(beat) * 0.01);
      body.position.y = Math.abs(Math.sin(t * 2.2)) * 0.006;
      bowlG.position.set(0.21, 0.11, -0.08); bowlG.rotation.set(0.15, 0, -0.1);
      whisk.position.set(Math.cos(beat) * 0.025, 0.06, Math.sin(beat) * 0.025); whisk.rotation.set(Math.sin(beat) * 0.3, 0, Math.cos(beat) * 0.3);
      dough.rotation.y = beat * 0.3;
      head.rotation.set(Math.sin(t * 2.2) * 0.04, -0.25 + Math.sin(t * 0.6) * 0.08, 0.08 + Math.sin(t * 2.2) * 0.05);
      puff.scale.set(1.18 + Math.sin(t * 2.2) * 0.02, 0.6, 1.18);
      hat.rotation.set(0, 0, 0.1 + Math.sin(t * 2.2) * 0.04);
      peek.forEach((p, i) => { p.position.y = 0.045 + Math.sin(t * 3 + i * 2) * 0.004; });
      flying.forEach((f) => (f.visible = false));
      let blink = blinkAt(t, seed), lid = 0.4, mo = 0.4 + Math.max(0, Math.sin(t * 4.4)) * 0.25, mw = 0.9;
      F.brows.forEach((b) => { b.position.y = b.userData.baseY; b.rotation.z = b.userData.baseRoll; });
      const fly = (f, u, z, h) => { f.visible = u > 0 && u < 1; f.position.set(0.2 + u * 0.3, 0.12 + Math.sin(u * Math.PI) * h, z + u * z); f.rotation.set(u * 6, u * 3, u * 9); f.scale.setScalar(Math.min(1, u * 5)); };

      // --- produce: mete la mano en el bolsillo, saca una ración y la lanza con un guiño ---
      const p = st.get('produce');
      if (p != null) {
        const reach = kf(p, [[0, 0], [0.15, 1], [0.3, 1], [0.42, 0]]);
        bowlG.position.lerp(tmp.set(0.12, 0.02, 0.02), reach);
        torso.rotation.z += kf(p, [[0, 0], [0.15, -0.12], [0.3, -0.1], [0.42, 0.12], [0.6, 0]]);
        const sq = kf(p, [[0, 1], [0.15, 0.94], [0.4, 1.06], [0.5, 0.98], [0.6, 1]]);
        body.scale.set(2 - sq, sq, 2 - sq);
        fly(flying[0], (p - 0.3) / 0.3, 0.0, 0.25);
        mo = kf(p, [[0, 0.4], [0.3, 0.3], [0.4, 1.2], [0.6, 0.8]]);
        lid = 0.4; if (p > 0.38 && p < 0.58) setLid(F, 0, 1);
        hat.rotation.z += kf(p, [[0, 0], [0.4, 0.2], [0.6, 0]]);
      }
      // --- mordido: le saltan raciones del delantal ---
      const h = st.get('hurt');
      if (h != null) {
        flying.forEach((f, i) => fly(f, h / 0.35 - i * 0.12, (i - 1) * 0.08, 0.2 + i * 0.05));
        puff.scale.y += wobble(h, 40, 7) * 0.1;
        F.brows.forEach((b) => { b.position.y += 0.02; });
      }
      const r = stdReact(st, body, { blink, mo, mw });
      if (placePose(body, st.get('place'))) r.blink = Math.max(r.blink, st.get('place') < 0.15 ? 0.7 : 0);
      setLid(F, 1, Math.max(lid, r.blink));
      if (!(p != null && p > 0.38 && p < 0.58)) setLid(F, 0, Math.max(lid, r.blink));
      F.blink(r.blink * 0.5);
      mouth.set(r.mo, r.mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

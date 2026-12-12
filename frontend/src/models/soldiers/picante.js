// "Ají Picante" — soldado-ají kamikaze: un ají rojo brillante y curvo con el cáliz verde asomando bajo
// un casquito con estrella, cejas furiosas, colmillito, bracitos con guantes y botitas. Lleva vincha de
// kamikaze con un ají bordado y una cantimplora de "SALSA". 'fuse' (~0.8 s) = se infla, pasa de rojo
// a rojo incandescente, le sale vapor por las orejas y tiembla antes de quemar toda la fila.
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, starGeo, mitten, buildFace, smoothLathe,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { bake, openMouth, setLid, leafGeo, SPIN, report } from './_comun2.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const pepTex = paintedTexture('picanteSkin', 256, (g, s) => {
    const gr = g.createLinearGradient(0, 0, s, 0); gr.addColorStop(0, '#b81810'); gr.addColorStop(0.5, '#e8301c'); gr.addColorStop(1, '#b81810');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    // vetas verticales y brillos de cera
    g.strokeStyle = 'rgba(120,10,10,0.35)'; g.lineWidth = 4; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(i * s / 6 + 10, 0); g.bezierCurveTo(i * s / 6 + 20, s * 0.3, i * s / 6, s * 0.7, i * s / 6 + 12, s); g.stroke(); }
    g.fillStyle = 'rgba(255,220,200,0.35)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(s * (0.2 + i * 0.25), s * 0.35, 4, 30, 0, 0, 7); g.fill(); }
  });
  const mPep = toon(0xffffff, { map: pepTex, rim: 0xffc0a0, rimStrength: 0.55 });
  const mStem = toon(0x4a8a2a, { rim: 0xc8ff90, rimStrength: 0.4 });
  const mHelmet = toon(0x5e6c2e, { rimStrength: 0.45 });
  const mStar = toon(0xf4f0e0);
  const mBand = toon(0xffffff, { map: paintedTexture('picBand', 256, (g, s) => {
    g.fillStyle = '#f4f0e8'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#d4202a'; g.beginPath(); g.arc(s * 0.25, s * 0.5, s * 0.2, 0, 7); g.fill();
    g.fillStyle = '#1a1a1a'; g.font = `900 ${s * 0.4}px Arial Black`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('¡AJÍ!', s * 0.7, s * 0.55, s * 0.5);
  }) });
  const mBrow = toon(0x2a1010);
  const mGlove = toon(0xd8d2c4, { rimStrength: 0.1 });
  const mBoot = toon(0x3a2a1e);
  const mLeg = toon(0x4e5a2a);
  const mCanteen = toon(0x6a7a3a, { rimStrength: 0.35 });
  const mSteam = toon(0xf4f4f4, { transparent: true, opacity: 0.85, rimStrength: 0.1 });
  const mHot = glow(0xff2a10, 2.2, { transparent: true, additive: true, depthWrite: false });
  const mSpark = glow(0xffd040, 3, { transparent: true, additive: true, depthWrite: false });

  // ---------- Piernas y botas ----------
  for (const sz of [-1, 1]) {
    mesh(body, capsule(0.027, 0.09, 4, 10), mLeg, [0, 0.09, sz * 0.05]);
    const bt = grp(body, [0.015, 0, sz * 0.05]);
    mesh(bt, roundedBox(0.1, 0.05, 0.065, 0.022, 2), mBoot, [0.01, 0.025, 0]);
    mesh(bt, cyl(0.03, 0.032, 0.04, 12), mBoot, [-0.005, 0.06, 0]);
  }
  // ---------- Cuerpo-ají ----------
  const pep = grp(body, [0, 0.1, 0]);
  const pIn = grp(pep);
  // perfil del ají (de la punta abajo al hombro arriba)
  const prof = [[0.0, 0.0], [0.02, 0.03], [0.045, 0.1], [0.075, 0.2], [0.1, 0.32], [0.118, 0.44], [0.124, 0.54], [0.114, 0.61], [0.08, 0.655], [0.0, 0.665]];
  const pepGeo = smoothLathe(prof);
  // curvatura: la punta se dobla hacia atrás
  const pp = pepGeo.attributes.position;
  for (let i = 0; i < pp.count; i++) { const y = pp.getY(i); const k = Math.max(0, 0.36 - y) / 0.36; pp.setX(i, pp.getX(i) - k * k * 0.15 + k * k * k * k * 0.0); pp.setY(i, y + k * k * k * 0.05); }
  pepGeo.computeVertexNormals();
  const pepMesh = mesh(pIn, pepGeo, mPep, [0, -0.06, 0], [0, 0, 0], [1, 1, 0.95]);
  // brillo incandescente (fuse)
  const hot = mesh(pIn, pepGeo, mHot, [0, -0.06, 0], [0, 0, 0], [1.04, 1.02, 0.99]); hot.userData.noOutline = true; hot.visible = false;
  // cáliz verde con hojas bajo el casco
  const calyx = grp(pIn, [0, 0.58, 0]);
  const lg = leafGeo(0.09, 0.04, 6);
  bake(calyx, mStem, (g) => { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; mesh(g, lg, mStem, [Math.cos(a) * 0.1, 0.0, Math.sin(a) * 0.1], [0, -a, Math.PI / 2 + 0.6], [1, 1, 1]); } }, { outline: 0.006 });
  mesh(calyx, cyl(0.06, 0.1, 0.05, 16), mStem, [0, 0.02, 0]);
  // casco con estrella
  const helm = grp(pIn, [-0.005, 0.63, 0], [0, 0, 0.12]);
  mesh(helm, new THREE.SphereGeometry(0.13, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mHelmet, [0, 0, 0], [0, 0, 0], [1.05, 0.85, 1.05]);
  mesh(helm, torus(0.135, 0.012, 6, 28), mHelmet, [0, 0.005, 0], [Math.PI / 2, 0, 0]);
  mesh(helm, starGeo(0.035, 0.015, 5), mStar, [0.12, 0.06, 0], [0, Math.PI / 2, 0.5]).userData.noOutline = true;
  const stemTip = mesh(helm, capsule(0.012, 0.06, 4, 8), mStem, [-0.03, 0.12, 0], [0, 0, 0.6]);
  // vincha kamikaze
  mesh(pIn, new THREE.CylinderGeometry(0.12, 0.126, 0.045, 28, 1, true), mBand, [0, 0.5, 0], [0, -Math.PI / 2, 0]).userData.outlineThickness = 0.004;
  const tails = grp(pIn, [-0.12, 0.5, 0]);
  bake(tails, mBand, (g) => { mesh(g, roundedBox(0.1, 0.03, 0.006, 0.004, 1), mBand, [-0.05, -0.01, 0.02], [0, 0.3, -0.5]); mesh(g, roundedBox(0.09, 0.03, 0.006, 0.004, 1), mBand, [-0.04, -0.02, -0.02], [0, -0.3, -0.8]); }, { outline: 0.004 });
  // cara
  const faceAnchor = grp(pIn, [0, 0.36, 0]);
  const R = 0.122;
  const F = buildFace(faceAnchor, mPep, { R, eyeSize: 0.052, eyeGap: 0.054, eyeY: 0.0, pupil: 0.72, iris: 0x2a1a10, lidMat: mPep, lid: 0.5, browMat: mBrow, browY: 0.3, browX: 0.4, browLen: 0.05, browThick: 0.018, browTilt: -0.55, noseR: 0.02, noseY: -0.12, noseMat: toon(0xc81c14), ears: false, mouth: null });
  const mouth = openMouth(F, { x: 0, y: -0.42, w: 0.06, h: 0.03, open: 0.3, fangs: true });
  // bracitos con guantes y cantimplora de salsa
  const armMeshes = [];
  const hands = [];
  for (const sz of [-1, 1]) {
    const h = mitten(pIn, mGlove, 0.038, sz, [0.06, 0.16, sz * 0.18], { mitt: true });
    hands.push(h);
    armMeshes.push(mesh(pIn, tube([[0, 0.3, sz * 0.11], [0.02, 0.22, sz * 0.17], [0.06, 0.17, sz * 0.18]], 0.016, 8, 6), mPep));
  }
  const cant = grp(pIn, [-0.03, 0.18, -0.12], [0.2, 0, 0]);
  mesh(cant, sph(0.05, 16, 12), mCanteen, [0, 0, 0], [0, 0, 0], [1, 1.1, 0.6]);
  mesh(cant, cyl(0.012, 0.012, 0.02, 8), toon(0x2a2a2a), [0, 0.06, 0]);
  mesh(pIn, tube([[0.1, 0.4, 0.06], [0.0, 0.3, -0.12], [-0.03, 0.23, -0.12]], 0.006, 12, 4), toon(0x5a3a1a)).userData.outlineThickness = 0.002;
  // vapor por las "orejas" y chispas (fuse)
  const steam = [];
  for (let i = 0; i < 4; i++) { const s = mesh(pIn, lumpy(sph(0.03, 10, 8), 0.2, 40, i), mSteam.clone()); s.userData.noOutline = true; s.visible = false; steam.push(s); }
  const sparks = [];
  for (let i = 0; i < 6; i++) { const s = mesh(pIn, starGeo(0.03, 0.01, 4), mSpark); s.userData.noOutline = true; s.visible = false; sparks.push(s); }
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.05, 0.3, 0); pIn.add(muzzle);

  finish(root);
  report(root, 'picante');

  const red0 = new THREE.Color(0xffffff), redHot = new THREE.Color(0xffc8b8);
  // ---------- Animación ----------
  const st = actions({ fuse: 0.8, hurt: 0.3, place: 0.42 });
  return {
    root, muzzle, play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.35 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: rebota sobre las puntas impaciente, puños preparados, cejas furiosas ---
      const hop = Math.abs(Math.sin(t * 3.2));
      pep.position.set(0, 0.1 + hop * 0.025, 0);
      const sq = 1 + (1 - hop) * -0.06 + hop * 0.03;
      pIn.scale.set(2 - sq, sq, 2 - sq); pIn.rotation.set(0, 0, Math.sin(t * 1.6) * 0.06);
      pIn.position.set(0, 0, 0);
      hands.forEach((h, i) => { h.position.set(0.07 + Math.sin(t * 6.4 + i * Math.PI) * 0.02, 0.17, (i ? 1 : -1) * 0.18); });
      tails.rotation.set(Math.sin(t * 5) * 0.2, 0, Math.sin(t * 3) * 0.1);
      stemTip.rotation.z = 0.6 + Math.sin(t * 4) * 0.15;
      mPep.color.copy(red0); hot.visible = false; mPep.emissive && mPep.emissive.setHex(0x000000);
      steam.forEach((s) => (s.visible = false)); sparks.forEach((s) => (s.visible = false));
      let blink = blinkAt(t, seed), lid = 0.42, mo = 0.35, mw = 1;
      F.brows.forEach((b) => { b.position.y = b.userData.baseY; b.rotation.z = b.userData.baseRoll; });

      const f = st.get('fuse');
      if (f != null) {
        const k = Math.min(1, f / 0.8);
        // se infla en tres respiraciones crecientes, tiembla y se pone incandescente
        const inflate = kf(f, [[0, 1], [0.12, 0.9], [0.25, 1.15], [0.35, 1.08], [0.5, 1.3], [0.6, 1.22], [0.8, 1.42]]);
        pIn.scale.set(inflate * 1.05, inflate * 0.95 + 0.05, inflate * 1.05);
        pIn.position.x = Math.sin(f * 90) * 0.012 * k; pIn.position.z = Math.cos(f * 77) * 0.012 * k;
        pep.position.y = 0.1;
        mPep.color.lerpColors(red0, redHot, k);
        hot.visible = f > 0.2; mHot.opacity = Math.max(0, (k - 0.25) * 1.2) * (0.7 + Math.sin(f * 50) * 0.3);
        lid = kf(f, [[0, 0.42], [0.1, 0.0], [0.5, 0.0], [0.6, 0.9], [0.8, 1]]);
        mo = kf(f, [[0, 0.35], [0.12, 0.0], [0.5, 0.05], [0.6, 1.5], [0.8, 1.8]]); mw = 1.3;
        F.brows.forEach((b, i) => { b.position.y += kf(f, [[0, 0], [0.1, 0.02], [0.5, -0.01], [0.8, 0.03]]); });
        hands.forEach((h, i) => { h.position.y = 0.17 + kf(f, [[0, 0], [0.2, 0.15], [0.8, 0.2]]); h.position.x = 0.05; });
        steam.forEach((s, i) => {
          const u = ((f * 3 + i / 4) % 1); const sd = i % 2 ? 1 : -1;
          s.visible = f > 0.15; s.position.set(0, 0.42 + u * 0.2, sd * (0.14 + u * 0.08)); s.scale.setScalar(0.6 + u * 1.5); s.material.opacity = 0.85 * (1 - u);
        });
        sparks.forEach((s, i) => {
          const u = ((f * 4 + i / 6) % 1), a = i * 1.05;
          s.visible = f > 0.4; s.position.set(Math.cos(a) * (0.15 + u * 0.15), 0.1 + u * 0.4, Math.sin(a) * (0.15 + u * 0.15)); s.rotation.z = u * 6; s.scale.setScalar(1 - u * 0.5);
        });
        blink = 0;
      }
      const h = st.get('hurt');
      if (h != null) { pIn.position.z += wobble(h, 55, 9) * 0.025; pIn.rotation.z += wobble(h, 40, 8) * 0.12; blink = h < 0.2 ? 1 : 0; mo = 1.2; }
      if (placePose(body, st.get('place'))) blink = Math.max(blink, st.get('place') < 0.15 ? 1 : 0);
      setLid(F, 0, Math.max(lid, blink)); setLid(F, 1, Math.max(lid, blink));
      mouth.set(mo, mw);
    },
  };
}

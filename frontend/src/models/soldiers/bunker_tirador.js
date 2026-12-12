// "Búnker Tirador" — casamata octogonal de hormigón con camuflaje de desierto, losa voladiza, red de
// camuflaje, periscopio giratorio, antena con banderín y sacos terreros. Por la tronera asoman el casco,
// los ojos (que parpadean y vigilan) y el cañón del fusil del tirador. 'shoot' = fogonazo por la tronera,
// el cañón retrocede y el búnker entero da un respingo que suelta polvo del techo.
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, starGeo,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, rivets,
} from './_comun.js';
import { bake, xf, merge, concreteTex, metalTex, hazardTex, leafGeo, rng, SPIN, report } from './_comun2.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const bunk = grp(body);

  // ---------- Materiales ----------
  const wallTex = concreteTex('bunker', 0, { base: '#c8b890', paint: (g, s) => {
    g.fillStyle = 'rgba(170,130,80,0.65)';
    for (let i = 0; i < 7; i++) { g.beginPath(); const x = (i * 0.15) * s, y = s * (0.3 + (i % 3) * 0.2); g.ellipse(x, y, s * 0.09, s * 0.05, i, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(120,96,60,0.55)';
    for (let i = 0; i < 6; i++) { g.beginPath(); const x = (i * 0.17 + 0.08) * s, y = s * (0.45 + (i % 2) * 0.25); g.ellipse(x, y, s * 0.06, s * 0.035, -i, 0, 7); g.fill(); }
    // estarcidos: "B-4" al frente (u≈0.5 = +X en lathe con phiStart 0... se repite)
    g.fillStyle = 'rgba(40,30,20,0.85)'; g.font = `900 ${s * 0.07}px Arial Black`; g.textAlign = 'center';
    g.fillText('B-4', s * 0.25, s * 0.82); g.fillText('B-4', s * 0.75, s * 0.82);
    g.fillStyle = 'rgba(70,55,35,0.35)'; for (let i = 1; i < 6; i++) g.fillRect(0, s * i * 0.15, s, 3);
    g.fillStyle = 'rgba(255,245,220,0.3)'; for (let i = 1; i < 6; i++) g.fillRect(0, s * i * 0.15 + 3, s, 2);
    for (let i = 0; i < 20; i++) { g.fillStyle = i % 2 ? '#e8b818' : '#1c1a1e'; g.fillRect(i * s / 20, s * 0.94, s / 20, s * 0.06); }
  } });
  const mWall = toon(0xffffff, { map: rep(wallTex, 2, 1), rimStrength: 0.25 });
  const mRoof = toon(0xffffff, { map: rep(concreteTex('bunkerRoof', 0, { base: '#b8a880' }), 2, 2), rimStrength: 0.3 });
  const mSlot = toon(0x0c0a10, { rimStrength: 0 });
  const mSand = toon(0xffffff, { map: paintedTexture('sandbag4', 128, (g, s) => {
    g.fillStyle = '#d8c08a'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 600; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)'; g.fillRect((i * 37.1) % s, (i * 53.3) % s, 3, 2); }
    g.strokeStyle = 'rgba(80,60,30,0.6)'; g.setLineDash([5, 4]); g.lineWidth = 2; g.beginPath(); g.moveTo(0, s * 0.5); g.lineTo(s, s * 0.5); g.stroke();
  }) });
  const mNet = toon(0xffffff, { map: rep(paintedTexture('bunkerNet2', 256, (g, s) => {
    g.fillStyle = '#b89a62'; g.fillRect(0, 0, s, s);
    const blobs = [['#8a6a3a', 9], ['#d8c08a', 8], ['#6e7440', 5]];
    let k = 1; for (const [c, n] of blobs) { g.fillStyle = c; for (let i = 0; i < n; i++) { k = (k * 9301 + 49297) % 233280; const x = k / 233280 * s; k = (k * 9301 + 49297) % 233280; const y = k / 233280 * s; g.beginPath(); g.ellipse(x, y, s * 0.12, s * 0.06, i, 0, 7); g.fill(); } }
    g.strokeStyle = 'rgba(50,38,20,0.55)'; g.lineWidth = 2;
    for (let i = -8; i < 16; i++) { g.beginPath(); g.moveTo(i * s / 8, 0); g.lineTo(i * s / 8 + s, s); g.stroke(); g.beginPath(); g.moveTo(i * s / 8, s); g.lineTo(i * s / 8 + s, 0); g.stroke(); }
  }), 3, 1), side: THREE.DoubleSide, rimStrength: 0.3 });
  const mLeafA = toon(0xb89a5a, { rimStrength: 0.3 }), mLeafB = toon(0x7a8a3a, { rimStrength: 0.3 });
  const mMetal = toon(0xffffff, { map: metalTex('bunkerMetal', '#5a6248'), rim: 0xd8e4ff, rimStrength: 0.45 });
  const mMetalL = toon(0x9aa4b6, { rimStrength: 0.5 });
  const mGlass = toon(0x6ad8ff, { emissive: 0x0a3a5a, rim: 0xffffff, rimStrength: 0.9 });
  const mFlag = toon(0xffffff, { side: THREE.DoubleSide, map: paintedTexture('bunkerFlag', 128, (g, s) => {
    g.fillStyle = '#5a6a2a'; g.fillRect(0, 0, s, s); g.fillStyle = '#e8b818'; g.fillRect(0, s * 0.42, s, s * 0.16);
    g.fillStyle = '#f4f0e0'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? s * 0.1 : s * 0.24, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(s * 0.5 + Math.cos(a) * r, s * 0.5 + Math.sin(a) * r); } g.fill();
  }) });
  const mHelmet = toon(0x7a6a3a, { rimStrength: 0.4 });
  const mWhite = toon(0xf4f4f0, { rimStrength: 0 }), mPupil = toon(0x1a1220, { rimStrength: 0 });
  const mSkin = toon(PAL.skinTan, { rimStrength: 0.2 });
  const mBrow = toon(0x2a1a10);
  const mFlash = glow(0xffa83a, 2.4, { transparent: true, additive: true, depthWrite: false });
  const mFlashCore = glow(0xfff6d8, 4, { transparent: true, additive: true, depthWrite: false });
  const mDust = toon(0xd8c8a0, { transparent: true, opacity: 0.7, rimStrength: 0.1 });

  // ---------- Casamata ----------
  const H = 0.4;
  mesh(bunk, lathe([[0.4, 0.0], [0.39, 0.06], [0.36, H * 0.5], [0.34, H], [0.0, H]], 8, Math.PI / 8), mWall);
  // losa voladiza y techo abombado
  mesh(bunk, cyl(0.42, 0.4, 0.07, 8), mRoof, [0, H + 0.03, 0], [0, Math.PI / 8, 0]);
  mesh(bunk, lathe([[0.36, 0], [0.3, 0.05], [0.18, 0.09], [0.0, 0.1]], 8, Math.PI / 8), mRoof, [0, H + 0.065, 0]);
  { const hz = new THREE.CylinderGeometry(0.425, 0.405, 0.05, 12, 1, true, Math.PI / 2 - 1.0, 2.0);
    mesh(bunk, hz, toon(0xffffff, { map: rep(hazardTex('bunkHaz'), 3, 1) }), [0, H + 0.03, 0]).userData.noOutline = true; }
  // tronera (+X): hueco oscuro con marco y visera
  const slitY = 0.25;
  mesh(bunk, roundedBox(0.08, 0.15, 0.36, 0.02, 1), mSlot, [0.335, slitY, 0]).userData.noOutline = true;
  bake(bunk, mRoof, (g) => {
    mesh(g, roundedBox(0.1, 0.035, 0.4, 0.01, 1), mRoof, [0.375, slitY + 0.09, 0], [0, 0, -0.15]);
    mesh(g, roundedBox(0.08, 0.028, 0.38, 0.01, 1), mRoof, [0.37, slitY - 0.085, 0]);
  });
  // tirador asomado: casco, ojos y cejas en la ranura
  const gunner = grp(bunk, [0.35, slitY + 0.005, 0.04]);
  const gIn = grp(gunner);
  mesh(gIn, new THREE.SphereGeometry(0.09, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), mHelmet, [-0.02, 0.035, 0], [0, 0, -0.2], [1.2, 0.5, 1.25]);
  const eyes = [];
  for (const sz of [-1, 1]) {
    const e = grp(gIn, [0.02, -0.008, sz * 0.048]);
    mesh(e, sph(0.04, 14, 10), mWhite, [0, 0, 0], [0, 0, 0], [0.55, 1, 0.85]).userData.noOutline = true;
    const p = mesh(e, sph(0.018, 10, 8), mPupil, [0.018, 0, 0], [0, 0, 0], [0.5, 1, 1]); p.userData.noOutline = true;
    eyes.push({ e, p });
  }
  bake(gIn, mBrow, (g) => { for (const sz of [-1, 1]) mesh(g, capsule(0.008, 0.03, 3, 6), mBrow, [0.03, 0.04, sz * 0.048], [Math.PI / 2 + sz * 0.3, 0, 0], [1, 1, 1]); }, { noOutline: true });
  // fusil
  const rifle = grp(bunk, [0.36, slitY - 0.035, -0.09]);
  const rIn = grp(rifle);
  mesh(rIn, cyl(0.016, 0.018, 0.26, 12), mMetal, [0.13, 0, 0], [0, 0, Math.PI / 2]);
  mesh(rIn, roundedBox(0.04, 0.038, 0.036, 0.008, 1), mMetal, [0.26, 0, 0]);
  bake(rIn, mSlot, (g) => { for (const x of [0.25, 0.265]) mesh(g, roundedBox(0.005, 0.032, 0.03, 0.001, 1), mSlot, [x, 0, 0]); }, { noOutline: true });
  mesh(rIn, roundedBox(0.008, 0.025, 0.008, 0.002, 1), mMetalL, [0.23, 0.02, 0]);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.29, 0, 0); rIn.add(muzzle);
  const flash = grp(rIn, [0.31, 0, 0]);
  const fStar = mesh(flash, starGeo(0.17, 0.06, 7), mFlash, [0.03, 0, 0], [0, -0.6, 0]);
  mesh(flash, sph(0.05, 12, 8), mFlashCore, [0.02, 0, 0], [0, 0, 0], [1.8, 1, 1.2]);
  flash.visible = false;
  // sacos terreros alrededor de la base (lado frente/cámara)
  bake(body, mSand, (g) => {
    for (let i = 0; i < 9; i++) { const a = -Math.PI * 0.45 + i * Math.PI * 0.115; mesh(g, lumpy(capsule(0.05, 0.1, 6, 10), 0.05, 30, i), mSand, [Math.cos(a) * 0.45, 0.045, Math.sin(a) * 0.45], [Math.PI / 2, 0, -a], [1, 1, 0.62]); }
    for (let i = 0; i < 4; i++) { const a = Math.PI * 0.05 + i * Math.PI * 0.12; mesh(g, lumpy(capsule(0.05, 0.1, 6, 10), 0.05, 30, i + 9), mSand, [Math.cos(a) * 0.44, 0.12, Math.sin(a) * 0.44], [Math.PI / 2, 0, -a], [1, 1, 0.62]); }
  }, { outline: 0.008 });
  // red de camuflaje con hojas secas sobre el techo
  const R0 = rng(14);
  const la = [], lb = [];
  const tp = [[0.44, H + 0.0], [0.42, H + 0.05], [0.38, H + 0.09], [0.3, H + 0.125], [0.18, H + 0.165], [0.0, H + 0.185]];
  const netGeo = lathe(tp.map(([x, y]) => [x, y]).reverse().sort((p, q) => p[1] - q[1]), 20, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9);
  const np = netGeo.attributes.position;
  for (let i = 0; i < np.count; i++) { const y = np.getY(i); if (y < H + 0.06) { const a = Math.atan2(np.getZ(i), np.getX(i)); const back = Math.max(0, -Math.cos(a)); np.setY(i, y - (Math.sin(a * 7) * 0.5 + 0.5) * 0.04 - back * 0.12); np.setX(i, np.getX(i) * (1 + back * 0.04)); np.setZ(i, np.getZ(i) * (1 + back * 0.04)); } }
  netGeo.computeVertexNormals();
  mesh(bunk, netGeo, mNet).userData.outlineThickness = 0.006;
  const LG = leafGeo(0.08, 0.03, 6);
  for (let i = 0; i < 100; i++) { const a = 1.0 + R0() * (Math.PI * 2 - 2.0), rr = 0.06 + Math.sqrt(R0()) * 0.4; const u = (rr - 0.03) / 0.43; const y = H + 0.19 - u * u * 0.2 - (u > 0.85 ? 0.05 : 0); (i % 3 ? la : lb).push(xf(LG, [Math.cos(a) * rr, y, Math.sin(a) * rr], [R0() * 0.8 + Math.PI / 2, a, R0() * 3, 'YXZ'], 0.8 + R0() * 0.6)); }
  mesh(bunk, merge(la), mLeafA).userData.outlineThickness = 0.004;
  mesh(bunk, merge(lb), mLeafB).userData.outlineThickness = 0.004;
  // periscopio y antena con banderín
  const peri = grp(bunk, [-0.08, H + 0.1, 0.1]);
  mesh(peri, cyl(0.022, 0.022, 0.16, 12), mMetal, [0, 0.08, 0]);
  mesh(peri, roundedBox(0.07, 0.04, 0.04, 0.01, 1), mMetal, [0.02, 0.17, 0]);
  const periL = mesh(peri, roundedBox(0.006, 0.026, 0.03, 0.004, 1), mGlass, [0.056, 0.17, 0]);
  const ant = grp(bunk, [-0.18, H + 0.08, -0.14]);
  mesh(ant, cyl(0.006, 0.008, 0.4, 6), mMetalL, [0, 0.2, 0]);
  const flag = grp(ant, [0, 0.36, 0]);
  const flagM = mesh(flag, new THREE.PlaneGeometry(0.12, 0.07, 6, 2), mFlag, [0.06, 0, 0]);
  const fp = flagM.geometry.attributes.position, fp0 = fp.array.slice();
  // escotilla trasera
  mesh(bunk, roundedBox(0.03, 0.18, 0.13, 0.01, 1), mMetal, [-0.36, 0.1, 0], [0, 0, 0.05]);
  bake(bunk, mMetalL, (g) => rivets(g, mMetalL, [[-0.34, 0.17, 0.05], [-0.34, 0.17, -0.05], [-0.34, 0.03, 0.05], [-0.34, 0.03, -0.05]], 0.008), { noOutline: true });
  const dust = [];
  for (let i = 0; i < 4; i++) { const d = mesh(bunk, lumpy(sph(0.05, 12, 8), 0.2, 40, i), mDust.clone()); d.userData.noOutline = true; d.visible = false; dust.push(d); }

  finish(root, 0.012);
  report(root, 'bunker_tirador');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.45, hurt: 0.3, place: 0.5 });
  const T0 = 0.16;
  return {
    root, muzzle, play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.15 + SPIN, 0); body.scale.set(1, 1, 1);
      bunk.position.set(0, 0, 0); bunk.rotation.set(0, 0, 0); bunk.scale.set(1, 1, 1);
      // --- idle: los ojos vigilan, el periscopio barre, el banderín ondea ---
      const look = Math.sin(t * 0.8) * 0.7 + Math.sin(t * 2.1) * 0.3;
      eyes.forEach(({ e, p }) => { p.position.z = look * 0.01; e.scale.set(1, 1, 1); });
      gIn.position.set(0, Math.sin(t * 1.5) * 0.003, look * 0.02);
      peri.rotation.y = Math.sin(t * 0.4) * 1.2;
      periL.visible = true;
      for (let i = 0; i < fp.count; i++) { const x = fp0[i * 3]; fp.setZ(i, Math.sin(t * 6 - x * 40) * 0.012 * (x + 0.06) * 8); }
      fp.needsUpdate = true;
      flag.rotation.y = Math.sin(t * 0.7) * 0.3;
      rIn.position.set(0, 0, 0); rifle.rotation.set(0, look * 0.06, 0);
      flash.visible = false; dust.forEach((d) => (d.visible = false));
      let blink = blinkAt(t, seed), wide = 1;

      const s = st.get('shoot');
      if (s != null) {
        rIn.position.x = kf(s, [[0, 0], [T0, 0.01], [T0 + 0.02, -0.06], [T0 + 0.15, 0], [0.45, 0]]);
        rifle.rotation.z = kf(s, [[0, 0], [T0, 0], [T0 + 0.03, 0.12], [T0 + 0.15, 0], [0.45, 0]]);
        const sq = kf(s, [[0, 1], [T0, 0.97], [T0 + 0.03, 1.04], [T0 + 0.12, 0.99], [0.45, 1]]);
        bunk.scale.set(2 - sq, sq, 2 - sq);
        bunk.rotation.z = kf(s, [[0, 0], [T0, 0], [T0 + 0.03, 0.02], [0.3, 0], [0.45, 0]]);
        blink = Math.max(blink, kf(s, [[0, 0], [T0 - 0.04, 0.6], [T0, 0.7], [T0 + 0.02, 0], [0.45, 0]]));
        if (s > T0 + 0.02) wide = kf(s, [[T0 + 0.02, 1.3], [0.45, 1]]);
        if (s > T0 && s < T0 + 0.1) { flash.visible = true; const u = (s - T0) / 0.1; flash.scale.setScalar(1.0 + u * 0.8); fStar.rotation.z = u; mFlash.opacity = 1 - u * 0.6; mFlashCore.opacity = 1 - u; }
        if (s > T0) dust.forEach((d, i) => { const u = (s - T0) / 0.29; d.visible = u < 1; d.position.set(0.3 + (i % 2) * 0.05, H + 0.02 - u * 0.15, (i - 1.5) * 0.18); d.scale.setScalar(0.4 + u * 0.8); d.material.opacity = 0.7 * (1 - u); });
      }
      const h = st.get('hurt');
      if (h != null) {
        bunk.position.z += wobble(h, 60, 10) * 0.012; bunk.rotation.x += wobble(h, 45, 9) * 0.015;
        blink = 0; wide = 1.4;
        dust.forEach((d, i) => { const u = h / 0.3; d.visible = true; d.position.set(Math.cos(i * 1.6) * 0.3, H - u * 0.1, Math.sin(i * 1.6) * 0.3); d.scale.setScalar(0.3 + u * 0.7); d.material.opacity = 0.6 * (1 - u); });
      }
      const p = st.get('place');
      if (p != null) {
        body.position.y += kf(p, [[0, 0.8], [0.14, 0], [0.5, 0]]);
        const sy = kf(p, [[0, 1.15], [0.14, 1.1], [0.2, 0.78], [0.3, 1.06], [0.4, 0.98], [0.5, 1]]);
        body.scale.set(2 - sy, sy, 2 - sy);
        if (p < 0.2) blink = 1;
      }
      eyes.forEach(({ e }) => { e.scale.set(1, wide * Math.max(0.1, 1 - blink), wide); });
    },
  };
}

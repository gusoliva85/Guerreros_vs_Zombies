// "Bombero de Cubierta" — bombero naval chibi con casco rojo de ala larga, escudo con ancla, cresta de
// latón y bigotito; chaquetón azul marino con bandas reflectantes y manguera enrollada a la espalda.
// Sujeta una lanza de latón con las dos manos. Disparo: chorro a presión que lo empuja hacia atrás
// (talones que patinan, mejillas infladas). Idle: gotea la boquilla, comprueba la presión, se seca la frente.
import {
  THREE, toon, glow, roundedBox, capsule, paintedTexture, PAL,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { openMouth, report, bake } from './_comun2.js';
import { NAV, navMats, marinero, navArms, handBaked, plainTex, waterMats, dropGeo } from './_naval.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const M = navMats('mang', { skin: 0xf2c09a });
  const coatTex = plainTex('mangCoat', '#22385e', {
    folds: 10, seamsU: [0.25],
    extra: (g, s) => {
      for (const v of [0.18, 0.5]) { g.fillStyle = '#e8c020'; g.fillRect(0, s * (1 - v) - 10, s, 20); g.fillStyle = '#d8dde4'; g.fillRect(0, s * (1 - v) - 4, s, 8); }
      g.fillStyle = '#c8cdd4'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(s * 0.27, s * (0.25 + i * 0.13), 6, 0, 7); g.fill(); }
    },
  });
  M.shirt = toon(0xffffff, { map: coatTex, rimStrength: 0.15 });
  const mSleeve = toon(0xffffff, { map: rep(paintedTexture('mangSleeve', 64, (g, s) => { g.fillStyle = '#22385e'; g.fillRect(0, 0, s, s); g.fillStyle = '#e8c020'; g.fillRect(0, s * 0.55, s, s * 0.16); g.fillStyle = '#d8dde4'; g.fillRect(0, s * 0.6, s, s * 0.06); }), 1, 1) });
  const mHelm = toon(0xd8261e, { rim: 0xffc0b0, rimStrength: 0.4 });
  const mHelmD = toon(0xa01810);
  const shieldTex = paintedTexture('mangShield', 128, (g, s) => {
    g.fillStyle = '#f2f0e8'; g.fillRect(0, 0, s, s);
    g.strokeStyle = '#1e2a4a'; g.lineWidth = 9; g.lineCap = 'round';
    const cx = s / 2, cy = s * 0.52;
    g.beginPath(); g.moveTo(cx, cy - 34); g.lineTo(cx, cy + 30); g.stroke();
    g.beginPath(); g.arc(cx, cy + 6, 26, 0.25, Math.PI - 0.25); g.stroke();
    g.beginPath(); g.moveTo(cx - 18, cy - 18); g.lineTo(cx + 18, cy - 18); g.stroke();
    g.fillStyle = '#d8261e'; g.font = `bold ${s * 0.2}px Arial Black, Arial`; g.textAlign = 'center'; g.fillText('6', s * 0.82, s * 0.3);
    g.strokeStyle = '#c89a2a'; g.lineWidth = 8; g.strokeRect(4, 4, s - 8, s - 8);
  });
  const mShield = toon(0xffffff, { map: shieldTex });
  const mHose = toon(0xc89a5a, { rim: 0xffe8c0, rimStrength: 0.2 });
  const mHoseD = toon(0x8a6a3a);
  const mStache = toon(0x6a3a1e);
  const mGlove = toon(0x3a3a40, { rimStrength: 0.25 });
  const W = waterMats();
  const mStream = glow(0xbfeaff, 1.5, { transparent: true, opacity: 0.85, depthWrite: false });

  // ---------- Cuerpo ----------
  const H = marinero(body, M, {
    R: 0.185, girth: 1.08,
    prof: [[0, -0.02], [0.11, -0.02], [0.148, 0.03], [0.158, 0.1], [0.152, 0.17], [0.124, 0.225], [0.072, 0.262], [0, 0.272]],
    face: {
      eyeSize: 0.062, eyeGap: 0.074, eyeY: -0.04, iris: 0x2a3a5a, lid: 0.36, lidTilt: -0.1,
      browMat: mStache, browY: 0.24, browX: 0.4, browTilt: -0.3, browLen: 0.055, browThick: 0.016,
      noseR: 0.036, noseY: -0.2, mouth: null,
    },
  });
  const { torso, head, F, R } = H;
  const mouth = openMouth(F, { y: -0.44, w: 0.045, h: 0.032, bottomTeeth: false, open: 0.3 });
  const stache = grp(F.face); F.place(stache, 0, -0.32, 0.0);
  bake(stache, mStache, (g) => { for (const s of [-1, 1]) mesh(g, lumpy(capsule(0.022, 0.04, 4, 8), 0.1, 60), mStache, [s * 0.035, -0.006, 0], [0, 0, s * 1.2]); }, { outline: 0.006 });
  // cuello alto del chaquetón
  mesh(torso, cyl(0.085, 0.1, 0.05, 20, true), M.shirt, [0.01, 0.262, 0]).userData.outlineThickness = 0.007;
  // casco de bombero naval
  const helm = grp(head, [-0.01, R * 0.25, 0], [0, 0, 0.1]);
  mesh(helm, new THREE.SphereGeometry(R * 1.12, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), mHelm, [0, 0, 0], [0, 0, 0], [1.05, 0.95, 1.0]);
  mesh(helm, lathe([[R * 1.08, 0.01], [R * 1.25, -0.005], [R * 1.42, -0.03], [R * 1.4, -0.04], [R * 1.06, -0.012]], 30), mHelmD, [-0.05, 0, 0], [0, 0, 0.12], [1.15, 1, 1]);
  mesh(helm, roundedBox(R * 1.6, 0.04, 0.035, 0.016, 2), M.brass, [-0.02, R * 1.03, 0], [0, 0, 0]);
  const shield = grp(helm, [R * 1.05, R * 0.55, 0], [0, 0, -0.35]);
  mesh(shield, roundedBox(0.1, 0.11, 0.012, 0.02, 2), mShield, [0, 0, 0], [0, Math.PI / 2, 0]);
  // manguera enrollada a la espalda
  const coil = grp(torso, [-0.2, 0.14, 0], [0, 0, 0.1]);
  bake(coil, mHose, (g) => { for (let i = 0; i < 3; i++) mesh(g, torus(0.1 - i * 0.004, 0.022, 8, 24), mHose, [-0.012 * i, 0, 0], [0, Math.PI / 2, 0]); });
  mesh(coil, cyl(0.06, 0.06, 0.06, 16), mHoseD, [0.03, 0, 0], [0, 0, Math.PI / 2]);
  // lanza (boquilla) de latón
  const noz = grp(torso, [0.24, 0.08, 0.06]);
  const nozA = grp(noz);
  mesh(nozA, cyl(0.04, 0.03, 0.06, 14), M.brass, [-0.02, 0, 0], [0, 0, Math.PI / 2]);
  mesh(nozA, cyl(0.028, 0.016, 0.18, 14), M.brass, [0.1, 0, 0], [0, 0, Math.PI / 2]);
  mesh(nozA, roundedBox(0.04, 0.05, 0.03, 0.01, 1), mHelm, [0.02, 0.045, 0]);       // palanca roja
  mesh(nozA, torus(0.03, 0.006, 6, 16), mHoseD, [0.03, 0, 0], [0, Math.PI / 2, 0]).userData.noOutline = true;
  // tramo de manguera: rollo → boquilla
  mesh(torso, tube([[-0.2, 0.06, 0.08], [-0.12, -0.04, 0.2], [0.08, -0.02, 0.2], [0.2, 0.06, 0.08], [0.23, 0.08, 0.06]], 0.024, 30, 8), mHose);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.2, 0, 0); nozA.add(muzzle);
  // chorro: columna + gotas
  const jet = grp(nozA, [0.19, 0, 0]);
  const col = mesh(jet, cyl(0.045, 0.026, 1, 12, true), W.water, [0.5, 0, 0], [0, 0, Math.PI / 2]); col.userData.noOutline = true;
  const drops = [];
  for (let i = 0; i < 5; i++) { const d = mesh(jet, dropGeo(), W.drop, [0, 0, 0], [0, 0, -Math.PI / 2], 0.06); d.userData.noOutline = true; drops.push(d); }
  const drip = mesh(nozA, dropGeo(), W.drop, [0.19, -0.03, 0], [0, 0, 0], 0.035); drip.userData.noOutline = true;
  // manos (guantes)
  const handR = handBaked(nozA, mGlove, 0.046, 1, [-0.01, -0.03, 0.04]);
  handR.rotation.set(0.5, 0, 0);
  const handL = handBaked(nozA, mGlove, 0.046, -1, [0.08, 0.01, -0.035]);
  handL.rotation.set(-0.6, 0, 0.2);
  const [armR, armL] = navArms(body, H, M, handR, handL, { r: 0.038, sleeve: 0.62, sleeveR: 1.2, sleeveMat: mSleeve, skinMat: mSleeve, cuff: mGlove, cuffR: 0.045 });

  finish(root);
  report(root, 'manguera');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.35, hurt: 0.3, place: 0.42 });
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.4, 0); body.scale.set(1, 1, 1);
      // --- idle: listo con la lanza, golpecito de impaciencia, gota que cae ---
      const br = Math.sin(t * 2.4);
      torso.rotation.set(br * 0.02, 0, -0.05 + br * 0.015);
      torso.scale.set(1 + br * 0.01, 1 + br * 0.02, 1 + br * 0.01);
      noz.position.set(0.24, 0.08, 0.06); noz.rotation.set(0, 0, 0.05 + Math.sin(t * 1.6) * 0.04);
      nozA.position.set(0, 0, 0);
      head.rotation.set(0.04, -0.25, -0.05 + Math.sin(t * 1.2) * 0.03);
      helm.rotation.set(0, 0, 0.1); helm.position.y = R * 0.25;
      const du = (t * 0.9) % 1; drip.position.set(0.19, -0.03 - du * du * 0.25, 0); drip.scale.setScalar(du < 0.85 ? 0.035 : 0.035 * (1 - du) / 0.15);
      let blink = blinkAt(t, seed), mo = 0.2, mw = 1, jetK = 0, puff = 0;
      const s = st.get('shoot');
      if (s != null) {
        jetK = kf(s, [[0, 0], [0.04, 1], [0.24, 1], [0.35, 0]]);
        const push = kf(s, [[0, 0], [0.05, 0.06], [0.24, 0.05], [0.35, 0]]);
        body.position.x -= push * 0.6;
        torso.rotation.z += push * 2.4;
        nozA.position.x -= push * 0.5;
        noz.rotation.z += wobble(s, 60, 6) * 0.06 + push;
        helm.position.y += kf(s, [[0, 0], [0.05, 0.03], [0.2, 0.01], [0.35, 0]]);
        helm.rotation.z += push * 2;
        blink = 0.55; puff = kf(s, [[0, 0], [0.05, 1], [0.25, 1], [0.35, 0]]);
        mo = 0.12; mw = 0.7;
      }
      jet.visible = jetK > 0.01; drip.visible = !jet.visible;
      if (jet.visible) {
        const len = 0.25 + jetK * 0.95;
        col.scale.set(1 + Math.sin(t * 50) * 0.08, len, 1 + Math.cos(t * 45) * 0.08); col.position.x = len / 2;
        drops.forEach((d, i) => { const u = (t * 3 + i / 5) % 1; d.position.set(u * len, Math.sin(i * 2.3) * 0.04 * u, Math.cos(i * 1.7) * 0.04 * u); d.scale.setScalar(0.06 + 0.05 * u); });
        W.water.opacity = 0.85 * Math.min(1, jetK * 1.5);
      }
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        torso.rotation.z += kf(h, [[0, 0], [0.05, 0.15], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]]));
        mo = 1; mw = 1;
        helm.position.y += kf(h, [[0, 0], [0.06, 0.05], [0.3, 0]]);
      }
      placePose(body, st.get('place'));
      F.blink(blink);
      mouth.set(mo, mw);
      // mejillas infladas al aguantar la presión
      head.scale.set(1 + puff * 0.03, 1, 1 + puff * 0.06);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

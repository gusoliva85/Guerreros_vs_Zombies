// "Arponera Marina" — marinera chibi pelirroja con trenza, gorra de marinero ladeada y una tirita en la
// mejilla. Maneja un arpón de cubierta montado en pedestal (cañón con zunchos de latón, carrete de cuerda
// y arpón con punta de flecha roja). Dispara: el arpón sale disparado, el cañón culatea y ella sale
// despedida hacia atrás; después recarga un arpón nuevo. Idle: apunta guiñando un ojo, se acomoda la gorra.
import {
  THREE, toon, glow, roundedBox, capsule, paintedTexture, PAL,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { lashes, openMouth, report, bake } from './_comun2.js';
import { NAV, navMats, marinero, sailorCollar, dixieHat, navArms, handBaked, ropeTex } from './_naval.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const crew = grp(body, [-0.13, 0, 0]);

  // ---------- Materiales ----------
  const M = navMats('arpo', { skin: 0xf9cfae });
  const mHair = toon(0xd8562a, { rim: 0xffc08a, rimStrength: 0.4 });
  const mHairD = toon(0xa83a1a);
  const mLash = toon(0x1a1220);
  const mBand = toon(0xf2d0b0, { rimStrength: 0.1 });
  const gunTex = paintedTexture('arpoGun', 256, (g, s) => {
    g.fillStyle = '#5a6a80'; g.fillRect(0, 0, s, s);
    const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 1.2;
    for (let i = 0; i < 20; i++) { const x = (i * 71) % s, y = (i * 37) % s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14, y + 2); g.stroke(); }
    g.fillStyle = 'rgba(120,60,30,0.35)'; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc((i * 53) % s, (i * 91) % s, 4 + (i % 3) * 3, 0, 7); g.fill(); }
    g.fillStyle = '#f3f1ea'; g.font = `bold ${s * 0.16}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('ARP-6', s * 0.5, s * 0.5);
  });
  const mGun = toon(0xffffff, { map: gunTex, rim: 0xc8e0ff, rimStrength: 0.45 });
  const mGunD = toon(0x34404e, { rim: 0xa8c8ff, rimStrength: 0.35 });
  const mWood = toon(0x9a5a2a); const mWoodD = toon(0x6a3a1a);
  const mSteel = toon(0xb8c4d0, { rim: 0xffffff, rimStrength: 0.6 });
  const mTip = toon(0xe0302a, { rim: 0xffd0c0, rimStrength: 0.4 });
  const mRope = toon(0xffffff, { map: rep(ropeTex(), 10, 1) });
  const mFlash = glow(0xfff0c0, 3, { transparent: true, additive: true, depthWrite: false });
  const mSpray = glow(0xd8f4ff, 1.4, { transparent: true, opacity: 0.8, depthWrite: false });

  // ---------- Marinera ----------
  const H = marinero(crew, M, {
    R: 0.19, girth: 0.96,
    face: {
      eyeSize: 0.066, eyeGap: 0.078, eyeY: -0.02, iris: 0x2a7a5a, pupil: 0.82, lid: 0.42, lidTilt: 0.1,
      browMat: mHair, browY: 0.3, browX: 0.42, browTilt: -0.15, browLen: 0.05, browThick: 0.012,
      noseR: 0.026, noseY: -0.18, blushSize: 0.9, mouth: null,
    },
  });
  const { torso, head, F, R } = H;
  lashes(F, mLash, { size: 0.066 });
  const mouth = openMouth(F, { y: -0.4, x: -0.06, w: 0.05, h: 0.034, roll: 0.25, bottomTeeth: false, open: 0.5 });
  sailorCollar(torso, M, H.top, { key: 'arpo', girth: 0.96 });
  // cinturón con hebilla de ancla
  mesh(torso, torus(0.142, 0.016, 6, 30), M.dark, [0, 0.03, 0], [Math.PI / 2, 0, 0], [0.97, 1.02, 1]);
  mesh(torso, roundedBox(0.016, 0.04, 0.05, 0.008, 1), M.brass, [0.142, 0.03, 0]).userData.outlineThickness = 0.005;
  // tirita en la mejilla (lado cámara)
  const bandaid = F.place(mesh(F.face, roundedBox(0.05, 0.022, 0.008, 0.008, 1), mBand), -0.55, -0.12, 0.002, 0.5);
  bandaid.userData.outlineThickness = 0.004;
  // pelo: casquete + flequillo + trenza larga
  const hair = grp(head);
  bake(hair, mHair, (g) => {
    mesh(g, lumpy(new THREE.SphereGeometry(R * 1.05, 26, 14, -Math.PI * 0.72, Math.PI * 1.44, 0, Math.PI * 0.62), 0.05, 30), mHair, [-0.01, 0.0, 0], [0, 0, 0.12]);
    mesh(g, lumpy(new THREE.SphereGeometry(R * 1.07, 18, 8, Math.PI * 0.72, Math.PI * 0.56, Math.PI * 0.1, Math.PI * 0.2), 0.08, 40), mHair, [0, 0.0, 0], [0, 0, -0.05]);
  }, { outline: 0.008 });
  const braid = grp(head, [-R * 0.85, -0.02, -0.06], [0.3, 0, 0.6]);
  bake(braid, mHair, (g) => {
    mesh(g, lumpy(capsule(0.042, 0.06, 6, 10), 0.1, 60), mHair, [0, -0.06, 0]);
    mesh(g, lumpy(capsule(0.034, 0.05, 6, 10), 0.1, 60, 2), mHair, [0, -0.15, 0]);
    mesh(g, new THREE.ConeGeometry(0.035, 0.07, 8), mHair, [0, -0.25, 0], [Math.PI, 0, 0]);
  });
  mesh(braid, torus(0.03, 0.01, 6, 14), M.red, [0, -0.2, 0], [Math.PI / 2, 0, 0]);
  // gorra de marinero ladeada
  const hat = dixieHat(head, M, R * 0.86, [-0.02, R * 0.74, 0.02], [0.2, 0, 0.18]);

  // ---------- Arpón de cubierta ----------
  const mount = grp(body, [0.12, 0, 0.02]);
  // pedestal con base atornillada
  bake(mount, mGunD, (g) => { mesh(g, cyl(0.1, 0.12, 0.04, 20), mGunD, [0, 0.02, 0]); mesh(g, cyl(0.035, 0.045, 0.24, 14), mGunD, [0, 0.16, 0]); });
  bake(mount, M.brass, (g) => { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; mesh(g, cyl(0.012, 0.012, 0.012, 8), M.brass, [Math.cos(a) * 0.085, 0.045, Math.sin(a) * 0.085]); } mesh(g, torus(0.04, 0.008, 6, 16), M.brass, [0, 0.27, 0], [Math.PI / 2, 0, 0]); }, { noOutline: true });
  const yoke = grp(mount, [0, 0.29, 0]);
  mesh(yoke, roundedBox(0.06, 0.05, 0.13, 0.015, 2), mGunD, [0, 0.01, 0]);
  const gun = grp(yoke, [0, 0.05, 0]);
  // cañón + zunchos de latón
  mesh(gun, cyl(0.045, 0.05, 0.36, 18), mGun, [0.06, 0, 0], [0, 0, Math.PI / 2]);
  bake(gun, M.brass, (g) => { for (const x of [-0.1, 0.06, 0.22]) mesh(g, torus(0.05, 0.011, 6, 20), M.brass, [x, 0, 0], [0, Math.PI / 2, 0]); }, { outline: 0.005 });
  bake(gun, mGunD, (g) => {
    mesh(g, cyl(0.055, 0.045, 0.05, 18), mGunD, [0.25, 0, 0], [0, 0, Math.PI / 2]);
    mesh(g, roundedBox(0.012, 0.05, 0.012, 0.004, 1), mGunD, [0.18, 0.07, 0]);
    mesh(g, cyl(0.07, 0.07, 0.008, 18), mGunD, [-0.04, -0.01, 0.12], [Math.PI / 2, 0, 0]);
  });
  // culata de madera + empuñadura
  bake(gun, mWood, (g) => {
    mesh(g, roundedBox(0.16, 0.07, 0.06, 0.025, 2), mWood, [-0.17, -0.03, 0], [0, 0, 0.15]);
    mesh(g, roundedBox(0.03, 0.09, 0.05, 0.012, 2), mWood, [-0.12, -0.08, 0], [0, 0, -0.3]);
  });
  // carrete de cuerda al costado (lado cámara)
  const reel = grp(gun, [-0.04, -0.01, 0.09]);
  mesh(reel, cyl(0.055, 0.055, 0.05, 18), mRope, [0, 0, 0], [Math.PI / 2, 0, 0]);
  // arpón (se dispara)
  const harp = grp(gun, [0.27, 0, 0]);
  mesh(harp, cyl(0.012, 0.012, 0.22, 8), mSteel, [-0.03, 0, 0], [0, 0, Math.PI / 2]);
  const tip = grp(harp, [0.1, 0, 0]);
  bake(tip, mTip, (g) => {
    mesh(g, new THREE.ConeGeometry(0.035, 0.1, 4), mTip, [0.04, 0, 0], [0, 0, -Math.PI / 2], [1, 1, 0.45]);
    for (const a of [0.75, -0.75]) mesh(g, new THREE.ConeGeometry(0.02, 0.07, 4), mTip, [-0.005, a * 0.03, 0], [0, 0, Math.PI / 2 - a], [1, 1, 0.4]);
  }, { outline: 0.006 });
  // cuerda del carrete al arpón (se re-dibuja: tubo con 3 puntos fijos -> malla estirada)
  const rope = mesh(gun, tube([[0, 0, 0], [0.5, -0.06, 0], [1, 0, 0]], 0.006, 12, 4), mRope);
  rope.userData.noOutline = true;
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.32, 0, 0); gun.add(muzzle);
  // fogonazo de aire comprimido + rociada
  const blast = grp(gun, [0.3, 0, 0]);
  mesh(blast, sph(0.05, 12, 8), mFlash, [0.02, 0, 0], [0, 0, 0], [1.6, 1, 1]).userData.noOutline = true;
  const spray = bake(blast, mSpray, (g) => { for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; mesh(g, sph(0.022, 8, 6), mSpray, [0.03, Math.cos(a) * 0.06, Math.sin(a) * 0.06]); } }, { noOutline: true });
  blast.visible = false;

  // ---------- Manos y brazos ----------
  const handR = handBaked(gun, M.skin, 0.045, 1, [-0.115, -0.11, 0.045]);
  handR.rotation.set(0, 0, -0.3);
  const handL = handBaked(gun, M.skin, 0.045, -1, [-0.03, 0.04, -0.055]);
  handL.rotation.set(-0.6, 0, 0.4);
  const [armR, armL] = navArms(body, H, M, handR, handL, { r: 0.034 });

  finish(root);
  report(root, 'arponero');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.4, hurt: 0.3, place: 0.42 });
  const A = new THREE.Vector3(), B = new THREE.Vector3();
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.35, 0); body.scale.set(1, 1, 1);
      crew.position.set(-0.13, 0, 0); crew.rotation.set(0, 0, 0);
      // --- idle: apunta con calma, barre el horizonte, guiña un ojo y se acomoda la gorra ---
      const br = Math.sin(t * 2.2);
      torso.rotation.set(br * 0.02, 0, -0.08 + br * 0.015);
      torso.scale.set(1 + br * 0.01, 1 + br * 0.02, 1 + br * 0.01);
      const scan = Math.sin(t * 0.7) * 0.12 + Math.sin(t * 1.9) * 0.03;
      yoke.rotation.set(0, scan, 0);
      gun.rotation.set(0, 0, 0.06 + Math.sin(t * 1.1) * 0.03);
      gun.position.set(0, 0.05, 0);
      head.rotation.set(0.05, -0.15 + scan * 0.6, -0.12 + Math.sin(t * 1.3) * 0.03);
      const cyc = (t % 5.5) / 5.5;
      const wink = kf(cyc, [[0, 0], [0.55, 0], [0.6, 1], [0.75, 1], [0.8, 0], [1, 0]]);
      hat.rotation.set(0.2 + wink * 0.08, 0, 0.18 + Math.sin(t * 2.2) * 0.02);
      hat.position.set(-0.02, R * 0.74, 0.02);
      braid.rotation.set(0.3 + Math.sin(t * 2.2 + 1) * 0.08, 0, 0.6 + Math.sin(t * 1.7) * 0.06);
      harp.position.set(0.27, 0, 0); harp.visible = true; harp.scale.setScalar(1);
      reel.rotation.z = 0;
      let blink = blinkAt(t, seed);
      let lidR = wink, mo = 0.45 + wink * 0.2, mw = 1;
      blast.visible = false;

      // --- disparo: el arpón sale, culatazo, ella se va hacia atrás; recarga ---
      const s = st.get('shoot');
      if (s != null) {
        const fly = kf(s, [[0, 0], [0.04, 0], [0.12, 1]]);
        harp.position.x = 0.27 + fly * 1.6;
        harp.visible = s < 0.13 || s > 0.3;
        if (s > 0.3) { harp.position.x = 0.27 - kf(s, [[0.3, 0.25], [0.38, 0]]); harp.scale.setScalar(kf(s, [[0.3, 0.3], [0.36, 1]])); }
        reel.rotation.z = -kf(s, [[0, 0], [0.04, 0], [0.2, 8], [0.4, 8.5]]);
        const kick = kf(s, [[0, 0], [0.03, -0.05], [0.07, 0.4], [0.18, 0.12], [0.3, -0.04], [0.4, 0]]);
        gun.rotation.z += kick;
        gun.position.x -= kf(s, [[0, 0], [0.04, 0], [0.07, 0.07], [0.25, 0.01], [0.4, 0]]);
        crew.position.x -= kf(s, [[0, 0], [0.05, 0], [0.09, 0.07], [0.28, 0.02], [0.4, 0]]);
        crew.rotation.z += kf(s, [[0, 0], [0.05, -0.05], [0.09, 0.22], [0.25, 0.05], [0.4, 0]]);
        hat.position.y += kf(s, [[0, 0], [0.07, 0], [0.12, 0.07], [0.22, 0], [0.4, 0]]);
        hat.rotation.z += kf(s, [[0, 0], [0.07, 0], [0.13, 0.35], [0.26, -0.08], [0.4, 0]]);
        lidR = kf(s, [[0, 1], [0.05, 1], [0.08, 0], [0.4, 0]]);
        blink = s > 0.05 && s < 0.08 ? 0.4 : 0;
        mo = kf(s, [[0, 0.3], [0.06, 0.3], [0.1, 1.2], [0.3, 0.9], [0.4, 0.45]]); mw = 1.2;
        if (s > 0.04 && s < 0.14) { blast.visible = true; const u = (s - 0.04) / 0.1; blast.scale.setScalar(0.6 + u * 1.2); mFlash.opacity = 1 - u; mSpray.opacity = 0.9 * (1 - u); spray.position.x = u * 0.12; }
      }
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        crew.rotation.z += kf(h, [[0, 0], [0.05, 0.16], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]])); lidR = 0;
        mo = 1.1; mw = 0.8;
        hat.position.y += kf(h, [[0, 0], [0.06, 0.05], [0.2, 0]]);
      }
      placePose(body, st.get('place'));
      F.blink(blink);
      // guiño: ojo derecho (lado cámara) cerrado
      const eR = F.eyeL; eR.scale.y = Math.max(0.08, eR.scale.y * (1 - lidR * 0.92));
      mouth.set(mo, mw);
      body.updateWorldMatrix(true, true);
      // cuerda: del carrete a la cola del arpón (estirada en espacio del cañón)
      reel.getWorldPosition(A); gun.worldToLocal(A);
      harp.getWorldPosition(B); gun.worldToLocal(B); B.x -= 0.13;
      rope.visible = harp.visible;
      rope.position.copy(A); rope.scale.set(Math.max(0.01, B.x - A.x), 1, 1);
      rope.position.z += 0.0; rope.rotation.set(0, Math.atan2(-(B.z - A.z), B.x - A.x), 0);
      armR.solve(); armL.solve();
    },
  };
}

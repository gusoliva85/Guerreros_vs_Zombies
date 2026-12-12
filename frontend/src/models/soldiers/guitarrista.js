// "Guitarrista de Choque" — cabo rockero de la banda militar: chaqueta de cuero con tachas sobre camuflaje,
// casco con stickers echado hacia atrás, pelos parados rosa chicle, anteojos aviador y una guitarra eléctrica
// con forma de fusil (culata-cuerpo, mástil-cañón con apagallamas en el clavijero, cargador de púas).
// idle: cabecea al ritmo con rasgueos cortos; 'shoot' = rasgueo enérgico: el mástil cabecea, los anteojos
// se le caen por la nariz y sale una nota rosa del clavijero (muzzle).
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture, camoTexture, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, tube, torus, starGeo,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { openMouth, setLid, stdReact, SPIN, report, sparkleGeo } from './_comun2.js';
import { helmetM1 } from './_comun3.js';
import {
  ROCK, beat, jacketTex, stickerHelmetTex, rocker, bandMats, shades, spikyHair, cable, slab, smoothShape, noteGeo, bake,
} from './_rock.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const M = bandMats('guitarrista', { seed: 21 });
  const mJacket = toon(0xffffff, { map: jacketTex('guitarrista', { seed: 21, patches: [
    { u: 0.12, v: 0.55, kind: 'bolt', color: '#ff4fb0', r: 0.05 },
    { u: 0.04, v: 0.72, kind: 'star', color: '#ffd23a', r: 0.04 },
  ] }), rim: 0x9aa8ff, rimStrength: 0.5 });
  const mHelmet = toon(0xffffff, { map: stickerHelmetTex('guitarrista', { seed: 4, stickers: [
    { u: 0.3, v: 0.55, kind: 'label', text: 'ROCK', bg: '#ff4fb0', color: '#1c1a22', r: 0.08, rot: -0.2 },
    { u: 0.42, v: 0.38, kind: 'bolt', color: '#ffd23a', bg: '#1c1a22', r: 0.07, rot: 0.3 },
    { u: 0.5, v: 0.62, kind: 'star', color: '#3ad8ff', bg: '#1c1a22', r: 0.06 },
    { u: 0.2, v: 0.32, kind: 'heart', color: '#e0303a', bg: '#f4f0e6', r: 0.06, rot: 0.4 },
    { u: 0.62, v: 0.45, kind: 'pick', color: '#8a4dff', bg: null, r: 0.07, text: '11', textColor: '#fff' },
  ] }), rimStrength: 0.4 });
  const mHelmetRim = toon(0x46521f);
  const mHair = toon(0xff4fb0, { rim: 0xffd0f0, rimStrength: 0.5 });
  const mBrow = toon(0x3a1a2a);
  const mBuckle = toon(ROCK.chrome, { rim: 0xffffff, rimStrength: 0.8 });
  const mBelt = toon(0x1c1a22, { rimStrength: 0.4 });
  const gtrTex = paintedTexture('gtrBody', 256, (g, s) => {
    const img = camoTexture(['#7a8a40', '#55602a', '#a3a462', '#3a4122'], 12).image;
    g.drawImage(img, 0, 0, s, s);
    const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, 'rgba(255,255,255,0.25)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    // rayo rosa de carreras
    g.fillStyle = '#ff4fb0'; g.strokeStyle = '#1c1a22'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(s * 0.05, s * 0.55); g.lineTo(s * 0.45, s * 0.42); g.lineTo(s * 0.42, s * 0.52); g.lineTo(s * 0.95, s * 0.36); g.lineTo(s * 0.55, s * 0.6); g.lineTo(s * 0.58, s * 0.5); g.lineTo(s * 0.05, s * 0.66); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#f2e6c8'; g.font = `900 ${s * 0.08}px Arial Black`; g.fillText('GVZ-6', s * 0.08, s * 0.85);
  });
  const mGtr = toon(0xffffff, { map: gtrTex, rim: 0xd8ffb0, rimStrength: 0.45 });
  const neckTex = paintedTexture('gtrNeck', 256, (g, s) => {
    g.fillStyle = '#3a2418'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? 'rgba(255,200,150,0.08)' : 'rgba(0,0,0,0.2)'; g.fillRect(0, (i * 37) % s, s, 2); }
    for (let i = 1; i < 14; i++) { const x = s * (1 - Math.pow(0.86, i)); g.fillStyle = '#d8dce6'; g.fillRect(x, 0, 3, s); }
    g.fillStyle = '#f4f0e6'; for (const i of [3, 5, 7, 9]) { const x = s * (1 - Math.pow(0.86, i - 0.5)); g.beginPath(); g.arc(x, s / 2, 6, 0, 7); g.fill(); }
  });
  const mNeck = toon(0xffffff, { map: neckTex, rimStrength: 0.3 });
  const mGun = toon(0x3e4552, { rim: 0xc8d8ff, rimStrength: 0.55 });
  const mGunL = toon(0x8a94a6, { rim: 0xffffff, rimStrength: 0.5 });
  const mPickup = toon(0x16141a, { rim: 0xff9ad8, rimStrength: 0.5 });
  const mGuard = toon(0xf4f0e6, { rimStrength: 0.3 });
  const mString = toon(0xf0f4ff, { rimStrength: 0.2 });
  const mStrap = toon(0x1c1a22, { rim: 0xff70d0, rimStrength: 0.5 });
  const mCable = toon(0x1e1e24, { rimStrength: 0.3 });
  const mPick = toon(0x8a4dff, { rim: 0xe0c0ff, rimStrength: 0.6 });
  const mNote = glow(0xff60c0, 2.8, { transparent: true, depthWrite: false });
  const mFlash = glow(0xff9ad8, 3, { transparent: true, additive: true, depthWrite: false });
  const mFlashCore = glow(0xfff0fa, 4, { transparent: true, additive: true, depthWrite: false });
  const mLed = glow(0xff4fb0, 2.5);

  // ---------- Cuerpo ----------
  const C = rocker(body, {
    jacket: mJacket, skin: M.skin, pants: M.pants, sleeve: M.sleeve, cuff: M.leather, belt: mBelt, buckle: mBuckle, collar: M.leather,
    face: { eyeSize: 0.066, eyeGap: 0.08, eyeY: -0.05, iris: 0x3a1a4a, browMat: mBrow, browY: 0.24, browX: 0.42, browLen: 0.055, browThick: 0.016, browTilt: -0.2, noseR: 0.034, noseY: -0.24, blushMat: M.blush, blushY: -0.26 },
  });
  const { torso, head, F, handR, handL, armR, armL } = C;
  const mouth = openMouth(F, { x: -0.04, y: -0.43, w: 0.068, h: 0.04, open: 0.55, roll: 0.12 });
  // pelo y casco
  const hair = grp(head);
  spikyHair(hair, mHair, { n: 12, R: 0.19, len: 0.17, w: 0.034, y: 0.05, a0: 1.0, spread: 4.3, tilt: 0.45, seed: 3 });
  spikyHair(hair, mHair, { mohawk: true, n: 5, R: 0.2, len: 0.12, w: 0.03, spread: 1.0, seed: 5 }).position.set(-0.08, 0.05, 0);
  const helmet = helmetM1(head, mHelmet, mHelmetRim, 0.215, [-0.04, 0.1, 0], { tall: 0.85 });
  helmet.rotation.z = 0.38;
  mesh(helmet, torus(0.215, 0.012, 6, 28), mBelt, [0, 0.05, 0], [Math.PI / 2, 0, 0]).userData.outlineThickness = 0.005;
  const sh = shades(F, M.frame, M.lens, { eyeY: -0.02, gap: 0.082, size: 0.078, style: 'aviator', out: 0.04 });
  // púa en la oreja (detalle) — mitad horneada en la cabeza
  bake(head, mPick, (g) => mesh(g, new THREE.ConeGeometry(0.018, 0.03, 3), null, [-0.01, 0.0, 0.2], [0, 0, Math.PI], [1, 1, 0.3]), { outline: 0.004 });

  // ---------- Guitarra-fusil (neck = +X, cara hacia +Z) ----------
  const gP = grp(torso, [0.07, 0.07, 0.19]);
  const gtr = grp(gP); gtr.scale.setScalar(1.15);
  const shape = smoothShape([[-0.26, 0.0], [-0.25, 0.06], [-0.14, 0.05], [-0.06, 0.085], [0.04, 0.09], [0.11, 0.05], [0.1, 0.0], [0.06, -0.06], [-0.02, -0.075], [-0.1, -0.05], [-0.2, -0.035], [-0.26, -0.04]], 56);
  mesh(gtr, slab(shape, 0.035, 0.012), mGtr);
  // culata de goma, golpeador, pastillas, puente, perillas
  mesh(gtr, roundedBox(0.03, 0.1, 0.06, 0.012, 2), mPickup, [-0.265, 0.01, 0], [0, 0, 0.0]);
  bake(gtr, mGuard, (g) => mesh(g, slab(smoothShape([[-0.08, -0.02], [0.0, 0.06], [0.08, 0.05], [0.06, -0.04], [-0.02, -0.055]], 20), 0.004, 0.002, 1), null, [0.0, 0.0, 0.026]), { outline: 0.004 });
  bake(gtr, mPickup, (g) => { for (const x of [-0.03, 0.035]) mesh(g, roundedBox(0.03, 0.07, 0.012, 0.006, 2), null, [x, 0.008, 0.032]); }, { outline: 0.004 });
  bake(gtr, mGunL, (g) => {
    mesh(g, roundedBox(0.025, 0.06, 0.012, 0.004, 1), null, [-0.085, 0.008, 0.032]);
    for (const [x, y] of [[-0.13, -0.025], [-0.16, -0.01], [-0.11, 0.035]]) mesh(g, cyl(0.011, 0.012, 0.016, 10), null, [x, y, 0.03], [Math.PI / 2, 0, 0]);
    mesh(g, cyl(0.004, 0.004, 0.09, 5), null, [-0.115, -0.045, 0.035], [0, 0, 1.2]); // palanca
  }, { outline: 0.004 });
  // mástil-cañón
  mesh(gtr, roundedBox(0.36, 0.038, 0.026, 0.01, 2), mNeck, [0.27, 0.015, 0.006]);
  const barrel = grp(gtr, [0.47, 0.015, 0]);
  mesh(barrel, roundedBox(0.09, 0.06, 0.03, 0.012, 2), mGun, [0, 0, 0]);
  bake(barrel, mGunL, (g) => {
    for (const sy of [-1, 1]) for (let i = 0; i < 3; i++) mesh(g, cyl(0.006, 0.006, 0.03, 6), null, [-0.03 + i * 0.025, sy * 0.042, 0], [0, 0, 0]);
    mesh(g, cyl(0.016, 0.016, 0.05, 12), null, [0.065, 0, 0], [0, 0, Math.PI / 2]);
    mesh(g, cyl(0.02, 0.02, 0.008, 12), null, [0.092, 0, 0], [0, 0, Math.PI / 2]);
  }, { outline: 0.005 });
  mesh(barrel, cyl(0.011, 0.011, 0.01, 10), mPickup, [0.097, 0, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  // mira delantera y cargador de púas
  mesh(gtr, roundedBox(0.012, 0.03, 0.01, 0.003, 1), mGun, [0.4, 0.045, 0]);
  const mag = grp(gtr, [0.02, -0.07, 0], [0, 0, -0.25]);
  mesh(mag, tube([[0, 0, 0], [0.01, -0.05, 0], [0.035, -0.09, 0]], 0.02, 10, 8), mGun).scale.set(1, 1, 0.7);
  const led = mesh(gtr, sph(0.008, 8, 6), mLed, [-0.2, 0.03, 0.03]); led.userData.noOutline = true;
  // cuerdas
  const strings = bake(gtr, mString, (g) => { for (let i = 0; i < 4; i++) mesh(g, cyl(0.0018, 0.0018, 0.52, 4), null, [0.17, -0.003 + i * 0.008, 0.024], [0, 0, Math.PI / 2]); }, { noOutline: true });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.58, 0.015, 0); gtr.add(muzzle);
  // fogonazo + nota
  const flash = grp(gtr, [0.6, 0.015, 0]);
  const fStar = mesh(flash, starGeo(0.11, 0.045, 7), mFlash, [0.02, 0, 0], [0, -0.7, 0]);
  mesh(flash, sph(0.04, 10, 8), mFlashCore, [0.02, 0, 0], [0, 0, 0], [1.5, 1, 1]);
  const note = mesh(flash, noteGeo(), mNote, [0.06, 0.06, 0.02], [0, 0, 0.2], 2); note.userData.noOutline = true;
  flash.visible = false;
  // correa y cable
  mesh(torso, tube([[-0.18, 0.08, 0.2], [-0.14, 0.2, 0.12], [-0.02, 0.27, -0.06], [0.1, 0.24, -0.13], [0.16, 0.16, -0.08], [0.2, 0.1, 0.08], [0.25, 0.08, 0.17]], 0.012, 30, 5), mStrap).scale.set(1, 1, 1);
  cable(body, [[-0.2, 0.2, 0.22], [-0.24, 0.06, 0.26], [-0.3, 0.01, 0.2], [-0.36, 0.01, 0.02], [-0.32, 0.01, -0.2]], mCable, 0.008, 5, 0.012);

  // manos en la guitarra
  gtr.add(handR); handR.position.set(-0.02, 0.05, 0.07); handR.rotation.set(0.2, -0.3, -1.6);
  gtr.add(handL); handL.position.set(0.32, -0.035, -0.01); handL.rotation.set(-1.3, 0, 0.2);

  finish(root);
  report(root, 'guitarrista');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.4, hurt: 0.3, place: 0.42 });
  const T = 0.1; // instante del rasgueo
  return {
    root, muzzle, play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.42 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: cabeceo a 120 bpm, rebote de rodillas, rasgueo corto cada dos golpes ---
      const b = beat(t, 120), b2 = beat(t, 60, 9);
      body.position.y = -b * 0.012;
      torso.rotation.set(Math.sin(t * Math.PI) * 0.04, 0, -0.05 + b * 0.04);
      head.rotation.set(Math.sin(t * Math.PI) * 0.06, -0.3, 0.08 - b * 0.14);
      gP.position.set(0.07, 0.07, 0.19); gP.rotation.set(0.05, -0.12, 0.2 + b * 0.02);
      let strum = b2;
      hair.scale.set(1, 1 + b * 0.08, 1);
      helmet.position.y = 0.1 + b * 0.012;
      sh.position.y = Math.sin(-0.02) * 0.19;
      let blink = blinkAt(t, seed), mo = 0.55 + b * 0.15, mw = 1.15, eyeS = 1, glint = 0;
      F.brows.forEach((br) => { br.position.y = br.userData.baseY + b * 0.008; br.rotation.z = br.userData.baseRoll; });
      flash.visible = false;
      strings.scale.set(1, 1, 1);

      // --- rasgueo enérgico ---
      const s = st.get('shoot');
      if (s != null) {
        strum = kf(s, [[0, 0], [0.06, -1.2], [T, 1.6], [0.22, 0.6], [0.4, 0]]);
        const kick = kf(s, [[0, 0], [0.06, -0.06], [T + 0.02, 0.32], [0.22, 0.1], [0.32, -0.03], [0.4, 0]]);
        gP.rotation.z += kick;
        gP.position.x += kf(s, [[0, 0], [T, 0], [T + 0.03, -0.05], [0.3, 0], [0.4, 0]]);
        const lean = kf(s, [[0, 0], [0.06, 0.08], [T + 0.02, -0.16], [0.25, -0.05], [0.4, 0]]);
        torso.rotation.z += lean; head.rotation.z += -lean * 1.6 + kf(s, [[0, 0], [T, 0.15], [0.25, -0.1], [0.4, 0]]);
        const sq = kf(s, [[0, 1], [0.06, 0.93], [T + 0.02, 1.08], [0.2, 0.97], [0.4, 1]]);
        body.scale.set(2 - sq, sq, 2 - sq);
        sh.position.y -= kf(s, [[0, 0], [T, 0], [T + 0.04, 0.05], [0.3, 0.05], [0.4, 0]]);
        hair.scale.y *= 1 + kf(s, [[0, 0], [T, 0], [T + 0.03, 0.35], [0.4, 0]]);
        helmet.position.y += kf(s, [[0, 0], [T, 0], [T + 0.04, 0.05], [0.25, 0], [0.4, 0]]);
        mo = kf(s, [[0, 0.5], [0.06, 0.3], [T + 0.02, 1.7], [0.3, 1.2], [0.4, 0.6]]); mw = 1.3;
        eyeS = kf(s, [[0, 1], [T, 1], [T + 0.03, 1.3], [0.4, 1]]); blink = s < T ? 0.6 : 0;
        F.brows.forEach((br) => { br.position.y += kf(s, [[0, 0], [T, 0.03], [0.4, 0]]); });
        strings.scale.set(1, 1, 1 + Math.abs(wobble(s - T, 90, 10)) * 6 * (s > T ? 1 : 0));
        if (s > T - 0.01 && s < T + 0.12) {
          const u = (s - T + 0.01) / 0.13;
          flash.visible = true; flash.scale.setScalar(0.6 + u * 0.9); fStar.rotation.z = u * 0.9;
          mFlash.opacity = 1 - u * 0.7; mFlashCore.opacity = 1 - u; mNote.opacity = 1 - u * 0.5;
          note.position.set(0.06 + u * 0.1, 0.05 + u * 0.08, 0.02);
        }
      }
      // mano del rasgueo: arriba-abajo sobre las pastillas
      handR.position.set(-0.02 - strum * 0.01, 0.04 - strum * 0.05, 0.07);
      handR.rotation.set(0.2, -0.3, -1.6 + strum * 0.4);
      handL.position.x = 0.32 + Math.sin(t * Math.PI * 0.5) * 0.02;
      const r = stdReact(st, body, { blink, mo, mw });
      if (placePose(body, st.get('place'))) r.blink = Math.max(r.blink, st.get('place') < 0.15 ? 0.7 : 0);
      setLid(F, 0, Math.max(0.2, r.blink)); setLid(F, 1, Math.max(0.2, r.blink));
      F.eyes.scale.setScalar(eyeS);
      mouth.set(r.mo, r.mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

// "DJ de Trinchera" — cabo DJ con auriculares gigantes sobre el casco con stickers y visera de neón, detrás de
// una consola de DJ montada sobre cajones de munición (dos bandejas con vinilos, mezclador con LEDs).
// idle: rasca el disco y levanta la otra mano al ritmo; 'produce' (0.8 s) = frenesí de scratch y de la bandeja
// salta una lata de ración que queda en el muzzle; 'shoot' (opcional) = scratch corto con notas.
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { openMouth, setLid, stdReact, SPIN, report } from './_comun2.js';
import { helmetM1 } from './_comun3.js';
import { ROCK, beat, jacketTex, stickerHelmetTex, rocker, bandMats, shades, crateTex, vinylGeo, vinylTex, noteGeo, cable, bake } from './_rock.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const M = bandMats('dj', { seed: 41, skin: PAL.skinDeep });
  const mJacket = toon(0xffffff, { map: jacketTex('dj', { seed: 41, base: '#2a2440', shirt: '#3ad8ff', tee: 'DJ', teeColor: '#1c1a22', patches: [{ u: 0.11, v: 0.55, kind: 'pick', color: '#3ad8ff', r: 0.05 }] }), rim: 0xb0a0ff, rimStrength: 0.55 });
  const mHelmet = toon(0xffffff, { map: stickerHelmetTex('dj', { seed: 9, stickers: [
    { u: 0.3, v: 0.55, kind: 'label', text: 'BPM 120', bg: '#3ad8ff', r: 0.08, rot: -0.1 },
    { u: 0.48, v: 0.4, kind: 'star', color: '#ff4fb0', bg: '#1c1a22', r: 0.06 },
    { u: 0.58, v: 0.62, kind: 'bolt', color: '#ffd23a', bg: '#1c1a22', r: 0.055, rot: 0.4 },
  ] }), rimStrength: 0.4 });
  const mHelmetRim = toon(0x46521f);
  const mBrow = toon(0x1a100c);
  const mCrate = toon(0xffffff, { map: crateTex('dj', 'MUNICIÓN', { sub: '7,62 · RITMO' }) });
  const mCrate2 = toon(0xffffff, { map: crateTex('dj2', '★ 45 RPM ★', { base: '#56612e', seed: 6, size: 0.12 }) });
  const mConsole = toon(0x1c1a22, { rim: 0x8ad8ff, rimStrength: 0.6 });
  const mPlatter = toon(0x8a94a6, { rim: 0xffffff, rimStrength: 0.6 });
  const mVinyl = toon(0xffffff, { map: vinylTex('dj', '#ff4fb0'), rim: 0xc0a0ff, rimStrength: 0.6 });
  const mVinyl2 = toon(0xffffff, { map: vinylTex('dj2', '#3ad8ff'), rim: 0xc0a0ff, rimStrength: 0.6 });
  const mLedC = glow(0x3ad8ff, 2.6), mLedP = glow(0xff4fb0, 2.6);
  const mPhones = toon(0x16141a, { rim: 0x8ad8ff, rimStrength: 0.6 });
  const mCup = toon(0xff4fb0, { rim: 0xffd0f0, rimStrength: 0.5 });
  const mCan = toon(0xffffff, { map: paintedTexture('racionCan', 128, (g, s) => {
    g.fillStyle = '#c8ccd4'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#5d6b2c'; g.fillRect(0, s * 0.2, s, s * 0.6);
    g.fillStyle = '#ffd23a'; g.font = `900 ${s * 0.16}px Arial Black`; g.textAlign = 'center'; g.fillText('RACIÓN', s / 2, s * 0.56);
  }), rim: 0xffffff, rimStrength: 0.6 });
  const mNote = glow(0x3ad8ff, 2.8, { transparent: true, depthWrite: false });
  const mNote2 = glow(0xff60c0, 2.8, { transparent: true, depthWrite: false });

  // ---------- DJ (detrás de la consola) ----------
  const dj = grp(body, [-0.16, 0, 0]);
  const C = rocker(dj, {
    jacket: mJacket, skin: M.skin, pants: M.pants, sleeve: M.sleeve, cuff: M.leather, collar: M.leather,
    face: { eyeSize: 0.064, eyeGap: 0.078, eyeY: -0.03, iris: 0x2a1a10, browMat: mBrow, browY: 0.3, browX: 0.42, browLen: 0.055, browThick: 0.016, browTilt: -0.1, noseR: 0.038, noseY: -0.22, blushMat: M.blush, blushY: -0.26 },
  });
  const { torso, head, F, handR, handL, armR, armL } = C;
  const mouth = openMouth(F, { x: -0.04, y: -0.44, w: 0.06, h: 0.035, open: 0.45, roll: 0.18 });
  const helmet = helmetM1(head, mHelmet, mHelmetRim, 0.212, [-0.02, 0.1, 0], { tall: 0.82 });
  helmet.rotation.z = 0.2;
  const vis = shades(F, M.frame, toon(0x2a1a50, { rim: 0x3ad8ff, rimStrength: 1.0 }), { eyeY: 0.01, gap: 0.08, size: 0.08, style: 'visor', out: 0.045 });
  vis.scale.set(1, 1.55, 1);
  // auriculares: vincha sobre el casco, un auricular en la oreja (lado cámara) y otro levantado
  const phones = grp(head, [-0.02, 0.02, 0]);
  mesh(phones, torus(0.235, 0.016, 6, 28, Math.PI * 1.05), mPhones, [0, 0.02, 0], [0, 0, 0]).rotation.set(0, Math.PI / 2, -0.02);
  const cupR = grp(phones, [0, 0.0, 0.225]);
  bake(cupR, mCup, (g) => { mesh(g, cyl(0.07, 0.065, 0.05, 18), null, [0, 0, 0], [Math.PI / 2, 0, 0]); }, { outline: 0.008 });
  mesh(cupR, cyl(0.055, 0.055, 0.02, 16), mPhones, [0, 0, 0.03], [Math.PI / 2, 0, 0]).userData.outlineThickness = 0.005;
  const cupL = grp(phones, [0.0, 0.08, -0.23], [-0.6, 0, 0]);
  bake(cupL, mCup, (g) => { mesh(g, cyl(0.07, 0.065, 0.05, 18), null, [0, 0, 0], [Math.PI / 2, 0, 0]); }, { outline: 0.008 });
  cable(dj, [[0.0, 0.5, 0.2], [0.05, 0.4, 0.2], [0.2, 0.38, 0.15]], mPhones, 0.006, 4, 0.01);

  // ---------- Consola sobre cajones ----------
  const rig = grp(body, [0.12, 0, 0]);
  mesh(rig, roundedBox(0.26, 0.17, 0.56, 0.02, 2), mCrate, [0, 0.085, 0]);
  mesh(rig, roundedBox(0.24, 0.14, 0.5, 0.02, 2), mCrate2, [-0.005, 0.24, 0], [0, 0.03, 0]);
  const desk = grp(rig, [-0.01, 0.335, 0]);
  mesh(desk, roundedBox(0.24, 0.05, 0.6, 0.015, 2), mConsole, [0, 0, 0]);
  const decks = [];
  [[0.15, mVinyl], [-0.15, mVinyl2]].forEach(([z, mv]) => {
    mesh(desk, cyl(0.1, 0.1, 0.012, 24), mPlatter, [0, 0.03, z]).userData.outlineThickness = 0.005;
    const v = mesh(desk, vinylGeo(), mv, [0, 0.042, z], [0, 0, 0], [0.092, 0.5, 0.092]);
    v.userData.outlineThickness = 0.004;
    decks.push(v);
  });
  bake(desk, M.chrome, (g) => {
    for (const z of [0.15, -0.15]) { mesh(g, cyl(0.012, 0.012, 0.02, 8), null, [-0.085, 0.04, z + 0.085 * Math.sign(z)]); mesh(g, tube([[-0.085, 0.05, z + 0.085 * Math.sign(z)], [-0.04, 0.055, z + 0.06 * Math.sign(z)], [0.02, 0.05, z + 0.02 * Math.sign(z)]], 0.004, 8, 4), null); mesh(g, sph(0.006, 6, 6), null, [0, 0.054, z]); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) mesh(g, cyl(0.009, 0.01, 0.014, 8), null, [-0.06 + i * 0.035, 0.032, -0.025 + j * 0.05]);
  }, { outline: 0.003 });
  const leds = [bake(desk, mLedC, (g) => { for (let i = 0; i < 5; i++) mesh(g, roundedBox(0.008, 0.006, 0.02, 0.002, 1), null, [0.06 - i * 0.012, 0.028, 0.0]); }, { noOutline: true }),
    bake(desk, mLedP, (g) => { mesh(g, roundedBox(0.006, 0.03, 0.58, 0.003, 1), null, [0.122, 0, 0]); }, { noOutline: true })];
  // ración que salta de la bandeja y notas
  const can = grp(desk, [0, 0.06, 0.15]);
  mesh(can, cyl(0.045, 0.045, 0.07, 16), mCan);
  bake(can, M.chrome, (g) => { for (const y of [-0.036, 0.036]) mesh(g, torus(0.044, 0.006, 5, 18), null, [0, y, 0], [Math.PI / 2, 0, 0]); }, { noOutline: true });
  can.visible = false;
  const notes = [mesh(desk, noteGeo(), mNote, [0, 0.1, 0.15], [0, 0.3, 0], 1.4), mesh(desk, noteGeo(), mNote2, [0, 0.1, -0.15], [0, 0.3, 0], 1.2)];
  notes.forEach((n) => { n.userData.noOutline = true; n.visible = false; });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.12, 0.7, 0.15); body.add(muzzle);

  finish(root);
  report(root, 'dj');

  // ---------- Animación ----------
  const st = actions({ produce: 0.8, shoot: 0.35, hurt: 0.3, place: 0.42 });
  const scratchP = new THREE.Vector3(), tmp = new THREE.Vector3();
  let spin = 0;
  return {
    root, muzzle, play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.4 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: cabeceo a 120 bpm, scratch con la derecha, la izquierda arriba en el 1 de cada compás ---
      const b = beat(t, 120), bar = beat(t, 30, 3);
      let scr = Math.sin(t * 9) * 0.025, spd = 3 + Math.cos(t * 9) * 4;
      let lUp = bar, pop = -1, frenzy = 0;
      dj.position.set(-0.16, -b * 0.012, 0);
      torso.rotation.set(Math.sin(t * Math.PI) * 0.03, 0, -0.04 + b * 0.05);
      head.rotation.set(Math.sin(t * Math.PI) * 0.05, -0.3, 0.06 - b * 0.15);
      cupL.rotation.x = -0.6 + b * 0.15;
      let blink = blinkAt(t, seed), mo = 0.4 + b * 0.2, mw = 1.2, eyeS = 1;
      notes.forEach((n) => (n.visible = false));
      F.brows.forEach((br) => { br.position.y = br.userData.baseY + b * 0.01; br.rotation.z = br.userData.baseRoll; });

      const p = st.get('produce');
      if (p != null) {
        frenzy = kf(p, [[0, 0], [0.1, 1], [0.45, 1], [0.55, 0], [0.8, 0]]);
        scr = Math.sin(p * 60) * 0.035 * frenzy + scr * (1 - frenzy);
        spd = (Math.cos(p * 60) * 30) * frenzy + spd * (1 - frenzy);
        lUp = kf(p, [[0, 0], [0.45, 0], [0.55, 1.2], [0.8, 0.6]]);
        pop = p > 0.45 ? Math.min(1, (p - 0.45) / 0.25) : -1;
        const sq = kf(p, [[0, 1], [0.45, 0.92], [0.55, 1.1], [0.65, 0.97], [0.8, 1]]);
        body.scale.set(2 - sq, sq, 2 - sq);
        head.rotation.z += kf(p, [[0, 0], [0.45, -0.1], [0.55, 0.2], [0.8, 0]]);
        mo = kf(p, [[0, 0.4], [0.1, 0.9], [0.45, 0.6], [0.55, 1.6], [0.8, 0.8]]);
        eyeS = kf(p, [[0, 1], [0.5, 1], [0.56, 1.25], [0.8, 1]]);
        head.rotation.x += Math.sin(p * 40) * 0.04 * frenzy;
        if (p > 0.5) notes.forEach((n, i) => { const u = (p - 0.5) / 0.3; n.visible = true; n.position.set(0.02, 0.1 + u * 0.18 + i * 0.03, (i ? -0.15 : 0.15) + (i ? -1 : 1) * u * 0.05); n.material.opacity = 1 - u; });
      }
      const s = st.get('shoot');
      if (s != null) {
        const f = kf(s, [[0, 0], [0.05, 1], [0.25, 1], [0.35, 0]]);
        scr = Math.sin(s * 70) * 0.04 * f; spd = Math.cos(s * 70) * 35 * f;
        mo = 0.4 + f * 0.9; head.rotation.z -= f * 0.15;
        notes.forEach((n, i) => { const u = s / 0.35; n.visible = true; n.position.set(0.04 + u * 0.15, 0.1 + u * 0.12, (i ? -0.15 : 0.15)); n.material.opacity = 1 - u; });
      }
      // ración
      can.visible = pop >= 0;
      if (can.visible) { const y = kf(pop, [[0, 0], [0.5, 0.38], [1, 0.34]]); can.position.set(0, 0.06 + y, 0.15); can.rotation.set(0, pop * 6, pop * 0.4); can.scale.setScalar(kf(pop, [[0, 0.3], [0.3, 1.25], [0.6, 0.95], [1, 1]])); }
      spin += spd * dt;
      decks[0].rotation.y = spin; decks[1].rotation.y += 3.5 * dt;
      leds[0].scale.set(1, 1, 0.3 + b * 0.9 + frenzy * 0.5);
      // manos (espacio de dj): derecha sobre el vinilo del lado cámara
      scratchP.set(0.25, 0.42, 0.15 + scr);
      handR.position.copy(scratchP); handR.rotation.set(0, 0, -1.4);
      handL.position.set(0.18 - lUp * 0.06, 0.42 + lUp * 0.3, -0.16 + lUp * 0.02); handL.rotation.set(0, 0, -0.6 + lUp * 2.0);
      const r = stdReact(st, body, { blink, mo, mw });
      if (placePose(body, st.get('place'))) r.blink = Math.max(r.blink, st.get('place') < 0.15 ? 0.7 : 0);
      setLid(F, 0, Math.max(0.25, r.blink)); setLid(F, 1, Math.max(0.25, r.blink));
      F.eyes.scale.setScalar(eyeS);
      mouth.set(r.mo, r.mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

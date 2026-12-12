// "Baterista Demoledor" — sargento baterista de brazos de tronco y chaleco de cuero sin mangas, casco con
// stickers y anteojos redondos, detrás de una batería compacta militar: bombo verde oliva con el escudo de la
// unidad, redoblante, tom y un platillo en su pie. idle: lleva el ritmo alternando manos y bombo;
// 'shoot' = golpe a dos manos: levanta los palillos, los descarga sobre redoblante y platillo (el platillo vibra)
// y del bombo sale una onda expansiva en anillo. muzzle = centro del parche del bombo.
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, rep,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, clothTexture,
} from './_comun.js';
import { openMouth, setLid, stdReact, SPIN, report } from './_comun2.js';
import { helmetM1 } from './_comun3.js';
import { ROCK, beat, jacketTex, stickerHelmetTex, rocker, bandMats, shades, spikyHair, soundRings, drawPatch, bake } from './_rock.js';

function headTex() {
  return paintedTexture('bassHead', 256, (g, s) => {
    g.fillStyle = '#f4efe2'; g.fillRect(0, 0, s, s);
    const rg = g.createRadialGradient(s / 2, s / 2, s * 0.1, s / 2, s / 2, s * 0.5); rg.addColorStop(0, 'rgba(255,255,255,0.2)'); rg.addColorStop(1, 'rgba(0,0,0,0.18)');
    g.fillStyle = rg; g.fillRect(0, 0, s, s);
    // escudo de unidad
    g.save(); g.translate(s / 2, s * 0.47);
    g.fillStyle = '#1c1a22'; g.beginPath(); g.moveTo(-s * 0.27, -s * 0.27); g.lineTo(s * 0.27, -s * 0.27); g.lineTo(s * 0.27, 0); g.quadraticCurveTo(s * 0.24, s * 0.25, 0, s * 0.35); g.quadraticCurveTo(-s * 0.24, s * 0.25, -s * 0.27, 0); g.closePath(); g.fill();
    g.fillStyle = '#5d6b2c'; g.beginPath(); g.moveTo(-s * 0.23, -s * 0.23); g.lineTo(s * 0.23, -s * 0.23); g.lineTo(s * 0.23, 0); g.quadraticCurveTo(s * 0.2, s * 0.21, 0, s * 0.3); g.quadraticCurveTo(-s * 0.2, s * 0.21, -s * 0.23, 0); g.closePath(); g.fill();
    // palillos cruzados
    g.lineCap = 'round';
    for (const sd of [-1, 1]) { g.strokeStyle = '#1c1a22'; g.lineWidth = 12; g.beginPath(); g.moveTo(sd * s * 0.17, s * 0.17); g.lineTo(-sd * s * 0.15, -s * 0.15); g.stroke(); g.strokeStyle = '#e8c890'; g.lineWidth = 7; g.stroke(); }
    drawPatch(g, 1, { u: 0, v: 1 - 0, r: s * 0.1, kind: 'bolt', color: '#ffd23a', bg: '#ff4fb0' });
    g.restore();
    g.fillStyle = '#1c1a22'; g.font = `900 ${s * 0.07}px Arial Black, Arial`; g.textAlign = 'center';
    g.fillText('2º BATALLÓN', s / 2, s * 0.14); g.fillText('DE ROCK', s / 2, s * 0.9);
    for (const x of [0.2, 0.8]) { g.fillStyle = '#e0303a'; g.beginPath(); for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 7 : 16; g.lineTo(s * x + Math.cos(a) * r, s * 0.5 + Math.sin(a) * r); } g.fill(); }
  });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const M = bandMats('baterista', { seed: 33, skin: PAL.skinTan });
  const mVest = toon(0xffffff, { map: jacketTex('baterista', { seed: 33, open: 0.07, shirt: '#5d6b2c', tee: 'BUM', studs: true, patches: [{ u: 0.1, v: 0.6, kind: 'star', color: '#ffd23a', r: 0.05 }] }), rim: 0x9aa8ff, rimStrength: 0.5 });
  const mHelmet = toon(0xffffff, { map: stickerHelmetTex('baterista', { seed: 8, base: '#4f5a28', stickers: [
    { u: 0.33, v: 0.5, kind: 'label', text: 'BUM!', bg: '#ffd23a', r: 0.08, rot: 0.15 },
    { u: 0.47, v: 0.35, kind: 'star', color: '#ff4fb0', bg: '#1c1a22', r: 0.065 },
    { u: 0.56, v: 0.6, kind: 'bolt', color: '#3ad8ff', bg: '#1c1a22', r: 0.06, rot: -0.3 },
    { u: 0.22, v: 0.4, kind: 'heart', color: '#e0303a', bg: '#f4f0e6', r: 0.055 },
  ] }), rimStrength: 0.4 });
  const mHelmetRim = toon(0x3d4524);
  const mBrow = toon(0x2a1a10); const mBeard = toon(0x3a2418, { rimStrength: 0.3 });
  const mBand = toon(0xff4fb0, { rimStrength: 0.4 });
  const mShell = toon(0xffffff, { map: paintedTexture('drumShell', 256, (g, s) => {
    g.fillStyle = '#56632a'; g.fillRect(0, 0, s, s);
    const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, 'rgba(255,255,255,0.25)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)'); g.fillStyle = gr; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(255,255,200,0.12)'; g.fillRect((i * 71.3) % s, (i * 37.9) % s, 2, 2); }
    g.fillStyle = '#ffd23a'; g.fillRect(0, s * 0.44, s, s * 0.12); g.fillStyle = '#1c1a22'; for (let i = 0; i < 16; i++) g.fillRect(i * s / 16, s * 0.44, s / 32, s * 0.12);
  }), rim: 0xe0ffb0, rimStrength: 0.5 });
  const mHeadBD = toon(0xffffff, { map: headTex(), rimStrength: 0.2 });
  const mSkinHead = toon(0xf4efe2, { rimStrength: 0.2 });
  const mChrome = M.chrome;
  const mCymbal = toon(0xe8b84a, { rim: 0xfff0b0, rimStrength: 0.9 });
  const mStick = toon(0xe8c890, { rimStrength: 0.3 });
  const mWrist = toon(0x1c1a22, { rim: 0xff70d0, rimStrength: 0.5 });

  // ---------- Baterista (detrás, hacia -X) ----------
  const dr = grp(body, [-0.14, 0, -0.02]);
  const DRY = 0.06;
  const C = rocker(dr, {
    jacket: mVest, skin: M.skin, pants: M.pants, sleeve: M.skin, cuff: mWrist, belt: toon(0x1c1a22), buckle: mChrome, collar: M.leather,
    girth: 1.12, armR: 0.042, handSize: 0.052, sleeveLen: 0.5,
    face: { eyeSize: 0.062, eyeGap: 0.078, eyeY: -0.04, iris: 0x2a1a10, browMat: mBrow, browY: 0.26, browX: 0.4, browLen: 0.06, browThick: 0.02, browTilt: 0.15, noseR: 0.04, noseY: -0.22, blushMat: M.blush, blushY: -0.25 },
  });
  const { torso, head, F, handR, handL, armR, armL } = C;
  const mouth = openMouth(F, { x: -0.02, y: -0.44, w: 0.06, h: 0.04, open: 0.5, roll: -0.05, tongueOut: 0.25 });
  // barba de candado
  bake(F.face, mBeard, (g) => { F.place(mesh(g, sph(0.05, 12, 8), null), 0, -0.68, -0.015).scale.set(1.1, 0.7, 0.45); for (const sx of [-1, 1]) F.place(mesh(g, capsule(0.012, 0.06, 3, 6), null, [0, 0, 0], [0, 0, 1.3]), sx * 0.2, -0.3, -0.006).scale.set(1, 1, 0.5); }, { outline: 0.005 });
  // vincha rosa bajo el casco con colitas
  const helmet = helmetM1(head, mHelmet, mHelmetRim, 0.205, [-0.03, 0.115, 0], { tall: 0.78 });
  helmet.rotation.z = 0.3;
  bake(head, mBand, (g) => { mesh(g, torus(0.193, 0.014, 6, 28), null, [0, 0.06, 0], [Math.PI / 2, 0, 0]); mesh(g, capsule(0.012, 0.06, 3, 6), null, [-0.2, 0.03, -0.04], [0.5, 0, 1.0]); mesh(g, capsule(0.012, 0.05, 3, 6), null, [-0.2, 0.02, 0.03], [-0.4, 0, 1.2]); }, { outline: 0.005 });
  spikyHair(head, toon(0x3a2418, { rimStrength: 0.4 }), { n: 7, R: 0.19, len: 0.09, y: 0.0, a0: 1.6, spread: 3.0, seed: 4 });
  shades(F, M.frame, M.lens, { eyeY: -0.04, gap: 0.078, size: 0.06, style: 'round', out: 0.035 });
  bake(body, toon(0x1c1a22, { rim: 0xff70d0, rimStrength: 0.4 }), (g) => { mesh(g, cyl(0.1, 0.1, 0.04, 18), null, [-0.17, 0.2, -0.02]); mesh(g, cyl(0.015, 0.015, 0.2, 6), null, [-0.17, 0.1, -0.02]); }, { outline: 0.005 });
  // palillos
  const sticks = [handR, handL].map((h) => { const s = grp(h, [0.0, 0.0, 0.0]); mesh(s, cyl(0.008, 0.011, 0.24, 8), mStick, [0.1, 0.0, 0], [0, 0, -Math.PI / 2 + 0.1]); mesh(s, sph(0.012, 8, 6), mStick, [0.22, 0.01, 0]).userData.noOutline = true; return s; });

  // ---------- Batería ----------
  const kit = grp(body);
  const bd = grp(kit, [0.16, 0.165, 0.02]);
  const bdIn = grp(bd);
  mesh(bdIn, cyl(0.16, 0.16, 0.15, 28, true), mShell, [0, 0, 0], [0, 0, Math.PI / 2]).material.side = THREE.DoubleSide;
  const front = mesh(bdIn, cyl(0.155, 0.155, 0.01, 28), mHeadBD, [0.073, 0, 0], [0, 0, -Math.PI / 2]);
  front.rotation.order = 'ZYX'; front.rotation.y = Math.PI; // cara del círculo hacia +X, texto derecho
  mesh(bdIn, cyl(0.155, 0.155, 0.01, 24), mSkinHead, [-0.073, 0, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  bake(bdIn, mChrome, (g) => {
    for (const x of [-0.078, 0.078]) mesh(g, torus(0.162, 0.01, 6, 32), null, [x, 0, 0], [0, Math.PI / 2, 0]);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; mesh(g, roundedBox(0.13, 0.014, 0.014, 0.005, 1), null, [0, Math.cos(a) * 0.168, Math.sin(a) * 0.168]); }
    for (const sz of [-1, 1]) mesh(g, cyl(0.007, 0.007, 0.12, 6), null, [0.03, -0.12, sz * 0.15], [sz * 0.5, 0, 0]); // patas
  }, { outline: 0.004 });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.09, 0, 0); bd.add(muzzle);
  // redoblante (lado cámara) y tom (sobre el bombo)
  const snare = grp(kit, [0.03, 0.33, 0.14], [0.25, 0, -0.15]);
  mesh(snare, cyl(0.085, 0.085, 0.06, 22), mShell, [0, 0, 0]);
  const snareHead = mesh(snare, cyl(0.082, 0.082, 0.008, 22), mSkinHead, [0, 0.032, 0]);
  bake(snare, mChrome, (g) => { for (const y of [-0.03, 0.032]) mesh(g, torus(0.086, 0.007, 5, 24), null, [0, y, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 6; i++) { const a = i * 1.05; mesh(g, roundedBox(0.01, 0.05, 0.01, 0.003, 1), null, [Math.cos(a) * 0.09, 0, Math.sin(a) * 0.09]); } }, { outline: 0.004 });
  const tom = grp(kit, [0.12, 0.38, -0.08], [0.35, 0, -0.35]);
  mesh(tom, cyl(0.07, 0.07, 0.08, 20), mShell);
  const tomHead = mesh(tom, cyl(0.068, 0.068, 0.008, 20), mSkinHead, [0, 0.042, 0]);
  mesh(tom, torus(0.071, 0.007, 5, 22), mChrome, [0, 0.042, 0], [Math.PI / 2, 0, 0]).userData.outlineThickness = 0.004;
  // pies: redoblante y platillo
  bake(kit, mChrome, (g) => {
    mesh(g, cyl(0.007, 0.007, 0.3, 6), null, [0.03, 0.15, 0.14]);
    for (let i = 0; i < 3; i++) { const a = i * 2.1; mesh(g, cyl(0.006, 0.006, 0.12, 5), null, [0.03 + Math.cos(a) * 0.05, 0.03, 0.14 + Math.sin(a) * 0.05], [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9]); }
    mesh(g, cyl(0.007, 0.007, 0.62, 6), null, [0.1, 0.31, -0.27]);
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5; mesh(g, cyl(0.006, 0.006, 0.14, 5), null, [0.1 + Math.cos(a) * 0.055, 0.035, -0.27 + Math.sin(a) * 0.055], [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9]); }
  }, { outline: 0.004 });
  const cym = grp(kit, [0.1, 0.63, -0.27]);
  const cymIn = grp(cym, [0, 0, 0], [-0.45, 0, -0.35]);
  mesh(cymIn, lathe([[0.0, 0.02], [0.03, 0.015], [0.04, 0.008], [0.13, -0.008], [0.13, -0.012], [0.04, 0.003], [0.03, 0.01], [0, 0.014]], 28), mCymbal);
  bake(cymIn, toon(0xb08020, { rimStrength: 0 }), (g) => { for (const r of [0.06, 0.09, 0.115]) mesh(g, torus(r, 0.0018, 3, 32), null, [0, 0.003 - r * 0.07, 0], [Math.PI / 2, 0, 0]); }, { noOutline: true });
  // onda expansiva (anillo horizontal) y anillos frontales
  const wave = soundRings(body, [0.05, 0.05, 0], 0xff9ad8, 2, { rot: [-Math.PI / 2, 0, 0], r: 0.3, tube: 0.02, grow: 2.2, travel: 0 });
  const front2 = soundRings(bd, [0.1, 0, 0], 0xffd23a, 2, { r: 0.12, grow: 1.6, travel: 0.3 });

  finish(root);
  report(root, 'baterista');

  // objetivos de mano (espacio de dr)
  const P = { snare: new THREE.Vector3(0.18, 0.39, 0.16), tom: new THREE.Vector3(0.25, 0.45, -0.07), cym: new THREE.Vector3(0.22, 0.6, -0.22) };
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  const st = actions({ shoot: 0.45, hurt: 0.3, place: 0.42 });
  const T = 0.17;
  return {
    root, muzzle, play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.38 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: rock a 120 bpm. Derecha en el redoblante en 2 y 4, izquierda en el tom en 1 y 3, bombo en cada golpe ---
      const ph = ((t * 2) % 2);
      const hitR = Math.exp(-((ph + 1) % 2) * 7), hitL = Math.exp(-ph * 7);
      const kick = beat(t, 120, 8);
      const liftR = 1 - hitR, liftL = 1 - hitL;
      tmp.copy(P.snare).add(tmp2.set(-0.03, 0.04 + liftR * 0.12, 0));
      let rx = -0.3 - hitR * 0.5, lx = -0.2 - hitL * 0.5;
      tmp2.copy(P.tom).add(new THREE.Vector3(-0.03, 0.04 + liftL * 0.1, 0));
      torso.rotation.set(Math.sin(t * Math.PI) * 0.04, 0, -0.06 + kick * 0.05);
      head.rotation.set(Math.sin(t * Math.PI) * 0.06, -0.25, 0.1 - kick * 0.16);
      helmet.position.y = 0.115 + kick * 0.015;
      dr.position.y = DRY - kick * 0.01;
      bdIn.scale.set(1, 1 + kick * 0.03, 1 + kick * 0.03);
      front.scale.set(1, 1, 1);
      snareHead.position.y = 0.032 - hitR * 0.004; tomHead.position.y = 0.042 - hitL * 0.004;
      let cymW = 0;
      let blink = blinkAt(t, seed), mo = 0.4 + kick * 0.2, mw = 1, eyeS = 1;
      F.brows.forEach((b) => { b.position.y = b.userData.baseY; b.rotation.z = b.userData.baseRoll; });
      wave.update(null); front2.update(null);

      // --- golpe a dos manos ---
      const s = st.get('shoot');
      if (s != null) {
        const up = kf(s, [[0, 0], [0.12, 1], [T, -0.15], [0.3, 0], [0.45, 0]]);
        tmp.copy(P.snare).add(tmp2.set(-0.08 * up, 0.04 + up * 0.32, 0.02));
        tmp2.copy(P.cym).add(new THREE.Vector3(-0.1 * up, 0.0 + up * 0.22, 0.0));
        rx = -0.2 - (up > 0 ? up * 1.4 : 0) - (s > T - 0.02 && s < 0.3 ? 0.6 : 0); lx = rx;
        const sq = kf(s, [[0, 1], [0.12, 1.08], [T, 0.88], [0.26, 1.04], [0.45, 1]]);
        body.scale.set(2 - sq, sq, 2 - sq);
        torso.rotation.z += kf(s, [[0, 0], [0.12, -0.15], [T, 0.22], [0.3, 0.05], [0.45, 0]]);
        head.rotation.z += kf(s, [[0, 0], [0.12, 0.2], [T, -0.3], [0.3, 0], [0.45, 0]]);
        helmet.position.y += kf(s, [[0, 0], [T, 0], [T + 0.04, 0.06], [0.3, 0], [0.45, 0]]);
        cymW = s > T ? 1 : 0;
        bdIn.scale.set(1, 1 + kf(s, [[0, 0], [T, 0], [T + 0.03, 0.12], [0.35, 0]]), 1 + kf(s, [[0, 0], [T, 0], [T + 0.03, 0.12], [0.35, 0]]));
        mo = kf(s, [[0, 0.4], [0.12, 0.2], [T, 1.6], [0.35, 1.1], [0.45, 0.4]]); mw = 1.3;
        eyeS = kf(s, [[0, 1], [T, 1.3], [0.45, 1]]);
        blink = s > T - 0.03 && s < T + 0.05 ? 0.8 : 0;
        F.brows.forEach((b) => { b.position.y += kf(s, [[0, 0], [0.12, 0.03], [T, -0.01], [0.45, 0]]); });
        wave.update(s > T ? (s - T) / 0.28 : null);
        front2.update(s > T ? (s - T) / 0.25 : null);
      }
      handR.position.copy(tmp); handR.rotation.set(0, 0, rx);
      handL.position.copy(tmp2); handL.rotation.set(0, 0, lx);
      const ct = s != null && s > T ? s - T : ((t * 2 + 1) % 2) / 2;
      cymIn.rotation.set(-0.45 + wobble(ct, 40, cymW ? 5 : 14) * (cymW ? 0.35 : 0.05), 0, -0.35 + wobble(ct, 33, cymW ? 5 : 14) * (cymW ? 0.25 : 0.03));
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

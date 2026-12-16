// "Roadie Multiusos" — el grandote del equipo técnico: remera negra de STAFF, pantalón cargo de camuflaje,
// barba tupida, casco con stickers puesto al revés, credencial "ACCESO TOTAL" colgada, cinturón de
// herramientas, una linterna en la mano izquierda (haz de luz) y una caja de herramientas a los pies.
// idle: golpetea la llave inglesa contra la palma al ritmo y barre con la linterna.
// 'shoot' = revolea la llave hacia +X; 'shoot_back' = gira y la revolea hacia -X (sale otra del cinturón).
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, lumpy,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { openMouth, setLid, stdReact, SPIN, report, merge, xf } from './_comun2.js';
import { helmetM1 } from './_comun3.js';
import { ROCK, beat, jacketTex, stickerHelmetTex, rocker, bandMats, cable, bake } from './_rock.js';

let _wrench = null;
function wrenchGeo() {
  if (_wrench) return _wrench;
  const jaw = new THREE.TorusGeometry(0.028, 0.012, 6, 14, Math.PI * 1.4);
  _wrench = merge([
    xf(roundedBox(0.16, 0.022, 0.012, 0.006, 1), [0, 0, 0]),
    xf(jaw, [0.09, 0, 0], [0, 0, -Math.PI * 0.2], [1, 1, 1]),
    xf(cyl(0.016, 0.016, 0.014, 10), [-0.085, 0, 0], [Math.PI / 2, 0, 0]),
  ]);
  return _wrench;
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const M = bandMats('roadie', { seed: 101, skin: PAL.skinTan, sleeveColor: '#1c1a22', sleeveKey: 'tee' });
  const mTee = toon(0xffffff, { map: jacketTex('roadie', { seed: 101, base: '#1c1a22', shirt: '#1c1a22', studs: false, open: 0.0, tee: '', extra: (g, s) => {
    g.fillStyle = '#ffd23a'; g.font = `900 ${s * 0.11}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('STAFF', s * 0.25, s * 0.45, s * 0.3); g.fillText('STAFF', s * 0.75, s * 0.45, s * 0.3);
    g.font = `bold ${s * 0.045}px Arial`; g.fillText('GIRA ZOMBI 2026', s * 0.25, s * 0.56, s * 0.28);
  } }), rim: 0x9aa8ff, rimStrength: 0.45 });
  const mHelmet = toon(0xffffff, { map: stickerHelmetTex('roadie', { seed: 25, stickers: [
    { u: 0.62, v: 0.5, kind: 'label', text: 'FRÁGIL', bg: '#e0303a', color: '#fff', r: 0.08, rot: 0.1 },
    { u: 0.22, v: 0.36, kind: 'label', text: 'STAFF', bg: '#ffd23a', r: 0.07, rot: -0.2 },
    { u: 0.35, v: 0.6, kind: 'bolt', color: '#3ad8ff', bg: '#1c1a22', r: 0.06 },
    { u: 0.5, v: 0.4, kind: 'star', color: '#ff4fb0', bg: '#1c1a22', r: 0.06 },
  ] }), rimStrength: 0.4 });
  const mBeard = toon(0x6a3a1c, { rim: 0xffc890, rimStrength: 0.4 });
  const mBrow = toon(0x4a2410);
  const mSteel = toon(0xb8c0cc, { rim: 0xffffff, rimStrength: 0.7 });
  const mBox = toon(0xd8202a, { rim: 0xffd0d0, rimStrength: 0.5 });
  const mBoxD = toon(0x8a1018);
  const mTorch = toon(0xf2c418, { rim: 0xffffff, rimStrength: 0.5 });
  const mLens = glow(0xfff4c0, 3);
  const mBeam = glow(0xfff0b0, 1.3, { transparent: true, opacity: 0.25, additive: true, depthWrite: false });
  const mPass = toon(0xffffff, { map: paintedTexture('roadiePass', 128, (g, s) => {
    g.fillStyle = '#f4f0e6'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#ff4fb0'; g.fillRect(0, 0, s, s * 0.3);
    g.fillStyle = '#1c1a22'; g.font = `900 ${s * 0.15}px Arial Black`; g.textAlign = 'center'; g.fillText('ACCESO', s / 2, s * 0.55); g.fillText('TOTAL', s / 2, s * 0.75);
    g.fillStyle = '#fff'; g.font = `900 ${s * 0.16}px Arial Black`; g.fillText('VIP', s / 2, s * 0.22);
  }) });
  const mLanyard = toon(0x3ad8ff, { rimStrength: 0.3 });
  const mBelt = toon(0x6a4a2a, { rimStrength: 0.3 });
  const mTape = toon(0xb8b4a8);

  // ---------- Cuerpo ----------
  const C = rocker(body, {
    jacket: mTee, skin: M.skin, pants: M.pants, sleeve: M.sleeve, cuff: null, girth: 1.32, armR: 0.05, handSize: 0.058, sleeveLen: 0.35, R: 0.185,
    prof: [[0, 0], [0.11, 0.0], [0.15, 0.04], [0.165, 0.12], [0.165, 0.18], [0.14, 0.235], [0.08, 0.27], [0, 0.28]],
    face: { eyeSize: 0.056, eyeGap: 0.075, eyeY: 0.0, iris: 0x2a1a10, pupil: 0.85, browMat: mBrow, browY: 0.28, browX: 0.4, browLen: 0.06, browThick: 0.022, browTilt: 0.2, noseR: 0.045, noseY: -0.14, blushMat: M.blush, blushY: -0.2 },
  });
  const { torso, head, F, handR, handL, armR, armL } = C;
  const mouth = openMouth(F, { x: 0.0, y: -0.36, w: 0.05, h: 0.028, open: 0.35, roll: -0.08 });
  // barba tupida
  bake(head, mBeard, (g) => {
    mesh(g, lumpy(sph(0.15, 18, 12), 0.08, 22, 3), null, [0.09, -0.12, 0], [0, 0, -0.3], [0.85, 0.9, 1.15]);
    for (const sz of [-1, 1]) mesh(g, capsule(0.04, 0.1, 4, 8), null, [0.02, -0.06, sz * 0.15], [0, 0, 0.1]);
  }, { outline: 0.007 });
  // bigote sobre la boca (gesto)
  const stache = grp(F.face); F.place(stache, 0, -0.27, 0.01);
  bake(stache, mBeard, (g) => { for (const sx of [-1, 1]) mesh(g, capsule(0.018, 0.05, 4, 8), null, [sx * 0.03, 0, 0], [0, 0, sx * 1.2]); }, { outline: 0.005 });
  // casco al revés con visera de cinta
  const helmet = helmetM1(head, mHelmet, toon(0x46521f), 0.205, [-0.02, 0.1, 0], { tall: 0.8 });
  helmet.rotation.set(0, 0, 0.22);
  mesh(helmet, roundedBox(0.03, 0.012, 0.12, 0.005, 1), mTape, [0.1, 0.12, 0.1], [0.2, 0.5, 0.2]).userData.outlineThickness = 0.004;
  // credencial
  mesh(torso, tube([[0.06, 0.27, -0.09], [0.16, 0.18, 0], [0.06, 0.27, 0.09]], 0.006, 12, 4), mLanyard).userData.noOutline = true;
  const pass = mesh(torso, roundedBox(0.008, 0.07, 0.055, 0.006, 1), mPass, [0.172, 0.14, 0.0], [0, 0, 0.1]);
  // cinturón de herramientas con llaves de repuesto
  mesh(torso, torus(0.19, 0.02, 6, 28), mBelt, [0, 0.03, 0], [Math.PI / 2, 0, 0], [1, 1.05, 1]);
  bake(torso, mSteel, (g) => { for (let i = 0; i < 3; i++) mesh(g, wrenchGeo(), null, [0.08 - i * 0.03, -0.02, 0.19], [0, -0.5, Math.PI / 2 + (i - 1) * 0.2], 0.7); mesh(g, roundedBox(0.03, 0.03, 0.06, 0.006, 1), null, [0.15, 0.03, 0.12], [0, -0.7, 0]); }, { outline: 0.004 });
  // llave en mano y llave voladora
  const held = mesh(handR, wrenchGeo(), mSteel, [0.06, 0.01, 0], [0, 0, 0.2], 1.2);
  const flyer = mesh(body, wrenchGeo(), mSteel, [0, 0, 0], [0, 0, 0], 1.3); flyer.visible = false;
  // linterna
  const torch = grp(handL, [0.02, 0.0, 0], [0, 0, 0]);
  mesh(torch, cyl(0.022, 0.022, 0.12, 12), mTorch, [0.04, 0, 0], [0, 0, Math.PI / 2]);
  mesh(torch, cyl(0.034, 0.024, 0.04, 14), toon(0x1c1a22, { rimStrength: 0.5 }), [0.11, 0, 0], [0, 0, Math.PI / 2]);
  mesh(torch, cyl(0.03, 0.03, 0.004, 14), mLens, [0.132, 0, 0], [0, 0, Math.PI / 2]);
  const beam = mesh(torch, new THREE.ConeGeometry(0.12, 0.5, 16, 1, true), mBeam, [0.38, 0, 0], [0, 0, Math.PI / 2]); beam.userData.noOutline = true;
  // caja de herramientas a los pies
  const box = grp(body, [0.06, 0, -0.27], [0, 0.4, 0]);
  mesh(box, roundedBox(0.24, 0.1, 0.12, 0.012, 2), mBox, [0, 0.05, 0]);
  mesh(box, roundedBox(0.25, 0.02, 0.125, 0.006, 1), mBoxD, [0, 0.105, 0]);
  bake(box, mSteel, (g) => { mesh(g, tube([[-0.06, 0.11, 0], [-0.05, 0.16, 0], [0.05, 0.16, 0], [0.06, 0.11, 0]], 0.007, 10, 5), null); for (const x of [-0.08, 0.08]) mesh(g, roundedBox(0.03, 0.03, 0.01, 0.004, 1), null, [x, 0.09, 0.062]); mesh(g, wrenchGeo(), null, [0.04, 0.13, 0.03], [0.5, 0.3, 0.9]); }, { outline: 0.004 });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.3, 0.4, 0.2); body.add(muzzle);

  finish(root);
  report(root, 'roadie');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.35, shoot_back: 0.45, hurt: 0.3, place: 0.42 });
  const R0 = 0.13;
  const v = new THREE.Vector3();
  return {
    root, muzzle, play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.4 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: llave contra la palma al ritmo, barrido de linterna, mastica ---
      const b = beat(t, 100, 9);
      torso.rotation.set(Math.sin(t * 1.2) * 0.03, 0, -0.02 + b * 0.02);
      head.rotation.set(Math.sin(t * 0.8) * 0.04, -0.3 + Math.sin(t * 0.5) * 0.15, 0.04 - b * 0.05);
      handR.position.set(0.24, 0.3 + (1 - b) * 0.06, 0.13); handR.rotation.set(0, 0, -0.3 - (1 - b) * 0.6);
      handL.position.set(0.22, 0.28, -0.16); handL.rotation.set(0, 0.3 + Math.sin(t * 0.7) * 0.4, 0.15 + Math.sin(t * 0.9) * 0.1);
      held.visible = true; flyer.visible = false;
      let blink = blinkAt(t, seed), mo = 0.3 + Math.abs(Math.sin(t * 5)) * 0.15, mw = 1, eyeS = 1;
      stache.scale.set(1, 1, 1);
      F.brows.forEach((br) => { br.position.y = br.userData.baseY; br.rotation.z = br.userData.baseRoll; });
      // --- revoleo hacia adelante / atrás ---
      const sF = st.get('shoot'), sB = st.get('shoot_back');
      const s = sF ?? sB;
      if (s != null) {
        const dir = sF != null ? 1 : -1, D = sF != null ? 0.35 : 0.45;
        const spin = dir > 0 ? 0 : kf(s, [[0, 0], [0.1, Math.PI * 0.9], [0.32, Math.PI * 0.9], [0.45, 0]]);
        torso.rotation.y = spin;
        const T = dir > 0 ? R0 : 0.2;
        const wind = kf(s, [[0, 0], [T * 0.7, 1], [T, -0.6], [D * 0.75, -0.3], [D, 0]]);
        handR.position.set(0.24 - wind * 0.18, 0.34 + Math.max(0, wind) * 0.3, 0.13);
        handR.rotation.set(0, 0, -0.3 + wind * 1.8);
        torso.rotation.z += wind * 0.15; head.rotation.z += -wind * 0.1;
        const sq = kf(s, [[0, 1], [T * 0.7, 0.94], [T + 0.02, 1.08], [D, 1]]);
        body.scale.set(2 - sq, sq, 2 - sq);
        mo = kf(s, [[0, 0.3], [T * 0.7, 0.2], [T + 0.02, 1.5], [D, 0.3]]); mw = 1.3;
        eyeS = kf(s, [[0, 1], [T * 0.7, 0.85], [T + 0.02, 1.2], [D, 1]]);
        blink = s < T * 0.7 ? 0.5 : 0;
        F.brows.forEach((br) => { br.position.y += kf(s, [[0, 0], [T * 0.7, -0.015], [T + 0.02, 0.02], [D, 0]]); });
        // llave voladora
        if (s > T) {
          const u = Math.min(1, (s - T) / 0.22);
          held.visible = s > T + 0.15;
          flyer.visible = u < 1;
          flyer.position.set(dir * (0.42 + u * 0.6), 0.38 + Math.sin(u * Math.PI) * 0.14, 0.2);
          flyer.rotation.set(Math.PI / 2, 0, -dir * u * 14);
        }
      }
      const r = stdReact(st, body, { blink, mo, mw });
      if (placePose(body, st.get('place'))) r.blink = Math.max(r.blink, st.get('place') < 0.15 ? 0.7 : 0);
      setLid(F, 0, Math.max(0.3, r.blink)); setLid(F, 1, Math.max(0.3, r.blink));
      F.eyes.scale.setScalar(eyeS);
      mouth.set(r.mo, r.mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

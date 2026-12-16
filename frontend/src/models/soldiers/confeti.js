// "Cañón de Confeti" — cañoncito de fiesta de la banda: caño con espiral rosa y amarilla, boca dorada,
// cureña de madera con ruedas de rayos y un cajón de "MUNICIÓN DE FIESTA". Lo opera un artillero con
// gorrito de cumpleaños encima del casco con stickers, que tira del cordón y se tapa una oreja.
// idle: el artillero cabecea al ritmo y el caño "respira"; 'shoot' = tirón del cordón, retroceso del cañón
// sobre las ruedas, nube de confeti y serpentinas desde la boca (muzzle).
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, limb, stretch,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { openMouth, setLid, stdReact, SPIN, report, woodTex } from './_comun2.js';
import { helmetM1 } from './_comun3.js';
import { ROCK, beat, jacketTex, stickerHelmetTex, rocker, bandMats, crateTex, bake, rng, xf, merge } from './_rock.js';

let _conf = null;
/** 3 geometrías de confeti (una por color): cuadraditos esparcidos en un cono hacia +X. */
function confettiGeos() {
  if (_conf) return _conf;
  const r = rng(23);
  _conf = [0, 1, 2].map(() => {
    const list = [];
    for (let i = 0; i < 26; i++) {
      const d = 0.15 + r() * 0.85, a = r() * Math.PI * 2, sp = d * (0.25 + r() * 0.3);
      list.push(xf(new THREE.PlaneGeometry(0.03, 0.02), [d * 0.5, Math.cos(a) * sp * 0.5, Math.sin(a) * sp * 0.5], [r() * 6, r() * 6, r() * 6]));
    }
    return merge(list);
  });
  return _conf;
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const M = bandMats('confeti', { seed: 91 });
  const mJacket = toon(0xffffff, { map: jacketTex('confeti', { seed: 91, shirt: 'camo', patches: [{ u: 0.12, v: 0.55, kind: 'star', color: '#ffd23a', r: 0.05 }, { u: 0.04, v: 0.7, kind: 'heart', color: '#ff4fb0', r: 0.035 }] }), rim: 0x9aa8ff, rimStrength: 0.5 });
  const mHelmet = toon(0xffffff, { map: stickerHelmetTex('confeti', { seed: 22, stickers: [
    { u: 0.32, v: 0.55, kind: 'label', text: '¡FIESTA!', bg: '#ffd23a', r: 0.08, rot: 0.15 },
    { u: 0.48, v: 0.36, kind: 'star', color: '#3ad8ff', bg: '#1c1a22', r: 0.06 },
    { u: 0.58, v: 0.62, kind: 'bolt', color: '#ff4fb0', bg: '#1c1a22', r: 0.055 },
  ] }), rimStrength: 0.4 });
  const mBrow = toon(0x6a3a1a);
  const mHat = toon(0xffffff, { map: paintedTexture('partyHat', 128, (g, s) => {
    g.fillStyle = '#3ad8ff'; g.fillRect(0, 0, s, s);
    for (let i = -4; i < 12; i++) { g.fillStyle = '#ff4fb0'; g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16 + 8, 0); g.lineTo(i * 16 + 8 + s, s); g.lineTo(i * 16 + s, s); g.fill(); }
    g.fillStyle = '#ffd23a'; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc((i * 37) % s, (i * 53) % s, 4, 0, 7); g.fill(); }
  }, { repeat: true }), rim: 0xffffff, rimStrength: 0.5 });
  const mPom = toon(0xffd23a, { rim: 0xffffff, rimStrength: 0.6 });
  const mBarrel = toon(0xffffff, { map: paintedTexture('confBarrel', 256, (g, s) => {
    g.fillStyle = '#f4f0e6'; g.fillRect(0, 0, s, s);
    for (let i = -8; i < 16; i++) { g.fillStyle = i % 2 ? '#ff4fb0' : '#ffd23a'; g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 16, 0); g.lineTo(i * 32 + 16 + s * 0.6, s); g.lineTo(i * 32 + s * 0.6, s); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(0, s * 0.2, s, s * 0.08);
  }, { repeat: true }), rim: 0xffffff, rimStrength: 0.5 });
  const mGold = toon(0xf2c23a, { rim: 0xfff6c0, rimStrength: 0.8 });
  const mWood = toon(0xffffff, { map: woodTex('confCart', '#8a4a2a', '#4e2a14') });
  const mWheel = toon(0x3a6ad8, { rim: 0xc0d8ff, rimStrength: 0.5 });
  const mCrate = toon(0xffffff, { map: crateTex('confeti', 'FIESTA', { sub: 'MUNICIÓN DE CONFETI', base: '#6a5a8a', ink: '#ffd23a', seed: 9 }) });
  const mCord = toon(0xe0303a, { rimStrength: 0.3 });
  const mConf = [0xff4fb0, 0xffd23a, 0x3ad8ff].map((c) => toon(c, { emissive: c, emissiveIntensity: 0.35, side: THREE.DoubleSide, rimStrength: 0.2 }));
  const mStreamer = toon(0x8aff5a, { emissive: 0x204010, side: THREE.DoubleSide });
  const mPuff = glow(0xffffff, 1.2, { transparent: true, opacity: 0.6, depthWrite: false });

  // ---------- Artillero (atrás, lado cámara) ----------
  const op = grp(body, [-0.16, 0, 0.12]);
  const C = rocker(op, {
    jacket: mJacket, skin: M.skin, pants: M.pants, sleeve: M.sleeve, cuff: M.leather, collar: M.leather, belt: toon(0x1c1a22), buckle: M.chrome,
    face: { eyeSize: 0.066, eyeGap: 0.08, eyeY: -0.05, iris: 0x2a5a8a, browMat: mBrow, browY: 0.24, browX: 0.42, browLen: 0.05, browThick: 0.015, browTilt: -0.15, noseR: 0.034, noseY: -0.25, blushMat: M.blush, blushY: -0.27 },
  });
  const { torso, head, F, handR, handL, armR, armL } = C;
  const mouth = openMouth(F, { x: -0.03, y: -0.45, w: 0.062, h: 0.04, open: 0.55, roll: 0.12 });
  const helmet = helmetM1(head, mHelmet, toon(0x46521f), 0.212, [-0.02, 0.09, 0], { tall: 0.84 });
  const hat = grp(helmet, [0.0, 0.17, 0], [0, 0, -0.25]);
  mesh(hat, new THREE.ConeGeometry(0.075, 0.2, 18), mHat, [0, 0.09, 0]);
  mesh(hat, sph(0.03, 10, 8), mPom, [0, 0.2, 0]).userData.outlineThickness = 0.005;
  mesh(helmet, tube([[0.0, 0.17, 0.07], [0.1, 0.05, 0.18], [0.16, -0.12, 0.17]], 0.003, 10, 3), toon(0xffffff)).userData.noOutline = true;
  // confeti pegado (horneado) en el casco
  bake(helmet, mConf[0], (g) => { for (let i = 0; i < 5; i++) mesh(g, new THREE.PlaneGeometry(0.02, 0.013), null, [Math.cos(i * 1.7) * 0.15, 0.12 + (i % 2) * 0.03, Math.sin(i * 1.7) * 0.15], [i, i * 2, 0]); }, { noOutline: true });

  // ---------- Cañón (+X) ----------
  const cart = grp(body, [0.14, 0, -0.08]); cart.scale.setScalar(1.25);
  const gun = grp(cart, [0, 0.2, 0]);
  const gunIn = grp(gun, [0, 0, 0], [0, 0, 0.35]);
  mesh(gunIn, lathe([[0.0, -0.12], [0.075, -0.12], [0.085, -0.08], [0.07, 0.0], [0.06, 0.18], [0.07, 0.2], [0.085, 0.22], [0.075, 0.24], [0.055, 0.24], [0.05, 0.2]], 24), mBarrel, [0.0, 0, 0], [0, 0, -Math.PI / 2]).material.side = THREE.DoubleSide;
  bake(gunIn, mGold, (g) => {
    mesh(g, torus(0.075, 0.012, 8, 24), null, [0.22, 0, 0], [0, Math.PI / 2, 0]);
    mesh(g, torus(0.078, 0.01, 8, 24), null, [-0.06, 0, 0], [0, Math.PI / 2, 0]);
    mesh(g, sph(0.035, 12, 10), null, [-0.14, 0, 0]);
    mesh(g, cyl(0.02, 0.02, 0.2, 10), null, [0, 0, 0], [Math.PI / 2, 0, 0]);
  }, { outline: 0.005 });
  mesh(gunIn, cyl(0.05, 0.05, 0.005, 20), toon(0x1c1a22, { rimStrength: 0 }), [0.225, 0, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  // cureña y ruedas
  mesh(cart, roundedBox(0.3, 0.05, 0.12, 0.015, 2), mWood, [-0.06, 0.12, 0], [0, 0, 0.3]);
  const wheels = [-1, 1].map((sz) => {
    const w = grp(cart, [0, 0.11, sz * 0.12]);
    mesh(w, torus(0.09, 0.018, 8, 24), mWheel);
    bake(w, mWood, (g) => { for (let i = 0; i < 6; i++) mesh(g, cyl(0.008, 0.008, 0.17, 5), null, [0, 0, 0], [0, 0, (i * Math.PI) / 6]); mesh(g, cyl(0.025, 0.025, 0.04, 10), null, [0, 0, 0], [Math.PI / 2, 0, 0]); }, { outline: 0.004 });
    return w;
  });
  // cajón de munición de fiesta
  mesh(body, roundedBox(0.18, 0.12, 0.2, 0.015, 2), mCrate, [-0.14, 0.06, -0.24], [0, 0.3, 0]);
  // cordón de disparo (de la culata a la mano)
  const cord = limb(body, 0.0055, mCord); cord.userData.noOutline = true;
  // efectos
  const fx = grp(gunIn, [0.24, 0, 0]);
  const conf = confettiGeos().map((g, i) => { const m = mesh(fx, g, mConf[i]); m.userData.noOutline = true; return m; });
  const streamers = mesh(fx, merge([0, 1, 2, 3].map((i) => xf(tube([[0, 0, 0], [0.15, 0.06 * Math.sin(i * 2), 0.05 * Math.cos(i * 2)], [0.3, -0.02, 0.08 * Math.sin(i)], [0.45, 0.04, 0.0]], 0.006, 16, 3), [0, 0, 0], [i * 1.6, 0, 0]))), mStreamer);
  streamers.userData.noOutline = true;
  const puff = mesh(fx, sph(0.07, 12, 10), mPuff, [0.05, 0, 0]); puff.userData.noOutline = true;
  fx.visible = false;
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.24, 0, 0); gunIn.add(muzzle);

  finish(root);
  report(root, 'confeti');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.4, hurt: 0.3, place: 0.42 });
  const T = 0.08;
  const a = new THREE.Vector3(), b2 = new THREE.Vector3(), mid = new THREE.Vector3();
  return {
    root, muzzle, play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.42 + SPIN, 0); body.scale.set(1, 1, 1);
      const b = beat(t, 120, 7);
      op.position.set(-0.16, -b * 0.012, 0.12);
      torso.rotation.set(Math.sin(t * Math.PI) * 0.03, 0, -0.03 + b * 0.04);
      head.rotation.set(Math.sin(t * Math.PI) * 0.05, -0.35, 0.06 - b * 0.12);
      hat.rotation.z = -0.25 + b * 0.15;
      cart.position.set(0.14, 0, -0.08); gun.rotation.set(0, 0, 0); gunIn.scale.set(1, 1 + b * 0.04, 1 + b * 0.04);
      let pull = 0, blink = blinkAt(t, seed), mo = 0.5 + b * 0.2, mw = 1.2, eyeS = 1, earCover = 0.3;
      fx.visible = false;
      const s = st.get('shoot');
      if (s != null) {
        pull = kf(s, [[0, 0], [T, 1], [0.25, 0.6], [0.4, 0]]);
        const rec = kf(s, [[0, 0], [T, 0], [T + 0.03, -0.08], [0.25, -0.02], [0.4, 0]]);
        cart.position.x += rec;
        gun.rotation.z = kf(s, [[0, 0], [T, 0], [T + 0.03, 0.3], [0.2, -0.06], [0.3, 0.02], [0.4, 0]]);
        wheels.forEach((w) => (w.rotation.z = rec * 8));
        const sq = kf(s, [[0, 1], [T, 1], [T + 0.03, 0.8], [0.18, 1.12], [0.3, 0.97], [0.4, 1]]);
        gunIn.scale.set(2 - sq, sq, sq);
        earCover = kf(s, [[0, 0.3], [0.04, 1], [0.35, 1], [0.4, 0.3]]);
        mo = kf(s, [[0, 0.5], [T, 0.3], [T + 0.03, 1.6], [0.4, 0.8]]); eyeS = kf(s, [[0, 1], [T, 0.8], [T + 0.04, 1.3], [0.4, 1]]);
        blink = s < T + 0.02 ? 0.8 : 0;
        head.rotation.z += kf(s, [[0, 0], [T + 0.03, 0.15], [0.4, 0]]);
        torso.rotation.z += kf(s, [[0, 0], [T, -0.08], [T + 0.04, 0.06], [0.4, 0]]);
        if (s > T) {
          const u = (s - T) / (0.4 - T);
          fx.visible = true;
          conf.forEach((m, i) => { m.scale.setScalar(0.3 + u * (1.9 + i * 0.2)); m.position.y = -u * u * 0.12; m.rotation.x = u * (2 + i); });
          streamers.scale.set(0.3 + u * 1.6, 0.6 + u * 1.5, 0.6 + u * 1.5); streamers.position.y = -u * u * 0.08;
          puff.scale.setScalar(0.5 + u * 2); mPuff.opacity = 0.7 * (1 - u);
        }
      }
      // manos: derecha tira del cordón, izquierda tapa la oreja
      handR.position.set(0.2 - pull * 0.12, 0.3 + pull * 0.03, -0.08); handR.rotation.set(0, 0, -0.8);
      handL.position.set(0.04 + earCover * 0.04, 0.52 + earCover * 0.1, -0.2 + earCover * 0.02); handL.rotation.set(1.2, 0, 0.2);
      const r = stdReact(st, body, { blink, mo, mw });
      if (placePose(body, st.get('place'))) r.blink = Math.max(r.blink, st.get('place') < 0.15 ? 0.7 : 0);
      setLid(F, 0, Math.max(0.2, r.blink)); setLid(F, 1, Math.max(0.2, r.blink));
      F.eyes.scale.setScalar(eyeS);
      mouth.set(r.mo, r.mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
      // cordón: de la culata del cañón a la mano derecha
      gunIn.localToWorld(a.set(-0.15, 0, 0)); body.worldToLocal(a);
      handR.getWorldPosition(b2); body.worldToLocal(b2);
      stretch(cord, a, b2);
    },
  };
}

// "Pirotecnia de Escenario" — máquina de llamaradas de escenario (caja negra con franjas de peligro, tobera
// cromada, manómetro y garrafa de gas) operada por un técnico de la banda con orejeras sobre el casco con
// stickers, antiparras subidas y un control remoto con un botón rojo gigante.
// idle: llama piloto y el técnico ansioso acariciando el botón. 'fuse' (0.8 s, la acción que usa el juego al
// colocarla): aprieta el botón, la máquina tiembla y la llama crece; queda encendida hasta que explota.
// 'shoot' = llamarada vertical (glow). muzzle = boca de la tobera.
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { openMouth, setLid, stdReact, SPIN, report, hazardTex } from './_comun2.js';
import { helmetM1, flames, embers } from './_comun3.js';
import { ROCK, beat, jacketTex, stickerHelmetTex, rocker, bandMats, cable, bake } from './_rock.js';

function boxTex() {
  return paintedTexture('pyroBox', 256, (g, s) => {
    g.fillStyle = '#1e1c22'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 1500; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.2)'; g.fillRect((i * 97.3) % s, (i * 41.9) % s, 2, 2); }
    g.fillStyle = '#f2c418'; g.fillRect(0, s * 0.8, s, s * 0.2);
    g.fillStyle = '#1c1a1e'; for (let i = -4; i < 14; i++) { g.beginPath(); const x = i * s / 8; g.moveTo(x, s * 0.8); g.lineTo(x + s / 16, s * 0.8); g.lineTo(x + s / 16 + s * 0.2, s); g.lineTo(x + s * 0.2, s); g.fill(); }
    g.fillStyle = '#ff6a1a'; g.beginPath(); g.moveTo(s * 0.5, s * 0.12); g.quadraticCurveTo(s * 0.72, s * 0.35, s * 0.62, s * 0.55); g.quadraticCurveTo(s * 0.5, s * 0.68, s * 0.38, s * 0.55); g.quadraticCurveTo(s * 0.3, s * 0.38, s * 0.5, s * 0.12); g.fill();
    g.fillStyle = '#ffd23a'; g.beginPath(); g.moveTo(s * 0.5, s * 0.3); g.quadraticCurveTo(s * 0.6, s * 0.45, s * 0.55, s * 0.55); g.quadraticCurveTo(s * 0.5, s * 0.6, s * 0.45, s * 0.55); g.quadraticCurveTo(s * 0.4, s * 0.45, s * 0.5, s * 0.3); g.fill();
    g.fillStyle = '#f4f0e6'; g.font = `900 ${s * 0.12}px Arial Black`; g.textAlign = 'center'; g.fillText('¡FUEGO!', s / 2, s * 0.74, s * 0.8);
  });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const M = bandMats('pirotecnia', { seed: 71 });
  const mJacket = toon(0xffffff, { map: jacketTex('pirotecnia', { seed: 71, base: '#3a2a22', shirt: '#ff6a1a', tee: 'PIRO', patches: [{ u: 0.12, v: 0.55, kind: 'star', color: '#ff6a1a', r: 0.05 }] }), rim: 0xffb080, rimStrength: 0.5 });
  const mHelmet = toon(0xffffff, { map: stickerHelmetTex('pirotecnia', { seed: 14, stickers: [
    { u: 0.32, v: 0.5, kind: 'label', text: '¡BUM!', bg: '#ff6a1a', r: 0.08, rot: -0.2 },
    { u: 0.48, v: 0.36, kind: 'star', color: '#ffd23a', bg: '#1c1a22', r: 0.06 },
    { u: 0.58, v: 0.62, kind: 'heart', color: '#e0303a', bg: '#f4f0e6', r: 0.055 },
  ] }), rimStrength: 0.4 });
  const mBrow = toon(0x4a2a14); const mSoot = toon(0x2a2420, { rimStrength: 0 });
  const mMuff = toon(0xe0303a, { rim: 0xffd0d0, rimStrength: 0.5 });
  const mGoggle = toon(0x3a3a40, { rimStrength: 0.4 }); const mGLens = toon(0x8a4a10, { rim: 0xffc060, rimStrength: 0.7 });
  const mBox = toon(0xffffff, { map: boxTex(), rim: 0xffb080, rimStrength: 0.4 });
  const mHaz = toon(0xffffff, { map: hazardTex('pyro') });
  const mChrome = M.chrome;
  const mGas = toon(0xd8202a, { rim: 0xffd0d0, rimStrength: 0.6 });
  const mRemote = toon(0xf2c418, { rim: 0xffffff, rimStrength: 0.4 });
  const mButton = toon(0xe0303a, { emissive: 0x500000, rim: 0xffffff, rimStrength: 0.6 });
  const mCable = toon(0x1e1e24, { rimStrength: 0.3 });
  const mLed = glow(0x50ff50, 2.4), mLedR = glow(0xff3020, 2.6);
  const mGlove = toon(0x6a4a2a, { rim: 0xffd0a0, rimStrength: 0.35 });

  // ---------- Técnico (atrás, -X) ----------
  const tech = grp(body, [-0.08, 0, 0.13]);
  const C = rocker(tech, {
    jacket: mJacket, skin: M.skin, pants: M.pants, sleeve: M.sleeve, cuff: M.leather, glove: mGlove, mitt: true, collar: M.leather, belt: toon(0x1c1a22), buckle: mChrome,
    face: { eyeSize: 0.068, eyeGap: 0.08, eyeY: -0.05, iris: 0x2a1a10, pupil: 0.7, browMat: mBrow, browY: 0.24, browX: 0.42, browLen: 0.05, browThick: 0.016, browTilt: 0.25, noseR: 0.034, noseY: -0.25, blushMat: M.blush, blushY: -0.27 },
  });
  const { torso, head, F, handR, handL, armR, armL } = C;
  const mouth = openMouth(F, { x: -0.03, y: -0.45, w: 0.066, h: 0.04, open: 0.6, roll: 0.12 });
  const helmet = helmetM1(head, mHelmet, toon(0x46521f), 0.212, [-0.02, 0.1, 0], { tall: 0.82 });
  // antiparras subidas al casco
  bake(helmet, mGoggle, (g) => { mesh(g, torus(0.205, 0.012, 6, 28), null, [0, 0.025, 0], [Math.PI / 2, 0, 0]); for (const sz of [-1, 1]) mesh(g, cyl(0.042, 0.045, 0.03, 14), null, [0.19, 0.04, sz * 0.055], [0, 0, Math.PI / 2 - 0.4]); }, { outline: 0.005 });
  bake(helmet, mGLens, (g) => { for (const sz of [-1, 1]) mesh(g, cyl(0.034, 0.034, 0.008, 14), null, [0.207, 0.047, sz * 0.055], [0, 0, Math.PI / 2 - 0.4]); }, { noOutline: true });
  // orejeras
  bake(head, mMuff, (g) => { for (const sz of [-1, 1]) mesh(g, cyl(0.065, 0.06, 0.05, 16), null, [-0.01, -0.01, sz * 0.2], [Math.PI / 2, 0, 0]); mesh(g, torus(0.235, 0.012, 6, 24, Math.PI), null, [-0.01, 0.0, 0], [0, Math.PI / 2, 0]); }, { outline: 0.006 });
  // control remoto en ambas manos
  const remote = grp(tech, [0.21, 0.34, 0.05], [0, 0, 0.2]);
  mesh(remote, roundedBox(0.08, 0.05, 0.11, 0.015, 2), mRemote);
  const btn = mesh(remote, cyl(0.03, 0.032, 0.025, 16), mButton, [0.0, 0.035, 0.0]);
  bake(remote, mChrome, (g) => { mesh(g, torus(0.034, 0.006, 5, 16), null, [0, 0.026, 0], [Math.PI / 2, 0, 0]); mesh(g, cyl(0.004, 0.004, 0.1, 5), null, [-0.03, 0.06, -0.045], [0, 0, 0.3]); }, { outline: 0.004 });
  const ledR = mesh(remote, sph(0.008, 6, 6), mLedR, [0.035, 0.026, 0.042]); ledR.userData.noOutline = true;
  remote.add(handR); handR.position.set(-0.01, -0.01, 0.07); handR.rotation.set(0.6, 0, 0);
  remote.add(handL); handL.position.set(-0.01, -0.01, -0.07); handL.rotation.set(-0.6, 0, 0);

  // ---------- Máquina de llamaradas (+X) ----------
  const mach = grp(body, [0.15, 0, -0.17]);
  const machIn = grp(mach);
  mesh(machIn, roundedBox(0.26, 0.2, 0.26, 0.025, 2), mBox, [0, 0.1, 0]);
  mesh(machIn, roundedBox(0.28, 0.03, 0.28, 0.01, 1), mHaz, [0, 0.215, 0]);
  bake(machIn, mChrome, (g) => {
    mesh(g, cyl(0.05, 0.06, 0.05, 16), null, [0, 0.255, 0]);
    mesh(g, cyl(0.035, 0.042, 0.07, 16), null, [0, 0.31, 0]);
    mesh(g, torus(0.04, 0.009, 6, 16), null, [0, 0.345, 0], [Math.PI / 2, 0, 0]);
    for (const [x, z] of [[0.11, 0.11], [-0.11, 0.11], [0.11, -0.11], [-0.11, -0.11]]) mesh(g, cyl(0.018, 0.022, 0.02, 8), null, [x, 0.0, z]);
    mesh(g, cyl(0.032, 0.032, 0.012, 16), null, [0.06, 0.13, 0.132], [Math.PI / 2, 0, 0]);
  }, { outline: 0.004 });
  const needle = mesh(machIn, roundedBox(0.004, 0.026, 0.004, 0.001, 1), toon(0xd4202a), [0.06, 0.14, 0.14]); needle.userData.noOutline = true;
  mesh(machIn, cyl(0.028, 0.028, 0.004, 16), toon(0xf4f0e6), [0.06, 0.13, 0.139], [Math.PI / 2, 0, 0]).userData.noOutline = true;
  const led = mesh(machIn, sph(0.01, 6, 6), mLed, [-0.05, 0.16, 0.132]); led.userData.noOutline = true;
  // garrafa
  const gas = grp(mach, [-0.17, 0, -0.06]);
  mesh(gas, lathe([[0, 0], [0.065, 0], [0.07, 0.03], [0.07, 0.2], [0.05, 0.24], [0.02, 0.26], [0, 0.26]], 18), mGas);
  mesh(gas, cyl(0.014, 0.014, 0.04, 8), mChrome, [0, 0.28, 0]);
  cable(body, [[-0.02, 0.27, -0.23], [0.06, 0.32, -0.2], [0.15, 0.27, -0.17]], toon(0x2a2a30), 0.01);
  cable(body, [[0.12, 0.36, 0.12], [0.1, 0.15, 0.04], [0.08, 0.02, -0.05], [0.12, 0.08, -0.08]], mCable, 0.007);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.36, 0); machIn.add(muzzle);
  const fire = flames(machIn, [0, 0.34, 0], { n: 3, r: 0.03, h: 0.55, w: 0.13, seed: 1, cores: 2 });
  const sparks = embers(machIn, [0, 0.4, 0], 3, { up: 0.5, spread: 0.08 });

  finish(root);
  report(root, 'pirotecnia');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.6, fuse: 0.8, hurt: 0.3, place: 0.42 });
  let lit = false;
  const play = (a) => { if (a === 'fuse') lit = true; else if (a === 'idle') lit = false; return st.play(a); };
  return {
    root, muzzle, play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.42 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: llama piloto, el técnico ansioso amaga con el botón al ritmo ---
      const b = beat(t, 120, 7);
      torso.rotation.set(Math.sin(t * Math.PI) * 0.03, 0, -0.03 + b * 0.04);
      head.rotation.set(0, -0.35 + Math.sin(t * 0.6) * 0.12, 0.05 - b * 0.1);
      tech.position.y = -b * 0.01;
      let press = Math.max(0, Math.sin(t * 3)) * 0.4, k = 0.18 + Math.sin(t * 9) * 0.02, shake = 0, up = 0.2;
      let blink = blinkAt(t, seed), mo = 0.5 + b * 0.2, mw = 1.2, eyeS = 1, lid = 0.15;
      machIn.position.set(0, 0, 0); machIn.scale.set(1, 1, 1);
      needle.rotation.z = 0.8 + Math.sin(t * 2) * 0.1;
      if (lit) { k = 1.2; shake = 0.4; press = 1; eyeS = 1.2; mo = 1.3; lid = 0; up = 0.6; }
      const f = st.get('fuse');
      if (f != null) {
        press = kf(f, [[0, 0], [0.1, 1], [0.8, 1]]);
        k = kf(f, [[0, 0.18], [0.15, 0.2], [0.55, 0.55], [0.65, 1.6], [0.8, 1.2]]);
        shake = kf(f, [[0, 0], [0.15, 0.3], [0.6, 1], [0.8, 0.5]]);
        mo = kf(f, [[0, 0.5], [0.1, 1.4], [0.6, 1.0], [0.7, 1.8], [0.8, 1.4]]); eyeS = kf(f, [[0, 1], [0.1, 1.3], [0.8, 1.2]]); lid = 0;
        up = kf(f, [[0, 0.2], [0.6, 0.3], [0.7, 0.7]]);
        torso.rotation.z -= kf(f, [[0, 0], [0.65, 0], [0.75, 0.15], [0.8, 0.1]]);
      }
      const s = st.get('shoot');
      if (s != null) {
        k = Math.max(k, kf(s, [[0, 0.2], [0.06, 2.2], [0.45, 1.8], [0.6, 0.2]]));
        shake = Math.max(shake, kf(s, [[0, 0], [0.05, 1], [0.5, 0.5], [0.6, 0]]));
        press = Math.max(press, kf(s, [[0, 0], [0.04, 1], [0.5, 1], [0.6, 0]]));
        torso.rotation.z -= kf(s, [[0, 0], [0.06, 0.2], [0.5, 0.1], [0.6, 0]]);
        mo = kf(s, [[0, 0.5], [0.06, 1.8], [0.5, 1.3], [0.6, 0.5]]); eyeS = kf(s, [[0, 1], [0.06, 1.35], [0.6, 1]]); lid = 0; up = 0.8;
        blink = 0;
      }
      if (shake > 0) {
        machIn.position.set(Math.sin(t * 90) * 0.006 * shake, Math.abs(Math.sin(t * 70)) * 0.008 * shake, Math.cos(t * 80) * 0.006 * shake);
        const sq = 1 + Math.sin(t * 60) * 0.03 * shake; machIn.scale.set(2 - sq, sq, 2 - sq);
        needle.rotation.z = -0.8 + Math.sin(t * 40) * 0.3;
      }
      led.visible = shake > 0 ? Math.sin(t * 30) > 0 : true;
      ledR.visible = press > 0.5 || Math.sin(t * 6) > 0;
      btn.position.y = 0.035 - press * 0.012;
      handR.position.y = -0.01 + press * 0.0; remote.rotation.set(0, 0, 0.2 + press * 0.1);
      fire.update(t, k); sparks.update(t, k > 0.5 ? k * 0.8 : 0, up);
      const r = stdReact(st, body, { blink, mo, mw });
      if (placePose(body, st.get('place'))) r.blink = Math.max(r.blink, st.get('place') < 0.15 ? 0.7 : 0);
      setLid(F, 0, Math.max(lid, r.blink)); setLid(F, 1, Math.max(lid, r.blink));
      F.eyes.scale.setScalar(eyeS);
      F.brows.forEach((br) => { br.position.y = br.userData.baseY + (eyeS - 1) * 0.06; br.rotation.z = br.userData.baseRoll; });
      mouth.set(r.mo, r.mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

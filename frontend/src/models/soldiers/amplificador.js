// "Amplificador de 1000 W" — un amplificador gigante con vida propia: gabinete de tolex negro con esquineros
// cromados, cabezal con la perilla al 11 y luz piloto, casco con stickers ladeado, ojos enormes sobre la
// rejilla y el parlante como boca (cono que bombea al ritmo). Patitas con borceguíes y bracitos de cuero.
// 'shoot' = acople: toma aire (se infla), el cono sale disparado, vibra entero y suelta ondas. muzzle = cono.
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture, camoTexture, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, makeArm,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { cartoonEyes } from '../../core/toon.js';
import { SPIN, report } from './_comun2.js';
import { helmetM1 } from './_comun3.js';
import { ROCK, beat, stickerHelmetTex, tolexTex, grilleTex, soundRings, cable, bandMats, bake, bootsBaked, handBaked } from './_rock.js';

function panelTex() {
  return paintedTexture('ampPanel', 256, (g, s) => {
    const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, '#e8ecf4'); gr.addColorStop(1, '#9aa2b2');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    for (let i = 0; i < s; i += 3) { g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(i, 0, 1, s); }
    g.fillStyle = '#1c1a22'; g.font = `900 ${s * 0.3}px Arial Black, Arial`; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('1000 W', s * 0.05, s * 0.5, s * 0.4);
    g.font = `bold ${s * 0.12}px Arial`; g.textAlign = 'center';
    const lab = ['VOL', 'GRAVES', 'AGUDOS'];
    lab.forEach((l, i) => g.fillText(l, s * (0.53 + i * 0.12), s * 0.85, s * 0.11));
    // escala de la perilla grande: 0 … 11 (en rojo)
    g.fillStyle = '#e0303a'; g.font = `900 ${s * 0.16}px Arial Black`; g.fillText('11', s * 0.93, s * 0.2);
    g.fillStyle = '#1c1a22'; g.font = `bold ${s * 0.1}px Arial`; g.fillText('10', s * 0.86, s * 0.12);
  });
}
function sideTex() {
  return paintedTexture('ampSide', 256, (g, s) => {
    const t = tolexTex('amp').image; g.drawImage(t, 0, 0, s, s);
    g.save(); g.translate(s / 2, s / 2); g.rotate(-0.08);
    g.strokeStyle = '#ffd23a'; g.lineWidth = 5; g.strokeRect(-s * 0.4, -s * 0.22, s * 0.8, s * 0.44);
    g.fillStyle = '#ffd23a'; g.font = `900 ${s * 0.15}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('PELIGRO', 0, -s * 0.08, s * 0.72); g.font = `900 ${s * 0.11}px Arial Black`; g.fillText('ALTO VOLUMEN', 0, s * 0.1, s * 0.72);
    g.restore();
    
  });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const M = bandMats('amplificador', { seed: 51 });
  const mTolex = toon(0xffffff, { map: rep(tolexTex('amp'), 2, 2), rim: 0x9aa8ff, rimStrength: 0.45 });
  const mSide = toon(0xffffff, { map: sideTex(), rim: 0x9aa8ff, rimStrength: 0.45 });
  const mGrille = toon(0xffffff, { map: grilleTex('amp'), rimStrength: 0.2 });
  const mPanel = toon(0xffffff, { map: panelTex(), rim: 0xffffff, rimStrength: 0.5 });
  const mChrome = M.chrome;
  const mCone = toon(0x4a1a2a, { rim: 0xff70d0, rimStrength: 0.22 });
  const mCap = toon(0x1c1a22, { rim: 0xffffff, rimStrength: 0.7 });
  const mKnob = toon(0x16141a, { rim: 0xffffff, rimStrength: 0.6 });
  const mRed = toon(0xe0303a, { rim: 0xffd0d0, rimStrength: 0.5 });
  const mPilot = glow(0xff3020, 3);
  const mTube = glow(0xff9a30, 2.4);
  const mTeeth = toon(PAL.teeth, { rimStrength: 0.1 });
  const mBrow = toon(0x16141a, { rimStrength: 0.3 });
  const mHelmet = toon(0xffffff, { map: stickerHelmetTex('amplificador', { seed: 12, stickers: [
    { u: 0.32, v: 0.5, kind: 'label', text: '¡11!', bg: '#e0303a', color: '#fff', r: 0.08, rot: 0.2 },
    { u: 0.48, v: 0.38, kind: 'bolt', color: '#ffd23a', bg: '#1c1a22', r: 0.07 },
    { u: 0.58, v: 0.62, kind: 'star', color: '#ff4fb0', bg: '#1c1a22', r: 0.06 },
  ] }), rimStrength: 0.4 });
  const mGlove = toon(0x2b2733, { rim: 0x9aa8ff, rimStrength: 0.5 });
  const mCable = toon(0x1e1e24, { rimStrength: 0.3 });

  // ---------- Patas ----------
  bootsBaked(body, { legMat: M.pants, bootMat: toon(0x2a2228, { rimStrength: 0.4 }), soleMat: toon(PAL.sole), laceMat: toon(0xd8d0c0), hipY: 0.17, gap: 0.13, legR: 0.055, bootScale: 1.2 });

  // ---------- Gabinete ----------
  const cab = grp(body, [0, 0.16, 0]);
  const W = 0.6, H = 0.56, D = 0.34;
  mesh(cab, roundedBox(D, H, W, 0.04, 3), mTolex, [0, H / 2, 0]);
  mesh(cab, new THREE.PlaneGeometry(0.26, 0.26), mSide, [-0.01, H / 2 - 0.02, W / 2 + 0.003]).userData.noOutline = true;
  mesh(cab, roundedBox(0.02, H - 0.08, W - 0.08, 0.01, 2), mGrille, [D / 2 + 0.002, H / 2 - 0.01, 0]).userData.outlineThickness = 0.004;
  bake(cab, mChrome, (g) => {
    for (const y of [0.02, H - 0.02]) for (const z of [-W / 2 + 0.02, W / 2 - 0.02]) for (const x of [D / 2 - 0.02, -D / 2 + 0.02]) mesh(g, sph(0.028, 10, 8), null, [x, y, z], [0, 0, 0], [1, 1, 1]);
    mesh(g, roundedBox(0.012, 0.012, W - 0.06, 0.004, 1), null, [D / 2 + 0.01, H - 0.05, 0]);
  }, { outline: 0.004 });
  // ojos sobre la rejilla
  const eyes = cartoonEyes({ size: 0.075, gap: 0.105, iris: 0x2a1a10, white: 0xf4f4f8 });
  eyes.rotation.y = Math.PI / 2; eyes.position.set(D / 2 + 0.03, H - 0.13, 0.0); cab.add(eyes);
  eyes.children.forEach((e) => { e.rotation.y = Math.sign(e.position.x) * 0.15; });
  const brows = [-1, 1].map((sz) => { const b = grp(cab, [D / 2 + 0.035, H - 0.04, sz * 0.105]); mesh(b, capsule(0.018, 0.08, 4, 8), mBrow, [0, 0, 0], [Math.PI / 2, 0, 0]); return b; });
  // boca-parlante
  const mouth = grp(cab, [D / 2 + 0.01, 0.2, 0]);
  const ring = grp(mouth);
  mesh(ring, torus(0.15, 0.022, 10, 32), mChrome, [0, 0, 0], [0, Math.PI / 2, 0]);
  bake(ring, mTeeth, (g) => { for (const z of [-0.035, 0.035]) mesh(g, roundedBox(0.02, 0.05, 0.06, 0.012, 2), null, [0.012, 0.12, z]); }, { outline: 0.004 });
  const cone = grp(mouth);
  mesh(cone, lathe([[0.145, 0.0], [0.12, -0.02], [0.06, -0.06], [0.04, -0.07], [0.0, -0.07]], 28), mCone, [0, 0, 0], [0, 0, Math.PI / 2]).material.side = THREE.DoubleSide;
  const dust = mesh(cone, sph(0.05, 16, 10), mCap, [-0.06, 0, 0], [0, 0, 0], [0.5, 1, 1]);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.05, 0, 0); mouth.add(muzzle);
  const rings = soundRings(mouth, [0.05, 0, 0], 0xff4fb0, 3, { r: 0.13, tube: 0.016, grow: 2.2, travel: 0.6 });
  const rings2 = soundRings(mouth, [0.05, 0, 0], 0x3ad8ff, 2, { r: 0.1, tube: 0.012, grow: 1.8, travel: 0.4 });

  // ---------- Cabezal (sobre el gabinete) ----------
  const headA = grp(cab, [-0.01, H + 0.005, 0]);
  mesh(headA, roundedBox(0.3, 0.14, 0.56, 0.03, 2), mTolex, [0, 0.07, 0]);
  mesh(headA, roundedBox(0.012, 0.1, 0.5, 0.008, 1), mPanel, [0.151, 0.07, 0]).userData.outlineThickness = 0.004;
  bake(headA, mKnob, (g) => { for (let i = 0; i < 3; i++) mesh(g, cyl(0.018, 0.02, 0.02, 12), null, [0.165, 0.065, 0.02 - i * 0.06 + 0.0], [0, 0, Math.PI / 2]); }, { outline: 0.004 });
  const big = grp(headA, [0.17, 0.07, -0.19]);
  mesh(big, cyl(0.034, 0.038, 0.03, 18), mRed, [0, 0, 0], [0, 0, Math.PI / 2]);
  mesh(big, roundedBox(0.008, 0.03, 0.008, 0.003, 1), toon(0xffffff), [0.016, 0.015, 0]).userData.noOutline = true;
  const pilot = mesh(headA, sph(0.016, 10, 8), mPilot, [0.163, 0.028, 0.225], 0.8); pilot.userData.noOutline = true;
  const tubes = bake(headA, mTube, (g) => { for (let i = 0; i < 4; i++) mesh(g, capsule(0.014, 0.03, 4, 8), null, [-0.155, 0.08, -0.12 + i * 0.08]); }, { noOutline: true });
  mesh(headA, tube([[0, 0.14, -0.1], [0, 0.18, -0.06], [0, 0.18, 0.06], [0, 0.14, 0.1]], 0.014, 14, 6), M.leather);
  const helmet = helmetM1(headA, mHelmet, toon(0x46521f), 0.17, [-0.04, 0.15, 0.13], { tall: 0.8 });
  helmet.rotation.set(0.35, 0, 0.2);
  // cable de corriente con ficha
  cable(body, [[-0.17, 0.25, 0.1], [-0.3, 0.12, 0.15], [-0.36, 0.01, 0.0], [-0.3, 0.01, -0.2], [-0.4, 0.01, -0.3]], mCable, 0.011, 3, 0.015);
  bake(body, mChrome, (g) => { mesh(g, roundedBox(0.05, 0.03, 0.04, 0.008, 1), null, [-0.42, 0.016, -0.32]); for (const z of [-0.01, 0.01]) mesh(g, cyl(0.004, 0.004, 0.03, 5), null, [-0.455, 0.016, -0.32 + z], [0, 0, Math.PI / 2]); }, { outline: 0.004 });
  // bracitos
  const shR = new THREE.Object3D(); shR.position.set(0.02, 0.4, W / 2); cab.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0.02, 0.4, -W / 2); cab.add(shL);
  const handR = handBaked(body, mGlove, 0.05, 1, [0.08, 0.3, 0.42], { mitt: true });
  const handL = handBaked(body, mGlove, 0.05, -1, [0.08, 0.3, -0.42], { mitt: true });
  const armR = makeArm(body, shR, handR, M.leather, M.leather, { r: 0.03, sleeve: 0.6 });
  const armL = makeArm(body, shL, handL, M.leather, M.leather, { r: 0.03, sleeve: 0.6 });

  finish(root);
  report(root, 'amplificador');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.6, hurt: 0.3, place: 0.42 });
  const T = 0.22;
  return {
    root, muzzle, play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.42 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: el cono bombea en cada golpe, rebota, mira de reojo ---
      const b = beat(t, 120, 7);
      cab.position.set(0, 0.16 - b * 0.012, 0); cab.rotation.set(Math.sin(t * Math.PI) * 0.03, 0, b * 0.02);
      cab.scale.set(1, 1, 1);
      let pump = b, ringS = 1, look = Math.sin(t * 0.7) * 0.5, eyeS = 1, browUp = b * 0.01;
      let blink = blinkAt(t, seed);
      pilot.scale.setScalar(0.9 + Math.sin(t * 20) * 0.1);
      big.rotation.x = Math.sin(t * 13) * 0.05;
      tubes.scale.set(1, 1 + b * 0.1, 1);
      helmet.position.y = 0.15 + b * 0.015;
      let armUp = b;
      rings.update(null); rings2.update(null);

      // --- acople ---
      const s = st.get('shoot');
      if (s != null) {
        const inf = kf(s, [[0, 0], [T, 1], [T + 0.05, 0.6], [0.5, 0.4], [0.6, 0]]);
        cab.scale.set(1 + inf * 0.08, 1 + inf * 0.1, 1 + inf * 0.08);
        const vib = s > T && s < 0.52 ? 1 : 0;
        cab.position.x += vib * Math.sin(s * 160) * 0.012; cab.position.z += vib * Math.cos(s * 130) * 0.008;
        cab.rotation.z += kf(s, [[0, 0], [T, -0.12], [T + 0.04, 0.12], [0.5, 0.06], [0.6, 0]]);
        pump = kf(s, [[0, 0], [T - 0.04, -1], [T, 3], [0.5, 2.2], [0.6, 0]]) + vib * Math.sin(s * 200) * 0.6;
        ringS = 1 + kf(s, [[0, 0], [T - 0.03, -0.1], [T + 0.03, 0.35], [0.5, 0.25], [0.6, 0]]);
        eyeS = kf(s, [[0, 1], [T, 1.3], [T + 0.03, 0.7], [0.5, 0.75], [0.6, 1]]);
        blink = s > T && s < 0.5 ? 0.75 : 0;
        browUp = kf(s, [[0, 0], [T, 0.04], [T + 0.03, -0.02], [0.5, -0.02], [0.6, 0]]);
        look = 0; armUp = kf(s, [[0, 0], [T, 2], [0.5, 2], [0.6, 0]]);
        rings.update(s > T ? (s - T) / 0.36 : null); rings2.update(s > T + 0.08 ? (s - T - 0.08) / 0.3 : null);
        big.rotation.x += vib * 0.3;
      }
      cone.position.x = pump * 0.025;
      dust.scale.set(0.5, 1 + Math.max(0, pump) * 0.05, 1 + Math.max(0, pump) * 0.05);
      ring.scale.setScalar(ringS);
      eyes.children.forEach((e) => { e.children[1].position.x = look * 0.025; });
      brows.forEach((br, i) => { br.position.y = H - 0.04 + browUp; br.rotation.x = (i ? 1 : -1) * (s != null ? -0.25 : 0.1); });
      handR.position.set(0.12, 0.33 + armUp * 0.08, 0.4); handL.position.set(0.12, 0.33 + armUp * 0.08, -0.4);
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03; body.rotation.z += kf(h, [[0, 0], [0.05, 0.12], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]])); ring.scale.multiplyScalar(0.85);
      }
      placePose(body, st.get('place'));
      eyes.userData.blink(blink);
      eyes.scale.set(eyeS, eyeS, 1);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

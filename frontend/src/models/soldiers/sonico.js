// "Altavoz Sónico" — bafle de concierto militar blindado (blanco con neón magenta) sobre ruedas, con un
// operador DJ de cresta y cascos gigantes que lo maneja desde una mesa de mezclas.
// `shoot` (0.45 s): el cono grande pulsa, salen anillos de onda de choque, el bafle salta y el DJ cabecea.
// muzzle en el centro del cono.
import {
  THREE, toon, glow, roundedBox, capsule, PAL,
  mesh, grp, sph, cyl, torus, lathe, makeArm, mitten,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, rivets,
} from './_comun.js';
import { NEON, futMats, trooper, armorTex } from './_futuro.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const M = futMats('sonico', { accent: NEON.magenta, accent2: NEON.cyan });
  const mCab = toon(0xffffff, { map: armorTex('sonCab', { base: '#b4bac6', stripe: NEON.magenta, stripeV: [0.08], panelsU: [0.5], panelsV: [0.5],
    extra: (g, s) => { g.fillStyle = 'rgba(30,30,40,0.7)'; g.font = `bold ${s * 0.07}px Arial Black, Arial`; g.textAlign = 'center'; g.fillText('BOOM-9000', s * 0.25, s * 0.95); } }), rim: 0xffc8f4, rimStrength: 0.35 });
  const mGrill = toon(0x2a2e3a, { rim: 0xff9af0, rimStrength: 0.5 });
  const mCone = toon(0x3a3e4a, { rim: 0xff9af0, rimStrength: 0.6 });
  const mDust = toon(0x8a90a0);
  const mHair = toon(0xff3ad8, { rim: 0xffd0f8, rimStrength: 0.5 });
  const mGlove = toon(0x3a3e4a, { rimStrength: 0.35 });
  const mWave = [0, 1, 2].map(() => glow(NEON.magenta, 1.6, { transparent: true, opacity: 0.8, depthWrite: false, additive: true }));

  // ---------- Bafle ----------
  const cab = grp(body, [0.08, 0, -0.08]);
  const box = grp(cab, [0, 0.08, 0]);
  mesh(box, roundedBox(0.36, 0.56, 0.5, 0.05, 4), mCab, [0, 0.28, 0]);
  mesh(box, roundedBox(0.02, 0.5, 0.44, 0.02, 2), mGrill, [0.175, 0.28, 0]);
  // cono grande
  const woof = grp(box, [0.185, 0.21, 0]);
  mesh(woof, torus(0.17, 0.02, 10, 40), M.grey, [0, 0, 0], [0, Math.PI / 2, 0]);
  mesh(woof, torus(0.17, 0.007, 6, 40), M.neon2, [0.02, 0, 0], [0, Math.PI / 2, 0]).userData.noOutline = true;
  const cone = grp(woof);
  mesh(cone, lathe([[0.16, 0.0], [0.12, -0.02], [0.06, -0.05], [0.0, -0.055]], 32), mCone, [0, 0, 0], [0, 0, Math.PI / 2]);
  mesh(cone, sph(0.045, 16, 12), mDust, [-0.04, 0, 0], [0, 0, 0], [0.5, 1, 1]);
  mesh(cone, torus(0.1, 0.006, 6, 30), M.neon, [-0.02, 0, 0], [0, Math.PI / 2, 0]).userData.noOutline = true;
  // tweeter
  const tw = grp(box, [0.185, 0.45, 0.0]);
  mesh(tw, torus(0.06, 0.014, 8, 24), M.grey, [0, 0, 0], [0, Math.PI / 2, 0]);
  const twc = mesh(tw, sph(0.045, 14, 10), mCone, [-0.01, 0, 0], [0, 0, 0], [0.4, 1, 1]);
  // asas, esquineros, ruedas, antena
  for (const sz of [-1, 1]) {
    mesh(box, torus(0.05, 0.012, 6, 16, Math.PI), M.dark, [0, 0.42, sz * 0.255], [0, 0, 0]);
    for (const y of [0.02, 0.54]) for (const x of [-0.17, 0.17]) mesh(box, sph(0.03, 10, 8), M.dark, [x, y, sz * 0.24]);
    for (const x of [-0.12, 0.12]) { mesh(cab, cyl(0.045, 0.045, 0.04, 16), M.sole, [x, 0.045, sz * 0.2], [Math.PI / 2, 0, 0]); mesh(cab, cyl(0.02, 0.02, 0.045, 10), M.neon, [x, 0.045, sz * 0.2], [Math.PI / 2, 0, 0]).userData.noOutline = true; }
  }
  mesh(box, roundedBox(0.3, 0.02, 0.4, 0.01, 1), M.dark, [0, 0.0, 0]);
  // vúmetro de neón en el lateral (lado de cámara)
  const vu = [];
  for (let i = 0; i < 6; i++) { const m = mesh(box, roundedBox(0.03, 0.025, 0.006, 0.004, 1), i < 4 ? M.neon : M.neon2, [-0.08 + i * 0.03, 0.12, 0.252]); m.userData.noOutline = true; vu.push(m); }
  // ondas de choque
  const waves = mWave.map((m, i) => { const w = mesh(woof, torus(0.17, 0.012, 6, 40), m, [0.05, 0, 0], [0, Math.PI / 2, 0]); w.userData.noOutline = true; w.visible = false; return w; });

  // ---------- Operador DJ (a la izquierda/cámara) ----------
  const dj = grp(body, [-0.2, 0, 0.24], [0, -0.1, 0]);
  dj.scale.setScalar(0.78);
  const H = trooper(dj, M, {
    hipY: 0.16, gap: 0.08, legR: 0.052, helmet: null, shoulderPads: true,
    R: 0.19, headY: 0.17,
    face: {
      eyeSize: 0.048, eyeGap: 0.066, eyeY: 0.08, iris: 0x5a2a6a, lidMat: M.skin, lid: 0.55, lidTilt: 0.1,
      browMat: toon(0x2a1a2a), browY: 0.4, browX: 0.36, browTilt: -0.1, browLen: 0.06, browThick: 0.02,
      noseR: 0.035, noseY: -0.12, ears: false,
      mouth: 'grin', mouthY: -0.42, mouthW: 0.055, mouthH: 0.5,
    },
    shoulder: [0, 0.222, 0.15],
  });
  const R = H.R;
  // cresta magenta
  for (let i = 0; i < 5; i++) mesh(H.head, new THREE.ConeGeometry(0.035, 0.12, 6), mHair, [0.1 - i * 0.055, R * 0.95 - Math.abs(i - 2) * 0.01, 0], [0, 0, -0.3 + i * 0.15]);
  // cascos gigantes
  mesh(H.head, torus(R * 1.08, 0.016, 6, 30, Math.PI), M.grey, [0, 0.0, 0], [0, Math.PI / 2, 0]);
  for (const sz of [-1, 1]) {
    mesh(H.head, cyl(0.07, 0.07, 0.05, 20), M.armor, [0, -0.02, sz * R * 1.05], [Math.PI / 2, 0, 0]);
    mesh(H.head, torus(0.06, 0.007, 6, 20), M.neon, [0, -0.02, sz * (R * 1.05 + 0.026)], [0, 0, 0]).userData.noOutline = true;
  }
  // mesa de mezclas
  const desk = grp(dj, [0.25, 0.0, 0]);
  mesh(desk, cyl(0.02, 0.03, 0.3, 10), M.grey, [0, 0.15, 0]);
  const top = grp(desk, [0, 0.32, 0], [0, 0, 0.25]);
  mesh(top, roundedBox(0.16, 0.03, 0.26, 0.01, 2), M.dark);
  const faders = [];
  for (let i = 0; i < 3; i++) { const f = mesh(top, roundedBox(0.02, 0.02, 0.02, 0.005, 1), [M.neon, M.neon2, M.neon][i], [0, 0.02, -0.08 + i * 0.05]); f.userData.noOutline = true; faders.push(f); }
  const disc = mesh(top, cyl(0.05, 0.05, 0.01, 20), M.plate, [0.0, 0.02, 0.08]);
  const handR = mitten(dj, mGlove, 0.045, 1, [0.25, 0.37, 0.08], {});
  const handL = mitten(dj, mGlove, 0.045, -1, [0.25, 0.37, -0.06], {});
  const armR = makeArm(dj, H.shR, handR, M.suit, M.suit, { r: 0.04, sleeve: 0.5, sleeveR: 1.15, cuff: M.neon });
  const armL = makeArm(dj, H.shL, handL, M.suit, M.suit, { r: 0.04, sleeve: 0.5, sleeveR: 1.15, cuff: M.neon });
  const muzzle = new THREE.Object3D(); woof.add(muzzle);

  finish(root);

  const S = actions({ shoot: 0.45, hurt: 0.3, place: 0.42 });
  return {
    root, muzzle, play: S.play,
    update(dt) {
      S.tick(dt);
      const t = S.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.2, 0); body.scale.set(1, 1, 1);
      // --- idle: ritmo bajito (120 bpm): el cono late suave, vúmetro baila, el DJ mueve la cabeza ---
      const beat = Math.pow(Math.max(0, Math.sin(t * Math.PI * 2)), 6);
      cone.position.x = beat * 0.012; twc.scale.set(0.4 + beat * 0.1, 1, 1);
      box.scale.set(1, 1 + beat * 0.01, 1);
      vu.forEach((m, i) => { m.visible = i < 2 + Math.floor((Math.sin(t * 7 + i) * 0.5 + 0.5) * 2 + beat * 3); });
      H.head.rotation.set(0, 0, -0.1 + beat * 0.15); H.torso.rotation.set(0, 0, beat * 0.04);
      disc.rotation.y = t * 6;
      handR.position.set(0.25 + Math.sin(t * 6) * 0.01, 0.37 + beat * 0.02, 0.08);
      handL.position.set(0.25, 0.37, -0.06 + Math.sin(t * 2) * 0.03);
      faders.forEach((f, i) => { f.position.x = Math.sin(t * 2 + i) * 0.04; });
      let blink = blinkAt(t, seed), mouthS = 0.7 + beat * 0.3;
      waves.forEach((w) => (w.visible = false));
      const s = S.get('shoot');
      if (s != null) {
        const k = kf(s, [[0, 0], [0.04, 1], [0.1, -0.4], [0.18, 0.6], [0.3, -0.2], [0.45, 0]]);
        cone.position.x = k * 0.05; box.scale.set(1 - Math.abs(k) * 0.03, 1 + k * 0.04, 1 - Math.abs(k) * 0.03);
        cab.position.y = Math.max(0, kf(s, [[0, 0], [0.06, 0.04], [0.16, 0], [0.45, 0]]));
        waves.forEach((w, i) => { const u = (s - i * 0.07) / 0.3; w.visible = u > 0 && u < 1; w.position.x = 0.05 + u * 0.35; w.scale.setScalar(1 + u * 2.2); w.material.opacity = 0.8 * (1 - u); });
        H.head.rotation.z = -0.1 + Math.abs(k) * 0.5; mouthS = 1.4; blink = 0.6;
      } else cab.position.y = 0;
      const h = S.get('hurt');
      if (h != null) {
        cab.position.z = -0.08 + wobble(h, 50, 9) * 0.02; dj.position.x = -0.2 + wobble(h, 55, 9) * 0.03;
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]])); mouthS = 1.4;
      } else { cab.position.z = -0.08; dj.position.x = -0.2; }
      placePose(body, S.get('place'));
      H.F.blink(blink);
      H.F.mouth.scale.set(1, mouthS, 1);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

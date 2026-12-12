// "Comando Estrella" — héroe de póster futurista: mentón cuadrado, gafas con forma de estrella y casco con
// estrella dorada. Lleva a la cintura una torreta-anillo en estrella con 5 cañones que apuntan en las
// 5 direcciones del disparo (arriba, abajo, atrás y dos diagonales hacia delante).
// `shoot` (0.35 s): los 5 cañones escupen a la vez, la torreta gira un poco; muzzle en el centro.
import {
  THREE, toon, glow, roundedBox, capsule, PAL,
  mesh, grp, sph, cyl, torus, makeArm, mitten, starGeo,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, rivets, muzzleFlash,
} from './_comun.js';
import { NEON, futMats, trooper } from './_futuro.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const M = futMats('estrella', { accent: NEON.yellow, accent2: NEON.cyan });
  const mGold = toon(0xf2c23a, { rim: 0xffffff, rimStrength: 0.5 });
  const mHair = toon(0xf0d070, { rim: 0xffffff, rimStrength: 0.45 });
  const mLens = toon(0x2a1a40, { rim: 0xff9af0, rimStrength: 0.9 });
  const mGlove = toon(0x3a3e4a, { rimStrength: 0.35 });

  const H = trooper(body, M, {
    hipY: 0.17, gap: 0.085, legR: 0.056, helmet: 'open',
    profile: [[0, 0], [0.11, 0], [0.15, 0.04], [0.165, 0.12], [0.172, 0.2], [0.14, 0.25], [0.08, 0.28], [0, 0.29]],
    R: 0.178, headY: 0.17, skullScale: [1, 1.0, 1],
    face: {
      eyeSize: 0.05, eyeGap: 0.068, eyeY: 0.1, iris: 0x2a5aa8, lidMat: M.skin, lid: 0.3,
      browMat: mHair, browY: 0.48, browX: 0.36, browTilt: -0.1, browLen: 0.065, browThick: 0.02,
      noseR: 0.034, noseY: -0.1, earR: 0.046,
      mouth: 'grin', mouthY: -0.4, mouthW: 0.06, mouthH: 0.45, mouthRoll: -0.12,
    },
    shoulder: [0, 0.23, 0.158],
  });
  const { torso, chest, head, F } = H;
  const R = H.R;
  // mentón de héroe con hoyuelo
  const chin = mesh(F.face, sph(0.06, 18, 12), M.skin); F.place(chin, 0, -0.78, -0.035); chin.scale.set(1.3, 0.6, 0.6);
  mesh(F.face, sph(0.008, 6, 4), toon(0xd89a7a), [0, 0, 0]).position.copy(F.at(0, -0.84, 0.0));
  // tupé rubio asomando del casco
  mesh(head, capsule(0.05, 0.08, 6, 10), mHair, [0.12, R * 0.65, 0.0], [0, 0, -1.2], [1, 1, 1.3]);
  // gafas estrella
  const shades = grp(F.face); shades.position.copy(F.eyes.position).add(new THREE.Vector3(0, 0.004, 0.04));
  for (const sx of [-1, 1]) {
    mesh(shades, new THREE.ExtrudeGeometry((() => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.022 : 0.05; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } sh.closePath(); return sh; })(), { depth: 0.01, bevelEnabled: false }), mLens, [sx * 0.068, 0, -0.01], [0, sx * 0.2, 0]);
  }
  mesh(shades, capsule(0.004, 0.03, 3, 6), mGold, [0, 0.01, 0.0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  // estrella dorada en el casco
  const hs = grp(H.helmet, [R * 0.75, R * 0.75, 0], [0, 0, -0.8]);
  mesh(hs, starGeo(0.05, 0.022, 5), mGold, [0, 0, 0], [0, Math.PI / 2, 0]);
  // capa corta magenta (héroe)
  const cape = mesh(chest, new THREE.CylinderGeometry(0.19, 0.25, 0.24, 20, 3, true, Math.PI * 0.75, Math.PI * 0.5), toon(0xd83ab8, { side: THREE.DoubleSide, rim: 0xff9af0, rimStrength: 0.4 }), [0, 0.13, 0]);

  // ---------- Torreta estrella a la cintura ----------
  const tur = grp(torso, [0, 0.06, 0]);
  const spin = grp(tur);
  mesh(spin, torus(0.21, 0.035, 10, 40), M.armor, [0, 0, 0], [Math.PI / 2, 0, 0]);
  mesh(spin, torus(0.21, 0.008, 6, 40), M.neon, [0, 0.03, 0], [Math.PI / 2, 0, 0]).userData.noOutline = true;
  const dirs = [[0, -1], [0, 1], [-1, 0], [0.82, -0.57], [0.82, 0.57]];
  const barrels = [];
  for (const [dx, dz] of dirs) {
    const a = Math.atan2(-dz, dx);
    const b = grp(spin, [dx * 0.22, 0, dz * 0.22], [0, a, 0]);
    mesh(b, roundedBox(0.06, 0.06, 0.06, 0.015, 2), mGold, [0.0, 0, 0]);
    const brl = mesh(b, cyl(0.022, 0.026, 0.12, 14), M.grey, [0.08, 0, 0], [0, 0, Math.PI / 2]);
    mesh(b, torus(0.024, 0.006, 6, 14), M.dark, [0.14, 0, 0], [0, Math.PI / 2, 0]);
    mesh(b, cyl(0.016, 0.016, 0.004, 12), M.sole, [0.142, 0, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
    const fl = muzzleFlash(b, [0.17, 0, 0], 0xffe27a, 0.7);
    barrels.push({ b, brl, fl });
  }
  // asas
  const handR = mitten(tur, mGlove, 0.046, 1, [0.12, 0.06, 0.17], {});
  const handL = mitten(tur, mGlove, 0.046, -1, [0.12, 0.06, -0.17], {});
  const armR = makeArm(body, H.shR, handR, M.suit, M.suit, { r: 0.042, sleeve: 0.5, sleeveR: 1.15, cuff: M.neon });
  const armL = makeArm(body, H.shL, handL, M.suit, M.suit, { r: 0.042, sleeve: 0.5, sleeveR: 1.15, cuff: M.neon });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.0, 0); tur.add(muzzle);

  finish(root);

  const S = actions({ shoot: 0.35, hurt: 0.3, place: 0.42 });
  let spinA = 0;
  return {
    root, muzzle, play: S.play,
    update(dt) {
      S.tick(dt);
      const t = S.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.35, 0); body.scale.set(1, 1, 1);
      // --- idle: pose de póster, saca pecho, guiña y le brilla la sonrisa ---
      const cyc = (t % 5) / 5;
      const pose = kf(cyc, [[0, 0], [0.6, 0], [0.68, 1], [0.86, 1], [0.92, 0], [1, 0]]);
      torso.rotation.set(0, 0, -0.03 - pose * 0.08 + Math.sin(t * 1.6) * 0.02);
      chest.scale.set(1 + pose * 0.04, 1 + Math.sin(t * 1.8) * 0.015 + pose * 0.03, 1 + pose * 0.04);
      head.rotation.set(Math.sin(t * 1.2) * 0.04, -0.35 - pose * 0.1, 0.1 * pose + 0.04);
      cape.rotation.y = Math.sin(t * 3) * 0.06;
      tur.rotation.set(Math.sin(t * 1.7) * 0.03, 0.85, 0); // 0.85 = compensa el giro del cuerpo y del motor: cañones alineados con las direcciones reales
      barrels.forEach(({ fl }) => fl.fire(null));
      let wink = pose > 0.5 ? 1 : 0, blink = blinkAt(t, seed), mouthS = 0.7 + pose * 0.3;
      const s = S.get('shoot');
      if (s != null) {
        const k = kf(s, [[0, 0], [0.03, 1], [0.15, 0.3], [0.35, 0]]);
        barrels.forEach(({ brl, fl }) => { brl.position.x = 0.08 - k * 0.03; if (s < 0.1) fl.fire(s / 0.1); });
        spinA += dt * 6 * (1 - s / 0.35);
        chest.scale.y += k * 0.04; mouthS = 1.1; wink = 0; blink = Math.max(blink, k * 0.6);
      } else barrels.forEach(({ brl }) => (brl.position.x = 0.08));
      spinA *= 0.9; spin.rotation.y = Math.sin(spinA) * 0.15;
      const h = S.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.15], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]]));
        mouthS = 1.4; wink = 0;
      }
      placePose(body, S.get('place'));
      F.blink(blink);
      F.eyeL.scale.y *= 1 - wink * 0.9;
      F.mouth.scale.set(1, mouthS, 1);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

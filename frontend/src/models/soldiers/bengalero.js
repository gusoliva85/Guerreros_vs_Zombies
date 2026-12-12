// "Bengalero" — soldado futurista pirómano feliz: armadura blanca con neón naranja/magenta, casco abierto
// con visor levantado, bandolera de cartuchos de bengala y una pistola de bengalas de boca ancha.
// `shoot` (0.4 s): retroceso, fogonazo naranja y humo; muzzle en la boca del arma.
import {
  THREE, toon, glow, roundedBox, capsule, PAL,
  mesh, grp, sph, cyl, torus, lumpy, makeArm, mitten,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, rivets, muzzleFlash,
} from './_comun.js';
import { NEON, futMats, trooper } from './_futuro.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const M = futMats('bengal', { accent: NEON.orange, accent2: NEON.magenta });
  const mHair = toon(0xd8602a, { rim: 0xffc080, rimStrength: 0.45 });
  const mSoot = toon(0x6a5a5a, { rimStrength: 0 });
  const mGun = toon(0xff7a2a, { rim: 0xffd8a0, rimStrength: 0.5 });
  const mShell = toon(0xd8322a, { rimStrength: 0.35 }); const mShellCap = toon(PAL.brass, { rimStrength: 0.5 });
  const mGlove = toon(0x3a3e4a, { rimStrength: 0.35 });
  const mSmoke = glow(0xb8b0a8, 0.9, { transparent: true, opacity: 0.6, depthWrite: false });

  const H = trooper(body, M, {
    hipY: 0.16, gap: 0.08, legR: 0.054, backpack: true,
    profile: [[0, 0], [0.11, 0], [0.148, 0.04], [0.158, 0.11], [0.156, 0.18], [0.128, 0.24], [0.075, 0.272], [0, 0.282]],
    R: 0.185, headY: 0.17,
    face: {
      eyeSize: 0.058, eyeGap: 0.07, eyeY: 0.1, iris: 0x8a3a10, lidMat: M.skin, lid: 0.2,
      browMat: mHair, browY: 0.44, browX: 0.36, browTilt: 0.2, browLen: 0.06, browThick: 0.02,
      noseR: 0.036, noseY: -0.12, earR: 0.048,
      mouth: 'grin', mouthY: -0.42, mouthW: 0.06, mouthH: 0.6,
    },
    shoulder: [0, 0.222, 0.155],
  });
  const { torso, chest, head, F } = H;
  const R = H.R;
  // mechón pelirrojo chamuscado saliendo del casco + tizne
  for (let i = 0; i < 4; i++) mesh(head, new THREE.ConeGeometry(0.03, 0.08, 6), mHair, [0.12 + i * 0.008, R * 0.62 - i * 0.02, -0.05 + i * 0.035], [0.3 * (i - 1.5), 0, -1.1 - i * 0.1]);
  for (const [ax, ay] of [[0.5, -0.15], [-0.45, 0.2]]) { const m = mesh(F.face, sph(0.016, 10, 8), mSoot, [0, 0, 0], [0, 0, 0], [1.3, 1, 0.3]); F.place(m, ax, ay, -0.004); m.userData.noOutline = true; }
  // bandolera de cartuchos de bengala cruzada
  const band = grp(chest, [0.0, 0.14, 0], [0.62, 0, 0]);
  mesh(band, torus(0.175, 0.016, 6, 36), M.dark, [0, 0, 0], [Math.PI / 2, 0, 0], [1.05, 1, 1]);
  for (let i = 0; i < 6; i++) {
    const a = -0.9 + i * 0.36;
    const g = grp(band, [Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19], [0, -a, 0]);
    mesh(g, cyl(0.016, 0.016, 0.05, 10), mShell, [0, 0, 0], [Math.PI / 2, 0, 0]).userData.outlineThickness = 0.004;
    mesh(g, cyl(0.017, 0.017, 0.012, 10), mShellCap, [0, 0, -0.03], [Math.PI / 2, 0, 0]).userData.noOutline = true;
  }

  // ---------- Pistola de bengalas ----------
  const gun = grp(torso, [0.22, 0.17, 0.08]);
  const gk = grp(gun);
  mesh(gk, roundedBox(0.16, 0.06, 0.06, 0.02, 3), mGun, [0.04, 0.03, 0]);
  mesh(gk, cyl(0.045, 0.04, 0.14, 20), mGun, [0.16, 0.04, 0], [0, 0, Math.PI / 2]);
  mesh(gk, torus(0.045, 0.01, 8, 20), M.dark, [0.235, 0.04, 0], [0, Math.PI / 2, 0]);
  mesh(gk, cyl(0.035, 0.035, 0.006, 16), M.sole, [0.237, 0.04, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  mesh(gk, torus(0.042, 0.006, 6, 20), M.neon, [0.13, 0.04, 0], [0, Math.PI / 2, 0]).userData.noOutline = true;
  mesh(gk, roundedBox(0.06, 0.12, 0.05, 0.02, 2), M.dark, [-0.03, -0.05, 0], [0, 0, -0.3]);
  mesh(gk, torus(0.024, 0.006, 6, 14, Math.PI), M.grey, [0.02, -0.02, 0], [0, 0, Math.PI]);
  mesh(gk, roundedBox(0.04, 0.03, 0.02, 0.008, 1), M.grey, [-0.04, 0.07, 0], [0, 0, 0.4]);
  rivets(gk, M.grey, [[0.06, 0.03, 0.032], [0.0, 0.03, 0.032]], 0.006);
  const tip = new THREE.Object3D(); tip.position.set(0.25, 0.04, 0); gk.add(tip);
  const fl = muzzleFlash(gk, [0.27, 0.04, 0], 0xff8a2a, 1.2);
  const smoke = [];
  for (let i = 0; i < 3; i++) { const s = mesh(gun, sph(0.03, 10, 8), mSmoke.clone()); s.userData.noOutline = true; s.visible = false; smoke.push(s); }
  const handR = mitten(gk, mGlove, 0.046, 1, [-0.04, -0.04, 0.0], {});
  const handL = mitten(gk, mGlove, 0.046, -1, [0.12, -0.02, -0.05], {});
  const armR = makeArm(body, H.shR, handR, M.suit, M.suit, { r: 0.04, sleeve: 0.5, sleeveR: 1.15, cuff: M.neon });
  const armL = makeArm(body, H.shL, handL, M.suit, M.suit, { r: 0.04, sleeve: 0.5, sleeveR: 1.15, cuff: M.neon });
  const muzzle = new THREE.Object3D(); tip.add(muzzle);

  finish(root);

  const S = actions({ shoot: 0.4, hurt: 0.3, place: 0.42 });
  return {
    root, muzzle, play: S.play,
    update(dt) {
      S.tick(dt);
      const t = S.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.35, 0); body.scale.set(1, 1, 1);
      // --- idle: se balancea ansioso, sopla la boca del arma, sonríe de oreja a oreja ---
      const sw = Math.sin(t * 2.2);
      torso.rotation.set(sw * 0.04, 0, -0.04 + Math.sin(t * 1.4) * 0.02);
      chest.scale.set(1, 1 + Math.sin(t * 1.8) * 0.015, 1);
      const cyc = (t % 6) / 6;
      const blow = kf(cyc, [[0, 0], [0.7, 0], [0.76, 1], [0.9, 1], [0.95, 0], [1, 0]]);
      gun.position.set(0.22 - blow * 0.04, 0.17 + blow * 0.12, 0.08 + blow * 0.04);
      gun.rotation.set(0, 0, blow * 0.9 + Math.sin(t * 2.2) * 0.03);
      head.rotation.set(sw * 0.05, -0.3 + blow * 0.1, -0.05 - blow * 0.1);
      let mouthS = 0.8 - blow * 0.4, blink = blinkAt(t, seed);
      fl.fire(null); smoke.forEach((s) => (s.visible = false));
      const s = S.get('shoot');
      if (s != null) {
        const k = kf(s, [[0, 0], [0.03, 1], [0.15, 0.3], [0.4, 0]]);
        gun.rotation.z += k * 0.6; gun.position.x -= k * 0.05;
        torso.rotation.z += k * 0.12; head.rotation.z += k * 0.15;
        if (s < 0.1) fl.fire(s / 0.1);
        smoke.forEach((m, i) => { const u = clamp01((s - 0.04 - i * 0.04) / 0.3); m.visible = u > 0 && u < 1; m.position.set(0.28 + u * 0.12, 0.08 + u * 0.12 + i * 0.02, (i - 1) * 0.02); m.scale.setScalar(0.5 + u * 1.4); m.material.opacity = 0.6 * (1 - u); });
        mouthS = 1.2; blink = Math.max(blink, k * 0.5);
      }
      const h = S.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.15], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]]));
        mouthS = 1.4;
      }
      placePose(body, S.get('place'));
      F.blink(blink);
      F.mouth.scale.set(1, mouthS, 1);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}
const clamp01 = (x) => Math.max(0, Math.min(1, x));

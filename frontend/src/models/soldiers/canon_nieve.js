// "Cañón de Nieve" — cañón de pista de esquí militarizado: carcasa de turbina pintada de camuflaje
// nevado con franjas de peligro, hélice que gira tras la rejilla trasera, anillo de toberas en la boca,
// tolva llena de nieve, montado sobre un trineo de patines con estabilizadores. Lo maneja un cabo
// chiquito con antiparras y ushanka que tira de la palanca. `shoot` = la turbina ruge, culatazo y
// nubarrón de nieve por la boca a los 0.18 s (`muzzle`).
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, lumpy, rep,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, rivets,
} from './_comun.js';
import { SPIN, report, hazardTex, metalTex } from './_comun2.js';
import { arcMats, arctic, arcArm, snowPatch, bake, handBaked, SNOW_CAMO } from './_artico.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const M = arcMats('canonN', { seed: 29, name: 'NEVADA', mitt: '#e0a020', scarfA: '#c8322e', scarfB: '#f4efe4' });
  const mShell = toon(0xffffff, { map: rep(camoTexture(['#dfe7ee', '#9fb2c4', '#6f8498', '#c4d2de'], 31), 1.5, 1), rim: 0xe8f4ff, rimStrength: 0.4 });
  const mHaz = toon(0xffffff, { map: hazardTex('canonN', '#f2c418', '#1c1a1e', 12) });
  const mSteel = toon(0xffffff, { map: metalTex('canonN', '#4a5464'), rim: 0xc8d8ff, rimStrength: 0.5 });
  const mDark = toon(0x16181e, { rimStrength: 0 });
  const mFan = toon(0xd8322a, { rimStrength: 0.4 });
  const mRunner = toon(0x9aa6b4, { rim: 0xffffff, rimStrength: 0.6 });
  const mSnowPile = toon(0xd8e6f2, { rim: 0xffffff, rimStrength: 0.3 });
  const mLight = glow(0xff4a2a, 2);
  const mGog = toon(0x30a0d0, { emissive: 0x0a3a5a, rim: 0xffffff, rimStrength: 0.9 });

  snowPatch(body, M, 0.4, [0, 0, 0], 17);
  // ---------- Trineo ----------
  const sled = grp(body, [0.06, 0, -0.04]);
  bake(sled, mRunner, (t) => {
    for (const z of [-0.14, 0.14]) mesh(t, tube([[-0.25, 0.02, z], [0.18, 0.02, z], [0.26, 0.05, z], [0.28, 0.1, z]], 0.014, 16, 6), mRunner);
  }, { outline: 0.005 });
  mesh(sled, roundedBox(0.42, 0.04, 0.32, 0.015, 2), mSteel, [0, 0.08, 0]);
  bake(sled, mSteel, (t) => { for (const x of [-0.18, 0.14]) for (const z of [-0.14, 0.14]) mesh(t, cyl(0.012, 0.012, 0.06, 6), mSteel, [x, 0.045, z]); });
  // torreta
  const turret = grp(sled, [0, 0.1, 0]);
  mesh(turret, cyl(0.1, 0.12, 0.08, 18), mShell, [0, 0.04, 0]);
  bake(turret, mSteel, (t) => { for (const z of [-0.1, 0.1]) mesh(t, roundedBox(0.08, 0.16, 0.025, 0.01, 1), mSteel, [0, 0.14, z]); });
  // ---------- Cañón-turbina ----------
  const barrelP = grp(turret, [0, 0.2, 0], [0, 0, 0.42]);
  const barrel = grp(barrelP);
  mesh(barrel, lathe([[0.13, -0.2], [0.15, -0.17], [0.15, 0.1], [0.135, 0.2], [0.11, 0.24], [0.1, 0.24], [0.1, -0.2]], 28), mShell, [0, 0, 0], [0, 0, -Math.PI / 2]);
  mesh(barrel, cyl(0.152, 0.152, 0.05, 28, true), mHaz, [-0.06, 0, 0], [0, 0, Math.PI / 2]);
  mesh(barrel, torus(0.115, 0.018, 8, 28), mSteel, [0.24, 0, 0], [0, Math.PI / 2, 0]);
  bake(barrel, mDark, (t) => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; mesh(t, cyl(0.01, 0.012, 0.03, 8), mDark, [0.25, Math.sin(a) * 0.115, Math.cos(a) * 0.115], [0, 0, Math.PI / 2]); } });
  mesh(barrel, cyl(0.1, 0.1, 0.01, 24), mDark, [0.215, 0, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  // rejilla trasera + hélice
  bake(barrel, mSteel, (t) => { mesh(t, torus(0.13, 0.012, 6, 28), mSteel, [-0.2, 0, 0], [0, Math.PI / 2, 0]); for (let i = -2; i <= 2; i++) mesh(t, cyl(0.004, 0.004, 0.25 - Math.abs(i) * 0.04, 4), mSteel, [-0.205, 0, i * 0.05]); }, { outline: 0.004 });
  const fan = grp(barrel, [-0.17, 0, 0]);
  bake(fan, mFan, (t) => { mesh(t, sph(0.03, 10, 8), mFan); for (let i = 0; i < 4; i++) mesh(t, roundedBox(0.01, 0.11, 0.04, 0.005, 1), mFan, [0, Math.sin(i * Math.PI / 2) * 0.06, Math.cos(i * Math.PI / 2) * 0.06], [i * Math.PI / 2 + 0.4, 0, 0]); }, { outline: 0.004 });
  bake(barrel, mSteel, (t) => rivets(t, mSteel, [[0.05, 0.15, 0.03], [0.05, 0.15, -0.03], [-0.12, 0.15, 0.03]], 0.008), { noOutline: true });
  // tolva con nieve + piloto
  const hop = grp(barrel, [-0.06, 0.15, 0]);
  mesh(hop, cyl(0.075, 0.05, 0.08, 14), mSteel, [0, 0.04, 0]);
  mesh(hop, lumpy(sph(0.075, 14, 10), 0.18, 40), mSnowPile, [0, 0.09, 0], [0, 0, 0], [1, 0.55, 1]);
  const lamp = mesh(barrel, sph(0.018, 8, 6), mLight, [0.12, 0.13, 0.06]);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.3, 0, 0); barrel.add(muzzle);
  // nubarrón de nieve
  const cloud = grp(barrel, [0.3, 0, 0]);
  const blobs = [];
  for (let i = 0; i < 4; i++) { const b = mesh(cloud, lumpy(sph(0.06, 12, 10), 0.2, 50, i), toon(0xeef6fc, { transparent: true, opacity: 0.9, rim: 0xffffff, rimStrength: 0.4 })); b.userData.noOutline = true; blobs.push(b); }
  cloud.visible = false;

  // ---------- Operador ----------
  const opG = grp(body, [-0.26, 0, 0.22], [0, 0.35, 0]);
  opG.scale.setScalar(0.72);
  const op = grp(opG);
  const A = arctic(op, M, {
    seed, hat: 'ushanka', R: 0.2, hatOpts: { furMat: M.furB, crown: toon(0x3a5a8a, { rimStrength: 0.35 }) }, breath: false, scarf: false,
    face: { iris: 0x2a3a5a, browTilt: -0.15 },
    mouth: { y: -0.44, w: 0.055, h: 0.04, open: 0.8 },
  });
  // antiparras sobre los ojos
  const gog = grp(A.head, [0, 0, 0], [0, 0, 0]);
  mesh(gog, torus(A.R * 0.99, 0.018, 6, 36), toon(0x2a2a2e), [0, A.R * 0.42, 0], [Math.PI / 2, 0, 0], [1, 1, 1]);
  bake(gog, mGog, (t) => { for (const z of [-0.075, 0.075]) mesh(t, cyl(0.055, 0.055, 0.03, 16), mGog, [A.R * 0.86, A.R * 0.48, z], [0, 0, Math.PI / 2 - 0.5]); }, { outline: 0.006 });
  // palanca de control
  const box = grp(op, [0.3, 0, 0.0]);
  mesh(box, roundedBox(0.12, 0.32, 0.12, 0.02, 2), mSteel, [0, 0.16, 0]);
  mesh(box, roundedBox(0.13, 0.04, 0.13, 0.015, 1), mHaz, [0, 0.3, 0]);
  const lever = grp(box, [0, 0.32, 0]);
  mesh(lever, cyl(0.01, 0.01, 0.16, 8), mDark, [0, 0.08, 0]);
  mesh(lever, sph(0.026, 12, 10), mFan, [0, 0.16, 0]);
  const handR = handBaked(lever, M.mitt, 0.05, 1, [0, 0.15, 0.03], { mitt: true });
  const handL = handBaked(A.torso, M.mitt, 0.05, -1, [0.14, 0.12, -0.15], { mitt: true });
  const armR = arcArm(op, A.shR, handR, M);
  const armL = arcArm(op, A.shL, handL, M);

  finish(root);
  report(root, 'canon_nieve');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.65, hurt: 0.3, place: 0.42 });
  const T = 0.18;
  let fanA = 0;
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.3 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: la turbina gira en ralentí con vibración, el piloto parpadea, el cabo zapatea de frío ---
      let fanV = 9, vib = 0.002, blink = blinkAt(t, seed), mo = 0.5 + Math.abs(Math.sin(t * 8)) * 0.15, leverA = 0.3;
      barrelP.rotation.set(0, 0, 0.42 + Math.sin(t * 0.6) * 0.03);
      barrel.position.set(0, 0, 0);
      turret.rotation.y = Math.sin(t * 0.5) * 0.06;
      op.position.set(0, Math.abs(Math.sin(t * 6)) * 0.01, 0);
      A.torso.rotation.set(0, 0, -0.04 + Math.sin(t * 6) * 0.02);
      A.head.rotation.set(Math.sin(t * 1.1) * 0.05, 0.1, 0.05);
      cloud.visible = false;
      mLight.color.setRGB(1, 0.3, 0.16).multiplyScalar((t % 1) < 0.5 ? 2.2 : 0.4);
      const s = st.get('shoot');
      if (s != null) {
        leverA = kf(s, [[0, 0.3], [0.12, -0.6], [0.5, -0.6], [0.65, 0.3]]);
        fanV = kf(s, [[0, 9], [0.15, 40], [0.4, 30], [0.65, 9]]);
        vib = kf(s, [[0, 0.002], [0.15, 0.008], [0.4, 0.004], [0.65, 0.002]]);
        barrel.position.x = kf(s, [[0, 0], [T, 0], [T + 0.04, -0.07], [0.4, 0], [0.65, 0]]);
        barrelP.rotation.z += kf(s, [[0, 0], [T, 0], [T + 0.04, 0.12], [0.45, 0], [0.65, 0]]);
        const sq = kf(s, [[0, 1], [T, 1], [T + 0.04, 0.92], [0.35, 1.03], [0.65, 1]]);
        sled.scale.set(2 - sq, sq, 2 - sq);
        if (s > T) {
          const u = Math.min(1, (s - T) / 0.42);
          cloud.visible = u < 1;
          blobs.forEach((b, i) => {
            const a = i * 1.57;
            b.position.set(u * (0.12 + i * 0.04), Math.sin(a) * u * 0.08, Math.cos(a) * u * 0.08);
            b.scale.setScalar(0.7 + u * (2.4 + i * 0.3)); b.material.opacity = 0.9 * (1 - u * u);
          });
        }
        mo = kf(s, [[0, 0.5], [0.12, 1.4], [0.45, 1.2], [0.65, 0.5]]);
        A.head.rotation.z += kf(s, [[0, 0], [T + 0.04, 0.18], [0.65, 0]]);
      }
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 50, 9) * 0.025;
        op.rotation.z = kf(h, [[0, 0], [0.05, 0.15], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]])); mo = 1.3;
      } else op.rotation.z = 0;
      placePose(body, st.get('place'));
      fanA += fanV * dt; fan.rotation.x = fanA;
      barrel.position.y = Math.sin(t * 60) * vib;
      lever.rotation.z = leverA;
      A.idle(t, 1, 0.8);
      A.F.blink(blink);
      A.mouth.set(mo, 1);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

// "Quitanieves Kamikaze" — maquinita quitanieves petisa y panzona: chasis de camuflaje nevado, pala
// frontal curva con franjas de peligro y dientes de acero, ruedas de tacos con cadenas, caño de escape
// humeante, baliza naranja y un conductor desquiciado con antiparras bajadas, bufanda al viento y
// sonrisa de oreja a oreja. Idle: motor en ralentí (vibra, tose humo). `shoot`/`place` = ¡arranca!:
// acelera el motor, humo negro, se encabrita y sale disparada hacia +X.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, lumpy, rep,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { SPIN, report, hazardTex, metalTex, treadPlateTex } from './_comun2.js';
import { puffs } from './_comun3.js';
import { arcMats, arctic, arcArm, snowPatch, bake, handBaked } from './_artico.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const M = arcMats('quita', { seed: 37, name: 'KAMIKAZE', mitt: '#2a2a2e', mittStripe: '#e0a020', scarfA: '#e03a2a', scarfB: '#f2c418' });
  const mBody = toon(0xffffff, { map: rep(camoTexture(['#e2e9ef', '#a4b6c6', '#7a8ea2', '#c8d4de'], 41), 1.4, 1), rim: 0xe8f4ff, rimStrength: 0.4 });
  const mHaz = toon(0xffffff, { map: hazardTex('quita', '#f29a18', '#1c1a1e', 8) });
  const mBlade = toon(0xf2a020, { rim: 0xfff0c0, rimStrength: 0.45 });
  const mSteel = toon(0xffffff, { map: metalTex('quita', '#5a6474'), rim: 0xd8e8ff, rimStrength: 0.55 });
  const mPlate = toon(0xffffff, { map: treadPlateTex('quita', '#7d8594') });
  const mTire = toon(0x24222a, { rim: 0x8a8a9a, rimStrength: 0.3 });
  const mHub = toon(0xf2c418, { rimStrength: 0.5 });
  const mDark = toon(0x16181e, { rimStrength: 0 });
  const mBeacon = glow(0xff8a1a, 2.4);
  const mGog = toon(0x40c0f0, { emissive: 0x0a4060, rim: 0xffffff, rimStrength: 0.9 });
  const mSmokeK = toon(0x4a4650, { transparent: true, opacity: 0.85, rimStrength: 0.1 });

  snowPatch(body, M, 0.4, [-0.02, 0, 0], 19);
  const car = grp(body);
  const chassis = grp(car, [0, 0.12, 0]);
  // carrocería
  mesh(chassis, roundedBox(0.42, 0.18, 0.34, 0.06, 3), mBody, [-0.02, 0.1, 0]);
  mesh(chassis, roundedBox(0.44, 0.04, 0.36, 0.015, 2), mHaz, [-0.02, 0.02, 0]);
  mesh(chassis, roundedBox(0.2, 0.06, 0.3, 0.02, 2), mPlate, [0.1, 0.2, 0]);
  // capó con rejilla y faros
  bake(chassis, mDark, (t) => { for (let i = 0; i < 4; i++) mesh(t, roundedBox(0.01, 0.012, 0.18, 0.004, 1), mDark, [0.195, 0.07 + i * 0.025, 0]); }, { noOutline: true });
  bake(chassis, mSteel, (t) => { for (const z of [-0.12, 0.12]) mesh(t, cyl(0.034, 0.03, 0.03, 14), mSteel, [0.2, 0.17, z], [0, 0, Math.PI / 2]); });
  const mHead = glow(0xfff2b0, 2);
  bake(chassis, mHead, (t) => { for (const z of [-0.12, 0.12]) mesh(t, new THREE.CylinderGeometry(0.026, 0.026, 0.01, 14), mHead, [0.217, 0.17, z], [0, 0, Math.PI / 2]); }, { noOutline: true });
  // pala frontal curva con dientes
  const blade = grp(chassis, [0.3, -0.02, 0]);
  const bShape = []; for (let i = 0; i <= 8; i++) { const a = -0.3 + (i / 8) * 1.4; bShape.push([0.12 + Math.cos(a) * 0.0, Math.sin(a) * 0.12]); }
  const bladeGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.46, 20, 1, true, Math.PI * 0.25, Math.PI * 0.55);
  mesh(blade, bladeGeo, toon(0xf2a020, { side: THREE.DoubleSide, rim: 0xfff0c0, rimStrength: 0.45 }), [-0.1, 0.1, 0], [Math.PI / 2, 0, 0]);
  mesh(blade, roundedBox(0.03, 0.05, 0.47, 0.01, 1), mHaz, [0.05, 0.19, 0], [0, 0, -0.3]);
  bake(blade, mSteel, (t) => { mesh(t, roundedBox(0.02, 0.02, 0.48, 0.006, 1), mSteel, [0.035, -0.01, 0]); for (let i = 0; i < 6; i++) mesh(t, new THREE.ConeGeometry(0.014, 0.035, 4), mSteel, [0.05, -0.02, -0.2 + i * 0.08], [0, 0, -Math.PI / 2 - 0.3]); for (const z of [-0.1, 0.1]) mesh(t, roundedBox(0.14, 0.025, 0.025, 0.008, 1), mSteel, [-0.07, 0.08, z]); });
  void bShape; void mBlade;
  // ruedas de tacos con cadenas
  const wheels = [];
  for (const [x, z] of [[0.12, 0.19], [0.12, -0.19], [-0.14, 0.19], [-0.14, -0.19]]) {
    const w = grp(car, [x, 0.085, z]);
    mesh(w, lumpy(cyl(0.085, 0.085, 0.07, 18), 0.05, 60), mTire, [0, 0, 0], [Math.PI / 2, 0, 0]);
    mesh(w, cyl(0.04, 0.04, 0.074, 12), mHub, [0, 0, 0], [Math.PI / 2, 0, 0]);
    wheels.push(w);
  }
  // escape con humo + baliza
  const exh = grp(chassis, [-0.2, 0.18, -0.12]);
  mesh(exh, cyl(0.018, 0.018, 0.18, 10), mSteel, [0, 0.07, 0]);
  mesh(exh, cyl(0.024, 0.02, 0.03, 10), mDark, [0, 0.17, 0]);
  const smoke = puffs(exh, [0, 0.2, 0], 4, { r: 0.035, up: 0.25, drift: -0.12, speed: 0.6, alpha: 0.55, color: 0x9a96a0, bright: 0.7 });
  const beacon = grp(chassis, [-0.14, 0.2, 0.12]);
  mesh(beacon, cyl(0.022, 0.026, 0.02, 12), mDark, [0, 0.01, 0]);
  const bLamp = mesh(beacon, sph(0.025, 12, 8), mBeacon, [0, 0.035, 0], [0, 0, 0], [1, 1.2, 1]);
  // humo negro del arranque
  const burst = [];
  for (let i = 0; i < 2; i++) { const b = mesh(exh, lumpy(sph(0.05, 12, 8), 0.2, 50, i), mSmokeK.clone()); b.userData.noOutline = true; b.visible = false; burst.push(b); }

  // ---------- Conductor ----------
  const drv = grp(chassis, [-0.08, 0.06, 0]);
  drv.scale.setScalar(0.62);
  const A = arctic(drv, M, {
    seed, hat: 'ushanka', R: 0.21, hatOpts: { furMat: M.furB, crown: toon(0xc8322e, { rimStrength: 0.35 }) },
    face: { iris: 0x1a2a3a, browTilt: -0.35, browThick: 0.022 },
    mouth: { y: -0.42, w: 0.08, h: 0.05, open: 1, bottomTeeth: true },
    hem: false, breath: false,
  });
  // piernas/botas quedan dentro del chasis: se quitan para ahorrar mallas
  for (const m of [A.legs.legs, A.legs.boot, A.legs.sole, A.buckle]) if (m) m.parent.remove(m);
  drv.children.filter((c) => c.isMesh && c.material === M.fur).forEach((c) => drv.remove(c));
  // antiparras bajadas sobre los ojos
  const gog = grp(A.head);
  mesh(gog, torus(A.R * 1.0, 0.02, 6, 36), toon(0x2a2a2e), [0, -0.0, 0], [Math.PI / 2, 0, 0]);
  bake(gog, mGog, (t) => { for (const z of [-0.08, 0.08]) mesh(t, cyl(0.06, 0.062, 0.035, 18), mGog, [A.R * 0.9, -0.004, z], [0, 0, Math.PI / 2]); }, { outline: 0.007 });
  // volante
  const wheelG = grp(drv, [0.3, 0.42, 0], [0, 0, 0.9]);
  mesh(wheelG, torus(0.09, 0.016, 8, 24), mDark, [0, 0, 0], [Math.PI / 2, 0, 0]);
  mesh(wheelG, cyl(0.012, 0.012, 0.18, 6), mDark, [0, -0.09, 0]);
  const handR = handBaked(wheelG, M.mitt, 0.052, 1, [0, 0.01, 0.09], { mitt: true });
  const handL = handBaked(wheelG, M.mitt, 0.052, -1, [0, 0.01, -0.09], { mitt: true });
  const armR = arcArm(drv, A.shR, handR, M);
  const armL = arcArm(drv, A.shL, handL, M);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.4, 0.1, 0); chassis.add(muzzle);

  finish(root);
  report(root, 'quitanieves');

  // ---------- Animación ----------
  const st = actions({ shoot: 1.2, hurt: 0.3, place: 0.42 });
  let wheelA = 0;
  const play = (a) => { const d = st.play(a); if (a === 'place') st.play('shoot'); return d; };
  return {
    root, muzzle, play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.25 + SPIN, 0); body.scale.set(1, 1, 1);
      car.position.set(0, 0, 0); car.rotation.set(0, 0, 0);
      // --- idle: ralentí traqueteante, el conductor tamborilea el volante y sonríe ---
      let vib = 0.004, wheelV = 0, smokeK = 0.6, blink = blinkAt(t, seed), mo = 0.85, mw = 1.1, wind = 0.8;
      chassis.position.set(0, 0.12 + Math.abs(Math.sin(t * 30)) * vib, 0);
      chassis.rotation.set(Math.sin(t * 27) * vib * 2, 0, 0);
      drv.position.set(-0.08, 0.06 + Math.abs(Math.sin(t * 15)) * 0.006, 0);
      A.head.rotation.set(Math.sin(t * 2) * 0.05, 0.15, Math.sin(t * 3.5) * 0.06);
      wheelG.rotation.set(Math.sin(t * 1.3) * 0.2, 0, 0.9);
      bLamp.rotation.y = t * 6; mBeacon.color.setRGB(1, 0.54, 0.1).multiplyScalar(1.4 + Math.max(0, Math.sin(t * 9)) * 1.4);
      burst.forEach((b) => (b.visible = false));

      const s = st.get('shoot');
      if (s != null) {
        // acelera (0–0.35), humo negro, se encabrita y sale disparada
        vib = kf(s, [[0, 0.004], [0.1, 0.02], [0.35, 0.015], [1.2, 0.008]]);
        chassis.position.y = 0.12 + Math.abs(Math.sin(t * 45)) * vib;
        const go = Math.max(0, s - 0.35);
        car.position.x = go * go * 1.6;
        car.rotation.z = kf(s, [[0, 0], [0.3, -0.03], [0.42, 0.16], [0.6, 0.05], [1.2, 0.02]]);
        car.position.y = kf(s, [[0, 0], [0.42, 0.04], [0.6, 0], [1.2, 0]]);
        wheelV = kf(s, [[0, 0], [0.1, 25], [1.2, 40]]);
        smokeK = 1.5;
        drv.rotation.z = kf(s, [[0, 0], [0.4, -0.25], [0.7, -0.1], [1.2, -0.1]]);
        mo = 1.5; mw = 1.4; wind = 3;
        blink = 0;
        burst.forEach((b, i) => {
          const u = ((s - i * 0.15) / 0.5);
          b.visible = u > 0 && u < 1;
          if (b.visible) { b.position.set(-u * 0.2, 0.2 + u * 0.25, 0); b.scale.setScalar(0.6 + u * 1.8); b.material.opacity = 0.85 * (1 - u); }
        });
      } else drv.rotation.z = 0;
      wheelA -= wheelV * dt;
      wheels.forEach((w) => (w.rotation.z = wheelA));
      const h = st.get('hurt');
      if (h != null) {
        car.position.z += wobble(h, 50, 9) * 0.025;
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]])); mo = 1.3;
      }
      placePose(body, st.get('place'));
      smoke.update(t * (1 + smokeK), smokeK);
      A.idle(t, 0, wind);
      A.F.blink(blink);
      A.mouth.set(mo, mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

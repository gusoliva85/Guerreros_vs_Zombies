// "Lanzador de Brea" — catapultita de madera con cucharón de hierro y un balde de brea hirviendo
// (burbujas que revientan, humo y goterones). La maneja un zapador del desierto con pañuelo al cuello,
// gafas de soldador en la frente y un cazo. 'shoot' = tira de la palanca: el brazo describe un arco y
// el pegote sale en parábola (muzzle en el cucharón).
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, makeArm, mitten,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, clothTexture, fabricTex, rivets,
} from './_comun.js';
import { bake, chibi, stdReact, openMouth, setLid, woodTex, metalTex, hazardTex, SPIN, report } from './_comun2.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const mShirt = toon(0xffffff, { map: fabricTex('brea', {
    base: '#c8a870', seed: 111, seamsU: [0.5], seamsV: [0.2], folds: 20,
    pockets: [{ u: 0.18, v: 0.6, w: 0.08, h: 0.14 }, { u: 0.32, v: 0.6, w: 0.08, h: 0.14 }],
    extra: (g, z) => {
      g.filter = 'blur(3px)'; g.fillStyle = 'rgba(20,14,10,0.8)';
      for (const [x, y, r] of [[0.22, 0.4, 10], [0.3, 0.7, 14], [0.75, 0.5, 12], [0.12, 0.8, 8]]) { g.beginPath(); g.arc(x * z, y * z, r, 0, 7); g.fill(); g.fillRect(x * z - 2, y * z, 4, 22); }
      g.filter = 'none';
      g.fillStyle = '#e8dcb8'; g.fillRect(z * 0.13, z * 0.24, z * 0.09, z * 0.04);
      g.fillStyle = '#2a2418'; g.font = `bold ${z * 0.026}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('PEGOTE', z * 0.175, z * 0.261, z * 0.085);
    },
  }) });
  const mSleeve = toon(0xffffff, { map: rep(clothTexture('breaSleeve', '#c8a870', 'rgba(0,0,0,0.15)', 4), 1, 1) });
  const mPants = toon(0xffffff, { map: rep(clothTexture('breaPants', '#8a7048', 'rgba(0,0,0,0.15)', 4), 1, 1) });
  const mSkin = toon(PAL.skinDeep, { rim: 0xffd0a0, rimStrength: 0.32 });
  const mBlush = toon(0xd86a5a, { rimStrength: 0 });
  const mBrow = toon(0x1e120c);
  const mScarf = toon(0xc8402a);
  const mCap = toon(0xffffff, { map: rep(clothTexture('breaCap', '#d8c090', 'rgba(0,0,0,0.12)', 4), 1, 1) });
  const mGog = toon(0x2a2a32, { rimStrength: 0.4 }); const mGogL = toon(0x3a7a4a, { emissive: 0x0a2010, rim: 0xc8ffd8, rimStrength: 0.9 });
  const mWood = toon(0xffffff, { map: rep(woodTex('brea', '#a8703a', '#5e3518'), 1, 1), rimStrength: 0.3 });
  const mWoodD = toon(0x6a3e1c);
  const mIron = toon(0xffffff, { map: metalTex('breaIron', '#4a4e58'), rim: 0xc8d8ff, rimStrength: 0.5 });
  const mIronL = toon(0x8a94a6, { rimStrength: 0.5 });
  const mRope = toon(0xc8a868);
  const mTar = toon(0x1a1416, { rim: 0x8a9ab8, rimStrength: 0.9 });
  const mTarHot = toon(0x2a1a14, { emissive: 0x3a1004, rim: 0xffb070, rimStrength: 0.7 });
  const mHaz = toon(0xffffff, { map: rep(hazardTex('brea'), 2, 1) });
  const mSmoke = toon(0x8a827a, { transparent: true, opacity: 0.5, rimStrength: 0.1 });
  const mFire = glow(0xff7a2a, 2.4, { transparent: true, additive: true, depthWrite: false });

  // ---------- Catapulta ----------
  const cat = grp(body, [0.12, 0, -0.08]);
  for (const sz of [-1, 1]) mesh(cat, roundedBox(0.46, 0.04, 0.04, 0.01, 1), mWood, [0, 0.05, sz * 0.12]);
  bake(cat, mWoodD, (g) => { for (const x of [-0.18, 0.18]) mesh(g, roundedBox(0.04, 0.03, 0.28, 0.008, 1), mWoodD, [x, 0.05, 0]); for (const sz of [-1, 1]) { mesh(g, roundedBox(0.035, 0.22, 0.035, 0.008, 1), mWoodD, [0.06, 0.16, sz * 0.12], [0, 0, 0.25]); mesh(g, roundedBox(0.035, 0.2, 0.035, 0.008, 1), mWoodD, [0.16, 0.14, sz * 0.12], [0, 0, -0.35]); } });
  const wheels = [];
  for (const [x, sz] of [[0.18, 1], [0.18, -1], [-0.18, 1], [-0.18, -1]]) { const w = mesh(cat, cyl(0.045, 0.045, 0.025, 14), mWoodD, [x, 0.045, sz * 0.15], [Math.PI / 2, 0, 0]); wheels.push(w); }
  mesh(cat, cyl(0.016, 0.016, 0.3, 10), mIron, [0.1, 0.26, 0], [Math.PI / 2, 0, 0]);
  mesh(cat, roundedBox(0.04, 0.03, 0.3, 0.008, 1), mHaz, [0.2, 0.24, 0]);
  // brazo con cucharón (pivote en el eje)
  const arm = grp(cat, [0.1, 0.26, 0]);
  mesh(arm, roundedBox(0.4, 0.035, 0.04, 0.012, 2), mWood, [-0.2, 0, 0]);
  bake(arm, mIronL, (g) => { for (const x of [-0.06, -0.3]) mesh(g, roundedBox(0.012, 0.045, 0.05, 0.004, 1), mIronL, [x, 0, 0]); }, { outline: 0.004 });
  const cup = grp(arm, [-0.42, 0.02, 0]);
  mesh(cup, lathe([[0.0, -0.03], [0.04, -0.028], [0.065, -0.005], [0.07, 0.02], [0.064, 0.022], [0.058, 0.0], [0.035, -0.018], [0, -0.02]], 20), mIron);
  const glob = mesh(cup, lumpy(sph(0.05, 14, 10), 0.18, 40), mTarHot, [0, 0.01, 0], [0, 0, 0], [1, 0.75, 1]);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.03, 0); cup.add(muzzle);
  // cuerdas de torsión
  bake(cat, mRope, (g) => { for (let i = 0; i < 5; i++) mesh(g, torus(0.03, 0.007, 6, 14), mRope, [0.1, 0.26, -0.1 + i * 0.05], [0, 0, 0]); }, { outline: 0.004 });
  // palanca de disparo
  const lever = grp(cat, [-0.2, 0.07, 0.15]);
  mesh(lever, cyl(0.009, 0.009, 0.16, 8), mIron, [0, 0.08, 0]);
  mesh(lever, sph(0.02, 10, 8), toon(0xd4302a), [0, 0.165, 0]);

  // ---------- Balde de brea hirviendo ----------
  const bucket = grp(body, [-0.02, 0, 0.27]);
  mesh(bucket, lathe([[0.075, 0.0], [0.09, 0.14], [0.095, 0.15], [0.085, 0.15], [0.072, 0.012]], 22), mIron);
  const tarTop = mesh(bucket, cyl(0.085, 0.085, 0.01, 20), mTar, [0, 0.135, 0]);
  const bubbles = [];
  for (let i = 0; i < 3; i++) { const b = mesh(bucket, sph(0.02, 10, 8), mTar, [Math.cos(i * 2.1) * 0.04, 0.14, Math.sin(i * 2.1) * 0.04]); bubbles.push(b); }
  mesh(bucket, tube([[-0.09, 0.14, 0], [0, 0.24, 0], [0.09, 0.14, 0]], 0.005, 12, 4), mIronL);
  bake(bucket, mTar, (g) => { for (const a of [0.4, 1.9, 3.5]) mesh(g, capsule(0.01, 0.04, 3, 6), mTar, [Math.cos(a) * 0.09, 0.12, Math.sin(a) * 0.09]); }, { outline: 0.004 });
  // brasero debajo
  bake(bucket, mWoodD, (g) => { for (let i = 0; i < 3; i++) mesh(g, capsule(0.012, 0.12, 3, 6), mWoodD, [0, 0.01, 0], [Math.PI / 2, i * 1.05, 0]); });
  const fire = mesh(bucket, lumpy(sph(0.05, 10, 8), 0.3, 40), mFire, [0.07, 0.03, 0.07]);
  const smoke = [];
  for (let i = 0; i < 3; i++) { const p = mesh(bucket, lumpy(sph(0.04, 12, 8), 0.2, 60, i), mSmoke.clone()); p.userData.noOutline = true; smoke.push(p); }

  // ---------- Zapador ----------
  const man = grp(body, [-0.3, 0, 0.1], [0, 0.2, 0]);
  const manIn = grp(man);
  const C = chibi(manIn, { shirt: mShirt, skin: mSkin, pants: mPants, R: 0.185,
    face: { eyeSize: 0.062, eyeGap: 0.076, eyeY: -0.03, pupil: 0.82, iris: 0x2a1a10, browMat: mBrow, browY: 0.22, browX: 0.4, browLen: 0.055, browThick: 0.017, browTilt: 0.2, noseR: 0.04, noseY: -0.2, blushMat: mBlush } });
  const { torso, head, F } = C;
  mesh(torso, torus(0.08, 0.03, 8, 20), mScarf, [0.01, 0.25, 0], [Math.PI / 2, 0, 0]);
  mesh(torso, lumpy(roundedBox(0.03, 0.08, 0.06, 0.012, 2), 0.15, 30), mScarf, [0.09, 0.21, 0.02], [0, 0, 0.3]);
  mesh(torso, torus(0.15, 0.02, 8, 32), mWoodD, [0, 0.045, 0], [Math.PI / 2, 0, 0], [1, 1.05, 1]);
  const mouth = openMouth(F, { x: -0.03, y: -0.44, w: 0.058, h: 0.035, open: 0.5, roll: 0.15 });
  // gorra con cogotera y gafas de soldador
  const cap = grp(head, [0, 0.06, 0], [0, 0, 0.05]);
  mesh(cap, new THREE.SphereGeometry(0.2, 26, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mCap, [0, 0, 0], [0, 0, 0], [1.02, 0.7, 1.02]);
  mesh(cap, new THREE.CylinderGeometry(0.24, 0.24, 0.01, 24, 1, false, -Math.PI * 0.3, Math.PI * 0.6), mCap, [0.04, 0.0, 0], [0, 0, 0.1]);
  mesh(cap, new THREE.CylinderGeometry(0.2, 0.22, 0.12, 22, 1, true, Math.PI * 0.75, Math.PI * 0.5), mCap, [0, -0.06, 0]);
  const gog = grp(cap, [0.15, 0.08, 0], [0, 0, -0.75]);
  bake(gog, mGog, (g) => { for (const sz of [-1, 1]) mesh(g, cyl(0.035, 0.038, 0.03, 16), mGog, [0, 0, sz * 0.045], [0, 0, Math.PI / 2]); mesh(g, roundedBox(0.012, 0.012, 0.03, 0.004, 1), mGog, [0, 0, 0]); });
  bake(gog, mGogL, (g) => { for (const sz of [-1, 1]) mesh(g, cyl(0.028, 0.028, 0.005, 14), mGogL, [0.016, 0, sz * 0.045], [0, 0, Math.PI / 2]); }, { noOutline: true });
  // cazo en la mano derecha, izquierda a la palanca
  const ladle = grp(manIn, [0.18, 0.22, 0.12]);
  mesh(ladle, cyl(0.008, 0.008, 0.26, 8), mWoodD, [0, 0.05, 0]);
  mesh(ladle, lathe([[0, -0.02], [0.035, -0.015], [0.045, 0.01], [0.04, 0.012], [0.03, -0.005], [0, -0.01]], 14), mIron, [0, -0.09, 0]);
  const ladleTar = mesh(ladle, sph(0.03, 10, 8), mTar, [0, -0.09, 0], [0, 0, 0], [1, 0.5, 1]);
  const handR = mitten(ladle, mSkin, 0.046, 1, [0, 0.12, 0.02]);
  const handLp = grp(body, [-0.14, 0.26, 0.02]);
  const handL = mitten(handLp, mSkin, 0.046, -1, [0, 0, 0]);
  const armR = makeArm(body, C.shR, handR, mSleeve, mSkin, { r: 0.035, sleeve: 0.5, cuff: mScarf, cuffAt: 0.5, cuffR: 0.042 });
  const armL = makeArm(body, C.shL, handL, mSleeve, mSkin, { r: 0.035, sleeve: 0.5, cuff: mScarf, cuffAt: 0.5, cuffR: 0.042 });

  finish(root);
  report(root, 'brea');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.6, hurt: 0.3, place: 0.42 });
  const T0 = 0.16;
  const leverW = new THREE.Vector3();
  let fill = 1;
  return {
    root, muzzle, play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.3 + SPIN, 0); body.scale.set(1, 1, 1);
      man.position.set(-0.3, 0, 0.1); man.rotation.set(0, 0.2, 0); manIn.rotation.set(0, 0, 0);
      // --- idle: remueve la brea, sopla el humo, vuelve a cargar el cucharón ---
      const br = Math.sin(t * 2.3);
      torso.scale.set(1 + br * 0.012, 1 + br * 0.02, 1 + br * 0.012);
      const stir = t * 4;
      ladle.position.set(0.18 + Math.cos(stir) * 0.015, 0.22 + Math.sin(stir * 2) * 0.01, 0.12); ladle.rotation.set(0.2, 0, -0.3 + Math.sin(stir) * 0.1);
      torso.rotation.set(0, 0, -0.05 + br * 0.015);
      head.rotation.set(0.05, -0.2 + Math.sin(t * 0.5) * 0.15, 0.12);
      arm.rotation.z = 0.15; // brazo cargado (cuchara atrás y abajo)
      cat.position.set(0.12, 0, -0.08); cat.rotation.set(0, 0, 0);
      fill = Math.min(1, fill + dt * 0.8);
      glob.visible = true; glob.scale.set(fill, fill * 0.75, fill); glob.position.y = 0.01;
      bubbles.forEach((b, i) => { const k = (t * 0.9 + i * 0.33) % 1; b.scale.setScalar(k < 0.85 ? 0.3 + k : Math.max(0.01, (1 - k) * 6)); b.position.y = 0.14 + k * 0.01; });
      smoke.forEach((p, i) => { const k = (t * 0.35 + i / 3) % 1; p.position.set(Math.sin(k * 6 + i) * 0.03, 0.18 + k * 0.35, Math.cos(k * 5) * 0.03); p.scale.setScalar(0.4 + k * 1.4); p.material.opacity = 0.45 * (1 - k); });
      fire.scale.set(1 + Math.sin(t * 17) * 0.15, 1 + Math.sin(t * 13) * 0.25, 1);
      handLp.position.set(-0.14, 0.2, 0.02);
      let blink = blinkAt(t, seed), lid = 0.38, mo = 0.4, mw = 0.9;
      F.brows.forEach((b) => { b.position.y = b.userData.baseY; b.rotation.z = b.userData.baseRoll; });

      // --- disparo: tirón de palanca, arco del brazo, el pegote sale volando ---
      const s = st.get('shoot');
      if (s != null) {
        const pull = kf(s, [[0, 0], [0.1, 1], [0.4, 1], [0.6, 0]]);
        lever.rotation.z = pull * 0.7;
        lever.updateWorldMatrix(true, false); leverW.set(0, 0.17, 0); lever.localToWorld(leverW); body.worldToLocal(leverW);
        handLp.position.lerp(leverW, pull);
        torso.rotation.z += -pull * 0.1;
        const swing = kf(s, [[0, 0.15], [0.08, 0.3], [T0, -1.6], [T0 + 0.06, -2.0], [T0 + 0.16, -1.75], [0.45, -1.85], [0.6, 0.15]]);
        arm.rotation.z = swing;
        cat.rotation.z = kf(s, [[0, 0], [T0, 0], [T0 + 0.04, -0.08], [T0 + 0.14, 0.03], [0.4, 0]]);
        cat.position.y = Math.max(0, kf(s, [[0, 0], [T0 + 0.02, 0.04], [T0 + 0.12, 0], [0.6, 0]]));
        if (s > T0) { glob.visible = false; fill = 0; }
        lid = kf(s, [[0, 0.38], [0.1, 0.7], [T0 + 0.02, 0.0], [0.5, 0.0], [0.6, 0.38]]);
        mo = kf(s, [[0, 0.4], [0.1, 0.2], [T0 + 0.04, 1.4], [0.5, 1.1], [0.6, 0.4]]);
        head.rotation.y += kf(s, [[0, 0], [T0, 0.2], [0.5, 0.35], [0.6, 0]]);
        head.rotation.z += kf(s, [[0, 0], [T0, 0], [T0 + 0.1, 0.25], [0.6, 0]]);
        man.position.y += Math.max(0, kf(s, [[0, 0], [T0 + 0.02, 0], [T0 + 0.08, 0.04], [T0 + 0.16, 0]]));
      } else lever.rotation.z = 0;
      const r = stdReact(st, body, { blink, mo, mw });
      if (placePose(body, st.get('place'))) r.blink = Math.max(r.blink, st.get('place') < 0.15 ? 0.7 : 0);
      setLid(F, 0, Math.max(lid, r.blink)); setLid(F, 1, Math.max(lid, r.blink));
      F.blink(r.blink * 0.5);
      mouth.set(r.mo, r.mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

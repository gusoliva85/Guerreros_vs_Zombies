// "Cañonero Manual" — cañón de campaña caricaturesco (tubo de bronce con anillos, ruedas de radios,
// cureña de madera, pirámide de balas) y su artillero rechoncho con gorro de lana con pompón, bufanda
// y baqueta. Mientras recarga ataca la pólvora con la baqueta; 'armed' = mecha chispeando y cartel
// brillante "¡LISTO!" con flecha; 'shoot' = cañonazo con retroceso enorme y el artillero sale volando un poco.
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, starGeo, makeArm, mitten, legsAndBoots, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, clothTexture,
  fabricTex, smoothLathe, bootTex, laceTex, rivets,
} from './_comun.js';
import { bake, openMouth, setLid, woodTex, metalTex, sparkleGeo, SPIN, report, qp } from './_comun2.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const mWood = toon(0xffffff, { map: rep(woodTex('canon', '#9a6232', '#5e3518'), 1, 1), rimStrength: 0.3 });
  const mWoodD = toon(0x6a3e1c);
  const mBronze = toon(0xffffff, { map: metalTex('canonBronze', '#b07a32', { paint: (g, s) => {
    g.fillStyle = 'rgba(60,120,90,0.35)'; for (let i = 0; i < 18; i++) { g.beginPath(); g.arc((i * 71) % s, (i * 43) % s, 4 + (i % 4) * 3, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,240,200,0.8)'; g.font = `bold ${s * 0.1}px Georgia, serif`; g.fillText('LA ABUELA', s * 0.25, s * 0.55);
  } }), rim: 0xffe0a0, rimStrength: 0.55 });
  const mBronzeD = toon(0x8a5a22, { rim: 0xffe0a0, rimStrength: 0.5 });
  const mIron = toon(0x3a3e48, { rim: 0xc8d8ff, rimStrength: 0.45 });
  const mBall = toon(0x24262e, { rim: 0xa8b8ff, rimStrength: 0.6 });
  const mDark = toon(0x0c0a10, { rimStrength: 0 });
  const mFuse = toon(0xd8c8a0);
  const mSpark = glow(0xffc84a, 3.5, { transparent: true, additive: true, depthWrite: false });
  const mSparkCore = glow(0xfff6d8, 4, { transparent: true, additive: true, depthWrite: false });
  const mArrow = glow(0xffd84a, 2.2);
  const mSign = toon(0xffffff, { map: paintedTexture('canonListo', 256, (g, s) => {
    g.fillStyle = '#ffd84a'; g.fillRect(0, 0, s, s);
    g.strokeStyle = '#c0301a'; g.lineWidth = 14; g.strokeRect(8, 8, s - 16, s - 16);
    g.fillStyle = '#c0301a'; g.font = `900 ${s * 0.27}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('¡LISTO!', s / 2, s / 2 + 4, s * 0.86);
  }), emissive: 0x6a4a00, rimStrength: 0.3 });
  const mFlash = glow(0xffd36a, 3.2, { transparent: true, additive: true, depthWrite: false });
  const mSmoke = toon(0xeae4d8, { transparent: true, opacity: 0.85, rimStrength: 0.1 });
  // artillero
  const mCoat = toon(0xffffff, { map: fabricTex('artillero', {
    base: '#3e5a7a', seed: 71, seamsU: [0.5], seamsV: [0.2], folds: 20,
    extra: (g, z) => {
      g.fillStyle = '#e0aa3c'; for (let i = 0; i < 5; i++) for (const u of [0.21, 0.29]) { g.beginPath(); g.arc(z * u, z * (0.3 + i * 0.11), 6, 0, 7); g.fill(); }
      g.strokeStyle = '#c0301a'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, z * 0.85); g.lineTo(z, z * 0.85); g.stroke();
    },
  }) });
  const mSleeve = toon(0x3e5a7a);
  const mPants = toon(0xffffff, { map: rep(clothTexture('artPants', '#4a4038', 'rgba(0,0,0,0.15)', 4), 1, 1) });
  const mSkin = toon(PAL.skinLight, { rim: 0xffe0c8, rimStrength: 0.32 });
  const mBlush = toon(PAL.blush, { rimStrength: 0 });
  const mStache = toon(0xc8b8a0, { rim: 0xffffff, rimStrength: 0.4 });
  const knit = paintedTexture('beanie', 256, (g, s) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f4efe0' : '#c8302a'; g.fillRect(0, i * s / 8, s, s / 8); }
    g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2;
    for (let x = 0; x < s; x += 8) for (let y = 0; y < s; y += 10) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + 8); g.lineTo(x + 8, y); g.stroke(); }
  }, { repeat: true });
  const mBeanie = toon(0xffffff, { map: rep(knit, 3, 1) });
  const mPom = toon(0xf4efe0, { rimStrength: 0.4 });
  const mScarf = toon(0xffffff, { map: rep(knit, 2, 0.6) });
  const mBoot = toon(0xffffff, { map: bootTex('art', '#3a2a24') }); const mSole = toon(PAL.sole);
  const mLace = toon(0xffffff, { map: laceTex('art', '#2e201a', '#c8b890') });
  const mBelt = toon(0x4e2e1c);
  const mBrass = toon(PAL.brass, { rimStrength: 0.5 });
  const mSponge = toon(0x8a6a4a);

  // ---------- Cañón ----------
  const gun = grp(body, [0.05, 0, -0.12]);
  const carriage = grp(gun);
  // cureña (dos flancos) + contera en el suelo
  for (const sz of [-1, 1]) {
    const sh = new THREE.Shape();
    sh.moveTo(-0.36, 0.0); sh.lineTo(-0.3, 0.0); sh.lineTo(0.12, 0.16); sh.lineTo(0.14, 0.27); sh.lineTo(0.06, 0.29); sh.lineTo(-0.36, 0.06);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
    g.translate(0, 0, -0.0175);
    mesh(carriage, g, mWood, [0, 0, sz * 0.09]);
  }
  mesh(carriage, roundedBox(0.1, 0.04, 0.22, 0.012, 1), mWoodD, [-0.33, 0.03, 0]);
  mesh(carriage, torus(0.025, 0.007, 6, 12), mIron, [-0.38, 0.05, 0], [0, Math.PI / 2, 0]);
  bake(carriage, mIron, (g) => { for (const sz of [-1, 1]) for (const x of [-0.2, 0.0]) mesh(g, roundedBox(0.012, 0.06, 0.05, 0.004, 1), mIron, [x, 0.05 + (x + 0.3) * 0.38, sz * 0.09]); }, { outline: 0.004 });
  // eje y ruedas de radios
  mesh(carriage, cyl(0.02, 0.02, 0.42, 10), mIron, [0.06, 0.17, 0], [Math.PI / 2, 0, 0]);
  const wheels = [];
  for (const sz of [-1, 1]) {
    const w = grp(carriage, [0.06, 0.17, sz * 0.19]);
    mesh(w, torus(0.155, 0.02, 8, 32), mWood);
    mesh(w, torus(0.168, 0.008, 6, 32), mIron);
    mesh(w, cyl(0.035, 0.035, 0.05, 14), mWoodD, [0, 0, 0], [Math.PI / 2, 0, 0]);
    bake(w, mWood, (g) => { for (let i = 0; i < 8; i++) mesh(g, capsule(0.009, 0.12, 3, 6), mWood, [Math.cos(i * Math.PI / 4) * 0.085, Math.sin(i * Math.PI / 4) * 0.085, 0], [0, 0, i * Math.PI / 4 - Math.PI / 2]); }, { outline: 0.005 });
    mesh(w, cyl(0.014, 0.014, 0.06, 8), mBrass, [0, 0, sz * 0.02], [Math.PI / 2, 0, 0]).userData.noOutline = true;
    wheels.push(w);
  }
  // tubo
  const barrelP = grp(carriage, [0.06, 0.26, 0], [0, 0, 0.22]);
  const barrel = grp(barrelP);
  mesh(barrel, lathe([[0.0, -0.2], [0.03, -0.205], [0.085, -0.19], [0.095, -0.16], [0.09, -0.02], [0.075, 0.2], [0.07, 0.3], [0.085, 0.33], [0.09, 0.36], [0.06, 0.365], [0.045, 0.36], [0.045, 0.3]], 28), mBronze, [0, 0, 0], [0, 0, -Math.PI / 2]);
  bake(barrel, mBronzeD, (g) => { for (const x of [-0.15, -0.02, 0.18]) mesh(g, torus(0.09 - (x + 0.15) * 0.06, 0.012, 6, 28), mBronzeD, [x, 0, 0], [0, Math.PI / 2, 0]); }, { outline: 0.005 });
  mesh(barrel, cyl(0.046, 0.046, 0.01, 18), mDark, [0.36, 0, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  // muñones y cascabel
  mesh(barrel, cyl(0.026, 0.026, 0.22, 10), mBronzeD, [-0.0, 0, 0], [Math.PI / 2, 0, 0]);
  mesh(barrel, sph(0.03, 12, 10), mBronzeD, [-0.235, 0, 0]);
  mesh(barrel, cyl(0.012, 0.012, 0.03, 8), mBronzeD, [-0.215, 0, 0], [0, 0, Math.PI / 2]);
  // oído con mecha
  const fuse = grp(barrel, [-0.14, 0.09, 0]);
  mesh(fuse, cyl(0.014, 0.016, 0.014, 10), mIron, [0, 0, 0]);
  const fuseCord = mesh(fuse, tube([[0, 0, 0], [0.005, 0.03, 0.0], [-0.01, 0.055, 0.01], [0.0, 0.075, 0.015]], 0.005, 10, 5), mFuse);
  const spark = grp(fuse, [0, 0.08, 0.015]);
  const spkA = mesh(spark, sparkleGeo(0.06), mSpark);
  const spkB = mesh(spark, sparkleGeo(0.04), mSparkCore, [0, 0, 0.002], [0, 0, 0.6]);
  const sparkBits = [];
  for (let i = 0; i < 5; i++) { const b = mesh(spark, sph(0.006, 6, 4), mSparkCore); sparkBits.push(b); }
  spark.visible = false;
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.37, 0, 0); barrel.add(muzzle);
  const flash = grp(barrel, [0.4, 0, 0]);
  const fStar = mesh(flash, starGeo(0.22, 0.09, 9), mFlash, [0.05, 0, 0], [0, -Math.PI / 2 + 0.5, 0]);
  mesh(flash, sph(0.09, 14, 10), mSparkCore, [0.05, 0, 0], [0, 0, 0], [1.8, 1, 1]);
  flash.visible = false;
  const puffs = [];
  for (let i = 0; i < 5; i++) { const p = mesh(body, lumpy(sph(0.06, 12, 10), 0.2, 60, i), mSmoke.clone()); p.userData.noOutline = true; p.visible = false; puffs.push(p); }
  // pirámide de balas y cubo de agua
  bake(body, mBall, (g) => {
    for (const [x, y, z] of [[0, 0.045, 0], [0.085, 0.045, 0], [0.0425, 0.045, 0.075], [0.0425, 0.115, 0.025]]) mesh(g, sph(0.045, 16, 12), mBall, [x + 0.22, y, z + 0.18]);
  }, {});
  const bucket = grp(body, [-0.42, 0, -0.12]);
  mesh(bucket, cyl(0.06, 0.05, 0.1, 16, true), mWoodD, [0, 0.05, 0]);
  mesh(bucket, cyl(0.055, 0.055, 0.005, 16), toon(0x5aa0d8, { rimStrength: 0.6 }), [0, 0.085, 0]).userData.noOutline = true;
  bake(bucket, mIron, (g) => { for (const y of [0.02, 0.08]) mesh(g, torus(0.058 - y * 0.08, 0.005, 4, 18), mIron, [0, y, 0], [Math.PI / 2, 0, 0]); }, { noOutline: true });

  // ---------- Cartel "¡LISTO!" ----------
  const ready = grp(body, [0.08, 0.92, -0.12]);
  const readyIn = grp(ready);
  mesh(readyIn, roundedBox(0.3, 0.14, 0.02, 0.02, 2), mSign, [0, 0.08, 0]);
  const arrowSh = new THREE.Shape();
  arrowSh.moveTo(-0.035, 0.05); arrowSh.lineTo(0.035, 0.05); arrowSh.lineTo(0.035, 0.0); arrowSh.lineTo(0.07, 0.0); arrowSh.lineTo(0, -0.08); arrowSh.lineTo(-0.07, 0.0); arrowSh.lineTo(-0.035, 0.0);
  mesh(readyIn, new THREE.ExtrudeGeometry(arrowSh, { depth: 0.02, bevelEnabled: false }), mArrow, [0, -0.04, -0.01]);
  const halo = mesh(readyIn, torus(0.2, 0.008, 6, 40), mArrow, [0, 0.08, -0.012], [0, 0, 0], [1, 0.55, 1]);
  ready.visible = false;

  // ---------- Artillero ----------
  const man = grp(body, [-0.3, 0, 0.22], [0, 0.25, 0]);
  const manIn = grp(man);
  legsAndBoots(manIn, { legMat: mPants, bootMat: mBoot, soleMat: mSole, laceMat: mLace, hipY: 0.14, gap: 0.08, legR: 0.054 });
  const torso = grp(manIn, [0, 0.11, 0]);
  mesh(torso, smoothLathe([[0, 0], [0.12, 0.0], [0.16, 0.04], [0.168, 0.1], [0.155, 0.165], [0.12, 0.22], [0.07, 0.255], [0, 0.262]]), mCoat, [0, 0, 0], [0, 0, 0], [1.05, 1, 1.08]);
  mesh(torso, torus(0.163, 0.022, 8, 32), mBelt, [0, 0.05, 0], [Math.PI / 2, 0, 0], [1.05, 1.08, 1]);
  mesh(torso, roundedBox(0.022, 0.054, 0.07, 0.01, 2), mBrass, [0.172, 0.05, 0]);
  // bufanda con caída
  mesh(torso, torus(0.085, 0.032, 10, 24), mScarf, [0.01, 0.245, 0], [Math.PI / 2, 0, 0]);
  const scarfTail = grp(torso, [0.04, 0.23, 0.08]);
  mesh(scarfTail, roundedBox(0.03, 0.14, 0.05, 0.012, 2), mScarf, [0, -0.07, 0], [0.2, 0, 0.15]);
  // cabeza
  const neck = grp(torso, [0.01, 0.26, 0]);
  const head = grp(neck, [0, 0.17, 0]);
  const R = 0.19;
  mesh(head, sph(R, 32, 24), mSkin, [0, 0, 0], [0, 0, 0], [1, 0.96, 1.02]);
  const F = buildFace(head, mSkin, {
    R, eyeSize: 0.056, eyeGap: 0.074, eyeY: 0.04, eyeOut: 0.004, pupil: 0.8, iris: 0x2a4a7a,
    lidMat: mSkin, lid: 0.5,
    browMat: mStache, browY: 0.36, browX: 0.4, browLen: 0.06, browThick: 0.018, browTilt: -0.25,
    noseR: 0.055, noseY: -0.12, noseMat: toon(0xf0a080), blushMat: mBlush, blushY: -0.12,
    mouth: null,
  });
  const mouth = openMouth(F, { x: 0, y: -0.48, w: 0.06, h: 0.04, open: 0.6 });
  // bigotazo de morsa
  const stache = grp(F.face);
  F.place(stache, 0, -0.3, 0.01);
  bake(stache, mStache, (g) => { for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) mesh(g, lumpy(sph(0.035 - k * 0.006, 12, 10), 0.1, 60, k), mStache, [sx * (0.025 + k * 0.03), -k * 0.012, -k * 0.008], [0, 0, sx * 0.4], [1.3, 0.85, 0.8]); }, { outline: 0.008 });
  // gorro de lana con pompón
  const hat = grp(head, [-0.02, 0.1, 0], [0, 0, 0.12]);
  mesh(hat, lumpy(new THREE.SphereGeometry(0.205, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), 0.02, 40), mBeanie, [0, 0, 0], [0, 0, 0], [1.02, 1.15, 1.02]);
  mesh(hat, torus(0.2, 0.035, 10, 32), mScarf, [0, -0.0, 0], [Math.PI / 2, 0, 0]);
  const pom = grp(hat, [-0.03, 0.24, 0]);
  mesh(pom, lumpy(sph(0.06, 16, 12), 0.18, 70), mPom);

  // baqueta con escobillón
  const rod = grp(manIn, [0.18, 0.3, 0.06]);
  mesh(rod, cyl(0.011, 0.011, 0.6, 8), mWood, [0, 0.1, 0]);
  mesh(rod, capsule(0.03, 0.06, 6, 12), mSponge, [0, 0.42, 0]);
  mesh(rod, cyl(0.016, 0.016, 0.03, 8), mIron, [0, -0.2, 0]);
  const handR = mitten(rod, mSkin, 0.05, 1, [0.0, 0.18, 0.03]);
  const handL = mitten(rod, mSkin, 0.05, -1, [0.0, -0.02, -0.03]);
  const shR = new THREE.Object3D(); shR.position.set(0.01, 0.21, 0.14); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0.01, 0.21, -0.14); torso.add(shL);
  const mCuff = toon(0xe0aa3c);
  const armR = makeArm(body, shR, handR, mSleeve, mSkin, { r: 0.038, sleeve: 0.6, cuff: mCuff, cuffAt: 0.58, cuffR: 0.046 });
  const armL = makeArm(body, shL, handL, mSleeve, mSkin, { r: 0.038, sleeve: 0.6, cuff: mCuff, cuffAt: 0.58, cuffR: 0.046 });

  finish(root);
  report(root, 'canon');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.9, hurt: 0.3, place: 0.42 });
  let armed = !!qp('armed'), armT = armed ? 1 : 0;
  const play = (a) => {
    if (a === 'armed') { armed = true; armT = 0; return 0; }
    if (a === 'shoot') armed = false;
    return st.play(a);
  };
  return {
    root, muzzle, play,
    update(dt) {
      st.tick(dt);
      armT += dt;
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.35 + SPIN, 0); body.scale.set(1, 1, 1);
      gun.position.set(0.05, 0, -0.12); gun.rotation.set(0, 0, 0); gun.scale.set(1, 1, 1);
      barrel.position.set(0, 0, 0); barrel.scale.set(1, 1, 1);
      man.position.set(-0.3, 0, 0.22); man.rotation.set(0, 0.25, 0); manIn.rotation.set(0, 0, 0); manIn.position.set(0, 0, 0);
      const br = Math.sin(t * 2.2);
      torso.scale.set(1 + br * 0.012, 1 + br * 0.02, 1 + br * 0.012);
      let blink = blinkAt(t, seed), lid = 0.35, mo = 0.6, mw = 1;
      F.brows.forEach((b) => { b.position.y = b.userData.baseY; b.rotation.z = b.userData.baseRoll; });
      wheels.forEach((w) => (w.rotation.z = 0));
      flash.visible = false; puffs.forEach((p) => (p.visible = false));
      // --- recargando: ataca la pólvora con la baqueta (dentro-fuera) / armado: posa orgulloso ---
      if (!armed) {
        const c = (t % 1.6) / 1.6;
        const ram = kf(c, [[0, 0], [0.3, 1], [0.42, 0.85], [0.52, 1], [0.8, 0]]);
        rod.position.set(0.2 + ram * 0.12, 0.33 + ram * 0.05, 0.02);
        rod.rotation.set(0.5, 0, -1.2 - ram * 0.1);
        torso.rotation.set(0, 0, -0.05 - ram * 0.12);
        head.rotation.set(0, -0.2, -0.05 + ram * 0.1);
        mo = 0.35 + ram * 0.4; lid = 0.4 + ram * 0.2;
        barrel.position.x = c > 0.42 && c < 0.5 ? -0.006 : 0;
      } else {
        rod.position.set(0.04, 0.28, 0.1);
        rod.rotation.set(0.1, 0, 0.15 + Math.sin(t * 1.5) * 0.04);
        torso.rotation.set(0, 0, 0.04 + br * 0.015);
        head.rotation.set(Math.sin(t * 0.9) * 0.05, -0.5, 0.18);
        mo = 0.9; lid = 0.25;
        F.brows.forEach((b) => { b.position.y += 0.012; });
      }
      hat.rotation.set(0, 0, 0.12); pom.rotation.set(Math.sin(t * 2.5) * 0.15, 0, Math.sin(t * 2) * 0.2);
      scarfTail.rotation.set(Math.sin(t * 1.7) * 0.1, 0, 0);
      // mecha encendida + cartel brillante
      spark.visible = armed; ready.visible = armed;
      if (armed) {
        const pop = Math.min(1, armT / 0.35);
        const sc = pop < 1 ? kf(pop, [[0, 0], [0.6, 1.25], [0.8, 0.92], [1, 1]]) : 1 + Math.sin(t * 6) * 0.04;
        ready.scale.setScalar(Math.max(0.001, sc));
        readyIn.position.y = Math.sin(t * 3.2) * 0.03;
        ready.quaternion.copy(body.quaternion).invert().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.5, 0, 0)));
        halo.rotation.z = t * 2;
        spkA.rotation.z = t * 13; spkB.rotation.z = -t * 17;
        const fl = 0.8 + Math.abs(Math.sin(t * 31)) * 0.5; spkA.scale.setScalar(fl); spkB.scale.setScalar(1.6 - fl * 0.5);
        sparkBits.forEach((b, i) => { const k = (t * 2.5 + i / 5) % 1, a = i * 1.3 + Math.floor(t * 2.5 + i / 5) * 2.1; b.position.set(Math.cos(a) * k * 0.08, k * 0.06 - k * k * 0.1, Math.sin(a) * k * 0.08); b.scale.setScalar(1 - k); });
        fuseCord.scale.y = 1;
      }

      // --- cañonazo: el tubo se encoge, BUM, la cureña salta hacia atrás y el artillero vuela ---
      const s = st.get('shoot');
      if (s != null) {
        const T0 = 0.06;
        const sq = kf(s, [[0, 1], [T0, 0.82], [T0 + 0.03, 1.25], [T0 + 0.12, 0.95], [0.4, 1]]);
        barrel.scale.set(sq, 2 - sq, 2 - sq);
        const back = kf(s, [[0, 0], [T0, 0.01], [T0 + 0.06, -0.28], [0.4, -0.2], [0.75, 0]]);
        gun.position.x += back;
        gun.rotation.z = kf(s, [[0, 0], [T0, -0.03], [T0 + 0.05, 0.3], [0.28, -0.06], [0.4, 0.04], [0.55, 0]]);
        gun.position.y = Math.max(0, kf(s, [[0, 0], [T0 + 0.04, 0.08], [0.22, 0], [0.3, 0.02], [0.36, 0]]));
        wheels.forEach((w) => (w.rotation.z = -back * 6));
        // el artillero sale despedido y vuelve trastabillando
        const fly = kf(s, [[0, 0], [T0 + 0.02, 0], [T0 + 0.12, 1], [0.5, 0.9], [0.68, 0], [0.76, 0], [0.9, 0]]);
        man.position.x -= fly * 0.22;
        man.position.y += Math.sin(Math.min(1, Math.max(0, (s - T0 - 0.02) / 0.6)) * Math.PI) * 0.18;
        manIn.rotation.z = kf(s, [[0, 0], [T0 + 0.02, 0], [T0 + 0.12, 0.7], [0.5, 0.4], [0.66, -0.15], [0.78, 0.06], [0.9, 0]]);
        const land = kf(s, [[0, 1], [0.66, 1], [0.7, 0.8], [0.78, 1.06], [0.9, 1]]);
        manIn.scale.set(2 - land, land, 2 - land);
        hat.rotation.z += kf(s, [[0, 0], [T0 + 0.05, 0], [0.2, 0.7], [0.6, 0.2], [0.9, 0]]);
        pom.rotation.z += wobble(Math.max(0, s - T0), 30, 4) * 0.8;
        rod.rotation.z += fly * 1.2;
        blink = 0; lid = kf(s, [[0, 0.35], [T0, 0.9], [T0 + 0.04, 0.0], [0.6, 0.0], [0.9, 0.35]]);
        mo = kf(s, [[0, 0.6], [T0, 0.2], [T0 + 0.05, 1.7], [0.6, 1.4], [0.9, 0.6]]);
        F.brows.forEach((b) => { b.position.y += kf(s, [[0, 0], [T0 + 0.04, 0.035], [0.9, 0]]); });
        if (s > T0 && s < T0 + 0.13) {
          flash.visible = true; const u = (s - T0) / 0.13;
          flash.scale.setScalar(0.6 + u * 1.3); fStar.rotation.z = u; mFlash.opacity = 1 - u * 0.6; mSparkCore.opacity = 1 - u;
        } else mSparkCore.opacity = 1;
        if (s > T0) {
          const u = Math.min(1, (s - T0) / 0.8);
          barrel.updateWorldMatrix(true, false);
          const m0 = muzzle.getWorldPosition(new THREE.Vector3()); body.worldToLocal(m0);
          puffs.forEach((p, i) => {
            p.visible = u < 1;
            p.position.set(m0.x + u * (0.15 + i * 0.06), m0.y + u * (0.12 + i * 0.05) + Math.sin(i) * 0.04, m0.z + (i - 2) * 0.04 * u);
            p.scale.setScalar(0.7 + u * 2.4 + i * 0.25); p.material.opacity = 0.85 * (1 - u);
          });
        }
      }
      const h = st.get('hurt');
      if (h != null) {
        man.position.z += wobble(h, 55, 9) * 0.03;
        manIn.rotation.z += kf(h, [[0, 0], [0.05, 0.16], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]]));
        mo = 1.3; mw = 1.2;
        gun.rotation.z += wobble(h, 40, 8) * 0.03;
      }
      if (placePose(body, st.get('place'))) blink = Math.max(blink, st.get('place') < 0.15 ? 0.7 : 0);
      setLid(F, 0, Math.max(lid, blink)); setLid(F, 1, Math.max(lid, blink));
      F.blink(blink * 0.5);
      mouth.set(mo, mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

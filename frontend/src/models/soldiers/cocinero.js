// "Cabo Cucharón" — cocinero de campaña rechoncho: gorro de chef de camuflaje, bigote de morsa enorme,
// delantal manchado y una olla humeante que remueve sin parar. `produce` lanza una ración por el aire.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, makeArm, mitten, legsAndBoots, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
  fabricTex, smoothLathe, bootTex, laceTex, grenade, rivets, clothTexture,
} from './_comun.js';

function apronTex() {
  return paintedTexture('apron', 256, (g, s) => {
    g.fillStyle = '#ece6d8'; g.fillRect(0, 0, s, s);
    // trama de tela
    for (let i = 0; i < 600; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.06)'; g.fillRect((i * 73.1) % s, (i * 41.7) % s, 3, 2); }
    const splat = (x, y, r, c) => {
      g.fillStyle = c; g.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.01; a += Math.PI / 8) { const rr = r * (0.7 + 0.4 * Math.abs(Math.sin(a * 3 + x))); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      g.fill();
      g.beginPath(); g.arc(x + r * 1.5, y - r * 0.6, r * 0.25, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(x - r * 1.2, y + r * 1.1, r * 0.18, 0, Math.PI * 2); g.fill();
    };
    splat(s * 0.3, s * 0.35, s * 0.07, 'rgba(176,64,40,0.85)');
    splat(s * 0.68, s * 0.62, s * 0.06, 'rgba(120,80,40,0.75)');
    splat(s * 0.45, s * 0.8, s * 0.04, 'rgba(110,140,50,0.75)');
    splat(s * 0.78, s * 0.25, s * 0.035, 'rgba(176,64,40,0.7)');
    // bolsillo con costura
    g.strokeStyle = 'rgba(90,70,50,0.6)'; g.lineWidth = 3; g.setLineDash([7, 5]);
    g.strokeRect(s * 0.36, s * 0.52, s * 0.28, s * 0.2);
    g.strokeRect(s * 0.04, s * 0.04, s * 0.92, s * 0.92);
  });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const camo = camoTexture(CAMO_OLIVE, 4);
  const mShirt = toon(0xffffff, { map: fabricTex('cook', {
    camo: CAMO_OLIVE, seed: 4, tile: 5, tileY: 2, folds: 18, seamsU: [0.5], seamsV: [0.15],
    pockets: [{ u: 0.06, v: 0.62, w: 0.08, h: 0.14 }],
    extra: (g, z) => {
      g.fillStyle = '#e8dcb8'; g.fillRect(z * 0.02, z * 0.24, z * 0.09, z * 0.045);
      g.fillStyle = '#2a2418'; g.font = `bold ${z * 0.028}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('CUCHARÓN', z * 0.065, z * 0.263, z * 0.085);
    },
  }) });
  const mSleeve = toon(0xffffff, { map: rep(camo, 0.6, 0.5) });
  const mPants = toon(0xffffff, { map: rep(camo, 0.5, 0.6) });
  const hatTex = paintedTexture('chefHat', 256, (g, z) => {
    const img = camoTexture(['#8a9a4c', '#647432', '#b0b46c', '#46502a'], 21).image;
    for (let x = 0; x < 3; x++) for (let y = 0; y < 2; y++) g.drawImage(img, x * z / 3, y * z / 2, z / 3 + 1, z / 2 + 1);
    g.filter = 'blur(3px)';
    for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(i * z / 12, 0, 6, z); g.fillStyle = 'rgba(255,255,230,0.12)'; g.fillRect(i * z / 12 + 8, 0, 5, z); }
    g.filter = 'none';
  }, { repeat: true });
  const mHat = toon(0xffffff, { map: rep(hatTex, 1.5, 1), rimStrength: 0.3 });
  const mHatBand = toon(0xffffff, { map: rep(camoTexture(['#8a9a4c', '#647432', '#b0b46c', '#46502a'], 21), 2, 0.3) });
  const mApron = toon(0xffffff, { map: apronTex(), rimStrength: 0.2 });
  const mSkin = toon(0xf2b48a, { rim: 0xffe0c8, rimStrength: 0.3 });
  const mNose = toon(0xe8705e, { rimStrength: 0.45 });
  const mBlush = toon(0xff6f76, { rimStrength: 0 });
  const mHair = toon(0x2a1a14, { rim: 0x8a6a5a, rimStrength: 0.35 });
  const mScarf = toon(0xd8322a);
  const mBoot = toon(0xffffff, { map: bootTex('cook', '#3b2b26') }); const mSole = toon(PAL.sole);
  const mLace = toon(0xffffff, { map: laceTex('cook', '#2e201a', '#d8c8a0') });
  const towelTex = paintedTexture('towel', 64, (g, z) => {
    g.fillStyle = '#f4efe4'; g.fillRect(0, 0, z, z); g.fillStyle = 'rgba(210,50,42,0.75)';
    for (let i = 0; i < 4; i++) { g.fillRect(i * z / 4, 0, z / 8, z); g.fillRect(0, i * z / 4, z, z / 8); }
  });
  const mTowel = toon(0xffffff, { map: towelTex, side: THREE.DoubleSide });
  const mShaker = toon(0xf4f2ee); const mShakerTop = toon(0xd8322a);
  const potTex = paintedTexture('potSteel', 256, (g, z) => {
    const gr = g.createLinearGradient(0, 0, z, 0);
    for (let i = 0; i <= 8; i++) gr.addColorStop(i / 8, i % 2 ? '#b8c2d0' : '#8a96a8');
    g.fillStyle = gr; g.fillRect(0, 0, z, z);
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1.5;
    for (let i = 0; i < 25; i++) { const x = (i * 53) % z, y = (i * 29) % z; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 12, y + 3); g.stroke(); }
    g.fillStyle = 'rgba(40,40,50,0.75)'; g.font = `bold ${z * 0.1}px Arial Black, Arial`; g.textAlign = 'center';
    g.fillText('RANCHO', z * 0.25, z * 0.5); g.fillText('RANCHO', z * 0.75, z * 0.5);
    g.fillStyle = 'rgba(30,20,10,0.35)'; g.filter = 'blur(4px)'; g.fillRect(0, z * 0.82, z, z * 0.18); g.filter = 'none';
  });
  const mPot = toon(0xffffff, { map: potTex, rim: 0xffffff, rimStrength: 0.5 }); const mPotD = toon(0x5a6476);
  const mSoup = toon(0xd8662a, { emissive: 0x5a1a00, rimStrength: 0.1 });
  const mCarrot = toon(0xff9a2a); const mPea = toon(0x6ac43a); const mMeat = toon(0x8a4a2a);
  const mLadle = toon(0xb8c2d0, { rim: 0xffffff, rimStrength: 0.55 }); const mWood = toon(0x9a5a2a);
  const mSteam = glow(0xf4f4f0, 0.95, { transparent: true, opacity: 0.6, depthWrite: false });

  // ---------- Piernas ----------
  legsAndBoots(body, { legMat: mPants, bootMat: mBoot, soleMat: mSole, laceMat: mLace, hipY: 0.15, gap: 0.09, legR: 0.065, bootScale: 1.1 });

  // ---------- Torso: barrigón con delantal ----------
  const torso = grp(body, [0, 0.12, 0]);
  const belly = grp(torso);
  const prof = [[0, -0.03], [0.17, -0.03], [0.222, 0.03], [0.248, 0.11], [0.238, 0.19], [0.19, 0.26], [0.12, 0.3], [0, 0.312]];
  mesh(belly, smoothLathe(prof), mShirt, [0, 0, 0], [0, 0, 0], [1.08, 1, 1.05]);
  const apronProf = prof.slice(1, 5).map(([r, y]) => [r + 0.01, y]);
  mesh(belly, lathe(apronProf, 16, Math.PI / 2 - 1.05, 2.1), mApron, [0, 0, 0], [0, 0, 0], [1.08, 1, 1.05]);
  mesh(belly, lathe([[0.248, 0.16], [0.24, 0.2], [0.205, 0.255], [0.17, 0.28]].map(([r, y]) => [r + 0.012, y]), 10, Math.PI / 2 - 0.55, 1.1), mApron, [0, 0, 0], [0, 0, 0], [1.08, 1, 1.05]);
  mesh(belly, torus(0.248, 0.012, 6, 30), toon(0xd8d0bc), [0, 0.11, 0], [Math.PI / 2, 0, 0], [1.08, 1.05, 1]);
  // Lazo del delantal a la espalda, trapo de cocina y salero-granada
  const bow = grp(belly, [-0.27, 0.11, 0], [0, Math.PI / 2, 0]);
  for (const sx of [-1, 1]) mesh(bow, torus(0.03, 0.01, 6, 14), toon(0xd8d0bc), [sx * 0.03, 0, 0], [0, 0, 0], [1.2, 0.8, 1]);
  mesh(bow, sph(0.016, 8, 6), toon(0xd8d0bc));
  const towel = grp(belly, [0.02, 0.1, 0.25], [0, 0.35, 0]);
  mesh(towel, roundedBox(0.075, 0.13, 0.008, 0.004, 2), mTowel, [0, -0.06, 0], [0.05, 0, 0.08]);
  const salt = grenade(belly, mShaker, mShakerTop, [0.08, 0.08, -0.235], [0, 0.6, 0.2], 1.05);
  // Batidor asomando del bolsillo del delantal
  const whisk = grp(belly, [0.25, 0.07, -0.03], [0.3, 0, -0.35]);
  mesh(whisk, cyl(0.008, 0.008, 0.07, 8), mWood, [0, 0.02, 0]);
  for (let i = 0; i < 3; i++) { const w = mesh(whisk, torus(0.02, 0.0025, 4, 12), mLadle, [0, 0.075, 0], [0, i * Math.PI / 3, 0], [0.7, 1.4, 1]); w.userData.noOutline = true; }
  // Papada
  // Pañuelo rojo al cuello
  mesh(belly, lumpy(torus(0.11, 0.035, 8, 22), 0.08, 40), mScarf, [0.01, 0.3, 0], [Math.PI / 2, 0, 0]);
  mesh(belly, new THREE.ConeGeometry(0.05, 0.09, 4), mScarf, [0.12, 0.27, 0], [0, 0, Math.PI - 0.5], [1, 1, 0.5]);

  // ---------- Cabeza ----------
  const neck = grp(torso, [0.02, 0.3, 0]);
  const head = grp(neck, [0, 0.16, 0]);
  const R = 0.19;
  mesh(head, sph(R, 32, 24), mSkin, [0, 0, 0], [0, 0, 0], [1.02, 0.96, 1.04]);
  const F = buildFace(head, mSkin, {
    R, eyeSize: 0.052, eyeGap: 0.072, eyeY: 0.14, iris: 0x3a2214, pupil: 0.95,
    lidMat: mSkin, lid: 0.36, lidTilt: -0.12,
    browMat: mHair, browY: 0.47, browX: 0.38, browTilt: 0.28, browLen: 0.07, browThick: 0.022,
    noseR: 0.058, noseY: -0.06, noseMat: mNose, earR: 0.055, blushMat: mBlush,
    mouth: 'o', mouthY: -0.52, mouthW: 0.05,
  });
  // Bigote de morsa
  const stache = grp(F.face);
  F.place(stache, 0, -0.28, 0.0);
  mesh(stache, lumpy(sph(0.07, 18, 12), 0.1, 60), mHair, [0, 0, 0], [0, 0, 0], [1.75, 0.75, 0.85]);
  const lobes = [];
  for (const s of [-1, 1]) {
    const piv = grp(stache, [s * 0.08, -0.005, -0.015]);
    mesh(piv, lumpy(capsule(0.045, 0.07, 6, 12), 0.12, 70), mHair, [s * 0.03, -0.04, 0], [0, 0, s * 0.55], [1, 1, 0.75]);
    lobes.push(piv);
  }
  // Gorro de chef camuflado
  const hat = grp(head, [-0.01, R * 0.72, 0], [0, 0, -0.12]);
  mesh(hat, cyl(R * 0.86, R * 0.8, 0.09, 24), mHatBand, [0, 0.035, 0]);
  const puff = grp(hat, [0, 0.16, 0]);
  mesh(puff, lumpy(sph(0.16, 22, 16), 0.09, 26), mHat, [0, 0, 0], [0, 0, 0], [1.08, 0.78, 1.08]);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; mesh(puff, sph(0.075, 14, 10), mHat, [Math.cos(a) * 0.1, 0.04, Math.sin(a) * 0.1]).userData.noOutline = true; }
  // Pins cómicos: una cuchara clavada en la banda
  mesh(hat, capsule(0.008, 0.12, 4, 6), mLadle, [0.02, 0.1, R * 0.82], [0.3, 0, -0.35]);
  mesh(hat, sph(0.022, 10, 8), mLadle, [0.045, 0.165, R * 0.84], [0.3, 0, -0.35], [1, 1.3, 0.4]);

  // ---------- Olla humeante ----------
  const potP = grp(torso, [0.3, -0.01, 0.08]);
  const pot = grp(potP);
  mesh(pot, lathe([[0, 0], [0.1, 0], [0.118, 0.015], [0.124, 0.12], [0.138, 0.13], [0.134, 0.142], [0.116, 0.135], [0.112, 0.1]], 26), mPot);
  mesh(pot, torus(0.124, 0.006, 6, 28), mPotD, [0, 0.06, 0], [Math.PI / 2, 0, 0]).userData.noOutline = true;
  for (const s of [-1, 1]) { mesh(pot, torus(0.03, 0.01, 6, 12, Math.PI), mPotD, [0, 0.11, s * 0.13], [0, 0, 0]); rivets(pot, mPotD, [[0.026, 0.108, s * 0.121], [-0.026, 0.108, s * 0.121]], 0.006); }
  const soup = mesh(pot, cyl(0.113, 0.113, 0.01, 24), mSoup, [0, 0.112, 0]);
  [[0.04, 0.03, mCarrot], [-0.05, 0.02, mPea], [0.0, -0.06, mMeat], [-0.03, 0.06, mCarrot], [0.06, -0.04, mPea]].forEach(([x, z, m]) => {
    const c = mesh(soup, sph(0.018, 8, 6), m, [x, 0.008, z], [0, 0, 0], [1, 0.6, 1]); c.userData.noOutline = true;
  });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.32, 0); pot.add(muzzle);
  const steam = [];
  for (let i = 0; i < 4; i++) { const p = mesh(pot, lumpy(sph(0.04, 12, 10), 0.22, 70, i), mSteam.clone()); p.userData.noOutline = true; steam.push(p); }

  // ---------- Cucharón ----------
  const handR = mitten(body, mSkin, 0.055, 1);
  const ladle = grp(handR, [0, 0, 0]);
  mesh(ladle, cyl(0.012, 0.012, 0.15, 10), mWood, [0, -0.01, 0]);
  mesh(ladle, cyl(0.0135, 0.0135, 0.014, 10), mLadle, [0, -0.09, 0]);
  rivets(ladle, mPotD, [[0.012, -0.09, 0], [-0.012, -0.09, 0]], 0.004);
  mesh(ladle, cyl(0.008, 0.008, 0.08, 8), mLadle, [0, -0.13, 0]);
  mesh(ladle, new THREE.SphereGeometry(0.042, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mLadle, [0, -0.17, 0], [0, 0, 0], [1, 0.8, 1]);
  mesh(ladle, cyl(0.04, 0.04, 0.006, 16), mSoup, [0, -0.172, 0]).userData.noOutline = true;
  const handL = mitten(pot, mSkin, 0.055, -1, [0.0, 0.12, -0.15]);
  const shR = new THREE.Object3D(); shR.position.set(0.0, 0.26, 0.2); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0.0, 0.26, -0.2); torso.add(shL);
  const mCuff = toon(0xe8e0cc);
  const armR = makeArm(body, shR, handR, mSleeve, mSkin, { r: 0.045, sleeve: 0.45, sleeveR: 1.25, cuff: mCuff, cuffAt: 0.45, cuffR: 0.054 });
  const armL = makeArm(body, shL, handL, mSleeve, mSkin, { r: 0.045, sleeve: 0.45, sleeveR: 1.25, cuff: mCuff, cuffAt: 0.45, cuffR: 0.054 });

  finish(root, 0.011);

  // ---------- Animación ----------
  const st = actions({ produce: 0.8, hurt: 0.3, place: 0.42 });
  const potCenter = new THREE.Vector3();
  let stirA = 0;
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.4, 0); body.scale.set(1, 1, 1);
      // --- idle: tararea balanceándose, remueve la olla, vapor ---
      const sway = Math.sin(t * 2.0);
      torso.rotation.set(sway * 0.05, 0, -0.03 + Math.sin(t * 4) * 0.015);
      belly.scale.set(1 + Math.sin(t * 4) * 0.012, 1 - Math.sin(t * 4) * 0.01, 1 + Math.sin(t * 4) * 0.012);
      head.rotation.set(sway * 0.08, -0.35, 0.05 + Math.sin(t * 4 + 0.5) * 0.04);
      hat.rotation.set(sway * 0.05, 0, -0.12 + Math.sin(t * 4 + 1) * 0.04);
      lobes[0].rotation.z = Math.sin(t * 4) * 0.06; lobes[1].rotation.z = -Math.sin(t * 4) * 0.06;
      potP.position.set(0.3, -0.01, 0.08); potP.rotation.set(0, 0, 0);
      let stirSpeed = 3.2;
      let blink = blinkAt(t, seed), mouthS = 0.8 + Math.abs(Math.sin(t * 4)) * 0.4;
      let steamBoost = 0, handLift = 0, eyeWide = 0;

      const p = st.get('produce');
      if (p != null) {
        stirSpeed = kf(p, [[0, 6], [0.3, 14], [0.4, 2], [0.8, 3]]);
        const sq = kf(p, [[0, 1], [0.3, 1], [0.42, 0.86], [0.52, 1.14], [0.62, 0.95], [0.72, 1.03], [0.8, 1]]);
        body.scale.set(2 - sq, sq, 2 - sq);
        body.position.y += kf(p, [[0, 0], [0.45, 0], [0.53, 0.06], [0.62, 0], [0.8, 0]]);
        potP.position.y += kf(p, [[0, 0], [0.38, -0.04], [0.5, 0.16], [0.62, -0.02], [0.72, 0.01], [0.8, 0]]);
        potP.rotation.z = kf(p, [[0, 0], [0.38, 0.1], [0.5, -0.35], [0.64, 0.08], [0.8, 0]]);
        torso.rotation.z += kf(p, [[0, 0], [0.38, -0.1], [0.5, 0.12], [0.66, -0.03], [0.8, 0]]);
        head.rotation.z += kf(p, [[0, 0], [0.38, -0.08], [0.52, 0.18], [0.8, 0]]);
        handLift = kf(p, [[0, 0], [0.42, 0], [0.5, 1], [0.65, 0.6], [0.8, 0]]);
        steamBoost = kf(p, [[0, 0], [0.45, 0], [0.55, 1], [0.8, 0.2]]);
        eyeWide = kf(p, [[0, 0], [0.48, 0], [0.54, 1], [0.7, 1], [0.8, 0]]);
        blink = p > 0.3 && p < 0.44 ? 0.75 : blink * (1 - eyeWide);
        mouthS = kf(p, [[0, 1], [0.45, 0.6], [0.52, 1.9], [0.75, 1.4], [0.8, 1]]);
        lobes[0].rotation.z += wobble(Math.max(0, p - 0.5), 35, 6) * 0.4;
        lobes[1].rotation.z -= wobble(Math.max(0, p - 0.5), 35, 6) * 0.4;
      }
      // remover: la mano dibuja círculos sobre la olla
      stirA += stirSpeed * dt;
      body.updateWorldMatrix(true, true);
      pot.getWorldPosition(potCenter); body.worldToLocal(potCenter);
      handR.position.set(potCenter.x + Math.cos(stirA) * 0.045 - 0.03, potCenter.y + 0.25 + handLift * 0.14, potCenter.z + Math.sin(stirA) * 0.045 + 0.02);
      ladle.rotation.set(Math.sin(stirA) * 0.25, 0, -0.15 + Math.cos(stirA) * 0.2 - handLift * 0.9);
      soup.rotation.y = -stirA * 0.5;
      steam.forEach((s, i) => {
        const u = (t * (0.5 + steamBoost * 0.8) + i / 4) % 1;
        s.position.set(Math.sin(u * 5 + i * 2) * 0.03, 0.15 + u * (0.3 + steamBoost * 0.15), Math.cos(u * 4 + i) * 0.03);
        s.scale.setScalar((0.5 + u * 1.1) * (1 + steamBoost * 0.6));
        s.material.opacity = 0.4 * Math.sin(u * Math.PI) * (1 + steamBoost * 0.6);
      });

      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 50, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.12], [0.3, 0]]);
        belly.scale.multiplyScalar(1 + wobble(h, 40, 10) * 0.06);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]]));
        mouthS = 1.6;
      }
      placePose(body, st.get('place'));
      F.blink(blink);
      F.eyes.scale.setScalar(1 + eyeWide * 0.25);
      F.lids.forEach((l) => (l.rotation.x = -0.15 - eyeWide * 0.6));
      F.mouth.scale.set(1, mouthS, 1);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

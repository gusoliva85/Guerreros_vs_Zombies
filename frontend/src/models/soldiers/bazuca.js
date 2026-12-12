// "Cabo Escarcha" — soldado ártico tiritando dentro de su parka acolchada con capucha de pelo,
// gafas de nieve, mejillas coloradas y una bazuca criogénica con tanque de líquido azul brillante.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, puffyTorus, starGeo, makeArm, mitten, legsAndBoots, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
  fabricTex, bootTex, laceTex, pouch, rivets, clothTexture,
} from './_comun.js';

const ARCTIC = ['#8fb8dc', '#6f9cc6', '#c2dbef', '#5a82ad'];
const SNOW = ['#d4dee8', '#b4c4d4', '#e6edf3', '#9aaec2'];
function quiltTex() {
  return paintedTexture('quilt', 256, (g, s) => {
    g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, s, s);
    const c = camoTexture(ARCTIC, 5).image; g.drawImage(c, 0, 0, s, s);
    g.strokeStyle = 'rgba(60,90,130,0.35)'; g.lineWidth = 4;
    for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(0, (i / 5) * s); g.lineTo(s, (i / 5) * s); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2; g.setLineDash([6, 6]);
    for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(0, (i / 5) * s + 4); g.lineTo(s, (i / 5) * s + 4); g.stroke(); }
  }, { repeat: true });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const parkaTex = fabricTex('parka', {
    camo: ARCTIC, seed: 5, tile: 4, tileY: 2, folds: 10, seamsV: [0.22, 0.42, 0.62, 0.8], stitch: 'rgba(255,255,255,0.6)',
    pockets: [{ u: 0.33, v: 0.55, w: 0.08, h: 0.13 }, { u: 0.17, v: 0.3, w: 0.09, h: 0.12, flap: true }],
    extra: (g, z) => {
      // cremallera central
      g.fillStyle = '#3a4252'; g.fillRect(z * 0.245, 0, z * 0.012, z);
      g.fillStyle = '#c8d0dc'; for (let y = 0; y < z; y += 7) g.fillRect(z * 0.241 + ((y / 7) % 2) * 6, y, 5, 3);
      // cinta de nombre
      g.fillStyle = '#1a6a8a'; g.fillRect(z * 0.13, z * 0.3, z * 0.09, z * 0.04);
      g.fillStyle = '#e8fbff'; g.font = `bold ${z * 0.026}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('ESCARCHA', z * 0.175, z * 0.321, z * 0.085);
    },
  });
  const mParka = toon(0xffffff, { map: parkaTex, rim: 0xd8f0ff, rimStrength: 0.2 });
  const mSleeveP = toon(0xffffff, { map: rep(quiltTex(), 1, 2), rim: 0xd8f0ff, rimStrength: 0.2 });
  const mPants = toon(0xffffff, { map: rep(camoTexture(SNOW, 9), 0.5, 0.6) });
  const mHood = toon(0xffffff, { map: rep(camoTexture(ARCTIC, 5), 1.2, 0.8), rim: 0xd8f0ff, rimStrength: 0.2 });
  const mFur = toon(0xe2d6bc, { rim: 0xfff4e0, rimStrength: 0.2 });
  const mSkin = toon(PAL.skinLight, { rim: 0xffe0c8, rimStrength: 0.3 });
  const mBlush = toon(0xff5a6a, { rimStrength: 0 });
  const mNose = toon(0xff8a8a, { rimStrength: 0.4 });
  const mBrow = toon(0x8a5a32);
  const knit = paintedTexture('knit', 128, (g, z) => {
    g.fillStyle = '#2aa6c8'; g.fillRect(0, 0, z, z);
    for (let x = 0; x < z; x += 8) for (let y = 0; y < z; y += 10) { g.fillStyle = 'rgba(0,40,60,0.3)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + 8); g.lineTo(x + 8, y); g.stroke(); g.strokeStyle = 'rgba(0,40,60,0.35)'; g.lineWidth = 1.5; }
    g.fillStyle = '#f2f6fa'; g.fillRect(0, z * 0.4, z, z * 0.12); g.fillStyle = '#e04a5a'; g.fillRect(0, z * 0.56, z, z * 0.06);
  }, { repeat: true });
  const mScarf = toon(0xffffff, { map: rep(knit, 4, 1) }); const mScarfD = toon(0x1a6a8a);
  const mTassel = toon(0xf2f6fa);
  const mMitt = toon(0xffffff, { map: rep(knit, 1, 1), rimStrength: 0.3 });
  const mBoot = toon(0xffffff, { map: bootTex('snow', '#5a4038') }); const mSole = toon(PAL.sole);
  const mLace = toon(0xffffff, { map: laceTex('snow', '#4a3028', '#e04a5a') });
  const mHaz = toon(0xffffff, { map: rep(paintedTexture('hazCryo', 64, (g, z) => {
    g.fillStyle = '#e8f4fa'; g.fillRect(0, 0, z, z); g.fillStyle = '#1a8ab8';
    for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i * z / 2, 0); g.lineTo(i * z / 2 + z / 4, 0); g.lineTo(i * z / 2 + z * 0.75, z); g.lineTo(i * z / 2 + z / 2, z); g.fill(); }
  }, { repeat: true }), 8, 1) });
  const bazTex = paintedTexture('bazCryo', 256, (g, z) => {
    g.fillStyle = '#46526a'; g.fillRect(0, 0, z, z);
    const gr = g.createLinearGradient(0, 0, 0, z); gr.addColorStop(0, 'rgba(0,0,0,0.25)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.1)'); gr.addColorStop(1, 'rgba(0,0,0,0.25)'); g.fillStyle = gr; g.fillRect(0, 0, z, z);
    g.fillStyle = 'rgba(232,248,255,0.85)'; g.font = `bold ${z * 0.1}px Arial Black, Arial`; g.textAlign = 'center'; g.fillText('CRYO-9', z * 0.5, z * 0.56);
    g.filter = 'blur(3px)'; g.fillStyle = 'rgba(220,245,255,0.6)';
    for (let i = 0; i < 14; i++) { g.beginPath(); g.arc((i * 71) % z, (i * 37) % z * 0.25 + (i % 2) * z * 0.75, 10 + (i % 3) * 6, 0, 7); g.fill(); }
    g.filter = 'none';
  });
  const mBazT = toon(0xffffff, { map: bazTex, rim: 0xd8f0ff, rimStrength: 0.45 });
  const mPouch = toon(0x8fa8c0); const mPouchD = toon(0x6f8aa6);
  const mGog = toon(0x2b2530); const mLens = toon(0xffa030, { emissive: 0x8a3a00, rim: 0xffffff, rimStrength: 0.9 });
  const mStrap = toon(0x1a6a8a);
  const mBaz = toon(0x46526a, { rim: 0xd8f0ff, rimStrength: 0.45 }); const mBazD = toon(0x3a4252, { rimStrength: 0.4 });
  const mStripe = toon(0x2aa6c8);
  const mGlass = toon(0xbff0ff, { transparent: true, opacity: 0.4, rim: 0xffffff, rimStrength: 1.0 });
  const mCryo = glow(0x38d8ff, 2.2);
  const mCryoRing = glow(0x7ae8ff, 2.6);
  const mIce = toon(0xb8ecff, { emissive: 0x1a5a7a, rim: 0xffffff, rimStrength: 0.8 });
  const mVapor = glow(0xe8f8ff, 1.0, { transparent: true, opacity: 0.7, depthWrite: false });
  const mCold = glow(0xaeeaff, 1.3, { transparent: true, opacity: 0.8, depthWrite: false });

  // ---------- Piernas ----------
  const L = legsAndBoots(body, { legMat: mPants, bootMat: mBoot, soleMat: mSole, laceMat: mLace, hipY: 0.17, gap: 0.085, legR: 0.062, bootScale: 1.12, cuffMat: mFur });

  // ---------- Torso: parka acolchada ----------
  const torso = grp(body, [0, 0.13, 0]);
  const chest = grp(torso);
  // perfil con tres "michelines" acolchados
  const key = [[0.17, -0.04], [0.205, 0.02], [0.222, 0.1], [0.218, 0.18], [0.19, 0.245], [0.13, 0.29], [0.06, 0.31]];
  const prof = [[0, -0.04]];
  for (let i = 0; i <= 36; i++) {
    const y = -0.04 + (i / 36) * 0.35; let r = 0.06;
    for (let k = 1; k < key.length; k++) if (y <= key[k][1]) { const u = (y - key[k - 1][1]) / (key[k][1] - key[k - 1][1]); r = key[k - 1][0] + (key[k][0] - key[k - 1][0]) * u; break; }
    const b = Math.abs(Math.sin(((y + 0.04) / 0.3) * Math.PI * 3));
    prof.push([r + 0.014 * Math.sqrt(b) * (y < 0.26 ? 1 : 0.3), y]);
  }
  prof.push([0, 0.312]);
  mesh(chest, lathe(prof, 26), mParka, [0, 0, 0], [0, 0, 0], [1.05, 1, 1.08]);
  mesh(chest, puffyTorus(0.19, 0.028, 18, 0.5), mFur, [0, -0.025, 0], [Math.PI / 2, 0, 0], [1.08, 1.12, 1]);
  // emblema copo de nieve
  const flake = paintedTexture('flakePatch', 128, (g, z) => {
    g.fillStyle = '#1a6a8a'; g.beginPath(); g.arc(z / 2, z / 2, z * 0.46, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#e8fbff'; g.lineWidth = z * 0.07; g.lineCap = 'round';
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.beginPath(); g.moveTo(z / 2, z / 2); g.lineTo(z / 2 + Math.cos(a) * z * 0.32, z / 2 + Math.sin(a) * z * 0.32); g.stroke(); }
  });
  mesh(chest, cyl(0.04, 0.04, 0.01, 18), toon(0xffffff, { map: flake, rimStrength: 0.1 }), [0.2, 0.17, 0.07], [0, 0.35, -Math.PI / 2 + 0.15]);
  // Bufanda
  mesh(chest, lumpy(torus(0.12, 0.04, 8, 22), 0.1, 40), mScarf, [0.0, 0.29, 0], [Math.PI / 2, 0, 0]);
  const scarfTail = grp(chest, [0.1, 0.27, 0.08]);
  mesh(scarfTail, roundedBox(0.05, 0.14, 0.02, 0.01, 1), mScarf, [0, -0.06, 0], [0, -0.6, 0]);
  mesh(scarfTail, roundedBox(0.052, 0.018, 0.024, 0.006, 1), mScarfD, [0, -0.1, 0], [0, -0.6, 0]).userData.noOutline = true;

  // Cinturón con cartuchera y termo
  mesh(chest, torus(0.212, 0.016, 6, 32), mBazD, [0, 0.03, 0], [Math.PI / 2, 0, 0], [1.05, 1.08, 1]);
  pouch(chest, mPouch, mPouchD, [0.02, 0.03, 0.225], [0, -1.5, 0], 0.06, 0.06, 0.03, mBazD);
  const thermos = mesh(chest, capsule(0.03, 0.06, 6, 12), mStripe, [-0.13, 0.04, 0.17], [0.2, 0, 0]);
  mesh(thermos, cyl(0.026, 0.03, 0.03, 12), mBazD, [0, 0.055, 0]);
  // Flecos de la bufanda y cordones de la capucha
  for (let i = 0; i < 4; i++) { const f = mesh(scarfTail, capsule(0.005, 0.03, 2, 4), mTassel, [0, -0.15, -0.018 + i * 0.012], [0, -0.6, 0]); f.userData.outlineThickness = 0.004; }
  for (const sz of [-1, 1]) {
    mesh(chest, tube([[0.13, 0.3, sz * 0.06], [0.17, 0.24, sz * 0.065], [0.19, 0.18, sz * 0.06]], 0.004, 8, 4), mTassel).userData.noOutline = true;
    mesh(chest, capsule(0.009, 0.012, 3, 6), mScarfD, [0.19, 0.17, sz * 0.06]);
  }

  // ---------- Cabeza con capucha ----------
  const neck = grp(torso, [0.02, 0.28, 0]);
  const head = grp(neck, [0, 0.17, 0]);
  const R = 0.19;
  mesh(head, sph(R, 32, 24), mSkin, [0, 0, 0], [0, 0, 0], [1, 0.97, 1]);
  const F = buildFace(head, mSkin, {
    R, eyeSize: 0.058, eyeGap: 0.07, eyeY: 0.02, iris: 0x2a1a10, pupil: 0.95,
    browMat: mBrow, browY: 0.32, browX: 0.36, browTilt: -0.2, browLen: 0.05, browThick: 0.014,
    noseR: 0.034, noseY: -0.16, noseMat: mNose, ears: false, blushMat: mBlush, blushSize: 1.35, blushY: -0.2,
    mouth: 'grin', mouthY: -0.44, mouthW: 0.045, mouthH: 0.5,
  });
  // Capucha (concha trasera) + aro de pelo
  const hood = grp(head);
  mesh(hood, new THREE.SphereGeometry(R * 1.28, 24, 16, Math.PI * 0.32, Math.PI * 1.36, 0, Math.PI * 0.8), mHood, [-0.03, 0.02, 0], [0, Math.PI, 0]);
  const furRing = mesh(hood, puffyTorus(R * 1.08, 0.036, 18, 0.4), mFur, [0.075, 0.015, 0], [0, Math.PI / 2, 0], [1, 1.08, 1]);
  // Gafas de nieve sobre la capucha
  const gog = grp(hood, [0.07, 0.19, 0], [0, 0, -0.5]);
  for (const s of [-1, 1]) {
    mesh(gog, cyl(0.042, 0.046, 0.04, 16), mGog, [0.02, 0, s * 0.055], [0, 0, Math.PI / 2]);
    mesh(gog, sph(0.04, 14, 10), mLens, [0.042, 0, s * 0.055], [0, 0, 0], [0.35, 1, 1]);
  }
  mesh(gog, roundedBox(0.03, 0.025, 0.04, 0.008, 1), mGog, [0.03, 0, 0]);
  // Vaho
  const vapor = [];
  for (let i = 0; i < 2; i++) { const v = mesh(head, lumpy(sph(0.035, 10, 8), 0.2, 80, i), mVapor.clone()); v.visible = false; vapor.push(v); }

  // ---------- Bazuca criogénica (hombro izquierdo) ----------
  const bazP = grp(torso, [0.08, 0.16, 0.17]);
  const baz = grp(bazP);
  mesh(baz, cyl(0.06, 0.06, 0.5, 24), mBazT, [0.03, 0, 0], [Math.PI / 2, 0, Math.PI / 2]);
  rivets(baz, mBazD, [[-0.2, 0.04, 0.045], [-0.2, -0.04, 0.045], [0.25, 0.04, 0.045], [0.25, -0.04, 0.045]], 0.007);
  for (const x of [-0.12, 0.16]) mesh(baz, cyl(0.064, 0.064, 0.035, 20), mHaz, [x, 0, 0], [0, 0, Math.PI / 2]);
  mesh(baz, cyl(0.088, 0.062, 0.09, 20), mBazD, [0.32, 0, 0], [0, 0, Math.PI / 2]);
  mesh(baz, torus(0.07, 0.012, 8, 22), mCryoRing, [0.366, 0, 0], [0, Math.PI / 2, 0]);
  mesh(baz, cyl(0.06, 0.06, 0.01, 18), toon(0x0e0a12, { rimStrength: 0 }), [0.364, 0, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  mesh(baz, cyl(0.06, 0.085, 0.08, 20), mBazD, [-0.26, 0, 0], [0, 0, Math.PI / 2]);
  // tanque criogénico
  const tank = grp(baz, [0.0, 0.095, 0.02]);
  mesh(tank, capsule(0.04, 0.14, 6, 14), mGlass, [0, 0, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  const liquid = mesh(tank, capsule(0.03, 0.13, 6, 12), mCryo, [0, -0.004, 0], [0, 0, Math.PI / 2]);
  for (const x of [-0.1, 0.1]) mesh(tank, cyl(0.045, 0.045, 0.03, 16), mBazD, [x, 0, 0], [0, 0, Math.PI / 2]);
  mesh(tank, roundedBox(0.05, 0.05, 0.03, 0.01, 1), mBazD, [0, -0.05, 0]);
  const bubbles = [];
  for (let i = 0; i < 2; i++) { const b = mesh(tank, sph(0.009, 8, 6), glow(0xe8ffff, 3), [0, 0, 0]); b.userData.noOutline = true; bubbles.push(b); }
  mesh(baz, tube([[0.1, 0.1, 0], [0.18, 0.1, 0.02], [0.25, 0.07, 0.02], [0.3, 0.05, 0]], 0.009, 12, 5), mStripe);
  // manómetro del tanque
  const gauge = grp(tank, [0.0, 0.0, 0.045], [Math.PI / 2, 0, 0]);
  mesh(gauge, cyl(0.022, 0.022, 0.014, 16), mBazD);
  mesh(gauge, cyl(0.017, 0.017, 0.004, 16), toon(0xf4f8fa, { rimStrength: 0 }), [0, 0.008, 0]).userData.noOutline = true;
  const needle = mesh(gauge, roundedBox(0.003, 0.003, 0.014, 0.001, 1), toon(0xe0303a, { rimStrength: 0 }), [0, 0.011, -0.005]);
  needle.userData.noOutline = true;
  // mira y empuñaduras
  mesh(baz, roundedBox(0.07, 0.04, 0.03, 0.01, 1), mBazD, [0.12, 0.02, 0.07]);
  mesh(baz, capsule(0.02, 0.06, 4, 8), mBazD, [0.12, -0.09, 0], [0, 0, 0.15]);
  mesh(baz, capsule(0.02, 0.06, 4, 8), mBazD, [-0.05, -0.09, 0], [0, 0, 0.15]);
  // carámbanos
  [[0.06, 0.07], [0.1, 0.05], [-0.18, 0.06], [0.25, 0.05]].forEach(([x, l]) =>
    mesh(baz, new THREE.ConeGeometry(0.014, l, 6), mIce, [x, -0.06 - l / 2, 0.02], [Math.PI, 0, 0]));
  mesh(baz, lumpy(sph(0.05, 12, 8), 0.3, 70), mIce, [0.2, 0.045, 0.0], [0, 0, 0], [1.4, 0.4, 1.1]);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.38, 0, 0); baz.add(muzzle);
  const clouds = [];
  for (let i = 0; i < 5; i++) { const c = mesh(baz, lumpy(sph(0.06, 12, 10), 0.25, 50, i), mCold.clone()); c.visible = false; clouds.push(c); }
  const flash = mesh(baz, starGeo(0.13, 0.06, 8), glow(0x9ef0ff, 3, { transparent: true, additive: true, depthWrite: false }), [0.4, 0, 0], [0, Math.PI / 2, 0]);
  flash.visible = false;

  // ---------- Brazos ----------
  const handR = mitten(baz, mMitt, 0.058, 1, [-0.05, -0.1, 0.04], { mitt: true });
  const handL = mitten(baz, mMitt, 0.058, -1, [0.13, -0.1, -0.03], { mitt: true });
  const shR = new THREE.Object3D(); shR.position.set(0.0, 0.24, 0.18); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0.0, 0.24, -0.18); torso.add(shL);
  const armR = makeArm(body, shR, handR, mSleeveP, mSleeveP, { r: 0.05, sleeve: 0.6, sleeveR: 1.15, cuff: mFur, cuffAt: 0.84, cuffR: 0.05 });
  const armL = makeArm(body, shL, handL, mSleeveP, mSleeveP, { r: 0.05, sleeve: 0.6, sleeveR: 1.15, cuff: mFur, cuffAt: 0.84, cuffR: 0.05 });

  finish(root, 0.011);

  // ---------- Animación ----------
  const st = actions({ shoot: 0.42, hurt: 0.3, place: 0.42 });
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.35, 0); body.scale.set(1, 1, 1);
      // --- idle: tirita, pisotones alternos, vaho, castañeteo ---
      const shiver = Math.sin(t * 47) * 0.006 + Math.sin(t * 61) * 0.004;
      body.position.z = shiver;
      const stomp = Math.sin(t * 2.2);
      L.boots[0].position.y = Math.max(0, stomp) * 0.03; L.boots[1].position.y = Math.max(0, -stomp) * 0.03;
      L.legs[0].position.y = 0.13 + Math.max(0, stomp) * 0.025; L.legs[1].position.y = 0.13 + Math.max(0, -stomp) * 0.025;
      torso.rotation.set(stomp * 0.04, 0, -0.03);
      torso.position.y = 0.13 + Math.abs(stomp) * 0.008;
      chest.scale.set(1, 1, 1);
      head.rotation.set(-stomp * 0.04, -0.3, 0.04 + shiver * 3);
      head.scale.set(1, 1, 1);
      bazP.position.set(0.08, 0.16, 0.17); bazP.rotation.set(0, 0.3, 0.05 + stomp * 0.02);
      baz.position.set(0, 0, 0);
      let mouthS = 0.7 + Math.abs(Math.sin(t * 22)) * 0.5;
      liquid.scale.set(1, 1, 1);
      bubbles.forEach((b, i) => { const u = (t * 0.7 + i * 0.5) % 1; b.position.set(-0.07 + u * 0.14, -0.02 + Math.sin(u * 9 + i) * 0.01, 0.02 * (i ? 1 : -1)); });
      const vc = (t % 2.6) / 2.6;
      vapor.forEach((v, i) => {
        const u = (vc - 0.55 - i * 0.06) / 0.4;
        v.visible = u > 0 && u < 1;
        if (v.visible) { v.position.set(0.22 + u * 0.12, -0.08 + u * 0.06, 0.03); v.scale.setScalar(0.5 + u * 1.5); v.material.opacity = 0.6 * (1 - u); }
      });
      let blink = blinkAt(t, seed);
      clouds.forEach((c) => (c.visible = false)); flash.visible = false;
      F.brows.forEach((b) => { b.position.y = b.userData.baseY; b.rotation.z = b.userData.baseRoll; });

      // --- disparo: anticipación, culatazo, nube fría ---
      const s = st.get('shoot');
      if (s != null) {
        const kick = kf(s, [[0, 0], [0.05, 0.02], [0.08, -0.1], [0.18, -0.05], [0.3, 0.01], [0.42, 0]]);
        baz.position.x = kick;
        bazP.rotation.z += kf(s, [[0, 0], [0.05, -0.05], [0.09, 0.22], [0.2, 0.08], [0.32, -0.02], [0.42, 0]]);
        body.position.x += kf(s, [[0, 0], [0.05, 0.015], [0.1, -0.06], [0.25, -0.03], [0.42, 0]]);
        body.rotation.z += kf(s, [[0, 0], [0.05, -0.08], [0.1, 0.16], [0.24, 0.04], [0.34, -0.02], [0.42, 0]]);
        const sq = kf(s, [[0, 1], [0.05, 0.93], [0.1, 1.08], [0.2, 0.97], [0.42, 1]]);
        body.scale.set(2 - sq, sq, 2 - sq);
        const cheek = kf(s, [[0, 0], [0.05, 0.12], [0.09, 0], [0.42, 0]]);
        head.scale.set(1 + cheek * 0.5, 1 - cheek * 0.2, 1 + cheek);
        head.rotation.z += kf(s, [[0, 0], [0.1, 0.2], [0.25, 0.05], [0.42, 0]]);
        blink = Math.max(blink, kf(s, [[0, 0], [0.04, 0.9], [0.08, 0.9], [0.1, 0], [0.42, 0]]));
        mouthS = kf(s, [[0, 0.3], [0.08, 0.3], [0.1, 1.6], [0.3, 1.2], [0.42, 0.8]]);
        liquid.scale.set(1, 1 + kf(s, [[0, 0], [0.08, 0.5], [0.3, 0]]), 1 + kf(s, [[0, 0], [0.08, 0.5], [0.3, 0]]));
        if (s > 0.07 && s < 0.14) { flash.visible = true; flash.scale.setScalar(0.6 + (s - 0.07) * 12); flash.rotation.z = s * 8; }
        if (s > 0.07) {
          const u = Math.min(1, (s - 0.07) / 0.35);
          clouds.forEach((c, i) => {
            c.visible = true;
            const front = i < 3;
            const dir = front ? 1 : -1;
            c.position.set(front ? 0.42 + u * (0.08 + i * 0.04) : -0.32 - u * (0.12 + i * 0.03), Math.sin(i * 2.1) * 0.04 * (1 + u * 2) + u * 0.04, Math.cos(i * 2.1) * 0.05 * (1 + u * 2));
            c.scale.setScalar((0.6 + u * 1.8) * (front ? 1 : 0.8));
            c.material.opacity = 0.85 * (1 - u) * (u < 0.1 ? u * 10 : 1);
          });
        }
        F.brows.forEach((b) => { b.position.y += kf(s, [[0, 0], [0.05, -0.01], [0.1, 0.02], [0.42, 0]]); });
      }
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.15], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]]));
        furRing.scale.set(1 + wobble(h, 40, 8) * 0.1, 1.08 + wobble(h, 40, 8) * 0.1, 1);
        mouthS = 1.5;
      }
      placePose(body, st.get('place'));
      F.blink(blink);
      F.mouth.scale.set(1, mouthS, 1);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

// "Sargenta Sopa Caliente" — sargenta cocinera robusta: ushanka con copo dorado, trenzas rubias con
// moños rojos, pestañas, mejillas coloradas y nariz roja de frío, delantal sobre la parka con galones de
// sargenta. Remueve un caldero humeante sobre un trípode con brasas. `produce` (0.8 s): golpea el borde,
// el guiso burbujea y lanza una ración por el aire (aparece en `muzzle`, sobre el caldero).
import {
  THREE, toon, glow, roundedBox, capsule, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, lumpy,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, chevronPatch, rivets,
} from './_comun.js';
import { lashes, SPIN, report } from './_comun2.js';
import { puffs } from './_comun3.js';
import { arcMats, arctic, arcArm, snowPatch, bake, handBaked } from './_artico.js';

function apronTex() {
  return paintedTexture('arcSoupApron', 256, (g, s) => {
    g.fillStyle = '#f0e8d8'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 600; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.06)'; g.fillRect((i * 73.1) % s, (i * 41.7) % s, 3, 2); }
    g.fillStyle = 'rgba(200,40,40,0.8)'; for (let i = 0; i < 8; i++) { g.fillRect(0, i * s / 8, s, 5); g.fillRect(i * s / 8, 0, 5, s); }
    const splat = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); for (let a = 0; a <= 6.3; a += 0.4) { const rr = r * (0.7 + 0.4 * Math.abs(Math.sin(a * 3 + x))); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); };
    splat(s * 0.35, s * 0.4, s * 0.07, 'rgba(190,90,30,0.85)'); splat(s * 0.65, s * 0.7, s * 0.05, 'rgba(120,150,40,0.75)');
    g.strokeStyle = 'rgba(90,60,40,0.6)'; g.lineWidth = 3; g.setLineDash([7, 5]); g.strokeRect(s * 0.32, s * 0.55, s * 0.36, s * 0.22);
  });
}
function cauldronTex() {
  return paintedTexture('arcCauldron', 256, (g, s) => {
    const gr = g.createLinearGradient(0, 0, s, 0);
    for (let i = 0; i <= 8; i++) gr.addColorStop(i / 8, i % 2 ? '#5a6272' : '#3a404c');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    g.fillStyle = 'rgba(20,16,20,0.5)'; g.filter = 'blur(6px)'; g.fillRect(0, s * 0.75, s, s * 0.25); g.filter = 'none';
    g.fillStyle = '#e8e0c8'; g.font = `bold ${s * 0.09}px Arial Black, Arial`; g.textAlign = 'center';
    g.fillText('SOPA', s * 0.12, s * 0.52); g.fillText('SOPA', s * 0.62, s * 0.52);
    g.fillStyle = 'rgba(200,120,40,0.7)'; for (let i = 0; i < 5; i++) g.fillRect(((i * 53) % s), 0, 7, s * (0.12 + (i % 3) * 0.08));
  });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const M = arcMats('sopa', { seed: 13, name: 'SGTA. SOPA', mitt: '#2f7a4a', scarfA: '#d8322a', scarfB: '#f4efe4', brow: 0xb07a2a, skin: 0xf6c4a0 });
  const mApron = toon(0xffffff, { map: apronTex(), rimStrength: 0.2 });
  const mHair = toon(0xf0c050, { rim: 0xfff0b0, rimStrength: 0.45 });
  const mRibbon = toon(0xd8322a);
  const mLash = toon(0x1a1220, { rimStrength: 0 });
  const mPot = toon(0xffffff, { map: cauldronTex(), rim: 0xc8d8ff, rimStrength: 0.5 });
  const mPotD = toon(0x2a2e38, { rimStrength: 0.4 });
  const mSoup = toon(0xe0802a, { emissive: 0x6a2400, rimStrength: 0.1 });
  const mCarrot = toon(0xff9a2a); const mPea = toon(0x6ac43a);
  const mLadle = toon(0xb8c2d0, { rim: 0xffffff, rimStrength: 0.55 });
  const mWood = toon(0x8a5228);
  const mCoal = glow(0xff6a1a, 1.6);
  const mPatch = toon(0xffffff, { map: chevronPatch('arcSgt', '#3a5a8a', '#f2c23a', 3) });

  // ---------- Cuerpo ----------
  const A = arctic(body, M, {
    seed, hat: 'ushanka', girth: 1.18,
    hatOpts: { badgeBg: toon(0xd8322a), furMat: M.furB, crown: toon(0x2e4a6e, { rimStrength: 0.35 }) },
    prof: [[0, -0.03], [0.14, -0.03], [0.18, 0.02], [0.19, 0.1], [0.176, 0.17], [0.145, 0.224], [0.088, 0.26], [0, 0.27]],
    face: { iris: 0x2a6a3a, eyeY: -0.01, browTilt: 0.18, browThick: 0.014 },
    mouth: { y: -0.44, w: 0.058, h: 0.04, open: 0.8 },
  });
  const { torso, chest, head, F, mouth } = A;
  lashes(F, mLash, { size: 0.064 });
  snowPatch(body, M, 0.34, [0.06, 0, 0], 7);
  // delantal frontal
  const prof = [[0.18, 0.02], [0.19, 0.1], [0.176, 0.17]].map(([r, y]) => [r * 1.18 + 0.012, y]);
  mesh(chest, lathe([[0.166 * 1.18 + 0.012, -0.03], ...prof], 14, Math.PI / 2 - 0.9, 1.8), mApron, [0, 0, 0], [0, 0, 0], [1, 1, 1.05]);
  // galones de sargenta en la manga del lado cámara (parche en el hombro)
  mesh(chest, roundedBox(0.012, 0.07, 0.06, 0.006, 1), mPatch, [0.02, 0.18, 0.2], [0, -Math.PI / 2, 0]).userData.outlineThickness = 0.004;
  // trenzas
  const braids = [];
  for (const s of [-1, 1]) {
    const piv = grp(head, [-0.07, -0.06, s * A.R * 0.95]);
    bake(piv, mHair, (t) => { for (let i = 0; i < 4; i++) mesh(t, lumpy(sph(0.034 - i * 0.004, 10, 8), 0.08, 50, i), mHair, [-0.01 * i, -0.03 - i * 0.04, s * 0.02]); }, { outline: 0.006 });
    mesh(piv, torus(0.016, 0.007, 6, 12), mRibbon, [-0.035, -0.17, s * 0.02], [Math.PI / 2, 0, 0]);
    braids.push(piv);
  }
  // flequillo bajo el gorro
  mesh(head, lumpy(new THREE.SphereGeometry(A.R * 1.03, 20, 8, Math.PI * 0.55, Math.PI * 0.9, Math.PI * 0.22, Math.PI * 0.18), 0.06, 60), mHair);

  // ---------- Caldero sobre trípode con brasas ----------
  const potP = grp(body, [0.36, 0, 0.06]);
  bake(potP, mWood, (t) => { for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5; mesh(t, cyl(0.009, 0.009, 0.24, 6), mWood, [Math.cos(a) * 0.08, 0.11, Math.sin(a) * 0.08], [Math.sin(a) * 0.38, 0, -Math.cos(a) * 0.38]); } }, { outline: 0.005 });
  bake(potP, mPotD, (t) => { for (let i = 0; i < 5; i++) { const a = i * 1.3; mesh(t, lumpy(sph(0.028, 8, 6), 0.2, 60, i), mPotD, [Math.cos(a) * 0.05, 0.015, Math.sin(a) * 0.05]); } }, { outline: 0.005 });
  const coals = mesh(potP, lumpy(sph(0.045, 10, 6), 0.25, 50), mCoal, [0, 0.02, 0], [0, 0, 0], [1, 0.5, 1]);
  const pot = grp(potP, [0, 0.1, 0]);
  mesh(pot, lathe([[0, 0], [0.08, 0.005], [0.122, 0.05], [0.13, 0.11], [0.124, 0.17], [0.134, 0.18], [0.13, 0.19], [0.112, 0.18]], 24), mPot);
  bake(pot, mPotD, (t) => { for (const s of [-1, 1]) mesh(t, torus(0.028, 0.008, 6, 12, Math.PI), mPotD, [0, 0.165, s * 0.13]); rivets(t, mPotD, [[0.128, 0.15, 0.03], [0.128, 0.15, -0.03], [0.124, 0.06, 0.04]], 0.006); });
  const soup = mesh(pot, cyl(0.12, 0.12, 0.01, 22), mSoup, [0, 0.165, 0]);
  bake(soup, mCarrot, (t) => { [[0.05, 0.03], [-0.04, 0.06], [0.0, -0.07]].forEach(([x, z]) => mesh(t, sph(0.018, 8, 6), mCarrot, [x, 0.008, z], [0, 0, 0], [1, 0.6, 1])); }, { noOutline: true });
  bake(soup, mPea, (t) => { [[-0.06, -0.02], [0.06, -0.05], [0.02, 0.07]].forEach(([x, z]) => mesh(t, sph(0.014, 8, 6), mPea, [x, 0.008, z])); }, { noOutline: true });
  const bubble = mesh(soup, sph(0.03, 10, 8), mSoup, [-0.02, 0.01, 0.01]); bubble.userData.noOutline = true;
  const steam = puffs(pot, [0, 0.2, 0], 3, { r: 0.045, up: 0.32, speed: 0.5, alpha: 0.5 });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.42, 0); pot.add(muzzle);

  // ---------- Cucharón y brazos ----------
  const handR = handBaked(body, M.mitt, 0.052, 1, [0, 0, 0], { mitt: true });
  const ladle = grp(handR);
  mesh(ladle, cyl(0.011, 0.011, 0.16, 8), mWood, [0, -0.02, 0]);
  bake(ladle, mLadle, (t) => { mesh(t, cyl(0.008, 0.008, 0.1, 8), mLadle, [0, -0.14, 0]); mesh(t, new THREE.SphereGeometry(0.042, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mLadle, [0, -0.19, 0], [0, 0, 0], [1, 0.8, 1]); });
  const handL = handBaked(pot, M.mitt, 0.052, -1, [0.0, 0.19, -0.14], { mitt: true });
  const armR = arcArm(body, A.shR, handR, M, { r: 0.04 });
  const armL = arcArm(body, A.shL, handL, M, { r: 0.04 });

  finish(root);
  report(root, 'sopa');

  // ---------- Animación ----------
  const st = actions({ produce: 0.8, hurt: 0.3, place: 0.42 });
  const pc = new THREE.Vector3();
  let stirA = 0;
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.4 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: canturrea meciéndose, remueve, el caldero humea, las trenzas bailan ---
      const sway = Math.sin(t * 2.2);
      torso.rotation.set(sway * 0.05, 0, -0.04 + Math.sin(t * 4.4) * 0.015);
      chest.scale.set(1 + Math.sin(t * 4.4) * 0.01, 1, 1 + Math.sin(t * 4.4) * 0.01);
      head.rotation.set(sway * 0.1, -0.15, 0.06 + Math.sin(t * 4.4 + 0.5) * 0.05);
      braids.forEach((b, i) => { b.rotation.set(sway * 0.25 * (i ? 1 : -1), 0, 0.1 + Math.sin(t * 4.4 + i) * 0.12); });
      pot.position.set(0, 0.1, 0); pot.rotation.set(0, 0, 0);
      let stirSpeed = 3, blink = blinkAt(t, seed), mo = 0.55 + Math.abs(Math.sin(t * 4.4)) * 0.4, mw = 1, steamK = 1, lift = 0, eyeWide = 0;
      const p = st.get('produce');
      if (p != null) {
        stirSpeed = kf(p, [[0, 6], [0.3, 14], [0.4, 2], [0.8, 3]]);
        const sq = kf(p, [[0, 1], [0.3, 1], [0.42, 0.86], [0.52, 1.12], [0.62, 0.96], [0.8, 1]]);
        body.scale.set(2 - sq, sq, 2 - sq);
        pot.position.y += kf(p, [[0, 0], [0.38, -0.02], [0.5, 0.06], [0.6, 0], [0.8, 0]]);
        pot.rotation.z = kf(p, [[0, 0], [0.4, 0.08], [0.52, -0.18], [0.66, 0.04], [0.8, 0]]);
        torso.rotation.z += kf(p, [[0, 0], [0.38, -0.12], [0.5, 0.12], [0.8, 0]]);
        lift = kf(p, [[0, 0], [0.42, 0], [0.5, 1], [0.66, 0.5], [0.8, 0]]);
        steamK = 1 + kf(p, [[0, 0], [0.45, 0], [0.55, 1.5], [0.8, 0.3]]);
        eyeWide = kf(p, [[0, 0], [0.48, 0], [0.54, 1], [0.72, 1], [0.8, 0]]);
        mo = kf(p, [[0, 0.8], [0.45, 0.4], [0.52, 1.6], [0.75, 1.2], [0.8, 0.8]]); mw = 1.2;
        blink *= 1 - eyeWide;
      }
      stirA += stirSpeed * dt;
      body.updateWorldMatrix(true, true);
      pot.getWorldPosition(pc); body.worldToLocal(pc);
      handR.position.set(pc.x + Math.cos(stirA) * 0.045 - 0.03, pc.y + 0.24 + lift * 0.16, pc.z + Math.sin(stirA) * 0.045 + 0.03);
      ladle.rotation.set(Math.sin(stirA) * 0.25, 0, -0.15 + Math.cos(stirA) * 0.2 - lift * 0.9);
      soup.rotation.y = -stirA * 0.5;
      const bu = (t * 1.3) % 1; bubble.scale.setScalar(Math.sin(bu * Math.PI) * (1 + (steamK - 1) * 0.6));
      steam.update(t, steamK);
      mCoal.color.setRGB(1, 0.42, 0.1).multiplyScalar(1.4 + Math.sin(t * 7) * 0.2 + Math.sin(t * 13) * 0.1);
      coals.scale.y = 0.5 + Math.sin(t * 5) * 0.04;
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 50, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.12], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]])); mo = 1.4; mw = 1.3;
      }
      placePose(body, st.get('place'));
      A.idle(t, 1, 0.8);
      F.blink(blink);
      F.eyes.scale.setScalar(1 + eyeWide * 0.2);
      F.lids.forEach((l) => (l.rotation.x = -0.6 - eyeWide * 0.4));
      mouth.set(mo, mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

// "Francotiradora Ojo-Fino" — tiradora de élite con poncho ghillie de hojas caricaturesco, boina granate,
// trenza pelirroja, un ojo entrecerrado de pura suficiencia y un rifle larguísimo con mira telescópica.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, PAL, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, starGeo, makeArm, mitten, legsAndBoots, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, clothTexture,
  fabricTex, smoothLathe, bootTex, laceTex, pouch, rivets,
} from './_comun.js';
import { bake, xf, merge, leafGeo, rng, openMouth, lashes, setLid, beret, woodTex, metalTex, sparkleGeo, SPIN, report } from './_comun2.js';

const GHILLIE = ['#4d6326', '#3a4c1c', '#6f8435', '#5a4f2a'];

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const camo = camoTexture(GHILLIE, 21);
  const mSuit = toon(0xffffff, { map: fabricTex('ghillieSuit', {
    camo: GHILLIE, seed: 21, tile: 3, tileY: 2, seamsU: [0.5], seamsV: [0.2], folds: 20,
    pockets: [{ u: 0.18, v: 0.55, w: 0.08, h: 0.16 }],
    extra: (g, z) => {
      g.fillStyle = '#d9c9a0'; g.fillRect(z * 0.27, z * 0.22, z * 0.09, z * 0.04);
      g.fillStyle = '#2a2418'; g.font = `bold ${z * 0.026}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('OJO-FINO', z * 0.315, z * 0.241, z * 0.085);
    },
  }) });
  const mSleeve = toon(0xffffff, { map: rep(camo, 0.6, 0.5) });
  const mPants = toon(0xffffff, { map: rep(camo, 0.5, 0.6) });
  const mLeafA = toon(0x5b7a24, { rimStrength: 0.35 });
  const mLeafB = toon(0x86a03a, { rimStrength: 0.35 });
  const mLeafC = toon(0x9a8248, { rimStrength: 0.3 });
  const mJute = toon(0xb09a62, { rimStrength: 0.2 });
  const mSkin = toon(PAL.skinLight, { rim: 0xffe0c8, rimStrength: 0.32 });
  const mBlush = toon(PAL.blush, { rimStrength: 0 });
  const mHair = toon(0xd2562a, { rim: 0xffb070, rimStrength: 0.45 });
  const mHairD = toon(0xa83a1c, { rimStrength: 0.3 });
  const mBrow = toon(0x9a3a1a);
  const mLash = toon(0x1a1220, { rimStrength: 0 });
  const mFreckle = toon(0xd08860, { rimStrength: 0 });
  const mBeret = toon(0xffffff, { map: rep(clothTexture('beretWool', '#7a1f2e', 'rgba(0,0,0,0.12)', 5), 2, 2) });
  const mBeretBand = toon(0x2a1a14);
  const mGold = toon(PAL.gold, { rimStrength: 0.6 });
  const mBoot = toon(0xffffff, { map: bootTex('sniper', '#3e3024') }); const mSole = toon(PAL.sole);
  const mLace = toon(0xffffff, { map: laceTex('sniper', '#2e221a', '#d8c8a0') });
  const mWeb = toon(0xffffff, { map: rep(clothTexture('webbing', '#7a6a3e', 'rgba(0,0,0,0.25)', 3), 6, 1) });
  const mBrass = toon(PAL.brass, { rimStrength: 0.5 });
  const mPouch = toon(0x5a6a2c); const mPouchD = toon(0x45521f);
  const mWood = toon(0xffffff, { map: rep(woodTex('rifle', '#a0602c', '#5a2f12'), 2, 1) });
  const mGunT = toon(0xffffff, { map: metalTex('sniperRcv', '#3f4658', { paint: (g, s) => {
    g.fillStyle = 'rgba(230,235,255,0.6)'; g.font = `bold ${s * 0.12}px Arial`; g.fillText('OF-338', s * 0.1, s * 0.6);
    g.fillStyle = '#0e0c12'; g.fillRect(s * 0.55, s * 0.35, s * 0.35, s * 0.2);
  } }), rim: 0xc8d8ff, rimStrength: 0.45 });
  const mGun = toon(0x3c4354, { rim: 0xc8d8ff, rimStrength: 0.45 });
  const mGunL = toon(0x848ea2, { rimStrength: 0.45 });
  const mDark = toon(0x14101a, { rimStrength: 0 });
  const mRubber = toon(0x26222a, { rimStrength: 0.2 });
  const mScope = toon(0x2c3040, { rim: 0xa8c8ff, rimStrength: 0.55 });
  const mTape = toon(0x6a7a3a);
  const mLens = glow(0x6fd8ff, 1.15);
  const mLensBack = toon(0x2a6a8a, { emissive: 0x0a2a3a, rimStrength: 0.8, rim: 0xbfefff });
  const mFlash = glow(0xffd36a, 3.2, { transparent: true, additive: true, depthWrite: false });
  const mFlashCore = glow(0xfff6d8, 4, { transparent: true, additive: true, depthWrite: false });
  const mGlint = glow(0xcff6ff, 4, { transparent: true, additive: true, depthWrite: false });
  const mSmoke = toon(0xe8e4dc, { transparent: true, opacity: 0.8, rimStrength: 0.1 });

  // ---------- Piernas ----------
  legsAndBoots(body, { legMat: mPants, bootMat: mBoot, soleMat: mSole, laceMat: mLace, hipY: 0.15, gap: 0.072, legR: 0.05, kneeMat: mRubber });

  // ---------- Torso (poncho ghillie) ----------
  const torso = grp(body, [0, 0.12, 0]);
  const prof = [[0, 0], [0.11, 0.0], [0.142, 0.04], [0.15, 0.1], [0.142, 0.165], [0.115, 0.22], [0.066, 0.258], [0, 0.266]];
  mesh(torso, smoothLathe(prof), mSuit, [0, 0, 0], [0, 0, 0], [1, 1, 1.05]);
  mesh(torso, torus(0.146, 0.02, 8, 32), mWeb, [0, 0.045, 0], [Math.PI / 2, 0, 0], [1, 1.05, 1]);
  const buckle = grp(torso, [0.152, 0.045, 0]);
  mesh(buckle, roundedBox(0.02, 0.05, 0.064, 0.01, 2), mBrass);
  mesh(buckle, roundedBox(0.01, 0.028, 0.04, 0.005, 1), mDark, [0.006, 0, 0]).userData.noOutline = true;
  // Bandolera de cartuchos (diagonal, lado cámara)
  mesh(torso, tube([[0.02, 0.26, 0.13], [0.13, 0.2, 0.1], [0.155, 0.11, 0.0], [0.13, 0.05, -0.1]], 0.016, 22, 6), mWeb);
  const shells = [];
  for (let i = 0; i < 6; i++) {
    const u = i / 5;
    shells.push(xf(cyl(0.008, 0.008, 0.04, 8), [0.06 + u * 0.1, 0.24 - u * 0.15, 0.125 - u * 0.12], [0.3, 0, 0.6 + u * 0.4]));
  }
  mesh(torso, merge(shells), mBrass).userData.outlineThickness = 0.004;
  pouch(torso, mPouch, mPouchD, [0.1, 0.04, 0.12], [0, -0.85, 0], 0.05, 0.055, 0.03, mBrass);
  pouch(torso, mPouch, mPouchD, [0.12, 0.04, -0.1], [0, 0.6, 0], 0.05, 0.055, 0.03, mBrass);
  // Hojas del ghillie: 3 tonos fusionados + hebras de yute
  const R0 = rng(4);
  const leaves = [[], [], []], jute = [];
  const radAt = (y) => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) { const a = prof[i - 1], b = prof[i]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1] || 1); } return 0.06; };
  const LG = leafGeo(0.075, 0.026, 6);
  for (let i = 0; i < 120; i++) {
    let th = R0() * Math.PI * 2;
    // menos hojas delante (para que se lean la bandolera y las manos)
    if (Math.cos(th) > 0.55 && R0() > 0.25) th += Math.PI * 0.6;
    const y = 0.11 + R0() * 0.16;
    const r = radAt(y) * 1.05 + 0.008;
    const x = Math.cos(th) * r, z = Math.sin(th) * r * 1.05;
    leaves[i % 3].push(xf(LG, [x, y - 0.02, z], [Math.sin(th) * (0.5 + R0() * 0.4), -th + Math.PI / 2 + (R0() - 0.5) * 0.8, -Math.cos(th) * (0.4 + R0() * 0.3) + Math.PI, 'YXZ'], 0.8 + R0() * 0.5));
  }
  for (let i = 0; i < 26; i++) {
    const th = Math.PI * (0.55 + R0() * 0.9) + (R0() > 0.5 ? 0 : Math.PI * 0.6), y = 0.13 + R0() * 0.12, r = radAt(y) + 0.006;
    const x = Math.cos(th) * r, z = Math.sin(th) * r * 1.05;
    jute.push(xf(capsule(0.0045, 0.07 + R0() * 0.05, 2, 4), [x * 1.04, y - 0.05, z * 1.04], [Math.sin(th) * 0.3, 0, -Math.cos(th) * 0.3]));
  }
  // chal de hojas sobre los hombros
  for (let i = 0; i < 46; i++) {
    let th = R0() * Math.PI * 2; if (Math.cos(th) > 0.7) th += Math.PI * 0.5;
    const rr = 0.1 + R0() * 0.05, y = 0.235 + R0() * 0.03;
    leaves[i % 3].push(xf(LG, [Math.cos(th) * rr, y, Math.sin(th) * rr * 1.15], [Math.sin(th) * 1.1, -th + Math.PI / 2 + (R0() - 0.5), -Math.cos(th) * 1.1 + Math.PI, 'YXZ'], 0.9 + R0() * 0.5));
  }
  // capucha ghillie caída a la espalda
  for (let i = 0; i < 30; i++) {
    const a = R0() * Math.PI * 2, rr = 0.06 + R0() * 0.05;
    leaves[i % 3].push(xf(LG, [-0.11 + Math.cos(a) * 0.03, 0.25 + Math.sin(a) * 0.03, Math.sin(a) * rr * 1.4], [R0() * 3, R0() * 3, R0() * 3], 0.9 + R0() * 0.4));
  }
  [mLeafA, mLeafB, mLeafC].forEach((m, i) => { mesh(torso, merge(leaves[i]), m).userData.outlineThickness = 0.005; });
  mesh(torso, merge(jute), mJute).userData.outlineThickness = 0.004;
  mesh(torso, lumpy(sph(0.08, 16, 12), 0.15, 30), mSuit, [-0.1, 0.24, 0], [0, 0, 0], [0.8, 0.6, 1.3]);

  // ---------- Cabeza ----------
  const neck = grp(torso, [0.01, 0.262, 0]);
  const head = grp(neck, [0, 0.175, 0]);
  const R = 0.195;
  mesh(head, sph(R, 32, 24), mSkin, [0, 0, 0], [0, 0, 0], [1, 0.97, 1.02]);
  const F = buildFace(head, mSkin, {
    R, eyeSize: 0.066, eyeGap: 0.08, eyeY: -0.06, eyeOut: 0.004, pupil: 0.8, iris: 0x2a6a3a,
    lidMat: mSkin, lid: 0.5,
    browMat: mBrow, browY: 0.24, browX: 0.4, browLen: 0.06, browThick: 0.013,
    noseR: 0.026, noseY: -0.22, blushMat: mBlush, blushY: -0.2,
    mouth: null,
  });
  lashes(F, mLash, { size: 0.066 });
  const mouth = openMouth(F, { x: -0.06, y: -0.42, w: 0.05, h: 0.03, roll: 0.25, bottomTeeth: false, open: 0.6 });
  bake(F.face, mFreckle, (g) => { for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) F.place(mesh(g, sph(0.006, 6, 5), mFreckle), sx * (0.36 + i * 0.06), -0.2 + (i % 2) * 0.05, -0.001).scale.set(1, 1, 0.3); }, { noOutline: true });
  // Pintura de camuflaje en la cara (dos rayas bajo el ojo del lado cámara)
  const mPaintF = toon(0x3c4a1e, { rimStrength: 0 });
  bake(F.face, mPaintF, (g) => { for (let i = 0; i < 2; i++) F.place(mesh(g, capsule(0.009, 0.05, 3, 8), mPaintF), 0.5, -0.12 - i * 0.07, -0.004, Math.PI / 2 + 0.2).scale.set(1, 1, 0.35); }, { noOutline: true });
  // Pelo: casquete, flequillo, mechones y trenza
  mesh(head, new THREE.SphereGeometry(R * 1.035, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.34), mHair, [0, 0, 0], [0, 0, 0.12]);
  mesh(head, new THREE.SphereGeometry(R * 1.04, 28, 16, -Math.PI * 0.72, Math.PI * 1.44, 0, Math.PI * 0.6), mHair, [-0.008, 0.0, 0], [0, 0, 0.3]);
  // flequillo en mechones que barren hacia el lado lejano
  for (const [z, y, a, s] of [[0.1, 0.105, 0.5, 0.95], [0.035, 0.125, 0.35, 1.05], [-0.035, 0.125, 0.25, 1], [-0.1, 0.1, 0.1, 0.9]]) {
    mesh(head, lumpy(sph(0.055, 14, 10), 0.06, 40), mHair, [R * 0.66, y, z], [a, 0, -0.95], [0.38 * s, 1.0 * s, 0.75 * s]);
  }
  // patillas largas que tapan el corte lateral del pelo
  for (const sz of [-1, 1]) mesh(head, lumpy(capsule(0.03, 0.12, 6, 10), 0.08, 50, sz + 2), mHair, [0.02, -0.02, sz * R * 0.9], [sz * 0.18, 0, 0.32], [0.9, 1, 0.55]);
  // mechón rebelde
  mesh(head, tube([[0.02, R * 0.98, 0.0], [0.05, R * 1.12, 0.03], [0.1, R * 1.12, 0.06], [0.11, R * 1.04, 0.07]], 0.012, 12, 6), mHair);
  const braid = grp(head, [-R * 0.85, -0.02, 0.0]);
  const braidSegs = [];
  for (let i = 0; i < 6; i++) {
    const b = mesh(braid, lumpy(sph(0.042 - i * 0.004, 12, 10), 0.08, 50, i), i % 2 ? mHairD : mHair, [-0.02 - i * 0.012, -0.03 - i * 0.045, 0.02 * Math.sin(i)], [0, 0, 0], [1, 1.15, 1]);
    braidSegs.push(b);
  }
  mesh(braid, torus(0.016, 0.006, 6, 12), toon(0x7a1f2e), [-0.09, -0.3, 0.0], [Math.PI / 2, 0, 0]).userData.noOutline = true;
  mesh(braid, lumpy(sph(0.026, 10, 8), 0.2, 60), mHair, [-0.095, -0.33, 0], [0, 0, 0], [1, 1.3, 1]);
  // Boina granate con insignia de retícula
  const B = beret(head, mBeret, mBeretBand, R * 0.92, [-0.015, R * 0.66, -0.01], [-0.3, 0, 0.2]);
  bake(B.g, mLeafB, (g) => { for (const [x, z, a] of [[-0.06, -0.1, 0.6], [-0.1, -0.05, 0.2], [-0.03, -0.14, 1.0]]) mesh(g, leafGeo(0.09, 0.028, 6), mLeafB, [x, 0.06, z], [a, 0, 0.5]); }, { outline: 0.005 });
  const badge = grp(B.g, [0.15, 0.02, 0.06], [0, Math.PI / 2 - 0.35, 0]);
  mesh(badge, cyl(0.03, 0.03, 0.008, 16), mGold, [0, 0, 0], [Math.PI / 2, 0, 0]);
  bake(badge, mBeretBand, (g) => { mesh(g, torus(0.018, 0.004, 6, 16), mBeretBand, [0, 0, 0.006]); mesh(g, roundedBox(0.046, 0.005, 0.004, 0.001, 1), mBeretBand, [0, 0, 0.007]); mesh(g, roundedBox(0.005, 0.046, 0.004, 0.001, 1), mBeretBand, [0, 0, 0.007]); }, { noOutline: true });

  // ---------- Rifle ----------
  const gunPivot = grp(torso, [0.1, 0.12, 0.09]);
  const gun = grp(gunPivot);
  // culata con carrillera y cantonera
  const stockShape = new THREE.Shape();
  stockShape.moveTo(-0.22, -0.035); stockShape.lineTo(-0.22, 0.045); stockShape.quadraticCurveTo(-0.16, 0.06, -0.06, 0.03);
  stockShape.lineTo(0.0, 0.025); stockShape.lineTo(0.0, -0.02); stockShape.quadraticCurveTo(-0.07, -0.02, -0.1, -0.06); stockShape.quadraticCurveTo(-0.16, -0.06, -0.22, -0.035);
  const stockGeo = new THREE.ExtrudeGeometry(stockShape, { depth: 0.042, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 8 });
  stockGeo.translate(0, 0, -0.021);
  mesh(gun, stockGeo, mWood);
  mesh(gun, roundedBox(0.02, 0.1, 0.055, 0.008, 1), mRubber, [-0.228, 0.005, 0]);
  mesh(gun, roundedBox(0.08, 0.022, 0.05, 0.01, 1), mTape, [-0.15, 0.052, 0], [0, 0, -0.1]).userData.outlineThickness = 0.005;
  // cajón de mecanismos, cerrojo, guardamonte, cargador
  mesh(gun, roundedBox(0.16, 0.05, 0.046, 0.012, 2), mGunT, [0.07, 0.02, 0]);
  const bolt = grp(gun, [0.03, 0.035, 0.025]);
  mesh(bolt, cyl(0.007, 0.007, 0.04, 8), mGunL, [0, 0, 0.015], [Math.PI / 2, 0, 0]);
  mesh(bolt, sph(0.013, 12, 10), mGunL, [0, -0.004, 0.038]);
  mesh(gun, torus(0.022, 0.005, 6, 14, Math.PI), mGun, [0.03, -0.012, 0], [0, 0, Math.PI]);
  mesh(gun, roundedBox(0.006, 0.022, 0.006, 0.002, 1), mDark, [0.032, -0.015, 0], [0, 0, 0.3]).userData.noOutline = true;
  mesh(gun, roundedBox(0.04, 0.05, 0.03, 0.008, 1), mGun, [0.085, -0.02, 0], [0, 0, 0.1]);
  // guardamanos de madera + bípode plegado
  mesh(gun, roundedBox(0.2, 0.04, 0.042, 0.015, 2), mWood, [0.24, 0.012, 0]);
  bake(gun, mGun, (g) => { for (const sz of [-1, 1]) mesh(g, capsule(0.006, 0.16, 3, 6), mGun, [0.27, -0.016, sz * 0.016], [0, 0, Math.PI / 2 - 0.08]); mesh(g, roundedBox(0.025, 0.016, 0.04, 0.006, 1), mGun, [0.335, -0.01, 0]); });
  // cañón larguísimo con freno de boca
  mesh(gun, cyl(0.011, 0.013, 0.36, 12), mGun, [0.5, 0.025, 0], [0, 0, Math.PI / 2]);
  mesh(gun, torus(0.013, 0.003, 4, 12), mGunL, [0.45, 0.025, 0], [0, Math.PI / 2, 0]).userData.noOutline = true;
  const brake = grp(gun, [0.7, 0.025, 0]);
  mesh(brake, roundedBox(0.06, 0.03, 0.032, 0.008, 1), mGun);
  bake(brake, mDark, (g) => { for (const x of [-0.015, 0.008]) mesh(g, roundedBox(0.012, 0.032, 0.034, 0.002, 1), mDark, [x, 0, 0]); mesh(g, cyl(0.008, 0.008, 0.004, 10), mDark, [0.031, 0, 0], [0, 0, Math.PI / 2]); }, { noOutline: true });
  // mira telescópica con lente que brilla
  const scope = grp(gun, [0.07, 0.075, 0]);
  mesh(scope, cyl(0.018, 0.018, 0.2, 16), mScope, [0, 0, 0], [0, 0, Math.PI / 2]);
  mesh(scope, lathe([[0.018, 0], [0.024, 0.02], [0.032, 0.04], [0.034, 0.075], [0.031, 0.078]], 18), mScope, [0.09, 0, 0], [0, 0, -Math.PI / 2]);
  mesh(scope, lathe([[0.018, 0], [0.024, 0.015], [0.026, 0.045], [0.024, 0.048]], 18), mScope, [-0.09, 0, 0], [0, 0, Math.PI / 2]);
  mesh(scope, cyl(0.03, 0.03, 0.004, 20), mLens, [0.168, 0, 0], [0, 0, Math.PI / 2]);
  mesh(scope, cyl(0.02, 0.02, 0.004, 16), mLensBack, [-0.139, 0, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  bake(scope, mScope, (g) => { mesh(g, cyl(0.012, 0.012, 0.022, 10), mScope, [0, 0.026, 0]); mesh(g, cyl(0.012, 0.012, 0.022, 10), mScope, [0, 0, 0.026], [Math.PI / 2, 0, 0]); });
  mesh(scope, cyl(0.0125, 0.0125, 0.006, 10), mGold, [0, 0.038, 0]).userData.noOutline = true;
  bake(scope, mGun, (g) => { for (const x of [-0.05, 0.05]) { mesh(g, torus(0.02, 0.005, 6, 16), mGun, [x, 0, 0], [0, Math.PI / 2, 0]); mesh(g, roundedBox(0.014, 0.04, 0.016, 0.004, 1), mGun, [x, -0.03, 0]); } });
  const cap = grp(scope, [0.172, 0.032, 0]);
  mesh(cap, cyl(0.032, 0.032, 0.006, 16), mRubber, [0, 0.0, 0], [0, 0, 0.4]);
  // correa portafusil
  mesh(gun, tube([[-0.2, -0.04, 0.03], [-0.1, -0.12, 0.04], [0.05, -0.11, 0.04], [0.2, -0.03, 0.03]], 0.008, 20, 4), mWeb).userData.outlineThickness = 0.005;
  rivets(gun, mGunL, [[0.12, 0.02, 0.025], [0.0, 0.02, 0.025]], 0.005);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.74, 0.025, 0); gun.add(muzzle);
  const flash = grp(gun, [0.76, 0.025, 0]);
  const fStar = mesh(flash, starGeo(0.14, 0.05, 7), mFlash, [0.03, 0, 0], [0, -Math.PI / 2 + 0.4, 0]);
  mesh(flash, sph(0.05, 12, 8), mFlashCore, [0.03, 0, 0], [0, 0, 0], [2, 1, 1]);
  for (const sz of [-1, 1]) mesh(flash, starGeo(0.06, 0.02, 5), mFlash, [-0.03, 0, sz * 0.03], [0, sz * 0.8, 0]);
  flash.visible = false;
  const glint = mesh(scope, sparkleGeo(0.09), mGlint, [0.175, 0, 0.0], [0, Math.PI / 2 - 0.5, 0]);
  glint.visible = false;
  const casing = mesh(gun, cyl(0.007, 0.007, 0.03, 8), mBrass, [0.05, 0.05, 0.03]); casing.visible = false; casing.userData.noOutline = true;
  const puffs = [];
  for (let i = 0; i < 3; i++) { const p = mesh(gun, lumpy(sph(0.035, 12, 8), 0.2, 60, i), mSmoke.clone()); p.userData.noOutline = true; p.visible = false; puffs.push(p); }

  // ---------- Manos y brazos ----------
  const handR = mitten(gun, mSkin, 0.046, 1, [0.0, -0.035, 0.045]);
  handR.rotation.set(0, 0, -0.3);
  const handL = mitten(gun, mSkin, 0.046, -1, [0.24, -0.02, -0.045]);
  const shR = new THREE.Object3D(); shR.position.set(0.01, 0.21, 0.122); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0.01, 0.21, -0.122); torso.add(shL);
  const mCuff = toon(0x3a4c1c);
  const armR = makeArm(body, shR, handR, mSleeve, mSkin, { r: 0.034, sleeve: 0.62, cuff: mCuff, cuffAt: 0.6, cuffR: 0.042 });
  const armL = makeArm(body, shL, handL, mSleeve, mSkin, { r: 0.034, sleeve: 0.62, cuff: mCuff, cuffAt: 0.6, cuffR: 0.042 });

  finish(root);
  report(root, 'francotirador');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.5, hurt: 0.3, place: 0.42 });
  const T0 = 0.16; // instante del disparo (el motor dispara la bala a los 0.18 s)
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.3 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: calma de francotiradora, respiración lenta, la trenza se balancea, mira que barre ---
      const br = Math.sin(t * 1.7);
      torso.scale.set(1 + br * 0.01, 1 + br * 0.022, 1 + br * 0.01);
      torso.rotation.set(Math.sin(t * 0.8) * 0.02, 0, -0.03 + br * 0.012);
      const sweep = Math.sin(t * 0.45);
      gunPivot.position.set(0.1, 0.12 + br * 0.004, 0.09);
      gunPivot.rotation.set(0.04, 0.12 + sweep * 0.05, 0.02 + Math.sin(t * 0.9) * 0.015);
      gun.position.set(0, 0, 0); gun.rotation.set(0, 0, 0);
      head.rotation.set(Math.sin(t * 0.7) * 0.03, -0.22 + sweep * 0.05, 0.08 + br * 0.015);
      braid.rotation.set(Math.sin(t * 1.4) * 0.12, 0, 0.1 + Math.sin(t * 1.7 + 1) * 0.06);
      braidSegs.forEach((b, i) => { b.position.z = 0.02 * Math.sin(i) + Math.sin(t * 2 + i * 0.6) * 0.004 * i; });
      B.g.position.set(-0.015, R * 0.66, -0.01); B.g.rotation.set(-0.3, 0, 0.2);
      cap.rotation.set(0, 0, 0);
      let blink = blinkAt(t, seed);
      // ojo del lado cámara entrecerrado (pícara), el otro abierto y con la ceja arriba
      let squint = 0.62 + Math.sin(t * 0.5) * 0.04, open2 = 0.12;
      let mouthO = 0.55, mouthW = 1;
      F.brows[0].rotation.z = F.brows[0].userData.baseRoll + 0.25; F.brows[0].position.y = F.brows[0].userData.baseY - 0.012;
      F.brows[1].rotation.z = F.brows[1].userData.baseRoll + 0.25; F.brows[1].position.y = F.brows[1].userData.baseY + 0.012;
      // destello periódico de la mira
      const gl = (t % 3.1) / 3.1;
      glint.visible = gl > 0.9;
      if (glint.visible) { const u = (gl - 0.9) / 0.1; glint.scale.setScalar(Math.sin(u * Math.PI) * 0.7 + 0.01); glint.rotation.z = u * 1.5; mGlint.opacity = 0.9; }
      flash.visible = false; casing.visible = false; puffs.forEach((p) => (p.visible = false));
      bolt.position.set(0.03, 0.035, 0.025); bolt.rotation.set(0, 0, 0);

      // --- disparo: puntería, BANG con culatazo enorme, la boina salta, cerrojo y vaina ---
      const s = st.get('shoot');
      if (s != null) {
        const aim = kf(s, [[0, 0], [0.12, 1], [T0, 1], [T0 + 0.02, 0], [0.5, 0]]);
        squint = Math.max(squint, 0.62 + aim * 0.3);
        gunPivot.rotation.y -= aim * 0.08;
        const kick = kf(s, [[0, 0], [T0 - 0.04, -0.04], [T0, -0.06], [T0 + 0.03, 0.55], [T0 + 0.12, 0.35], [0.36, -0.06], [0.44, 0.02], [0.5, 0]]);
        const back = kf(s, [[0, 0], [T0, 0.01], [T0 + 0.03, -0.12], [T0 + 0.15, -0.05], [0.5, 0]]);
        gunPivot.rotation.z += kick;
        gunPivot.position.x += back;
        const lean = kf(s, [[0, 0], [T0, -0.06], [T0 + 0.04, 0.3], [T0 + 0.15, 0.14], [0.42, -0.04], [0.5, 0]]);
        body.rotation.z += lean * 0.55; torso.rotation.z += lean * 0.4;
        body.position.x += kf(s, [[0, 0], [T0, 0], [T0 + 0.05, -0.05], [0.5, 0]]);
        const sq = kf(s, [[0, 1], [T0, 0.93], [T0 + 0.04, 1.08], [T0 + 0.14, 0.97], [0.5, 1]]);
        body.scale.set(2 - sq, sq, 2 - sq);
        head.rotation.z += kf(s, [[0, 0], [T0, 0], [T0 + 0.05, 0.25], [0.4, -0.04], [0.5, 0]]);
        B.g.position.y += kf(s, [[0, 0], [T0 + 0.02, 0], [T0 + 0.08, 0.1], [T0 + 0.2, -0.008], [T0 + 0.26, 0]]);
        B.g.rotation.z += kf(s, [[0, 0], [T0 + 0.02, 0], [T0 + 0.1, 0.5], [T0 + 0.22, -0.1], [0.5, 0]]);
        braid.rotation.z += kf(s, [[0, 0], [T0 + 0.02, 0], [T0 + 0.1, 0.8], [0.5, 0]]);
        cap.rotation.z = kf(s, [[0, 0], [T0 + 0.01, 0], [T0 + 0.05, 1.8], [T0 + 0.12, 1.3], [0.5, 0.2]]);
        if (s > T0 && s < T0 + 0.025) { squint = 1; open2 = 1; }
        else if (s >= T0 + 0.025) { open2 = kf(s, [[T0 + 0.025, 0], [0.32, 0], [0.4, 0.12]]); squint = kf(s, [[T0 + 0.025, 0.1], [0.3, 0.2], [0.45, 0.62]]); }
        mouthO = kf(s, [[0, 0.55], [T0, 0.2], [T0 + 0.04, 1.4], [0.36, 1.0], [0.5, 0.55]]);
        F.brows.forEach((b) => { b.position.y += kf(s, [[0, 0], [T0, -0.01], [T0 + 0.04, 0.03], [0.5, 0]]); });
        if (s > T0 && s < T0 + 0.1) {
          flash.visible = true;
          const u = (s - T0) / 0.1;
          flash.scale.setScalar(0.7 + u * 1.1); fStar.rotation.z = u;
          mFlash.opacity = 1 - u * 0.7; mFlashCore.opacity = 1 - u;
          // la mira destella con el fogonazo
          glint.visible = true; glint.scale.setScalar(1.6 * (1 - u) + 0.3); glint.rotation.z = u * 2; mGlint.opacity = 1;
        }
        if (s > T0) {
          const u = Math.min(1, (s - T0) / 0.34);
          puffs.forEach((p, i) => {
            p.visible = u < 1;
            p.position.set(0.76 + u * (0.08 + i * 0.05), 0.03 + u * (0.05 + i * 0.03), (i - 1) * 0.02 * u);
            p.scale.setScalar(0.6 + u * 1.8 + i * 0.2); p.material.opacity = 0.8 * (1 - u);
          });
        }
        // cerrojo: arriba-atrás-adelante-abajo y la vaina sale despedida
        const bu = kf(s, [[0, 0], [T0 + 0.1, 0], [T0 + 0.14, 1], [T0 + 0.24, 1], [T0 + 0.3, 0]]);
        const bb = kf(s, [[0, 0], [T0 + 0.14, 0], [T0 + 0.18, 1], [T0 + 0.22, 1], [T0 + 0.26, 0]]);
        bolt.rotation.x = -bu * 1.2; bolt.position.x = 0.03 - bb * 0.05;
        if (s > T0 + 0.18 && s < 0.5) {
          const u = (s - T0 - 0.18) / 0.16;
          casing.visible = true;
          casing.position.set(0.05 - u * 0.04, 0.05 + u * 0.12 - u * u * 0.18, 0.03 + u * 0.12);
          casing.rotation.set(u * 9, 0, u * 6);
        }
      }
      // --- herida ---
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.16], [0.3, 0]]);
        body.rotation.x += wobble(h, 40, 8) * 0.07;
        squint = Math.max(squint, kf(h, [[0, 0], [0.04, 1], [0.22, 1], [0.3, 0.62]]));
        open2 = Math.max(open2, kf(h, [[0, 0.3], [0.04, 1], [0.22, 1], [0.3, 0.12]]));
        mouthO = 1.2; mouthW = 1.3;
        B.g.position.y += kf(h, [[0, 0], [0.06, 0.05], [0.18, 0], [0.3, 0]]);
      }
      if (placePose(body, st.get('place'))) blink = Math.max(blink, st.get('place') < 0.15 ? 0.7 : 0);

      setLid(F, 0, Math.max(squint, blink));
      setLid(F, 1, Math.max(open2, blink));
      F.blink(blink * 0.6);
      mouth.set(mouthO, mouthW);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

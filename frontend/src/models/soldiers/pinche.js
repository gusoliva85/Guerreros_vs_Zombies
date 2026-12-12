// "Pinche Novato" — ayudante de cocina chiquito castigado a pelar papas: gorro de papel de diario,
// delantal que le queda enorme, pelapapas y un balde lleno de papas. `produce` (0.8 s): lanza la papa
// pelada al aire (sale en muzzle). `grow` (1.2 s): da un estirón y queda ascendido para siempre:
// más grande, con una cacerola por casco, bandolera de cubiertos, bigotito de pelusa y una bolsa de papas.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, makeArm, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, easeOutBack,
  fabricTex, smoothLathe, bootTex, laceTex, rivets, clothTexture,
} from './_comun.js';
import { bake, openMouth, SPIN, report, qp } from './_comun2.js';
import { bootsBaked, handBaked, puffs } from './_comun3.js';

function newsTex() {
  return paintedTexture('pincheNews', 256, (g, s) => {
    g.fillStyle = '#ece6d4'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#2a2622'; g.font = `bold ${s * 0.13}px Arial Black, Arial`; g.textAlign = 'center';
    g.fillText('¡ZOMBIS!', s * 0.5, s * 0.2, s * 0.9);
    g.fillStyle = 'rgba(40,36,30,0.55)';
    for (let c = 0; c < 3; c++) for (let l = 0; l < 14; l++) g.fillRect(s * (0.06 + c * 0.31), s * (0.3 + l * 0.048), s * (0.26 - ((l * 7 + c) % 5) * 0.02), s * 0.018);
    g.fillStyle = 'rgba(60,60,60,0.45)'; g.fillRect(s * 0.38, s * 0.33, s * 0.24, s * 0.2);
    g.fillStyle = 'rgba(150,120,60,0.25)'; g.beginPath(); g.arc(s * 0.75, s * 0.75, s * 0.09, 0, 7); g.fill();
  });
}
function potatoTex() {
  return paintedTexture('papa', 128, (g, s) => {
    g.fillStyle = '#c08a4a'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 300; i++) { g.fillStyle = i % 2 ? 'rgba(90,50,20,0.25)' : 'rgba(255,220,160,0.15)'; g.fillRect((i * 37.3) % s, (i * 71.9) % s, 3, 2); }
    g.fillStyle = 'rgba(70,40,15,0.75)';
    for (const [x, y] of [[0.2, 0.3], [0.6, 0.2], [0.75, 0.7], [0.35, 0.75], [0.9, 0.4]]) { g.beginPath(); g.arc(x * s, y * s, 4, 0, 7); g.fill(); }
  });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const sizer = grp(root);
  const body = grp(sizer);

  // ---------- Materiales ----------
  const camo = camoTexture(CAMO_OLIVE, 31);
  const mJacket = toon(0xffffff, { map: fabricTex('pincheTee', {
    base: '#6f7d38', seed: 31, folds: 16, seamsU: [0.5], seamsV: [0.12],
    extra: (g, z) => {
      g.fillStyle = 'rgba(120,90,40,0.45)'; g.beginPath(); g.arc(z * 0.12, z * 0.5, z * 0.02, 0, 7); g.fill();
      g.fillStyle = '#3d4524'; g.fillRect(z * 0.03, z * 0.28, z * 0.1, z * 0.045);
      g.fillStyle = '#f2e6c8'; g.font = `bold ${z * 0.026}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('PINCHE', z * 0.08, z * 0.303, z * 0.09);
    },
  }) });
  const mSleeve = toon(0x6f7d38);
  const mPants = toon(0xffffff, { map: rep(camo, 0.5, 0.6) });
  const mApron = toon(0xffffff, { map: paintedTexture('pincheApron', 256, (g, s) => {
    g.fillStyle = '#f1ece0'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 700; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.07)'; g.fillRect((i * 73.1) % s, (i * 41.7) % s, 3, 2); }
    // manchas de tierra de papa y una huella de mano
    g.fillStyle = 'rgba(150,100,50,0.5)';
    for (const [x, y, r] of [[0.3, 0.3, 0.05], [0.65, 0.55, 0.035], [0.45, 0.8, 0.03], [0.7, 0.2, 0.025], [0.2, 0.62, 0.02]]) { g.beginPath(); g.arc(x * s, y * s, r * s, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(120,80,40,0.45)'; g.beginPath(); g.ellipse(s * 0.58, s * 0.38, s * 0.05, s * 0.06, 0.3, 0, 7); g.fill();
    for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(s * (0.53 + k * 0.035), s * 0.29, s * 0.012, s * 0.03, 0.2, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(90,100,60,0.6)'; g.lineWidth = 3; g.setLineDash([7, 5]); g.strokeRect(s * 0.05, s * 0.05, s * 0.9, s * 0.9);
    g.strokeRect(s * 0.3, s * 0.52, s * 0.4, s * 0.22);
  }) , rimStrength: 0.2 });
  const mApronTie = toon(0xd8d0bc);
  const mSkin = toon(0xf3c09a, { rim: 0xffe0c8, rimStrength: 0.32 });
  const mBlush = toon(PAL.blush, { rimStrength: 0 });
  const mHair = toon(0xc0642a, { rim: 0xffb070, rimStrength: 0.35 });
  const mFreckle = toon(0xc0703a, { rimStrength: 0 });
  const mBoot = toon(0xffffff, { map: bootTex('pinche', '#4a3328') }); const mSole = toon(PAL.sole);
  const mLace = toon(0xffffff, { map: laceTex('pinche', '#3e2a20', '#e0d0a8') });
  const mNews = toon(0xffffff, { map: newsTex(), side: THREE.DoubleSide, rimStrength: 0.2 });
  const mPotato = toon(0xffffff, { map: potatoTex() });
  const mPeeled = toon(0xf4e3a8, { rim: 0xffffff, rimStrength: 0.4 });
  const mPeel = toon(0xb07a3e, { side: THREE.DoubleSide });
  const mSteel = toon(0xb8c2d0, { rim: 0xffffff, rimStrength: 0.55 }); const mSteelD = toon(0x5a6476);
  const mBucket = toon(0x8a96a8, { rim: 0xffffff, rimStrength: 0.4 });
  const mWood = toon(0x9a5a2a);
  const mRed = toon(0xd8322a);
  const mSack = toon(0xffffff, { map: paintedTexture('pincheSack', 128, (g, s) => {
    g.fillStyle = '#c9b07a'; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(90,70,40,0.35)'; g.lineWidth = 1;
    for (let i = 0; i < s; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, s); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(s, i); g.stroke(); }
    g.fillStyle = '#3d4524'; g.font = `bold ${s * 0.2}px Arial Black, Arial`; g.textAlign = 'center'; g.fillText('PAPAS', s * 0.5, s * 0.58, s * 0.85);
  }) });
  const mBrass = toon(PAL.brass, { rimStrength: 0.5 });

  // ---------- Piernas (cortitas) ----------
  bootsBaked(body, { legMat: mPants, bootMat: mBoot, soleMat: mSole, laceMat: mLace, hipY: 0.13, gap: 0.068, legR: 0.048, bootScale: 0.88 });

  // ---------- Torso ----------
  const torso = grp(body, [0, 0.1, 0]);
  const prof = [[0, 0], [0.1, 0.0], [0.128, 0.03], [0.136, 0.09], [0.128, 0.15], [0.104, 0.2], [0.06, 0.232], [0, 0.24]];
  mesh(torso, smoothLathe(prof), mJacket, [0, 0, 0], [0, 0, 0], [1, 1, 1.05]);
  // delantal enorme (le llega casi a los tobillos)
  const apron = grp(torso);
  mesh(apron, lumpy(lathe([[0.175, -0.1], [0.158, -0.04], [0.145, 0.03], [0.142, 0.1], [0.135, 0.15]], 14, Math.PI / 2 - 0.8, 1.6), 0.025, 40), mApron, [0, 0, 0], [0, 0, 0], [1, 1, 1.08]);
  mesh(apron, roundedBox(0.012, 0.075, 0.12, 0.006, 2), mApron, [0.128, 0.19, 0], [0, 0, 0.18]);
  mesh(torso, torus(0.137, 0.01, 6, 28), mApronTie, [0, 0.12, 0], [Math.PI / 2, 0, 0], [1, 1.05, 1]).userData.outlineThickness = 0.005;
  const bow = grp(torso, [-0.145, 0.12, 0], [0, Math.PI / 2, 0]);
  bake(bow, mApronTie, (g) => { for (const sx of [-1, 1]) mesh(g, torus(0.024, 0.008, 6, 12), mApronTie, [sx * 0.025, 0, 0], [0, 0, 0], [1.2, 0.8, 1]); mesh(g, sph(0.012, 8, 6), mApronTie); }, { outline: 0.005 });
  // cuello de chaqueta
  mesh(torso, cyl(0.075, 0.085, 0.03, 18), mJacket, [0.005, 0.235, 0]);

  // ---------- Cabeza (cabezón) ----------
  const neck = grp(torso, [0.01, 0.235, 0]);
  const head = grp(neck, [0, 0.17, 0]);
  const R = 0.19;
  mesh(head, sph(R, 32, 24), mSkin, [0, 0, 0], [0, 0, 0], [1, 0.97, 1.03]);
  const F = buildFace(head, mSkin, {
    R, eyeSize: 0.056, eyeGap: 0.07, eyeY: 0.06, pupil: 0.85, iris: 0x2a6a2a,
    browMat: mHair, browY: 0.44, browX: 0.38, browTilt: 0.28, browLen: 0.048, browThick: 0.013,
    noseR: 0.032, noseY: -0.14, blushMat: mBlush, blushY: -0.18, earR: 0.058, mouth: null, nostrils: false,
  });
  const M = openMouth(F, { y: -0.38, w: 0.05, h: 0.038, bottomTeeth: false });
  // diente separado: tapa el centro de los dientes superiores con una rendija oscura
  mesh(M.inner, roundedBox(M.w * 0.14, M.h * 0.5, M.w * 0.45, M.w * 0.03, 1), toon(0x5a1820, { rimStrength: 0 }), [0, M.h * 0.6, M.w * 0.34]).userData.noOutline = true;
  // pecas
  bake(F.face, mFreckle, (g) => {
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) {
      const f = mesh(g, sph(0.006, 6, 5), mFreckle); F.place(f, sx * (0.36 + i * 0.06), -0.12 + (i % 2) * 0.04, -0.001); f.scale.set(1, 1, 0.3);
    }
  }, { noOutline: true });
  // flequillo pelirrojo asomando y remolino
  bake(head, mHair, (g) => {
    // casquete de pelo (nuca y laterales) + flequillo en mechones
    mesh(g, lumpy(new THREE.SphereGeometry(R * 1.035, 24, 12, Math.PI * 0.7, Math.PI * 1.6, 0, Math.PI * 0.42), 0.04, 30), mHair, [-0.01, 0.01, 0], [0, 0, 0.2]);
    for (let i = 0; i < 5; i++) mesh(g, new THREE.ConeGeometry(0.035, 0.09, 6), mHair, [0.135 - Math.abs(i - 2) * 0.02, 0.1 - Math.abs(i - 2) * 0.01, (i - 2) * 0.045], [(i - 2) * 0.25, 0, -2.2 + Math.abs(i - 2) * 0.1], [1, 1, 0.6]);
    for (const sz of [-1, 1]) mesh(g, new THREE.ConeGeometry(0.03, 0.08, 6), mHair, [-0.02, -0.03, sz * 0.18], [sz * 0.3, 0, 2.9], [1, 1, 0.5]);
  }, { outline: 0.008 });
  const cowlick = mesh(head, tube([[-0.02, 0.17, 0.02], [-0.03, 0.25, 0.03], [0.0, 0.3, 0.02], [0.03, 0.28, 0.02]], 0.012, 12, 6), mHair);

  // Gorro de papel de diario (tienda de campaña doblada)
  const paperHat = grp(head, [-0.02, R * 0.74, 0], [0, 0, -0.08]);
  const sh = new THREE.Shape();
  sh.moveTo(-0.19, 0); sh.lineTo(0.19, 0); sh.quadraticCurveTo(0.06, 0.08, 0.012, 0.21); sh.lineTo(-0.012, 0.21); sh.quadraticCurveTo(-0.06, 0.08, -0.19, 0);
  const hatGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 1 });
  hatGeo.translate(0, 0, -0.08);
  // estrechar hacia la cresta (forma de barquito de papel)
  { const p = hatGeo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, p.getZ(i) * Math.max(0.08, 1 - y * 4.2)); } hatGeo.computeVertexNormals(); }
  // la extrusión usa UV en unidades de la forma ⇒ repetición propia
  const mNewsHat = toon(0xffffff, { map: rep(newsTex(), 2.4, 2.4), side: THREE.DoubleSide, rimStrength: 0.2 });
  mNewsHat.map.offset.set(0.5, 0.02);
  mesh(paperHat, hatGeo, mNewsHat, [0, 0, 0], [0, Math.PI / 2, 0]);
  mesh(paperHat, roundedBox(0.17, 0.035, 0.4, 0.01, 2), mNews, [0, 0.018, 0]);

  // ---------- Equipo de ascenso (oculto hasta grow) ----------
  const promo = grp(body); promo.visible = false;
  const potHelmet = grp(head, [-0.02, R * 0.72, 0], [0, 0, -0.14]); potHelmet.visible = false;
  mesh(potHelmet, lathe([[0.175, -0.01], [0.185, 0.0], [0.178, 0.1], [0.165, 0.125], [0.0, 0.13]], 28), mSteel, [0, 0, 0], [0, 0, 0], [1, 1, 1.02]);
  mesh(potHelmet, torus(0.182, 0.012, 6, 28), mSteelD, [0, 0.0, 0], [Math.PI / 2, 0, 0]).userData.outlineThickness = 0.005;
  mesh(potHelmet, capsule(0.018, 0.14, 4, 10), mWood, [-0.25, 0.04, 0], [0, 0, Math.PI / 2 - 0.25]);
  rivets(potHelmet, mSteelD, [[-0.178, 0.05, 0.018], [-0.178, 0.05, -0.018]], 0.007);
  mesh(potHelmet, cyl(0.025, 0.025, 0.02, 12), mSteelD, [0, 0.14, 0]);
  const stache = grp(F.face); F.place(stache, 0, -0.27, -0.005);
  bake(stache, mHair, (g) => { for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) mesh(g, sph(0.014, 8, 6), mHair, [sx * (0.012 + k * 0.02), -k * 0.006, 0], [0, 0, 0], [1.2, 0.7, 0.5]); }, { outline: 0.004 });
  stache.visible = false;
  // bandolera de cubiertos
  const band = grp(torso); band.visible = false;
  mesh(band, tube([[0.12, 0.02, -0.1], [0.14, 0.12, 0.0], [0.1, 0.22, 0.1], [-0.02, 0.24, 0.12], [-0.12, 0.12, 0.08], [-0.12, 0.02, -0.06]], 0.014, 24, 5), mApronTie);
  bake(band, mSteel, (g) => {
    const sp = (p, r) => { const q = grp(g, p, r); mesh(q, cyl(0.006, 0.006, 0.09, 6), mSteel); mesh(q, sph(0.018, 10, 8), mSteel, [0, 0.055, 0], [0, 0, 0], [1, 1.3, 0.4]); };
    sp([0.13, 0.08, -0.05], [0.3, 1.6, 0.3]); sp([0.14, 0.13, 0.02], [0.3, 1.6, 0.2]);
    const fk = grp(g, [0.12, 0.18, 0.07], [0.3, 1.6, 0.1]); mesh(fk, cyl(0.006, 0.006, 0.09, 6), mSteel); for (let k = 0; k < 3; k++) mesh(fk, cyl(0.003, 0.003, 0.03, 4), mSteel, [0, 0.055, (k - 1) * 0.008]);
  }, { outline: 0.005 });
  // bolsa de papas (reemplaza al balde)
  const sack = grp(promo, [-0.04, 0, 0.27], [0, 0.4, 0]);
  mesh(sack, lumpy(lathe([[0, 0], [0.1, 0.0], [0.13, 0.06], [0.13, 0.16], [0.1, 0.22], [0.05, 0.26], [0.07, 0.3], [0.0, 0.3]], 18), 0.05, 20), mSack);
  mesh(sack, torus(0.05, 0.012, 6, 14), mApronTie, [0, 0.255, 0], [Math.PI / 2, 0, 0]).userData.outlineThickness = 0.004;
  bake(sack, mPotato, (g) => { for (const [x, z] of [[0.02, 0.05], [-0.04, 0.0]]) mesh(g, lumpy(sph(0.04, 12, 10), 0.1, 30), mPotato, [x, 0.3, z], [0, 0, 0], [1.2, 0.85, 1]); });

  // ---------- Balde de papas (estado inicial) ----------
  const bucket = grp(body, [-0.02, 0, 0.25]);
  mesh(bucket, lathe([[0, 0], [0.075, 0], [0.09, 0.13], [0.096, 0.135], [0.09, 0.135], [0.084, 0.012], [0, 0.012]], 22), mBucket);
  mesh(bucket, torus(0.09, 0.006, 6, 22), mSteelD, [0, 0.13, 0], [Math.PI / 2, 0, 0]).userData.noOutline = true;
  mesh(bucket, torus(0.09, 0.005, 4, 18, Math.PI), mSteelD, [0, 0.13, 0], [0, 0.3, 0]).userData.outlineThickness = 0.004;
  bake(bucket, mPotato, (g) => { for (const [x, z, y] of [[0.03, 0.02, 0.13], [-0.03, -0.03, 0.13], [-0.02, 0.04, 0.14], [0.03, -0.04, 0.12], [0.0, 0.0, 0.17]]) mesh(g, lumpy(sph(0.038, 12, 10), 0.1, 30, x * 50), mPotato, [x, y, z], [x * 9, z * 9, 0], [1.2, 0.85, 1]); });
  const peels = mesh(body, tube([[0.05, 0.005, 0.1], [0.1, 0.01, 0.16], [0.16, 0.005, 0.12], [0.18, 0.008, 0.2], [0.13, 0.004, 0.24]], 0.012, 20, 4), mPeel, [0, 0, 0], [0, 0, 0], [1, 0.4, 1]);
  peels.userData.outlineThickness = 0.004;

  // ---------- Papa y pelapapas ----------
  const handL = handBaked(body, mSkin, 0.045, -1);
  const potato = grp(handL, [0.035, 0.04, 0.02]);
  const potM = mesh(potato, lumpy(sph(0.05, 16, 12), 0.08, 25, 3), mPotato, [0, 0, 0], [0, 0, 0], [1.25, 0.9, 1]);
  const potPeeled = mesh(potato, lumpy(sph(0.049, 16, 12), 0.06, 25, 3), mPeeled, [0, 0, 0], [0, 0, 0], [1.24, 0.9, 1]);
  potPeeled.visible = false;
  const curl = mesh(potato, tube([[0.02, 0.02, 0.04], [0.04, -0.03, 0.05], [0.02, -0.07, 0.04], [0.05, -0.1, 0.02], [0.03, -0.13, 0.03]], 0.008, 16, 4), mPeel, [0, 0, 0], [0, 0, 0], [1, 1, 1.6]);
  curl.userData.outlineThickness = 0.003;
  const handR = handBaked(body, mSkin, 0.045, 1);
  const peeler = grp(handR, [0.02, 0.0, 0]);
  mesh(peeler, capsule(0.013, 0.07, 4, 8), mWood, [0, -0.01, 0], [0, 0, 0.2]);
  mesh(peeler, torus(0.022, 0.005, 4, 12), mSteel, [0.02, 0.07, 0], [0, 0, 0.2], [0.8, 1.3, 1]).userData.outlineThickness = 0.004;
  mesh(peeler, roundedBox(0.008, 0.04, 0.012, 0.003, 1), mSteel, [0.02, 0.07, 0], [0, 0, 0.2]).userData.noOutline = true;
  // papa voladora (produce) y vapor de esfuerzo
  const flyPot = mesh(body, lumpy(sph(0.05, 16, 12), 0.06, 25, 3), mPeeled, [0, 0, 0], [0, 0, 0], [1.25, 0.9, 1]);
  flyPot.visible = false;
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.22, 0.92, 0.08); body.add(muzzle);
  const sweat = puffs(head, [-0.05, 0.18, 0.05], 3, { r: 0.025, up: 0.15, speed: 0.9, alpha: 0.5 });

  // ---------- Brazos ----------
  const shR = new THREE.Object3D(); shR.position.set(0.0, 0.19, 0.12); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0.0, 0.19, -0.12); torso.add(shL);
  const mCuff = toon(0xd8d0bc);
  const armR = makeArm(body, shR, handR, mSleeve, mSkin, { r: 0.032, sleeve: 0.5, cuff: mCuff, cuffAt: 0.5, cuffR: 0.04 });
  const armL = makeArm(body, shL, handL, mSleeve, mSkin, { r: 0.032, sleeve: 0.5, cuff: mCuff, cuffAt: 0.5, cuffR: 0.04 });

  finish(root, 0.011);
  report(root, 'pinche');

  // ---------- Animación ----------
  const st = actions({ produce: 0.8, hurt: 0.3, place: 0.42, grow: 1.2 });
  let grown = !!qp('grown'), growT = grown ? 1 : 0;
  const applyGrown = (on) => {
    paperHat.visible = !on; potHelmet.visible = on; promo.visible = on; band.visible = on; stache.visible = on;
    bucket.visible = !on; cowlick.visible = !on;
  };
  applyGrown(grown);
  const V = new THREE.Vector3();
  return {
    root, muzzle,
    get grown() { return grown; },
    play(a) {
      if (a === 'grow') { if (grown) return 0; grown = true; return st.play('grow'); }
      return st.play(a);
    },
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.45 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: pela con muchísima concentración, lengua afuera, saltitos de entusiasmo ---
      const peel = (t * 1.6) % 1;
      const stroke = Math.sin(peel * Math.PI * 2);
      const hop = Math.max(0, Math.sin(t * 2.2)) ** 6;
      body.position.y += hop * 0.03;
      torso.rotation.set(Math.sin(t * 1.1) * 0.03, 0.15, -0.08 + Math.sin(t * 2.2) * 0.02);
      head.rotation.set(Math.sin(t * 0.9) * 0.04, -0.4, -0.12 + Math.sin(t * 3.2) * 0.02);
      handL.position.set(0.2, 0.3, 0.02); handL.rotation.set(0.2, 0, 0.3);
      handR.position.set(0.22 + stroke * 0.02, 0.33 - stroke * 0.035, 0.1); handR.rotation.set(-0.6, 0.3, -0.5 + stroke * 0.3);
      potato.rotation.set(0, t * 0.6, 0);
      curl.scale.set(1, 0.6 + peel * 0.7, 1.6);
      curl.visible = true; potM.visible = true; potPeeled.visible = false; flyPot.visible = false;
      let blink = blinkAt(t, seed), open = 0.35 + hop * 0.6, wide = 1, eyeS = 1;
      M.tongue.position.set(M.w * 0.35, -M.h * 0.3, M.w * 0.5);
      M.tongue.scale.set(1.25, 0.5, 0.55);
      paperHat.rotation.set(0.14, 0, -0.08 + hop * 0.15);
      let sweatK = 0;

      // --- produce: muestra la papa pelada y la lanza al aire (sale en muzzle) ---
      const p = st.get('produce');
      if (p != null) {
        const lift = kf(p, [[0, 0], [0.2, -0.6], [0.42, 1], [0.6, 0.6], [0.8, 0]]);
        potM.visible = p < 0.15; potPeeled.visible = p >= 0.15 && p < 0.42; curl.visible = p < 0.15;
        handL.position.y += lift * 0.12; handL.position.x += lift * 0.02;
        handL.rotation.z += lift * 0.8;
        handR.position.set(0.12, 0.42 + kf(p, [[0, 0], [0.3, 0.06], [0.55, 0.18], [0.8, 0]]), 0.16);
        handR.rotation.set(-0.4, 0, kf(p, [[0, 0], [0.3, 0.6], [0.55, 1.2], [0.8, 0]]));
        const sq = kf(p, [[0, 1], [0.25, 0.86], [0.42, 1.14], [0.55, 0.96], [0.68, 1.02], [0.8, 1]]);
        body.scale.set(2 - sq, sq, 2 - sq);
        body.position.y += kf(p, [[0, 0], [0.38, 0], [0.46, 0.07], [0.58, 0], [0.8, 0]]);
        head.rotation.z += kf(p, [[0, 0], [0.3, -0.1], [0.5, 0.45], [0.8, 0.1]]);
        if (p >= 0.42) {
          flyPot.visible = true;
          const u = (p - 0.42) / 0.38;
          handL.getWorldPosition(V); body.worldToLocal(V);
          const s = new THREE.Vector3(V.x, V.y, V.z);
          flyPot.position.set(s.x + (muzzle.position.x - s.x) * u, s.y + (muzzle.position.y - s.y) * u + Math.sin(u * Math.PI) * 0.22, s.z + (muzzle.position.z - s.z) * u);
          flyPot.rotation.set(u * 9, u * 4, u * 7);
          flyPot.visible = u < 0.98;
        }
        eyeS = kf(p, [[0, 1], [0.4, 1], [0.5, 1.3], [0.8, 1.1]]);
        open = kf(p, [[0, 0.4], [0.25, 0.1], [0.45, 1.1], [0.8, 0.9]]);
        M.tongue.position.set(M.w * 0.12, -M.h * 0.62, M.w * 0.06);
      }

      // --- grow: estirón, el gorro de papel sale volando y aparece el equipo de cabo ---
      const gr = st.get('grow');
      if (gr != null) {
        growT = kf(gr, [[0, 0], [0.35, 0], [0.6, 1]]);
        const sq = kf(gr, [[0, 1], [0.3, 0.7], [0.45, 1.35], [0.6, 0.9], [0.75, 1.06], [0.9, 0.98], [1.2, 1]]);
        body.scale.set(2 - sq, sq, 2 - sq);
        body.position.y += kf(gr, [[0, 0], [0.35, 0], [0.48, 0.18], [0.62, 0], [1.2, 0]]);
        body.rotation.y += kf(gr, [[0, 0], [0.35, 0], [0.62, Math.PI * 2], [1.2, Math.PI * 2]]);
        applyGrown(gr > 0.48);
        if (gr <= 0.48) { paperHat.rotation.z += kf(gr, [[0, 0], [0.35, 0], [0.48, -1.2]]); paperHat.position.y = R * 0.74 + kf(gr, [[0, 0], [0.35, 0], [0.48, 0.3]]); }
        else { paperHat.position.y = R * 0.74; potHelmet.scale.setScalar(easeOutBack(Math.min(1, (gr - 0.48) / 0.3))); }
        eyeS = kf(gr, [[0, 1], [0.3, 0.6], [0.5, 1.4], [1.2, 1]]);
        open = kf(gr, [[0, 0.3], [0.3, 0.1], [0.5, 1.2], [1.2, 0.6]]);
        sweatK = kf(gr, [[0, 0], [0.2, 1], [0.5, 0]]);
      } else potHelmet.scale.setScalar(1);
      const size = 1 + 0.17 * growT;
      sizer.scale.setScalar(size);
      if (grown && gr == null) { open = Math.max(open, 0.5); }
      sweat.update(t, sweatK);

      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.18], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]]));
        paperHat.position.y = R * 0.74 + kf(h, [[0, 0], [0.06, 0.05], [0.3, 0]]);
        open = 1; wide = 1.2;
      }
      if (placePose(body, st.get('place'))) blink = Math.max(blink, st.get('place') < 0.15 ? 0.7 : 0);
      F.eyes.scale.setScalar(eyeS);
      F.blink(blink);
      M.set(open, wide);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

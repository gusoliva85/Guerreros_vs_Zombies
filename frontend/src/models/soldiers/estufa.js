// "Estufa de Campaña" — estufa panzona de hierro fundido convertida en soldado: cuatro patas torneadas
// con botitas de combate, aros de latón, ojos y cejas de hierro sobre la panza, la puerta del hogar como
// boca enrejada con brasas que brillan, chimenea que humea al ritmo de su respiración, una pava esmaltada
// encima y un par de medias secándose en un alambre. Sin disparo: `shoot` = "bufido" de calor (la puerta
// se abre de golpe y escupe una llamarada); `muzzle` está en la boca del hogar.
import {
  THREE, toon, glow, roundedBox, capsule, paintedTexture, PAL,
  mesh, grp, sph, cyl, lathe, tube, torus, lumpy, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, rivets,
} from './_comun.js';
import { SPIN, report, rng } from './_comun2.js';
import { flames, embers, puffs } from './_comun3.js';
import { bake } from './_artico.js';

function ironTex() {
  return paintedTexture('arcStoveIron', 256, (g, s) => {
    const gr = g.createLinearGradient(0, 0, s, 0);
    for (let i = 0; i <= 8; i++) gr.addColorStop(i / 8, i % 2 ? '#4a4450' : '#3a3540');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    const r = rng(4);
    for (let i = 0; i < 1200; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)'; g.fillRect(r() * s, r() * s, 2, 2); }
    // óxido y hollín
    g.filter = 'blur(5px)';
    for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(150,70,30,0.3)'; g.beginPath(); g.arc(r() * s, s * (0.6 + r() * 0.4), 8 + r() * 14, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(10,8,10,0.35)'; g.fillRect(0, 0, s, s * 0.12);
    g.filter = 'none';
    // rótulo fundido
    g.fillStyle = 'rgba(200,190,170,0.55)'; g.font = `bold ${s * 0.07}px Arial Black, Arial`; g.textAlign = 'center';
    g.fillText('MOD. ESTUFITA', s * 0.62, s * 0.86, s * 0.3);
    g.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(i * s / 16 + 8, s * 0.06, 3, 0, 7); g.fill(); }
  });
}
function sockTex() {
  return paintedTexture('arcSock', 64, (g, s) => {
    g.fillStyle = '#c8322e'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#f4efe4'; for (let i = 0; i < 4; i++) g.fillRect(0, i * 16 + 4, s, 6);
    g.fillStyle = 'rgba(0,0,0,0.15)'; for (let i = 0; i < 8; i++) g.fillRect(i * 8, 0, 2, s);
  });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const mIron = toon(0xffffff, { map: ironTex(), rim: 0xffb070, rimStrength: 0.4 });
  const mIronD = toon(0x26222a, { rim: 0xff9a50, rimStrength: 0.35 });
  const mBrass = toon(PAL.brass, { rim: 0xfff0c0, rimStrength: 0.6 });
  const mBoot = toon(0x4a3328); const mSole = toon(PAL.sole);
  const mKettle = toon(0x2f6aa8, { rim: 0xd0e8ff, rimStrength: 0.55 });
  const mEnamel = toon(0xf4f2ee, { rimStrength: 0.4 });
  const mFire = glow(0xff7a1a, 1.8);
  const mFireHot = glow(0xffd060, 2.4);
  const mHeat = glow(0xff8a3a, 0.9, { transparent: true, opacity: 0.22, depthWrite: false, additive: true });
  const mPuddle = toon(0x8ab8d8, { rimStrength: 0, transparent: true, opacity: 0.75 });
  const mSock = toon(0xffffff, { map: sockTex() });
  const mWire = toon(0x7a828e);
  const mWhite = toon(0xf0ece4);
  const mWood = toon(0x9a5a2a);

  // ---------- Patas con botitas ----------
  const legs = [];
  for (const [x, z] of [[0.11, 0.11], [0.11, -0.11], [-0.11, 0.11], [-0.11, -0.11]]) {
    const piv = grp(body, [x, 0.15, z]);
    mesh(piv, tube([[0, 0.02, 0], [x * 0.3, -0.03, z * 0.3], [x * 0.35, -0.07, z * 0.35]], 0.028, 10, 8), mIronD);
    legs.push(piv);
  }
  const bootsG = grp(body);
  bake(bootsG, mBoot, (t) => { for (const [x, z] of [[0.11, 0.11], [0.11, -0.11], [-0.11, 0.11], [-0.11, -0.11]]) { mesh(t, roundedBox(0.09, 0.05, 0.06, 0.022, 2), mBoot, [x * 1.35 + 0.02, 0.035, z * 1.35]); mesh(t, cyl(0.03, 0.03, 0.04, 12), mBoot, [x * 1.35, 0.07, z * 1.35]); } });
  bake(bootsG, mSole, (t) => { for (const [x, z] of [[0.11, 0.11], [0.11, -0.11], [-0.11, 0.11], [-0.11, -0.11]]) mesh(t, roundedBox(0.1, 0.016, 0.066, 0.007, 1), mSole, [x * 1.35 + 0.022, 0.008, z * 1.35]); }, { outline: 0.006 });

  // ---------- Panza ----------
  const stove = grp(body, [0, 0.14, 0]);
  stove.scale.setScalar(1.08);
  const belly = grp(stove);
  mesh(belly, lathe([[0, -0.02], [0.13, -0.02], [0.17, 0.03], [0.2, 0.12], [0.205, 0.2], [0.185, 0.28], [0.15, 0.33], [0.155, 0.35], [0, 0.35]], 28), mIron);
  bake(belly, mBrass, (t) => {
    mesh(t, torus(0.2, 0.012, 6, 36), mBrass, [0, 0.12, 0], [Math.PI / 2, 0, 0]);
    mesh(t, torus(0.165, 0.012, 6, 36), mBrass, [0, 0.315, 0], [Math.PI / 2, 0, 0]);
    rivets(t, mBrass, Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return [Math.cos(a) * 0.17, 0.035, Math.sin(a) * 0.17]; }), 0.008);
  }, { outline: 0.005 });
  // tapa superior + anillo
  const lid = grp(belly, [0, 0.35, 0]);
  mesh(lid, cyl(0.17, 0.165, 0.03, 28), mIronD, [0, 0.012, 0]);
  mesh(lid, cyl(0.06, 0.06, 0.012, 18), mIron, [0.06, 0.032, 0.05]);
  // pava esmaltada
  const kettle = grp(lid, [0.05, 0.03, 0.05]);
  mesh(kettle, lathe([[0, 0], [0.07, 0.0], [0.08, 0.035], [0.065, 0.08], [0.03, 0.1], [0, 0.1]], 20), mKettle);
  mesh(kettle, tube([[0.06, 0.04, 0], [0.1, 0.07, 0], [0.12, 0.1, 0]], 0.012, 8, 6), mKettle);
  mesh(kettle, torus(0.045, 0.007, 6, 16, Math.PI), mIronD, [0, 0.1, 0], [0, Math.PI / 2, 0]);
  const kLid = mesh(kettle, sph(0.03, 12, 8), mEnamel, [0, 0.1, 0], [0, 0, 0], [1, 0.5, 1]);
  const kSteam = puffs(kettle, [0.125, 0.11, 0], 2, { r: 0.02, up: 0.12, drift: 0.05, speed: 0.8, alpha: 0.6 });

  // chimenea (sale de atrás) con codo y sombrerete
  const chim = grp(belly, [-0.1, 0.35, -0.02]);
  mesh(chim, cyl(0.045, 0.045, 0.3, 16), mIronD, [0, 0.15, 0]);
  bake(chim, mIron, (t) => { mesh(t, torus(0.048, 0.008, 6, 18), mIron, [0, 0.1, 0], [Math.PI / 2, 0, 0]); mesh(t, torus(0.048, 0.008, 6, 18), mIron, [0, 0.22, 0], [Math.PI / 2, 0, 0]); }, { noOutline: true });
  const cap = grp(chim, [0, 0.31, 0]);
  mesh(cap, new THREE.ConeGeometry(0.08, 0.05, 16), mIronD, [0, 0.05, 0]);
  bake(cap, mIronD, (t) => { for (const a of [0, 2.1, 4.2]) mesh(t, cyl(0.004, 0.004, 0.04, 4), mIronD, [Math.cos(a) * 0.04, 0.015, Math.sin(a) * 0.04]); }, { noOutline: true });
  const smoke = puffs(chim, [0, 0.34, 0], 4, { r: 0.05, up: 0.35, drift: -0.08, speed: 0.45, alpha: 0.6, color: 0xb8b4b8, bright: 0.85 });
  // alambre con medias secándose
  mesh(chim, tube([[0, 0.25, 0.04], [0.06, 0.23, 0.12], [0.12, 0.25, 0.2]], 0.003, 10, 4), mWire).userData.noOutline = true;
  const socks = grp(chim, [0.06, 0.23, 0.12]);
  bake(socks, mSock, (t) => {
    mesh(t, roundedBox(0.034, 0.08, 0.012, 0.01, 2), mSock, [0, -0.04, -0.03]);
    mesh(t, roundedBox(0.05, 0.03, 0.014, 0.012, 2), mSock, [0.012, -0.085, -0.03]);
    mesh(t, roundedBox(0.034, 0.07, 0.012, 0.01, 2), mSock, [0.0, -0.035, 0.03], [0, 0, 0.15]);
    mesh(t, roundedBox(0.05, 0.03, 0.014, 0.012, 2), mSock, [0.016, -0.075, 0.03], [0, 0, 0.15]);
  }, { outline: 0.005 });
  bake(socks, mWood, (t) => { mesh(t, roundedBox(0.008, 0.022, 0.01, 0.003, 1), mWood, [0, 0.0, -0.03]); mesh(t, roundedBox(0.008, 0.022, 0.01, 0.003, 1), mWood, [0, 0.0, 0.03]); }, { noOutline: true });

  // ---------- Cara ----------
  const faceG = grp(belly, [0, 0.2, 0]);
  const F = buildFace(faceG, mIron, {
    R: 0.2, eyeSize: 0.058, eyeGap: 0.07, eyeY: 0.28, eyeOut: 0.006, pupil: 0.85, iris: 0x3a1a0a, white: 0xfff4e0,
    browMat: mIronD, browY: 0.56, browX: 0.32, browLen: 0.07, browThick: 0.02, browTilt: 0.2,
    noseR: 0, ears: false, mouth: null, blushMat: toon(0xff6a3a, { emissive: 0x6a1a00, rimStrength: 0 }), blushY: 0.02, blushSize: 1.1,
  });
  // puerta del hogar (boca enrejada)
  const mouthG = grp(belly, [0.195, 0.1, 0], [0, 0, -0.1]);
  mesh(mouthG, roundedBox(0.045, 0.13, 0.21, 0.04, 3), mIronD);
  const glowIn = mesh(mouthG, roundedBox(0.02, 0.1, 0.18, 0.035, 2), mFire, [0.022, 0, 0]);
  const hot = mesh(mouthG, roundedBox(0.01, 0.05, 0.12, 0.02, 1), mFireHot, [0.034, -0.015, 0]);
  const door = grp(mouthG, [0.04, 0, 0.105]); // bisagra del lado cámara
  const doorM = grp(door, [0, 0, -0.105]);
  doorM.scale.set(1, 1.25, 1.22);
  bake(doorM, mBrass, (t) => {
    mesh(t, torus(0.05, 0.007, 6, 20), mBrass, [0.0, 0, 0], [0, Math.PI / 2, 0], [1, 0.95, 1.65]);
    for (let i = -2; i <= 2; i++) mesh(t, cyl(0.005, 0.005, 0.085, 6), mBrass, [0.002, 0, i * 0.026]);
    mesh(t, sph(0.012, 8, 6), mBrass, [0.012, 0, -0.07]);
  }, { outline: 0.004 });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.06, 0, 0); mouthG.add(muzzle);
  const fl = flames(mouthG, [0.03, -0.03, 0], { n: 4, r: 0.035, h: 0.3, w: 0.1, seed: 1, cores: 2 });
  fl.g.rotation.z = -1.35;
  const emb = embers(mouthG, [0.03, 0.02, 0], 4, { up: 0.3, spread: 0.06 });
  // calor: charco derretido y halo
  const puddle = mesh(body, lumpy(sph(0.3, 24, 6), 0.1, 16), mPuddle, [0.02, 0.002, 0], [0, 0, 0], [1, 0.02, 0.9]); puddle.userData.noOutline = true;
  const halo = mesh(body, torus(0.27, 0.03, 6, 40), mHeat, [0.02, 0.01, 0], [Math.PI / 2, 0, 0]); halo.userData.noOutline = true;

  finish(root);
  report(root, 'estufa');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.6, hurt: 0.3, place: 0.42 });
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.35 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: "chuf-chuf" de locomotora: la panza se infla, la chimenea echa humo, patea con las botitas ---
      const chuf = Math.pow(Math.abs(Math.sin(t * 2.4)), 3);
      belly.scale.set(1 + chuf * 0.04, 1 - chuf * 0.025, 1 + chuf * 0.04);
      stove.position.set(0, 0.14 + chuf * 0.008, 0);
      stove.rotation.set(Math.sin(t * 1.2) * 0.03, 0, Math.sin(t * 2.4) * 0.02);
      legs.forEach((l, i) => { l.rotation.set(0, 0, i < 2 ? Math.max(0, Math.sin(t * 4.8 + i * Math.PI)) * 0.08 : 0); });
      bootsG.position.set(0, 0, 0); bootsG.rotation.set(0, 0, 0);
      cap.rotation.set(chuf * 0.05, 0, chuf * 0.1);
      cap.position.y = 0.31 + chuf * 0.015;
      kLid.position.y = 0.1 + Math.max(0, Math.sin(t * 17)) * 0.006;
      socks.rotation.set(Math.sin(t * 2.3) * 0.15, 0, Math.sin(t * 1.7) * 0.08);
      door.rotation.y = 0.1 + Math.abs(Math.sin(t * 2.4)) * 0.18;
      let fireK = 0, smokeK = 0.7 + chuf * 0.6, glowK = 1 + chuf * 0.3 + Math.sin(t * 11) * 0.08, blink = blinkAt(t, seed), eyeS = 1;
      F.brows.forEach((b, i) => { b.rotation.z = b.userData.baseRoll + (i ? -1 : 1) * Math.sin(t * 2.4) * 0.05; b.position.y = b.userData.baseY; });

      // --- bufido de calor: inspira, se infla, la puerta se abre de golpe y escupe fuego ---
      const s = st.get('shoot');
      if (s != null) {
        const inflate = kf(s, [[0, 0], [0.15, 1], [0.2, -0.6], [0.32, 0.2], [0.45, -0.05], [0.6, 0]]);
        belly.scale.set(1 + inflate * 0.12, 1 + inflate * 0.08, 1 + inflate * 0.12);
        stove.rotation.z += kf(s, [[0, 0], [0.15, 0.1], [0.22, -0.16], [0.4, 0.03], [0.6, 0]]);
        door.rotation.y = kf(s, [[0, 0.1], [0.15, 0], [0.2, 2.2], [0.45, 1.6], [0.6, 0.2]]);
        fireK = kf(s, [[0, 0], [0.18, 0], [0.22, 1.6], [0.4, 1.1], [0.6, 0]]);
        smokeK = 1 + kf(s, [[0, 0], [0.2, 0], [0.26, 2], [0.6, 0.5]]);
        glowK = 1 + kf(s, [[0, 0], [0.18, 0], [0.22, 1.5], [0.6, 0]]);
        cap.position.y += kf(s, [[0, 0], [0.2, 0], [0.26, 0.07], [0.36, 0], [0.6, 0]]);
        kLid.position.y += kf(s, [[0, 0], [0.2, 0], [0.26, 0.05], [0.34, 0], [0.6, 0]]);
        F.brows.forEach((b, i) => { b.rotation.z += (i ? 1 : -1) * kf(s, [[0, 0], [0.15, 0.35], [0.5, 0.35], [0.6, 0]]); b.position.y -= kf(s, [[0, 0], [0.15, 0.012], [0.6, 0]]); });
        blink = s > 0.15 && s < 0.3 ? 0.6 : blink;
      }
      const h = st.get('hurt');
      if (h != null) {
        stove.position.x += wobble(h, 60, 9) * 0.025;
        stove.rotation.z += kf(h, [[0, 0], [0.05, 0.12], [0.3, 0]]);
        lid.position.y = 0.35 + kf(h, [[0, 0], [0.05, 0.04], [0.15, 0], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]]));
        door.rotation.y = 0.6; glowK = 1.6;
      } else lid.position.y = 0.35;
      if (placePose(body, st.get('place'))) eyeS = 1.2;
      mFire.color.setRGB(1, 0.48, 0.1).multiplyScalar(1.5 * glowK);
      mFireHot.color.setRGB(1, 0.82, 0.38).multiplyScalar(2.0 * glowK);
      hot.scale.set(1, 0.9 + Math.sin(t * 13) * 0.15, 1);
      glowIn.scale.y = 1 + Math.sin(t * 9) * 0.04;
      mHeat.opacity = 0.16 + chuf * 0.08 + (glowK - 1) * 0.15;
      halo.scale.setScalar(1 + Math.sin(t * 2) * 0.04);
      fl.update(t, fireK);
      emb.update(t, 0.6 + fireK * 0.6);
      smoke.update(t, smokeK);
      kSteam.update(t, 1);
      F.blink(blink);
      F.eyes.scale.setScalar(eyeS);
    },
  };
}

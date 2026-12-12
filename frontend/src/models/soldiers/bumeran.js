// "Bumeranero" — soldado de sombrero de ala ancha con un lado abrochado y corchos colgando, nariz quemada
// por el sol y un bumerán táctico. `shoot` = carga detrás de la cabeza y lo lanza; el bumerán de la mano
// desaparece ~1.5 s y vuelve con un "¡zas!" de atrapada.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, makeArm, mitten, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, clothTexture,
  fabricTex, smoothLathe, bootTex, laceTex, pouch, rivets, humanoid,
} from './_comun.js';

function boomerangGeo() {
  const s = new THREE.Shape();
  s.moveTo(-0.17, 0.02);
  s.quadraticCurveTo(-0.08, 0.06, 0.0, 0.05);
  s.quadraticCurveTo(0.08, 0.06, 0.17, 0.02);
  s.quadraticCurveTo(0.19, -0.01, 0.16, -0.03);
  s.quadraticCurveTo(0.06, -0.0, 0.0, -0.02);
  s.quadraticCurveTo(-0.06, -0.0, -0.16, -0.03);
  s.quadraticCurveTo(-0.19, -0.01, -0.17, 0.02);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 10 });
  g.translate(0, 0, -0.006);
  // pliegue en V
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) - Math.abs(x) * 0.45); }
  g.computeVertexNormals();
  return g;
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const camo = camoTexture(['#b8a06a', '#8f7a48', '#d2c08a', '#6e5c34'], 23);
  const mShirt = toon(0xffffff, { map: fabricTex('bumShirt', {
    base: '#c8b07a', seed: 23, folds: 18, seamsU: [0.5], seamsV: [0.08],
    pockets: [{ u: 0.18, v: 0.62, w: 0.08, h: 0.15 }, { u: 0.32, v: 0.62, w: 0.08, h: 0.15 }],
    extra: (g, z) => { g.fillStyle = '#2a2418'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(z * 0.25, z * (0.25 + i * 0.15), 5, 0, 7); g.fill(); } },
  }) });
  const mSleeve = toon(0xffffff, { map: rep(clothTexture('bumSleeve', '#c8b07a', 'rgba(0,0,0,0.14)', 3), 1, 1) });
  const mPants = toon(0xffffff, { map: rep(camo, 0.5, 0.6) });
  const mSkin = toon(0xe8a070, { rim: 0xffd8b0, rimStrength: 0.32 });
  const mSun = toon(0xf07a6a, { rimStrength: 0.3 });
  const mHat = toon(0xffffff, { map: rep(clothTexture('bumHat2', '#7e5e3a', 'rgba(60,40,20,0.25)', 5), 2, 1), side: THREE.DoubleSide });
  const mBand = toon(0x5a3a22); const mCork = toon(0xd8b070); const mString = toon(0x3a2a1a);
  const mHair = toon(0xb8602a, { rimStrength: 0.4 });
  const mBoot = toon(0xffffff, { map: bootTex('bum', '#6a4a2a') }); const mSole = toon(PAL.sole);
  const mLace = toon(0xffffff, { map: laceTex('bum', '#4a3020', '#e8d8b0') });
  const mWeb = toon(0xffffff, { map: rep(clothTexture('webbing', '#7a6a3e', 'rgba(0,0,0,0.25)', 3), 6, 1) });
  const mPouch = toon(0x8f7a48); const mPouchD = toon(0x6e5c34);
  const mBrass = toon(PAL.brass, { rimStrength: 0.5 });
  const mScarf = toon(0x2a7ab8);
  const boomTex = paintedTexture('boomTac', 256, (g, z) => {
    g.fillStyle = '#3a4048'; g.fillRect(0, 0, z, z);
    g.fillStyle = '#ff8a24'; g.fillRect(0, 0, z * 0.14, z); g.fillRect(z * 0.86, 0, z * 0.14, z);
    g.fillStyle = '#1a1220';
    for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(z * (0.02 + i * 0.03), 0); g.lineTo(z * (0.04 + i * 0.03), 0); g.lineTo(z * (0.0 + i * 0.03), z); g.lineTo(z * (-0.02 + i * 0.03), z); g.fill(); }
    g.fillStyle = '#e8eef4'; g.font = `bold ${z * 0.12}px Arial Black, Arial`; g.textAlign = 'center'; g.fillText('VUELVE', z / 2, z * 0.58);
  });
  const mBoom = toon(0xffffff, { map: boomTex, rim: 0xffc890, rimStrength: 0.45 });
  boomTex.repeat.set(1 / 0.4, 1 / 0.15); boomTex.offset.set(0.5, 0.35);
  const mTape = toon(0x9a9aa0, { rimStrength: 0.2 });

  // ---------- Cuerpo ----------
  const H = humanoid(body, {
    legMat: mPants, bootMat: mBoot, soleMat: mSole, laceMat: mLace, hipY: 0.16, gap: 0.08, legR: 0.056,
    torsoY: 0.13, torsoMat: mShirt, profile: [[0, 0], [0.11, 0], [0.148, 0.04], [0.158, 0.11], [0.155, 0.18], [0.125, 0.24], [0.075, 0.272], [0, 0.282]],
    R: 0.19, skinMat: mSkin, headY: 0.17,
    face: {
      eyeSize: 0.054, eyeGap: 0.072, eyeY: 0.05, iris: 0x2a5a8a, lidMat: mSkin, lid: 0.44, lidTilt: -0.15,
      browMat: mHair, browY: 0.32, browX: 0.37, browTilt: -0.25, browLen: 0.06, browThick: 0.018,
      noseR: 0.042, noseY: -0.12, noseMat: mSun, blushMat: toon(0xf08a7a, { rimStrength: 0 }),
      mouth: 'grin', mouthY: -0.42, mouthW: 0.065, mouthH: 0.7,
    },
    shoulder: [0.0, 0.222, 0.15],
  });
  const { torso, chest, head, F } = H;
  // Cinturón, cantimplora, cartuchera
  mesh(torso, torus(0.15, 0.02, 8, 32), mWeb, [0, 0.04, 0], [Math.PI / 2, 0, 0], [1, 1.05, 1]);
  const bk = grp(torso, [0.155, 0.04, 0]);
  mesh(bk, roundedBox(0.02, 0.05, 0.065, 0.01, 2), mBrass);
  pouch(torso, mPouch, mPouchD, [0.08, 0.03, 0.135], [0, -0.9, 0], 0.05, 0.05, 0.03, mBrass);
  const cant = mesh(torso, capsule(0.038, 0.035, 8, 16), toon(0x6a7a8a, { rimStrength: 0.5 }), [-0.07, 0.02, -0.14], [0.2, 0, 0]);
  mesh(cant, cyl(0.016, 0.018, 0.025, 10), mBand, [0, 0.06, 0]).userData.noOutline = true;
  // Pañuelo al cuello
  mesh(chest, lumpy(torus(0.085, 0.022, 8, 20), 0.1, 50), mScarf, [0.02, 0.265, 0], [Math.PI / 2, 0, 0]);
  mesh(chest, new THREE.ConeGeometry(0.035, 0.07, 4), mScarf, [0.1, 0.24, 0.02], [0, 0, Math.PI - 0.5], [1, 1, 0.5]);
  // Bumerán de repuesto a la espalda
  const spare = mesh(chest, boomerangGeo(), mBoom, [-0.16, 0.16, 0], [0, Math.PI / 2, 0.9]);
  spare.scale.setScalar(0.8);

  // ---------- Cabeza: pelo, patillas, sombrero de ala ancha con corchos ----------
  const R = H.R;
  mesh(head, new THREE.SphereGeometry(R * 1.03, 28, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), mHair, [-0.01, 0.0, 0], [0, 0, 0.15]);
  for (const sz of [-1, 1]) mesh(head, capsule(0.024, 0.05, 4, 8), mHair, [0.0, -0.04, sz * R * 0.94], [0, 0, 0.1]);
  const hat = grp(head, [-0.01, R * 0.55, 0], [0, 0, -0.08]);
  mesh(hat, smoothLathe([[0.0, 0.17], [0.09, 0.165], [0.15, 0.14], [0.17, 0.08], [0.185, 0.0], [0.2, -0.01]], 16, 32), mHat);
  mesh(hat, torus(0.16, 0.018, 8, 32), mBand, [0, 0.045, 0], [Math.PI / 2, 0, 0], [1, 1, 1]);
  // ala: lathe aplanado; el lado derecho (+Z, cámara) se abrocha hacia arriba
  const brimGeo = smoothLathe([[0.19, 0.0], [0.27, -0.015], [0.33, -0.035], [0.345, -0.03]], 10, 40);
  const pb = brimGeo.attributes.position;
  for (let i = 0; i < pb.count; i++) { const z = pb.getZ(i), x = pb.getX(i), r = Math.hypot(x, z); if (z < -0.1) pb.setY(i, pb.getY(i) + Math.pow((-z - 0.1) / 0.25, 1.6) * 0.2 * Math.min(1, (r - 0.18) / 0.15)); }
  brimGeo.computeVertexNormals();
  mesh(hat, brimGeo, mHat);
  const badge = grp(hat, [0.0, 0.1, -0.245], [0, Math.PI, 0]);
  mesh(badge, cyl(0.035, 0.035, 0.012, 18), mBrass, [0, 0, 0], [Math.PI / 2, 0, 0]);
  mesh(badge, cyl(0.022, 0.022, 0.014, 6), toon(0x7a5a2a), [0, 0, 0.002], [Math.PI / 2, 0, 0]).userData.noOutline = true;
  // corchos colgando del ala
  const corks = [];
  for (const a of [-1.25, -1.75, 2.3, -2.6, 3.05]) {
    const piv = grp(hat, [Math.cos(a) * 0.32, -0.03, -Math.sin(a) * 0.32]);
    mesh(piv, cyl(0.002, 0.002, 0.07, 4), mString, [0, -0.035, 0]).userData.noOutline = true;
    mesh(piv, cyl(0.012, 0.015, 0.035, 10), mCork, [0, -0.08, 0]).userData.outlineThickness = 0.005;
    corks.push(piv);
  }
  // barbilla con barba incipiente rojiza
  const chin = F.place(mesh(F.face, sph(0.05, 14, 10), mHair), 0, -0.68, -0.035);
  chin.scale.set(1.2, 0.5, 0.4);

  // ---------- Bumerán en mano, brazos ----------
  const handR = mitten(body, mSkin, 0.048, 1);
  const handL = mitten(body, mSkin, 0.048, -1);
  const boom = grp(handR, [0.02, 0.02, 0]); boom.scale.setScalar(1.35);
  const boomMesh = mesh(boom, boomerangGeo(), mBoom, [0.0, 0.0, 0], [0, 0, 0]);
  mesh(boom, cyl(0.022, 0.022, 0.03, 12), mTape, [0.0, 0.03, 0], [Math.PI / 2, 0, 0]).userData.outlineThickness = 0.004;
  const armR = makeArm(body, H.shR, handR, mSleeve, mSkin, { r: 0.04, sleeve: 0.45, sleeveR: 1.22, cuff: toon(0xa8925c), cuffAt: 0.45, cuffR: 0.05 });
  const armL = makeArm(body, H.shL, handL, mSleeve, mSkin, { r: 0.04, sleeve: 0.45, sleeveR: 1.22, cuff: toon(0xa8925c), cuffAt: 0.45, cuffR: 0.05 });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.05, 0.05, 0); handR.add(muzzle);
  const swish = mesh(body, torus(0.2, 0.012, 4, 24, Math.PI * 0.8), glow(0xffffff, 1.2, { transparent: true, opacity: 0.6, depthWrite: false }));
  swish.visible = false;

  finish(root);

  // ---------- Animación ----------
  const st = actions({ shoot: 0.45, hurt: 0.3, place: 0.42 });
  const play0 = st.play;
  let away = 0; // tiempo hasta que vuelve el bumerán
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const pRest = V(0.16, 0.36, 0.17), pBack = V(-0.08, 0.66, 0.16), pThrow = V(0.34, 0.5, 0.08), pHip = V(0.04, 0.2, -0.19);
  return {
    root, muzzle,
    play(a) { if (a === 'shoot') away = 1.5 + 0.2; return play0(a); },
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.4, 0); body.scale.set(1, 1, 1);
      // --- idle: relajado, se pasa el bumerán de vuelta en vuelta; mano en la cadera ---
      const sw = Math.sin(t * 1.7);
      torso.rotation.set(sw * 0.04, 0, -0.04);
      head.rotation.set(sw * 0.05, -0.32, 0.06 + Math.sin(t * 0.8) * 0.04);
      handR.position.copy(pRest).add(V(0, Math.abs(Math.sin(t * 2.2)) * 0.05, 0));
      handL.position.copy(pHip);
      handR.rotation.set(0, 0, 0);
      boom.rotation.set(0.25, -0.3, -0.6 + ((t * 2.2) % (Math.PI * 2) < Math.PI ? Math.sin(t * 2.2) * 1.5 : 0));
      corks.forEach((c, i) => { c.rotation.x = Math.sin(t * 3 + i) * 0.25; c.rotation.z = Math.sin(t * 2.6 + i * 2) * 0.25; });
      let blink = blinkAt(t, seed);
      swish.visible = false;
      away = Math.max(0, away - dt);

      const s = st.get('shoot');
      if (s != null) {
        const wind = kf(s, [[0, 0], [0.12, 1], [0.15, 1], [0.2, 0]]);
        const thr = kf(s, [[0, 0], [0.13, 0], [0.19, 1], [0.3, 0.8], [0.45, 0]]);
        handR.position.copy(pRest).lerp(pBack, wind).lerp(pThrow, thr);
        torso.rotation.y = -0.5 * wind + 0.45 * thr;
        torso.rotation.z += -0.1 * wind + 0.1 * thr;
        body.position.x += 0.05 * thr - 0.03 * wind;
        head.rotation.z += 0.08 * wind;
        boom.rotation.z = -s * 30 * (wind + thr);
        if (s > 0.15 && s < 0.26) {
          swish.visible = true;
          swish.position.set(0.15, 0.55, 0.12); swish.rotation.set(Math.PI / 2 - 0.3, 0, -0.8 - (s - 0.15) * 10);
        }
        corks.forEach((c, i) => { c.rotation.x += wobble(s, 30, 6) * 0.6; });
      }
      // el bumerán desaparece mientras vuela y vuelve con atrapada
      boom.visible = !(away > 0.2 && (s == null || s > 0.18));
      if (away > 0 && away <= 0.2) {
        const u = 1 - away / 0.2;
        handR.position.y += Math.sin(u * Math.PI) * 0.05; boom.scale.setScalar(1.35 * (0.6 + u * 0.4));
        blink = Math.max(blink, u < 0.5 ? 0.6 : 0);
      } else boom.scale.setScalar(1.35);
      if (away > 0.2 && (s == null)) { head.rotation.y = -0.1 + Math.sin(t * 3) * 0.1; }
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.15], [0.3, 0]]);
        hat.position.y = R * 0.55 + kf(h, [[0, 0], [0.06, 0.05], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]]));
      } else hat.position.y = R * 0.55;
      placePose(body, st.get('place'));
      F.blink(blink);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

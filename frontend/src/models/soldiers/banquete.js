// "Banquete Real" — cocinero real regordete de bigote engominado, gorro de chef con coronita, delantal de
// camuflaje con el escudo de la Guardia, detrás de una mesita con un pavo asado, uvas y una copa.
// `produce` (~1.2 s) = tapa el pavo con la campana de plata y la levanta con un "¡voilà!": el festín sale en `muzzle`.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, tube, torus, makeArm, lumpy, rep, starGeo,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, fabricTex,
} from './_comun.js';
import { report, openMouth, sparkleGeo } from './_comun2.js';
import { handBaked, puffs } from './_comun3.js';
import { medMats, guard, bake, drawCrest, HER } from './_medieval.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const M = medMats('banquete', { hair: 0x3a2214, skin: 0xf2b48a, sleeve: '#f0ebe0' });
  const mApron = toon(0xffffff, { map: fabricTex('m8apron', { size: 256, camo: CAMO_OLIVE, seed: 12, tile: 4, tileY: 2, folds: 8, extra: (g, s) => drawCrest(g, s * 0.25, s * 0.5, s * 0.14) }) });
  const mJacket = toon(0xd6cfc0, { rimStrength: 0.2 });
  const mHat = toon(0xe2ddd2, { rimStrength: 0.2 });
  const mTurkey = toon(0xc0702a, { rim: 0xffd08a, rimStrength: 0.45 });
  const mTurkeyD = toon(0x8a4a1a);
  const mBone = toon(0xf4ecd8);
  const mPlate = toon(0xb8c2d2, { rim: 0xffffff, rimStrength: 0.5 });
  const mCloth = toon(0xffffff, { map: rep(paintedTexture('m8tablecloth', 64, (g, s) => {
    g.fillStyle = '#c8302c'; g.fillRect(0, 0, s, s); g.fillStyle = 'rgba(240,192,64,0.9)';
    for (let i = 0; i < 4; i++) { g.fillRect(i * s / 4, 0, 4, s); g.fillRect(0, i * s / 4, s, 4); }
  }, { repeat: true }), 3, 1) });
  const mGrape = toon(0x7a3a9a, { rim: 0xffc8ff, rimStrength: 0.5 });
  const mSpark = glow(0xffe890, 2.6, { transparent: true, depthWrite: false });
  const mNose = toon(0xe8705e, { rimStrength: 0.45 });

  // ---------- Cocinero ----------
  const cook = grp(body, [-0.13, 0, -0.02]);
  const B = guard(cook, M, {
    girth: 1.2, torsoMat: mJacket, skirt: false, R: 0.18,
    prof: [[0, -0.03], [0.16, -0.03], [0.2, 0.03], [0.215, 0.11], [0.2, 0.19], [0.16, 0.25], [0.1, 0.285], [0, 0.295]],
    face: { eyeSize: 0.05, eyeY: 0.12, lid: 0.4, lidTilt: -0.1, browMat: M.brow, browY: 0.42, browX: 0.38, browTilt: 0.25, browLen: 0.06, browThick: 0.02, noseR: 0.055, noseY: -0.06, noseMat: mNose, blushMat: M.blush, blushSize: 1.3 },
  });
  const { torso, chest, head, F, R } = B;
  // delantal camuflado con escudo
  mesh(chest, lathe([[0.17, -0.07], [0.215, 0.0], [0.232, 0.11], [0.222, 0.19]], 14, Math.PI / 2 - 1.0, 2.0), mApron, [0, 0, 0], [0, 0, 0], [1.2, 1, 1.26]);
  bake(chest, M.gold, (q) => { for (const y of [0.13, 0.2]) for (const z of [-0.04, 0.04]) mesh(q, sph(0.012, 8, 6), M.gold, [0.27, y, z]); }, { outline: 0.004 });
  const mouth = openMouth(F, { y: -0.4, w: 0.05, h: 0.035, open: 0.5, bottomTeeth: false });
  // bigote engominado con puntas rizadas
  const stache = grp(F.face); F.place(stache, 0, -0.24, 0.005);
  bake(stache, M.hair, (q) => {
    mesh(q, lumpy(sph(0.045, 14, 10), 0.08, 50), M.hair, [0, 0, 0], [0, 0, 0], [1.6, 0.6, 0.8]);
    for (const s of [-1, 1]) mesh(q, tube([[s * 0.05, 0, 0], [s * 0.1, 0.0, -0.01], [s * 0.13, 0.03, -0.02], [s * 0.115, 0.05, -0.02]], 0.012, 12, 6), M.hair);
  });
  // gorro de chef alto con coronita
  const hat = grp(head, [-0.01, R * 0.7, 0], [0, 0, -0.08]);
  mesh(hat, cyl(R * 0.82, R * 0.78, 0.07, 22), M.gold, [0, 0.02, 0]);
  bake(hat, M.gold, (q) => { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; mesh(q, new THREE.ConeGeometry(0.022, 0.05, 4), M.gold, [Math.cos(a) * R * 0.8, 0.075, Math.sin(a) * R * 0.8]); } }, { outline: 0.005 });
  const puff = mesh(hat, lumpy(sph(0.15, 20, 14), 0.08, 24), mHat, [0, 0.19, 0], [0, 0, 0], [1, 0.95, 1]);
  mesh(hat, sph(0.022, 10, 8), M.red, [R * 0.8, 0.03, 0]).userData.noOutline = true;

  // ---------- Mesa con el festín ----------
  const table = grp(body, [0.2, 0, 0.03]);
  bake(table, M.wood, (q) => {
    for (const [x, z] of [[-0.1, -0.12], [0.1, -0.12], [-0.1, 0.12], [0.1, 0.12]]) mesh(q, cyl(0.018, 0.014, 0.26, 8), M.wood, [x, 0.13, z]);
  }, { outline: 0.007 });
  mesh(table, roundedBox(0.3, 0.05, 0.36, 0.015, 2), mCloth, [0, 0.27, 0]);
  const plate = grp(table, [0, 0.3, 0]);
  mesh(plate, cyl(0.15, 0.12, 0.018, 24), mPlate);
  const turkey = grp(plate, [0, 0.055, 0]);
  mesh(turkey, lumpy(sph(0.085, 20, 14), 0.05, 18), mTurkey, [0, 0, 0], [0, 0, 0], [1.15, 0.8, 1]);
  bake(turkey, mTurkeyD, (q) => { for (const s of [-1, 1]) mesh(q, sph(0.04, 12, 10), mTurkeyD, [0.04, -0.01, s * 0.07], [0, 0, -0.5], [1.5, 0.9, 0.9]); });
  bake(turkey, mBone, (q) => { for (const s of [-1, 1]) { mesh(q, cyl(0.008, 0.008, 0.05, 6), mBone, [0.1, 0.01, s * 0.075], [0, 0, -1.2]); mesh(q, torus(0.012, 0.006, 5, 10), mBone, [0.12, 0.02, s * 0.075], [0, Math.PI / 2, 0]); } }, { outline: 0.004 });
  bake(plate, mGrape, (q) => { for (let i = 0; i < 6; i++) mesh(q, sph(0.018, 8, 6), mGrape, [-0.08 + (i % 3) * 0.02, 0.025 + Math.floor(i / 3) * 0.022, 0.1 - (i % 2) * 0.02]); }, { outline: 0.004 });
  const goblet = mesh(table, lathe([[0, 0], [0.03, 0], [0.008, 0.012], [0.006, 0.05], [0.03, 0.07], [0.034, 0.11], [0.03, 0.112]], 14), M.gold, [0.08, 0.295, -0.14]);
  const steam = puffs(plate, [0, 0.12, 0], 3, { r: 0.03, up: 0.25, speed: 0.45, color: 0xfff6e8, alpha: 0.45 });
  // campana de plata (cloche)
  const cloche = grp(body);
  mesh(cloche, new THREE.SphereGeometry(0.13, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mPlate, [0, 0, 0], [0, 0, 0], [1, 0.85, 1]);
  bake(cloche, M.gold, (q) => { mesh(q, sph(0.02, 10, 8), M.gold, [0, 0.12, 0]); mesh(q, torus(0.13, 0.006, 5, 24), M.gold, [0, 0.004, 0], [Math.PI / 2, 0, 0]); }, { outline: 0.004 });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.2, 0); plate.add(muzzle);
  const sparks = [];
  for (let i = 0; i < 3; i++) { const s = mesh(plate, sparkleGeo(0.05), mSpark); s.userData.noOutline = true; s.visible = false; sparks.push(s); }

  // ---------- Brazos ----------
  const handR = handBaked(body, M.skin, 0.05, 1);
  const handL = handBaked(body, M.skin, 0.05, -1);
  const armR = makeArm(body, B.shR, handR, mJacket, M.skin, { r: 0.04, sleeve: 0.55, cuff: M.gold, cuffAt: 0.55, cuffR: 0.05 });
  const armL = makeArm(body, B.shL, handL, mJacket, M.skin, { r: 0.04, sleeve: 0.55, cuff: M.gold, cuffAt: 0.55, cuffR: 0.05 });

  finish(root, 0.011);
  report(root, 'banquete');

  const st = actions({ produce: 1.2, hurt: 0.3, place: 0.42 });
  const plateW = new THREE.Vector3(), tmp = new THREE.Vector3();
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.3, 0); body.scale.set(1, 1, 1);
      // idle: olfatea el pavo extasiado, panza que rebota, campana en alto en la mano izquierda
      const sniff = Math.max(0, Math.sin(t * 1.3)) ** 2;
      const bob = Math.sin(t * 2.6);
      torso.scale.set(1 + bob * 0.015, 1 - bob * 0.012, 1 + bob * 0.015);
      torso.rotation.set(0, 0, -0.08 - sniff * 0.12);
      head.rotation.set(Math.sin(t * 0.8) * 0.06, -0.15, -0.05 - sniff * 0.15);
      let blink = Math.max(blinkAt(t, seed), sniff * 0.85), mo = 0.4 + sniff * 0.3, heat = 1;
      let cover = 0, lift = 0, sparkU = -1, flourish = 0;
      const p = st.get('produce');
      if (p != null) {
        cover = kf(p, [[0, 0], [0.25, 1], [0.6, 1], [0.75, 0], [1.2, 0]]);
        lift = kf(p, [[0, 0], [0.6, 0], [0.72, 1], [1.0, 1], [1.2, 0]]);
        flourish = kf(p, [[0, 0], [0.6, 0], [0.72, 1], [1.05, 1], [1.2, 0]]);
        sparkU = p > 0.68 && p < 1.15 ? (p - 0.68) / 0.47 : -1;
        heat = 1 + lift * 2;
        torso.rotation.z += kf(p, [[0, 0], [0.25, -0.12], [0.6, -0.1], [0.72, 0.15], [1.2, 0]]);
        cook.scale.y = kf(p, [[0, 1], [0.6, 0.95], [0.72, 1.07], [0.85, 1], [1.2, 1]]);
        blink = p > 0.7 && p < 1.05 ? 0.8 : blink * 0.3; mo = 0.4 + flourish * 0.9;
      } else cook.scale.y = 1;
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        cook.rotation.z = kf(h, [[0, 0], [0.05, 0.12], [0.3, 0]]);
        blink = 0.9; mo = 1.3;
      } else cook.rotation.z = 0;
      placePose(body, st.get('place'));
      // campana: en alto (idle) → sobre el pavo → arriba con floritura
      body.updateWorldMatrix(true, true);
      plate.getWorldPosition(plateW); body.worldToLocal(plateW);
      tmp.set(-0.12, 0.66 + Math.sin(t * 2.6) * 0.01, -0.2);
      tmp.lerp(plateW.clone().add(new THREE.Vector3(0, 0.012, 0)), cover);
      if (lift > 0) tmp.lerp(plateW.clone().add(new THREE.Vector3(0.02, 0.34, -0.22)), lift);
      cloche.position.copy(tmp);
      cloche.rotation.set(0.5 * (1 - cover) + lift * 0.4, 0, 0.3 * (1 - cover) + lift * 0.5);
      handL.position.copy(tmp).add(new THREE.Vector3(0, 0.15, 0)); handL.rotation.set(0, 0, Math.PI);
      handR.position.set(0.12 + sniff * 0.03 + flourish * 0.05, 0.36 + flourish * 0.22, -0.16); handR.rotation.set(0, 0, -0.5 - flourish);
      turkey.scale.setScalar(1 + lift * 0.08 + Math.sin(t * 3) * 0.01);
      steam.update(t, heat);
      sparks.forEach((s, i) => {
        s.visible = sparkU >= 0;
        if (sparkU >= 0) { const a = i * 2.1 + sparkU * 2; s.position.set(Math.cos(a) * 0.1, 0.1 + sparkU * 0.15 + i * 0.03, Math.sin(a) * 0.1); s.scale.setScalar(Math.sin(sparkU * Math.PI) * 1.4); s.rotation.set(0, -0.5, sparkU * 3); }
      });
      F.blink(blink); mouth.set(mo, 1);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

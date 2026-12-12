// "Cocinero Pescador" — cocinero bonachón de bigote rizado y gorro de chef con cinta azul, sentado en un
// botecito de madera pintado ("LA RACIÓN"). Pesca con caña mientras tiene una sartén al fuego en la proa.
// Produce (~0.8 s): la boya se hunde, tira de la caña, el pez sale volando, cae en la sartén, chisporrotea
// y sale dorado (la ración aparece en `muzzle`, sobre la sartén). Idle: tararea, se mece, la boya cabecea.
import {
  THREE, toon, glow, roundedBox, capsule, paintedTexture, PAL,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, limb, stretch,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { report, bake } from './_comun2.js';
import { puffs } from './_comun3.js';
import { NAV, navMats, marinero, navArms, handBaked, boatWoodTex, waterMats, foamRing } from './_naval.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const boat = grp(body);
  const cook = grp(boat, [-0.1, 0.0, 0]);

  // ---------- Materiales ----------
  const M = navMats('pesc', { skin: 0xf2b48a, nose: 0xe8705e, stripe: '#2a6ab0', n: 6 });
  const mApron = toon(0xe8e4da, { rimStrength: 0.1 });
  const mHat = toon(0xe4e2dc, { rimStrength: 0.05 });
  const mHatBand = toon(0x2a6ab0);
  const mStache = toon(0x3a2418, { rim: 0x8a6a5a, rimStrength: 0.3 });
  const mHull = toon(0xffffff, { map: boatWoodTex('pesc2', '#2a62a8', { stripe: '#e8c020', stripeY: 0.51, text: 'LA RACIÓN', textU: [0.25, 0.75] }) });
  const mHullIn = toon(0xffffff, { map: boatWoodTex('pescIn', '#b07a44', { planks: 6 }), side: THREE.BackSide });
  const mGunwale = toon(0xd8d4c8);
  const mWood = toon(0x9a5a2a); const mRod = toon(0x7a4a22);
  const mPan = toon(0x2a2a30, { rim: 0xa8b8d8, rimStrength: 0.5 });
  const mOil = toon(0xe8b040, { emissive: 0x3a2000 });
  const mFish = toon(0x7aa8c8, { rim: 0xffffff, rimStrength: 0.5 }); const mFried = toon(0xe0a038, { emissive: 0x301800 });
  const mBob = toon(0xe0302a); const mBobW = toon(0xf3f1ea);
  const mLine = toon(0xf0f0f0, { rimStrength: 0 });
  const W = waterMats();
  const mFire = glow(0xff8a2a, 2.4, { transparent: true, opacity: 0.9, depthWrite: false });

  // ---------- Bote ----------
  const hullS = [1.38, 0.7, 0.95];
  mesh(boat, new THREE.SphereGeometry(0.29, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mHull, [0, 0.21, 0], [0, 0, 0], hullS);
  const inner = mesh(boat, new THREE.SphereGeometry(0.275, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mHullIn, [0, 0.21, 0], [0, 0, 0], hullS);
  inner.userData.noOutline = true;
  mesh(boat, torus(0.285, 0.016, 6, 40), mGunwale, [0, 0.21, 0], [Math.PI / 2, 0, 0], [hullS[0], hullS[2], 1]);
  mesh(boat, roundedBox(0.12, 0.02, 0.46, 0.008, 1), mWood, [-0.1, 0.12, 0]);   // banco
  // remos cruzados
  bake(boat, mWood, (g) => { for (const s of [-1, 1]) { mesh(g, cyl(0.008, 0.008, 0.42, 6), mWood, [0.0, 0.21, s * 0.26], [0, 0, Math.PI / 2 - 0.15]); mesh(g, roundedBox(0.09, 0.006, 0.035, 0.004, 1), mWood, [0.2, 0.18, s * 0.26], [0, 0, -0.15]); } }, { outline: 0.004 });
  // espuma alrededor (sólo se lee en el agua; en tierra es una mancha sutil)
  const mFoam = W.foam.clone(); mFoam.opacity = 0.45;
  const foam = foamRing(boat, mFoam, 0.43, 0.02, [0, 0.03, 0]); foam.scale.set(1.0, 0.72, 1);

  // ---------- Cocinero ----------
  const H = marinero(cook, M, {
    R: 0.185, girth: 1.12, hipY: 0.16,
    prof: [[0, -0.03], [0.15, -0.03], [0.2, 0.03], [0.215, 0.11], [0.2, 0.19], [0.16, 0.25], [0.09, 0.285], [0, 0.295]],
    face: {
      eyeSize: 0.05, eyeGap: 0.072, eyeY: 0.12, iris: 0x3a2214, pupil: 0.95, lid: 0.4, lidTilt: -0.12,
      browMat: mStache, browY: 0.45, browX: 0.38, browTilt: 0.25, browLen: 0.06, browThick: 0.018,
      noseR: 0.055, noseY: -0.06, mouth: 'o', mouthY: -0.5, mouthW: 0.045,
    },
  });
  const { torso, head, F, R } = H;
  const tm = H.torsoMesh;
  const apron = H.prof.slice(1, 5).map(([r, y]) => [r + 0.01, y]);
  mesh(torso, lathe(apron, 14, Math.PI / 2 - 1.0, 2.0), mApron, [0, 0, 0], [0, 0, 0], [1.12, 1, 1.18]);
  mesh(torso, lumpy(torus(0.095, 0.03, 8, 20), 0.08, 40), M.red, [0.01, 0.285, 0], [Math.PI / 2, 0, 0]);
  // bigote rizado
  const stache = grp(F.face); F.place(stache, 0, -0.28, 0.0);
  const lobes = [];
  for (const s of [-1, 1]) {
    const piv = grp(stache, [s * 0.02, 0, 0]);
    bake(piv, mStache, (g) => { mesh(g, lumpy(capsule(0.03, 0.05, 6, 10), 0.1, 60), mStache, [s * 0.04, -0.01, 0], [0, 0, s * 1.3]); mesh(g, torus(0.016, 0.009, 6, 10, Math.PI * 1.3), mStache, [s * 0.085, 0.012, 0], [0, 0, s > 0 ? -0.4 : Math.PI + 0.4]); }, { outline: 0.006 });
    lobes.push(piv);
  }
  // gorro de chef con cinta
  const hat = grp(head, [-0.01, R * 0.7, 0], [0, 0, -0.1]);
  mesh(hat, cyl(R * 0.84, R * 0.8, 0.08, 24), mHatBand, [0, 0.03, 0]);
  const puff = grp(hat, [0, 0.15, 0]);
  bake(puff, mHat, (g) => { mesh(g, lumpy(sph(0.15, 20, 14), 0.08, 26), mHat, [0, 0, 0], [0, 0, 0], [1.08, 0.78, 1.08]); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; mesh(g, sph(0.07, 12, 10), mHat, [Math.cos(a) * 0.095, 0.04, Math.sin(a) * 0.095]); } }, { outline: 0.01 });

  // ---------- Caña, sedal y boya ----------
  const rod = grp(torso, [0.2, 0.08, 0.1]);
  mesh(rod, cyl(0.012, 0.016, 0.12, 8), toon(0x2a2a30), [0, 0, 0], [0, 0, 0]);
  mesh(rod, cyl(0.005, 0.011, 0.5, 6), mRod, [0, 0.3, 0]);
  const reel = mesh(rod, cyl(0.025, 0.025, 0.02, 12), M.brass, [0.02, 0.05, 0], [Math.PI / 2, 0, 0]);
  const tip = new THREE.Object3D(); tip.position.set(0, 0.55, 0); rod.add(tip);
  const bob = grp(body, [0.48, 0.06, 0.12]);
  mesh(bob, sph(0.03, 12, 8, ), mBob, [0, 0.0, 0], [0, 0, 0]);
  mesh(bob, new THREE.SphereGeometry(0.031, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mBobW, [0, 0, 0]);
  mesh(bob, cyl(0.004, 0.004, 0.04, 5), mBobW, [0, 0.045, 0]).userData.noOutline = true;
  const ripple = foamRing(bob, W.foam, 0.06, 0.012, [0, -0.01, 0]);
  const line = limb(body, 0.0022, mLine, 0.1); line.userData.noOutline = true;
  const handR = handBaked(rod, M.skin, 0.046, 1, [0.0, 0.02, 0.02]);
  handR.rotation.set(0, 0, Math.PI / 2);
  const handL = handBaked(rod, M.skin, 0.046, -1, [0.0, 0.13, -0.02]);
  handL.rotation.set(0, 0, Math.PI / 2);
  const [armR, armL] = navArms(cook, H, M, handR, handL, { r: 0.04, sleeve: 0.45, sleeveR: 1.25, cuff: mApron, cuffR: 0.05 });

  // ---------- Sartén en la proa + pez ----------
  const pan = grp(boat, [0.23, 0.2, -0.08]);
  mesh(pan, cyl(0.07, 0.055, 0.03, 18), mPan, [0, 0.015, 0]);
  mesh(pan, cyl(0.058, 0.058, 0.004, 16), mOil, [0, 0.028, 0]).userData.noOutline = true;
  mesh(pan, cyl(0.009, 0.009, 0.11, 6), mWood, [-0.11, 0.025, -0.03], [Math.PI / 2, 0, 1.2]);
  const fire = mesh(pan, new THREE.ConeGeometry(0.035, 0.06, 8), mFire, [0, -0.025, 0], [Math.PI, 0, 0]); fire.userData.noOutline = true;
  const fish = grp(body, [0, 0, 0]);
  bake(fish, mFish, (g) => { mesh(g, sph(0.04, 12, 8), mFish, [0, 0, 0], [0, 0, 0], [1.5, 0.75, 0.5]); mesh(g, new THREE.ConeGeometry(0.03, 0.04, 4), mFish, [-0.07, 0, 0], [0, 0, Math.PI / 2], [1, 1, 0.3]); }, { outline: 0.005 });
  fish.visible = false;
  const sizzle = puffs(pan, [0, 0.04, 0], 3, { r: 0.022, up: 0.18, speed: 0.9, alpha: 0.55 });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.2, 0); pan.add(muzzle);

  finish(root);
  report(root, 'pescador');

  // ---------- Animación ----------
  const st = actions({ produce: 0.8, hurt: 0.3, place: 0.42 });
  const A = new THREE.Vector3(), B = new THREE.Vector3(), P0 = new THREE.Vector3(), P1 = new THREE.Vector3();
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.4, 0); body.scale.set(1, 1, 1);
      // --- idle: el bote se mece, tararea, la boya cabecea ---
      boat.rotation.set(Math.sin(t * 1.3) * 0.05, 0, Math.sin(t * 1.7) * 0.03);
      boat.position.y = Math.sin(t * 1.5) * 0.008;
      const hum = Math.sin(t * 4);
      torso.rotation.set(Math.sin(t * 2) * 0.04, 0, -0.04 + hum * 0.015);
      head.rotation.set(Math.sin(t * 2) * 0.06, -0.3, 0.05 + hum * 0.04);
      lobes[0].rotation.z = hum * 0.08; lobes[1].rotation.z = -hum * 0.08;
      rod.rotation.set(0.15, 0, -0.75 + Math.sin(t * 1.1) * 0.04);
      bob.position.set(0.5, 0.05 + Math.sin(t * 2.6) * 0.012, 0.14);
      let blink = blinkAt(t, seed), mouthS = 0.7 + Math.abs(hum) * 0.4, eyeWide = 0, sizzleK = 0.35, fishK = -1;
      fire.scale.setScalar(1 + Math.sin(t * 20) * 0.15);
      const p = st.get('produce');
      if (p != null) {
        // 0–0.2: la boya se hunde; 0.2–0.35: tirón; 0.35–0.6: el pez vuela a la sartén; 0.6–0.8: chisporrotea
        bob.position.y -= kf(p, [[0, 0], [0.08, 0.04], [0.14, 0.01], [0.2, 0.05], [0.3, 0], [0.8, 0]]);
        rod.rotation.z += kf(p, [[0, 0], [0.18, -0.08], [0.3, 0.75], [0.5, 0.45], [0.8, 0]]);
        torso.rotation.z += kf(p, [[0, 0], [0.18, -0.06], [0.3, 0.16], [0.5, 0.05], [0.8, 0]]);
        boat.rotation.z += kf(p, [[0, 0], [0.3, 0.06], [0.45, -0.04], [0.8, 0]]);
        eyeWide = kf(p, [[0, 0], [0.06, 1], [0.6, 1], [0.8, 0]]);
        mouthS = kf(p, [[0, 0.8], [0.1, 1.6], [0.6, 1.4], [0.8, 0.8]]);
        if (p > 0.25 && p < 0.62) fishK = (p - 0.25) / 0.37;
        sizzleK = kf(p, [[0, 0.35], [0.58, 0.35], [0.64, 1.6], [0.8, 1]]);
        lobes[0].rotation.z += wobble(Math.max(0, p - 0.3), 35, 6) * 0.4; lobes[1].rotation.z -= wobble(Math.max(0, p - 0.3), 35, 6) * 0.4;
      }
      sizzle.update(t, sizzleK);
      const h = st.get('hurt');
      if (h != null) {
        boat.rotation.x += wobble(h, 40, 8) * 0.08;
        torso.rotation.z += kf(h, [[0, 0], [0.05, 0.14], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]]));
        mouthS = 1.6;
      }
      placePose(body, st.get('place'));
      F.blink(blink);
      F.eyes.scale.setScalar(1 + eyeWide * 0.25);
      F.lids.forEach((l) => (l.rotation.x = -0.15 - eyeWide * 0.6));
      F.mouth.scale.set(1, mouthS, 1);
      body.updateWorldMatrix(true, true);
      // sedal de la punta a la boya (o al pez)
      tip.getWorldPosition(A); body.worldToLocal(A);
      fish.visible = fishK >= 0;
      if (fish.visible) {
        bob.getWorldPosition(P0); body.worldToLocal(P0);
        muzzle.getWorldPosition(P1); body.worldToLocal(P1); P1.y -= 0.16;
        fish.position.lerpVectors(P0, P1, fishK); fish.position.y += Math.sin(fishK * Math.PI) * 0.45;
        fish.rotation.set(0, 0, fishK * 9);
        fish.children[0].material = fishK > 0.9 ? mFried : mFish;
        B.copy(fish.position);
      } else { bob.getWorldPosition(B); body.worldToLocal(B); B.y += 0.06; }
      stretch(line, A, B, 1);
      armR.solve(); armL.solve();
    },
  };
}

// "Perro de Guerra Mordiscón" — perro mestizo retacón y cabezón (marrón con hocico y pecho blancos y una
// mancha en el ojo), con chaleco táctico con cartucheras y parche, collar con chapa, y casco con orejeras
// de piel. idle: alerta, jadeando con la lengua afuera y moviendo la cola. `shoot` (0.55 s): se agazapa, se
// lanza hacia adelante con la boca abierta enorme y ¡ÑAM! se traga al zombi. `chew` (bucle): cachetes
// inflados masticando feliz, con un pie de zombi asomando de la boca. `hurt`, `place`.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
  fabricTex, smoothLathe, rivets, pouch,
} from './_comun.js';
import { cartoonEyes } from '../../core/toon.js';
import { bake, SPIN, report, qp } from './_comun2.js';
import { helmetM1 } from './_comun3.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const furTex = paintedTexture('perroFur', 256, (g, s) => {
    g.fillStyle = '#b8743a'; g.fillRect(0, 0, s, s);
    g.lineCap = 'round';
    for (let i = 0; i < 900; i++) { g.strokeStyle = i % 2 ? 'rgba(90,40,10,0.18)' : 'rgba(255,220,170,0.14)'; g.lineWidth = 2; const x = (i * 73.3) % s, y = (i * 41.9) % s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y + 7); g.stroke(); }
  }, { repeat: true });
  const mFur = toon(0xffffff, { map: rep(furTex, 2, 2), rim: 0xffe0b0, rimStrength: 0.35 });
  const mWhite = toon(0xe6dccb, { rim: 0xfff4e0, rimStrength: 0.14 });
  const mPatch = toon(0x6a3a1a);
  const mNose = toon(0x1e1416, { rim: 0xa0a0c0, rimStrength: 0.7 });
  const mMouth = toon(0x7a1a28, { rimStrength: 0 });
  const mTongue = toon(PAL.tongue, { rim: 0xffd0d8, rimStrength: 0.3 });
  const mTeeth = toon(PAL.teeth, { rimStrength: 0.1 });
  const mVest = toon(0xffffff, { map: fabricTex('perroVest', {
    camo: CAMO_OLIVE, seed: 111, tile: 4, tileY: 2, folds: 10, seamsV: [0.1, 0.9],
    extra: (g, z) => {
      // parche lateral (lado cámara: u≈0) con nombre
      for (const u of [0.0, 0.5]) {
        g.fillStyle = '#3d4524'; g.fillRect(z * (u + 0.02), z * 0.35, z * 0.2, z * 0.18);
        g.strokeStyle = '#f2c23a'; g.lineWidth = 3; g.strokeRect(z * (u + 0.025), z * 0.355, z * 0.19, z * 0.17);
        g.fillStyle = '#f2e6c8'; g.font = `bold ${z * 0.045}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('MORDISCÓN', z * (u + 0.12), z * 0.44, z * 0.18);
      }
    },
  }) });
  const mKhaki = toon(0xb8a26a); const mKhakiD = toon(0x8f7c4a); const mBrass = toon(PAL.brass, { rimStrength: 0.5 });
  const mCollar = toon(0xd8322a); const mTag = toon(0xd0d6e0, { rim: 0xffffff, rimStrength: 0.7 });
  const mHelmet = toon(0xffffff, { map: rep(camoTexture(['#7f9142', '#5d6b2c', '#a7a960', '#424a26'], 112), 2, 1), rimStrength: 0.4 });
  const mHelmetRim = toon(0x4f5a28); const mFlap = toon(0x6a5a32); const mSheep = toon(0xe8d8b8);
  const mBrow = toon(0x5a2a10);
  const mZomb = toon(0x8fb060, { rim: 0xe0ffb0, rimStrength: 0.3 }); const mZBoot = toon(0x3b2b26);

  // ---------- Cuerpo (barril) ----------
  const dog = grp(body);
  const torso = grp(dog, [0, 0.27, 0]);
  mesh(torso, capsule(0.15, 0.2, 10, 20), mFur, [0, 0, 0], [0, 0, Math.PI / 2], [1, 1, 1.05]);
  mesh(torso, sph(0.13, 16, 12), mWhite, [0.13, -0.03, 0], [0, 0, 0], [1, 1, 0.9]);
  // chaleco táctico
  mesh(torso, capsule(0.162, 0.11, 8, 20), mVest, [-0.01, 0.01, 0], [0, 0, Math.PI / 2], [1, 1, 1.05]);
  bake(torso, mKhaki, (q) => { for (const sz of [-1, 1]) { mesh(q, roundedBox(0.07, 0.07, 0.035, 0.012, 2), mKhaki, [-0.06, -0.02, sz * 0.165]); mesh(q, roundedBox(0.07, 0.07, 0.035, 0.012, 2), mKhaki, [0.04, -0.02, sz * 0.165]); } mesh(q, roundedBox(0.12, 0.04, 0.1, 0.015, 2), mKhaki, [-0.02, 0.17, 0]); });
  bake(torso, mKhakiD, (q) => { for (const sz of [-1, 1]) for (const x of [-0.06, 0.04]) mesh(q, roundedBox(0.074, 0.03, 0.04, 0.01, 1), mKhakiD, [x, 0.012, sz * 0.168]); }, { outline: 0.005 });
  // asa de arrastre en el lomo
  mesh(torso, torus(0.035, 0.01, 6, 14, Math.PI), mKhakiD, [-0.02, 0.18, 0], [0, 0, 0]);
  // patas
  const legs = [];
  for (const [x, z] of [[0.13, 0.09], [0.13, -0.09], [-0.14, 0.09], [-0.14, -0.09]]) {
    const L = grp(dog, [x, 0.2, z]);
    mesh(L, capsule(0.045, 0.1, 6, 10), x > 0 ? mWhite : mFur, [0, -0.08, 0]);
    mesh(L, sph(0.05, 12, 10), mWhite, [0.02, -0.17, 0], [0, 0, 0], [1.25, 0.65, 1.05]);
    legs.push(L);
  }
  // cola
  const tail = grp(torso, [-0.24, 0.06, 0], [0, 0, 0.7]);
  mesh(tail, tube([[0, 0, 0], [-0.02, 0.07, 0], [0.0, 0.13, 0], [0.03, 0.16, 0]], 0.022, 10, 8), mFur);
  mesh(tail, sph(0.026, 10, 8), mWhite, [0.03, 0.16, 0]);

  // ---------- Cabeza ----------
  const neck = grp(torso, [0.2, 0.08, 0]);
  const head = grp(neck, [0.04, 0.12, 0]);
  mesh(head, sph(0.16, 26, 20), mFur, [0, 0, 0], [0, 0, 0], [1, 0.92, 1.08]);
  mesh(head, sph(0.06, 14, 10), mPatch, [0.1, 0.05, 0.07], [0, 0, 0], [0.7, 1, 1]).userData.noOutline = true;
  // hocico (mandíbula superior), cachetes y nariz
  const snout = grp(head, [0.13, -0.04, 0]);
  mesh(snout, sph(0.085, 18, 14), mWhite, [0.03, 0, 0], [0, 0, 0], [1.05, 0.72, 1.15]);
  mesh(snout, sph(0.035, 12, 10), mNose, [0.115, 0.03, 0], [0, 0, 0], [0.9, 0.75, 1.2]);
  const cheeks = [];
  for (const sz of [-1, 1]) cheeks.push(mesh(snout, sph(0.06, 14, 10), mWhite, [-0.0, -0.035, sz * 0.07], [0, 0, 0], [1, 0.8, 0.9]));
  const upTeeth = mesh(snout, roundedBox(0.03, 0.02, 0.12, 0.006, 1), mTeeth, [0.06, -0.055, 0]); upTeeth.userData.noOutline = true;
  // mandíbula inferior articulada
  const jaw = grp(snout, [-0.06, -0.05, 0]);
  const jawM = mesh(jaw, sph(0.07, 16, 10, 0), mWhite, [0.09, -0.012, 0], [0, 0, 0], [1.0, 0.42, 1.0]);
  const mouthIn = mesh(jaw, sph(0.06, 14, 8), mMouth, [0.09, 0.008, 0], [0, 0, 0], [0.95, 0.25, 0.9]); mouthIn.userData.noOutline = true;
  bake(jaw, mTeeth, (q) => { for (const sz of [-1, 1]) mesh(q, new THREE.ConeGeometry(0.012, 0.03, 6), mTeeth, [0.13, 0.02, sz * 0.035]); }, { noOutline: true });
  const tongue = grp(jaw, [0.09, 0.012, 0.02]);
  mesh(tongue, capsule(0.03, 0.06, 6, 10), mTongue, [0.04, -0.01, 0], [0, 0, Math.PI / 2], [1, 0.35, 1]);
  // pie de zombi (durante chew)
  const foot = grp(snout, [0.1, -0.05, 0.05], [0, 0.6, -0.3]);
  mesh(foot, capsule(0.022, 0.07, 4, 8), mZomb, [0.05, 0, 0], [0, 0, Math.PI / 2]);
  mesh(foot, roundedBox(0.06, 0.04, 0.05, 0.015, 2), mZBoot, [0.11, 0.008, 0]);
  foot.visible = false;
  // ojos y cejas
  const eyes = cartoonEyes({ size: 0.045, gap: 0.06, iris: 0x2a1a10, white: 0xf4f4f0 });
  eyes.position.set(0.135, 0.045, 0); eyes.rotation.y = Math.PI / 2; head.add(eyes);
  eyes.children.forEach((e) => (e.rotation.y = Math.sign(e.position.x) * 0.25));
  const brows = [];
  for (const sz of [-1, 1]) { const b = grp(head, [0.15, 0.095, sz * 0.06]); mesh(b, capsule(0.012, 0.04, 4, 8), mBrow, [0, 0, 0], [Math.PI / 2, 0, 0], [1, 1, 0.7]); brows.push(b); }
  // orejas caídas
  const ears = [];
  for (const sz of [-1, 1]) {
    const e = grp(head, [-0.02, 0.07, sz * 0.15], [sz * 0.5, 0, 0]);
    mesh(e, sph(0.06, 12, 10), mFur, [0, -0.05, sz * 0.02], [0, 0, 0], [0.8, 1.3, 0.35]);
    ears.push(e);
  }
  // casco con orejeras de piel
  const helmet = helmetM1(head, mHelmet, mHelmetRim, 0.17, [-0.035, 0.1, 0]); helmet.rotation.z = 0.28;
  bake(helmet, mFlap, (q) => { for (const sz of [-1, 1]) mesh(q, roundedBox(0.08, 0.1, 0.025, 0.02, 2), mFlap, [-0.01, -0.07, sz * 0.18], [sz * 0.25, 0, 0]); }, { outline: 0.006 });
  bake(helmet, mSheep, (q) => { for (const sz of [-1, 1]) mesh(q, lumpy(capsule(0.016, 0.06, 4, 8), 0.12, 40), mSheep, [-0.01, -0.12, sz * 0.19], [0, 0, Math.PI / 2], [1, 1, 0.8]); }, { outline: 0.005 });
  mesh(helmet, tube([[0, -0.08, 0.17], [0.07, -0.18, 0.11], [0.09, -0.21, 0], [0.07, -0.18, -0.11], [0, -0.08, -0.17]], 0.007, 16, 4), mFlap).userData.outlineThickness = 0.004;
  // collar con chapa
  mesh(neck, torus(0.1, 0.018, 6, 22), mCollar, [0.02, 0.04, 0], [Math.PI / 2, 0.5, 0]);
  const tag = grp(neck, [0.11, -0.01, 0]);
  mesh(tag, cyl(0.022, 0.022, 0.006, 12), mTag, [0, -0.02, 0], [Math.PI / 2, 0, 0]).userData.outlineThickness = 0.004;

  // bocado de mordida (estrella)
  const chomp = mesh(body, (() => { const sh = new THREE.Shape(); for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 0.05 : 0.11; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(r, 0); } return new THREE.ShapeGeometry(sh); })(), glow(0xfff08a, 2.2, { transparent: true, depthWrite: false }));
  chomp.visible = false;
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.15, 0, 0); snout.add(muzzle);

  finish(root, 0.011);
  report(root, 'perro');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.55, hurt: 0.3, place: 0.42 });
  if (qp('chew')) st.play('chew');
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.45 + SPIN, 0); body.scale.set(1, 1, 1);
      dog.position.set(0, 0, 0); dog.rotation.set(0, 0, 0);
      const chewing = st.loop === 'chew';
      // --- idle: alerta, jadeo y cola a mil ---
      const pant = Math.sin(t * 9);
      torso.position.set(0, 0.27, 0); torso.rotation.set(0, 0, 0.05); torso.scale.set(1, 1 + pant * 0.02, 1);
      head.rotation.set(Math.sin(t * 0.8) * 0.12, -0.25 + Math.sin(t * 0.5) * 0.2, 0.05 + Math.sin(t * 1.3) * 0.04);
      tail.rotation.set(Math.sin(t * 14) * 0.6, 0, 0.7);
      ears.forEach((e, i) => (e.rotation.z = Math.sin(t * 3 + i) * 0.1));
      tag.rotation.z = Math.sin(t * 9) * 0.3;
      legs.forEach((L) => L.rotation.set(0, 0, 0));
      let jawOpen = 0.25 + Math.abs(pant) * 0.12, tongueOut = 1, cheekS = 1, blink = blinkAt(t, seed), eyeS = 1, browUp = 0;
      foot.visible = false; chomp.visible = false;

      if (chewing) {
        const c = Math.sin(t * 11);
        jawOpen = 0.05 + Math.max(0, c) * 0.25; tongueOut = 0;
        cheekS = 1.7 + c * 0.15;
        head.rotation.set(Math.sin(t * 5.5) * 0.08, -0.35, 0.1 + c * 0.05);
        torso.scale.set(1.04, 1.03 + c * 0.02, 1.04);
        blink = 0.65 + Math.max(0, c) * 0.2; browUp = 0.02;
        foot.visible = true; foot.rotation.set(Math.sin(t * 6) * 0.3, 0.6, -0.3 + Math.sin(t * 11) * 0.2);
        tail.rotation.x = Math.sin(t * 18) * 0.8;
      }

      // --- mordisco: se agazapa, salta con la boca enorme y cierra de golpe ---
      const s = st.get('shoot');
      if (s != null) {
        const crouch = kf(s, [[0, 0], [0.12, 1], [0.16, 0], [0.55, 0]]);
        const lunge = kf(s, [[0, 0], [0.12, -0.04], [0.26, 0.38], [0.36, 0.34], [0.55, 0]]);
        dog.position.x = lunge;
        dog.position.y = kf(s, [[0, 0], [0.12, -0.03], [0.2, 0.12], [0.3, 0.02], [0.36, 0], [0.55, 0]]);
        dog.rotation.z = kf(s, [[0, 0], [0.12, -0.12], [0.2, 0.18], [0.32, -0.05], [0.55, 0]]);
        torso.scale.set(1 + crouch * 0.1, 1 - crouch * 0.12, 1 + crouch * 0.05);
        legs.forEach((L, i) => (L.rotation.z = (i < 2 ? -1 : 1) * kf(s, [[0, 0], [0.18, 0.9], [0.3, 0.2], [0.55, 0]])));
        jawOpen = kf(s, [[0, 0.3], [0.14, 0.5], [0.22, 2.2], [0.29, 2.2], [0.32, 0], [0.45, 0], [0.55, 0.2]]);
        tongueOut = s < 0.3 ? 0.4 : 0;
        head.rotation.set(0, -0.1, kf(s, [[0, 0], [0.22, 0.25], [0.32, -0.15], [0.55, 0]]));
        eyeS = kf(s, [[0, 1], [0.15, 0.8], [0.22, 1.35], [0.55, 1]]);
        browUp = kf(s, [[0, 0], [0.1, -0.03], [0.22, 0.03], [0.55, 0]]);
        if (s > 0.31 && s < 0.4) { chomp.visible = true; snout.getWorldPosition(chomp.position); body.worldToLocal(chomp.position); chomp.position.x += 0.12; chomp.scale.setScalar(0.6 + (s - 0.31) * 9); chomp.rotation.set(0, -0.3, s * 8); }
        cheekS = kf(s, [[0, 1], [0.32, 1], [0.36, 1.5], [0.55, 1.6]]);
      }
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        dog.rotation.z += kf(h, [[0, 0], [0.05, 0.12], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]]));
        ears.forEach((e) => (e.rotation.z += 0.5));
      }
      placePose(body, st.get('place'));
      jaw.rotation.z = -jawOpen * 0.35;
      tongue.scale.set(0.6 + tongueOut * 0.7, 1, 1);
      tongue.rotation.z = -tongueOut * 0.35;
      cheeks.forEach((c) => c.scale.set(cheekS, 0.8 * cheekS, 0.9 * cheekS));
      eyes.scale.setScalar(eyeS);
      eyes.userData.blink(blink);
      brows.forEach((b) => (b.position.y = 0.095 + browUp));
    },
  };
}

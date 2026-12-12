// "Trompetista Real" — heraldo chibi de tabardo rojo y oro, boina con pluma y cascos antirruido
// modernos (por su propio bien), tocando sin parar una trompeta larguísima con estandarte colgando.
// idle = toca en bucle suave (mejillas que se inflan); `shoot` = ¡toque de carga! mejillas a reventar.
import {
  THREE, toon, glow, roundedBox, capsule,
  mesh, grp, sph, cyl, lathe, tube, torus, makeArm,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { report, beret, leafGeo } from './_comun2.js';
import { handBaked } from './_comun3.js';
import { medMats, guard, banner, bannerTex, bake, HER } from './_medieval.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const M = medMats('corneta', { hair: 0xb0502a, skin: 0xf7c9a2, sleeve: HER.red, tabard: { a: HER.red, b: HER.gold, crestO: { tower: HER.red } } });
  const mBanner = toon(0xffffff, { map: bannerTex('corneta', HER.blue, HER.gold), side: THREE.DoubleSide });
  const mBeret = toon(0x2d4fa0, { rimStrength: 0.35 });
  const mFeather = toon(0xf4ecd8, { rimStrength: 0.3 });
  const mCheek = toon(0xffb0a0, { rim: 0xffe0d0, rimStrength: 0.3 });
  const mNote = glow(0xffd84a, 2.2, { transparent: true, depthWrite: false });

  const B = guard(body, M, {
    face: { eyeSize: 0.062, eyeY: 0.0, lid: 0.5, browMat: M.brow, browY: 0.3, browX: 0.38, browTilt: -0.2, browLen: 0.05, browThick: 0.015, noseR: 0.032, noseY: -0.14, blushMat: null },
  });
  const { torso, chest, head, F, R } = B;
  // mejillas infladas (se escalan al soplar)
  const cheeks = [];
  for (const s of [-1, 1]) { const c = F.place(mesh(F.face, sph(0.07, 16, 12), mCheek), s * 0.48, -0.32, -0.05); c.scale.set(0.9, 0.85, 0.6); cheeks.push(c); }
  // cuello de gorguera blanca
  mesh(chest, torus(0.09, 0.03, 8, 22), M.white, [0.01, 0.262, 0], [Math.PI / 2, 0, 0], [1, 1, 0.7]);
  // pelo pelirrojo, boina con pluma y cascos antirruido modernos
  mesh(head, new THREE.SphereGeometry(R * 1.03, 24, 10, -Math.PI * 0.68, Math.PI * 1.36, Math.PI * 0.25, Math.PI * 0.4), M.hair, [-0.006, 0, 0]);
  const cap = beret(head, mBeret, M.gold, R, [-0.02, R * 0.62, 0.0], [0, 0, 0.32]);
  mesh(cap.g, leafGeo(0.2, 0.035, 10), mFeather, [-0.05, 0.09, -0.12], [-0.4, 0, 0.9], [1, 1, 1.5]);
  bake(head, M.olive, (q) => {
    mesh(q, torus(R * 1.07, 0.014, 6, 24, Math.PI), M.olive, [-0.02, 0.0, 0], [0, 0, 0], [1, 1.05, 1]).rotation.set(0, Math.PI / 2, 0);
    for (const s of [-1, 1]) mesh(q, cyl(0.06, 0.06, 0.05, 18), M.olive, [-0.01, -0.02, s * R * 1.02], [Math.PI / 2, 0, 0]);
  });
  for (const s of [-1, 1]) mesh(head, cyl(0.04, 0.04, 0.055, 14), M.dark, [-0.01, -0.02, s * R * 1.03], [Math.PI / 2, 0, 0]).userData.noOutline = true;

  // ---------- Trompeta larga con estandarte ----------
  const tr = grp(head, [R * 0.92, -0.075, 0.0]);
  bake(tr, M.gold, (q) => {
    mesh(q, lathe([[0.004, 0], [0.018, 0.0], [0.014, 0.02], [0.009, 0.04]], 12), M.gold, [0.0, 0, 0], [0, 0, -Math.PI / 2]);
    mesh(q, cyl(0.011, 0.011, 0.5, 10), M.gold, [0.29, 0, 0], [0, 0, Math.PI / 2]);
    for (const x of [0.12, 0.3, 0.46]) mesh(q, sph(0.018, 10, 8), M.gold, [x, 0, 0], [0, 0, 0], [1.3, 1, 1]);
    mesh(q, lathe([[0.011, 0], [0.016, 0.04], [0.03, 0.08], [0.07, 0.11], [0.074, 0.115], [0.066, 0.112]], 20), M.gold, [0.52, 0, 0], [0, 0, -Math.PI / 2]);
  }, { outline: 0.008 });
  const bellIn = mesh(tr, cyl(0.06, 0.06, 0.004, 18), M.dark, [0.635, 0, 0], [0, 0, Math.PI / 2]); bellIn.userData.noOutline = true;
  // cordón y estandarte
  mesh(tr, tube([[0.15, -0.005, 0], [0.24, -0.04, 0.01], [0.34, -0.005, 0]], 0.005, 10, 4), M.red).userData.noOutline = true;
  const flag = banner(tr, mBanner, 0.2, 0.18, [0.15, -0.012, 0.012], [-0.5, 0, 0], { swallow: true });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.66, 0, 0); tr.add(muzzle);
  // ondas de sonido / notas
  const notes = [];
  for (let i = 0; i < 3; i++) {
    const n = grp(tr, [0.7, 0, 0]);
    mesh(n, sph(0.022, 10, 8), mNote, [0, 0, 0], [0, 0, 0], [1.2, 0.9, 0.6]);
    mesh(n, roundedBox(0.008, 0.07, 0.008, 0.003, 1), mNote, [0.018, 0.035, 0]);
    n.children.forEach((c) => (c.userData.noOutline = true));
    notes.push(n);
  }
  const blast = mesh(tr, new THREE.RingGeometry(0.06, 0.09, 24), glow(0xfff0a0, 2, { transparent: true, depthWrite: false, side: THREE.DoubleSide }), [0.66, 0, 0], [0, Math.PI / 2, 0]);
  blast.userData.noOutline = true; blast.material.side = THREE.DoubleSide;

  // ---------- Brazos ----------
  const handR = handBaked(tr, M.skin, 0.046, 1, [0.1, -0.03, 0.025]);
  const handL = handBaked(tr, M.skin, 0.046, -1, [0.4, -0.03, -0.02]);
  handR.rotation.set(Math.PI / 2, 0, 0); handL.rotation.set(-Math.PI / 2, 0, 0);
  const armR = makeArm(body, B.shR, handR, M.sleeve, M.skin, { r: 0.035, sleeve: 0.58, cuff: M.gold, cuffAt: 0.58, cuffR: 0.044 });
  const armL = makeArm(body, B.shL, handL, M.sleeve, M.skin, { r: 0.035, sleeve: 0.58, cuff: M.gold, cuffAt: 0.58, cuffR: 0.044 });

  finish(root, 0.011);
  report(root, 'corneta');

  const st = actions({ shoot: 0.7, hurt: 0.3, place: 0.42 });
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.3, 0); body.scale.set(1, 1, 1);
      // idle: toca en bucle una melodía suave, se balancea al compás
      const beat = t * 2.6;
      const puff = 0.5 + 0.5 * Math.sin(beat * Math.PI);
      torso.rotation.set(Math.sin(beat * 0.5 * Math.PI) * 0.05, 0, -0.06 - puff * 0.03);
      torso.scale.set(1 + puff * 0.02, 1 + puff * 0.015, 1 + puff * 0.02);
      body.position.y = Math.abs(Math.sin(beat * 0.5 * Math.PI)) * 0.012;
      head.rotation.set(Math.sin(beat * 0.5 * Math.PI) * 0.08, -0.2, 0.12 + puff * 0.04);
      let ch = 0.9 + puff * 0.25, blink = Math.max(blinkAt(t, seed), 0.45), noteK = 0.6, wave = 1, blastU = -1;
      let browUp = puff * 0.01;
      const s = st.get('shoot');
      if (s != null) {
        // toque de carga: toma aire, sopla con todo, trompeta arriba
        ch = kf(s, [[0, 1], [0.1, 0.7], [0.2, 1.9], [0.55, 1.8], [0.7, 1]]);
        head.rotation.z += kf(s, [[0, 0], [0.1, -0.12], [0.22, 0.3], [0.55, 0.25], [0.7, 0]]);
        torso.rotation.z += kf(s, [[0, 0], [0.1, 0.06], [0.22, -0.15], [0.55, -0.12], [0.7, 0]]);
        body.scale.y *= kf(s, [[0, 1], [0.1, 0.94], [0.22, 1.08], [0.4, 1.03], [0.7, 1]]);
        blink = kf(s, [[0, 0.45], [0.1, 0], [0.18, 0.95], [0.55, 0.95], [0.7, 0.45]]);
        noteK = 1.6; wave = 3; browUp = 0.03;
        blastU = s > 0.18 && s < 0.5 ? (s - 0.18) / 0.32 : -1;
      }
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.15], [0.3, 0]]);
        blink = Math.max(blink, 0.9); ch = 0.7;
      }
      placePose(body, st.get('place'));
      cheeks.forEach((c) => c.scale.set(0.9 * ch, 0.85 * ch, 0.6 * ch));
      F.brows.forEach((b) => (b.position.y = b.userData.baseY + browUp));
      F.blink(blink);
      flag.update(t, wave);
      notes.forEach((n, i) => {
        const u = (t * 0.7 * noteK + i / 3) % 1;
        n.position.set(0.68 + u * 0.3, Math.sin(u * 8 + i) * 0.05 + u * 0.12, Math.cos(u * 6 + i) * 0.04);
        n.scale.setScalar(Math.sin(u * Math.PI) * (0.7 + noteK * 0.3));
      });
      blast.visible = blastU >= 0;
      if (blastU >= 0) { blast.scale.setScalar(1 + blastU * 2); blast.material.opacity = 1 - blastU; blast.position.x = 0.66 + blastU * 0.1; }
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

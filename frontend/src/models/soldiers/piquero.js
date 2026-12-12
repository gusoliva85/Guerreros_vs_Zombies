// "Piquero de la Guardia" — guardia bigotudo y serio con casco moderno de red, peto de acero sobre el
// tabardo y una pica larguísima (≈1.6) con banderín. Mantener distancia es su lema.
// `shoot` = estocada a fondo hacia +X.
import {
  THREE, toon, roundedBox, capsule,
  mesh, grp, sph, cyl, lathe, tube, torus, makeArm, lumpy,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { report } from './_comun2.js';
import { handBaked } from './_comun3.js';
import { medMats, guard, modernHelmet, banner, bannerTex, bake, HER } from './_medieval.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const M = medMats('piquero', { hair: 0x3a2214, skin: 0xe8b088, tabard: { a: HER.blue, b: HER.gold, crestV: 0.3 } });
  const mPennant = toon(0xffffff, { map: bannerTex('pica', HER.red, HER.gold, { paint: (g, s) => {
    g.fillStyle = HER.gold; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * 0.1 : s * 0.24; g.lineTo(s * 0.45 + Math.cos(a) * r, s * 0.5 + Math.sin(a) * r); } g.fill();
  } }), side: THREE.DoubleSide });

  // ---------- Cuerpo ----------
  const B = guard(body, M, {
    girth: 1.05, greaves: true,
    face: { eyeSize: 0.058, eyeY: -0.02, lid: 0.55, lidTilt: 0.25, browMat: M.brow, browY: 0.24, browX: 0.38, browTilt: 0.42, browLen: 0.07, browThick: 0.02, noseR: 0.045, noseY: -0.2, blushMat: M.blush },
  });
  const { torso, chest, head, F, R, prof } = B;
  // peto de acero (frente) con canal central
  const pp = prof.slice(2, prof.length - 1).map(([r, y]) => [r + 0.016, y]);
  mesh(chest, lathe(pp, 18, Math.PI / 2 - 0.95, 1.9), M.steelT, [0, 0, 0], [0, 0, 0], [1.05, 1, 1.1]);
  bake(chest, M.gold, (q) => {
    for (const y of [0.08, 0.15, 0.2]) mesh(q, sph(0.008, 6, 5), M.gold, [0.172, y, 0.08]);
    for (const y of [0.08, 0.15, 0.2]) mesh(q, sph(0.008, 6, 5), M.gold, [0.172, y, -0.08]);
  });
  mesh(chest, roundedBox(0.012, 0.05, 0.07, 0.005, 1), M.flag, [0.03, 0.2, 0.155], [0, -1.3, 0]).userData.noOutline = true;
  // bigote enorme de guardia
  const stache = grp(F.face); F.place(stache, 0, -0.3, 0.004);
  bake(stache, M.hair, (q) => {
    mesh(q, lumpy(sph(0.05, 14, 10), 0.08, 50), M.hair, [0, 0, 0], [0, 0, 0], [1.6, 0.7, 0.8]);
    for (const s of [-1, 1]) mesh(q, capsule(0.03, 0.08, 5, 10), M.hair, [s * 0.085, 0.012, -0.01], [0, 0, s * 1.15], [1, 1, 0.7]);
  });
  const mouth = grp(F.face); F.place(mouth, 0, -0.44, -0.01);
  mesh(mouth, capsule(0.009, 0.04, 3, 6), M.dark, [0, 0, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  // casco moderno con red de camuflaje y visera alta
  const helmet = modernHelmet(head, M, R, { p: [-0.03, R * 0.66, 0], r: [0, 0, 0.16], scale: 1.1, tall: 0.95 });
  mesh(helmet, torus(R * 1.1, 0.012, 6, 28), M.leatherD, [0, 0.05, 0], [Math.PI / 2, 0, 0]);

  // ---------- Pica ----------
  const pikeP = grp(torso, [0.05, 0.14, 0.11]);
  const pike = grp(pikeP);
  mesh(pike, cyl(0.021, 0.024, 1.62, 10), M.wood, [0.5, 0, 0], [0, 0, Math.PI / 2]);
  bake(pike, M.steel, (q) => {
    mesh(q, lathe([[0, 0], [0.028, 0.03], [0.034, 0.08], [0.02, 0.16], [0, 0.22]], 10), M.steel, [1.34, 0, 0], [-0.9, 0, -Math.PI / 2], [1.5, 1.2, 0.4]);
    mesh(q, cyl(0.022, 0.02, 0.07, 10), M.steel, [1.31, 0, 0], [0, 0, Math.PI / 2]);
    mesh(q, roundedBox(0.02, 0.1, 0.012, 0.004, 1), M.steel, [1.33, 0, 0]);
    mesh(q, cyl(0.022, 0.016, 0.04, 10), M.steel, [-0.31, 0, 0], [0, 0, Math.PI / 2]);
  }, { outline: 0.008 });
  bake(pike, M.leather, (q) => { for (const x of [0.0, 0.2]) mesh(q, cyl(0.021, 0.021, 0.07, 10), M.leather, [x, 0, 0], [0, 0, Math.PI / 2]); }, { outline: 0.005 });
  const flag = banner(pike, mPennant, 0.26, 0.16, [1.0, 0.012, 0.01], [-0.75, 0, 0], { swallow: true });
  const muzzle = new THREE.Object3D(); muzzle.position.set(1.5, 0, 0); pike.add(muzzle);

  // ---------- Brazos ----------
  const handR = handBaked(pike, M.skin, 0.05, 1, [0.0, -0.02, 0.03]);
  const handL = handBaked(pike, M.skin, 0.05, -1, [0.2, -0.02, -0.03]);
  handR.rotation.set(Math.PI / 2, 0, 0); handL.rotation.set(-Math.PI / 2, 0, 0);
  const armR = makeArm(body, B.shR, handR, M.mail, M.skin, { r: 0.038, sleeve: 0.55, cuff: M.leather, cuffAt: 0.55, cuffR: 0.048 });
  const armL = makeArm(body, B.shL, handL, M.mail, M.skin, { r: 0.038, sleeve: 0.55, cuff: M.leather, cuffAt: 0.55, cuffR: 0.048 });

  finish(root, 0.011);
  report(root, 'piquero');

  const st = actions({ shoot: 0.5, hurt: 0.3, place: 0.42 });
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.15, 0); body.scale.set(1, 1, 1);
      const br = Math.sin(t * 1.8);
      torso.scale.set(1 + br * 0.012, 1 + br * 0.022, 1 + br * 0.012);
      torso.rotation.set(0, 0, -0.04 + br * 0.01);
      // idle: guardia firme, la punta dibuja un ocho lento ("vigilando"), el bigote respira
      pikeP.position.set(0.05, 0.17 + br * 0.006, 0.12);
      pikeP.rotation.set(Math.sin(t * 0.9) * 0.05, 0.62 + Math.sin(t * 0.9) * 0.03, 0.1 + Math.sin(t * 1.8) * 0.025);
      head.rotation.set(0, -0.25 + Math.sin(t * 0.45) * 0.12, -0.04);
      stache.scale.set(1, 1 + br * 0.05, 1);
      let blink = blinkAt(t, seed), lid = 0, wave = 1;
      const s = st.get('shoot');
      if (s != null) {
        const ext = kf(s, [[0, 0], [0.08, -0.35], [0.16, 1], [0.26, 1], [0.5, 0]]);
        pikeP.position.x += ext * 0.3;
        pikeP.rotation.z -= Math.max(0, ext) * 0.04;
        torso.rotation.z -= ext * 0.18; torso.rotation.y += ext * 0.12;
        body.position.x += ext * 0.06;
        body.scale.set(1 + ext * 0.06, 1 - ext * 0.05, 1);
        head.rotation.z -= ext * 0.1;
        blink = 0; lid = Math.max(0, ext) * 0.25; wave = 1 + Math.max(0, ext) * 3;
        stache.scale.y *= 1 + wobble(Math.max(0, s - 0.16), 40, 8) * 0.25;
      }
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.14], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]]));
      }
      placePose(body, st.get('place'));
      flag.update(t, wave);
      F.blink(Math.max(blink, lid));
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

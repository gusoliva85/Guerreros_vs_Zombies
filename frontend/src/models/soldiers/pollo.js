// "Gallina Hechizada" — un soldado convertido en gallina: regordeta, ojos de susto, casco militar
// que le queda enorme y se le cae de lado, chapas de identificación al cuello y bufanda de camuflaje.
// idle = picotea y mira para todos lados; `shoot` = cacarea aleteando (plumas al aire). ~0.45 de alto.
import {
  THREE, toon, roundedBox, capsule,
  mesh, grp, sph, cyl, lathe, tube, torus, lumpy, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { report, leafGeo } from './_comun2.js';
import { medMats, modernHelmet, bake } from './_medieval.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const M = medMats('pollo');
  const mFeather = toon(0xeee4cc, { rim: 0xfff2d8, rimStrength: 0.3 });
  const mFeatherD = toon(0xd8c8a6);
  const mBeak = toon(0xf4a020, { rimStrength: 0.35 });
  const mComb = toon(0xe0302c, { rimStrength: 0.3 });
  const mLeg = toon(0xf0a030);
  const mTag = toon(0xd0d6e0, { rim: 0xffffff, rimStrength: 0.6 });

  // ---------- Cuerpo ----------
  const legs = grp(body);
  bake(legs, mLeg, (q) => {
    for (const s of [-1, 1]) {
      mesh(q, cyl(0.011, 0.011, 0.1, 6), mLeg, [0, 0.05, s * 0.045]);
      for (const a of [-0.6, 0, 0.6]) mesh(q, capsule(0.008, 0.045, 3, 6), mLeg, [0.02 * Math.cos(a), 0.008, s * 0.045 + 0.02 * Math.sin(a)], [0, -a, -Math.PI / 2]);
    }
  }, { outline: 0.006 });
  const torso = grp(body, [0, 0.17, 0]);
  const belly = mesh(torso, sph(0.13, 24, 18), mFeather, [0, 0, 0], [0, 0, 0.25], [1.1, 0.95, 0.95]);
  // cola en abanico
  const tail = grp(torso, [-0.12, 0.05, 0], [0, 0, 0.7]);
  bake(tail, mFeather, (q) => { for (let i = 0; i < 5; i++) mesh(q, leafGeo(0.13, 0.03, 8), mFeather, [0, 0.05, (i - 2) * 0.025], [(i - 2) * 0.3, 0, 0.1], [1, 1, 2]); });
  // alas
  const wings = [];
  for (const s of [-1, 1]) {
    const w = grp(torso, [0.0, 0.04, s * 0.11]);
    mesh(w, sph(0.07, 16, 12), mFeatherD, [-0.04, -0.02, 0], [0, 0, 0.3], [1.3, 0.75, 0.35]);
    wings.push(w);
  }
  // bufanda de camuflaje y chapas
  mesh(torso, lumpy(torus(0.07, 0.022, 8, 20), 0.08, 40), M.camo, [0.05, 0.1, 0], [Math.PI / 2, 0.35, 0]);
  const tag = grp(torso, [0.12, 0.04, 0.02], [0, 0, -0.3]);
  mesh(tag, roundedBox(0.008, 0.035, 0.024, 0.006, 1), mTag);
  // ---------- Cabeza ----------
  const neck = grp(torso, [0.07, 0.1, 0]);
  const head = grp(neck, [0.03, 0.1, 0]);
  const R = 0.095;
  mesh(head, sph(R, 22, 16), mFeather, [0, 0, 0], [0, 0, 0], [1, 1.05, 1]);
  const F = buildFace(head, mFeather, { R, eyeSize: 0.04, eyeGap: 0.05, eyeY: 0.12, pupil: 0.55, noseR: 0, ears: false, mouth: null, lidMat: mFeather, lid: 0.3 });
  F.eyes.children.forEach((e) => (e.children[1].scale.multiplyScalar(0.8)));
  // pico (superior + inferior que se abre)
  const beakU = grp(head, [R * 0.85, -0.012, 0]);
  mesh(beakU, new THREE.ConeGeometry(0.025, 0.06, 10), mBeak, [0.025, 0.004, 0], [0, 0, -Math.PI / 2], [1, 1, 0.8]);
  const beakL = grp(head, [R * 0.82, -0.02, 0]);
  mesh(beakL, new THREE.ConeGeometry(0.018, 0.04, 10), mBeak, [0.018, -0.004, 0], [0, 0, -Math.PI / 2], [1, 1, 0.7]);
  bake(head, mComb, (q) => {
    for (let i = 0; i < 3; i++) mesh(q, sph(0.022 - i * 0.002, 10, 8), mComb, [0.03 - i * 0.03, R * 0.95 - i * 0.006, 0], [0, 0, 0], [0.8, 1.1, 0.5]);
    mesh(q, sph(0.016, 10, 8), mComb, [R * 0.8, -0.05, 0], [0, 0, 0], [0.7, 1.3, 0.5]);
  });
  // casco militar caído de lado
  const helm = modernHelmet(head, M, R, { p: [-0.02, R * 0.75, -0.02], r: [-0.55, 0, 0.25], scale: 1.3, tall: 0.9, strap: false });
  // plumas que saltan al cacarear
  const flyers = [];
  for (let i = 0; i < 3; i++) { const f = mesh(body, leafGeo(0.06, 0.016, 6), mFeather, [0, 0, 0], [0, 0, 0], [1, 1, 2]); f.visible = false; flyers.push(f); }
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.06, 0, 0); beakU.add(muzzle);

  finish(root, 0.009);
  report(root, 'pollo');

  const st = actions({ shoot: 0.6, hurt: 0.3, place: 0.42 });
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.35, 0); body.scale.set(1, 1, 1);
      // idle: picotea el suelo a ratos, mira a un lado y al otro, cabeceo de gallina
      const cyc = (t % 3.2) / 3.2;
      const peck = cyc > 0.7 ? Math.abs(Math.sin((cyc - 0.7) / 0.3 * Math.PI * 3)) : 0;
      const look = Math.sign(Math.sin(t * 1.1)) * 0.5;
      torso.rotation.set(0, 0, -peck * 0.55);
      neck.position.x = 0.07 + (cyc < 0.7 ? Math.round(Math.sin(t * 4) * 2) / 2 * 0.012 : 0);
      head.rotation.set(0, cyc < 0.7 ? look : 0, -peck * 0.3);
      let open = 0, flap = 0, blink = blinkAt(t, seed), feathersU = -1;
      wings.forEach((w) => (w.rotation.set(0, 0, 0)));
      const s = st.get('shoot');
      if (s != null) {
        flap = Math.abs(Math.sin(s * 40)) * kf(s, [[0, 0], [0.05, 1], [0.45, 1], [0.6, 0]]);
        open = kf(s, [[0, 0], [0.06, 1], [0.12, 0.3], [0.18, 1], [0.24, 0.2], [0.3, 1], [0.45, 0.6], [0.6, 0]]);
        body.position.y = kf(s, [[0, 0], [0.1, 0.06], [0.3, 0.04], [0.45, 0.06], [0.6, 0]]);
        neck.position.x += open * 0.03;
        head.rotation.set(0, 0, open * 0.35);
        torso.rotation.z = 0.1;
        blink = 0;
        feathersU = s < 0.55 ? s / 0.55 : -1;
      }
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.025;
        flap = Math.max(flap, kf(h, [[0, 0], [0.05, 1], [0.3, 0]]));
        blink = 0.9; open = 0.6;
      }
      placePose(body, st.get('place'));
      wings[0].rotation.x = -flap * 1.1; wings[1].rotation.x = flap * 1.1;
      wings.forEach((w) => (w.rotation.z = flap * 0.4));
      beakL.rotation.z = -open * 0.6; beakU.rotation.z = open * 0.15;
      helm.rotation.set(-0.55 + Math.sin(t * 3) * 0.03 - flap * 0.15, 0, 0.25 + open * 0.15);
      helm.position.y = R * 0.75 + open * 0.02;
      belly.scale.set(1.1 + flap * 0.06, 0.95 + flap * 0.06, 0.95 + flap * 0.06);
      flyers.forEach((f, i) => {
        f.visible = feathersU >= 0;
        if (feathersU >= 0) { const a = i * 2.1 + 0.5; f.position.set(Math.cos(a) * 0.1 * (1 + feathersU * 2), 0.2 + feathersU * 0.25 - feathersU * feathersU * 0.15, Math.sin(a) * 0.1 * (1 + feathersU * 2)); f.rotation.set(feathersU * 5 + i, i, feathersU * 4); }
      });
      F.blink(blink);
    },
  };
}

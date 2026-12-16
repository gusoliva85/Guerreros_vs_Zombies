// "Catapulta de Asedio" — catapulta de madera chiquita sobre ruedas, con su piedrota en la cuchara,
// operada por un artillero chibi de casco moderno y auriculares con micrófono ("¡Fuego en el hoyo!").
// `shoot` = tira de la cuerda: el brazo lanza en arco hacia +X (muzzle en la cuchara) y luego recarga.
import {
  THREE, toon, roundedBox, capsule,
  mesh, grp, sph, cyl, lathe, tube, torus, makeArm, lumpy, limb, stretch,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { report, openMouth } from './_comun2.js';
import { handBaked } from './_comun3.js';
import { medMats, guard, modernHelmet, bake, HER } from './_medieval.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const M = medMats('catapulta', { hair: 0x2a1a12, skin: 0xb7754c, tabard: { a: HER.blue, b: HER.gold, crestV: 0.38 } });
  const mStone = toon(0x9a9488, { rim: 0xffffff, rimStrength: 0.3 });
  const mRope = toon(0xd8c08a, { rimStrength: 0.1 });
  const mSack = toon(0xc9b37a);

  // ---------- Catapulta ----------
  const cat = grp(body, [0.12, 0, 0.04]);
  bake(cat, M.wood, (q) => {
    for (const z of [-0.12, 0.12]) {
      mesh(q, roundedBox(0.52, 0.05, 0.05, 0.012, 2), M.wood, [0, 0.08, z]);
      mesh(q, roundedBox(0.05, 0.36, 0.045, 0.012, 2), M.wood, [0.1, 0.27, z], [0, 0, -0.2]);
      mesh(q, roundedBox(0.045, 0.3, 0.04, 0.012, 2), M.wood, [0.18, 0.2, z], [0, 0, 0.55]);
    }
    for (const x of [-0.2, 0.0, 0.2]) mesh(q, roundedBox(0.045, 0.04, 0.3, 0.012, 2), M.wood, [x, 0.08, 0]);
    mesh(q, roundedBox(0.05, 0.05, 0.3, 0.012, 2), M.wood, [0.06, 0.44, 0]);
    mesh(q, cyl(0.03, 0.03, 0.26, 10), M.wood, [-0.18, 0.13, 0], [Math.PI / 2, 0, 0]); // torno
  }, { outline: 0.009 });
  bake(cat, M.steelD, (q) => {
    for (const x of [-0.19, 0.19]) for (const z of [-0.16, 0.16]) mesh(q, torus(0.055, 0.01, 6, 18), M.steelD, [x, 0.06, z]);
    for (const z of [-0.12, 0.12]) for (const x of [-0.24, 0.24]) mesh(q, roundedBox(0.04, 0.06, 0.054, 0.004, 1), M.steelD, [x, 0.08, z]);
    mesh(q, cyl(0.02, 0.02, 0.32, 8), M.steelD, [-0.02, 0.17, 0], [Math.PI / 2, 0, 0]); // eje del brazo
  }, { outline: 0.006 });
  bake(cat, M.woodD, (q) => {
    for (const x of [-0.19, 0.19]) for (const z of [-0.16, 0.16]) {
      mesh(q, cyl(0.05, 0.05, 0.03, 16), M.woodD, [x, 0.06, z], [Math.PI / 2, 0, 0]);
    }
  }, { outline: 0.007 });
  // saco acolchado en el tope y banderín
  mesh(cat, lumpy(capsule(0.04, 0.18, 6, 12), 0.06, 30), mSack, [0.075, 0.48, 0], [Math.PI / 2, 0, 0]);
  mesh(cat, roundedBox(0.05, 0.035, 0.008, 0.004, 1), M.flag, [0.1, 0.48, 0.12], [0, 0, 0]).userData.noOutline = true;
  // brazo con cuchara
  const arm = grp(cat, [-0.02, 0.17, 0]);
  mesh(arm, roundedBox(0.04, 0.42, 0.045, 0.012, 2), M.wood, [0, 0.2, 0]);
  bake(arm, M.steelD, (q) => { for (const y of [0.05, 0.3]) mesh(q, roundedBox(0.046, 0.02, 0.05, 0.004, 1), M.steelD, [0, y, 0]); }, { outline: 0.004 });
  mesh(arm, new THREE.SphereGeometry(0.075, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.wood, [0.03, 0.42, 0], [0, 0, -Math.PI / 2], [1, 0.6, 1]);
  const stone = mesh(arm, lumpy(sph(0.06, 16, 12), 0.15, 24, 3), mStone, [0.06, 0.42, 0]);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.07, 0.42, 0); arm.add(muzzle);
  // cuerda del torno al brazo
  const rope = limb(cat, 0.006, mRope, 0.2); rope.userData.noOutline = true;
  const ropeA = new THREE.Vector3(-0.18, 0.16, 0), ropeB = new THREE.Vector3();
  const ropeAnchor = new THREE.Object3D(); ropeAnchor.position.set(0, 0.3, 0); arm.add(ropeAnchor);

  // ---------- Artillero (detrás, lado lejano) ----------
  const op = grp(body, [-0.27, 0, -0.2]);
  op.scale.setScalar(0.9);
  const B = guard(op, M, {
    face: { eyeSize: 0.066, eyeY: -0.02, lid: 0.4, browMat: M.brow, browY: 0.24, browX: 0.38, browTilt: -0.2, browLen: 0.05, browThick: 0.016, noseR: 0.036, noseY: -0.2, blushMat: null },
  });
  const { torso, head, F, R } = B;
  const mouth = openMouth(F, { y: -0.42, w: 0.055, h: 0.035, open: 0.5, bottomTeeth: false });
  const helmet = modernHelmet(head, M, R, { p: [-0.02, R * 0.58, 0], r: [0, 0, 0.1], scale: 1.12, strap: false });
  // auriculares con micrófono
  bake(head, M.dark, (q) => {
    for (const s of [-1, 1]) mesh(q, cyl(0.045, 0.045, 0.04, 14), M.dark, [-0.01, -0.02, s * R * 1.02], [Math.PI / 2, 0, 0]);
    mesh(q, tube([[-0.01, -0.03, R * 1.04], [0.08, -0.1, R * 0.95], [0.15, -0.09, R * 0.65]], 0.006, 10, 4), M.dark);
  });
  mesh(head, sph(0.016, 8, 6), M.red, [0.155, -0.09, R * 0.62]).userData.noOutline = true;
  const handR = handBaked(op, M.skin, 0.046, 1);
  const handL = handBaked(op, M.skin, 0.046, -1);
  const lanyard = limb(body, 0.005, mRope, 0.2); lanyard.userData.noOutline = true;
  const pin = new THREE.Vector3(-0.1, 0.17, 0.02);
  const armR = makeArm(op, B.shR, handR, M.sleeve, M.skin, { r: 0.034, sleeve: 0.55, cuff: M.gold, cuffAt: 0.55, cuffR: 0.042 });
  const armL = makeArm(op, B.shL, handL, M.sleeve, M.skin, { r: 0.034, sleeve: 0.55, cuff: M.gold, cuffAt: 0.55, cuffR: 0.042 });

  finish(root, 0.011);
  report(root, 'catapulta');

  const st = actions({ shoot: 1.6, hurt: 0.3, place: 0.42 });
  const v = new THREE.Vector3(), w = new THREE.Vector3();
  const REST = 1.2;
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.2, 0); body.scale.set(1, 1, 1);
      op.position.set(-0.27, 0, -0.2); op.rotation.set(0, 0.25, 0);
      // idle: el artillero calcula la parábola con el pulgar, la catapulta cruje
      const br = Math.sin(t * 2.1);
      torso.rotation.set(0, 0, 0.05 + br * 0.02);
      head.rotation.set(Math.sin(t * 0.6) * 0.06, -0.2, 0.1 + Math.sin(t * 0.9) * 0.06);
      let a = REST + Math.sin(t * 3) * 0.015, blink = blinkAt(t, seed), mo = 0.35, mw = 1;
      let pull = 0, thumb = Math.max(0, Math.sin(t * 0.8)), stoneK = 1;
      cat.rotation.set(0, 0, 0); cat.position.y = 0;
      const s = st.get('shoot');
      if (s != null) {
        pull = kf(s, [[0, 0], [0.08, 1], [0.3, 0.6], [0.5, 0]]);
        a = kf(s, [[0, REST], [0.1, REST + 0.08], [0.2, -0.3], [0.26, -0.12], [0.34, -0.22], [0.5, -0.2], [1.45, REST]]);
        stoneK = s < 0.2 ? 1 : kf(s, [[0.2, 0], [1.25, 0], [1.45, 1]]);
        cat.rotation.z = kf(s, [[0, 0], [0.2, 0], [0.24, -0.08], [0.32, 0.04], [0.42, 0]]);
        cat.position.y = kf(s, [[0, 0], [0.2, 0], [0.25, 0.03], [0.34, 0]]);
        torso.rotation.z -= pull * 0.3;
        mo = kf(s, [[0, 0.35], [0.1, 1.2], [0.6, 1.1], [0.8, 0.5]]); mw = 1.2; thumb = 0;
        blink = s > 0.18 && s < 0.3 ? 0.8 : 0;
      }
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        op.rotation.z = kf(h, [[0, 0], [0.05, 0.16], [0.3, 0]]);
        blink = Math.max(blink, 0.9); mo = 1.3;
      } else op.rotation.z = 0;
      placePose(body, st.get('place'));
      arm.rotation.z = a;
      stone.visible = stoneK > 0.05; stone.scale.setScalar(Math.max(0.05, stoneK));
      F.blink(blink); mouth.set(mo, mw);
      // manos: derecha con la cuerda del gatillo, izquierda midiendo con el pulgar
      handR.position.set(0.17 - pull * 0.12, 0.3, 0.1); handR.rotation.set(0, 0, -0.3);
      handL.position.set(0.2 + thumb * 0.06, 0.42 + thumb * 0.12, -0.04); handL.rotation.set(0, 0, 1.2 * thumb);
      body.updateWorldMatrix(true, true);
      ropeAnchor.getWorldPosition(ropeB); cat.worldToLocal(ropeB); stretch(rope, ropeA, ropeB);
      handR.getWorldPosition(v); body.worldToLocal(v);
      w.copy(pin); cat.localToWorld(w); body.worldToLocal(w);
      stretch(lanyard, v, w);
      armR.solve(); armL.solve();
    },
  };
}

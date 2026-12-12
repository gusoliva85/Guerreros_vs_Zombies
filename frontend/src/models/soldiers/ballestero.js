// "Ballestero de Guardia" — guardia chibi de tabardo azul y oro con casco moderno y pluma de faisán,
// apuntando con una ballesta antigua... con mira láser. Guiña un ojo y saca la lengua al apuntar.
// `shoot` = suelta el virote (la cuerda chasquea) y recarga despacio dando vueltas a la manivela.
import {
  THREE, toon, glow, roundedBox, capsule, PAL,
  mesh, grp, sph, cyl, lathe, tube, torus, makeArm, limb, stretch,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { openMouth, setLid, report, leafGeo } from './_comun2.js';
import { handBaked } from './_comun3.js';
import { medMats, guard, modernHelmet, laserSight, bake } from './_medieval.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const M = medMats('ballestero', { hair: 0x7a4a22 });
  const mFeather = toon(0xd8502a, { rimStrength: 0.3 });
  const mFeather2 = toon(0x3a2a20);
  const mString = toon(0xf0e6c8, { rimStrength: 0 });
  const mFletch = toon(0xd8322a);

  // ---------- Cuerpo ----------
  const B = guard(body, M, {
    face: { eyeSize: 0.066, eyeY: -0.06, browMat: M.brow, browY: 0.2, browX: 0.4, browTilt: 0.25, browLen: 0.05, browThick: 0.014, noseR: 0.034, noseY: -0.26, blushMat: M.blush },
  });
  const { torso, chest, head, F, R } = B;
  const mouth = openMouth(F, { y: -0.42, x: -0.12, w: 0.045, h: 0.03, roll: 0.25, bottomTeeth: false, tongueOut: 0.12 });
  // Hombreras de malla (capelina) y carcaj de virotes a la cadera
  mesh(chest, new THREE.SphereGeometry(0.17, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.32), M.mail, [0, 0.165, 0], [0, 0, 0], [1, 0.9, 1.05]);
  const quiver = grp(torso, [-0.06, 0.04, 0.155], [0.35, 0, 0.3]);
  mesh(quiver, cyl(0.035, 0.03, 0.15, 14), M.leather, [0, 0.0, 0]);
  bake(quiver, mFletch, (q) => { for (let i = 0; i < 3; i++) { const a = i * 2.1; mesh(q, roundedBox(0.006, 0.035, 0.03, 0.003, 1), mFletch, [Math.cos(a) * 0.015, 0.1, Math.sin(a) * 0.015], [0, a, 0]); } }, { outline: 0.004 });
  // Radio moderna en el cinturón (anacronismo)
  const rad = grp(torso, [-0.13, 0.08, -0.06], [0, 0.6, 0]);
  mesh(rad, roundedBox(0.05, 0.08, 0.035, 0.012, 2), M.olive);
  // Cabeza: pelo, casco moderno con pluma de faisán
  mesh(head, new THREE.SphereGeometry(R * 1.02, 24, 10, -Math.PI * 0.6, Math.PI * 1.2, Math.PI * 0.35, Math.PI * 0.35), M.hair, [-0.005, 0, 0]);
  const helmet = modernHelmet(head, M, R, { p: [-0.02, R * 0.56, 0], r: [0.08, 0, 0.12], scale: 1.12 });
  const plume = grp(helmet, [-0.12, 0.1, 0.13], [0.3, 0, 0.55]);
  mesh(plume, leafGeo(0.26, 0.042, 10), mFeather, [0, 0.13, 0], [0, 0.4, 0.08], [1, 1, 1.6]);
  mesh(plume, capsule(0.0045, 0.24, 3, 6), mFeather2, [0.0, 0.13, 0.006], [0, 0, 0.05]).userData.noOutline = true;
  mesh(helmet, roundedBox(0.012, 0.045, 0.06, 0.004, 1), M.flag, [0.02, 0.07, 0.2], [0.3, -0.25, 0]).userData.noOutline = true;

  // ---------- Ballesta ----------
  const gunP = grp(torso, [0.16, 0.18, 0.06]);
  const gun = grp(gunP);
  // tablero (culata + tiller)
  bake(gun, M.wood, (q) => {
    mesh(q, roundedBox(0.4, 0.05, 0.055, 0.02, 2), M.wood, [0.06, 0, 0]);
    mesh(q, roundedBox(0.11, 0.085, 0.06, 0.028, 2), M.wood, [-0.13, -0.02, 0], [0, 0, 0.18]);
  });
  bake(gun, M.steelD, (q) => {
    for (const x of [-0.04, 0.12, 0.2]) mesh(q, torus(0.034, 0.006, 5, 16), M.steelD, [x, 0, 0], [0, Math.PI / 2, 0], [1, 0.85, 1]);
    mesh(q, roundedBox(0.014, 0.04, 0.012, 0.004, 1), M.steelD, [-0.02, -0.04, 0], [0, 0, 0.3]); // gatillo
    mesh(q, torus(0.035, 0.007, 6, 16), M.steelD, [0.3, -0.005, 0], [Math.PI / 2, 0, 0], [1, 1.25, 1]); // estribo
    mesh(q, cyl(0.022, 0.022, 0.02, 14), M.steelD, [-0.17, 0, -0.045], [Math.PI / 2, 0, 0]); // eje de la manivela
  }, { outline: 0.005 });
  // arco de acero (pala)
  const prodPts = [[0.23, 0.0, -0.24], [0.255, 0.0, -0.13], [0.265, 0.0, 0], [0.255, 0.0, 0.13], [0.23, 0.0, 0.24]];
  const prod = mesh(gun, tube(prodPts, 0.014, 24, 8), M.steel);
  mesh(gun, roundedBox(0.04, 0.05, 0.07, 0.012, 2), M.steelD, [0.255, 0, 0]);
  // cuerda (dos tramos estirables)
  const tipA = new THREE.Vector3(0.23, 0.012, -0.24), tipB = new THREE.Vector3(0.23, 0.012, 0.24), nock = new THREE.Vector3();
  const strA = limb(gun, 0.005, mString, 0.2), strB = limb(gun, 0.005, mString, 0.2);
  strA.userData.noOutline = strB.userData.noOutline = true;
  // virote
  const bolt = grp(gun, [0.1, 0.035, 0]);
  mesh(bolt, cyl(0.007, 0.007, 0.24, 8), M.woodD, [0, 0, 0], [0, 0, Math.PI / 2]);
  mesh(bolt, new THREE.ConeGeometry(0.016, 0.045, 8), M.steel, [0.14, 0, 0], [0, 0, -Math.PI / 2]);
  bake(bolt, mFletch, (q) => { for (const a of [0, 2.1, 4.2]) mesh(q, roundedBox(0.05, 0.022, 0.004, 0.002, 1), mFletch, [-0.1, Math.cos(a) * 0.012, Math.sin(a) * 0.012], [a, 0, 0]); }, { outline: 0.004 });
  // manivela (cranequín) en la culata
  const crank = grp(gun, [-0.17, 0.0, -0.045]);
  const crankArm = grp(crank, [0, 0, -0.014]);
  bake(crankArm, M.steel, (q) => {
    mesh(q, roundedBox(0.012, 0.07, 0.01, 0.004, 1), M.steel, [0, 0.03, 0]);
    mesh(q, cyl(0.009, 0.009, 0.03, 8), M.steel, [0, 0.062, -0.015], [Math.PI / 2, 0, 0]);
  }, { outline: 0.005 });
  // mira láser moderna con su haz
  const laser = laserSight(gun, M, [0.13, 0.055, 0], { beam: 1.6, scale: 1.3 });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.3, 0.035, 0); gun.add(muzzle);

  // ---------- Brazos ----------
  const handR = handBaked(body, M.skin, 0.048, 1);
  const handL = handBaked(body, M.skin, 0.048, -1);
  const armR = makeArm(body, B.shR, handR, M.mail, M.skin, { r: 0.036, sleeve: 0.55, cuff: M.leather, cuffAt: 0.55, cuffR: 0.046 });
  const armL = makeArm(body, B.shL, handL, M.mail, M.skin, { r: 0.036, sleeve: 0.55, cuff: M.leather, cuffAt: 0.55, cuffR: 0.046 });
  const gripR = new THREE.Object3D(); gripR.position.set(-0.08, -0.045, 0.045); gun.add(gripR);
  const gripL = new THREE.Object3D(); gripL.position.set(0.12, -0.04, -0.035); gun.add(gripL);
  const crankHand = new THREE.Object3D(); crankHand.position.set(0, 0.062, -0.04); crankArm.add(crankHand);

  finish(root, 0.011);
  report(root, 'ballestero');

  // ---------- Animación ----------
  const SHOT = 1.5;
  const st = actions({ shoot: SHOT, hurt: 0.3, place: 0.42 });
  const v = new THREE.Vector3();
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.35, 0); body.scale.set(1, 1, 1);
      const br = Math.sin(t * 2.2);
      torso.scale.set(1 + br * 0.01, 1 + br * 0.02, 1 + br * 0.01);
      torso.rotation.set(0, 0, -0.05 + br * 0.015);
      gunP.position.set(0.17, 0.23 + br * 0.006, 0.08);
      gunP.rotation.set(0.0, 0.12, 0.02 + Math.sin(t * 1.1) * 0.025);
      // idle: apunta con un ojo cerrado, se le escapa la lengua, la pluma se mece
      head.rotation.set(0.05, -0.32 + Math.sin(t * 0.5) * 0.06, -0.1 + br * 0.02);
      plume.rotation.set(0.3 + Math.sin(t * 2.6) * 0.12, 0, 0.55 + Math.sin(t * 1.9) * 0.08);
      let blink = blinkAt(t, seed), squint = 0.75 + Math.sin(t * 0.7) * 0.15, mo = 0.35, mw = 1;
      let draw = 1, boltIn = 1, crankA = 0, onCrank = 0, laserK = 1 + Math.sin(t * 9) * 0.15;

      const s = st.get('shoot');
      if (s != null) {
        // disparo: la cuerda chasquea, el virote sale, retroceso; luego recarga lenta con la manivela
        draw = kf(s, [[0, 1], [0.03, 0], [0.45, 0], [1.3, 1], [1.5, 1]]);
        boltIn = s < 0.03 ? 1 : kf(s, [[0.03, 0], [1.3, 0], [1.45, 1]]);
        const kick = kf(s, [[0, 0], [0.04, 1], [0.18, 0.2], [0.3, 0]]);
        gunP.rotation.z += kick * 0.35; gunP.position.x -= kick * 0.05;
        body.rotation.z += kick * 0.12; body.position.x -= kick * 0.02;
        onCrank = kf(s, [[0, 0], [0.3, 0], [0.42, 1], [1.28, 1], [1.4, 0]]);
        crankA = s > 0.42 ? (s - 0.42) * 16 : 0;
        gunP.rotation.z -= onCrank * 0.75; gunP.position.y -= onCrank * 0.03; gunP.position.x += onCrank * 0.03;
        torso.rotation.z -= onCrank * 0.12;
        head.rotation.z -= onCrank * 0.25;
        squint = kf(s, [[0, squint], [0.04, 0], [0.3, 0], [0.42, 0.5], [1.3, 0.5], [1.5, squint]]);
        mo = kf(s, [[0, 0.35], [0.04, 1.1], [0.3, 0.8], [0.45, 0.3], [1.5, 0.35]]);
        laserK = s < 0.25 ? 2.2 : laserK;
        torso.scale.y *= 1 + wobble(s, 30, 9) * 0.04;
      }
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.16], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]]));
        squint = 0; mo = 1.3; mw = 1.2;
        helmet.position.y = R * 0.56 + kf(h, [[0, 0], [0.06, 0.05], [0.2, 0]]);
      } else helmet.position.y = R * 0.56;
      if (placePose(body, st.get('place'))) blink = Math.max(blink, st.get('place') < 0.15 ? 0.7 : 0);

      // cuerda y virote
      nock.set(0.23 - draw * 0.17, 0.012, 0);
      stretch(strA, tipA, nock); stretch(strB, nock, tipB);
      prod.scale.set(1, 1, 1 + (1 - draw) * 0.04);
      bolt.position.x = 0.1 - (1 - boltIn) * 0.18; bolt.visible = boltIn > 0.05; bolt.scale.setScalar(Math.max(0.05, boltIn));
      crankArm.rotation.z = -crankA;
      laser.dot.scale.setScalar(laserK); laser.beam.material.opacity = 0.3 * laserK;
      // cara: guiño de puntería (ojo cerca de la cámara abierto, el otro cerrado)
      F.blink(blink);
      setLid(F, 0, Math.max(blink, 0.1)); setLid(F, 1, Math.max(blink, squint));
      F.brows[1].rotation.z = F.brows[1].userData.baseRoll - squint * 0.3;
      mouth.set(mo, mw);
      // manos
      body.updateWorldMatrix(true, true);
      gripR.getWorldPosition(v); body.worldToLocal(v);
      if (onCrank > 0) { const w = new THREE.Vector3(); crankHand.getWorldPosition(w); body.worldToLocal(w); v.lerp(w, onCrank); }
      handR.position.copy(v); handR.rotation.set(0, 0, -0.3);
      gripL.getWorldPosition(v); body.worldToLocal(v); handL.position.copy(v); handL.rotation.set(0, 0, 0.2);
      armR.solve(); armL.solve();
    },
  };
}

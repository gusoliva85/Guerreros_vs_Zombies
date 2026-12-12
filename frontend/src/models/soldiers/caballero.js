// "Caballero Acorazado" — caballero chibi con armadura completa, tabardo heráldico, yelmo con la visera
// levantada (se le ve la cara de héroe con mentón partido), penacho, radio de campaña a la espalda
// y parche de bandera en la hombrera. Espada bastarda al hombro.
// `shoot` = mandoble hacia +X; `shoot_back` = tajo de revés hacia atrás.
import {
  THREE, toon, roundedBox, capsule, radio,
  mesh, grp, sph, cyl, lathe, tube, torus, makeArm,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { report, openMouth, sparkleGeo } from './_comun2.js';
import { handBaked } from './_comun3.js';
import { medMats, guard, bake, HER, plateTex } from './_medieval.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const M = medMats('caballero', { hair: 0xd8a040, skin: 0xf2c09a, tabard: { a: HER.blue, b: HER.gold, crestV: 0.5, crestS: 0.16 } });
  M.steel = toon(0x9ea9bd, { rim: 0xffffff, rimStrength: 0.5 });
  M.steelT = toon(0xc4cad8, { map: plateTex('caballero'), rim: 0xffffff, rimStrength: 0.45 });
  const mPlume = toon(0xd8322a, { rimStrength: 0.3 });
  const mSpark = toon(0xffffff, { emissive: 0xffffff, rimStrength: 0 });

  // ---------- Cuerpo acorazado ----------
  const B = guard(body, M, {
    girth: 1.12, greaves: true, legMat: M.steelD, torsoMat: M.steelT, skirt: false, bootScale: 1.1,
    prof: [[0, -0.02], [0.11, -0.02], [0.15, 0.03], [0.165, 0.11], [0.16, 0.18], [0.13, 0.23], [0.075, 0.265], [0, 0.275]],
    face: { eyeSize: 0.06, eyeY: -0.06, lid: 0.45, lidTilt: 0.2, browMat: M.brow, browY: 0.17, browX: 0.38, browTilt: 0.3, browLen: 0.06, browThick: 0.018, noseR: 0.036, noseY: -0.24, blushMat: M.blush },
  });
  const { torso, chest, head, F, R, prof } = B;
  // tabardo sobre la placa (delante) + faldar de lamas
  const tp = prof.slice(1, 5).map(([r, y]) => [r + 0.012, y]);
  mesh(chest, lathe([[tp[0][0] + 0.025, -0.08], ...tp], 14, Math.PI / 2 - 0.8, 1.6), M.tabard, [0, 0, 0], [0, 0, 0], [1.12, 1, 1.18]).material.side = THREE.DoubleSide;
  bake(chest, M.steel, (q) => {
    for (let i = 0; i < 2; i++) mesh(q, cyl(0.148 + i * 0.008, 0.155 + i * 0.008, 0.028, 24, true), M.steel, [0, 0.01 - i * 0.024, 0], [0, 0, 0], [1.08, 1, 1.12]);
    // gorjal
    mesh(q, cyl(0.085, 0.11, 0.05, 20), M.steel, [0.01, 0.265, 0]);
  }, { outline: 0.008 }).material.side = THREE.DoubleSide;
  // hombreras con ribete dorado; parche de bandera en la cercana a cámara
  const pads = [];
  for (const s of [-1, 1]) {
    const p = grp(chest, [0, 0.225, s * 0.165], [s * 0.45, 0, 0]);
    mesh(p, new THREE.SphereGeometry(0.085, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), M.steel, [0, 0, 0], [0, 0, 0], [1.1, 0.8, 1]);
    mesh(p, torus(0.088, 0.008, 5, 24), M.gold, [0, 0.003, 0], [Math.PI / 2, 0, 0], [1.1, 1, 1]).userData.noOutline = true;
    pads.push(p);
  }
  mesh(pads[1], roundedBox(0.06, 0.008, 0.045, 0.004, 1), M.flag, [0.0, 0.066, 0.0], [0, 0, 0]).userData.noOutline = true;
  // radio de campaña a la espalda (anacronismo)
  const rad = radio(chest, M.olive, M.dark, [-0.19, 0.15, -0.03], [0, 0, 0.1]);
  // mentón heroico y boca segura
  const mouth = openMouth(F, { y: -0.4, x: -0.05, w: 0.05, h: 0.03, roll: 0.18, bottomTeeth: false, open: 0.35 });
  // ---------- Yelmo con visera levantada ----------
  const helm = grp(head, [0, 0.005, 0]);
  const HR = R * 1.12;
  // casquete: deja libre la ventana de la cara (+X)
  mesh(helm, new THREE.SphereGeometry(HR, 28, 16, Math.PI + 0.95, Math.PI * 2 - 1.9, 0, Math.PI * 0.78), M.steelT);
  mesh(helm, new THREE.SphereGeometry(HR, 28, 8, Math.PI - 0.95, 1.9, 0, Math.PI * 0.27), M.steelT);
  // cresta, visera levantada y penacho
  mesh(helm, roundedBox(0.3, 0.035, 0.022, 0.01, 2), M.steel, [-0.02, HR * 0.92, 0], [0, 0, 0.1]);
  const visor = grp(helm, [0, 0, 0], [0, 0, 0.85]);
  mesh(visor, new THREE.SphereGeometry(HR * 1.06, 24, 8, Math.PI - 1.0, 2.0, Math.PI * 0.27, Math.PI * 0.28), M.steel);
  bake(visor, M.dark, (q) => { for (const z of [-0.05, 0.05]) mesh(q, roundedBox(0.01, 0.012, 0.07, 0.004, 1), M.dark, [HR * 1.02, HR * 0.1, z * 1.2], [0, 0, 0.3]); });
  const plume = grp(helm, [-0.08, HR * 0.95, 0], [0, 0, 0.5]);
  bake(plume, mPlume, (q) => {
    for (let i = 0; i < 4; i++) mesh(q, capsule(0.03 - i * 0.003, 0.12, 5, 10), mPlume, [-0.02 - i * 0.035, 0.08 - i * 0.025, (i % 2 ? 1 : -1) * 0.012], [0, 0, 0.6 + i * 0.35]);
  });
  // antena de la radio integrada en el yelmo
  mesh(helm, cyl(0.004, 0.003, 0.2, 5), M.dark, [-0.05, HR * 0.9, -HR * 0.5], [-0.3, 0, 0.3]).userData.noOutline = true;

  // ---------- Espada bastarda ----------
  const swordP = grp(torso, [0.15, 0.17, 0.09]);
  const sword = grp(swordP);
  mesh(sword, cyl(0.016, 0.018, 0.14, 10), M.leather, [0, 0.0, 0]);
  bake(sword, M.gold, (q) => {
    mesh(q, roundedBox(0.035, 0.03, 0.2, 0.012, 2), M.gold, [0, 0.085, 0]);
    mesh(q, sph(0.026, 12, 10), M.gold, [0, -0.085, 0]);
  }, { outline: 0.007 });
  const blade = mesh(sword, lathe([[0, 0], [0.045, 0.012], [0.04, 0.5], [0.0, 0.62]], 4), M.steel, [0, 0.1, 0], [0, Math.PI / 4, 0], [1, 1, 0.45]);
  blade.userData.outlineThickness = 0.009;
  mesh(sword, roundedBox(0.006, 0.42, 0.012, 0.002, 1), M.steelD, [0, 0.34, 0.0]).userData.noOutline = true;
  const spark = mesh(sword, sparkleGeo(0.06), mSpark, [0, 0.55, 0.03]); spark.userData.noOutline = true;
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.68, 0); sword.add(muzzle);
  // trazo del mandoble
  const mTrail = toon(0xffffff, { transparent: true, opacity: 0.5, emissive: 0xc8e0ff, rimStrength: 0, side: THREE.DoubleSide });
  const trailP = grp(torso, [0.15, 0.17, 0.09], [0.15, 0, 0]);
  const trail = mesh(trailP, new THREE.RingGeometry(0.42, 0.72, 24, 1, -0.1, 2.2), mTrail, [0, 0, 0.02]);
  trail.userData.noOutline = true; trail.visible = false;

  // ---------- Brazos con guanteletes ----------
  const handR = handBaked(sword, M.steel, 0.052, 1, [0.0, -0.03, 0.03]);
  const handL = handBaked(sword, M.steel, 0.052, -1, [0.0, 0.04, -0.03]);
  handR.rotation.set(Math.PI / 2, 0, -Math.PI / 2); handL.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
  const armR = makeArm(body, B.shR, handR, M.steel, M.mail, { r: 0.04, sleeve: 0.5, cuff: M.gold, cuffAt: 0.5, cuffR: 0.052 });
  const armL = makeArm(body, B.shL, handL, M.steel, M.mail, { r: 0.04, sleeve: 0.5, cuff: M.gold, cuffAt: 0.5, cuffR: 0.052 });

  finish(root, 0.011);
  report(root, 'caballero');

  const st = actions({ shoot: 0.42, shoot_back: 0.46, hurt: 0.3, place: 0.42 });
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.3, 0); body.scale.set(1, 1, 1);
      const br = Math.sin(t * 1.6);
      torso.scale.set(1 + br * 0.01, 1 + br * 0.018, 1 + br * 0.01);
      torso.rotation.set(0, 0, -0.03 + br * 0.01);
      // idle: espada al hombro, pecho henchido, la visera se le cae y la vuelve a subir
      swordP.position.set(0.15, 0.17, 0.09);
      swordP.rotation.set(0.15, 0, 0.75 + br * 0.04);
      head.rotation.set(0, -0.25, -0.03 + br * 0.02);
      const cyc = (t % 6.5) / 6.5;
      let vis = 0.85;
      if (cyc > 0.7) vis = kf(cyc, [[0.7, 0.85], [0.74, 0.05], [0.9, 0.05], [0.94, 1.0], [0.97, 0.8], [1, 0.85]]);
      let blink = blinkAt(t, seed), mo = 0.35, mw = 1;
      if (cyc > 0.74 && cyc < 0.92) { blink = 0; mo = 0.8; }
      plume.rotation.z = 0.5 + Math.sin(t * 2.3) * 0.08;
      trail.visible = false; spark.visible = false;
      const s = st.get('shoot');
      if (s != null) {
        const a = kf(s, [[0, 0.75], [0.1, 1.6], [0.2, -1.5], [0.3, -1.35], [0.42, 0.75]]);
        swordP.rotation.z = a;
        swordP.position.x += kf(s, [[0, 0], [0.2, 0.08], [0.42, 0]]);
        torso.rotation.z -= kf(s, [[0, 0], [0.1, -0.12], [0.2, 0.25], [0.42, 0]]);
        torso.rotation.y += kf(s, [[0, 0], [0.1, -0.2], [0.2, 0.25], [0.42, 0]]);
        body.scale.y *= kf(s, [[0, 1], [0.1, 1.05], [0.2, 0.92], [0.3, 1.02], [0.42, 1]]);
        if (s > 0.12 && s < 0.26) { trail.visible = true; mTrail.opacity = 0.6 * (1 - (s - 0.12) / 0.14); }
        spark.visible = s > 0.2 && s < 0.3;
        mo = 1.1; mw = 1.2; blink = 0; vis = Math.min(vis, 0.95);
      }
      const b = st.get('shoot_back');
      if (b != null) {
        const turn = kf(b, [[0, 0], [0.1, 1], [0.32, 1], [0.46, 0]]);
        body.rotation.y += turn * Math.PI;
        swordP.rotation.z = kf(b, [[0, 0.75], [0.12, 1.6], [0.22, -1.5], [0.32, -1.3], [0.46, 0.75]]);
        if (b > 0.14 && b < 0.28) { trail.visible = true; mTrail.opacity = 0.6 * (1 - (b - 0.14) / 0.14); }
        mo = 1.1; mw = 1.2;
      }
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 50, 9) * 0.025;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.1], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]]));
        vis = kf(h, [[0, 0.85], [0.06, 0.1], [0.3, 0.6]]); mo = 1.2;
      }
      placePose(body, st.get('place'));
      visor.rotation.z = vis;
      rad.ant.rotation.z = Math.sin(t * 4) * 0.1;
      F.blink(blink);
      mouth.set(mo, mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

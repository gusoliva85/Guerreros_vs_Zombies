// "Lupa Solar" — técnico futurista con gafas de soldador junto a una lupa GIGANTE montada en un soporte
// motorizado. La lupa concentra un rayo de sol en un punto ardiente delante de ella.
// `shoot` (0.5 s): cae un haz de sol sobre la lupa, el foco se pone al rojo blanco y el técnico se baja
// las gafas; muzzle en el foco. En idle limpia la lente con un trapo y ajusta la rueda.
import {
  THREE, toon, glow, roundedBox, capsule, PAL,
  mesh, grp, sph, cyl, torus, lathe, makeArm, mitten, starGeo,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, rivets,
} from './_comun.js';
import { NEON, futMats, trooper, holo } from './_futuro.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const M = futMats('lupa', { accent: NEON.yellow, accent2: NEON.cyan });
  const mHair = toon(0x2a2a3a, { rim: 0x8ab0ff, rimStrength: 0.4 });
  const mGoggle = toon(0x1a2a20, { rim: 0x9affa0, rimStrength: 0.9 });
  const mBrass = toon(PAL.brass, { rimStrength: 0.5 });
  const mGlass = toon(0xbfefff, { transparent: true, opacity: 0.35, rim: 0xffffff, rimStrength: 1.0, emissive: 0x103040 });
  const mGlove = toon(0x3a3e4a, { rimStrength: 0.35 });
  const mCloth = toon(0xd8c84a, { side: THREE.DoubleSide });
  const mSun = holo(0xffe680, 0.35, 1.3);
  const mFocus = glow(0xfff2c0, 3.0, { transparent: true, depthWrite: false, additive: true });
  const mFocusO = glow(0xffa030, 2.0, { transparent: true, opacity: 0.6, depthWrite: false, additive: true });

  // ---------- Técnico (atrás, a la izquierda) ----------
  const tech = grp(body, [-0.16, 0, 0.2]);
  tech.scale.setScalar(0.85);
  const H = trooper(tech, M, {
    hipY: 0.16, gap: 0.08, legR: 0.052, helmet: null, shoulderPads: false,
    profile: [[0, 0], [0.11, 0], [0.145, 0.04], [0.155, 0.11], [0.15, 0.18], [0.124, 0.24], [0.072, 0.27], [0, 0.28]],
    R: 0.185, headY: 0.17,
    face: {
      eyeSize: 0.05, eyeGap: 0.066, eyeY: 0.08, iris: 0x3a5a2a, lidMat: M.skin, lid: 0.25,
      browMat: mHair, browY: 0.42, browX: 0.36, browTilt: 0.15, browLen: 0.06, browThick: 0.02,
      noseR: 0.034, noseY: -0.12, earR: 0.048,
      mouth: 'smile', mouthY: -0.42, mouthW: 0.05,
    },
    shoulder: [0, 0.222, 0.15],
  });
  const { torso, chest, head, F } = H;
  const R = H.R;
  // pelo despeinado (científico) y gafas de soldador sobre la frente
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; mesh(head, new THREE.ConeGeometry(0.04, 0.1, 6), mHair, [Math.cos(a) * R * 0.55 - 0.03, R * 0.78, Math.sin(a) * R * 0.55], [Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7]); }
  const gog = grp(head, [0, 0, 0]);
  mesh(gog, torus(R * 1.02, 0.012, 6, 40), M.dark, [0, 0, 0], [Math.PI / 2, 0, 0]);
  const gogF = grp(gog, [R * 0.95, 0, 0]);
  for (const sz of [-1, 1]) {
    mesh(gogF, cyl(0.042, 0.046, 0.04, 18), M.grey, [0.0, 0, sz * 0.055], [0, 0, Math.PI / 2]);
    mesh(gogF, cyl(0.036, 0.036, 0.006, 18), mGoggle, [0.022, 0, sz * 0.055], [0, 0, Math.PI / 2]).userData.noOutline = true;
  }
  // bata-armadura (faldón)
  mesh(torso, new THREE.CylinderGeometry(0.15, 0.19, 0.14, 24, 1, true, Math.PI * 0.62, Math.PI * 1.76), toon(0xe4e8ee, { side: THREE.DoubleSide, rim: 0xc8f4ff, rimStrength: 0.3 }), [0, -0.04, 0]);
  // bolígrafos en el bolsillo
  for (let i = 0; i < 3; i++) mesh(chest, cyl(0.005, 0.005, 0.05, 6), [M.neon, M.neon2, M.grey][i], [0.15, 0.2, 0.05 + i * 0.014]).userData.noOutline = true;

  // ---------- Lupa gigante en soporte ----------
  const stand = grp(body, [0.14, 0, -0.1]);
  for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.3; mesh(stand, capsule(0.014, 0.22, 4, 8), M.grey, [Math.cos(a) * 0.09, 0.11, Math.sin(a) * 0.09], [-Math.sin(a) * 0.6, 0, Math.cos(a) * 0.6]); mesh(stand, sph(0.02, 8, 6), M.dark, [Math.cos(a) * 0.16, 0.01, Math.sin(a) * 0.16]); }
  mesh(stand, cyl(0.03, 0.04, 0.08, 16), M.armor, [0, 0.22, 0]);
  mesh(stand, cyl(0.02, 0.02, 0.18, 12), M.grey, [0, 0.33, 0]);
  const yaw = grp(stand, [0, 0.42, 0]);
  mesh(yaw, cyl(0.04, 0.04, 0.03, 18), M.dark, [0, 0, 0]);
  const yoke = grp(yaw, [0, 0.02, 0]);
  for (const sz of [-1, 1]) mesh(yoke, roundedBox(0.03, 0.2, 0.025, 0.01, 2), M.armor, [0, 0.1, sz * 0.24]);
  mesh(yoke, roundedBox(0.03, 0.025, 0.5, 0.01, 2), M.armor, [0, 0.0, 0]);
  const tilt = grp(yoke, [0, 0.18, 0]);
  const lens = grp(tilt, [0, 0, 0], [0, 0, 0]); lens.scale.setScalar(0.8);
  mesh(lens, torus(0.22, 0.026, 12, 48), M.armor, [0, 0, 0], [0, Math.PI / 2, 0]);
  mesh(lens, torus(0.22, 0.008, 6, 48), M.neon, [0.022, 0, 0], [0, Math.PI / 2, 0]).userData.noOutline = true;
  mesh(lens, lathe([[0, -0.03], [0.21, -0.004], [0.21, 0.004], [0, 0.03]], 40), mGlass, [0, 0, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  for (const sz of [-1, 1]) mesh(lens, cyl(0.026, 0.026, 0.04, 14), mBrass, [0, 0, sz * 0.235], [Math.PI / 2, 0, 0]);
  rivets(lens, M.grey, [[0.02, 0.22, 0], [0.02, -0.22, 0]], 0.008);
  // destello en la lente
  const glint = mesh(lens, starGeo(0.05, 0.012, 4), glow(0xffffff, 1.6, { transparent: true, depthWrite: false }), [0.03, 0.1, 0.1], [0, Math.PI / 2, 0]);
  glint.userData.noOutline = true;
  // rueda de ajuste
  const knob = grp(yoke, [0, 0.18, 0.27]);
  mesh(knob, cyl(0.035, 0.035, 0.02, 16), M.dark, [0, 0, 0], [Math.PI / 2, 0, 0]);
  mesh(knob, cyl(0.008, 0.008, 0.05, 8), M.neon2, [0.02, 0.02, 0.01], [Math.PI / 2, 0, 0]).userData.noOutline = true;
  // haz de sol (desde arriba) y foco
  const sun = mesh(lens, new THREE.CylinderGeometry(0.21, 0.21, 0.7, 24, 1, true), mSun, [-0.4, 0.15, 0], [0, 0, 1.1]);
  sun.userData.noOutline = true;
  const cone = mesh(lens, new THREE.ConeGeometry(0.2, 0.3, 24, 1, true), holo(0xffd860, 0.4, 1.4), [0.17, 0, 0], [0, 0, Math.PI / 2]);
  cone.userData.noOutline = true;
  const focus = grp(lens, [0.33, 0, 0]);
  const fCore = mesh(focus, sph(0.03, 12, 8), mFocus); fCore.userData.noOutline = true;
  const fStar = mesh(focus, starGeo(0.09, 0.02, 8), mFocusO, [0, 0, 0], [0, Math.PI / 2, 0]); fStar.userData.noOutline = true;
  const muzzle = new THREE.Object3D(); focus.add(muzzle);

  // ---------- Manos ----------
  const handR = mitten(body, mGlove, 0.042, 1, [0, 0, 0], {});
  const handL = mitten(body, mGlove, 0.042, -1, [0, 0, 0], {});
  const cloth = mesh(handL, roundedBox(0.07, 0.06, 0.006, 0.003, 1), mCloth, [0.04, -0.02, 0], [0.3, 0, 0.4]);
  const armR = makeArm(tech, H.shR, handR, M.suit, M.suit, { r: 0.04, sleeve: 0.5, sleeveR: 1.15, cuff: M.neon });
  const armL = makeArm(tech, H.shL, handL, M.suit, M.suit, { r: 0.04, sleeve: 0.5, sleeveR: 1.15, cuff: M.neon });

  finish(root);

  const S = actions({ shoot: 0.5, hurt: 0.3, place: 0.42 });
  const v = new THREE.Vector3();
  return {
    root, muzzle, play: S.play,
    update(dt) {
      S.tick(dt);
      const t = S.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.2, 0); body.scale.set(1, 1, 1);
      // --- idle: limpia la lente (con aliento y trapo) / gira la rueda ---
      const cyc = (t % 6) / 6;
      const wipe = kf(cyc, [[0, 0], [0.45, 0], [0.52, 1], [0.85, 1], [0.92, 0], [1, 0]]);
      torso.rotation.set(0, 0, -0.04 - wipe * 0.12 + Math.sin(t * 1.5) * 0.02);
      head.rotation.set(Math.sin(t * 1.1) * 0.05, -0.1 - wipe * 0.25, -0.05 + wipe * 0.05);
      tilt.rotation.set(0, 0, 0.12 + Math.sin(t * 0.7) * 0.03);
      knob.rotation.z = t * 0.8;
      glint.visible = wipe > 0.8 || (t % 3) < 0.25;
      glint.scale.setScalar(0.6 + Math.abs(Math.sin(t * 8)) * 0.6);
      // manos: derecha en la rueda; izquierda limpia la lente en círculos
      knob.updateWorldMatrix(true, false);
      lens.updateWorldMatrix(true, false);
      const pL = new THREE.Vector3(0.03, 0.05 + Math.sin(t * 9) * 0.06 * wipe, -0.12 + Math.cos(t * 9) * 0.06 * wipe);
      lens.localToWorld(pL); body.worldToLocal(pL);
      const rest = new THREE.Vector3(0.0, 0.3, -0.1);
      handL.position.copy(rest.lerp(pL, wipe));
      cloth.visible = wipe > 0.1;
      const pR = new THREE.Vector3(-0.02, 0, 0.04); knob.localToWorld(pR); body.worldToLocal(pR);
      handR.position.copy(pR); handR.rotation.set(0, 0, t * 0.8);
      let blink = blinkAt(t, seed), mouthS = 0.7;
      gogF.position.set(R * 0.95, 0, 0); gog.rotation.set(0, 0, 0.75);
      sun.visible = false; cone.visible = false; focus.visible = false;
      const s = S.get('shoot');
      if (s != null) {
        const k = kf(s, [[0, 0], [0.08, 1], [0.35, 1], [0.5, 0]]);
        sun.visible = cone.visible = focus.visible = k > 0.02;
        mSun.opacity = 0.35 * k; cone.material.opacity = 0.4 * k;
        focus.scale.setScalar(0.4 + k * 1.0 + Math.sin(t * 60) * 0.1 * k);
        fStar.rotation.x = t * 10;
        gog.rotation.z = 0.75 - k * 0.75; // se baja las gafas
        mouthS = 1.1; head.rotation.z -= k * 0.1;
      }
      const h = S.get('hurt');
      if (h != null) {
        tech.position.z = 0.2 + wobble(h, 55, 9) * 0.03;
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]]));
        mouthS = 1.4; stand.rotation.z = wobble(h, 40, 8) * 0.04;
      } else { tech.position.z = 0.2; stand.rotation.z = 0; }
      placePose(body, S.get('place'));
      F.blink(blink);
      F.mouth.scale.set(1, mouthS, 1);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

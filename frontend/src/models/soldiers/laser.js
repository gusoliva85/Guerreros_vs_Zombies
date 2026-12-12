// "Técnico Láser" — cañón láser blanco sobre trípode (bobinas que se encienden en cascada, aletas de
// refrigeración, lente roja) y un técnico con visor rojo traslúcido y tableta que lo apunta.
// `shoot` (0.45 s): las bobinas se encienden hacia la boca, destello en la lente, retroceso, el técnico
// celebra ("¡pium!"). muzzle en la lente.
import {
  THREE, toon, glow, roundedBox, capsule, PAL,
  mesh, grp, sph, cyl, torus, makeArm, mitten, starGeo,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, rivets,
} from './_comun.js';
import { NEON, futMats, trooper, neonTube, holoScreenTex, holo } from './_futuro.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const M = futMats('laser', { accent: NEON.red, accent2: NEON.cyan, visorColor: 0xff3060 });
  const mHair = toon(0x3a2a1a, { rim: 0x9a8aff, rimStrength: 0.4 });
  const mGlove = toon(0x3a3e4a, { rimStrength: 0.35 });
  const mLens = glow(NEON.red, 1.4);
  const mFlash = glow(0xffd0d8, 3.0, { transparent: true, depthWrite: false, additive: true });
  const mBeam = glow(NEON.red, 2.5, { transparent: true, opacity: 0.9, depthWrite: false, additive: true });
  const mTab = holo(NEON.cyan, 0.6, 1.1); mTab.map = holoScreenTex('laserTab', ['OBJETIVO', 0.9, 'PIUM', 0.4]); mTab.side = THREE.DoubleSide;

  // ---------- Cañón en trípode ----------
  const rig = grp(body, [0.1, 0, -0.08]);
  for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5; mesh(rig, capsule(0.014, 0.26, 4, 8), M.grey, [Math.cos(a) * 0.09, 0.13, Math.sin(a) * 0.09], [-Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5]); mesh(rig, sph(0.02, 8, 6), M.dark, [Math.cos(a) * 0.16, 0.01, Math.sin(a) * 0.16]); }
  mesh(rig, cyl(0.035, 0.04, 0.08, 16), M.armor, [0, 0.27, 0]);
  const pivot = grp(rig, [0, 0.36, 0]);
  mesh(pivot, sph(0.05, 16, 12), M.dark);
  const gun = grp(pivot, [0, 0.03, 0], [0, 0, 0.08]);
  const recoil = grp(gun);
  mesh(recoil, roundedBox(0.2, 0.12, 0.12, 0.04, 3), M.armor, [-0.04, 0.0, 0]);
  mesh(recoil, cyl(0.045, 0.05, 0.3, 20), M.plate, [0.2, 0, 0], [0, 0, Math.PI / 2]);
  const coils = [];
  for (let i = 0; i < 4; i++) { const c = mesh(recoil, torus(0.055, 0.012, 8, 24), M.dark, [0.11 + i * 0.06, 0, 0], [0, Math.PI / 2, 0]); coils.push(c); }
  mesh(recoil, cyl(0.06, 0.05, 0.05, 20), M.armor, [0.37, 0, 0], [0, 0, Math.PI / 2]);
  const lens = mesh(recoil, sph(0.04, 16, 12), mLens, [0.395, 0, 0], [0, 0, 0], [0.4, 1, 1]); lens.userData.noOutline = true;
  for (let i = 0; i < 4; i++) mesh(recoil, roundedBox(0.03, 0.035, 0.14, 0.006, 1), M.grey, [-0.1 + i * 0.04, 0.07, 0]).userData.outlineThickness = 0.004;
  mesh(recoil, roundedBox(0.008, 0.02, 0.1, 0.003, 1), M.neon, [0.05, 0.062, 0]).userData.noOutline = true;
  // mira
  mesh(recoil, cyl(0.016, 0.016, 0.1, 10), M.dark, [0.05, 0.09, 0.0], [0, 0, Math.PI / 2]);
  mesh(recoil, sph(0.012, 8, 6), M.neon2, [0.1, 0.09, 0]).userData.noOutline = true;
  // cable a la batería
  const batt = grp(body, [-0.05, 0, -0.28]);
  mesh(batt, roundedBox(0.14, 0.12, 0.1, 0.02, 2), M.dark, [0, 0.06, 0]);
  mesh(batt, roundedBox(0.1, 0.012, 0.006, 0.003, 1), M.neon, [0, 0.08, 0.052]).userData.noOutline = true;
  neonTube(body, [[-0.05, 0.12, -0.28], [0.0, 0.25, -0.2], [0.06, 0.38, -0.1]], M.grey, 0.01).userData.noOutline = false;
  const flash = grp(recoil, [0.42, 0, 0]);
  mesh(flash, starGeo(0.1, 0.03, 8), mFlash, [0, 0, 0], [0, Math.PI / 2, 0]).userData.noOutline = true;
  const beam = mesh(flash, cyl(0.018, 0.018, 1, 10), mBeam, [0.5, 0, 0], [0, 0, Math.PI / 2]); beam.userData.noOutline = true;
  flash.visible = false;
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.41, 0, 0); recoil.add(muzzle);

  // ---------- Técnico (delante, lado de cámara) ----------
  const tech = grp(body, [-0.16, 0, 0.2], [0, -0.1, 0]);
  tech.scale.setScalar(0.82);
  const H = trooper(tech, M, {
    hipY: 0.16, gap: 0.08, legR: 0.052, helmet: 'open', shoulderPads: true,
    R: 0.185, headY: 0.17,
    face: {
      eyeSize: 0.05, eyeGap: 0.066, eyeY: 0.1, iris: 0x2a2a5a, lidMat: M.skin, lid: 0.25,
      browMat: mHair, browY: 0.42, browX: 0.36, browTilt: 0.1, browLen: 0.06, browThick: 0.02,
      noseR: 0.034, noseY: -0.12, earR: 0.046,
      mouth: 'o', mouthY: -0.42, mouthW: 0.04,
    },
    shoulder: [0, 0.222, 0.15],
  });
  // visor bajado (rojo traslúcido) — se ve la mirada detrás
  H.visor.rotation.z = 0.7;
  const tab = grp(tech, [0.22, 0.32, 0.05], [0, 0.2, 0.6]);
  mesh(tab, roundedBox(0.015, 0.12, 0.16, 0.01, 2), M.dark);
  const scr = mesh(tab, new THREE.PlaneGeometry(0.15, 0.11), mTab, [0.009, 0, 0], [0, Math.PI / 2, 0]); scr.userData.noOutline = true;
  const handL = mitten(tab, mGlove, 0.045, -1, [-0.01, -0.04, -0.08], {});
  const handR = mitten(tech, mGlove, 0.045, 1, [0.24, 0.34, 0.12], {});
  const armR = makeArm(tech, H.shR, handR, M.suit, M.suit, { r: 0.04, sleeve: 0.5, sleeveR: 1.15, cuff: M.neon });
  const armL = makeArm(tech, H.shL, handL, M.suit, M.suit, { r: 0.04, sleeve: 0.5, sleeveR: 1.15, cuff: M.neon });

  finish(root);

  const S = actions({ shoot: 0.45, hurt: 0.3, place: 0.42 });
  return {
    root, muzzle, play: S.play,
    update(dt) {
      S.tick(dt);
      const t = S.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.15, 0); body.scale.set(1, 1, 1);
      // --- idle: el cañón escanea, las bobinas respiran, el técnico teclea y se ajusta el visor ---
      gun.rotation.set(0, Math.sin(t * 0.7) * 0.12, 0.06 + Math.sin(t * 1.1) * 0.03);
      coils.forEach((c, i) => { c.material = (Math.floor(t * 3) % 4) === i ? M.neon : M.dark; });
      lens.scale.set(0.4, 1 + Math.sin(t * 4) * 0.08, 1 + Math.sin(t * 4) * 0.08);
      H.torso.rotation.set(0, 0, -0.04 + Math.sin(t * 1.5) * 0.02);
      H.head.rotation.set(Math.sin(t * 1.2) * 0.04, -0.2, -0.12 + Math.sin(t * 0.9) * 0.04);
      handR.position.set(0.24 + Math.sin(t * 12) * 0.01, 0.34 + Math.abs(Math.sin(t * 9)) * 0.015, 0.12);
      let blink = blinkAt(t, seed), mouthS = 0.6;
      flash.visible = false; recoil.position.x = 0;
      const s = S.get('shoot');
      if (s != null) {
        coils.forEach((c, i) => { c.material = s > i * 0.03 && s < 0.25 + i * 0.03 ? M.neon : M.dark; });
        const f = kf(s, [[0, 0], [0.1, 0], [0.13, 1], [0.3, 0.3], [0.45, 0]]);
        flash.visible = f > 0.02; flash.scale.setScalar(0.5 + f);
        beam.scale.set(1 - (1 - f) * 0.5, 1, 1 - (1 - f) * 0.5);
        recoil.position.x = -kf(s, [[0, 0], [0.12, 0], [0.15, 0.05], [0.45, 0]]);
        lens.scale.set(0.4, 1 + f * 0.4, 1 + f * 0.4);
        const cheer = kf(s, [[0, 0], [0.15, 0], [0.25, 1], [0.45, 0]]);
        handR.position.y += cheer * 0.15; mouthS = 0.6 + cheer * 1.0; H.head.rotation.z += cheer * 0.15;
      }
      const h = S.get('hurt');
      if (h != null) {
        tech.position.z = 0.2 + wobble(h, 55, 9) * 0.03;
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]])); mouthS = 1.4;
        rig.rotation.z = wobble(h, 40, 8) * 0.04;
      } else { tech.position.z = 0.2; rig.rotation.z = 0; }
      placePose(body, S.get('place'));
      H.F.blink(blink);
      H.F.mouth.scale.set(1, mouthS, 1);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

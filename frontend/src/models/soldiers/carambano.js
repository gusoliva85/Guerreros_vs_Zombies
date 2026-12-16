// "Francotirador Carámbano" — veterano gruñón con la capucha de piel puesta, bigotazo escarchado con
// carámbanos, nariz roja y un ojo cerrado apuntando. Su rifle es de cristal de hielo tallado: culata de
// bloque helado, cañón hexagonal con núcleo celeste que brilla, mira de lente de hielo y carámbanos
// colgando. `shoot` = culatazo, fogonazo de esquirlas celestes en `muzzle` (punta de cristal).
import {
  THREE, toon, glow, roundedBox, capsule,
  mesh, grp, sph, cyl, tube, lumpy, starGeo,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { setLid, sparkleGeo, SPIN, report } from './_comun2.js';
import { arcMats, arctic, arcArm, iceTex, snowPatch, bake, handBaked } from './_artico.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const M = arcMats('carambano', { seed: 11, name: 'CARÁMBANO', mitt: '#3a5a8a', mittStripe: '#e8eef4', scarfA: '#3a5a8a', scarfB: '#dfe8f0', brow: 0xaab8c6, skin: 0xf0bfa0 });
  const mIce = toon(0xa8dcff, { map: iceTex('rifle', '#a8e2fa'), emissive: 0x0e4a6a, emissiveIntensity: 0.5, rim: 0xffffff, rimStrength: 0.6 });
  const mIceD = toon(0x58aee0, { emissive: 0x0a3550, rim: 0xffffff, rimStrength: 0.8 });
  const mCore = glow(0x6ae4ff, 1.6);
  const mLens = glow(0xbff4ff, 1.4);
  const mFrostHair = toon(0xeef5fa, { rim: 0xffffff, rimStrength: 0.4 });
  const mFlash = glow(0x8ae8ff, 2.6, { transparent: true, additive: true, depthWrite: false });
  const mFlashCore = glow(0xf0fcff, 3.5, { transparent: true, additive: true, depthWrite: false });
  const mGlint = glow(0xe8fbff, 3.5, { transparent: true, additive: true, depthWrite: false });
  const mStrap = toon(0x5a6a7a);

  // ---------- Cuerpo ----------
  const A = arctic(body, M, {
    seed, hat: 'hood', hatOpts: { open: 1.3 }, girth: 1.05, R: 0.19,
    face: { eyeY: 0.0, browY: 0.34, browThick: 0.022, browLen: 0.07, browTilt: 0.25, iris: 0x2a4a6a },
    mouth: { y: -0.5, w: 0.04, h: 0.025, open: 0.3 },
  });
  const { torso, head, F, mouth } = A;
  snowPatch(body, M, 0.3, [0.02, 0, 0], 5);
  // bigotazo escarchado con carámbanos
  const stache = grp(F.face); F.place(stache, 0, -0.34, 0.005);
  mesh(stache, lumpy(sph(0.06, 16, 10), 0.12, 60), mFrostHair, [0, 0, 0], [0, 0, 0], [1.7, 0.62, 0.8]);
  const lobes = [];
  for (const s of [-1, 1]) {
    const piv = grp(stache, [s * 0.07, -0.004, -0.01]);
    mesh(piv, lumpy(capsule(0.032, 0.06, 5, 10), 0.12, 70, s + 4), mFrostHair, [s * 0.03, -0.03, 0], [0, 0, s * 0.7], [1, 1, 0.7]);
    lobes.push(piv);
  }
  bake(stache, mIceD, (t) => { for (const x of [-0.05, -0.015, 0.025, 0.06]) mesh(t, new THREE.ConeGeometry(0.008, 0.04 + Math.abs(x) * 0.3, 6), mIceD, [x, -0.045, 0.02], [Math.PI, 0, 0]); }, { outline: 0.004 });
  // gafas de nieve sobre la capucha
  const gog = grp(head, [-0.01, A.R * 1.2, 0], [0, 0, -0.25]);
  mesh(gog, roundedBox(0.05, 0.04, 0.2, 0.018, 2), toon(0x2a3440, { rimStrength: 0.4 }));
  mesh(gog, roundedBox(0.012, 0.028, 0.17, 0.01, 1), toon(0xffb030, { emissive: 0x5a2a00, rim: 0xffffff, rimStrength: 0.9 }), [0.024, 0, 0]).userData.noOutline = true;

  // ---------- Rifle de hielo ----------
  const gunPivot = grp(torso, [0.11, 0.13, 0.1]);
  const gun = grp(gunPivot);
  // culata: bloque de hielo tallado
  mesh(gun, roundedBox(0.2, 0.075, 0.05, 0.02, 2), mIce, [-0.13, -0.005, 0], [0, 0, 0.12]);
  mesh(gun, roundedBox(0.03, 0.1, 0.058, 0.01, 1), mIceD, [-0.235, 0.008, 0], [0, 0, 0.12]);
  // cajón (cristal facetado) + núcleo celeste
  mesh(gun, new THREE.CylinderGeometry(0.034, 0.034, 0.18, 6), mIce, [0.05, 0.015, 0], [0, 0, Math.PI / 2]);
  mesh(gun, cyl(0.014, 0.014, 0.17, 8), mCore, [0.05, 0.015, 0], [0, 0, Math.PI / 2]);
  // cañón hexagonal largo con núcleo
  mesh(gun, new THREE.CylinderGeometry(0.017, 0.022, 0.42, 6), mIce, [0.35, 0.02, 0], [0, 0, Math.PI / 2]);
  const core = mesh(gun, cyl(0.007, 0.007, 0.4, 6), mCore, [0.35, 0.02, 0], [0, 0, Math.PI / 2]);
  // aros de escarcha y cristales laterales (horneados)
  bake(gun, mIceD, (t) => {
    for (const x of [0.2, 0.36, 0.5]) mesh(t, cyl(0.026, 0.026, 0.014, 6), mIceD, [x, 0.02, 0], [0, 0, Math.PI / 2]);
    for (const [x, y, z, r] of [[0.08, 0.06, 0.02, 0.4], [0.03, 0.055, -0.02, -0.3], [-0.06, 0.05, 0.015, 0.6]]) mesh(t, new THREE.OctahedronGeometry(0.022), mIceD, [x, y, z], [r, 0.3, r], [0.6, 1.5, 0.6]);
    mesh(t, roundedBox(0.04, 0.06, 0.03, 0.008, 1), mIceD, [0.06, -0.035, 0], [0, 0, 0.15]);
  }, { outline: 0.005 });
  // carámbanos colgando del cañón
  bake(gun, mIce, (t) => { [[0.22, 0.05], [0.3, 0.07], [0.42, 0.045], [0.5, 0.06]].forEach(([x, l]) => mesh(t, new THREE.ConeGeometry(0.009, l, 6), mIce, [x, -0.002 - l / 2, 0], [Math.PI, 0, 0])); }, { outline: 0.004 });
  // punta de cristal (boca)
  const tip = mesh(gun, new THREE.OctahedronGeometry(0.03), mIce, [0.585, 0.02, 0], [0, 0, Math.PI / 4], [1.6, 0.8, 0.8]);
  void tip;
  // mira de hielo con lente brillante
  const scope = grp(gun, [0.07, 0.075, 0]);
  mesh(scope, cyl(0.02, 0.024, 0.17, 6), mIce, [0, 0, 0], [0, 0, Math.PI / 2]);
  mesh(scope, cyl(0.022, 0.022, 0.006, 16), mLens, [0.088, 0, 0], [0, 0, Math.PI / 2]);
  mesh(scope, roundedBox(0.03, 0.04, 0.02, 0.006, 1), mIceD, [0, -0.03, 0]);
  const glint = mesh(scope, sparkleGeo(0.08), mGlint, [0.095, 0, 0.0], [0, Math.PI / 2 - 0.5, 0]); glint.visible = false;
  // correa
  mesh(gun, tube([[-0.2, -0.04, 0.03], [-0.08, -0.12, 0.035], [0.1, -0.1, 0.035], [0.22, -0.01, 0.03]], 0.008, 16, 4), mStrap).userData.outlineThickness = 0.004;
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.62, 0.02, 0); gun.add(muzzle);
  // fogonazo de esquirlas
  const flash = grp(gun, [0.63, 0.02, 0]);
  const fStar = mesh(flash, starGeo(0.15, 0.04, 6), mFlash, [0.03, 0, 0], [0, -Math.PI / 2 + 0.4, 0]);
  mesh(flash, sph(0.045, 12, 8), mFlashCore, [0.03, 0, 0], [0, 0, 0], [2, 1, 1]);
  const shards = [];
  flash.visible = false;

  // ---------- Manos y brazos ----------
  const handR = handBaked(gun, M.mitt, 0.046, 1, [-0.03, -0.035, 0.045], { mitt: true });
  handR.rotation.set(0, 0, -0.3);
  const handL = handBaked(gun, M.mitt, 0.046, -1, [0.22, -0.02, -0.045], { mitt: true });
  const armR = arcArm(body, A.shR, handR, M, { r: 0.034 });
  const armL = arcArm(body, A.shL, handL, M, { r: 0.034 });

  finish(root);
  report(root, 'carambano');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.45, hurt: 0.3, place: 0.42 });
  const T0 = 0.02; // el motor dispara al instante
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.3 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: aguante estoico, tiritona contenida, el núcleo del rifle late ---
      const br = Math.sin(t * 1.6);
      torso.scale.set(1 + br * 0.01, 1 + br * 0.02, 1 + br * 0.01);
      torso.rotation.set(0, 0, -0.04 + br * 0.01);
      const shiver = Math.sin(t * 47) * 0.004 * (Math.sin(t * 0.7) > 0.6 ? 1 : 0.2);
      gunPivot.position.set(0.11, 0.13 + br * 0.004, 0.1 + shiver);
      gunPivot.rotation.set(0.04, 0.1 + Math.sin(t * 0.45) * 0.05, 0.03);
      head.rotation.set(shiver * 3, -0.5 + Math.sin(t * 0.45) * 0.05, 0.1);
      lobes[0].rotation.z = Math.sin(t * 3) * 0.05; lobes[1].rotation.z = -Math.sin(t * 3) * 0.05;
      mCore.color.setRGB(0.42, 0.89, 1).multiplyScalar(1.4 + Math.sin(t * 3) * 0.35);
      let blink = blinkAt(t, seed), squint = 0.55, open2 = 0.05, mo = 0.3, mw = 1;
      F.brows[0].rotation.z = F.brows[0].userData.baseRoll - 0.25; F.brows[0].position.y = F.brows[0].userData.baseY - 0.01;
      const gl = (t % 3.4) / 3.4; glint.visible = gl > 0.9;
      if (glint.visible) { const u = (gl - 0.9) / 0.1; glint.scale.setScalar(Math.sin(u * Math.PI) * 0.7 + 0.01); glint.rotation.z = u * 1.5; }
      flash.visible = false; core.scale.set(1, 1, 1);

      const s = st.get('shoot');
      if (s != null) {
        const kick = kf(s, [[0, 0], [T0, 0.0], [T0 + 0.04, 0.28], [0.16, 0.16], [0.34, -0.05], [0.45, 0]]);
        gunPivot.rotation.z += kick;
        gunPivot.position.x += kf(s, [[0, 0], [T0 + 0.03, -0.11], [0.2, -0.04], [0.45, 0]]);
        body.rotation.z += kf(s, [[0, 0], [T0 + 0.05, 0.18], [0.2, 0.06], [0.45, 0]]);
        const sq = kf(s, [[0, 1], [T0 + 0.04, 1.07], [0.16, 0.96], [0.45, 1]]); body.scale.set(2 - sq, sq, 2 - sq);
        head.rotation.z += kf(s, [[0, 0], [T0 + 0.05, 0.22], [0.4, 0]]);
        lobes.forEach((l, i) => (l.rotation.z += wobble(s, 40, 8) * (i ? -0.4 : 0.4)));
        mCore.color.multiplyScalar(1 + kf(s, [[0, 1.5], [0.15, 0.6], [0.45, 0]]));
        core.scale.set(1, 1, 1 + kf(s, [[0, 1.2], [0.2, 0]]));
        squint = s < 0.25 ? 1 : 0.55; open2 = kf(s, [[0, 0.05], [0.05, 0.9], [0.25, 0.9], [0.35, 0.05]]);
        mo = kf(s, [[0, 0.3], [0.05, 1.3], [0.3, 1], [0.45, 0.3]]); mw = 1.2;
        if (s < 0.14) {
          flash.visible = true; const u = s / 0.14;
          flash.scale.setScalar(0.7 + u * 1.1); fStar.rotation.z = u;
          mFlash.opacity = 1 - u * 0.7; mFlashCore.opacity = 1 - u;
          shards.forEach((sh, i) => { const a = i * 1.57 + 0.6; sh.position.set(0.04 + u * 0.12, Math.sin(a) * u * 0.1, Math.cos(a) * u * 0.1); sh.rotation.set(u * 6, u * 4, 0); });
          glint.visible = true; glint.scale.setScalar(1.4 * (1 - u) + 0.3);
        }
      }
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.15], [0.3, 0]]);
        squint = 1; open2 = kf(h, [[0, 0.3], [0.04, 1], [0.22, 1], [0.3, 0.05]]); mo = 1.2; mw = 1.3;
      }
      if (placePose(body, st.get('place'))) blink = Math.max(blink, st.get('place') < 0.15 ? 0.7 : 0);
      A.idle(t, 1, 0.6);
      setLid(F, 0, Math.max(squint, blink));
      setLid(F, 1, Math.max(open2, blink));
      F.blink(blink * 0.5);
      mouth.set(mo, mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

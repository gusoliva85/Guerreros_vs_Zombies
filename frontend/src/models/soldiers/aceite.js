// "Caldero de Aceite Hirviendo" — caldero de hierro burbujeante colgado de un caballete de madera sobre
// una fogata, atendido por un guardia regordete con antiparras de soldador modernas y guantes de horno.
// `shoot` = empuja la palanca y el caldero se vuelca hacia +X derramando aceite hirviendo.
import {
  THREE, toon, glow, roundedBox, capsule,
  mesh, grp, sph, cyl, lathe, tube, torus, makeArm, lumpy,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { report, openMouth } from './_comun2.js';
import { handBaked, flames, puffs } from './_comun3.js';
import { medMats, guard, bake, HER } from './_medieval.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const M = medMats('aceite', { hair: 0x2a1a12, skin: 0xe4a877, tabard: { a: HER.blue, b: HER.gold, crestV: 0.35 } });
  const mIron = toon(0x3a3e48, { rim: 0xff9a50, rimStrength: 0.45 });
  const mIronL = toon(0x5a606e, { rim: 0xffb070, rimStrength: 0.4 });
  const mOil = glow(0xffa21a, 1.7);
  const mOilHot = glow(0xffe060, 2.4);
  const mSpill = glow(0xffb020, 1.9, { transparent: true, opacity: 0.92 });
  const mGoggle = toon(0x2a2e3a, { rimStrength: 0.3 });
  const mLens = toon(0x40d0c0, { emissive: 0x0a3a3a, rim: 0xffffff, rimStrength: 0.8 });
  const mMitt = toon(0xd8322a, { rimStrength: 0.25 });
  const mLog = toon(0x6a3e1e);

  // ---------- Guardia (detrás, a la izquierda) ----------
  const gB = grp(body, [-0.2, 0, -0.04]);
  const B = guard(gB, M, {
    girth: 1.12, R: 0.18,
    face: { eyeSize: 0.05, eyeY: 0.02, lid: 0.45, browMat: M.brow, browY: 0.36, browX: 0.36, browTilt: 0.15, browLen: 0.06, browThick: 0.018, noseR: 0.04, noseY: -0.14, blushMat: M.blush, blushSize: 1.3 },
  });
  const { torso, head, F, R } = B;
  const mouth = openMouth(F, { y: -0.4, w: 0.05, h: 0.035, open: 0.4, bottomTeeth: false });
  // antiparras de soldador subidas a la frente y gorro de tela
  mesh(head, new THREE.SphereGeometry(R * 1.06, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), M.leatherD, [-0.01, 0.01, 0]);
  const gog = grp(head, [0.02, R * 0.55, 0], [0, 0, -0.35]);
  bake(gog, mGoggle, (q) => {
    mesh(q, torus(R * 1.02, 0.014, 6, 28), mGoggle, [0, 0, 0], [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) mesh(q, cyl(0.04, 0.042, 0.04, 16), mGoggle, [R * 0.92, 0.0, s * 0.055], [0, 0, Math.PI / 2]);
  });
  bake(gog, mLens, (q) => { for (const s of [-1, 1]) mesh(q, cyl(0.03, 0.03, 0.012, 16), mLens, [R * 0.92 + 0.022, 0.0, s * 0.055], [0, 0, Math.PI / 2]); }, { noOutline: true });
  const sweat = mesh(head, sph(0.016, 10, 8), toon(0x9fe0ff, { rim: 0xffffff, rimStrength: 0.8 }), [0.05, 0.02, R * 0.95], [0, 0, 0], [0.8, 1.3, 0.8]);

  // ---------- Caballete, fogata y caldero ----------
  const rig = grp(body, [0.17, 0, 0.02]);
  bake(rig, M.wood, (q) => {
    for (const z of [-0.2, 0.2]) {
      mesh(q, cyl(0.016, 0.02, 0.5, 8), M.wood, [-0.08, 0.22, z], [0, 0, -0.35]);
      mesh(q, cyl(0.016, 0.02, 0.5, 8), M.wood, [0.08, 0.22, z], [0, 0, 0.35]);
    }
    mesh(q, cyl(0.018, 0.018, 0.48, 8), M.wood, [0, 0.45, 0], [Math.PI / 2, 0, 0]);
  }, { outline: 0.008 });
  bake(rig, mLog, (q) => {
    for (let i = 0; i < 3; i++) mesh(q, cyl(0.022, 0.025, 0.22, 8), mLog, [0, 0.025, 0], [Math.PI / 2, i * 1.05, 0]);
    for (let i = 0; i < 5; i++) { const a = i * 1.26; mesh(q, sph(0.03, 8, 6), M.steelD, [Math.cos(a) * 0.11, 0.015, Math.sin(a) * 0.11], [0, 0, 0], [1, 0.6, 1]); }
  }, { outline: 0.007 });
  const fire = flames(rig, [0, 0.03, 0], { n: 3, r: 0.04, h: 0.16, w: 0.08, cores: 1 });
  // caldero colgado del eje (pivote en las asas)
  const pot = grp(rig, [0, 0.39, 0]);
  mesh(pot, lathe([[0, -0.21], [0.07, -0.205], [0.13, -0.17], [0.155, -0.11], [0.155, -0.05], [0.14, -0.01], [0.15, 0.0], [0.152, 0.012], [0.135, 0.008]], 24), mIron);
  bake(pot, mIronL, (q) => {
    mesh(q, torus(0.152, 0.009, 6, 28), mIronL, [0, 0.008, 0], [Math.PI / 2, 0, 0]);
    for (const z of [-1, 1]) mesh(q, torus(0.026, 0.008, 6, 12), mIronL, [0, 0.0, z * 0.165], [0, 0, 0]);
    for (let i = 0; i < 3; i++) { const a = i * 2.09; mesh(q, cyl(0.012, 0.006, 0.04, 6), mIronL, [Math.cos(a) * 0.07, -0.215, Math.sin(a) * 0.07]); }
    mesh(q, roundedBox(0.03, 0.05, 0.05, 0.008, 1), mIronL, [0.155, -0.02, 0]); // pico de vertido
  }, { outline: 0.007 });
  const oil = mesh(pot, cyl(0.138, 0.138, 0.01, 22), mOil, [0, -0.01, 0]); oil.userData.noOutline = true;
  const bubbles = [];
  for (let i = 0; i < 3; i++) { const b = mesh(pot, sph(0.024, 10, 8), mOilHot, [0, 0, 0]); b.userData.noOutline = true; bubbles.push(b); }
  const steam = puffs(pot, [0, 0.02, 0], 3, { r: 0.04, up: 0.3, speed: 0.6, color: 0xfff0d8, alpha: 0.5 });
  // palanca hacia el guardia
  const lever = grp(pot, [-0.15, 0.0, 0]);
  bake(lever, M.wood, (q) => {
    mesh(q, cyl(0.014, 0.014, 0.2, 8), M.wood, [-0.09, 0, 0], [0, 0, Math.PI / 2 + 0.25]);
    mesh(q, cyl(0.019, 0.019, 0.05, 8), M.wood, [-0.17, -0.02, 0], [0, 0, Math.PI / 2 + 0.25]);
  }, { outline: 0.006 });
  // chorro de aceite
  const spill = grp(pot, [0.16, 0.0, 0]);
  const stream = mesh(spill, lathe([[0.0, 0], [0.04, -0.02], [0.05, -0.15], [0.07, -0.3], [0.0, -0.34]], 12), mSpill, [0.02, 0, 0]);
  stream.userData.noOutline = true; spill.visible = false;
  const splash = mesh(rig, lumpy(sph(0.12, 16, 10), 0.2, 30), mSpill, [0.32, 0.01, 0], [0, 0, 0], [1.4, 0.18, 1]);
  splash.userData.noOutline = true; splash.visible = false;
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.18, 0.0, 0); pot.add(muzzle);

  // ---------- Brazos (con guantes de horno) ----------
  const handR = handBaked(lever, mMitt, 0.052, 1, [-0.17, -0.02, 0.04], { mitt: true });
  const handL = handBaked(lever, mMitt, 0.052, -1, [-0.17, -0.02, -0.04], { mitt: true });
  const armR = makeArm(gB, B.shR, handR, M.sleeve, M.skin, { r: 0.036, sleeve: 0.55, cuff: mMitt, cuffAt: 0.8, cuffR: 0.05 });
  const armL = makeArm(gB, B.shL, handL, M.sleeve, M.skin, { r: 0.036, sleeve: 0.55, cuff: mMitt, cuffAt: 0.8, cuffR: 0.05 });

  finish(root, 0.011);
  report(root, 'aceite');

  const st = actions({ shoot: 0.9, hurt: 0.3, place: 0.42 });
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.25, 0); body.scale.set(1, 1, 1);
      gB.position.set(-0.2, 0, -0.04); gB.rotation.set(0, 0.1, 0);
      // idle: el guardia se abanica... con la mirada; el caldero borbotea y se balancea
      const br = Math.sin(t * 2);
      torso.rotation.set(0, 0, 0.12 + br * 0.02);
      head.rotation.set(Math.sin(t * 0.8) * 0.08, -0.15, -0.05 + br * 0.03);
      let tip = Math.sin(t * 1.3) * 0.03, blink = blinkAt(t, seed), mo = 0.4, heat = 1;
      spill.visible = false; splash.visible = false;
      const s = st.get('shoot');
      if (s != null) {
        tip = kf(s, [[0, 0], [0.12, 0.12], [0.3, -1.25], [0.6, -1.2], [0.9, 0]]);
        gB.position.x += kf(s, [[0, 0], [0.12, -0.02], [0.3, 0.05], [0.6, 0.04], [0.9, 0]]);
        torso.rotation.z -= kf(s, [[0, 0], [0.12, -0.1], [0.3, 0.25], [0.6, 0.2], [0.9, 0]]);
        gB.scale.y = kf(s, [[0, 1], [0.12, 0.93], [0.3, 1.06], [0.9, 1]]);
        const sp = s > 0.22 && s < 0.68;
        spill.visible = sp;
        if (sp) { const u = (s - 0.22) / 0.46; spill.scale.set(1, Math.sin(u * Math.PI) * 1.3 + 0.2, 1); spill.rotation.z = -tip; }
        splash.visible = s > 0.3 && s < 0.85;
        if (splash.visible) { const u = (s - 0.3) / 0.55; splash.scale.set(1 + u * 1.2, 0.18 * (1 - u), 1 + u * 0.8); }
        mo = 1.2; blink = s > 0.25 && s < 0.6 ? 0 : blink; heat = 2;
      } else gB.scale.y = 1;
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        gB.rotation.z = kf(h, [[0, 0], [0.05, 0.15], [0.3, 0]]);
        blink = Math.max(blink, 0.9); mo = 1.3;
      } else gB.rotation.z = 0;
      placePose(body, st.get('place'));
      pot.rotation.z = tip;
      fire.update(t, heat);
      steam.update(t, heat);
      bubbles.forEach((b, i) => {
        const u = (t * 1.3 + i * 0.36) % 1;
        const a = i * 1.7 + Math.floor(t * 1.3 + i * 0.27) * 2.3;
        b.position.set(Math.cos(a) * 0.08, -0.005 + u * 0.01, Math.sin(a) * 0.08);
        b.scale.set(0.6 + u * 0.8, (0.6 + u * 0.8) * 0.7, 0.6 + u * 0.8);
        b.visible = u < 0.9;
      });
      sweat.position.y = 0.02 - ((t * 0.06) % 0.04);
      F.blink(blink);
      mouth.set(mo, 1);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

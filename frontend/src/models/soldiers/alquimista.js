// "Alquimista Loco" — viejito chibi de pelo blanco electrizado, antiparras modernas de laboratorio que le
// agrandan los ojos, túnica violeta con parche de riesgo químico y un cinturón de frascos que humean y brillan.
// `shoot` = revolea un frasco de color (cambia en cada tiro: ni él sabe cuál sale).
import {
  THREE, toon, glow, roundedBox, capsule, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, makeArm, lumpy,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, fabricTex,
} from './_comun.js';
import { report, openMouth } from './_comun2.js';
import { handBaked, puffs } from './_comun3.js';
import { medMats, guard, bake } from './_medieval.js';

const COLS = [0x7dff4a, 0xff4ad8, 0x4ad8ff, 0xffa020];
const flaskGeo = lathe([[0, 0], [0.03, 0.004], [0.042, 0.03], [0.036, 0.058], [0.013, 0.07], [0.012, 0.1], [0.016, 0.104]], 16);
const liquidGeo = lathe([[0, 0.004], [0.028, 0.008], [0.037, 0.03], [0.031, 0.05], [0, 0.052]], 14);

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const M = medMats('alquimista', { hair: 0xdfe4ee, skin: 0xf0bfa0 });
  const robe = toon(0xffffff, { map: fabricTex('m8robe', {
    size: 256, base: '#5a3a8a', seed: 9, folds: 12, seamsU: [0.25],
    extra: (g, s) => {
      g.fillStyle = 'rgba(240,200,60,0.85)';
      for (let i = 0; i < 14; i++) { const x = (i * 71.3) % s, y = (i * 43.1) % s, r = 4 + (i % 3) * 2; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, rr = k % 2 ? r * 0.4 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); }
      // parche de riesgo químico (moderno)
      g.fillStyle = '#f2c418'; g.beginPath(); g.moveTo(s * 0.25, s * 0.28); g.lineTo(s * 0.31, s * 0.4); g.lineTo(s * 0.19, s * 0.4); g.closePath(); g.fill();
      g.strokeStyle = '#1a1220'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#1a1220'; g.font = `bold ${s * 0.07}px Arial Black, Arial`; g.textAlign = 'center'; g.fillText('!', s * 0.25, s * 0.39);
    },
  }) });
  const mRobeS = toon(0x5a3a8a);
  const mGlass = toon(0xdff6ff, { transparent: true, opacity: 0.4, rim: 0xffffff, rimStrength: 0.9, depthWrite: false });
  const mCork = toon(0xa87a4a);
  const mFrame = toon(0x8a6a3a, { rim: 0xffe0a0, rimStrength: 0.45 });
  const mLens = toon(0x9fe8ff, { transparent: true, opacity: 0.18, rim: 0xffffff, rimStrength: 0.35, depthWrite: false });
  const liquids = COLS.map((c) => glow(c, 1.8));

  const B = guard(body, M, {
    torsoMat: robe, skirt: false, legMat: mRobeS, girth: 1.0,
    face: { eyeSize: 0.075, eyeGap: 0.082, eyeY: -0.02, pupil: 0.7, lid: 0.3, browMat: M.hair, browY: 0.3, browX: 0.4, browTilt: -0.45, browLen: 0.07, browThick: 0.022, noseR: 0.05, noseY: -0.2, blushMat: M.blush },
  });
  const { torso, chest, head, F, R } = B;
  const mouth = openMouth(F, { y: -0.44, x: -0.05, w: 0.06, h: 0.04, open: 0.8, roll: -0.15 });
  // túnica larga hasta los pies
  mesh(chest, lathe([[0.0, -0.105], [0.2, -0.105], [0.19, -0.1], [0.17, -0.04], [0.15, 0.04]], 24), toon(0x4a2e78), [0, 0, 0], [0, 0, 0], [1, 1, 1.05]);
  // pelo blanco electrizado + barba de chivo
  bake(head, M.hair, (q) => {
    for (let i = 0; i < 7; i++) { const a = -1.3 + i * 0.43; mesh(q, lumpy(sph(0.075, 12, 10), 0.18, 40, i), M.hair, [-0.06 - Math.cos(a) * 0.05, 0.1 + Math.sin(i * 1.7) * 0.03, Math.sin(a) * 0.17]); }
    mesh(q, lumpy(sph(0.08, 12, 10), 0.2, 40, 9), M.hair, [-0.12, 0.17, 0]);
  }, { outline: 0.009 });
  const beard = grp(F.face); F.place(beard, 0, -0.62, 0.0);
  mesh(beard, new THREE.ConeGeometry(0.045, 0.12, 10), M.hair, [0, -0.04, 0.01], [Math.PI, 0, 0]);
  // antiparras de laboratorio (agrandan los ojos)
  const gog = grp(F.face); F.place(gog, 0, F.at ? -0.02 : 0, 0.012);
  bake(gog, mFrame, (q) => {
    for (const x of [-0.082, 0.082]) mesh(q, torus(0.06, 0.012, 6, 22), mFrame, [x, 0, 0.012]);
    mesh(q, roundedBox(0.04, 0.012, 0.012, 0.004, 1), mFrame, [0, 0.005, 0.015]);
  }, { outline: 0.006 });
  bake(gog, mLens, (q) => { for (const x of [-0.082, 0.082]) mesh(q, sph(0.058, 14, 10), mLens, [x, 0, 0.0], [0, 0, 0], [1, 1, 0.45]); }, { noOutline: true });
  mesh(head, torus(R * 1.01, 0.01, 6, 28), M.leatherD, [0.0, -0.01, 0], [Math.PI / 2, 0, 0.12]);
  // cinturón de frascos humeantes
  const beltFlasks = [];
  [[0.13, 0.02, 0.1, 0], [0.05, 0.02, 0.165, 1], [-0.07, 0.02, 0.16, 2]].forEach(([x, y, z, c]) => {
    const f = grp(torso, [x, y, z], [0, 0, 0.1]);
    mesh(f, flaskGeo, mGlass).userData.noOutline = true;
    mesh(f, liquidGeo, liquids[c]).userData.noOutline = true;
    mesh(f, cyl(0.013, 0.011, 0.02, 8), mCork, [0, 0.105, 0]);
    beltFlasks.push(f);
  });
  const smoke = puffs(torso, [0.05, 0.14, 0.16], 3, { r: 0.03, up: 0.35, speed: 0.4, color: 0xd8ffc8, alpha: 0.5 });

  // ---------- Frasco en la mano ----------
  const handR = handBaked(body, M.skin, 0.046, 1);
  const handL = handBaked(body, M.skin, 0.046, -1);
  const held = grp(handR, [0.01, 0.03, 0]);
  mesh(held, flaskGeo, mGlass, [0, 0, 0], [0, 0, 0], 1.25).userData.noOutline = true;
  const heldLiq = mesh(held, liquidGeo, liquids[0], [0, 0, 0], [0, 0, 0], 1.25); heldLiq.userData.noOutline = true;
  mesh(held, cyl(0.016, 0.014, 0.024, 8), mCork, [0, 0.13, 0]);
  const heldSmoke = puffs(held, [0, 0.15, 0], 3, { r: 0.025, up: 0.2, speed: 0.7, color: 0xffffff, alpha: 0.45 });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.06, 0); held.add(muzzle);
  const armR = makeArm(body, B.shR, handR, mRobeS, M.skin, { r: 0.034, sleeve: 0.6, sleeveR: 1.5, cuff: toon(0xf0c040), cuffAt: 0.6, cuffR: 0.05 });
  const armL = makeArm(body, B.shL, handL, mRobeS, M.skin, { r: 0.034, sleeve: 0.6, sleeveR: 1.5, cuff: toon(0xf0c040), cuffAt: 0.6, cuffR: 0.05 });

  finish(root, 0.011);
  report(root, 'alquimista');

  const st = actions({ shoot: 0.5, hurt: 0.3, place: 0.42 });
  let shots = 0;
  return {
    root, muzzle,
    play(a) { if (a === 'shoot') shots++; return st.play(a); },
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.35, 0); body.scale.set(1, 1, 1);
      // idle: agita el frasco, risita nerviosa, tics de ceja
      const shake = Math.sin(t * 9);
      const giggle = Math.max(0, Math.sin(t * 1.7)) ** 3;
      torso.rotation.set(Math.sin(t * 1.2) * 0.05, 0, -0.06 + giggle * Math.sin(t * 30) * 0.03);
      head.rotation.set(Math.sin(t * 0.9) * 0.1, -0.25, 0.08 + giggle * 0.08);
      let hr = new THREE.Vector3(0.18, 0.36 + shake * 0.02, 0.12), heldK = 1, blink = blinkAt(t, seed) * 0.5, mo = 0.6 + giggle * 0.5;
      held.rotation.set(0, 0, shake * 0.3);
      F.brows[0].position.y = F.brows[0].userData.baseY + giggle * 0.02;
      const col = shots % COLS.length;
      heldLiq.material = liquids[col];
      const s = st.get('shoot');
      if (s != null) {
        hr.set(kf(s, [[0, 0.18], [0.14, -0.06], [0.24, 0.3], [0.38, 0.24], [0.5, 0.18]]), kf(s, [[0, 0.36], [0.14, 0.68], [0.24, 0.52], [0.38, 0.38], [0.5, 0.36]]), 0.12);
        torso.rotation.z += kf(s, [[0, 0], [0.14, 0.15], [0.24, -0.15], [0.5, 0]]);
        heldK = s < 0.22 ? 1 : kf(s, [[0.22, 0], [0.38, 0], [0.5, 1]]);
        heldLiq.material = liquids[(col + (s < 0.22 ? COLS.length - 1 : 0)) % COLS.length];
        mo = 1.2; blink = 0;
        body.scale.y *= kf(s, [[0, 1], [0.14, 1.05], [0.24, 0.94], [0.5, 1]]);
      }
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.15], [0.3, 0]]);
        blink = 0.9; mo = 1.3;
      }
      placePose(body, st.get('place'));
      held.visible = heldK > 0.05; held.scale.setScalar(Math.max(0.05, heldK));
      handR.position.copy(hr); handR.rotation.set(0, 0, -0.2);
      handL.position.set(0.16, 0.22 + Math.sin(t * 2) * 0.01, -0.13); handL.rotation.set(0, 0, 0.4);
      beltFlasks.forEach((f, i) => (f.rotation.z = 0.1 + Math.sin(t * 3 + i) * 0.08));
      smoke.update(t, 1); heldSmoke.update(t, 1);
      F.blink(blink); mouth.set(mo, 1.1);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

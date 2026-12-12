// "Médica de Campaña" — médica chibi de sonrisa enorme, casco moderno blanco con cruz roja, trenzas,
// sobreveste blanca con cruz, maletín de cuero y vendas en el cinturón. Siempre tiene un caramelo a mano.
// `shoot` = revolea un caramelo/vendaje curativo (sale de `muzzle`, en la mano).
import {
  THREE, toon, glow, roundedBox, capsule, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, makeArm,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { report, lashes, openMouth } from './_comun2.js';
import { handBaked } from './_comun3.js';
import { medMats, guard, modernHelmet, bake, HER } from './_medieval.js';

const cross = (g, x, y, s, c = '#d8282a') => { g.fillStyle = '#fff'; g.fillRect(x - s * 0.62, y - s * 0.62, s * 1.24, s * 1.24); g.fillStyle = c; g.fillRect(x - s * 0.18, y - s * 0.5, s * 0.36, s); g.fillRect(x - s * 0.5, y - s * 0.18, s, s * 0.36); };

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const M = medMats('medico', {
    hair: 0x4a2a1a, skin: 0xf0bf98, sleeve: '#e8e2d4',
    tabard: { a: '#e2d8c4', quarter: false, crest: false, extra: (g, s) => { cross(g, s * 0.25, s * 0.42, s * 0.11); cross(g, s * 0.75, s * 0.42, s * 0.11); } },
  });
  const helmTex = paintedTexture('m8medHelm', 256, (g, s) => {
    g.fillStyle = '#f2efe8'; g.fillRect(0, 0, s, s);
    const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, 'rgba(255,255,255,0.2)'); gr.addColorStop(1, 'rgba(0,0,0,0.18)'); g.fillStyle = gr; g.fillRect(0, 0, s, s);
    for (const u of [0.5, 0.0, 1.0, 0.25]) { g.fillStyle = '#d8282a'; g.fillRect(u * s - s * 0.035, s * 0.35, s * 0.07, s * 0.45); g.fillRect(u * s - s * 0.08, s * 0.53, s * 0.16, s * 0.09); }
    g.strokeStyle = 'rgba(90,80,70,0.35)'; g.lineWidth = 1.5; for (let i = 0; i < 18; i++) { const x = (i * 71) % s, y = s * 0.4 + ((i * 37) % 120); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 9, y + 2); g.stroke(); }
  });
  const mHelm = toon(0xffffff, { map: helmTex, rimStrength: 0.4 });
  const mHelmRim = toon(0xd8d2c4);
  const mLash = toon(0x1a1220);
  const mBand = toon(0xf6f2ea, { rimStrength: 0.2 });
  const mCandyA = toon(0xff5aa0, { rim: 0xffffff, rimStrength: 0.5 });
  const mCandyB = toon(0x7dff8a, { emissive: 0x0a3a10, rimStrength: 0.3 });
  const mSpark = glow(0x9dffaa, 2.2, { transparent: true, depthWrite: false });

  const B = guard(body, M, {
    girth: 0.95, torsoMat: M.tabard,
    face: { eyeSize: 0.07, eyeGap: 0.08, eyeY: -0.04, lid: 0.3, browMat: M.brow, browY: 0.26, browX: 0.4, browTilt: -0.25, browLen: 0.045, browThick: 0.011, noseR: 0.026, noseY: -0.22, blushMat: M.blush, blushSize: 1.2 },
  });
  const { torso, chest, head, F, R } = B;
  lashes(F, mLash, { size: 0.07 });
  const mouth = openMouth(F, { y: -0.4, w: 0.06, h: 0.035, bottomTeeth: false, open: 0.7 });
  // pelo con flequillo y dos trenzas que se balancean
  mesh(head, new THREE.SphereGeometry(R * 1.03, 24, 12, -Math.PI * 0.58, Math.PI * 1.16, 0, Math.PI * 0.62), M.hair, [-0.004, 0, 0]);
  const braids = [];
  for (const s of [-1, 1]) {
    const bp = grp(head, [-0.07, -0.05, s * R * 0.9], [s * 0.5, 0, 0.2]);
    bake(bp, M.hair, (q) => { for (let i = 0; i < 4; i++) mesh(q, sph(0.034 - i * 0.004, 12, 10), M.hair, [0, -0.03 - i * 0.042, 0], [0, 0, 0], [1, 1.2, 1]); });
    mesh(bp, torus(0.02, 0.008, 5, 12), M.red, [0, -0.19, 0], [Math.PI / 2, 0, 0]).userData.noOutline = true;
    braids.push(bp);
  }
  // casco moderno blanco con cruz roja
  const helmM = { ...M, helmet: mHelm, olive: mHelmRim };
  const helmet = modernHelmet(head, helmM, R, { p: [-0.025, R * 0.62, 0], r: [0, 0, 0.12], scale: 1.08, strap: false });
  // brazalete con cruz y vendas al cinturón
  bake(chest, mBand, (q) => {
    for (const z of [-0.07, 0.07]) mesh(q, cyl(0.03, 0.03, 0.045, 14), mBand, [0.12, 0.04, z * 1.4], [0, 0, 0]);
    mesh(q, tube([[0.12, 0.02, 0.1], [0.15, -0.05, 0.12], [0.13, -0.09, 0.14]], 0.008, 10, 4), mBand);
  }, { outline: 0.006 });
  // maletín de cuero con cruz
  const bag = grp(torso, [-0.02, 0.0, 0.19], [0, -0.2, 0.05]);
  mesh(bag, roundedBox(0.16, 0.11, 0.07, 0.025, 2), M.leather);
  mesh(bag, roundedBox(0.012, 0.05, 0.05, 0.004, 1), toon(0xffffff, { map: paintedTexture('m8cross', 64, (g, s) => { g.fillStyle = '#7b4a2a'; g.fillRect(0, 0, s, s); cross(g, s / 2, s / 2, s * 0.7); }) }), [0, 0.005, 0.037], [0, Math.PI / 2, 0]).userData.noOutline = true;
  bake(bag, M.gold, (q) => { mesh(q, torus(0.03, 0.007, 5, 14, Math.PI), M.gold, [0, 0.055, 0]); mesh(q, roundedBox(0.02, 0.02, 0.074, 0.005, 1), M.gold, [0, 0.03, 0]); }, { outline: 0.005 });
  mesh(torso, tube([[0.0, 0.25, -0.12], [0.1, 0.18, 0.0], [0.06, 0.05, 0.17]], 0.009, 14, 4), M.leatherD);

  // ---------- Caramelo curativo en la mano ----------
  const handR = handBaked(body, M.skin, 0.046, 1);
  const handL = handBaked(body, M.skin, 0.046, -1);
  const candy = grp(handR, [0.04, 0.05, 0]);
  mesh(candy, sph(0.035, 14, 10), mCandyB, [0, 0, 0], [0, 0, 0], [1.3, 1, 1]);
  bake(candy, mCandyA, (q) => { for (const s of [-1, 1]) mesh(q, new THREE.ConeGeometry(0.03, 0.045, 8), mCandyA, [s * 0.06, 0, 0], [0, 0, s * Math.PI / 2]); }, { outline: 0.005 });
  const muzzle = new THREE.Object3D(); candy.add(muzzle);
  const sparks = [];
  for (let i = 0; i < 3; i++) { const sp = mesh(body, sph(0.014, 8, 6), mSpark); sp.userData.noOutline = true; sparks.push(sp); }
  const armR = makeArm(body, B.shR, handR, M.sleeve, M.skin, { r: 0.034, sleeve: 0.55, cuff: M.red, cuffAt: 0.55, cuffR: 0.042 });
  const armL = makeArm(body, B.shL, handL, M.sleeve, M.skin, { r: 0.034, sleeve: 0.55, cuff: M.red, cuffAt: 0.55, cuffR: 0.042 });

  finish(root, 0.011);
  report(root, 'medico');

  const st = actions({ shoot: 0.55, hurt: 0.3, place: 0.42 });
  const hr = new THREE.Vector3(), hl = new THREE.Vector3();
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.35, 0); body.scale.set(1, 1, 1);
      // idle: alegre, se mece de lado a lado y hace malabares con el caramelo
      const sw = Math.sin(t * 2.4);
      body.position.y = Math.abs(Math.sin(t * 2.4)) * 0.012;
      torso.rotation.set(sw * 0.07, 0, -0.03);
      head.rotation.set(sw * 0.12, -0.25, 0.05 + Math.sin(t * 4.8) * 0.03);
      braids.forEach((b, i) => (b.rotation.x = (i ? 0.5 : -0.5) - sw * 0.25));
      const toss = Math.max(0, Math.sin(t * 3.2));
      hr.set(0.2, 0.3, 0.12); hl.set(0.16, 0.24, -0.12);
      candy.position.set(0.04, 0.05 + toss * 0.09, 0); candy.rotation.z = t * 5;
      let blink = blinkAt(t, seed), mo = 0.7, mw = 1, spU = -1;
      const s = st.get('shoot');
      if (s != null) {
        // revoleo por encima del hombro
        const wind = kf(s, [[0, 0], [0.15, 1], [0.25, -0.6], [0.4, -0.3], [0.55, 0]]);
        hr.set(kf(s, [[0, 0.2], [0.15, -0.04], [0.24, 0.3], [0.4, 0.26], [0.55, 0.2]]), kf(s, [[0, 0.3], [0.15, 0.66], [0.24, 0.52], [0.4, 0.36], [0.55, 0.3]]), 0.13);
        torso.rotation.z += wind * 0.15; torso.rotation.y += wind * -0.2;
        head.rotation.z += wind * 0.08;
        candy.visible = s < 0.22 || s > 0.45; candy.position.y = 0.05; candy.scale.setScalar(s > 0.45 ? (s - 0.45) / 0.1 : 1);
        blink = s > 0.18 && s < 0.32 ? 0.8 : 0; mo = 1.1; mw = 1.2;
        spU = s > 0.2 && s < 0.5 ? (s - 0.2) / 0.3 : -1;
      } else { candy.visible = true; candy.scale.setScalar(1); }
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.15], [0.3, 0]]);
        blink = Math.max(blink, 0.9); mo = 1.2; mw = 0.8;
      }
      placePose(body, st.get('place'));
      handR.position.copy(hr); handR.rotation.set(0, 0, -0.4);
      handL.position.copy(hl); handL.rotation.set(0, 0, 0.3);
      sparks.forEach((sp, i) => {
        sp.visible = spU >= 0;
        if (spU >= 0) { sp.position.set(0.3 + spU * 0.3 + i * 0.03, 0.5 + Math.sin(spU * 3 + i * 2) * 0.08 + i * 0.03, 0.1 + i * 0.03); sp.scale.setScalar(1 - spU); }
      });
      F.blink(blink);
      mouth.set(mo, mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

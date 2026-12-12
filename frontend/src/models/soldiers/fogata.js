// "Fogata de Campaña" — fogata de leños cruzados dentro de un anillo de piedras, con brasas que laten,
// chispas que suben y llamas caricaturescas (glow). Sobre ella, un trípode de ramas del que cuelga un casco
// dado vuelta usado como olla (con sopa humeante), un par de medias secándose y una salchicha pinchada en un
// palito. No dispara: las balas que la atraviesan salen en llamas. muzzle = centro de las llamas.
// Acciones: idle (bucle), `hurt` (sacudón y llamarada), `place`.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy,
  kf, wobble, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { bake, woodTex, SPIN, report } from './_comun2.js';
import { flames, embers, puffs } from './_comun3.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const mStone = toon(0x8a8678, { rim: 0xffe0c0, rimStrength: 0.3 });
  const mStoneD = toon(0x5e5a50);
  const mLog = toon(0xffffff, { map: rep(woodTex('fogLog', '#7a4a24', '#4a2a12'), 1, 2) });
  const mLogEnd = toon(0xffffff, { map: paintedTexture('fogLogEnd', 64, (g, s) => {
    g.fillStyle = '#d8a868'; g.fillRect(0, 0, s, s);
    g.strokeStyle = '#8a5a2a'; g.lineWidth = 2; for (let r = 4; r < s / 2; r += 6) { g.beginPath(); g.arc(s / 2, s / 2, r, 0, 7); g.stroke(); }
  }) });
  const mChar = toon(0x2a1a14, { emissive: 0x3a0a00, rimStrength: 0.2 });
  const mCoal = glow(0xff5a10, 1.8);
  const mStick = toon(0x8a5a2a);
  const mRope = toon(0xc8b080);
  const mHelmet = toon(0xffffff, { map: rep(camoTexture(['#7f9142', '#5d6b2c', '#a7a960', '#424a26'], 121), 2, 1), rimStrength: 0.4 });
  const mHelmetRim = toon(0x4f5a28);
  const mSoup = toon(0xd8862a, { emissive: 0x5a2a00, rimStrength: 0.1 });
  const mCarrot = toon(0xff9a2a); const mPea = toon(0x6ac43a);
  const mChain = toon(0x5a5a64, { rimStrength: 0.4 });
  const mSock = toon(0xffffff, { map: paintedTexture('fogSock', 64, (g, s) => {
    g.fillStyle = '#e8e2d4'; g.fillRect(0, 0, s, s); g.fillStyle = '#d8322a'; g.fillRect(0, s * 0.1, s, s * 0.1); g.fillStyle = '#3a6ad8'; g.fillRect(0, s * 0.26, s, s * 0.07);
  }), side: THREE.DoubleSide });
  const mSausage = toon(0xb0502a, { rim: 0xffb080, rimStrength: 0.4 });

  // ---------- Anillo de piedras ----------
  bake(body, mStone, (q) => {
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; mesh(q, lumpy(sph(0.065, 12, 10), 0.18, 20, i), mStone, [Math.cos(a) * 0.27, 0.035, Math.sin(a) * 0.27], [i, i * 2, 0], [1.2, 0.75, 1]); }
  });
  bake(body, mStoneD, (q) => { for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.35; mesh(q, lumpy(sph(0.04, 10, 8), 0.2, 25, i + 9), mStoneD, [Math.cos(a) * 0.31, 0.07, Math.sin(a) * 0.31], [i, 0, i]); } }, { outline: 0.006 });
  // lecho de brasas
  const coals = grp(body, [0, 0.02, 0]);
  mesh(coals, lumpy(new THREE.SphereGeometry(0.2, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0.12, 30), mChar, [0, -0.02, 0], [0, 0, 0], [1, 0.3, 1]);
  const coalGlow = bake(coals, mCoal, (q) => { for (let i = 0; i < 10; i++) { const a = i * 2.4, r = 0.05 + (i % 4) * 0.035; mesh(q, lumpy(sph(0.025, 8, 6), 0.2, 30, i), mCoal, [Math.cos(a) * r, 0.03, Math.sin(a) * r]); } });
  // leños en pirámide
  const logs = grp(body, [0, 0.03, 0]);
  bake(logs, mLog, (q) => {
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; mesh(q, cyl(0.032, 0.036, 0.36, 10), mLog, [Math.cos(a) * 0.07, 0.08, Math.sin(a) * 0.07], [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9]); }
    mesh(q, cyl(0.035, 0.035, 0.42, 10), mLog, [0, 0.035, 0.12], [0, 0.3, Math.PI / 2]);
  });
  bake(logs, mLogEnd, (q) => {
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; const e = grp(q, [Math.cos(a) * 0.07, 0.08, Math.sin(a) * 0.07], [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9]); mesh(e, cyl(0.034, 0.034, 0.005, 10), mLogEnd, [0, -0.182, 0]); }
  }, { noOutline: true });

  // ---------- Fuego ----------
  const fire = flames(body, [0, 0.06, 0], { n: 5, r: 0.06, h: 0.44, w: 0.15, cores: 3 });
  const sparks = embers(body, [0, 0.25, 0], 6, { up: 0.5, spread: 0.07 });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.3, 0); body.add(muzzle);

  // ---------- Trípode con casco-olla ----------
  const tri = grp(body);
  bake(tri, mStick, (q) => {
    for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + Math.PI / 6, c = Math.cos(a), sn = Math.sin(a); mesh(q, tube([[c * 0.3, 0, sn * 0.3], [c * 0.15, 0.37, sn * 0.15], [0, 0.72, 0], [-c * 0.04, 0.8, -sn * 0.04]], 0.014, 10, 6), mStick); }
  });
  mesh(tri, torus(0.03, 0.01, 6, 12), mRope, [0, 0.71, 0], [Math.PI / 2, 0, 0]).userData.outlineThickness = 0.004;
  const potP = grp(tri, [0, 0.7, 0]);
  const chain = mesh(potP, cyl(0.004, 0.004, 0.18, 4), mChain, [0, -0.09, 0]); chain.userData.noOutline = true;
  const pot = grp(potP, [0, -0.25, 0]);
  mesh(pot, new THREE.SphereGeometry(0.12, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mHelmet, [0, 0.06, 0], [0, 0, 0], [1, 0.9, 1]);
  mesh(pot, torus(0.12, 0.013, 6, 24), mHelmetRim, [0, 0.06, 0], [Math.PI / 2, 0, 0]);
  mesh(pot, tube([[-0.12, 0.06, 0], [-0.05, 0.2, 0], [0.05, 0.2, 0], [0.12, 0.06, 0]], 0.005, 12, 4), mChain).userData.noOutline = true;
  const soup = mesh(pot, cyl(0.11, 0.11, 0.01, 22), mSoup, [0, 0.055, 0]);
  bake(soup, mCarrot, (q) => { for (const [x, z] of [[0.04, 0.03], [-0.05, -0.02], [0.0, -0.06]]) mesh(q, sph(0.016, 8, 6), mCarrot, [x, 0.006, z], [0, 0, 0], [1, 0.6, 1]); }, { noOutline: true });
  bake(soup, mPea, (q) => { for (const [x, z] of [[-0.03, 0.05], [0.06, -0.03]]) mesh(q, sph(0.013, 8, 6), mPea, [x, 0.006, z]); }, { noOutline: true });
  const steam = puffs(pot, [0, 0.08, 0], 3, { r: 0.03, up: 0.25, speed: 0.5, alpha: 0.45 });
  // medias secándose en una pata del trípode
  const socks = grp(tri, [0.09, 0.56, -0.11], [0, 0.6, 0]);
  bake(socks, mSock, (q) => { for (const dz of [-0.025, 0.025]) { mesh(q, roundedBox(0.035, 0.12, 0.012, 0.01, 2), mSock, [0, -0.06, dz]); mesh(q, roundedBox(0.06, 0.035, 0.012, 0.012, 2), mSock, [0.02, -0.12, dz]); } }, { outline: 0.004 });
  // salchicha en un palito clavado en el suelo
  const skewer = grp(body, [0.3, 0, 0.18], [0, 0, 0.85]);
  mesh(skewer, cyl(0.007, 0.007, 0.4, 6), mStick, [0, 0.2, 0]);
  mesh(skewer, capsule(0.02, 0.07, 6, 10), mSausage, [0, 0.36, 0]);

  
  finish(root, 0.011);
  report(root, 'fogata');

  // ---------- Animación ----------
  const st = actions({ hurt: 0.35, place: 0.42 });
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.2 + SPIN, 0); body.scale.set(1, 1, 1);
      let k = 1 + Math.sin(t * 3.1) * 0.06 + Math.sin(t * 7.3) * 0.04, sp = 1;
      potP.rotation.set(Math.sin(t * 1.3) * 0.06, 0, Math.sin(t * 1.1 + 1) * 0.06);
      socks.rotation.set(Math.sin(t * 1.7) * 0.15, 0.6, 0);
      logs.position.set(0, 0.03, 0);
      const h = st.get('hurt');
      if (h != null) {
        k += kf(h, [[0, 0], [0.05, 0.6], [0.35, 0]]); sp = 2.5;
        logs.position.x = wobble(h, 60, 10) * 0.02;
        potP.rotation.z += wobble(h, 30, 6) * 0.3;
      }
      fire.update(t, k);
      sparks.update(t, sp);
      steam.update(t, 1);
      coalGlow.scale.setScalar(1 + Math.sin(t * 4) * 0.05);
      placePose(body, st.get('place'));
    },
  };
}

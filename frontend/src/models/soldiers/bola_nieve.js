// "Tirador de Bolas de Nieve" — cabo bajito de parka nevada, gorro de lana verde con pompón y orejeras
// de trenza, nariz roja, la lengua afuera de pura concentración y una honda militar de madera con
// cinta de camuflaje. A sus pies, un cajón de "MUNICIÓN FRÍA" lleno de bolas. `shoot` = suelta la goma
// (la bola sale de `muzzle`, en la horquilla) y vuelve a tensar con otra bola.
import {
  THREE, toon, roundedBox, capsule, paintedTexture,
  mesh, grp, sph, cyl, tube, lumpy, limb, stretch,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { setLid, woodTex, SPIN, report } from './_comun2.js';
import { arcMats, arctic, arcArm, knitTex, snowPatch, bake, handBaked } from './_artico.js';

function crateTex() {
  return paintedTexture('arcAmmoCrate', 256, (g, s) => {
    g.fillStyle = '#8a6a3e'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,0.08)' : 'rgba(255,240,210,0.07)'; g.fillRect(0, i * s / 4, s, s / 4); g.fillStyle = 'rgba(40,24,10,0.6)'; g.fillRect(0, i * s / 4, s, 3); }
    g.fillStyle = 'rgba(40,24,10,0.55)'; g.fillRect(0, 0, 10, s); g.fillRect(s - 10, 0, 10, s);
    g.fillStyle = '#f2f6fa'; g.font = `bold ${s * 0.13}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('MUNICIÓN', s / 2, s * 0.4, s * 0.85); g.fillText('FRÍA', s / 2, s * 0.62, s * 0.85);
    g.fillStyle = 'rgba(240,248,255,0.9)'; g.filter = 'blur(2px)';
    for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(i * s / 8, 4, 10 + (i % 3) * 5, 0, 7); g.fill(); }
    g.filter = 'none';
  });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const M = arcMats('bolazo', { seed: 7, name: 'BOLAZO', mitt: '#c8322e', scarfA: '#e0a020', scarfB: '#3a5a8a' });
  const mKnit = toon(0xffffff, { map: knitTex('beanieGreen', '#2f7a4a', '#f2ead8') });
  const mWood = toon(0xffffff, { map: woodTex('sling', '#a8682e', '#5e3518') });
  const mTape = toon(0xffffff, { map: paintedTexture('slingTape', 64, (g, s) => {
    g.fillStyle = '#d8dee4'; g.fillRect(0, 0, s, s); g.fillStyle = '#7d8d9a';
    for (let i = 0; i < 6; i++) { g.beginPath(); g.arc((i * 23) % s, (i * 37) % s, 8, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, i * 16 + 4); g.lineTo(s, i * 16 + 12); g.stroke(); }
  }) });
  const mRubber = toon(0xd8a040, { rimStrength: 0.3 });
  const mLeather = toon(0x6a4024);
  const mCrate = toon(0xffffff, { map: crateTex() });
  const mBall = toon(0xdfeaf3, { rim: 0xbfe8ff, rimStrength: 0.35 });

  // ---------- Cuerpo ----------
  const A = arctic(body, M, {
    seed, hat: 'beanie', hatMat: mKnit, girth: 1.02,
    face: { browTilt: -0.12 },
    mouth: { x: 0.12, y: -0.44, w: 0.05, h: 0.03, roll: -0.2, tongueOut: 0.5, open: 0.7 },
  });
  const { torso, head, F, mouth } = A;
  mouth.tongue.scale.set(1.5, 0.75, 1.1);
  snowPatch(body, M, 0.3, [0.02, 0, 0], 3);

  // ---------- Honda ----------
  const sling = grp(torso, [0.4, 0.22, -0.02]);
  mesh(sling, cyl(0.016, 0.019, 0.1, 10), mWood, [0, -0.04, 0]);
  mesh(sling, cyl(0.02, 0.02, 0.06, 10), mTape, [0, -0.035, 0]);
  const forkPts = (s) => [[0, 0.0, 0], [0, 0.04, s * 0.025], [0, 0.09, s * 0.055], [0, 0.135, s * 0.06]];
  bake(sling, mWood, (t) => { for (const s of [-1, 1]) mesh(t, tube(forkPts(s), 0.013, 12, 7), mWood); mesh(t, sph(0.019, 10, 8), mWood, [0, 0.005, 0]); });
  const tipL = new THREE.Object3D(); tipL.position.set(0, 0.125, -0.06); sling.add(tipL);
  const tipR = new THREE.Object3D(); tipR.position.set(0, 0.125, 0.06); sling.add(tipR);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.02, 0.12, 0); sling.add(muzzle);
  const handL = handBaked(sling, M.mitt, 0.048, -1, [0, -0.035, -0.01], { mitt: true });
  handL.rotation.set(0, 0, Math.PI / 2);

  // tirador (bolsa de cuero + bola) y gomas
  const pull = grp(torso, [0.2, 0.31, 0.1]);
  const pouch = mesh(pull, lumpy(sph(0.034, 12, 8), 0.05, 30), mLeather, [0.0, 0, 0], [0, 0, 0], [0.55, 1.05, 1.2]);
  const ball = mesh(pull, lumpy(sph(0.04, 14, 10), 0.06, 40, 2), mBall, [0.028, 0, 0]);
  const bandL = limb(torso, 0.0075, mRubber), bandR = limb(torso, 0.0075, mRubber);
  bandL.userData.outlineThickness = 0.004; bandR.userData.outlineThickness = 0.004;
  const handR = handBaked(pull, M.mitt, 0.048, 1, [-0.035, -0.01, 0.01], { mitt: true });
  handR.rotation.set(0, Math.PI, Math.PI / 2);

  const armR = arcArm(body, A.shR, handR, M);
  const armL = arcArm(body, A.shL, handL, M);

  // ---------- Cajón de munición fría ----------
  const crate = grp(body, [-0.2, 0, 0.2], [0, 0.5, 0]);
  mesh(crate, roundedBox(0.2, 0.12, 0.14, 0.012, 2), mCrate, [0, 0.06, 0]);
  bake(crate, mBall, (t) => {
    [[-0.05, 0.13, -0.03], [0.03, 0.135, -0.035], [0.06, 0.13, 0.03], [-0.03, 0.13, 0.035], [0.0, 0.17, 0.0], [-0.065, 0.12, 0.05]].forEach(([x, y, z], i) => mesh(t, lumpy(sph(0.035, 12, 8), 0.07, 40, i), mBall, [x, y, z]));
  }, { outline: 0.006 });

  finish(root);
  report(root, 'bola_nieve');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.42, hurt: 0.3, place: 0.42 });
  const P = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const PULL = new THREE.Vector3(0.2, 0.31, 0.1);
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.25 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: apunta tenso, rodillas que rebotan, lengua afuera, un ojo entrecerrado ---
      const bob = Math.sin(t * 3.2);
      body.position.y = Math.abs(bob) * 0.006;
      torso.rotation.set(Math.sin(t * 1.3) * 0.02, 0, -0.06 + bob * 0.012);
      head.rotation.set(-0.08 + Math.sin(t * 1.3) * 0.03, -0.2, 0.06 + Math.sin(t * 1.6) * 0.03);
      sling.position.set(0.4, 0.22 + Math.sin(t * 2.1) * 0.006, -0.02); sling.rotation.set(-0.1, 0, Math.sin(t * 1.4) * 0.04);
      let pullK = 1, tremble = Math.sin(t * 38) * 0.0025, ballVis = 1;
      let squint = 0.38 + Math.sin(t * 0.9) * 0.05, open2 = 0.1, blink = blinkAt(t, seed);
      let mo = 0.7 + Math.sin(t * 2.3) * 0.08, mw = 1;
      mouth.tongue.position.x = 0.006 + Math.sin(t * 2.3) * 0.004;
      A.F.brows[0].rotation.z = A.F.brows[0].userData.baseRoll - 0.3;
      A.F.brows[1].rotation.z = A.F.brows[1].userData.baseRoll + 0.15;
      let wind = 1;

      // --- disparo: suelta (t=0), la goma latiga, rebote del cuerpo, y recarga con otra bola ---
      const s = st.get('shoot');
      if (s != null) {
        pullK = kf(s, [[0, 1], [0.03, -0.25], [0.07, 0.1], [0.1, -0.05], [0.14, 0], [0.22, 0], [0.38, 1], [0.42, 1]]);
        ballVis = s < 0.02 ? 1 : kf(s, [[0.02, 0], [0.18, 0], [0.3, 1]]);
        body.position.x += kf(s, [[0, 0], [0.04, -0.03], [0.16, 0], [0.42, 0]]);
        const sq = kf(s, [[0, 1], [0.04, 1.08], [0.1, 0.94], [0.18, 1.02], [0.42, 1]]);
        body.scale.set(2 - sq, sq, 2 - sq);
        torso.rotation.z += kf(s, [[0, 0], [0.04, -0.14], [0.16, 0.04], [0.42, 0]]);
        sling.rotation.z += wobble(s, 50, 10) * 0.25;
        head.rotation.z += kf(s, [[0, 0], [0.05, -0.12], [0.2, 0.02], [0.42, 0]]);
        squint = kf(s, [[0, 0.6], [0.03, 0], [0.2, 0], [0.38, 0.55]]);
        open2 = kf(s, [[0, 0.1], [0.03, 0], [0.3, 0], [0.42, 0.1]]);
        mo = kf(s, [[0, 0.7], [0.04, 1.4], [0.22, 1.2], [0.42, 0.7]]); mw = kf(s, [[0, 1], [0.05, 1.25], [0.42, 1]]);
        tremble = 0; wind = 2;
      }
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.16], [0.3, 0]]);
        squint = open2 = kf(h, [[0, 0.4], [0.04, 1], [0.22, 1], [0.3, 0.4]]);
        mo = 1.3; mw = 1.3; wind = 2.5;
      }
      if (placePose(body, st.get('place'))) blink = Math.max(blink, st.get('place') < 0.15 ? 0.7 : 0);

      // posición del tirador: entre la mejilla (tenso) y la horquilla (suelto)
      body.updateWorldMatrix(true, true);
      muzzle.getWorldPosition(P); torso.worldToLocal(P); P.x -= 0.03;
      pull.position.lerpVectors(P, PULL, Math.max(-0.4, pullK));
      if (pullK < 0) pull.position.set(P.x - pullK * 0.12, P.y, P.z);
      pull.position.y += tremble; pull.position.z += tremble * 0.6;
      pull.rotation.set(0, 0, 0);
      ball.scale.setScalar(Math.max(0.001, ballVis));
      ball.visible = ballVis > 0.01;

      A.idle(t, 1, wind);
      setLid(F, 0, Math.max(squint, blink));
      setLid(F, 1, Math.max(open2, blink));
      F.blink(blink * 0.5);
      mouth.set(mo, mw);
      body.updateWorldMatrix(true, true);
      // gomas: de cada punta de la horquilla a la bolsa
      pouch.getWorldPosition(b); torso.worldToLocal(b);
      tipL.getWorldPosition(a); torso.worldToLocal(a); stretch(bandL, a, b);
      tipR.getWorldPosition(a); torso.worldToLocal(a); stretch(bandR, a, b);
      armR.solve(); armL.solve();
    },
  };
}

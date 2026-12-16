// "Bola de Avalancha" — bola de nieve gigante con cara de travesura: guiño, sonrisa con la lengua afuera,
// cejas de ramitas, un casco de soldado clavado de costado en la coronilla, ramitas, piedras y una bota
// perdida incrustadas. Idle: se balancea impaciente y se ríe por lo bajo. `shoot`/`place` = empieza a
// rodar: rotación continua sobre el eje Z (hacia +X) en bucle, con nieve que salta. `stop()` la frena.
import {
  THREE, toon, roundedBox, capsule, paintedTexture,
  mesh, grp, sph, cyl, tube, lumpy, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { openMouth, setLid, SPIN, report, rng } from './_comun2.js';
import { helmetM1, puffs } from './_comun3.js';
import { bake, snowPatch, arcMats } from './_artico.js';

function snowTex() {
  return paintedTexture('arcSnowBall', 256, (g, s) => {
    g.fillStyle = '#eef4fa'; g.fillRect(0, 0, s, s);
    const r = rng(12);
    g.filter = 'blur(5px)';
    for (let i = 0; i < 26; i++) { g.fillStyle = r() > 0.5 ? 'rgba(150,180,210,0.35)' : 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(r() * s, r() * s, 10 + r() * 26, 5 + r() * 10, r() * 3, 0, 7); g.fill(); }
    g.filter = 'none';
    // capas enrolladas (vetas de rodar)
    g.strokeStyle = 'rgba(120,150,185,0.45)'; g.lineWidth = 2.5;
    for (let i = 0; i < 9; i++) { const y = r() * s; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin(x * 0.05 + i) * 5); g.stroke(); }
    for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(r() * s, r() * s, 2, 2); }
  }, { repeat: true });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const M = arcMats('avalancha', { seed: 23 });

  // ---------- Materiales ----------
  const mSnow = toon(0xbccbdb, { map: snowTex(), rim: 0xcfeeff, rimStrength: 0.12 });
  const mFace = toon(0xb4c4d4, { rimStrength: 0.1 });
  const mTwig = toon(0x5a3a1e);
  const mStone = toon(0x6a6a72);
  const mHelmet = toon(0x6f7d38, { rimStrength: 0.4 }); const mHelmetRim = toon(0x4a5426);
  const mBoot = toon(0x4a3328); const mSole = toon(0x221a1a);
  const mCheek = toon(0x8ab8ff, { rimStrength: 0 });
  const mCarrot = toon(0xff8a1a);

  const RB = 0.4;
  snowPatch(body, M, 0.42, [-0.05, 0, 0], 13);
  const hop = grp(body, [0, RB, 0]);
  const roll = grp(hop);
  mesh(roll, lumpy(sph(RB, 32, 24), 0.035, 7, 2), mSnow);
  // cara (va pegada a la bola: rueda con ella)
  const faceG = grp(roll, [0, 0.03, 0], [0, -0.75, 0]);
  const F = buildFace(faceG, mFace, {
    R: RB, eyeSize: 0.085, eyeGap: 0.1, eyeY: 0.18, eyeOut: 0.006, pupil: 0.8, iris: 0x2a3a5a, white: 0xffffff,
    lidMat: mSnow, lid: 0.5,
    browMat: mTwig, browY: 0.42, browX: 0.27, browLen: 0.09, browThick: 0.022, browTilt: -0.2,
    noseR: 0.045, noseY: -0.02, noseMat: mCarrot, nostrils: false, ears: false,
    blushMat: mCheek, blushY: -0.08, blushSize: 1.6, mouth: null,
  });
  F.nose.scale.set(0.8, 0.8, 2.2);
  const mouth = openMouth(F, { y: -0.26, x: 0.04, w: 0.12, h: 0.065, open: 0.8, roll: -0.15, tongueOut: 0.6 });
  mouth.tongue.scale.set(1.5, 0.7, 1.2);
  // casco clavado de costado en la coronilla
  const helm = helmetM1(roll, mHelmet, mHelmetRim, 0.17, [-0.08, RB * 0.86, 0.06], { band: toon(0x3d4524) });
  helm.rotation.set(0.35, 0.4, 0.45);
  // ramitas, piedras y una bota perdida
  bake(roll, mTwig, (t) => {
    mesh(t, tube([[0, 0, 0], [0.06, 0.04, 0], [0.13, 0.05, 0.02], [0.18, 0.1, 0.02]], 0.01, 10, 5), mTwig, [-0.32, 0.1, -0.24], [0.2, 2.2, 0.4]);
    mesh(t, tube([[0, 0, 0], [0.04, 0.03, 0], [0.08, 0.08, 0]], 0.007, 8, 4), mTwig, [-0.2, 0.3, -0.25], [0, 2.5, 0]);
    mesh(t, tube([[0, 0, 0], [0.05, 0.02, 0.0], [0.11, 0.0, 0.0]], 0.008, 8, 4), mTwig, [0.1, -0.2, 0.33], [0.3, -0.5, -0.4]);
  }, { outline: 0.004 });
  bake(roll, mStone, (t) => { [[0.12, -0.3, 0.22], [-0.3, -0.18, 0.18], [-0.1, 0.2, 0.34], [0.25, 0.05, -0.3]].forEach((p, i) => mesh(t, lumpy(sph(0.03 + i * 0.005, 8, 6), 0.2, 30, i), mStone, p)); }, { outline: 0.004 });
  const boot = grp(roll, [-0.33, -0.12, 0.17], [0.3, 0.5, 2.3]);
  mesh(boot, roundedBox(0.14, 0.07, 0.09, 0.03, 2), mBoot, [0.0, 0.0, 0]);
  mesh(boot, cyl(0.04, 0.04, 0.08, 12), mBoot, [-0.04, 0.05, 0]);
  mesh(boot, roundedBox(0.15, 0.018, 0.1, 0.008, 1), mSole, [0.005, -0.036, 0]);
  // nieve que salta al rodar
  const spray = puffs(body, [-0.3, 0.02, 0], 4, { r: 0.06, up: 0.25, drift: -0.35, speed: 1.4, alpha: 0.75, color: 0xf2f8ff });
  const muzzle = new THREE.Object3D(); muzzle.position.set(RB, RB, 0); body.add(muzzle);

  finish(root);
  report(root, 'avalancha');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.35, hurt: 0.3, place: 0.42 });
  let rolling = false, rollA = 0, rollV = 0;
  const play = (a) => {
    if (a === 'shoot' || a === 'place' || a === 'roll') rolling = true;
    if (a === 'idle') rolling = false;
    return a === 'roll' ? 0 : st.play(a);
  };
  return {
    root, muzzle, play,
    /** Frena la bola (vuelve al idle). */
    stop() { rolling = false; },
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.2 + SPIN, 0); body.scale.set(1, 1, 1);
      hop.position.set(0, RB, 0); hop.rotation.set(0, 0, 0); hop.scale.set(1, 1, 1);
      let blink = blinkAt(t, seed), wink = 0.85, mo = 0.8, mw = 1, sprayK = 0;
      // velocidad de rodado (acelera al arrancar)
      rollV += ((rolling ? 9 : 0) - rollV) * Math.min(1, dt * (rolling ? 4 : 6));
      rollA -= rollV * dt;
      if (!rolling) {
        // --- idle: se mece impaciente adelante/atrás y se ríe por lo bajo ---
        const rock = Math.sin(t * 2.2);
        rollA += (rock * 0.12 - rollA) * Math.min(1, dt * 8);
        const giggle = Math.max(0, Math.sin(t * 0.9)) ** 4;
        hop.position.y += Math.abs(Math.sin(t * 18)) * 0.01 * giggle;
        hop.scale.set(1 + giggle * 0.02, 1 - giggle * 0.02, 1 + giggle * 0.02);
        mo = 0.6 + giggle * 0.6; mw = 1 + giggle * 0.2;
        F.eyes.rotation.y = Math.sin(t * 0.7) * 0.15;
      } else {
        const bump = Math.abs(Math.sin(t * 7));
        hop.position.y += bump * 0.025;
        hop.scale.set(1 + bump * 0.03, 1 - bump * 0.04, 1 + bump * 0.03);
        mo = 1.3; mw = 1.2; wink = 0; sprayK = Math.min(1, rollV / 6);
      }
      roll.rotation.set(0, 0, rollA);
      const s = st.get('shoot');
      if (s != null) {
        const sq = kf(s, [[0, 1], [0.08, 0.85], [0.18, 1.08], [0.35, 1]]);
        hop.scale.set(2 - sq, sq, 2 - sq);
        hop.position.x += kf(s, [[0, 0], [0.08, -0.05], [0.2, 0.03], [0.35, 0]]);
        mo = 1.5;
      }
      const h = st.get('hurt');
      if (h != null) {
        hop.position.x += wobble(h, 50, 9) * 0.03;
        hop.scale.multiplyScalar(1 + wobble(h, 40, 10) * 0.05);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]])); mo = 1.3;
      }
      if (placePose(body, st.get('place'))) wink = 0;
      spray.update(t, sprayK);
      setLid(F, 0, Math.max(wink, blink));
      setLid(F, 1, Math.max(0.15, blink));
      mouth.set(mo, mw);
    },
  };
}

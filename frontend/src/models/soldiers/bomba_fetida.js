// "Bomba Fétida" — bomba redonda verde con banda de neón lima, válvula y símbolo de peligro biológico.
// Tiene cara de asco (ojos entrecerrados, lengua fuera), una nube de olor animada a su alrededor y
// moscas zumbando. `hurt` = escupe un chorro de gas verde por la válvula. Sin disparo.
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture,
  mesh, grp, sph, cyl, torus, lumpy, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, rivets,
} from './_comun.js';
import { NEON, futMats } from './_futuro.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const M = futMats('fetida', { accent: NEON.green, accent2: NEON.magenta });
  const mShell = toon(0xffffff, { map: paintedTexture('fetidaShell', 256, (g, s) => {
    const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, '#5a9a2a'); gr.addColorStop(1, '#244a16');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(80,60,20,0.35)'; g.beginPath(); g.arc((i * 71) % s, (i * 43) % s, 6 + (i % 4) * 4, 0, 7); g.fill(); }
    // símbolo de riesgo biológico simplificado (lado de cámara: u≈0)
    for (const cx of [s * 0.02, s * 0.98, s * 0.5]) {
      g.fillStyle = '#1a2a10';
      for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + k * 2.09; g.beginPath(); g.arc(cx + Math.cos(a) * 18, s * 0.42 + Math.sin(a) * 18, 15, 0, 7); g.fill(); }
      g.fillStyle = '#8ad04a'; g.beginPath(); g.arc(cx, s * 0.42, 8, 0, 7); g.fill();
    }
  }), rim: 0xd8ffb0, rimStrength: 0.4 });
  const mSkinG = toon(0x6aa83a, { rim: 0xe8ffc0, rimStrength: 0.3 });
  const mTongue = toon(0xd85a7a);
  const mFly = toon(0x1a1a22); const mWing = toon(0xd8e8ff, { transparent: true, opacity: 0.6 });
  const mStink = [0, 1, 2, 3, 4].map(() => glow(0xc8e040, 1.0, { transparent: true, opacity: 0.35, depthWrite: false }));
  const mGas = glow(0xa8e040, 1.2, { transparent: true, opacity: 0.6, depthWrite: false });

  // ---------- Bomba ----------
  const bomb = grp(body);
  const R = 0.2;
  const shell = mesh(bomb, sph(R, 32, 24), mShell, [0, R + 0.02, 0], [0, 0, 0], [1, 0.95, 1]);
  mesh(bomb, torus(R * 0.86, 0.014, 8, 48), M.grey, [0, R * 0.5, 0], [Math.PI / 2, 0, 0]);
  mesh(bomb, torus(R * 0.87, 0.006, 6, 48), M.neon, [0, R * 0.5 + 0.016, 0], [Math.PI / 2, 0, 0]).userData.noOutline = true;
  rivets(bomb, M.grey, [[R, R + 0.02, 0.05], [-R, R + 0.02, 0.05], [0.05, R + 0.02, R], [0.05, R + 0.02, -R]], 0.01);
  // patas/base
  mesh(bomb, cyl(0.1, 0.13, 0.04, 20), M.dark, [0, 0.02, 0]);
  // válvula y tapón en lo alto
  const valve = grp(bomb, [-0.02, 2 * R - 0.005, 0], [0, 0, 0.15]);
  mesh(valve, cyl(0.05, 0.06, 0.05, 18), M.armor, [0, 0.02, 0]);
  mesh(valve, cyl(0.03, 0.03, 0.05, 14), M.grey, [0, 0.065, 0]);
  const cap = grp(valve, [0, 0.095, 0]);
  mesh(cap, cyl(0.045, 0.045, 0.015, 16), M.neon2, [0, 0, 0]).userData.noOutline = true;
  mesh(cap, roundedBox(0.09, 0.012, 0.02, 0.005, 1), M.dark, [0, 0.012, 0]);
  // cara de asco
  const head = grp(bomb, [0, R + 0.02, 0], [0, -0.85, 0]);
  const F = buildFace(head, mSkinG, {
    R, eyeSize: 0.05, eyeGap: 0.062, eyeY: 0.18, iris: 0x2a3a10, pupil: 0.8, lidMat: mSkinG, lid: 0.42, lidTilt: 0.35,
    browMat: toon(0x2a4a18), browY: 0.45, browX: 0.34, browTilt: 0.5, browLen: 0.05, browThick: 0.016,
    noseR: 0.03, noseY: -0.05, noseMat: toon(0x7ab84a), ears: false,
    mouth: 'o', mouthY: -0.3, mouthW: 0.045,
  });
  const tongue = mesh(F.face, capsule(0.022, 0.03, 6, 10), mTongue, [0, 0, 0]);
  F.place(tongue, 0.05, -0.42, 0.01); tongue.rotation.x += 0.5; tongue.scale.set(1.2, 1, 0.5);
  // pinza en la nariz (no aguanta su propio olor)
  const clip = mesh(F.face, roundedBox(0.06, 0.016, 0.02, 0.006, 1), M.neon2, [0, 0, 0]); F.place(clip, 0, -0.05, 0.03); clip.userData.noOutline = true;

  // ---------- Nube de olor y moscas ----------
  const cloud = grp(body);
  const puffs = mStink.map((m, i) => { const p = mesh(cloud, lumpy(sph(0.08, 12, 10), 0.2, 9, i), m); p.userData.noOutline = true; return p; });
  const flies = [];
  for (let i = 0; i < 3; i++) {
    const f = grp(cloud);
    mesh(f, sph(0.012, 8, 6), mFly);
    for (const sz of [-1, 1]) mesh(f, sph(0.01, 6, 4), mWing, [0, 0.008, sz * 0.01], [0, 0, 0], [1.2, 0.3, 0.8]).userData.noOutline = true;
    flies.push(f);
  }
  const gas = [];
  for (let i = 0; i < 4; i++) { const g = mesh(valve, sph(0.035, 10, 8), mGas.clone()); g.userData.noOutline = true; g.visible = false; gas.push(g); }
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, R + 0.02, 0); bomb.add(muzzle);

  finish(root);

  const S = actions({ hurt: 0.5, place: 0.42 });
  return {
    root, muzzle, play: S.play,
    update(dt) {
      S.tick(dt);
      const t = S.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); body.scale.set(1, 1, 1);
      // --- idle: se balancea mareada, arcadas periódicas, nube y moscas en órbita ---
      const cyc = (t % 4) / 4;
      const gag = kf(cyc, [[0, 0], [0.75, 0], [0.8, 1], [0.86, 0.3], [0.9, 1], [0.96, 0], [1, 0]]);
      bomb.rotation.set(Math.sin(t * 1.3) * 0.05, 0, Math.sin(t * 1.7) * 0.06 - gag * 0.08);
      bomb.scale.set(1 + gag * 0.05, 1 - gag * 0.06, 1 + gag * 0.05);
      tongue.scale.set(1.2, 1 + gag * 0.6, 0.5);
      puffs.forEach((p, i) => {
        const u = (t * 0.25 + i / puffs.length) % 1, a = i * 1.26 + t * 0.4;
        p.position.set(Math.cos(a) * (0.26 + u * 0.1) - 0.08, 0.3 + u * 0.5, Math.sin(a) * (0.26 + u * 0.1) - 0.1);
        p.scale.setScalar(0.6 + u * 0.9); p.material.opacity = 0.38 * Math.sin(u * Math.PI);
      });
      flies.forEach((f, i) => {
        const a = t * (3 + i) + i * 2;
        f.position.set(Math.cos(a) * 0.3, 0.45 + Math.sin(t * 5 + i) * 0.08 + i * 0.06, Math.sin(a) * 0.3);
        f.rotation.y = -a; f.children[1].rotation.x = Math.sin(t * 80) * 0.6; f.children[2].rotation.x = -Math.sin(t * 80) * 0.6;
      });
      let blink = Math.max(blinkAt(t, seed), gag * 0.7), mouthS = 0.7 + gag * 0.8;
      gas.forEach((g) => (g.visible = false));
      cap.position.y = 0.095; cap.rotation.y = 0;
      const h = S.get('hurt');
      if (h != null) {
        bomb.position.x = wobble(h, 50, 8) * 0.03;
        cap.position.y = 0.095 + kf(h, [[0, 0], [0.05, 0.05], [0.4, 0.03], [0.5, 0]]); cap.rotation.y = h * 20;
        gas.forEach((g, i) => { const u = (h - i * 0.05) / 0.35; g.visible = u > 0 && u < 1; g.position.set(u * 0.12, 0.1 + u * 0.3, (i - 1.5) * 0.03 * u); g.scale.setScalar(0.6 + u * 2.2); g.material.opacity = 0.6 * (1 - u); });
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.4, 0.9], [0.5, 0]])); mouthS = 1.3;
      } else bomb.position.x = 0;
      placePose(body, S.get('place'));
      F.blink(Math.min(1, blink));
      F.mouth.scale.set(1, mouthS, 1);
    },
  };
}

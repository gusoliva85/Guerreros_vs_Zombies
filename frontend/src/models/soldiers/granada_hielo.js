// "Granada Polar" — una granada de piña congelada con carita: escarcha, grietas de hielo que brillan,
// carámbanos, gorro de nieve y dientes castañeteando. Tirita sin parar. muzzle en su centro.
import {
  THREE, toon, glow, roundedBox, capsule, paintedTexture, PAL,
  mesh, grp, sph, cyl, lathe, tube, torus, lumpy, buildFace, starGeo,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, smoothLathe, rivets,
} from './_comun.js';

function iceTex() {
  return paintedTexture('iceNade2', 512, (g, z) => {
    const gr = g.createLinearGradient(0, 0, 0, z);
    gr.addColorStop(0, '#7cc4ea'); gr.addColorStop(0.5, '#3a8cc8'); gr.addColorStop(1, '#1e5a96');
    g.fillStyle = gr; g.fillRect(0, 0, z, z);
    // gajos de la piña
    for (let i = 0; i <= 8; i++) { g.fillStyle = 'rgba(30,80,120,0.45)'; g.fillRect(i * z / 8 - 3, 0, 6, z); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(i * z / 8 + 3, 0, 3, z); }
    for (let j = 1; j < 6; j++) { const y = j * z / 6; g.fillStyle = 'rgba(30,80,120,0.45)'; g.fillRect(0, y - 3, z, 6); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, y + 3, z, 3); }
    // escarcha
    g.filter = 'blur(4px)';
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(230,248,255,0.45)'; g.beginPath(); g.arc((i * 131) % z, z - (i * 71) % (z * 0.3), 8 + (i % 5) * 5, 0, 7); g.fill(); }
    g.filter = 'none';
    for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect((i * 97.3) % z, (i * 53.1) % z, 2, 2); }
  });
}
export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const mIce = toon(0xd0e8f8, { map: iceTex(), rim: 0xbfefff, rimStrength: 0.25, emissive: 0x0e3a5c, emissiveIntensity: 0.6 });
  const mFrost = toon(0xc4dff0, { rim: 0xffffff, rimStrength: 0.2 });
  const mMetal = toon(0x8aa4b8, { rim: 0xffffff, rimStrength: 0.6 });
  const mMetalD = toon(0x4a6478, { rimStrength: 0.4 });
  const mIcicle = toon(0xbff0ff, { emissive: 0x1a5a7a, rim: 0xffffff, rimStrength: 0.9, transparent: true, opacity: 0.9 });
  const mFace = toon(0xcdeefc, { rim: 0xffffff, rimStrength: 0.3 });
  const mBlush = toon(0x8ab8ff, { rimStrength: 0 });
  const mGlowRing = glow(0x5ad8ff, 1.4, { transparent: true, opacity: 0.45, depthWrite: false });
  const mFlake = glow(0xe8fbff, 2.2);

  // ---------- Cuerpo de la granada ----------
  const nade = grp(body);
  const prof = [[0, 0.02], [0.07, 0.02], [0.115, 0.06], [0.135, 0.13], [0.13, 0.21], [0.1, 0.27], [0.055, 0.3], [0, 0.305]];
  const shell = mesh(nade, smoothLathe(prof, 30, 36), mIce);
  // anillos de escarcha en las juntas
  for (const [y, rr] of [[0.065, 0.12], [0.262, 0.092]]) mesh(nade, lumpy(torus(rr, 0.008, 6, 40), 0.2, 160), mFrost, [0, y, 0], [Math.PI / 2, 0, 0]).userData.noOutline = true;
  // grietas de hielo que brillan (del lado de cámara, detrás de la carita)
  const mCrack = glow(0x6ae4ff, 1.3);
  const prR = (y) => { let r = 0; for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) { const [r0, y0] = prof[i - 1], [r1, y1] = prof[i]; r = r0 + (r1 - r0) * (y - y0) / (y1 - y0); break; } return r + 0.003; };
  [[2.3, [[0, 0.22], [0.12, 0.18], [0.05, 0.14], [0.2, 0.1], [0.15, 0.06]]], [3.3, [[0, 0.2], [-0.1, 0.15], [0.05, 0.11], [-0.05, 0.07]]]].forEach(([a0, pts]) => {
    const P = pts.map(([da, y]) => { const a = a0 + da, r = prR(y); return [Math.cos(a) * r, y, Math.sin(a) * r]; });
    mesh(nade, tube(P, 0.0035, 24, 4), mCrack).userData.noOutline = true;
  });
  // espoleta, palanca, anilla
  const top = grp(nade, [0, 0.3, 0], [0, Math.PI * 0.75, 0]);
  mesh(top, cyl(0.04, 0.05, 0.05, 18), mMetal, [0, 0.02, 0]);
  mesh(top, cyl(0.028, 0.035, 0.03, 16), mMetalD, [0, 0.055, 0]);
  rivets(top, mMetalD, [[0.05, 0.02, 0], [-0.05, 0.02, 0], [0, 0.02, 0.05], [0, 0.02, -0.05]], 0.006);
  const lever = mesh(top, tube([[0.03, 0.06, 0.0], [0.08, 0.045, 0.0], [0.13, -0.03, 0.0], [0.145, -0.13, 0.0], [0.14, -0.2, 0.0]], 0.012, 20, 6), mMetal);
  lever.scale.set(1, 1, 2.2);
  const ringP = grp(top, [-0.05, 0.05, 0.04], [0.4, 0.5, 0.2]);
  mesh(ringP, torus(0.035, 0.007, 8, 22), mMetal);
  mesh(ringP, cyl(0.004, 0.004, 0.06, 6), mMetal, [0.03, 0.0, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  // gorro de nieve
  const snow = mesh(top, lumpy(sph(0.065, 18, 12), 0.18, 50), mFrost, [0.005, 0.085, 0], [0, 0, 0], [1.2, 0.6, 1.2]);
  // carámbanos colgando de la palanca y del contorno
  const icicles = [];
  [[0.15, -0.2, 0, 0.06], [0.12, 0.25, 0.06, 0.08], [-0.08, 0.27, -0.06, 0.07], [0.04, 0.26, -0.11, 0.06], [-0.11, 0.24, 0.06, 0.05]].forEach(([x, y, z, l], i) => {
    const piv = grp(i === 0 ? top : nade, [x, y, z]);
    mesh(piv, new THREE.ConeGeometry(0.012, l, 8), mIcicle, [0, -l / 2, 0], [Math.PI, 0, 0]);
    icicles.push(piv);
  });

  // ---------- Carita ----------
  const head = grp(nade, [0, 0.16, 0], [0, -0.55, 0]);
  const F = buildFace(head, mFace, {
    R: 0.135, eyeSize: 0.046, eyeGap: 0.056, eyeY: 0.1, iris: 0x1a3a5a, pupil: 0.9,
    browMat: mFrost, browY: 0.45, browX: 0.42, browTilt: -0.35, browLen: 0.04, browThick: 0.012,
    noseR: 0, ears: false, blushMat: mBlush, blushY: -0.15, blushSize: 0.8,
    mouth: 'grin', mouthY: -0.28, mouthW: 0.05, mouthH: 0.55,
  });
  // nariz-moqueo helado
  const drip = F.place(mesh(F.face, new THREE.ConeGeometry(0.01, 0.035, 8), mIcicle), 0, -0.1, 0.0);
  drip.rotation.x += Math.PI / 2 + 1.2;

  // ---------- Suelo helado y copos ----------
  const ring = mesh(body, torus(0.17, 0.02, 6, 40), mGlowRing, [0, 0.01, 0], [Math.PI / 2, 0, 0]);
  ring.userData.noOutline = true;
  const puddle = mesh(body, lumpy(sph(0.2, 24, 8), 0.12, 20), toon(0x9cc8e4, { rimStrength: 0 }), [0, 0, 0], [0, 0, 0], [1, 0.05, 1]);
  puddle.userData.noOutline = true;
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05;
    mesh(body, new THREE.ConeGeometry(0.018, 0.05 + (i % 3) * 0.02, 5), mIcicle, [Math.cos(a) * 0.17, 0.02, Math.sin(a) * 0.17], [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4]);
  }
  const flakes = [];
  for (let i = 0; i < 3; i++) { const f = mesh(body, starGeo(0.022, 0.008, 6), mFlake); f.userData.noOutline = true; flakes.push(f); }
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.16, 0); nade.add(muzzle);

  finish(root);

  // ---------- Animación ----------
  const st = actions({ shoot: 0.3, hurt: 0.3, place: 0.42 });
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); body.scale.set(1, 1, 1);
      // --- idle: tiritona continua + "¡brrr!" grande cada pocos segundos ---
      const cyc = (t % 3.8) / 3.8;
      const brr = cyc > 0.8 ? Math.sin((cyc - 0.8) / 0.2 * Math.PI) : 0;
      const sh = Math.sin(t * 52) * (0.006 + brr * 0.018) + Math.sin(t * 37) * 0.003;
      nade.position.set(sh, 0, Math.sin(t * 45) * (0.004 + brr * 0.012));
      nade.rotation.set(Math.sin(t * 41) * (0.02 + brr * 0.06), 0, Math.sin(t * 47) * (0.02 + brr * 0.07));
      const sq = 1 - brr * 0.08;
      nade.scale.set(2 - sq, sq, 2 - sq);
      let mouthS = 0.45 + Math.abs(Math.sin(t * 30)) * (0.4 + brr * 0.6);
      let blink = Math.max(blinkAt(t, seed), brr * 0.7);
      icicles.forEach((p, i) => { p.rotation.z = Math.sin(t * 6 + i) * 0.08; });
      flakes.forEach((f, i) => {
        const a = t * 0.8 + i * 2.1;
        f.position.set(Math.cos(a) * 0.2, 0.12 + ((t * 0.12 + i * 0.33) % 1) * 0.35, Math.sin(a) * 0.2);
        f.rotation.set(0, -a, t * 2);
      });
      ring.scale.setScalar(1 + Math.sin(t * 3) * 0.05);
      mIce.emissiveIntensity = 0.6 + Math.sin(t * 2.5) * 0.25 + brr * 0.3;

      const s = st.get('shoot');
      if (s != null) { mIce.emissiveIntensity += kf(s, [[0, 0], [0.05, 2.0], [0.3, 0]]); }
      const h = st.get('hurt');
      if (h != null) {
        nade.position.x += wobble(h, 60, 9) * 0.03;
        nade.rotation.z += kf(h, [[0, 0], [0.05, 0.2], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]]));
        mouthS = 1.4;
      }
      placePose(body, st.get('place'));
      F.blink(blink);
      F.mouth.scale.set(1, mouthS, 1);
    },
  };
}

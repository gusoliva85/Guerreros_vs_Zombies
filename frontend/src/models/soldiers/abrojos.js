// "Cama de Abrojos" — plancha de chapa estriada con marco de cinta de peligro, nueve erizos checos en miniatura
// (puntas pintadas de rojo) y abrojos sueltos. 'shoot' = los erizos saltan en ola desde el centro (~0.3 s).
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture,
  mesh, grp, sph, cyl, tube, torus, rep, lumpy,
  kf, wobble, nextSeed, actions, finish, rivets,
} from './_comun.js';
import { bake, xf, merge, hazardTex, treadPlateTex, metalTex, sparkleGeo, rng, SPIN, report } from './_comun2.js';

const S = 0.84, PT = 0.035; // lado de la plancha, espesor
const L = 0.25; // largo de cada viga del erizo

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const mPlate = toon(0xffffff, { map: rep(treadPlateTex('abrojos', '#6e7686'), 2, 2), rimStrength: 0.4, rim: 0xd8e4ff });
  const mPlateSide = toon(0x4a505e);
  const mHaz = toon(0xffffff, { map: rep(hazardTex('abrojos'), 4, 1), rimStrength: 0.3 });
  const mSteel = toon(0xffffff, { map: metalTex('erizo', '#7e889c', { paint: (g, s) => {
    g.fillStyle = 'rgba(140,70,30,0.35)'; for (let i = 0; i < 12; i++) g.fillRect((i * 47) % s, (i * 83) % s, 14, 6);
    g.fillStyle = 'rgba(20,20,30,0.5)'; for (let i = 0; i < 6; i++) g.fillRect(0, i * s / 6, s, 3);
  } }), rim: 0xe0ecff, rimStrength: 0.55 });
  const mRed = toon(0xe0302a, { emissive: 0x3a0806, rimStrength: 0.4 });
  const mBolt = toon(0xb8c0d0, { rimStrength: 0.5 });
  const mCaltrop = toon(0x9aa4b6, { rim: 0xffffff, rimStrength: 0.5 });
  const mSign = toon(0xffffff, { map: paintedTexture('abrojosSign', 256, (g, s) => {
    g.fillStyle = '#f2c418'; g.fillRect(0, 0, s, s);
    g.strokeStyle = '#1c1a1e'; g.lineWidth = 14; g.strokeRect(10, 10, s - 20, s - 20);
    g.fillStyle = '#1c1a1e'; g.font = `900 ${s * 0.2}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('¡AY!', s / 2, s * 0.36);
    g.font = `bold ${s * 0.1}px Arial`; g.fillText('PISE AQUÍ', s / 2, s * 0.62); g.fillText('(NO)', s / 2, s * 0.76);
  }) });
  const mGlint = glow(0xffffff, 3.5, { transparent: true, additive: true, depthWrite: false });

  // ---------- Plancha ----------
  const base = grp(body);
  mesh(base, roundedBox(S, PT, S, 0.012, 2), [mPlateSide, mPlateSide, mPlate, mPlateSide, mPlateSide, mPlateSide], [0, PT / 2, 0]);
  // marco de cinta de peligro (4 listones horneados)
  bake(base, mHaz, (g) => {
    for (const [x, z, w, d] of [[0, S / 2 - 0.035, S, 0.06], [0, -S / 2 + 0.035, S, 0.06]]) mesh(g, roundedBox(w, 0.016, d, 0.006, 1), mHaz, [x, PT + 0.008, z]);
    for (const x of [S / 2 - 0.035, -S / 2 + 0.035]) mesh(g, roundedBox(S - 0.14, 0.016, 0.06, 0.006, 1), mHaz, [x, PT + 0.008, 0], [0, Math.PI / 2, 0]);
  }, { outline: 0.006 });
  // tornillos de anclaje
  bake(base, mBolt, (g) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      mesh(g, cyl(0.018, 0.02, 0.012, 6), mBolt, [sx * (S / 2 - 0.035), PT + 0.022, sz * (S / 2 - 0.035)]);
      mesh(g, cyl(0.007, 0.007, 0.02, 8), mBolt, [sx * (S / 2 - 0.035), PT + 0.03, sz * (S / 2 - 0.035)]);
    }
  }, { outline: 0.005 });
  // cartelito tumbado en una esquina (frente-cámara)
  mesh(base, roundedBox(0.12, 0.012, 0.12, 0.008, 1), mSign, [S / 2 - 0.1, PT + 0.02, S / 2 - 0.1], [0, 0.4, 0]);

  // ---------- Erizos checos ----------
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 1, 1).normalize(), new THREE.Vector3(0, 1, 0));
  const eul = new THREE.Euler().setFromQuaternion(q);
  const hogGeo = merge([
    xf(roundedBox(L, 0.026, 0.026, 0.006, 1), [0, 0, 0], [0, 0, 0]),
    xf(roundedBox(0.026, L, 0.026, 0.006, 1), [0, 0, 0], [0, 0, 0]),
    xf(roundedBox(0.026, 0.026, L, 0.006, 1), [0, 0, 0], [0, 0, 0]),
    xf(roundedBox(0.04, 0.04, 0.04, 0.008, 1), [0, 0, 0], [0.4, 0.4, 0]),
  ]);
  // puntas rojas: los 3 extremos que miran hacia arriba (+X, +Y, +Z antes de inclinar)
  const tipGeo = merge([
    xf(new THREE.ConeGeometry(0.019, 0.05, 6), [L / 2 + 0.018, 0, 0], [0, 0, -Math.PI / 2]),
    xf(new THREE.ConeGeometry(0.019, 0.05, 6), [0, L / 2 + 0.018, 0], [0, 0, 0]),
    xf(new THREE.ConeGeometry(0.019, 0.05, 6), [0, 0, L / 2 + 0.018], [Math.PI / 2, 0, 0]),
  ]);
  const hogs = [];
  const R = rng(9);
  const H = L / (2 * Math.sqrt(3)); // altura del centro sobre la plancha
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) {
    const x = (i - 1) * 0.25 + (R() - 0.5) * 0.03, z = (k - 1) * 0.25 + (R() - 0.5) * 0.03;
    const g = grp(base, [x, PT + H, z]);
    const spin = grp(g, [0, 0, 0], [0, R() * Math.PI * 2, 0]);
    const inner = grp(spin); inner.rotation.copy(eul);
    mesh(inner, hogGeo, mSteel).userData.outlineThickness = 0.007;
    mesh(inner, tipGeo, mRed).userData.outlineThickness = 0.005;
    hogs.push({ g, spin, d: Math.hypot(x, z), a0: spin.rotation.y });
  }
  // abrojos sueltos (tetraedros de púas) entre los erizos
  const cal = [];
  const spike = new THREE.ConeGeometry(0.008, 0.04, 5);
  for (let i = 0; i < 16; i++) {
    const x = (R() - 0.5) * (S - 0.16), z = (R() - 0.5) * (S - 0.16), a = R() * 6;
    for (const d of [[0, 1, 0], [0.94, -0.33, 0], [-0.47, -0.33, 0.82], [-0.47, -0.33, -0.82]]) {
      const v = new THREE.Vector3(...d);
      const qq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
      const e = new THREE.Euler().setFromQuaternion(qq);
      const g = xf(spike, [v.x * 0.018, v.y * 0.018, v.z * 0.018], [e.x, e.y, e.z]);
      g.rotateY(a); g.translate(x, PT + 0.014, z);
      cal.push(g);
    }
  }
  mesh(base, merge(cal), mCaltrop).userData.outlineThickness = 0.004;
  // destello que recorre las puntas
  const glint = mesh(base, sparkleGeo(0.06), mGlint, [0, 0.2, 0]);
  glint.visible = false;

  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.12, 0); base.add(muzzle);

  finish(root, 0.011);
  report(root, 'abrojos');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.36, hurt: 0.3, place: 0.5 });
  const tmpV = new THREE.Vector3();
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, 0.5 + SPIN, 0); body.scale.set(1, 1, 1);
      base.position.set(0, 0, 0); base.rotation.set(0, 0, 0); base.scale.set(1, 1, 1);
      // --- idle: los erizos "respiran" con un tic nervioso, uno distinto cada vez, y brillan ---
      const tic = Math.floor(t / 1.3) % hogs.length, tu = (t % 1.3) / 1.3;
      hogs.forEach((h, i) => {
        h.g.position.y = PT + L / (2 * Math.sqrt(3));
        h.g.scale.set(1, 1, 1);
        h.spin.rotation.set(0, h.a0, 0);
        if (i === (tic * 4) % hogs.length) {
          const j = kf(tu, [[0, 0], [0.08, -0.008], [0.14, 0.03], [0.24, 0], [0.3, 0.008], [0.36, 0]]);
          h.g.position.y += j; h.spin.rotation.y += kf(tu, [[0, 0], [0.12, 0], [0.3, 0.35], [1, 0.35]]) * 0;
          h.g.scale.set(1 - j * 2, 1 + j * 4, 1 - j * 2);
        }
      });
      const gc = (t % 2.2) / 2.2;
      glint.visible = gc < 0.18;
      if (glint.visible) {
        const hh = hogs[Math.floor(t / 2.2) * 5 % hogs.length];
        glint.position.set(hh.g.position.x, hh.g.position.y + 0.08, hh.g.position.z);
        glint.scale.setScalar(Math.sin((gc / 0.18) * Math.PI) * 1.2 + 0.01); glint.rotation.z = gc * 8;
        glint.quaternion.copy(glint.parent.getWorldQuaternion(new THREE.Quaternion()).invert());
      }

      // --- disparo: ola de saltos desde el centro con anticipación, giro y rebote ---
      const s = st.get('shoot');
      if (s != null) {
        hogs.forEach((h) => {
          const u = s - h.d * 0.12;
          const y = kf(u, [[0, 0], [0.04, -0.015], [0.1, 0.13], [0.17, 0.1], [0.23, -0.01], [0.27, 0.012], [0.3, 0]]);
          const sq = kf(u, [[0, 1], [0.04, 0.7], [0.09, 1.35], [0.16, 1.05], [0.23, 0.78], [0.28, 1.06], [0.32, 1]]);
          h.g.position.y += y; h.g.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
          h.spin.rotation.y = h.a0 + kf(u, [[0, 0], [0.04, 0], [0.22, Math.PI * 2 / 3]]);
        });
        base.scale.y = kf(s, [[0, 1], [0.04, 0.8], [0.1, 1.1], [0.2, 1]]);
      }
      const h = st.get('hurt');
      if (h != null) {
        base.position.x += wobble(h, 60, 10) * 0.02;
        base.rotation.z += wobble(h, 45, 9) * 0.03;
        hogs.forEach((g, i) => { g.g.position.y += Math.abs(wobble(h + i * 0.02, 50, 9)) * 0.02; });
      }
      const p = st.get('place');
      if (p != null) {
        // la plancha cae y los erizos brotan uno a uno del centro hacia fuera
        base.position.y += kf(p, [[0, 0.35], [0.12, 0], [0.5, 0]]);
        const sq = kf(p, [[0, 1], [0.12, 1], [0.17, 0.6], [0.26, 1.1], [0.34, 1]]);
        base.scale.set(2 - sq, sq, 2 - sq);
        hogs.forEach((g) => { const u = Math.max(0, Math.min(1, (p - 0.14 - g.d * 0.4) / 0.14)); const k = u < 1 ? u * (1.25 - 0.25 * u) : 1; g.g.scale.multiplyScalar(Math.max(0.001, k)); });
      }
    },
  };
}

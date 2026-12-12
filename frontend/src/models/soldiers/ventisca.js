// "Ventilador de Ventisca" — ventilador criogénico de un solo uso: carcasa blanca con neón cian, rejilla
// escarchada, aspas, tanque de criogenia "CRIO" con manómetro y carita de LED en el motor (nervioso).
// `shoot` (1.2 s): las aspas aceleran, sale un chorro de escarcha y copos hacia +X, la máquina tiembla y
// termina congelada con cara de "uy". muzzle en el centro de la rejilla.
import {
  THREE, toon, glow, roundedBox, capsule, PAL,
  mesh, grp, sph, cyl, torus, lathe, lumpy, starGeo,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, rivets, paintedTexture,
} from './_comun.js';
import { NEON, futMats, holo } from './_futuro.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const M = futMats('ventisca', { accent: NEON.cyan, accent2: NEON.magenta });
  const mTank = toon(0xffffff, { map: paintedTexture('crioTank', 256, (g, s) => {
    g.fillStyle = '#3a7ad8'; g.fillRect(0, 0, s, s);
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, s * 0.1, s, s * 0.08);
    g.fillStyle = '#e8f4ff'; g.fillRect(0, s * 0.4, s, s * 0.22);
    g.fillStyle = '#1a3a7a'; g.font = `bold ${s * 0.14}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('CRIO', s * 0.25, s * 0.51); g.fillText('CRIO', s * 0.75, s * 0.51);
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.filter = 'blur(5px)';
    for (let i = 0; i < 14; i++) { g.beginPath(); g.arc((i * 61) % s, s - (i * 23) % (s * 0.2), 10 + (i % 3) * 6, 0, 7); g.fill(); }
    g.filter = 'none';
  }), rim: 0xc8f4ff, rimStrength: 0.4 });
  const mFrost = toon(0xd8f0ff, { rim: 0xffffff, rimStrength: 0.3 });
  const mBlade = toon(0x9adcf4, { rim: 0xffffff, rimStrength: 0.6 });
  const mLedFace = glow(NEON.cyan, 1.6);
  const mSnow = glow(0xe8fbff, 1.6, { transparent: true, depthWrite: false });
  const mGust = holo(0x9aeaff, 0.35, 1.2);

  // ---------- Base y soporte ----------
  const base = grp(body);
  mesh(base, roundedBox(0.42, 0.06, 0.4, 0.03, 3), M.armor, [0, 0.03, 0]);
  for (const [w, d, x, z] of [[0.4, 0.008, 0, 0.2], [0.4, 0.008, 0, -0.2], [0.008, 0.38, 0.21, 0], [0.008, 0.38, -0.21, 0]]) mesh(base, roundedBox(w, 0.008, d, 0.003, 1), M.neon, [x, 0.045, z]).userData.noOutline = true;
  for (const x of [-0.17, 0.17]) for (const z of [-0.16, 0.16]) mesh(base, cyl(0.03, 0.035, 0.02, 12), M.sole, [x, 0.0, z]);
  mesh(base, cyl(0.035, 0.045, 0.24, 16), M.grey, [0, 0.18, 0]);
  // tanque CRIO (lado de cámara) con manómetro y tubo
  const tank = grp(base, [-0.1, 0.06, -0.15]);
  mesh(tank, capsule(0.07, 0.18, 8, 20), mTank, [0, 0.16, 0]);
  mesh(tank, cyl(0.03, 0.03, 0.04, 12), M.grey, [0, 0.33, 0]);
  const gauge = grp(tank, [0.0, 0.36, 0]);
  mesh(gauge, cyl(0.035, 0.035, 0.02, 18), M.plate, [0, 0, 0], [Math.PI / 2, 0, 0]);
  const needle = mesh(gauge, roundedBox(0.004, 0.028, 0.004, 0.001, 1), M.neon2, [0, 0.01, 0.012]); needle.userData.noOutline = true;
  mesh(base, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.1, 0.38, -0.15), new THREE.Vector3(-0.12, 0.45, -0.06), new THREE.Vector3(-0.12, 0.42, 0)]), 12, 0.012, 6), M.dark);
  // ---------- Cabeza del ventilador ----------
  const head = grp(base, [0, 0.42, 0]);
  const fan = grp(head);
  mesh(fan, cyl(0.07, 0.09, 0.16, 20), M.armor, [-0.1, 0, 0], [0, 0, Math.PI / 2]);
  mesh(fan, torus(0.075, 0.008, 6, 24), M.neon, [-0.06, 0, 0], [0, Math.PI / 2, 0]).userData.noOutline = true;
  // cara de LED en la tapa trasera del motor
  const face = grp(fan, [-0.1, 0, 0.083], [0, -Math.PI / 2, 0]);
  mesh(face, cyl(0.055, 0.055, 0.01, 20), M.dark, [0, 0, 0], [0, 0, Math.PI / 2]);
  const eyes = [];
  for (const z of [-0.025, 0.025]) { const e = mesh(face, roundedBox(0.004, 0.026, 0.014, 0.003, 1), mLedFace, [0.006, 0.015, z]); e.userData.noOutline = true; eyes.push(e); }
  const mouth = mesh(face, torus(0.018, 0.004, 4, 12, Math.PI), mLedFace, [0.006, -0.015, 0], [0, Math.PI / 2, Math.PI]); mouth.userData.noOutline = true;
  // rejilla
  const grill = grp(fan, [0.05, 0, 0]);
  mesh(grill, torus(0.2, 0.022, 10, 44), M.armor, [0, 0, 0], [0, Math.PI / 2, 0]);
  mesh(grill, torus(0.2, 0.007, 6, 44), M.neon, [0.024, 0, 0], [0, Math.PI / 2, 0]).userData.noOutline = true;
  for (const r of [0.07, 0.135]) mesh(grill, torus(r, 0.004, 4, 32), M.grey, [0.03, 0, 0], [0, Math.PI / 2, 0]).userData.noOutline = true;
  for (let i = 0; i < 6; i++) mesh(grill, roundedBox(0.004, 0.4, 0.006, 0.002, 1), M.grey, [0.03, 0, 0], [i * Math.PI / 6, 0, 0]).userData.noOutline = true;
  mesh(grill, sph(0.035, 14, 10), M.plate, [0.035, 0, 0], [0, 0, 0], [0.6, 1, 1]);
  // aspas
  const blades = grp(fan, [0.0, 0, 0]);
  mesh(blades, sph(0.04, 12, 10), M.grey);
  for (let i = 0; i < 4; i++) {
    const b = grp(blades, [0, 0, 0], [i * Math.PI / 2, 0, 0]);
    mesh(b, roundedBox(0.012, 0.16, 0.08, 0.02, 2), mBlade, [0, 0.1, 0], [0, 0.4, 0]);
  }
  // escarcha y carámbanos en la rejilla
  for (const [a, l] of [[3.6, 0.05], [4.4, 0.07], [5.2, 0.045]]) mesh(grill, new THREE.ConeGeometry(0.01, l, 6), mFrost, [0.01, Math.sin(a) * 0.2 - l / 2, Math.cos(a) * 0.2], [Math.PI, 0, 0]).userData.noOutline = true;
  mesh(grill, lumpy(torus(0.2, 0.012, 6, 30, Math.PI * 0.8), 0.3, 40), mFrost, [0.02, 0, 0], [0, Math.PI / 2, Math.PI * 0.1]).userData.noOutline = true;
  // ráfaga y copos
  const gust = mesh(fan, new THREE.ConeGeometry(0.4, 0.9, 24, 1, true), mGust, [0.55, 0, 0], [0, 0, Math.PI / 2]); gust.userData.noOutline = true; gust.visible = false;
  const flakes = [];
  for (let i = 0; i < 8; i++) { const f = mesh(fan, starGeo(0.025, 0.009, 6), mSnow, [0, 0, 0], [0, Math.PI / 2, 0]); f.userData.noOutline = true; f.visible = false; flakes.push(f); }
  // capa de hielo final
  const iceCap = mesh(fan, lumpy(sph(0.24, 20, 14), 0.12, 10), toon(0xbfefff, { transparent: true, opacity: 0.5, rim: 0xffffff, rimStrength: 0.9 }), [0.0, 0, 0]);
  iceCap.userData.noOutline = true; iceCap.visible = false;
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.08, 0, 0); fan.add(muzzle);

  finish(root);

  const S = actions({ shoot: 1.2, hurt: 0.3, place: 0.42 });
  let used = false;
  return {
    root, muzzle,
    play: (a) => { if (a === 'shoot') used = true; return S.play(a); },
    update(dt) {
      S.tick(dt);
      const t = S.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.15, 0); body.scale.set(1, 1, 1);
      // --- idle: oscila mirando a los lados, aspas lentas, tirita y vaho frío ---
      head.rotation.set(0, Math.sin(t * 0.8) * 0.35, Math.sin(t * 1.3) * 0.05);
      blades.rotation.x += dt * 3;
      head.position.x = Math.sin(t * 40) * 0.002;
      needle.rotation.z = Math.sin(t * 2) * 0.3;
      let blink = blinkAt(t, seed), smile = 1, rattle = 0;
      gust.visible = false; flakes.forEach((f) => (f.visible = false)); iceCap.visible = false;
      const s = S.get('shoot');
      if (s != null) {
        const spinUp = kf(s, [[0, 0], [0.25, 1], [0.95, 1], [1.2, 0.2]]);
        blades.rotation.x += dt * 45 * spinUp;
        head.rotation.y = 0;
        rattle = spinUp;
        const blow = kf(s, [[0, 0], [0.2, 0], [0.3, 1], [0.9, 1], [1.1, 0]]);
        gust.visible = blow > 0.02; mGust.opacity = 0.35 * blow; gust.scale.set(1, 0.6 + blow * 0.4, 1);
        flakes.forEach((f, i) => { const u = ((s * 2.2 + i / 8) % 1); f.visible = blow > 0.1; f.position.set(0.1 + u * 0.9, Math.sin(i * 2.3) * 0.15 * u, Math.cos(i * 1.7) * 0.15 * u); f.rotation.x = t * 8 + i; });
        needle.rotation.z = -1.2 * spinUp;
        iceCap.visible = s > 0.95; iceCap.scale.setScalar(kf(s, [[0.95, 0.3], [1.1, 1.05], [1.2, 1]]));
        smile = s > 0.95 ? -1 : 0; blink = s > 0.25 && s < 0.9 ? 0.6 : 0;
      } else if (used) { iceCap.visible = true; smile = -1; }
      head.position.y = 0.42 + Math.sin(t * 60) * 0.006 * rattle;
      base.position.x = Math.sin(t * 55) * 0.004 * rattle;
      const h = S.get('hurt');
      if (h != null) { base.position.z = wobble(h, 50, 9) * 0.02; blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]])); smile = -1; } else base.position.z = 0;
      placePose(body, S.get('place'));
      eyes.forEach((e) => e.scale.set(1, Math.max(0.1, 1 - blink), 1));
      mouth.rotation.z = smile > 0 ? Math.PI : 0; mouth.position.y = smile > 0 ? -0.015 : -0.022;
    },
  };
}

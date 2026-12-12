// "Trampolín Táctico" — cama elástica militar: marco de tubo verde oliva con almohadilla protectora de
// lona camuflada, resortes de acero, patas con pies de goma y una lona negra con diana amarilla. Tiene
// cara pintada en la almohadilla delantera (ojos con párpados que parpadean y una gran sonrisa) y un
// cartelito "SALTO TÁCTICO". No bloquea. 'shoot' = rebote: la lona se hunde, los resortes se estiran,
// la cara aprieta los ojos y todo sale catapultado con anillo de choque.
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, starGeo,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, fabricTex,
} from './_comun.js';
import { bake, merge, xf, metalTex, hazardTex, SPIN, report } from './_comun2.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const mFrame = toon(0xffffff, { map: metalTex('trampFrame', '#5a6a2a'), rim: 0xe0ffc0, rimStrength: 0.45 });
  const mPad = toon(0xffffff, { map: rep(fabricTex('trampPad', { camo: ['#6b7a3a', '#4f5c2a', '#8a8d4f', '#3b3f22'], seed: 33, tile: 4, tileY: 1, seamsV: [0.5], folds: 6, stitch: true }), 3, 1), rimStrength: 0.3 });
  const mMat = toon(0xffffff, { map: paintedTexture('trampMat', 512, (g, s) => {
    g.fillStyle = '#1e2026'; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 2; for (let i = 0; i < 40; i++) { g.beginPath(); g.moveTo(i * s / 40, 0); g.lineTo(i * s / 40, s); g.stroke(); g.beginPath(); g.moveTo(0, i * s / 40); g.lineTo(s, i * s / 40); g.stroke(); }
    g.strokeStyle = '#f2c418'; g.lineWidth = s * 0.03; for (const r of [0.38, 0.24]) { g.beginPath(); g.arc(s / 2, s / 2, s * r, 0, 7); g.stroke(); }
    g.fillStyle = '#f2c418'; g.beginPath(); g.arc(s / 2, s / 2, s * 0.09, 0, 7); g.fill();
    g.fillStyle = '#1e2026'; g.font = `900 ${s * 0.06}px Arial Black`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('↑', s / 2, s / 2);
    g.fillStyle = 'rgba(242,196,24,0.8)'; g.font = `900 ${s * 0.05}px Arial Black`; g.fillText('ZONA DE REBOTE', s / 2, s * 0.06 + s * 0.04);
  }), rimStrength: 0.15 });
  const mSpring = toon(0xc0c8d4, { rim: 0xffffff, rimStrength: 0.6 });
  const mRubber = toon(0x1a1a1e);
  const mWhite = toon(0xf4f4ee, { rimStrength: 0 }), mPupil = toon(0x141018, { rimStrength: 0 });
  const mLid = toon(0x6a7a30);
  const mMouth = toon(0x8a2030), mTeeth = toon(0xffffff);
  const mSign = toon(0xffffff, { map: paintedTexture('trampSign', 256, (g, s) => {
    g.fillStyle = '#e8dcb8'; g.fillRect(0, 0, s, s);
    g.strokeStyle = '#3a2a18'; g.lineWidth = 8; g.strokeRect(6, 6, s - 12, s - 12);
    g.fillStyle = '#2a2418'; g.font = `900 ${s * 0.18}px Arial Black`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('SALTO', s / 2, s * 0.36, s * 0.85); g.fillText('TÁCTICO', s / 2, s * 0.62, s * 0.85);
    g.fillStyle = '#d4302a'; g.font = `bold ${s * 0.08}px Arial`; g.fillText('¡PROHIBIDO ZOMBIS!', s / 2, s * 0.84, s * 0.85);
  }) });
  const mWood = toon(0x8a5a2a);
  const mRing = glow(0xfff0a0, 1.6, { transparent: true, additive: true, depthWrite: false, side: THREE.DoubleSide });
  const mDust = toon(0xd8d0b8, { transparent: true, opacity: 0.7, rimStrength: 0.1 });

  // ---------- Patas y marco ----------
  const H = 0.2, RO = 0.4, RI = 0.31;
  const frame = grp(body);
  bake(frame, mFrame, (g) => {
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; mesh(g, tube([[Math.cos(a) * RO, H, Math.sin(a) * RO], [Math.cos(a) * (RO + 0.01), H * 0.5, Math.sin(a) * (RO + 0.01)], [Math.cos(a) * (RO + 0.04), 0.03, Math.sin(a) * (RO + 0.04)]], 0.018, 6, 8), mFrame); }
    mesh(g, torus(RO, 0.02, 8, 48), mFrame, [0, H, 0], [Math.PI / 2, 0, 0]);
  });
  bake(frame, mRubber, (g) => { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; mesh(g, cyl(0.03, 0.035, 0.03, 10), mRubber, [Math.cos(a) * (RO + 0.04), 0.015, Math.sin(a) * (RO + 0.04)]); } }, { outline: 0.005 });
  // almohadilla protectora (segmentada) sobre los resortes
  const pad = mesh(frame, new THREE.TorusGeometry((RO + RI) / 2 + 0.005, 0.05, 8, 48), mPad, [0, H + 0.012, 0], [Math.PI / 2, 0, 0], [1, 1, 0.45]);
  // resortes (radiales), animados en conjunto escalando
  const springs = grp(frame, [0, H, 0]);
  const coilPts = []; for (let k = 0; k <= 48; k++) { const u = k / 48; coilPts.push([u * (RO - RI), Math.cos(u * Math.PI * 14) * 0.008, Math.sin(u * Math.PI * 14) * 0.008]); }
  const coil = tube(coilPts, 0.0035, 96, 4);
  const sp = [];
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; sp.push(xf(coil, [Math.cos(a) * RI, 0, Math.sin(a) * RI], [0, -a, 0])); }
  mesh(springs, merge(sp), mSpring).userData.noOutline = true;
  // lona (se hunde en el rebote)
  const matGeo = new THREE.CircleGeometry(RI, 32, 0, Math.PI * 2);
  const matM = mesh(frame, matGeo, mMat, [0, H, 0], [-Math.PI / 2, 0, 0]); matM.userData.noOutline = true;
  const mp = matGeo.attributes.position, mp0 = mp.array.slice();
  // borde de la lona
  mesh(frame, torus(RI, 0.008, 4, 48), mRubber, [0, H, 0], [Math.PI / 2, 0, 0]).userData.noOutline = true;

  // ---------- Cara en la almohadilla delantera ----------
  const face = grp(frame, [RO * 0.88 + 0.02, H + 0.03, 0.0], [0, 0, 0]);
  const eyes = [];
  for (const sz of [-1, 1]) {
    const e = grp(face, [0.02, 0.03, sz * 0.07]);
    mesh(e, sph(0.045, 16, 12), mWhite, [0, 0, 0], [0, 0, 0], [0.55, 1, 0.9]);
    const p = mesh(e, sph(0.021, 12, 10), mPupil, [0.022, 0, 0], [0, 0, 0], [0.5, 1, 1]); p.userData.noOutline = true;
    const lid = grp(e);
    mesh(lid, new THREE.SphereGeometry(0.048, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), mLid, [0, 0, 0], [0, 0, -Math.PI / 2], [0.6, 1.05, 0.95]).userData.noOutline = true;
    eyes.push({ e, p, lid });
  }
  const mouthG = grp(face, [0.03, -0.035, 0]);
  const mouthIn = mesh(mouthG, new THREE.SphereGeometry(0.06, 16, 8, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), mMouth, [0, 0, 0], [0, 0, Math.PI / 2], [0.25, 1, 1.1]);
  mouthIn.userData.noOutline = true;
  mesh(mouthG, roundedBox(0.01, 0.016, 0.09, 0.004, 1), mTeeth, [0.008, -0.002, 0]).userData.noOutline = true;
  // cartel en estaca
  const sign = grp(body, [-0.3, 0, 0.36], [0, -0.6, 0.06]);
  mesh(sign, roundedBox(0.025, 0.4, 0.025, 0.006, 1), mWood, [0, 0.2, 0]);
  mesh(sign, roundedBox(0.015, 0.16, 0.2, 0.01, 1), [mSign, mSign, mWood, mWood, mWood, mWood], [0.015, 0.38, 0]);

  const muzzle = new THREE.Object3D(); muzzle.position.set(0, H + 0.05, 0); frame.add(muzzle);
  const ring = mesh(body, new THREE.RingGeometry(0.3, 0.36, 40), mRing, [0, H + 0.02, 0], [-Math.PI / 2, 0, 0]); ring.userData.noOutline = true; ring.visible = false;
  const lines = [];
  for (let i = 0; i < 5; i++) { const l = mesh(body, capsule(0.01, 0.2, 3, 6), mRing, [Math.cos(i * 1.26) * 0.2, H + 0.3, Math.sin(i * 1.26) * 0.2]); l.userData.noOutline = true; l.visible = false; lines.push(l); }
  const dust = [];
  for (let i = 0; i < 4; i++) { const d = mesh(body, lumpy(sph(0.05, 12, 8), 0.2, 40, i), mDust.clone()); d.userData.noOutline = true; d.visible = false; dust.push(d); }

  finish(root);
  report(root, 'trampolin');

  const sag = (depth) => {
    for (let i = 0; i < mp.count; i++) { const x = mp0[i * 3], y = mp0[i * 3 + 1]; const r = Math.min(1, Math.hypot(x, y) / RI); mp.setZ(i, -depth * (1 - r * r)); }
    mp.needsUpdate = true;
  };
  // ---------- Animación ----------
  const st = actions({ shoot: 0.6, hurt: 0.3, place: 0.45 });
  return {
    root, muzzle, play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.2 + SPIN, 0); body.scale.set(1, 1, 1);
      frame.position.set(0, 0, 0); frame.scale.set(1, 1, 1);
      // --- idle: la lona respira (ondula), la cara mira de reojo y silba ---
      const breath = Math.sin(t * 2.2);
      sag(0.01 + breath * 0.008);
      springs.scale.set(1, 1, 1);
      face.rotation.set(Math.sin(t * 1.1) * 0.05, 0, 0); face.position.y = H + 0.03 + breath * 0.004;
      const look = Math.sin(t * 0.8) * 0.7;
      let blink = blinkAt(t, seed), wide = 1, mo = 0.6 + Math.sin(t * 3) * 0.1;
      ring.visible = false; lines.forEach((l) => (l.visible = false)); dust.forEach((d) => (d.visible = false));

      const s = st.get('shoot');
      if (s != null) {
        const T0 = 0.14;
        const depth = kf(s, [[0, 0.01], [T0, 0.14], [T0 + 0.06, -0.05], [T0 + 0.14, 0.04], [T0 + 0.22, -0.015], [0.6, 0.01]]);
        sag(depth);
        const sq = kf(s, [[0, 1], [T0, 0.82], [T0 + 0.06, 1.15], [T0 + 0.16, 0.95], [0.6, 1]]);
        frame.scale.set(2 - sq * 0.9 - 0.1, sq, 2 - sq * 0.9 - 0.1);
        frame.position.y = kf(s, [[0, 0], [T0, 0], [T0 + 0.06, 0.06], [T0 + 0.14, 0], [0.6, 0]]);
        blink = s < T0 + 0.04 ? 1 : 0; wide = s > T0 + 0.04 ? 1.35 : 1; mo = s > T0 ? 1.6 : 0.2;
        if (s > T0 && s < T0 + 0.35) {
          const u = (s - T0) / 0.35;
          ring.visible = true; ring.scale.setScalar(0.8 + u * 1.6); mRing.opacity = 0.9 * (1 - u);
          lines.forEach((l, i) => { l.visible = true; l.position.y = H + 0.25 + u * 0.4; l.scale.set(1, 1 - u * 0.7, 1); });
          dust.forEach((d, i) => { const a = i * 1.57 + 0.4; d.visible = true; d.position.set(Math.cos(a) * (0.42 + u * 0.15), 0.04 + u * 0.05, Math.sin(a) * (0.42 + u * 0.15)); d.scale.setScalar(0.6 + u * 1.2); d.material.opacity = 0.7 * (1 - u); });
        }
      }
      const h = st.get('hurt');
      if (h != null) { frame.position.z += wobble(h, 55, 9) * 0.02; sag(0.04 * (1 - h / 0.3)); blink = h < 0.2 ? 1 : 0; mo = 1.2; }
      if (placePose(body, st.get('place'))) blink = Math.max(blink, st.get('place') < 0.15 ? 1 : 0);
      eyes.forEach(({ e, p, lid }) => {
        e.scale.set(1, wide, wide);
        p.position.z = look * 0.012;
        lid.rotation.z = -0.15 - (1 - blink) * 1.2;
      });
      mouthG.scale.set(1, Math.max(0.2, mo), 1);
    },
  };
}

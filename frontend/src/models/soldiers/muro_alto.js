// "Muro de Hormigón" — muro en T de hormigón armado pintado de camuflaje y lleno de grafiti militar.
// Detrás vive un soldadito diminuto: sus ojos espían por la mirilla y de vez en cuando asoma la cabeza
// por encima para levantar el pulgar. setDamageStage(0/1/2): grietas, trozos que faltan, hierros a la vista.
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, mitten, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, rivets,
} from './_comun.js';
import { bake, concreteTex, metalTex, rng, SPIN, report, qp, remapFaceUV, jaggedBox } from './_comun2.js';

const W = 0.8, TH = 0.24, H0 = 0.12, HC = 0.84, HT = 0.24; // ancho (Z), espesor (X), base, cuerpo, coronación

function frontPaint(stage) {
  return (g, s, r) => {
    // camuflaje pintado a brocha (bandas diagonales con borde irregular)
    const bands = [['rgba(96,112,52,0.78)', 0.05], ['rgba(120,92,58,0.7)', 0.38], ['rgba(70,80,40,0.75)', 0.7]];
    for (const [c, o] of bands) {
      g.fillStyle = c; g.beginPath();
      g.moveTo(s * (o - 0.3), s); for (let k = 0; k <= 10; k++) g.lineTo(s * (o - 0.3 + k * 0.05) + Math.sin(k * 2.3) * 8, s - k * s * 0.1 * 1.2);
      for (let k = 10; k >= 0; k--) g.lineTo(s * (o - 0.12 + k * 0.05) + Math.cos(k * 1.7) * 8, s - k * s * 0.1 * 1.2);
      g.closePath(); g.fill();
    }
    // goteo de pintura
    g.fillStyle = 'rgba(70,80,40,0.7)'; for (let i = 0; i < 6; i++) g.fillRect(s * (0.1 + i * 0.15), s * (0.5 + (i % 3) * 0.1), 3, 20 + (i % 2) * 18);
    // franja de peligro inferior
    for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#1c1a1e' : '#e8b818'; g.beginPath(); g.moveTo(i * s / 10, s); g.lineTo(i * s / 10 + s / 10, s); g.lineTo(i * s / 10 + s / 20 + s / 10, s * 0.92); g.lineTo(i * s / 10 + s / 20, s * 0.92); g.fill(); }
    // estarcido
    g.save(); g.font = `900 ${s * 0.1}px Arial Black, Arial`; g.textAlign = 'center';
    g.font = `900 ${s * 0.085}px Arial Black, Arial`;
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillText('NO PASARÁN', s * 0.27 + 3, s * 0.3 + 3, s * 0.44);
    g.fillStyle = '#f4efe0'; g.fillText('NO PASARÁN', s * 0.27, s * 0.3, s * 0.44);
    g.font = `bold ${s * 0.04}px Arial`; g.fillStyle = 'rgba(244,239,224,0.85)'; g.fillText('SECTOR 7 · 8000 kg', s * 0.27, s * 0.355);
    // flechas amarillas en la coronación
    g.fillStyle = 'rgba(242,196,24,0.9)';
    for (let i = 0; i < 3; i++) { const x = s * (0.166 + i * 0.333), y = s * 0.1; g.beginPath(); g.moveTo(x - 30, y - 18); g.lineTo(x, y + 14); g.lineTo(x + 30, y - 18); g.lineTo(x + 18, y - 18); g.lineTo(x, y); g.lineTo(x - 18, y - 18); g.fill(); }
    g.restore();
    // zombi tachado en spray rojo
    g.save(); g.translate(s * 0.27, s * 0.53); g.lineCap = 'round';
    g.filter = 'blur(1.5px)';
    g.fillStyle = '#7fae4a'; g.beginPath(); g.arc(0, 0, s * 0.085, 0, 7); g.fill();
    g.fillStyle = '#20141a'; g.beginPath(); g.arc(-s * 0.03, -s * 0.01, s * 0.018, 0, 7); g.arc(s * 0.03, -s * 0.01, s * 0.018, 0, 7); g.fill();
    g.fillRect(-s * 0.04, s * 0.035, s * 0.08, s * 0.012);
    g.strokeStyle = '#d4202a'; g.lineWidth = s * 0.028;
    g.beginPath(); g.arc(0, 0, s * 0.11, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(-s * 0.08, -s * 0.08); g.lineTo(s * 0.08, s * 0.08); g.stroke();
    g.filter = 'none'; g.restore();
    // estrella del ejército y marcas de conteo
    g.save(); g.translate(s * 0.74, s * 0.47); g.fillStyle = '#f4efe0'; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s * 0.035 : s * 0.085; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    g.fill(); g.restore();
    g.strokeStyle = '#f4efe0'; g.lineWidth = 4; g.lineCap = 'round';
    for (let k = 0; k < 2; k++) { const x0 = s * (0.6 + k * 0.13), y0 = s * 0.66; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x0 + i * 10, y0); g.lineTo(x0 + i * 10, y0 + 36); g.stroke(); } g.beginPath(); g.moveTo(x0 - 5, y0 + 30); g.lineTo(x0 + 38, y0 + 6); g.stroke(); }
    // "¡AQUÍ NO SE COME!" garabateado
    g.save(); g.translate(s * 0.5, s * 0.83); g.rotate(-0.05); g.font = `italic bold ${s * 0.05}px Comic Sans MS, Arial`; g.textAlign = 'center';
    g.fillStyle = '#ffd34a'; g.fillText('¡AQUÍ NO SE COME!', 0, 0); g.restore();
    // desconchones extra con el daño
    if (stage > 0) {
      for (let i = 0; i < stage * 5; i++) {
        const x = r() * s, y = r() * s * 0.85, rr = 8 + r() * 16;
        g.fillStyle = '#8f8b80'; g.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28; g.lineTo(x + Math.cos(a) * rr * (0.6 + r() * 0.5), y + Math.sin(a) * rr * (0.6 + r() * 0.5)); } g.fill();
        g.fillStyle = 'rgba(40,36,30,0.45)'; g.beginPath(); g.arc(x + 2, y + 2, rr * 0.35, 0, 7); g.fill();
      }
    }
  };
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const wall = grp(body);

  // ---------- Materiales ----------
  const front = [0, 1, 2].map((k) => concreteTex('muroFront', k, { paint: frontPaint(k) }));
  const plain = [0, 1, 2].map((k) => concreteTex('muroPlain', k, { paint: (g, s) => {
    g.fillStyle = 'rgba(90,104,48,0.6)'; g.fillRect(0, s * 0.3, s, s * 0.25);
    g.fillStyle = 'rgba(244,239,224,0.9)'; g.font = `900 ${s * 0.12}px Arial Black, Arial`; g.textAlign = 'center'; g.fillText('M-7', s * 0.5, s * 0.47);
  } }));
  const mFront = toon(0xffffff, { map: front[0], rimStrength: 0.2 });
  const mPlain = toon(0xffffff, { map: plain[0], rimStrength: 0.2 });
  const mTop = toon(0xffffff, { map: rep(concreteTex('muroTop', 0), 2, 1), rimStrength: 0.25 });
  const mBroken = toon(0xffffff, { map: rep(concreteTex('muroBroken', 2, { base: '#9a968a' }), 1, 1), rimStrength: 0.15 });
  const mDarkHole = toon(0x3a3630, { rimStrength: 0 });
  const mRebar = toon(0x9a4a22, { rim: 0xffb080, rimStrength: 0.4 });
  const mSand = toon(0xffffff, { map: paintedTexture('sandbag2', 128, (g, s) => {
    g.fillStyle = '#c8b07a'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 600; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)'; g.fillRect((i * 37.1) % s, (i * 53.3) % s, 3, 2); }
    g.strokeStyle = 'rgba(80,60,30,0.6)'; g.setLineDash([5, 4]); g.lineWidth = 2; g.beginPath(); g.moveTo(0, s * 0.5); g.lineTo(s, s * 0.5); g.stroke();
  }) });
  const mPlate = toon(0xffffff, { map: metalTex('mirilla', '#4e5a30'), rimStrength: 0.45 });
  const mSlot = toon(0x0c0a10, { rimStrength: 0 });
  const mMetal = toon(0x8a94a6, { rimStrength: 0.45 });
  const mSkin = toon(PAL.skinLight, { rim: 0xffe0c8, rimStrength: 0.3 });
  const mHelmet = toon(0x5d6b2c, { rimStrength: 0.4 });
  const mHelmetRim = toon(0x45521f);
  const mBrow = toon(0x4a2a14);
  const mSign = toon(0xffffff, { map: paintedTexture('muroSign', 128, (g, s) => {
    g.fillStyle = '#f2c418'; g.fillRect(0, 0, s, s);
    g.strokeStyle = '#1c1a1e'; g.lineWidth = 8; g.strokeRect(6, 6, s - 12, s - 12);
    g.fillStyle = '#1c1a1e'; g.font = `900 ${s * 0.5}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', s / 2, s * 0.52);
  }) });
  const mDust = toon(0xd8d0bc, { transparent: true, opacity: 0.8, rimStrength: 0.1 });

  // ---------- Muro ----------
  // Zapata en T
  mesh(wall, roundedBox(0.5, H0, W + 0.04, 0.03, 2), mTop, [0, H0 / 2, 0]);
  mesh(wall, roundedBox(0.3, 0.06, W, 0.025, 2), mTop, [0, H0 + 0.02, 0]);
  // Cuerpo: frente con grafiti (+X), resto liso
  const VH = HC / (HC + HT);
  const core = mesh(wall, remapFaceUV(roundedBox(TH, HC, W, 0.035, 3), 0, 0, 1, 0, VH), [mFront, mPlain, mTop, mTop, mPlain, mPlain], [0, H0 + HC / 2, 0]);
  // Coronación en tres bloques (los que se rompen)
  const blocks = [];
  [-1, 0, 1].forEach((k) => {
    const b = grp(wall, [0, H0 + HC + HT / 2 - 0.005, k * W / 3]);
    const u0 = (1 - k) / 3;
    const m = mesh(b, remapFaceUV(roundedBox(TH - 0.006, HT, W / 3 - 0.008, 0.035, 2), 0, u0, u0 + 1 / 3, VH, 1), [mFront, mPlain, mTop, mTop, mPlain, mPlain]);
    blocks.push({ g: b, m });
  });
  // Ganchos de izado (hierro oxidado)
  const hooks = bake(wall, mRebar, (g) => { for (const z of [-0.2, 0.2]) mesh(g, torus(0.035, 0.009, 6, 14, Math.PI), mRebar, [0, H0 + HC + HT, z], [0, Math.PI / 2, 0]); });
  // Alambre de espino enrollado sobre la coronación
  const wirePts = [];
  for (let i = 0; i <= 140; i++) { const u = i / 140, a = u * Math.PI * 2 * 9; wirePts.push(new THREE.Vector3(Math.cos(a) * 0.055, H0 + HC + HT + 0.05 + Math.sin(a) * 0.05, -W / 2 + 0.04 + u * (W * 0.62))); }
  const mWire = toon(0x9aa0aa, { rimStrength: 0.5 });
  const wire = bake(wall, mWire, (g) => {
    mesh(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wirePts), 420, 0.0045, 4), mWire);
    for (let i = 4; i < 140; i += 7) { const q = wirePts[i]; mesh(g, roundedBox(0.03, 0.005, 0.005, 0.002, 1), mWire, [q.x, q.y, q.z], [i, i * 0.7, 0.8]); }
  }, { outline: 0.004 });
  // Restos rotos (stage 1: bloque de la cámara; stage 2: también el central) + hierros a la vista
  const brokenA = grp(wall, [0, H0 + HC, W / 3]);
  const uA = 0;
  mesh(brokenA, remapFaceUV(jaggedBox(TH - 0.006, HT * 0.5, W / 3 - 0.008, 0.045, 1), 0, uA, uA + 1 / 3, VH, VH + (1 - VH) * 0.5), [mFront, mBroken, mBroken, mBroken, mBroken, mBroken], [0, HT * 0.25 - 0.005, 0]);
  bake(brokenA, mRebar, (g) => {
    mesh(g, tube([[0.04, 0, -0.06], [0.04, 0.16, -0.06], [0.07, 0.24, -0.02]], 0.008, 10, 5), mRebar);
    mesh(g, tube([[-0.05, 0, 0.0], [-0.05, 0.12, 0.0], [-0.02, 0.18, 0.08], [0.02, 0.2, 0.12]], 0.008, 10, 5), mRebar);
    mesh(g, tube([[0.0, 0, 0.08], [0.0, 0.09, 0.1], [0.06, 0.13, 0.16]], 0.008, 10, 5), mRebar);
  });
  brokenA.visible = false;
  const brokenB = grp(wall, [0, H0 + HC, 0]);
  mesh(brokenB, remapFaceUV(jaggedBox(TH - 0.006, HT * 0.62, W / 3 - 0.008, 0.05, 4), 0, 1 / 3, 2 / 3, VH, VH + (1 - VH) * 0.62), [mFront, mBroken, mBroken, mBroken, mBroken, mBroken], [0, HT * 0.31 - 0.005, 0]);
  bake(brokenB, mRebar, (g) => {
    mesh(g, tube([[0.03, 0, 0.05], [0.03, 0.2, 0.05], [0.0, 0.26, 0.1]], 0.008, 10, 5), mRebar);
    mesh(g, tube([[-0.04, 0, -0.07], [-0.04, 0.15, -0.07], [0.05, 0.2, -0.1]], 0.008, 10, 5), mRebar);
  });
  brokenB.visible = false;
  // Agujeros con hierro en el frente (stage 2)
  const holes = grp(wall);
  bake(holes, mDarkHole, (g) => {
    for (const [y, z, s] of [[0.42, 0.22, 1], [0.3, -0.25, 0.8]]) mesh(g, lumpy(sph(0.07, 12, 10), 0.25, 18, y * 10), mDarkHole, [TH / 2 - 0.02, y, z], [0, 0, 0], [0.4 * s, 1 * s, 1.2 * s]);
  });
  bake(holes, mRebar, (g) => {
    mesh(g, tube([[TH / 2 - 0.05, 0.36, 0.18], [TH / 2 + 0.015, 0.42, 0.2], [TH / 2 + 0.03, 0.48, 0.27]], 0.007, 10, 5), mRebar);
    mesh(g, tube([[TH / 2 - 0.05, 0.43, 0.27], [TH / 2 + 0.01, 0.42, 0.22], [TH / 2 + 0.04, 0.36, 0.17]], 0.007, 10, 5), mRebar);
  });
  holes.visible = false;
  // Mirilla de acero con ranura
  const slotY = H0 + HC - 0.15, slotZ = -0.12;
  const plate = grp(wall, [TH / 2 + 0.004, slotY, slotZ]);
  mesh(plate, roundedBox(0.02, 0.14, 0.24, 0.01, 1), mPlate);
  const slot = mesh(plate, roundedBox(0.012, 0.045, 0.17, 0.008, 1), mSlot, [0.006, 0, 0]);
  slot.userData.noOutline = true;
  bake(plate, mMetal, (g) => rivets(g, mMetal, [[0.011, 0.055, 0.1], [0.011, 0.055, -0.1], [0.011, -0.055, 0.1], [0.011, -0.055, -0.1]], 0.008), { noOutline: true });
  const visor = mesh(plate, roundedBox(0.04, 0.012, 0.2, 0.005, 1), mPlate, [0.02, 0.035, 0], [0, 0, -0.5]);
  // Ojos espiando por la ranura
  const peepEyes = grp(plate, [0.012, -0.002, 0]);
  const pe = [];
  for (const sz of [-1, 1]) {
    const e = grp(peepEyes, [0, 0, sz * 0.026]);
    mesh(e, sph(0.02, 16, 12), toon(0xf4f4f0, { rimStrength: 0 }), [0, 0, 0], [0, 0, 0], [0.5, 1, 0.9]).userData.noOutline = true;
    const p = mesh(e, sph(0.0095, 10, 8), toon(0x1a1220, { rimStrength: 0 }), [0.009, 0, 0], [0, 0, 0], [0.5, 1, 1]); p.userData.noOutline = true;
    pe.push({ e, p });
  }
  // Señal de peligro atornillada y número estarcido en el canto
  mesh(wall, roundedBox(0.012, 0.09, 0.09, 0.01, 1), mSign, [TH / 2 + 0.004, H0 + 0.25, 0.27], [Math.PI / 4, 0, 0]);
  // Sacos terreros al pie (lado cámara)
  bake(body, mSand, (g) => {
    for (const [x, y, z, a] of [[0.25, 0.05, 0.22, 0.3], [0.26, 0.05, 0.02, -0.2], [0.25, 0.13, 0.13, 0.05]]) mesh(g, lumpy(capsule(0.05, 0.12, 6, 12), 0.05, 30, x + z), mSand, [x, y, z], [Math.PI / 2, a, 0], [1, 1, 0.65]);
  }, { outline: 0.008 });

  // ---------- Soldadito diminuto (asoma por encima del muro) ----------
  const mini = grp(wall, [-0.03, H0 + HC + HT, 0.24]);
  const miniIn = grp(mini);
  const mh = grp(miniIn, [0, 0, 0]);
  const MR = 0.075;
  mesh(mh, sph(MR, 24, 18), mSkin);
  const MF = buildFace(mh, mSkin, {
    R: MR, eyeSize: 0.03, eyeGap: 0.032, eyeY: 0.05, pupil: 0.8,
    browMat: mBrow, browY: 0.5, browX: 0.38, browLen: 0.022, browThick: 0.006, browTilt: -0.2,
    noseR: 0.014, noseY: -0.1, nostrils: false, earR: 0.02,
    mouth: 'grin', mouthY: -0.42, mouthW: 0.025, mouthH: 0.8,
  });
  const mhel = grp(mh, [0, 0.02, 0]);
  mesh(mhel, new THREE.SphereGeometry(MR * 1.2, 22, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mHelmet, [0, 0, 0], [0, 0, 0], [1.02, 0.9, 1]);
  mesh(mhel, torus(MR * 1.22, 0.008, 6, 22), mHelmetRim, [0, 0, 0], [Math.PI / 2, 0, 0]);
  const thumb = grp(miniIn, [0.06, -0.02, 0.08]);
  mitten(thumb, mSkin, 0.024, 1, [0, 0, 0]);
  mesh(thumb, capsule(0.009, 0.03, 3, 8), mSkin, [0.004, 0.032, 0.0]);
  // polvo para golpes y colocación
  const dust = [];
  for (let i = 0; i < 4; i++) { const d = mesh(body, lumpy(sph(0.07, 12, 8), 0.2, 40, i), mDust.clone()); d.userData.noOutline = true; d.visible = false; dust.push(d); }

  const muzzle = new THREE.Object3D(); muzzle.position.set(TH / 2, H0 + HC, 0); wall.add(muzzle);

  finish(root, 0.012);
  report(root, 'muro_alto');

  let stage = 0;
  function setDamageStage(n) {
    stage = Math.max(0, Math.min(2, n | 0));
    mFront.map = front[stage]; mPlain.map = plain[stage]; mFront.needsUpdate = mPlain.needsUpdate = true;
    blocks[2].g.visible = stage < 1; brokenA.visible = stage >= 1;
    blocks[1].g.visible = stage < 2; brokenB.visible = stage >= 2;
    holes.visible = stage >= 2;
    hooks.visible = stage < 1; wire.visible = stage < 2;
    visor.rotation.z = stage >= 2 ? -1.1 : -0.5;
  }

  if (qp('stage')) setDamageStage(+qp('stage'));
  // ---------- Animación ----------
  const st = actions({ shoot: 0.3, hurt: 0.35, place: 0.5 });
  return {
    root, muzzle, setDamageStage,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.15 + SPIN, 0); body.scale.set(1, 1, 1);
      wall.position.set(0, 0, 0); wall.rotation.set(stage >= 2 ? 0.0 : 0, 0, stage >= 2 ? -0.025 : 0);
      // --- idle: los ojos de la mirilla vigilan; cada ~6 s el soldadito asoma y levanta el pulgar ---
      const cyc = (t % 6.5) / 6.5;
      const peek = kf(cyc, [[0, 0], [0.62, 0], [0.68, 1.12], [0.72, 0.96], [0.86, 1], [0.92, 0]]);
      mini.visible = peek > 0.01;
      miniIn.position.set(0, -0.13 + peek * 0.18, 0);
      miniIn.rotation.set(0, -0.6 + Math.sin(t * 2) * 0.15, Math.sin(t * 3) * 0.05);
      thumb.visible = cyc > 0.7 && cyc < 0.88;
      thumb.position.y = -0.02 + kf(cyc, [[0.7, -0.06], [0.74, 0.02], [0.88, 0.02]]);
      thumb.rotation.z = Math.sin(t * 14) * 0.15;
      peepEyes.visible = peek < 0.2;
      const look = Math.sin(t * 0.9) * 0.6 + Math.sin(t * 2.3) * 0.25;
      pe.forEach(({ e, p }) => { p.position.z = look * 0.008; p.position.y = 0; e.scale.set(1, 1, 1); });
      peepEyes.position.z = look * 0.02;
      let blink = blinkAt(t, seed);
      // pequeño "respiro" del hormigón: nada... pero el visor vibra a veces
      visor.position.y = 0.035;
      dust.forEach((d) => (d.visible = false));

      const h = st.get('hurt');
      if (h != null) {
        wall.position.z += wobble(h, 60, 10) * 0.018;
        wall.rotation.x += wobble(h, 45, 9) * 0.02;
        wall.scale.set(1 - kf(h, [[0, 0], [0.04, 0.03], [0.15, 0]]), 1, 1);
        blink = 0;
        pe.forEach(({ e }) => e.scale.set(1, 1.35, 1.35));
        visor.position.y += wobble(h, 50, 8) * 0.01;
        dust.forEach((d, i) => {
          d.visible = true; const u = h / 0.35;
          d.position.set(TH / 2 + 0.05 + u * 0.12, H0 + HC + 0.05 - i * 0.18 + u * 0.05, (i - 1.5) * 0.18);
          d.scale.setScalar(0.4 + u * 0.8); d.material.opacity = 0.7 * (1 - u);
        });
      } else wall.scale.set(1, 1, 1);
      const p = st.get('place');
      if (p != null) {
        // cae desde lo alto, aplasta el suelo y rebota
        const y = kf(p, [[0, 0.9], [0.14, 0], [0.5, 0]]);
        const sy = kf(p, [[0, 1.15], [0.14, 1.12], [0.2, 0.8], [0.3, 1.06], [0.4, 0.98], [0.5, 1]]);
        body.position.y += y; body.scale.set(2 - sy, sy, 2 - sy);
        if (p > 0.14) dust.forEach((d, i) => {
          d.visible = true; const u = (p - 0.14) / 0.36;
          d.position.set(Math.cos(i * 1.7) * (0.25 + u * 0.25), 0.04 + u * 0.05, Math.sin(i * 1.7) * (0.35 + u * 0.3));
          d.scale.setScalar(0.5 + u); d.material.opacity = 0.8 * (1 - u);
        });
      }
      pe.forEach(({ e }) => { e.scale.y *= Math.max(0.1, 1 - blink); });
      MF.blink(blink);
    },
  };
}

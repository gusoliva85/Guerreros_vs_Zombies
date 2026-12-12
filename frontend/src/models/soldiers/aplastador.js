// "Luchador Aplastador" — luchador de sumo del ejército: redondo como un barril, mawashi de camuflaje,
// casco diminuto con el moño asomando por arriba, cejas de tormenta y dientes apretados. Pisotones de
// shiko en reposo; 'shoot' = se agacha, toma impulso y salta hecho una bola (el motor lo lleva en arco).
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, PAL, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, makeArm, mitten, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, clothTexture, CAMO_OLIVE, rivets,
} from './_comun.js';
import { bake, openMouth, setLid, SPIN, report } from './_comun2.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const skinTex = paintedTexture('sumoSkin', 512, (g, s) => {
    g.fillStyle = '#e0a06e'; g.fillRect(0, 0, s, s);
    // pliegue del pecho / barriga (u=0.25 frente) y ombligo pintado
    g.filter = 'blur(6px)';
    g.strokeStyle = 'rgba(150,80,50,0.45)'; g.lineWidth = 10; g.lineCap = 'round';
    g.beginPath(); g.moveTo(s * 0.14, s * 0.42); g.quadraticCurveTo(s * 0.25, s * 0.52, s * 0.36, s * 0.42); g.stroke();
    g.beginPath(); g.moveTo(s * 0.17, s * 0.66); g.quadraticCurveTo(s * 0.25, s * 0.7, s * 0.33, s * 0.66); g.stroke();
    g.fillStyle = 'rgba(255,230,200,0.35)'; g.beginPath(); g.ellipse(s * 0.25, s * 0.56, s * 0.08, s * 0.05, 0, 0, 7); g.fill();
    g.filter = 'none';
    g.fillStyle = '#7a3a22'; g.beginPath(); g.ellipse(s * 0.25, s * 0.6, s * 0.012, s * 0.02, 0, 0, 7); g.fill();
    // vello del pecho caricaturesco
    g.strokeStyle = 'rgba(60,30,20,0.65)'; g.lineWidth = 2.5;
    for (let i = 0; i < 14; i++) { const x = s * (0.21 + (i % 7) * 0.012), y = s * (0.34 + Math.floor(i / 7) * 0.025); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 4, y - 5, x + 1, y - 9); g.stroke(); }
    // tatuaje "MAMÁ" en el pecho del lado cámara
    g.save(); g.translate(s * 0.08, s * 0.33); g.rotate(-0.1);
    g.fillStyle = '#c0303a'; g.beginPath(); g.moveTo(0, 8); g.bezierCurveTo(-28, -14, -8, -32, 0, -14); g.bezierCurveTo(8, -32, 28, -14, 0, 8); g.fill();
    g.fillStyle = '#2a4a8a'; g.fillRect(-26, -4, 52, 12); g.fillStyle = '#fff'; g.font = 'bold 10px Arial'; g.textAlign = 'center'; g.fillText('MAMÁ', 0, 6);
    g.restore();
    for (let i = 0; i < 1500; i++) { g.fillStyle = 'rgba(120,60,40,0.06)'; g.fillRect((i * 61.7) % s, (i * 37.3) % s, 2, 2); }
  });
  const mBelly = toon(0xffffff, { map: skinTex, rim: 0xffd8b0, rimStrength: 0.35 });
  const mSkin = toon(0xe0a06e, { rim: 0xffd8b0, rimStrength: 0.35 });
  const mHeadSkin = toon(0xffffff, { map: paintedTexture('sumoHead', 256, (g, z) => {
    g.fillStyle = '#e0a06e'; g.fillRect(0, 0, z, z);
    g.filter = 'blur(3px)';
    g.fillStyle = 'rgba(70,40,40,0.35)'; g.beginPath(); g.ellipse(z * 0.5, z * 0.74, z * 0.22, z * 0.12, 0, 0, 7); g.fill();
    g.filter = 'none';
    for (let i = 0; i < 900; i++) { const a = (i * 2.39996) % 6.283, r = Math.sqrt((i % 97) / 97); const x = z * 0.5 + Math.cos(a) * r * z * 0.22, y = z * 0.74 + Math.sin(a) * r * z * 0.12; g.fillStyle = 'rgba(40,24,20,0.55)'; g.fillRect(x, y, 1.6, 1.6); }
  }), rim: 0xffd8b0, rimStrength: 0.35 });
  const mStub = toon(0xffffff, { map: paintedTexture('sumoStub', 256, (g, z) => {
    g.fillStyle = '#b8805c'; g.fillRect(0, 0, z, z);
    for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(40,24,20,${0.15 + (i % 5) * 0.05})`; g.fillRect((i * 61.7) % z, (i * 37.3 + i % 11) % z, 2, 2); }
  }), rimStrength: 0.15 });
  const camo = camoTexture(CAMO_OLIVE, 41);
  const mMawashi = toon(0xffffff, { map: rep(camo, 2, 0.5), rimStrength: 0.3 });
  const mMawashiF = toon(0xffffff, { map: paintedTexture('mawashiFront', 256, (g, s) => {
    g.drawImage(camo.image, 0, 0, s, s);
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 3; g.setLineDash([8, 6]); g.strokeRect(12, 12, s - 24, s - 24); g.setLineDash([]);
    g.fillStyle = '#f2c23a'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * 0.09 : s * 0.22; g.lineTo(s / 2 + Math.cos(a) * r, s * 0.45 + Math.sin(a) * r); } g.fill();
    g.strokeStyle = '#6a4a10'; g.lineWidth = 4; g.stroke();
  }) });
  const mCord = toon(0x3d4524);
  const mHair = toon(0x1e1418, { rim: 0x8a8aff, rimStrength: 0.4 });
  const mBrow = toon(0x1e1418);
  const mHelmet = toon(0xffffff, { map: paintedTexture('sumoHelm', 256, (g, s) => {
    g.fillStyle = '#5a6a2c'; g.fillRect(0, 0, s, s);
    const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, 'rgba(255,255,230,0.2)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)'); g.fillStyle = gr; g.fillRect(0, 0, s, s);
    g.fillStyle = '#f4efe0'; g.font = `900 ${s * 0.18}px Arial Black`; g.textAlign = 'center'; g.fillText('XXL', s * 0.25, s * 0.7); g.fillText('XXL', s * 0.75, s * 0.7);
  }), rimStrength: 0.4 });
  const mHelmetRim = toon(0x45521f);
  const mStrap = toon(0x5a4a2a);
  const mTape = toon(0xf0ece0, { rimStrength: 0.2 });
  const mPaint = toon(0x2a3a5a, { rimStrength: 0 });
  const mTag = toon(0xd0d6e0, { rimStrength: 0.6 });
  const mSweat = toon(0x9fe0ff, { rim: 0xffffff, rimStrength: 0.8, emissive: 0x1a4a6a });
  const mDust = toon(0xd8ccb0, { transparent: true, opacity: 0.8, rimStrength: 0.1 });

  // ---------- Piernas y pies descalzos con vendas ----------
  const legs = [];
  for (const s of [-1, 1]) {
    const leg = grp(body, [0, 0, s * 0.17]);
    const thigh = mesh(leg, capsule(0.09, 0.1, 8, 16), mSkin, [0, 0.16, 0], [s * 0.25, 0, 0]);
    const wrap = mesh(leg, cyl(0.082, 0.086, 0.05, 18), mTape, [0, 0.1, s * 0.012], [s * 0.25, 0, 0]);
    const foot = grp(leg, [0.03, 0, 0]);
    mesh(foot, sph(0.08, 18, 12), mSkin, [0.0, 0.035, 0], [0, 0, 0], [1.25, 0.5, 0.9]);
    bake(foot, mSkin, (g) => { for (let k = 0; k < 4; k++) mesh(g, sph(0.019 - k * 0.002, 10, 8), mSkin, [0.09, 0.022, (k - 1.5) * 0.028 * s * -1 + s * 0.005], [0, 0, 0], [1.1, 0.9, 1]); }, { outline: 0.006 });
    legs.push({ leg, foot, thigh });
  }

  // ---------- Cuerpo-barril ----------
  const trunk = grp(body, [0, 0.22, 0]);
  const belly = grp(trunk, [0, 0.2, 0]);
  const bellyM = mesh(belly, sph(0.31, 32, 24), mBelly, [0, 0, 0], [0, 0, 0], [1.0, 0.95, 1.0]);
  // pectorales y papada
  bake(belly, mBelly, (g) => { for (const sz of [-1, 1]) mesh(g, sph(0.11, 16, 12), mBelly, [0.2, 0.12, sz * 0.1], [0, 0, 0], [0.7, 0.72, 1.0]); }, {});
  // mawashi: faja gruesa, pliegues, delantal y nudo trasero
  // faja: casquete inferior que envuelve caderas + banda gruesa con pliegues
  mesh(belly, new THREE.SphereGeometry(0.318, 32, 12, 0, Math.PI * 2, Math.PI * 0.6, Math.PI * 0.4), mMawashi, [0, 0, 0], [0, 0, 0], [1.0, 0.95, 1.0]);
  mesh(belly, torus(0.296, 0.03, 10, 40), mMawashi, [0, -0.09, 0], [Math.PI / 2, 0, 0], [1.02, 1.02, 1]);
  mesh(belly, torus(0.29, 0.014, 6, 40), mCord, [0, -0.06, 0], [Math.PI / 2, 0, 0], [1.03, 1.03, 1]);
  const apron = mesh(trunk, roundedBox(0.05, 0.2, 0.2, 0.02, 2), mMawashiF, [0.3, -0.03, 0], [0, 0, 0.18]);
  bake(trunk, mCord, (g) => { for (let i = 0; i < 7; i++) mesh(g, capsule(0.009, 0.1, 3, 6), mCord, [0.33, -0.13, (i - 3) * 0.026], [0, 0, 0.18]); }, { outline: 0.004 });
  const knot = grp(trunk, [-0.29, 0.1, 0]);
  mesh(knot, sph(0.06, 14, 10), mMawashi, [0, 0, 0], [0, 0, 0], [0.8, 1, 1]);
  for (const sz of [-1, 1]) mesh(knot, torus(0.045, 0.02, 8, 16), mMawashi, [-0.02, 0.03, sz * 0.05], [0.2, sz * 0.6, 0.3]);
  // chapas de identificación colgando
  mesh(belly, tube([[0.12, 0.26, -0.08], [0.25, 0.17, 0], [0.12, 0.26, 0.08]], 0.004, 12, 4), mTag).userData.noOutline = true;
  mesh(belly, roundedBox(0.008, 0.04, 0.028, 0.006, 1), mTag, [0.255, 0.15, 0.0], [0, 0, 0.3]).userData.noOutline = true;

  // ---------- Cabeza ----------
  const head = grp(belly, [0.07, 0.32, 0]);
  const R = 0.175;
  mesh(head, sph(R, 32, 24), mHeadSkin, [0, 0, 0], [0, 0, 0], [1, 0.95, 1.08]);
  // papada
  mesh(head, sph(R * 0.75, 24, 16), mSkin, [-0.01, -0.1, 0], [0, 0, 0], [1.0, 0.55, 1.25]);
  const F = buildFace(head, mSkin, {
    R, eyeSize: 0.052, eyeGap: 0.068, eyeY: 0.0, eyeOut: 0.004, pupil: 0.95, iris: 0x2a1a10,
    lidMat: mSkin, lid: 0.5,
    browMat: mBrow, browY: 0.27, browX: 0.34, browTilt: 0.6, browLen: 0.075, browThick: 0.026,
    noseR: 0.038, noseY: -0.16, earR: 0.05,
    mouth: null,
  });
  F.brows.forEach((b) => { b.children[0].geometry = lumpy(capsule(0.024, 0.07, 4, 10), 0.15, 90); });
  const mouth = openMouth(F, { x: 0, y: -0.42, w: 0.075, h: 0.032, open: 0.7, out: 0.006 });
  // pintura de guerra y gota de sudor
  bake(F.face, mPaint, (g) => { for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) F.place(mesh(g, capsule(0.008, 0.045, 3, 8), mPaint), sx * 0.55, -0.18 - i * 0.07, -0.004, Math.PI / 2).scale.set(1, 1, 0.35); }, { noOutline: true });
  const drop = mesh(head, lathe([[0, 0.05], [0.012, 0.03], [0.022, 0.008], [0.02, -0.01], [0.01, -0.02], [0, -0.022]], 12), mSweat, [0.02, 0.1, R * 0.95], [0.3, 0, -0.2]);
  // casco diminuto con barboquejo y el moño asomando por un agujero
  const helmet = grp(head, [-0.02, R * 0.84, 0], [0, 0, 0.12]);
  mesh(helmet, new THREE.SphereGeometry(0.11, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mHelmet, [0, 0, 0], [0, 0, 0], [1.05, 0.85, 1]);
  mesh(helmet, torus(0.112, 0.01, 6, 24), mHelmetRim, [0, 0.003, 0], [Math.PI / 2, 0, 0]);
  bake(helmet, mStrap, (g) => { for (const sz of [-1, 1]) mesh(g, tube([[0, 0.0, sz * 0.105], [0.04, -0.1, sz * 0.15], [0.1, -0.2, sz * 0.15], [0.16, -0.27, 0.0]], 0.007, 16, 4), mStrap); }, {});
  const topknot = grp(helmet, [-0.01, 0.09, 0]);
  mesh(topknot, cyl(0.022, 0.026, 0.03, 12), mHair, [0, 0.01, 0]);
  const bun = mesh(topknot, lumpy(capsule(0.024, 0.05, 6, 10), 0.08, 60), mHair, [0.02, 0.04, 0], [0, 0, -1.2]);
  mesh(topknot, torus(0.022, 0.006, 6, 12), toon(0xffffff), [0, 0.026, 0], [Math.PI / 2, 0, 0]).userData.noOutline = true;
  // patillas
  bake(head, mHair, (g) => { for (const sz of [-1, 1]) mesh(g, lumpy(capsule(0.02, 0.05, 4, 8), 0.1, 50), mHair, [0.0, 0.0, sz * R * 1.0], [0, 0, 0.2], [0.8, 1, 0.5]); }, {});

  // ---------- Brazos gruesos y puños vendados ----------
  const handR = mitten(trunk, mTape, 0.068, 1, [0.12, 0.08, 0.32], { mitt: true });
  const handL = mitten(trunk, mTape, 0.068, -1, [0.12, 0.08, -0.32], { mitt: true });
  const shR = new THREE.Object3D(); shR.position.set(0.02, 0.33, 0.22); trunk.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0.02, 0.33, -0.22); trunk.add(shL);
  const armR = makeArm(body, shR, handR, mSkin, mSkin, { r: 0.058, sleeve: 0.5, sleeveR: 1.15, cuff: mTape, cuffAt: 0.86, cuffR: 0.055 });
  const armL = makeArm(body, shL, handL, mSkin, mSkin, { r: 0.058, sleeve: 0.5, sleeveR: 1.15, cuff: mTape, cuffAt: 0.86, cuffR: 0.055 });

  const dust = [];
  for (let i = 0; i < 4; i++) { const d = mesh(body, lumpy(sph(0.07, 12, 8), 0.2, 40, i), mDust.clone()); d.userData.noOutline = true; d.visible = false; dust.push(d); }
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.3, 0.0, 0); belly.add(muzzle);

  finish(root, 0.012);
  report(root, 'aplastador');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.7, hurt: 0.32, place: 0.42 });
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const HR = V(0.12, 0.08, 0.32), HL = V(0.12, 0.08, -0.32);
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.35 + SPIN, 0); body.scale.set(1, 1, 1);
      trunk.position.set(0, 0.22, 0); trunk.rotation.set(0, 0, 0); trunk.scale.set(1, 1, 1);
      // --- idle: shiko (levanta una pierna de lado y pisa fuerte), barriga que tiembla, respiración de toro ---
      const P = 3.4, c = (t % P) / P, side = Math.floor(t / P) % 2 ? 1 : -1;
      const lift = kf(c, [[0, 0], [0.45, 0], [0.62, 1], [0.7, 1], [0.76, 0], [1, 0]]);
      const stomp = c > 0.76 ? wobble((c - 0.76) * P, 28, 6) : 0;
      trunk.rotation.x = -side * lift * 0.22;
      trunk.position.y = 0.22 - (c > 0.76 ? Math.abs(stomp) * 0.04 : 0) - lift * 0.02;
      legs.forEach((l, i) => {
        const s = i ? 1 : -1;
        const up = s === side ? lift : 0;
        l.leg.position.set(0, up * 0.16, s * (0.17 + up * 0.08));
        l.leg.rotation.set(-s * up * 0.6, 0, 0);
      });
      const br = Math.sin(t * 2.2);
      belly.scale.set(1 + br * 0.015 + stomp * 0.04, 1 - br * 0.01 - stomp * 0.05, 1 + br * 0.015 + stomp * 0.04);
      head.rotation.set(-side * lift * 0.15, -0.4 + Math.sin(t * 0.7) * 0.08, Math.sin(t * 1.1) * 0.04);
      handR.position.copy(HR); handL.position.copy(HL);
      handR.position.y += lift * (side > 0 ? 0.12 : -0.02); handL.position.y += lift * (side < 0 ? 0.12 : -0.02);
      helmet.position.set(-0.02, R * 0.84, 0); helmet.rotation.set(0, 0, 0.12 + (c > 0.76 ? stomp * 0.15 : 0));
      bun.rotation.z = -1.2 + Math.sin(t * 3) * 0.1 + stomp * 0.4;
      drop.position.y = 0.1 - ((t * 0.04) % 0.03);
      let blink = blinkAt(t, seed), lid = 0.3 + lift * 0.2, mo = 0.7 + lift * 0.4, mw = 1;
      F.brows.forEach((b) => { b.position.y = b.userData.baseY; b.rotation.z = b.userData.baseRoll; });
      dust.forEach((d) => (d.visible = false));
      if (c > 0.76 && c < 0.95) dust.forEach((d, i) => {
        const u = (c - 0.76) / 0.19; d.visible = i < 2;
        d.position.set(0.05 + (i - 0.5) * 0.12 + u * 0.05 * (i - 0.5), 0.03 + u * 0.04, side * 0.24 + (i - 0.5) * 0.1);
        d.scale.setScalar(0.4 + u * 0.8); d.material.opacity = 0.7 * (1 - u);
      });

      // --- salto aplastante: se agacha, toma impulso, sube hecho una bola y prepara el panzazo ---
      const s = st.get('shoot');
      if (s != null) {
        legs.forEach((l, i) => { const sd = i ? 1 : -1; l.leg.position.set(0, 0, sd * 0.17); l.leg.rotation.set(0, 0, 0); });
        trunk.rotation.x = 0;
        const sq = kf(s, [[0, 1], [0.14, 0.68], [0.2, 1.3], [0.3, 1.0], [0.5, 1.05], [0.62, 0.9], [0.7, 1]]);
        body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
        trunk.position.y = 0.22 + kf(s, [[0, 0], [0.14, -0.08], [0.2, 0.05], [0.35, 0.02], [0.7, 0]]);
        // bola: piernas recogidas y puños arriba
        const tuck = kf(s, [[0, 0], [0.2, 0], [0.3, 1], [0.55, 1], [0.66, 0.3]]);
        legs.forEach((l, i) => { const sd = i ? 1 : -1; l.leg.position.y = tuck * 0.18; l.leg.position.x = tuck * 0.05; l.leg.rotation.z = tuck * 0.7; });
        const arms = kf(s, [[0, 0], [0.12, -0.5], [0.22, 1], [0.3, 0.6], [0.55, 0.6], [0.65, 1.2]]);
        handR.position.set(HR.x + arms * 0.04, HR.y + arms * 0.38, HR.z + arms * 0.03);
        handL.position.set(HL.x + arms * 0.04, HL.y + arms * 0.38, HL.z - arms * 0.03);
        body.rotation.z = kf(s, [[0, 0], [0.14, 0.2], [0.22, -0.25], [0.45, -0.5], [0.62, -0.15], [0.7, 0]]);
        lid = kf(s, [[0, 0.3], [0.14, 0.75], [0.2, 0.1], [0.7, 0.2]]);
        mo = kf(s, [[0, 0.7], [0.14, 0.25], [0.2, 1.8], [0.6, 1.6], [0.7, 1.4]]);
        mw = kf(s, [[0, 1], [0.14, 1.4], [0.2, 1.1], [0.7, 1.2]]);
        F.brows.forEach((b) => { b.position.y += kf(s, [[0, 0], [0.14, -0.015], [0.22, 0.01], [0.7, 0]]); });
        helmet.position.y += kf(s, [[0, 0], [0.2, 0], [0.3, 0.06], [0.6, 0.03], [0.7, 0]]);
        bun.rotation.z = -1.2 + kf(s, [[0, 0], [0.2, 0], [0.3, 1.4], [0.7, 0.4]]);
        if (s < 0.24 && s > 0.12) dust.forEach((d, i) => {
          const u = (s - 0.12) / 0.12; d.visible = true;
          d.position.set(Math.cos(i * 1.6) * (0.2 + u * 0.2), 0.03, Math.sin(i * 1.6) * (0.25 + u * 0.2));
          d.scale.setScalar(0.5 + u); d.material.opacity = 0.8 * (1 - u);
        });
      }
      const h = st.get('hurt');
      if (h != null) {
        belly.scale.x *= 1 + wobble(h, 40, 7) * 0.08; belly.scale.y *= 1 - wobble(h, 40, 7) * 0.06;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.1], [0.32, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.2, 0.9], [0.3, 0]]));
        mo = 1.4; mw = 1.3;
        F.brows.forEach((b) => { b.rotation.z += kf(h, [[0, 0], [0.05, 0.2], [0.32, 0]]) * Math.sign(b.userData.baseRoll || 1); });
      }
      if (placePose(body, st.get('place'))) blink = Math.max(blink, st.get('place') < 0.15 ? 0.7 : 0);
      setLid(F, 0, Math.max(lid, blink)); setLid(F, 1, Math.max(lid, blink));
      F.blink(blink * 0.5);
      mouth.set(mo, mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

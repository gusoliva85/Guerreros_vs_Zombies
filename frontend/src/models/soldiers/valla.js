// "Valla de Seguridad" — valla metálica de escenario (anti-avalancha) a lo ancho de la celda: chapa perforada
// con franja de peligro, pasamanos tubular, patas con placa, baliza ámbar giratoria y un cartel "NO PASAR"
// colgado con alambre. Detrás, un patovica de la banda (remera SEGURIDAD, anteojos negros, chicle) con los
// brazos cruzados sobre el pasamanos.
// setDamageStage(0/1/2): chapa abollada → agujereada, cartel torcido → colgando de una punta, pasamanos y
// poste doblados, baliza rota y el patovica cada vez más nervioso (sudor, anteojos rajados, sin chicle).
// 'shoot' = empujón del patovica; 'hurt' = traqueteo; 'place' = aparición.
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { setLid, SPIN, report, qp } from './_comun2.js';
import { ROCK, shades, bake, rng } from './_rock.js';

function panelTex(stage) {
  return paintedTexture('vallaPanel' + stage, 256, (g, s) => {
    const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, '#b8c0cc'); gr.addColorStop(1, '#7d8594');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    // perforado
    for (let y = 10; y < s * 0.74; y += 12) for (let x = 8 + ((y / 12) % 2) * 6; x < s; x += 12) {
      g.fillStyle = 'rgba(30,30,40,0.75)'; g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(x + 1, y + 1.5, 1.2, 0, 7); g.fill();
    }
    // franja de peligro
    g.fillStyle = '#f2c418'; g.fillRect(0, s * 0.78, s, s * 0.22);
    g.fillStyle = '#1c1a1e'; for (let i = -4; i < 14; i++) { g.beginPath(); const x = i * s / 10; g.moveTo(x, s * 0.78); g.lineTo(x + s / 20, s * 0.78); g.lineTo(x + s / 20 + s * 0.2, s); g.lineTo(x + s * 0.2, s); g.fill(); }
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 4; g.strokeRect(2, 2, s - 4, s - 4);
    // stickers de la gira
    g.fillStyle = '#ff4fb0'; g.beginPath(); g.roundRect(s * 0.06, s * 0.08, s * 0.22, s * 0.1, 6); g.fill();
    g.fillStyle = '#1c1a22'; g.font = `900 ${s * 0.06}px Arial Black`; g.textAlign = 'center'; g.fillText('GIRA ZOMBI', s * 0.17, s * 0.15, s * 0.2);
    g.fillStyle = '#3ad8ff'; g.beginPath(); g.arc(s * 0.86, s * 0.62, s * 0.05, 0, 7); g.fill();
    g.fillStyle = '#1c1a22'; g.font = `900 ${s * 0.05}px Arial Black`; g.fillText('11', s * 0.86, s * 0.64);
    const r = rng(17 + stage);
    // óxido y rayones
    for (let i = 0; i < 6 + stage * 10; i++) { g.fillStyle = 'rgba(140,70,20,0.3)'; g.beginPath(); g.arc(r() * s, r() * s, 3 + r() * 8, 0, 7); g.fill(); }
    if (stage >= 1) {
      // abolladuras (sombra + brillo)
      const dents = stage === 1 ? [[0.62, 0.35, 26], [0.3, 0.55, 18]] : [[0.62, 0.35, 34], [0.3, 0.55, 26], [0.45, 0.25, 22], [0.8, 0.5, 20], [0.15, 0.4, 16]];
      for (const [x, y, rr] of dents) {
        const rg = g.createRadialGradient(x * s - rr * 0.3, y * s - rr * 0.3, 2, x * s, y * s, rr);
        rg.addColorStop(0, 'rgba(255,255,255,0.45)'); rg.addColorStop(0.6, 'rgba(0,0,0,0.25)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg; g.beginPath(); g.arc(x * s, y * s, rr, 0, 7); g.fill();
        g.strokeStyle = 'rgba(20,20,30,0.6)'; g.lineWidth = 2; g.beginPath(); g.arc(x * s, y * s, rr * 0.8, 0.5, 2.6); g.stroke();
      }
      for (let i = 0; i < 8 * stage; i++) { g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.5; const x = r() * s, y = r() * s * 0.7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + r() * 20, y + (r() - 0.5) * 12); g.stroke(); }
    }
    if (stage >= 2) {
      // agujero desgarrado
      const cx = s * 0.55, cy = s * 0.42;
      g.fillStyle = '#16141a'; g.beginPath();
      for (let a = 0; a < 6.3; a += 0.4) { const rr = s * (0.06 + r() * 0.05); g.lineTo(cx + Math.cos(a) * rr * 1.3, cy + Math.sin(a) * rr); }
      g.fill();
      g.strokeStyle = '#d8dce6'; g.lineWidth = 3; g.stroke();
    }
  });
}
function signTex() {
  return paintedTexture('vallaSign', 256, (g, s) => {
    g.fillStyle = '#d8202a'; g.fillRect(0, 0, s, s);
    g.strokeStyle = '#f4f0e6'; g.lineWidth = 10; g.strokeRect(10, 10, s - 20, s - 20);
    g.fillStyle = '#f4f0e6'; g.font = `900 ${s * 0.27}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('NO', s / 2, s * 0.33, s * 0.8); g.fillText('PASAR', s / 2, s * 0.64, s * 0.86);
    g.font = `bold ${s * 0.08}px Arial`; g.fillText('(ni zombis)', s / 2, s * 0.86);
    for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect((i * 53.7) % s, (i * 31.3) % s, 4, 3); }
  });
}
function teeTex() {
  return paintedTexture('vallaTee', 256, (g, s) => {
    g.fillStyle = '#1c1a22'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.2)'; g.fillRect((i * 97.1) % s, (i * 57.3) % s, 2, 2); }
    g.fillStyle = '#ffd23a'; g.font = `900 ${s * 0.08}px Arial Black`; g.textAlign = 'center';
    g.fillText('SEGURIDAD', s * 0.2, s * 0.5, s * 0.3);
    g.fillText('SEGURIDAD', s * 0.7, s * 0.5, s * 0.3);
  });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const mPanel = [0, 1, 2].map((k) => toon(0xffffff, { map: panelTex(k), rim: 0xffffff, rimStrength: 0.35, side: THREE.DoubleSide }));
  const mFrame = toon(0x8a94a6, { rim: 0xffffff, rimStrength: 0.6 });
  const mFrameD = toon(0x4a5262, { rim: 0xc8d8ff, rimStrength: 0.4 });
  const mSign = toon(0xffffff, { map: signTex(), rimStrength: 0.25, side: THREE.DoubleSide });
  const mWire = toon(0x2a2a30, { rimStrength: 0.2 });
  const mBeacon = glow(0xffa020, 2.6, { transparent: true, opacity: 0.9 });
  const mBeaconOff = toon(0x8a5a20, { rimStrength: 0.4 });
  const mBeam = glow(0xffb040, 1.6, { transparent: true, opacity: 0.35, additive: true, depthWrite: false });
  const mSkin = toon(PAL.skinDeep, { rim: 0xffe0c8, rimStrength: 0.3 });
  const mTee = toon(0xffffff, { map: teeTex(), rim: 0x9aa8ff, rimStrength: 0.45 });
  const mBrow = toon(0x16100c);
  const mLens = toon(0x1a1830, { rim: 0xff70d0, rimStrength: 0.9 });
  const mLensCrack = toon(0xffffff, { map: paintedTexture('lensCrack', 64, (g, s) => { g.fillStyle = '#1a1830'; g.fillRect(0, 0, s, s); g.strokeStyle = '#e8ecf4'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(s * 0.55, s * 0.45); g.lineTo(s * 0.55 + Math.cos(i * 1.1) * s * 0.6, s * 0.45 + Math.sin(i * 1.1) * s * 0.6); g.stroke(); } }), rim: 0xff70d0, rimStrength: 0.9 });
  const mGum = toon(0xff8ad0, { rim: 0xffffff, rimStrength: 0.6, transparent: true, opacity: 0.92 });
  const mSweat = toon(0x9fe0ff, { rim: 0xffffff, rimStrength: 0.8, emissive: 0x1a4a6a });
  const mSpark = glow(0xffe070, 3);

  const W = 0.8;
  // ---------- Estructura ----------
  const fence = grp(body);
  // placa base hacia +X (donde pisa el público) y patas
  mesh(fence, roundedBox(0.3, 0.025, W, 0.01, 2), mFrameD, [0.1, 0.012, 0]);
  const posts = [-1, 1].map((sz) => {
    const p = grp(fence, [-0.02, 0, sz * (W / 2 - 0.02)]);
    mesh(p, cyl(0.022, 0.024, 0.62, 12), mFrame, [0, 0.31, 0]);
    mesh(p, tube([[0, 0.05, 0], [0.12, 0.03, 0], [0.24, 0.02, 0]], 0.016, 8, 6), mFrame);
    return p;
  });
  const rail = grp(fence, [-0.02, 0.62, 0]);
  const railM = mesh(rail, cyl(0.026, 0.026, W, 14), mFrame, [0, 0, 0], [Math.PI / 2, 0, 0]);
  // chapa perforada (plano mirando a +X) con marco
  const panel = mesh(fence, new THREE.PlaneGeometry(W - 0.06, 0.46, 8, 4), mPanel[0], [0.005, 0.32, 0], [0, Math.PI / 2, 0]);
  panel.userData.noOutline = true;
  const panelPos = panel.geometry.attributes.position, panelBase = panelPos.array.slice();
  bake(fence, mFrameD, (g) => {
    for (const y of [0.09, 0.555]) mesh(g, roundedBox(0.03, 0.025, W - 0.04, 0.008, 1), null, [0, y, 0]);
    for (let i = 0; i < 3; i++) mesh(g, cyl(0.011, 0.011, 0.47, 6), null, [-0.075, 0.32, -0.2 + i * 0.2]);
  }, { outline: 0.005 });
  // baliza
  const beacon = grp(fence, [-0.02, 0.64, -(W / 2 - 0.02)]);
  mesh(beacon, cyl(0.03, 0.035, 0.025, 12), mFrameD, [0, 0.012, 0]);
  const dome = mesh(beacon, new THREE.SphereGeometry(0.03, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), mBeacon, [0, 0.025, 0], [0, 0, 0], [1, 1.4, 1]);
  const beam = mesh(beacon, new THREE.ConeGeometry(0.06, 0.25, 12, 1, true), mBeam, [0.13, 0.045, 0], [0, 0, Math.PI / 2]);
  beam.userData.noOutline = true;
  const beamPiv = grp(beacon, [0, 0.045, 0]); beamPiv.add(beam); beam.position.set(0.13, 0, 0);
  // cartel colgado (pivota en la punta del alambre izquierdo)
  const signP = grp(fence, [0.03, 0.52, 0.18]);
  const sign = grp(signP);
  mesh(sign, roundedBox(0.012, 0.17, 0.2, 0.006, 1), mWire, [-0.006, -0.1, -0.1]);
  mesh(sign, new THREE.PlaneGeometry(0.19, 0.16), mSign, [0.002, -0.1, -0.1], [0, Math.PI / 2, 0]).userData.noOutline = true;
  const wires = bake(sign, mWire, (g) => { mesh(g, tube([[0, 0.01, 0], [0, -0.02, -0.01]], 0.003, 4, 3), null); mesh(g, tube([[0, 0.01, -0.2], [0, -0.02, -0.19]], 0.003, 4, 3), null); }, { noOutline: true });

  // ---------- Patovica (detrás, -X) ----------
  const guard = grp(body, [-0.2, 0.0, -0.05]);
  const gTorso = grp(guard, [0, 0.42, 0]);
  mesh(gTorso, lathe([[0, -0.05], [0.14, -0.05], [0.17, 0.05], [0.17, 0.15], [0.13, 0.22], [0.06, 0.25], [0, 0.255]], 24), mTee, [0, 0, 0], [0, 0, 0], [0.9, 1, 1.25]);
  // brazos cruzados sobre el pasamanos
  const arms = grp(gTorso, [0.17, 0.16, 0]);
  bake(arms, mSkin, (g) => {
    mesh(g, capsule(0.048, 0.2, 6, 10), null, [0.02, 0.0, 0.02], [Math.PI / 2, 0.15, 0]);
    mesh(g, capsule(0.046, 0.2, 6, 10), null, [0.06, 0.04, -0.01], [Math.PI / 2, -0.2, 0]);
    for (const sz of [-1, 1]) mesh(g, sph(0.05, 12, 10), null, [0.04, 0.02, sz * 0.13], [0, 0, 0], [1, 0.9, 1.1]);
    for (const sz of [-1, 1]) mesh(g, capsule(0.05, 0.08, 6, 10), null, [-0.06, 0.0, sz * 0.19], [0, 0, 1.3]);
  }, { outline: 0.008 });
  const gHead = grp(gTorso, [0.02, 0.38, 0]);
  const R = 0.15;
  mesh(gHead, sph(R, 26, 20), mSkin, [0, 0, 0], [0, 0, 0], [1, 0.95, 1.02]);
  const F = buildFace(gHead, mSkin, { R, eyeSize: 0.05, eyeGap: 0.062, eyeY: 0.05, iris: 0x2a1a10, pupil: 0.8, lidMat: mSkin, lid: 0.4,
    browMat: mBrow, browY: 0.42, browX: 0.38, browLen: 0.05, browThick: 0.016, browTilt: -0.15, noseR: 0.034, noseY: -0.12, earR: 0.04, nostrils: false, mouth: 'smile', mouthY: -0.42, mouthW: 0.04, mouthX: 0.05 });
  // rapado con cresta corta
  bake(gHead, toon(0x1a120c, { rimStrength: 0.4 }), (g) => { mesh(g, new THREE.SphereGeometry(R * 1.02, 22, 10, 0, Math.PI * 2, 0, Math.PI * 0.32), null, [0, 0.0, 0]); for (let i = 0; i < 5; i++) mesh(g, new THREE.ConeGeometry(0.02, 0.05, 5), null, [0.06 - i * 0.04, R * 1.0 + 0.012 - Math.abs(i - 1.5) * 0.004, 0], [0, 0, 0.3 - i * 0.15]); }, { outline: 0.005 });
  const sh = shades(F, toon(0x101014), mLens, { eyeY: 0.06, gap: 0.064, size: 0.054, style: 'aviator', out: 0.03 });
  const lensMesh = sh.children[0];
  // auricular de radio
  mesh(gHead, tube([[0, -0.02, R * 0.98], [0.06, -0.06, R * 0.95], [0.1, -0.08, R * 0.75]], 0.005, 8, 4), mWire).userData.noOutline = true;
  // globo de chicle y sudor
  const gum = mesh(F.face, sph(0.04, 14, 10), mGum, [0, 0, 0]);
  F.place(gum, -0.1, -0.42, 0.03); gum.userData.outlineThickness = 0.004;
  const sweat = grp(gHead, [0.03, 0.06, R * 0.96]);
  mesh(sweat, sph(0.014, 10, 8), mSweat, [0, 0, 0], [0, 0, 0], [1, 1.3, 1]);
  mesh(sweat, new THREE.ConeGeometry(0.012, 0.022, 8), mSweat, [0, 0.022, 0]).userData.noOutline = true;
  // chispas (etapa 2, baliza rota)
  const sparks = bake(beacon, mSpark, (g) => { for (let i = 0; i < 5; i++) mesh(g, capsule(0.003, 0.03, 2, 4), null, [Math.cos(i * 1.3) * 0.03, 0.05, Math.sin(i * 1.3) * 0.03], [Math.cos(i) * 0.8, 0, Math.sin(i) * 0.8]); }, { noOutline: true });

  const muzzle = new THREE.Object3D(); muzzle.position.set(0.1, 0.5, 0); body.add(muzzle);

  finish(root);
  report(root, 'valla');

  // ---------- Daño ----------
  let stage = 0;
  function setDamageStage(n) {
    stage = Math.max(0, Math.min(2, n | 0));
    panel.material = mPanel[stage];
    // chapa combada
    for (let i = 0; i < panelPos.count; i++) {
      const x = panelBase[i * 3], y = panelBase[i * 3 + 1];
      const d = stage === 0 ? 0 : -Math.exp(-((x - 0.08) ** 2 + (y - 0.05) ** 2) / 0.02) * (stage === 1 ? 0.02 : 0.045);
      panelPos.setZ(i, d);
    }
    panelPos.needsUpdate = true; panel.geometry.computeVertexNormals();
    rail.rotation.set(0, 0, 0); rail.position.set(-0.02, 0.62, 0); railM.scale.set(1, 1, 1);
    posts[1].rotation.set(0, 0, 0);
    if (stage >= 1) { posts[1].rotation.set(0.08, 0, 0.05); }
    if (stage >= 2) { posts[1].rotation.set(0.1, 0, 0.07); rail.rotation.set(0.07, 0, 0.05); rail.position.y = 0.6; }
    dome.material = stage >= 2 ? mBeaconOff : mBeacon; beam.visible = stage < 2;
    beacon.rotation.z = stage >= 2 ? 0.5 : 0;
    gum.visible = stage < 2;
    lensMesh.material = stage >= 2 ? mLensCrack : mLens;
  }
  const q = qp('dmg'); setDamageStage(q ? +q : 0);

  // ---------- Animación ----------
  const st = actions({ shoot: 0.4, hurt: 0.3, place: 0.42 });
  return {
    root, muzzle, setDamageStage, play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.45 + SPIN, 0); body.scale.set(1, 1, 1);
      fence.position.set(0, 0, 0); fence.rotation.set(0, 0, 0);
      const fear = stage / 2;
      // --- idle: el patovica mastica al ritmo, mira a los lados; la baliza gira ---
      const chew = Math.abs(Math.sin(t * Math.PI * 2));
      guard.position.set(-0.2, -fear * 0.04 + Math.sin(t * 40) * fear * 0.003, -0.05);
      gTorso.rotation.set(0, 0, 0.18 + Math.sin(t * 1.2) * 0.02 - fear * 0.08);
      gHead.rotation.set(Math.sin(t * 0.7) * 0.05, -0.2 + Math.sin(t * 0.45) * 0.35 * (1 - fear * 0.5), -0.12 + chew * 0.03);
      const bub = ((t * 0.25) % 1);
      gum.scale.setScalar(stage < 2 ? (bub < 0.75 ? 0.35 + chew * 0.1 : 0.4 + (bub - 0.75) * 5) : 0);
      if (bub > 0.97) gum.scale.setScalar(0.2);
      beamPiv.rotation.y = t * 5; dome.scale.set(1, 1.4, 1);
      if (stage >= 2) { sparks.visible = Math.sin(t * 17) > 0.6; sparks.rotation.y = t * 9; } else sparks.visible = false;
      sweat.visible = stage >= 1;
      if (sweat.visible) { const u = (t * 0.9) % 1; sweat.position.set(0.03, 0.06 - u * 0.1, R * 0.96); sweat.scale.setScalar(u < 0.85 ? 1 : (1 - u) / 0.15); }
      sign.rotation.set(stage === 0 ? Math.sin(t * 1.3) * 0.03 : stage === 1 ? -0.35 + Math.sin(t * 2) * 0.05 : -1.2 + Math.sin(t * 2.2) * 0.08, 0, 0);
      let blink = blinkAt(t, seed), browUp = fear * 0.02;
      // --- empujón ---
      const s = st.get('shoot');
      if (s != null) {
        guard.position.x += kf(s, [[0, 0], [0.08, -0.03], [0.15, 0.08], [0.4, 0]]);
        fence.position.x += kf(s, [[0, 0], [0.12, 0], [0.17, 0.03], [0.4, 0]]);
        gTorso.rotation.z -= kf(s, [[0, 0], [0.08, -0.1], [0.15, 0.25], [0.4, 0]]);
        browUp -= kf(s, [[0, 0], [0.15, 0.02], [0.4, 0]]);
      }
      const h = st.get('hurt');
      if (h != null) {
        fence.position.z += wobble(h, 55, 9) * 0.02; fence.rotation.x = wobble(h, 40, 8) * 0.04;
        sign.rotation.x += wobble(h, 30, 6) * 0.4;
        guard.position.y -= kf(h, [[0, 0], [0.05, 0.04], [0.25, 0.04], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]]));
      }
      placePose(body, st.get('place'));
      setLid(F, 0, Math.max(0.2 - fear * 0.2, blink)); setLid(F, 1, Math.max(0.2 - fear * 0.2, blink));
      F.brows.forEach((b) => { b.position.y = b.userData.baseY + browUp; b.rotation.z = b.userData.baseRoll + fear * 0.3; });
      F.mouth.scale.set(1, 1 - fear * 1.6, 1);
    },
  };
}

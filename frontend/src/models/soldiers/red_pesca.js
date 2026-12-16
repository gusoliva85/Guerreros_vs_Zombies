// "Red de Pesca Táctica" — red de pesca camuflada que espera semihundida: un aro de corchos naranjas y
// blancos sobre la superficie, la malla extendida entre ellos, plomos colgando y una boya grande con ojos
// que vigila con disimulo (y un banderín de "PESCA"). Disparo: la boya grita "¡ahora!", los corchos se
// juntan al centro, la red se cierra como una bolsa y se hunde arrastrando todo hacia abajo (glu, glu).
import {
  THREE, toon, glow, roundedBox, capsule, paintedTexture, PAL,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, buildFace,
} from './_comun.js';
import { openMouth, report, bake } from './_comun2.js';
import { NAV, waterMats, foamRing, ropeTex, dropGeo } from './_naval.js';

function netTex() {
  return paintedTexture('redNet', 256, (g, s) => {
    g.clearRect(0, 0, s, s);
    g.strokeStyle = '#4a5a3a'; g.lineWidth = 5; g.lineCap = 'round';
    const n = 10;
    for (let i = -n; i <= n * 2; i++) {
      g.beginPath(); g.moveTo(i * s / n, 0); g.lineTo(i * s / n + s, s); g.stroke();
      g.beginPath(); g.moveTo(i * s / n, 0); g.lineTo(i * s / n - s, s); g.stroke();
    }
    g.fillStyle = '#3a4a2a';
    for (let x = 0; x < n * 2; x++) for (let y = 0; y < n * 2; y++) if ((x + y) % 2 === 0) { g.beginPath(); g.arc(x * s / (n * 2), y * s / (n * 2), 3.2, 0, 7); g.fill(); }
  }, { repeat: true });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const rig = grp(body);

  // ---------- Materiales ----------
  const net = netTex(); const netR = net.clone(); netR.wrapS = netR.wrapT = THREE.RepeatWrapping; netR.repeat.set(3, 3); netR.needsUpdate = true;
  const mNet = toon(0xffffff, { map: netR, side: THREE.DoubleSide, rimStrength: 0.1 });
  mNet.alphaTest = 0.4;
  const mCorkO = toon(0xff7a1a, { rim: 0xffe0b0, rimStrength: 0.3 }); const mCorkW = toon(0xd4d0c6, { rimStrength: 0.05 });
  const mRope = toon(0xffffff, { map: rep(ropeTex(), 24, 1) });
  const mLead = toon(0x6a7078, { rim: 0xd0e0ff, rimStrength: 0.45 });
  const buoyTex = paintedTexture('redBuoy', 128, (g, s) => { g.fillStyle = '#e0302a'; g.fillRect(0, 0, s, s); g.fillStyle = '#f2efe6'; g.fillRect(0, s * 0.62, s, s * 0.14); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 160; i++) g.fillRect((i * 37.3) % s, (i * 71.1) % s, 2, 2); });
  const mBuoy = toon(0xffffff, { map: buoyTex, rim: 0xffd0c0, rimStrength: 0.3 });
  const mPole = toon(0x3a3a40); const mFlag = toon(0xffffff, { side: THREE.DoubleSide, map: paintedTexture('redFlag', 64, (g, s) => { g.fillStyle = '#f2c020'; g.fillRect(0, 0, s, s); g.fillStyle = '#1a1220'; g.font = `bold ${s * 0.3}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PESCA', s / 2, s / 2, s * 0.9); }) });
  const mBrow = toon(0x2a1a14);
  const W = waterMats(); W.foam.opacity = 0.55;

  // ---------- Aro de corchos + malla ----------
  const RR = 0.33;
  const floatRing = grp(rig, [0, 0.07, 0]);
  mesh(floatRing, torus(RR, 0.012, 6, 40), mRope, [0, 0, 0], [Math.PI / 2, 0, 0]).userData.outlineThickness = 0.004;
  const corks = [];
  const nC = 10;
  for (let i = 0; i < nC; i++) {
    const a = i / nC * Math.PI * 2;
    const c = grp(floatRing, [Math.cos(a) * RR, 0, Math.sin(a) * RR], [0, -a, 0]);
    corks.push({ c, a });
  }
  // corchos fusionados por color (2 mallas) en un grupo que se anima por "cierre"
  const corkO = bake(floatRing, mCorkO, (g) => { corks.forEach(({ a }, i) => { if (i % 2 === 0) mesh(g, capsule(0.035, 0.05, 6, 12), mCorkO, [Math.cos(a) * RR, 0, Math.sin(a) * RR], [Math.PI / 2, -a, 0]); }); }, { outline: 0.008 });
  const corkW = bake(floatRing, mCorkW, (g) => { corks.forEach(({ a }, i) => { if (i % 2 === 1) mesh(g, capsule(0.035, 0.05, 6, 12), mCorkW, [Math.cos(a) * RR, 0, Math.sin(a) * RR], [Math.PI / 2, -a, 0]); }); }, { outline: 0.008 });
  // malla: hoja extendida en la superficie + bolsa sumergida
  const sheet = mesh(floatRing, new THREE.CircleGeometry(RR, 32), mNet, [0, -0.005, 0], [-Math.PI / 2, 0, 0]); sheet.userData.noOutline = true;
  const bag = mesh(floatRing, lathe([[0.02, -0.26], [0.16, -0.22], [0.27, -0.12], [RR, 0]], 24), mNet, [0, 0, 0]); bag.userData.noOutline = true;
  // plomos colgando del borde
  const leads = bake(floatRing, mLead, (g) => { for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * Math.PI * 2; mesh(g, capsule(0.016, 0.025, 4, 8), mLead, [Math.cos(a) * (RR - 0.02), -0.09, Math.sin(a) * (RR - 0.02)]); mesh(g, cyl(0.002, 0.002, 0.07, 3), mLead, [Math.cos(a) * (RR - 0.01), -0.045, Math.sin(a) * (RR - 0.01)]); } }, { outline: 0.004 });
  const foam = foamRing(rig, W.foam, RR + 0.07, 0.025, [0, 0.045, 0]);

  // ---------- Boya vigía con ojos ----------
  const buoy = grp(rig, [-0.18, 0.07, -0.16]);
  const bb = grp(buoy);
  mesh(bb, sph(0.11, 22, 16), mBuoy, [0, 0.07, 0], [0, 0, 0], [1, 1.1, 1]);
  const F = buildFace(bb, mBuoy, { R: 0.11, eyeSize: 0.04, eyeGap: 0.045, eyeY: 0.25, iris: 0x1a1220, pupil: 0.85, browMat: mBrow, browY: 0.62, browX: 0.4, browLen: 0.035, browThick: 0.01, browTilt: 0.2, noseR: 0, ears: false, mouth: null, white: 0xd8dce2 });
  F.face.position.y = 0.07;
  const mouth = openMouth(F, { y: -0.12, w: 0.035, h: 0.022, bottomTeeth: false, open: 0.2 });
  mesh(bb, cyl(0.006, 0.006, 0.2, 6), mPole, [-0.02, 0.26, 0]);
  const flag = mesh(bb, new THREE.PlaneGeometry(0.1, 0.06, 4, 1), mFlag, [0.03, 0.32, 0]); flag.userData.noOutline = true;
  const flagPos = flag.geometry.attributes.position; const flagBase = flagPos.array.slice();
  const drips = [];
  for (let i = 0; i < 3; i++) { const d = mesh(rig, dropGeo(), W.drop, [0, 0, 0], [0, 0, 0], 0.035); d.userData.noOutline = true; d.visible = false; drips.push(d); }

  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.1, 0); rig.add(muzzle);

  finish(root);
  report(root, 'red_pesca');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.7, hurt: 0.3, place: 0.42 });
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.35, 0); body.scale.set(1, 1, 1);
      rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0);
      // --- idle: flota mecida; la boya espía a un lado y a otro, silba disimulando ---
      floatRing.position.y = 0.07 + Math.sin(t * 2) * 0.008;
      floatRing.rotation.set(Math.sin(t * 1.4) * 0.03, t * 0.08, Math.sin(t * 1.1) * 0.03);
      floatRing.scale.set(1, 1, 1);
      bag.scale.set(1, 1, 1); sheet.scale.set(1, 1, 1); sheet.visible = true;
      buoy.position.set(-0.18, 0.07 + Math.sin(t * 2 + 1) * 0.015, -0.16); buoy.scale.set(1, 1, 1);
      const look = Math.sin(t * 0.8);
      bb.rotation.set(Math.sin(t * 1.6) * 0.08, 0.5 + look * 0.5, Math.sin(t * 1.3) * 0.08);
      let blink = blinkAt(t, seed), mo = 0.25, mw = 0.6, eyeS = 1;
      F.brows.forEach((b) => { b.rotation.z = b.userData.baseRoll; b.position.y = b.userData.baseY; });
      const s = st.get('shoot');
      drips.forEach((d) => (d.visible = false));
      if (s != null) {
        // 0–0.12 la boya avisa; 0.12–0.4 se cierra; 0.4–0.7 se hunde
        const close = kf(s, [[0, 0], [0.12, 0], [0.38, 1], [0.7, 1]]);
        const sink = kf(s, [[0, 0], [0.35, 0], [0.7, 1]]);
        floatRing.scale.set(1 - close * 0.7, 1 + close * 0.5, 1 - close * 0.7);
        floatRing.position.y += close * 0.08 - sink * 0.35;
        bag.scale.set(1, 1 + close * 1.4, 1);
        sheet.visible = close < 0.5;
        buoy.position.y += kf(s, [[0, 0], [0.08, 0.1], [0.16, 0.05], [0.4, 0.05], [0.7, -0.3]]);
        buoy.scale.setScalar(kf(s, [[0, 1], [0.08, 1.15], [0.2, 1], [0.55, 1], [0.7, 0.5]]));
        bb.rotation.y = 0.1;
        eyeS = kf(s, [[0, 1], [0.06, 1.45], [0.4, 1.3], [0.7, 1]]);
        mo = kf(s, [[0, 0.25], [0.06, 1.2], [0.3, 1.0], [0.7, 0.6]]); mw = 1.2; blink = 0;
        drips.forEach((d, i) => { const u = ((s - 0.2) * 3 + i / 3) % 1; d.visible = s > 0.2; d.position.set(Math.cos(i * 2.1) * 0.15 * (1 - close * 0.6), 0.2 + Math.sin(u * Math.PI) * 0.15, Math.sin(i * 2.1) * 0.15 * (1 - close * 0.6)); d.scale.setScalar(0.03 * (1 - u * 0.5)); });
      }
      foam.scale.setScalar(1 + Math.sin(t * 2.4) * 0.04 + (s != null ? kf(s, [[0, 0], [0.4, 0.1], [0.7, 0.2]]) : 0));
      const h = st.get('hurt');
      if (h != null) {
        rig.position.x += wobble(h, 50, 9) * 0.02;
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]]));
        mo = 0.7;
      }
      placePose(body, st.get('place'));
      for (let i = 0; i < flagPos.count; i++) { const x = flagBase[i * 3]; flagPos.setZ(i, Math.sin(t * 9 + x * 50) * 0.01 * (x + 0.05) * 10); }
      flagPos.needsUpdate = true;
      F.blink(blink);
      F.eyes.scale.setScalar(eyeS);
      mouth.set(mo, mw);
    },
  };
}

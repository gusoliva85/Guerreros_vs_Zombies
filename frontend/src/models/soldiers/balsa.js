// "Balsa de Desembarco" — balsa inflable militar gris oliva: flotador perimetral con la proa levantada,
// cabo de agarre en festones con anillas, piso de tablas, válvulas, un parche (¡flota de milagro!),
// remo atado a un costado, achicador y banderín. NO es un soldado: otro se para encima (el motor lo sube
// a y=0.1 ⇒ la cubierta está a ~0.09 y deja libre el centro). Acciones: idle (se mece), place, hurt.
import {
  THREE, toon, glow, roundedBox, capsule, paintedTexture, PAL,
  mesh, grp, sph, cyl, tube, torus, rep,
  kf, wobble, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { report, bake } from './_comun2.js';
import { NAV, rubberTex, ropeTex, waterMats, foamRing, boatWoodTex } from './_naval.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const raft = grp(body);

  // ---------- Materiales ----------
  const mRubber = toon(0xffffff, {
    map: rep(rubberTex('balsa', '#6a7458', { seams: [0.1, 0.35, 0.6, 0.85], text: 'B-06', textU: [0.22, 0.72], textSize: 0.07, patch: [[0.47, 0.5, '#8a5a3a']] }), 1, 1),
    rim: 0xe8f0d0, rimStrength: 0.3,
  });
  const mRubberD = toon(0x454c3c, { rimStrength: 0.15 });
  const mFloor = toon(0xffffff, { map: boatWoodTex('balsaFloor', '#8a6a44', { planks: 7 }) });
  const mRope = toon(0xffffff, { map: rep(ropeTex(), 30, 1) });
  const mRing = toon(0x9aa4b0, { rim: 0xffffff, rimStrength: 0.5 });
  const mValve = toon(0xe0c030, { rimStrength: 0.4 });
  const mPaddle = toon(0x3a4030); const mPaddleB = toon(0xd8a020);
  const mBucket = toon(0xd85a2a); const mFlag = toon(0xffffff, { side: THREE.DoubleSide, map: paintedTexture('balsaFlag', 64, (g, s) => { g.fillStyle = '#4a5a2a'; g.fillRect(0, 0, s, s); g.fillStyle = '#f2c23a'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 9 : 20; g.lineTo(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r); } g.fill(); }) });
  const W = waterMats(); W.foam.opacity = 0.5;

  // ---------- Flotador perimetral (tubo cerrado con proa levantada) ----------
  const A = 0.4, B = 0.345, TR = 0.075;
  const path = (k = 0, n = 40, yOff = 0) => {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const u = i / n * Math.PI * 2, c = Math.cos(u), s = Math.sin(u);
      const x = Math.sign(c) * Math.pow(Math.abs(c), 0.45) * (A + k), z = Math.sign(s) * Math.pow(Math.abs(s), 0.45) * (B + k);
      pts.push(new THREE.Vector3(x, TR + yOff + Math.max(0, x - 0.18) * 0.35, z));
    }
    return pts;
  };
  const tubeGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path(), true), 80, TR, 14, true);
  mesh(raft, tubeGeo, mRubber);
  // costura/banda de refuerzo inferior (más oscura)
  mesh(raft, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path(0.004, 40, -0.03), true), 80, TR * 0.8, 10, true), mRubberD, [0, 0, 0], [0, 0, 0], [1, 1, 1]).userData.noOutline = true;
  // piso de tablas (cubierta a ~0.09)
  mesh(raft, roundedBox(0.72, 0.03, 0.6, 0.06, 2), mFloor, [0, 0.07, 0]);
  // cabo de agarre en festones + anillas
  const ropePts = [];
  const nR = 12;
  for (let i = 0; i <= nR * 6; i++) {
    const u = i / (nR * 6) * Math.PI * 2, c = Math.cos(u), s = Math.sin(u);
    const k = 0.5 - 0.5 * Math.cos((i % 6) / 6 * Math.PI * 2);
    const x = Math.sign(c) * Math.pow(Math.abs(c), 0.45) * (A + TR * 0.95), z = Math.sign(s) * Math.pow(Math.abs(s), 0.45) * (B + TR * 0.95);
    ropePts.push([x, TR + 0.02 - k * 0.045 + Math.max(0, x - 0.18) * 0.35, z]);
  }
  mesh(raft, tube(ropePts, 0.006, 220, 5, true), mRope).userData.outlineThickness = 0.004;
  bake(raft, mRing, (g) => {
    for (let i = 0; i < nR; i++) {
      const u = i / nR * Math.PI * 2, c = Math.cos(u), s = Math.sin(u);
      const x = Math.sign(c) * Math.pow(Math.abs(c), 0.45) * (A + TR * 0.92), z = Math.sign(s) * Math.pow(Math.abs(s), 0.45) * (B + TR * 0.92);
      mesh(g, torus(0.012, 0.004, 4, 10), mRing, [x, TR + 0.02 + Math.max(0, x - 0.18) * 0.35, z], [0, -u, 0]);
    }
  }, { outline: 0.003 });
  // válvulas
  bake(raft, mValve, (g) => { for (const [x, z] of [[-0.3, 0.33], [0.1, -0.35]]) { mesh(g, cyl(0.02, 0.022, 0.025, 10), mValve, [x, TR * 2 + 0.005, z]); mesh(g, cyl(0.012, 0.012, 0.012, 8), mValve, [x, TR * 2 + 0.022, z]); } }, { outline: 0.004 });
  // remo atado al costado de cámara
  const paddle = grp(raft, [0.02, TR * 2 + 0.02, B - 0.01], [0, 0, 0.05]);
  mesh(paddle, cyl(0.011, 0.011, 0.52, 8), mPaddle, [0, 0, 0], [0, 0, Math.PI / 2]);
  mesh(paddle, roundedBox(0.16, 0.012, 0.07, 0.03, 2), mPaddleB, [0.31, 0, 0]);
  mesh(paddle, roundedBox(0.05, 0.022, 0.03, 0.01, 1), mPaddle, [-0.27, 0, 0]);
  bake(paddle, mRope, (g) => { for (const x of [-0.12, 0.12]) mesh(g, torus(0.017, 0.005, 4, 10), mRope, [x, 0, 0], [0, Math.PI / 2, 0]); }, { outline: 0.003 });
  // achicador (cubo) en la popa y banderín
  const bucket = grp(raft, [-0.33, 0.085, -0.22], [0.15, 0.3, 0.2]);
  mesh(bucket, cyl(0.04, 0.03, 0.06, 12, true), mBucket, [0, 0.03, 0]);
  mesh(bucket, torus(0.03, 0.004, 4, 12, Math.PI), mRing, [0, 0.06, 0]).userData.noOutline = true;
  const pole = grp(raft, [-A - 0.01, TR * 2, -0.12]);
  mesh(pole, cyl(0.006, 0.006, 0.24, 6), mPaddle, [0, 0.12, 0]);
  const flag = mesh(pole, new THREE.PlaneGeometry(0.1, 0.065, 5, 1), mFlag, [-0.05, 0.2, 0]); flag.userData.noOutline = true;
  const flagPos = flag.geometry.attributes.position; const flagBase = flagPos.array.slice();
  const foam = foamRing(body, W.foam, 0.56, 0.025, [0, 0.035, 0]); foam.scale.set(1, 0.88, 1);

  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.1, 0); raft.add(muzzle);

  finish(root);
  report(root, 'balsa');

  // ---------- Animación ----------
  const st = actions({ hurt: 0.3, place: 0.42, shoot: 0.3 });
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.35, 0); body.scale.set(1, 1, 1);
      // --- idle: se mece suave (poca amplitud: lleva a alguien encima) y respira el inflado ---
      raft.rotation.set(Math.sin(t * 1.5) * 0.025, 0, Math.sin(t * 1.15 + 0.7) * 0.02);
      raft.position.y = Math.sin(t * 1.9) * 0.004;
      const inf = 1 + Math.sin(t * 2.3) * 0.006;
      raft.scale.set(inf, 1, inf);
      foam.scale.set(1 + Math.sin(t * 1.9) * 0.03, 0.88 + Math.sin(t * 1.9) * 0.03, 1);
      pole.rotation.set(0, 0, Math.sin(t * 1.5) * 0.06);
      paddle.rotation.set(0, 0, 0.05 + Math.sin(t * 2.1) * 0.01);
      const h = st.get('hurt');
      if (h != null) {
        raft.rotation.z += wobble(h, 40, 8) * 0.06;
        const sq = 1 + wobble(h, 50, 10) * 0.05;
        raft.scale.set(inf * sq, 2 - sq, inf * sq);
      }
      placePose(body, st.get('place'));
      for (let i = 0; i < flagPos.count; i++) { const x = flagBase[i * 3]; flagPos.setZ(i, Math.sin(t * 8 + x * 45) * 0.012 * (0.05 - x) * 10); }
      flagPos.needsUpdate = true;
    },
  };
}

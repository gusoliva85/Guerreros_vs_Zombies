// "Lanza-Ají Picante" — cocinero de trinchera acalorado en pleno Ártico: ushanka con la copa roja, la
// cara colorada y sudando, vapor saliendo de la cabeza y, de vez en cuando, una llamarada por la boca
// (se comió uno). Lleva al costado una canasta de mimbre llena de ajíes y revolea uno en llamas como una
// honda. `shoot` = carga atrás, lo revolea por encima en arco y lo suelta a los 0.18 s desde `muzzle`.
import {
  THREE, toon, glow, roundedBox, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, lumpy,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { SPIN, report } from './_comun2.js';
import { flames, puffs } from './_comun3.js';
import { arcMats, arctic, arcArm, snowPatch, bake, handBaked } from './_artico.js';

let _chili = null;
/** Ají curvado (lathe doblado), base en y=0 (tallo) y punta hacia -Y. Cacheado. */
function chiliGeo() {
  if (_chili) return _chili;
  const g = lathe([[0, -0.15], [0.009, -0.14], [0.02, -0.11], [0.028, -0.07], [0.03, -0.03], [0.022, -0.006], [0, 0]], 12);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + y * y * 2.2); }
  g.computeVertexNormals();
  _chili = g;
  return g;
}
function wickerTex() {
  return paintedTexture('arcWicker', 128, (g, s) => {
    g.fillStyle = '#b8863e'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      g.fillStyle = (x + y) % 2 ? 'rgba(90,50,20,0.45)' : 'rgba(255,220,150,0.25)';
      g.beginPath(); g.ellipse(x * s / 8 + s / 16, y * s / 8 + s / 16, s / 16, s / 28, 0, 0, 7); g.fill();
    }
    g.strokeStyle = 'rgba(70,40,15,0.6)'; g.lineWidth = 2; for (let x = 0; x <= 8; x++) { g.beginPath(); g.moveTo(x * s / 8, 0); g.lineTo(x * s / 8, s); g.stroke(); }
  }, { repeat: true });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const M = arcMats('pimentero', { seed: 17, name: 'PICANTE', mitt: '#f0a020', mittStripe: '#c8322e', scarfA: '#2f7a4a', scarfB: '#f0a020', skin: 0xf2b08a, brow: 0x2a1a14 });
  const mChili = toon(0xe02818, { rim: 0xffb0a0, rimStrength: 0.6, emissive: 0x3a0000 });
  const mStem = toon(0x4a9a2a);
  const mWicker = toon(0xffffff, { map: wickerTex() });
  const mSweat = toon(0xbfe8ff, { rim: 0xffffff, rimStrength: 0.8 });

  // ---------- Cuerpo ----------
  const A = arctic(body, M, {
    seed, hat: 'ushanka', girth: 1.06,
    hatOpts: { furMat: M.furB, crown: toon(0xc8322e, { rimStrength: 0.35 }), r: [0, 0, 0.2] },
    face: { iris: 0x3a2214, browTilt: -0.25, browThick: 0.02, blushSize: 1.6, eyeY: -0.03 },
    mouth: { y: -0.44, w: 0.065, h: 0.045, open: 1, bottomTeeth: true },
  });
  const { torso, chest, head, F, mouth } = A;
  // cara colorada de calor (capa de rubor extra)
  // gotas de sudor
  const sweat = grp(head, [0.06, 0.08, 0.17]);
  mesh(sweat, sph(0.016, 10, 8), mSweat, [0, 0, 0], [0, 0, 0], [0.8, 1.2, 0.8]).userData.outlineThickness = 0.004;
  const headSteam = puffs(head, [-0.04, A.R * 1.25, 0], 2, { r: 0.035, up: 0.16, speed: 0.7, alpha: 0.5 });
  const mouthFire = flames(F.face, [0, 0, 0], { n: 2, r: 0.015, h: 0.12, w: 0.05, seed: 2, cores: 1 });
  F.place(mouthFire.g, 0, -0.44, 0.02); mouthFire.g.rotation.x += Math.PI / 2;
  snowPatch(body, M, 0.3, [0.02, 0, 0], 9);

  // ---------- Canasta de ajíes (cadera izquierda, lado lejano) ----------
  const basket = grp(torso, [-0.06, 0.0, 0.2], [-0.15, 0, 0]);
  mesh(basket, lathe([[0, 0], [0.07, 0], [0.085, 0.04], [0.09, 0.1], [0.095, 0.105], [0.085, 0.1], [0.08, 0.04], [0.0, 0.01]], 18), mWicker);
  mesh(basket, torus(0.09, 0.008, 6, 22, Math.PI), mWicker, [0, 0.1, 0], [0, Math.PI / 2, 0]);
  bake(basket, mChili, (t) => { for (let i = 0; i < 6; i++) { const a = i * 1.05; mesh(t, chiliGeo(), mChili, [Math.cos(a) * 0.04, 0.11 + (i % 2) * 0.02, Math.sin(a) * 0.04], [Math.cos(a) * 1.2 + 0.4, a, Math.sin(a) * 1.2]); } }, { outline: 0.005 });
  mesh(torso, tube([[0.1, 0.24, 0.12], [0.15, 0.14, 0.0], [0.08, 0.06, -0.16]], 0.012, 14, 5), M.web);
  // ristra de ajíes cruzada (bandolera picante)
  bake(chest, mChili, (t) => { for (let i = 0; i < 5; i++) { const u = i / 4; mesh(t, chiliGeo(), mChili, [0.15 - u * 0.02, 0.22 - u * 0.13, 0.11 - u * 0.2], [0, 0, 0.6 + u * 0.4], 0.5); } }, { outline: 0.004 });

  // ---------- Mano con ají en llamas ----------
  const handR = handBaked(body, M.mitt, 0.05, 1, [0, 0, 0], { mitt: true });
  const chili = grp(handR, [0.01, 0.03, 0]);
  mesh(chili, chiliGeo(), mChili, [0, 0, 0], [Math.PI, 0, 0], 1.5);
  mesh(chili, cyl(0.006, 0.01, 0.04, 6), mStem, [0, -0.015, 0]);
  const fireTip = flames(chili, [0, 0.22, 0], { n: 2, r: 0.02, h: 0.14, w: 0.07, seed: 3, cores: 1 });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.12, 0); chili.add(muzzle);
  const handL = handBaked(torso, M.mitt, 0.05, -1, [0.08, 0.09, -0.17], { mitt: true });
  const armR = arcArm(body, A.shR, handR, M, { r: 0.037 });
  const armL = arcArm(body, A.shL, handL, M, { r: 0.037 });

  finish(root);
  report(root, 'pimentero');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.6, hurt: 0.3, place: 0.42 });
  const C = new THREE.Vector3();
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.3 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: revolea el ají en círculos, se balancea acalorado, suda y humea ---
      const sw = t * 5.5;
      torso.rotation.set(Math.sin(sw) * 0.03, 0, -0.03 + Math.cos(sw) * 0.025);
      head.rotation.set(Math.sin(t * 1.5) * 0.06, -0.2, 0.05 + Math.sin(sw) * 0.03);
      C.set(0.08 + Math.cos(sw) * 0.08, 0.62 + Math.sin(sw) * 0.08, 0.24);
      let chiliRot = sw + Math.PI, chiliVis = 1, fireK = 1, mo = 0.75 + Math.sin(t * 3) * 0.1, mw = 1, blink = blinkAt(t, seed);
      // llamarada por la boca de vez en cuando
      const burp = (t % 5.2) / 5.2;
      let mouthFireK = burp > 0.85 ? Math.sin((burp - 0.85) / 0.15 * Math.PI) * 1.2 : 0;
      if (mouthFireK > 0) { mo = 1.2; blink = Math.max(blink, 0.7); }
      const sv = (t * 0.9) % 1; sweat.position.set(0.06, 0.08 - sv * 0.14, 0.17); sweat.scale.setScalar(sv < 0.85 ? 1 : (1 - sv) / 0.15);

      const s = st.get('shoot');
      if (s != null) {
        // carga atrás → revoleo por arriba → suelta (0.18) → saca otro ají de la canasta
        const back = kf(s, [[0, 0], [0.12, 1], [0.16, 0.6], [0.2, -0.6], [0.3, -0.8], [0.45, 0.3], [0.6, 0]]);
        C.set(0.05 - back * 0.2, 0.62 + kf(s, [[0, 0], [0.12, 0.12], [0.17, 0.25], [0.24, 0.05], [0.32, -0.12], [0.45, -0.2], [0.6, 0]]), 0.24 - kf(s, [[0, 0], [0.32, 0], [0.42, 0.25], [0.6, 0]]));
        chiliRot = kf(s, [[0, Math.PI], [0.12, Math.PI + 1.2], [0.2, Math.PI - 1.5], [0.6, Math.PI]]);
        chiliVis = s < 0.18 ? 1 : kf(s, [[0.18, 0], [0.42, 0], [0.52, 1]]);
        torso.rotation.z += kf(s, [[0, 0], [0.12, 0.2], [0.2, -0.25], [0.34, -0.15], [0.6, 0]]);
        body.position.x += kf(s, [[0, 0], [0.12, -0.03], [0.22, 0.04], [0.6, 0]]);
        const sq = kf(s, [[0, 1], [0.12, 0.92], [0.2, 1.1], [0.32, 0.97], [0.6, 1]]); body.scale.set(2 - sq, sq, 2 - sq);
        head.rotation.z += kf(s, [[0, 0], [0.12, 0.12], [0.22, -0.15], [0.6, 0]]);
        fireK = s < 0.18 ? 1 + s * 6 : 1;
        mo = kf(s, [[0, 0.8], [0.12, 0.5], [0.2, 1.5], [0.4, 1.2], [0.6, 0.8]]); mw = 1.2;
      }
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.15], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]])); mo = 1.4; mw = 1.3;
        mouthFireK = 1;
      }
      placePose(body, st.get('place'));
      handR.position.copy(C);
      handR.rotation.set(0, 0, chiliRot);
      chili.scale.setScalar(Math.max(0.001, chiliVis)); chili.visible = chiliVis > 0.01;
      fireTip.update(t, fireK * chiliVis);
      mouthFire.update(t, mouthFireK);
      headSteam.update(t, 1);
      A.idle(t, 0.6, 1);
      F.blink(blink);
      mouth.set(mo, mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

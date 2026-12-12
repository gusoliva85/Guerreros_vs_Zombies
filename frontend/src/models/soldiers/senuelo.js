// "Señuelo de Cartón" — recorte de cartón de un soldado sacando músculo, pintado a mano (con cinta
// adhesiva, esquinas dobladas y ojos saltones de plástico), clavado a un trípode de madera. Del trípode
// cuelga un parlante que grita "¡ACÁ!" con ondas de sonido. 'shoot' = sacudida (el cartón se tambalea).
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, rivets,
} from './_comun.js';
import { bake, woodTex, metalTex, SPIN, report } from './_comun2.js';

// Silueta del recorte (en el plano XY del Shape; luego se orienta hacia +X)
function cutoutShape() {
  const s = new THREE.Shape();
  const P = [
    [-0.06, 0.0], [-0.05, 0.2], [-0.11, 0.22], [-0.14, 0.36], [-0.25, 0.42], [-0.29, 0.53], [-0.24, 0.6],
    [-0.19, 0.55], [-0.15, 0.47], [-0.12, 0.6], [-0.12, 0.64], [-0.17, 0.72], [-0.18, 0.84], [-0.15, 0.92],
    [-0.06, 0.97], [0.06, 0.97], [0.16, 0.92], [0.19, 0.84], [0.18, 0.72], [0.13, 0.64], [0.13, 0.6], [0.16, 0.47],
    [0.2, 0.55], [0.25, 0.6], [0.3, 0.53], [0.26, 0.42], [0.15, 0.36], [0.12, 0.22], [0.06, 0.2], [0.07, 0.0],
  ];
  s.moveTo(P[0][0], P[0][1]);
  for (let i = 1; i < P.length; i++) { const [x, y] = P[i], [px, py] = P[i - 1]; s.quadraticCurveTo(px + (x - px) * 0.5 + (i % 2 ? 0.006 : -0.006), py + (y - py) * 0.5, x, y); }
  s.closePath();
  return s;
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  // Pintura del recorte: soldado sacando bíceps, pintado con trazo grueso (coordenadas de la Shape → UV)
  const W0 = -0.3, W1 = 0.31, H1 = 0.98;
  const paint = paintedTexture('senueloFront', 512, (g, s) => {
    const X = (x) => ((x - W0) / (W1 - W0)) * s, Y = (y) => (1 - y / H1) * s;
    g.fillStyle = '#c89a5a'; g.fillRect(0, 0, s, s);
    g.lineJoin = 'round'; g.lineCap = 'round';
    const blob = (pts, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.closePath(); g.fill(); g.strokeStyle = '#2a1a10'; g.lineWidth = 6; g.stroke(); };
    // piernas / pantalón
    blob([[-0.06, 0.0], [-0.05, 0.22], [0.06, 0.22], [0.07, 0.0]], '#4e5a2a');
    // torso camuflado
    blob([[-0.12, 0.22], [-0.14, 0.37], [-0.13, 0.62], [0.14, 0.62], [0.15, 0.37], [0.12, 0.22]], '#6f7d38');
    g.fillStyle = '#4a5424'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(X(-0.1 + (i % 3) * 0.1), Y(0.28 + Math.floor(i / 3) * 0.11), 16, 9, i, 0, 7); g.fill(); }
    g.fillStyle = '#8a6a3a'; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(X(-0.05 + (i % 2) * 0.1), Y(0.33 + i * 0.06), 11, 6, -i, 0, 7); g.fill(); }
    // brazos sacando músculo
    for (const sx of [-1, 1]) {
      blob([[sx * 0.13, 0.58], [sx * 0.15, 0.46], [sx * 0.26, 0.43], [sx * 0.29, 0.53], [sx * 0.24, 0.59], [sx * 0.2, 0.54], [sx * 0.17, 0.5], [sx * 0.15, 0.58]], '#6f7d38');
      g.fillStyle = '#e8b890'; g.strokeStyle = '#2a1a10'; g.lineWidth = 6; g.beginPath(); g.arc(X(sx * 0.255), Y(0.575), s * 0.045, 0, 7); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(X(sx * 0.2), Y(0.52), s * 0.05, s * 0.035, 0, 0, 7); g.fillStyle = '#7f8e42'; g.fill(); g.stroke();
    }
    // cinturón y hebilla
    g.fillStyle = '#3a2a18'; g.fillRect(X(-0.125), Y(0.25), X(0.125) - X(-0.125), 16);
    g.fillStyle = '#e8c040'; g.fillRect(X(-0.02), Y(0.255), 20, 20);
    // cara
    g.fillStyle = '#e8b890'; g.beginPath(); g.ellipse(X(0), Y(0.76), s * 0.25, s * 0.2, 0, 0, 7); g.fill(); g.strokeStyle = '#2a1a10'; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#f08a7a'; g.beginPath(); g.ellipse(X(-0.1), Y(0.72), 18, 10, 0, 0, 7); g.ellipse(X(0.1), Y(0.72), 18, 10, 0, 0, 7); g.fill();
    // sonrisa enorme con dientes
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(X(-0.09), Y(0.7)); g.quadraticCurveTo(X(0), Y(0.6), X(0.09), Y(0.7)); g.closePath(); g.fill(); g.lineWidth = 5; g.stroke();
    g.beginPath(); g.moveTo(X(-0.07), Y(0.685)); g.lineTo(X(0.07), Y(0.685)); g.stroke();
    // nariz
    g.beginPath(); g.arc(X(0.0), Y(0.75), 10, 0.3, 2.8); g.stroke();
    // casco pintado
    g.fillStyle = '#5a6a2a'; g.beginPath(); g.ellipse(X(0), Y(0.86), s * 0.28, s * 0.13, 0, Math.PI, 0); g.lineTo(X(0.19), Y(0.84)); g.lineTo(X(-0.19), Y(0.84)); g.fill(); g.lineWidth = 6; g.stroke();
    g.fillStyle = '#3a4a1a'; g.fillRect(X(-0.18), Y(0.85), X(0.18) - X(-0.18), 10);
    g.fillStyle = '#f4f0e0'; g.font = `900 ${s * 0.05}px Arial Black`; g.textAlign = 'center'; g.fillText('★', X(0), Y(0.88));
    // cejas pintadas
    g.lineWidth = 9; g.beginPath(); g.moveTo(X(-0.11), Y(0.83)); g.lineTo(X(-0.04), Y(0.84)); g.moveTo(X(0.04), Y(0.84)); g.lineTo(X(0.11), Y(0.83)); g.stroke();
    // texto "¡SOY REAL!" en el pecho
    g.save(); g.translate(X(0), Y(0.42)); g.rotate(-0.08); g.fillStyle = '#f4efe0'; g.font = `900 ${s * 0.045}px Arial Black`; g.fillText('¡SOY REAL!', 0, 0); g.restore();
    // manchas y marcas del cartón
    g.fillStyle = 'rgba(90,60,30,0.2)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse((i * 0.17) * s, ((i * 0.37) % 1) * s, 20, 12, i, 0, 7); g.fill(); }
  });
  const mFront = toon(0xffffff, { map: paint, rimStrength: 0.25 });
  const mBack = toon(0xffffff, { map: paintedTexture('senueloBack', 256, (g, s) => {
    g.fillStyle = '#b8884a'; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(80,50,20,0.25)'; g.lineWidth = 2; for (let i = 0; i < 20; i++) { g.beginPath(); g.moveTo(0, i * s / 20); g.lineTo(s, i * s / 20); g.stroke(); }
    g.fillStyle = 'rgba(40,24,10,0.7)'; g.font = `bold ${s * 0.08}px Arial`; g.textAlign = 'center'; g.fillText('FRÁGIL ↑', s * 0.5, s * 0.4); g.fillText('ESTE LADO ARRIBA', s * 0.5, s * 0.52);
  }), rimStrength: 0.2 });
  const mEdge = toon(0xa07440);
  const mTape = toon(0xe8dca8, { transparent: true, opacity: 0.85, rimStrength: 0.5 });
  const mWood = toon(0xffffff, { map: rep(woodTex('senTripode', '#9a6a3a', '#5e3a1c'), 1, 1), rimStrength: 0.3 });
  const mMetal = toon(0xffffff, { map: metalTex('senMetal', '#4a5268'), rim: 0xd8e4ff, rimStrength: 0.45 });
  const mHorn = toon(0xe8e4d8, { rim: 0xffffff, rimStrength: 0.5 });
  const mDark = toon(0x16141a, { rimStrength: 0.2 });
  const mRed = toon(0xd4302a);
  const mWhite = toon(0xeeeeea, { rimStrength: 0.1 }), mPupil = toon(0x141018, { rimStrength: 0 });
  const mWave = glow(0xfff0a0, 1.8, { transparent: true, additive: true, depthWrite: false, side: THREE.DoubleSide });

  // ---------- Trípode ----------
  const tri = grp(body);
  bake(tri, mWood, (g) => {
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; mesh(g, tube([[0, 0.36, 0], [Math.cos(a) * 0.2, 0.01, Math.sin(a) * 0.2]], 0.017, 4, 6), mWood); }
    mesh(g, roundedBox(0.04, 0.16, 0.04, 0.01, 1), mWood, [0, 0.43, 0]);
  });
  mesh(tri, cyl(0.04, 0.045, 0.05, 12), mMetal, [0, 0.38, 0]);
  bake(tri, mMetal, (g) => { for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; mesh(g, cyl(0.02, 0.024, 0.03, 8), mMetal, [Math.cos(a) * 0.2, 0.015, Math.sin(a) * 0.2]); } }, { outline: 0.004 });
  // bolsa de arena colgando como contrapeso
  const bag = grp(tri, [0, 0.33, 0]);
  mesh(bag, tube([[0, 0, 0], [0, -0.12, 0]], 0.004, 4, 4), mDark).userData.outlineThickness = 0.002;
  mesh(bag, lumpy(sph(0.05, 14, 10), 0.15, 30), toon(0xd8c08a), [0, -0.16, 0], [0, 0, 0], [1, 1.1, 1]);

  // ---------- Recorte de cartón ----------
  const card = grp(tri, [0, 0.46, 0]);
  card.scale.setScalar(0.68);
  const cIn = grp(card);
  const shape = cutoutShape();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.014, bevelEnabled: false, curveSegments: 4 });
  // UV planos para el frente (frente = cara +Z de la extrusión, se gira para mirar a +X)
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - W0) / (W1 - W0), pos.getY(i) / H1);
  geo.translate(0, 0, -0.007);
  const cardMesh = mesh(cIn, geo, [mFront, mEdge], [0, 0, 0], [0, Math.PI / 2, 0]);
  cardMesh.userData.outlineThickness = 0.012;
  // reverso con textura (plano ligeramente detrás)
  const backGeo = new THREE.ShapeGeometry(shape, 4);
  const bp = backGeo.attributes.position, bu = backGeo.attributes.uv; for (let i = 0; i < bp.count; i++) bu.setXY(i, (bp.getX(i) - W0) / (W1 - W0), bp.getY(i) / H1);
  const back = mesh(cIn, backGeo, mBack, [-0.0075, 0, 0], [0, -Math.PI / 2, 0]); back.userData.noOutline = true;
  // esquina doblada (oreja de perro en la mano izquierda) y cintas adhesivas
  mesh(cIn, new THREE.CircleGeometry(0.04, 3), mBack, [0.009, 0.57, 0.27], [0, Math.PI / 2, 0.6]).userData.noOutline = true;
  bake(cIn, mTape, (g) => {
    mesh(g, roundedBox(0.004, 0.03, 0.12, 0.002, 1), mTape, [0.009, 0.42, -0.05], [0.5, 0, 0]);
    mesh(g, roundedBox(0.004, 0.025, 0.1, 0.002, 1), mTape, [0.009, 0.15, 0.03], [-0.3, 0, 0]);
  }, { noOutline: true });
  // ojos saltones de plástico (parpadean con "párpados" de cartón)
  const eyes = [];
  for (const sz of [-1, 1]) {
    const e = grp(cIn, [0.01, 0.78, sz * 0.068]);
    mesh(e, cyl(0.05, 0.05, 0.016, 20), mWhite, [0.008, 0, 0], [0, 0, Math.PI / 2]);
    const p = mesh(e, sph(0.026, 12, 10), mPupil, [0.012, -0.01, 0], [0, 0, 0], [0.4, 1, 1]); p.userData.noOutline = true;
    const lid = mesh(e, new THREE.CylinderGeometry(0.052, 0.052, 0.02, 20, 1, false, 0, Math.PI), toon(0xe8b890), [0.012, 0, 0], [0, 0, Math.PI / 2]);
    lid.userData.noOutline = true;
    eyes.push({ e, p, lid });
  }
  // palito de soporte detrás
  mesh(cIn, roundedBox(0.02, 0.5, 0.03, 0.006, 1), mWood, [-0.02, 0.25, 0]);

  // ---------- Parlante ----------
  const spk = grp(tri, [0.03, 0.3, 0.12], [0, -0.35, 0]);
  const spIn = grp(spk);
  mesh(spIn, roundedBox(0.06, 0.07, 0.07, 0.015, 2), mHorn, [0, 0, 0]);
  mesh(spIn, lathe([[0.025, 0.0], [0.03, 0.03], [0.055, 0.09], [0.07, 0.1]], 20), mHorn, [0.03, 0, 0], [0, 0, -Math.PI / 2]);
  mesh(spIn, cyl(0.06, 0.06, 0.006, 20), mDark, [0.125, 0, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  mesh(spIn, roundedBox(0.012, 0.04, 0.02, 0.004, 1), mRed, [-0.01, 0.05, 0]);
  mesh(spIn, tube([[-0.03, 0, 0], [-0.06, -0.05, -0.03], [-0.04, -0.1, -0.08], [-0.03, -0.03, -0.09]], 0.005, 16, 4), mDark).userData.outlineThickness = 0.002;
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.13, 0, 0); spIn.add(muzzle);
  const waves = [];
  for (let i = 0; i < 3; i++) { const w = mesh(spIn, new THREE.TorusGeometry(0.06, 0.008, 4, 20, Math.PI * 0.8), mWave, [0.15, 0, 0], [0, Math.PI / 2, -Math.PI * 0.4]); w.userData.noOutline = true; waves.push(w); }
  // bocadillo "¡ACÁ!"
  const bubble = grp(spk, [0.2, 0.15, 0.04]);
  const mBub = toon(0xffffff, { map: paintedTexture('senBubble', 128, (g, s) => {
    g.fillStyle = '#eeeeea'; g.fillRect(0, 0, s, s); g.fillStyle = '#d4302a'; g.font = `900 ${s * 0.34}px Arial Black`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('¡ACÁ!', s * 0.5, s * 0.52, s * 0.9);
  }), rimStrength: 0 });
  mesh(bubble, roundedBox(0.012, 0.09, 0.17, 0.01, 2), [mBub, mBub, mWhite, mWhite, mWhite, mWhite], [0, 0, 0], [0, -0.6, 0]);
  mesh(bubble, new THREE.ConeGeometry(0.02, 0.05, 3), mWhite, [-0.02, -0.06, -0.02], [0, 0, 0.8]);

  finish(root);
  report(root, 'senuelo');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.7, hurt: 0.32, place: 0.45 });
  return {
    root, muzzle, play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.25 + SPIN, 0); body.scale.set(1, 1, 1);
      // --- idle: el cartón se mece con la brisa, el parlante late con el "¡ACÁ!" ---
      card.rotation.set(Math.sin(t * 1.3) * 0.05, Math.sin(t * 0.7) * 0.1, Math.sin(t * 1.7) * 0.025);
      cIn.position.set(0, 0, 0); cIn.scale.set(1, 1, 1);
      bag.rotation.set(Math.sin(t * 1.9) * 0.15, 0, Math.sin(t * 1.4) * 0.1);
      const beat = (t * 0.8) % 1;
      const pulse = beat < 0.25 ? Math.sin(beat / 0.25 * Math.PI) : 0;
      spIn.scale.setScalar(1 + pulse * 0.12); spIn.rotation.set(0, 0, pulse * 0.08);
      waves.forEach((w, i) => { const u = (beat * 1.5 + i / 3) % 1; w.visible = beat < 0.6; w.position.x = 0.14 + u * 0.14; w.scale.setScalar(0.6 + u * 1.2); });
      mWave.opacity = 0.9 * Math.max(0, 1 - beat / 0.6);
      bubble.visible = beat < 0.45; bubble.scale.setScalar(beat < 0.1 ? beat / 0.1 * 1.15 : 1);
      const look = Math.sin(t * 0.9) * 0.6 + Math.sin(t * 2.7) * 0.4;
      let blink = blinkAt(t, seed);
      eyes.forEach(({ p }, i) => { p.position.set(0.012, -0.01 + Math.abs(look) * 0.004, look * 0.012 + (i ? 0.003 : -0.003)); });

      const s = st.get('shoot');
      if (s != null) {
        // sacudida: tirón hacia atrás, vibración del cartón y ojos que bailan
        const k = Math.min(1, s / 0.7);
        card.rotation.z += kf(s, [[0, 0], [0.06, -0.15], [0.14, 0.22], [0.7, 0]]) + wobble(s, 28, 5) * 0.12;
        card.rotation.x += wobble(Math.max(0, s - 0.05), 22, 4.5) * 0.18;
        const sq = kf(s, [[0, 1], [0.06, 0.88], [0.14, 1.1], [0.3, 0.97], [0.7, 1]]);
        cIn.scale.set(1, sq, 1);
        eyes.forEach(({ p }, i) => { p.position.z = Math.sin(s * 60 + i * 2) * 0.015 * (1 - k); p.position.y = -0.01 + Math.cos(s * 47 + i) * 0.012 * (1 - k); });
        spIn.scale.setScalar(1 + kf(s, [[0, 0], [0.08, 0.3], [0.3, 0], [0.7, 0]]));
        bubble.visible = true; bubble.scale.setScalar(kf(s, [[0, 0.5], [0.1, 1.3], [0.2, 1], [0.7, 1]]));
        blink = s < 0.1 ? 1 : 0;
      }
      const h = st.get('hurt');
      if (h != null) {
        card.rotation.z += wobble(h, 50, 8) * 0.12; tri.position.z = wobble(h, 60, 10) * 0.02; blink = h < 0.2 ? 1 : 0;
      } else tri.position.z = 0;
      if (placePose(body, st.get('place'))) blink = Math.max(blink, st.get('place') < 0.15 ? 1 : 0);
      eyes.forEach(({ lid }) => { lid.visible = blink > 0.3; });
    },
  };
}

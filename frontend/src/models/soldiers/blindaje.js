// "Blindaje Portátil" — no es un soldado: es una coraza de campaña que se monta SOBRE otro soldado de la
// misma casilla. Dos placas frontales de acero en cuña (tipo escudo antidisturbios) con mirilla y tronera,
// placas laterales cortas, sacos terreros al pie y un techito de chapa ondulada sobre cuatro caños, con
// banderín y chapa identificatoria colgando. Deja ver al soldado de adentro (cabeza y arma) por arriba y
// por los costados. `setDamageStage(0/1/2)`: abolladuras → agujeros de bala y techo torcido → placa lateral
// caída, techo colgando de un caño y banderín hecho jirones. Acciones: `place` (cae del cielo), `hurt`.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy,
  kf, wobble, nextSeed, actions, finish, rivets,
} from './_comun.js';
import { bake, rng, hazardTex, SPIN, report, qp } from './_comun2.js';

function plateTex(stage) {
  return paintedTexture('blindajePlate' + stage, 256, (g, s) => {
    const img = camoTexture(['#6f7d38', '#56632a', '#8a8d4f', '#3d4524'], 91).image;
    g.drawImage(img, 0, 0, s, s);
    const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, 'rgba(255,255,235,0.18)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    // franja de peligro arriba y rótulo
    g.fillStyle = '#f2c418'; g.fillRect(0, 0, s, s * 0.1);
    g.fillStyle = '#1c1a1e'; for (let i = -1; i < 10; i++) { g.beginPath(); g.moveTo(i * s / 8, 0); g.lineTo(i * s / 8 + s / 16, 0); g.lineTo(i * s / 8 + s / 16 + s * 0.1, s * 0.1); g.lineTo(i * s / 8 + s * 0.1, s * 0.1); g.fill(); }
    g.fillStyle = 'rgba(242,234,208,0.9)'; g.font = `bold ${s * 0.1}px Arial Black, Arial`; g.textAlign = 'center';
    g.fillText('BLINDAJE', s * 0.5, s * 0.62, s * 0.85);
    // rayones
    const r = rng(stage + 3);
    g.strokeStyle = 'rgba(230,230,220,0.5)'; g.lineWidth = 1.5;
    for (let i = 0; i < 25 + stage * 20; i++) { const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + r() * 16, y + (r() - 0.5) * 8); g.stroke(); }
    // abolladuras (sombra + brillo)
    const dents = stage === 0 ? 1 : stage === 1 ? 5 : 9;
    for (let i = 0; i < dents; i++) {
      const x = s * (0.1 + r() * 0.8), y = s * (0.2 + r() * 0.7), rr = s * (0.04 + r() * 0.05);
      const dg = g.createRadialGradient(x - rr * 0.3, y - rr * 0.3, 1, x, y, rr);
      dg.addColorStop(0, 'rgba(0,0,0,0.45)'); dg.addColorStop(0.7, 'rgba(0,0,0,0.12)'); dg.addColorStop(1, 'rgba(255,255,240,0.25)');
      g.fillStyle = dg; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
    }
    // agujeros de bala con metal pelado
    const holes = stage === 0 ? 0 : stage === 1 ? 4 : 10;
    for (let i = 0; i < holes; i++) {
      const x = s * (0.1 + r() * 0.8), y = s * (0.18 + r() * 0.75);
      g.fillStyle = '#c8ccd4'; g.beginPath(); for (let k = 0; k <= 8; k++) { const a = k * Math.PI / 4, rr = k % 2 ? 7 : 12; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill();
      g.fillStyle = '#141018'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill();
    }
    if (stage === 2) { // grieta y hollín
      g.strokeStyle = '#141018'; g.lineWidth = 4; g.beginPath(); g.moveTo(s * 0.2, s * 0.15); g.lineTo(s * 0.32, s * 0.4); g.lineTo(s * 0.27, s * 0.55); g.lineTo(s * 0.4, s * 0.8); g.stroke();
      g.fillStyle = 'rgba(20,16,14,0.45)'; g.filter = 'blur(10px)'; g.beginPath(); g.arc(s * 0.7, s * 0.4, s * 0.15, 0, 7); g.fill(); g.filter = 'none';
    }
  });
}
function roofTex(stage) {
  return paintedTexture('blindajeRoof' + stage, 256, (g, s) => {
    g.fillStyle = '#8a929c'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.14)'; g.fillRect(0, i * s / 16, s, s / 32); }
    const r = rng(11 + stage);
    g.fillStyle = 'rgba(160,80,30,0.55)'; for (let i = 0; i < 6 + stage * 6; i++) { g.beginPath(); g.arc(r() * s, r() * s, 4 + r() * 14, 0, 7); g.fill(); }
    if (stage > 0) { g.fillStyle = '#141018'; for (let i = 0; i < stage * 5; i++) { g.beginPath(); g.arc(r() * s, r() * s, 4, 0, 7); g.fill(); } }
  });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const PT = [plateTex(0), plateTex(1), plateTex(2)];
  const RT = [roofTex(0), roofTex(1), roofTex(2)];
  const mPlate = toon(0xffffff, { map: PT[0], rim: 0xf0ffe0, rimStrength: 0.4 });
  const mSide = toon(0xffffff, { map: PT[0], rim: 0xf0ffe0, rimStrength: 0.4 });
  const mRoof = toon(0xffffff, { map: RT[0], rim: 0xffffff, rimStrength: 0.45, side: THREE.DoubleSide });
  const mPipe = toon(0x4a5040, { rim: 0xd0e0c0, rimStrength: 0.4 });
  const mDark = toon(0x2a2e28, { rimStrength: 0.3 });
  const mGlass = toon(0x9adcff, { rim: 0xffffff, rimStrength: 0.8, emissive: 0x1a3a4a });
  const mSand = toon(0xffffff, { map: paintedTexture('blindajeSand', 128, (g, s) => {
    g.fillStyle = '#c9b07a'; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(90,70,40,0.3)'; g.lineWidth = 1; for (let i = 0; i < s; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, s); g.stroke(); }
    g.strokeStyle = 'rgba(90,70,40,0.6)'; g.lineWidth = 3; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(0, s * 0.5); g.lineTo(s, s * 0.5); g.stroke();
  }) });
  const mFlag = toon(0xd8322a, { side: THREE.DoubleSide, rimStrength: 0.2 });
  const mTag = toon(0xd0d6e0, { rim: 0xffffff, rimStrength: 0.7 });
  const mBolt = toon(0x8a94a6, { rimStrength: 0.5 });

  // ---------- Placas frontales en cuña (envuelven al soldado sin taparlo) ----------
  const front = grp(body, [0.33, 0, 0]);
  const plates = [];
  for (const sz of [-1, 1]) {
    const p = grp(front, [0, 0, sz * 0.15], [0, sz * 0.38, 0]);
    mesh(p, roundedBox(0.035, 0.5, 0.33, 0.014, 2), mPlate, [0, 0.27, 0]);
    // mirilla con vidrio y tronera
    if (sz > 0) mesh(p, roundedBox(0.045, 0.045, 0.14, 0.012, 1), mGlass, [0.005, 0.44, -0.04]);
    else mesh(p, roundedBox(0.045, 0.06, 0.1, 0.012, 1), mDark, [0.005, 0.36, 0.04]).userData.outlineThickness = 0.004;
    bake(p, mBolt, (q) => rivets(q, mBolt, [[0.02, 0.05, 0.13], [0.02, 0.05, -0.13], [0.02, 0.49, 0.13], [0.02, 0.49, -0.13], [0.02, 0.27, 0.14], [0.02, 0.27, -0.14]], 0.01), { noOutline: true });
    plates.push(p);
  }
  // bisagra central
  mesh(front, cyl(0.022, 0.022, 0.5, 10), mPipe, [0.025, 0.27, 0]);
  // ---------- Placas laterales cortas ----------
  const sides = [];
  for (const sz of [-1, 1]) {
    const piv = grp(body, [0.14, 0, sz * 0.36], [0, sz * -0.12, 0]);
    mesh(piv, roundedBox(0.3, 0.4, 0.03, 0.012, 2), mSide, [0, 0.22, 0]);
    bake(piv, mBolt, (q) => rivets(q, mBolt, [[0.12, 0.05, sz * 0.018], [-0.12, 0.05, sz * 0.018], [0.12, 0.38, sz * 0.018], [-0.12, 0.38, sz * 0.018]], 0.009), { noOutline: true });
    sides.push(piv);
  }
  // ---------- Sacos terreros al pie ----------
  bake(body, mSand, (q) => {
    for (const [x, z, y, r] of [[0.42, -0.2, 0.04, 0.3], [0.44, 0.02, 0.04, -0.1], [0.42, 0.24, 0.04, -0.4], [0.42, -0.08, 0.11, 0.1], [0.42, 0.14, 0.11, -0.2]]) {
      mesh(q, lumpy(capsule(0.045, 0.12, 6, 12), 0.06, 30, x * 10 + z * 7), mSand, [x, y, z], [Math.PI / 2, r, 0], [1, 1, 0.75]);
    }
  });
  // ---------- Caños y techo de chapa ondulada ----------
  const posts = [];
  for (const [x, z] of [[-0.32, -0.36], [-0.32, 0.36]]) {
    const ps = grp(body, [x, 0, z]);
    mesh(ps, cyl(0.018, 0.018, 1.06, 8), mPipe, [0, 0.53, 0]);
    mesh(ps, tube([[0, 0.7, 0], [0.12, 0.95, 0], [0.26, 1.1, 0]], 0.011, 8, 5), mPipe);
    mesh(ps, cyl(0.03, 0.034, 0.02, 10), mDark, [0, 0.01, 0]);
    posts.push(ps);
  }
  const roofPiv = grp(body, [-0.32, 1.06, 0.36]); // pivota en un caño trasero (para colgar en etapa 2)
  const roof = grp(roofPiv, [0.12, 0.02, -0.36], [0, 0, 0.22]); // visera: sólo cubre la nuca, deja ver la cara
  const rg = new THREE.PlaneGeometry(0.46, 0.95, 1, 48);
  { const p = rg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getY(i) * 60) * 0.012); rg.computeVertexNormals(); }
  const roofMesh = mesh(roof, rg, mRoof, [0, 0, 0], [-Math.PI / 2, 0, 0]);
  roofMesh.userData.outlineThickness = 0.006;
  mesh(roof, roundedBox(0.04, 0.03, 0.96, 0.01, 1), mPipe, [0.23, -0.015, 0]);
  // banderín y chapa colgante
  const flagP = grp(roof, [-0.2, 0.0, -0.4]);
  mesh(flagP, cyl(0.006, 0.006, 0.22, 6), mDark, [0, 0.11, 0]);
  const flag = grp(flagP, [0, 0.2, 0]);
  const flagGeo = new THREE.PlaneGeometry(0.14, 0.08, 6, 1); flagGeo.translate(-0.07, -0.02, 0);
  const flagMesh = mesh(flag, flagGeo, mFlag); flagMesh.userData.outlineThickness = 0.004;
  const fp0 = flagGeo.attributes.position.array.slice();
  const tag = grp(roof, [0.22, -0.02, 0.25]);
  mesh(tag, cyl(0.002, 0.002, 0.12, 4), mDark, [0, -0.06, 0]).userData.noOutline = true;
  mesh(tag, roundedBox(0.035, 0.05, 0.006, 0.01, 1), mTag, [0, -0.14, 0]).userData.outlineThickness = 0.004;

  finish(root, 0.011);
  report(root, 'blindaje');

  // ---------- Daño ----------
  let stage = -1;
  const setDamageStage = (n) => {
    n = Math.max(0, Math.min(2, n | 0));
    if (n === stage) return n;
    stage = n;
    mPlate.map = PT[n]; mSide.map = PT[n]; mRoof.map = RT[n];
    mPlate.needsUpdate = mSide.needsUpdate = mRoof.needsUpdate = true;
    plates[0].rotation.set(0, -0.38, n >= 1 ? -0.05 : 0);
    plates[1].rotation.set(n >= 2 ? 0.12 : 0, 0.38, n >= 2 ? 0.1 : 0);
    sides[0].visible = true; sides[0].position.set(0.14, 0, -0.36); sides[0].rotation.set(0, 0.12, 0);
    if (n >= 2) { sides[0].position.set(0.2, 0.02, -0.5); sides[0].rotation.set(-Math.PI / 2 + 0.08, 0.3, 0); }
    sides[1].rotation.set(n >= 1 ? -0.1 : 0, -0.12, 0);
    posts[0].rotation.z = n >= 1 ? -0.06 : 0; posts[1].rotation.x = n >= 2 ? 0.15 : 0;
    flag.scale.set(n >= 2 ? 0.55 : 1, n >= 2 ? 0.7 : 1, 1);
    return n;
  };
  setDamageStage(+(qp('stage') || 0));

  const st = actions({ hurt: 0.35, place: 0.6 });
  return {
    root, muzzle: new THREE.Object3D(),
    play: st.play, setDamageStage,
    get stage() { return stage; },
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.3 + SPIN, 0); body.scale.set(1, 1, 1);
      // techo: en la etapa 2 cuelga de un solo caño y se balancea
      const hang = stage >= 2;
      roofPiv.rotation.set(hang ? 0.45 + Math.sin(t * 1.7) * 0.05 : 0, 0, hang ? -0.25 : (stage === 1 ? 0.06 : 0));
      // banderín ondeando
      const p = flagGeo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = fp0[i * 3]; p.setZ(i, Math.sin(x * 40 + t * 9) * 0.015 * (-x / 0.14)); }
      p.needsUpdate = true;
      flag.rotation.y = Math.sin(t * 1.3) * 0.3;
      tag.rotation.set(Math.sin(t * 2.1) * 0.25, 0, Math.sin(t * 1.7 + 1) * 0.2);

      const h = st.get('hurt');
      if (h != null) {
        body.position.x += wobble(h, 60, 10) * 0.025;
        body.rotation.z += wobble(h, 45, 9) * 0.03;
        plates.forEach((q, i) => (q.position.x = wobble(h + i * 0.03, 70, 12) * 0.02));
        tag.rotation.x += wobble(h, 30, 5) * 0.8;
      } else plates.forEach((q) => (q.position.x = 0));
      const pl = st.get('place');
      if (pl != null) {
        // cae del cielo, golpe de chapa y rebote
        body.position.y += kf(pl, [[0, 1.4], [0.2, 0], [0.3, 0.08], [0.38, 0], [0.6, 0]]);
        const sq = kf(pl, [[0, 1.15], [0.2, 1.1], [0.24, 0.8], [0.32, 1.06], [0.42, 0.97], [0.6, 1]]);
        body.scale.set(2 - sq, sq, 2 - sq);
        roof.position.y = kf(pl, [[0, 0], [0.22, 0], [0.28, 0.06], [0.4, 0], [0.6, 0]]);
      } else roof.position.y = 0;
    },
  };
}

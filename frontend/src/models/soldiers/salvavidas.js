// "Muro de Salvavidas" — pila de salvavidas rojo/blanco atados con cabos, con uno apoyado de canto delante
// (rótulo "MURO") y una gaviota marinera con gorrita que hace guardia arriba.
// setDamageStage(0/1/2): parches de cinta y aros desinflados; en la 2, un cabo se suelta, los aros se ladean
// y aplastan, y la gaviota, temblando, saca una banderita blanca. shoot (refuerzo): la gaviota saluda.
import {
  THREE, toon, glow, roundedBox, capsule, paintedTexture, PAL,
  mesh, grp, sph, cyl, tube, torus, rep, lumpy,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, buildFace,
} from './_comun.js';
import { report, bake, qp } from './_comun2.js';
import { NAV, buoyTex, ropeTex, lifebuoy } from './_naval.js';

function tapedBuoyTex() {
  return paintedTexture('salvaTaped', 256, (g, s) => {
    g.drawImage(buoyTex('salva', '#c8281e', 'GVZ').image, 0, 0, s, s);
    g.fillStyle = 'rgba(40,30,20,0.18)'; for (let i = 0; i < 30; i++) { g.beginPath(); g.arc((i * 71.3) % s, (i * 41.9) % s, 4 + (i % 3) * 3, 0, 7); g.fill(); }
    for (const [u, v, a] of [[0.2, 0.45, 0.6], [0.58, 0.55, -0.5], [0.83, 0.4, 0.3]]) {
      g.save(); g.translate(u * s, v * s); g.rotate(a);
      g.fillStyle = '#9a968a'; g.fillRect(-32, -10, 64, 20); g.fillRect(-10, -32, 20, 64);
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.5; g.strokeRect(-32, -10, 64, 20); g.strokeRect(-10, -32, 20, 64);
      g.restore();
    }
  });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const wall = grp(body);

  // ---------- Materiales ----------
  const mBuoy = toon(0xffffff, { map: buoyTex('salva', '#c8281e', 'GVZ'), rim: 0xffe0d8, rimStrength: 0.2 });
  const mBuoyT = toon(0xffffff, { map: tapedBuoyTex(), rim: 0xffe0d8, rimStrength: 0.15 });
  const mRope = toon(0xffffff, { map: rep(ropeTex(), 14, 1) });
  const mRope2 = toon(0xffffff, { map: rep(ropeTex(), 4, 1) });
  const signTex = paintedTexture('salvaSign', 128, (g, s) => {
    g.drawImage(buoyTex('salva', '#c8281e', '').image, 0, 0, s, s);
  });
  const mGull = toon(0xd8dade, { rim: 0xffffff, rimStrength: 0.1 }); const mWing = toon(0x8a96a6, { rimStrength: 0.2 });
  const mBeak = toon(0xf2b020); const mLeg = toon(0xf28a30);
  const mCap = toon(0x24406e); const mCapW = toon(0xd6d4cc);
  const mStick = toon(0x8a5a2a); const mFlag = toon(0xe8e8e4, { side: THREE.DoubleSide, rimStrength: 0 });
  const mSweat = toon(0x9fe0ff, { rim: 0xffffff, rimStrength: 0.8, emissive: 0x1a4a6a });

  // ---------- Pila de salvavidas ----------
  const rings = [];
  const N = 5;
  for (let i = 0; i < N; i++) {
    const piv = grp(wall, [Math.sin(i * 2.3) * 0.015, 0.07 + i * 0.132, Math.cos(i * 1.7) * 0.02], [Math.sin(i * 1.9) * 0.05, i * 0.7, Math.cos(i * 2.7) * 0.05]);
    const m = mesh(piv, torus(0.2, 0.07, 12, 30), mBuoy, [0, 0, 0], [Math.PI / 2, 0, 0]);
    rings.push({ piv, m, base: piv.position.clone(), rot: piv.rotation.clone() });
  }
  // cabos verticales que abrazan la pila (zig-zag por fuera de cada aro)
  const ropeGrp = grp(wall);
  const ropes = [];
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * Math.PI * 2 + 0.6;
    const pts = [];
    for (let i = 0; i <= N * 2; i++) {
      const y = 0.0 + i * 0.066;
      const rr = i % 2 ? 0.282 : 0.24;
      pts.push([Math.cos(a) * rr, y, Math.sin(a) * rr]);
    }
    pts.push([Math.cos(a) * 0.15, 0.74, Math.sin(a) * 0.15], [0, 0.745, 0]);
    const r = mesh(ropeGrp, tube(pts, 0.008, 60, 5), mRope); r.userData.outlineThickness = 0.004;
    ropes.push(r);
  }
  // nudo arriba
  mesh(ropeGrp, lumpy(sph(0.03, 10, 8), 0.2, 60), mRope2, [0, 0.745, 0]).userData.outlineThickness = 0.004;
  // cabo suelto (etapa 2)
  const loose = mesh(wall, tube([[Math.cos(0.6) * 0.27, 0.45, Math.sin(0.6) * 0.27], [0.3, 0.3, 0.2], [0.33, 0.12, 0.22], [0.38, 0.02, 0.3]], 0.008, 20, 5), mRope);
  loose.visible = false;
  // aro de canto delante (lado cámara) con rótulo
  const front = lifebuoy(wall, toon(0xffffff, { map: signTex, rim: 0xffe0d8, rimStrength: 0.2 }), mRope2, 0.13, 0.045, [0.24, 0.16, 0.12], [0.25, Math.PI / 2 - 0.5, 0], { ropeZ: 1 });
  const signText = paintedTexture('salvaMuro', 128, (g, s) => { g.clearRect(0, 0, s, s); g.fillStyle = '#1e2a4a'; g.font = `bold ${s * 0.3}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MURO', s / 2, s / 2, s * 0.95); });
  const plate = mesh(front.g, new THREE.PlaneGeometry(0.16, 0.16), toon(0xffffff, { map: signText, transparent: true, rimStrength: 0 }), [0, 0, 0.002]);
  plate.userData.noOutline = true;
  // ---------- Gaviota vigía ----------
  const gull = grp(wall, [-0.02, 0.76, 0.0]);
  const gb = grp(gull);
  mesh(gb, sph(0.075, 18, 14), mGull, [0, 0.07, 0], [0, 0, -0.2], [1.25, 1, 0.95]);
  const head = grp(gb, [0.07, 0.15, 0]);
  mesh(head, sph(0.055, 18, 14), mGull);
  const F = buildFace(head, mGull, { R: 0.055, eyeSize: 0.024, eyeGap: 0.028, eyeY: 0.15, iris: 0x1a1220, pupil: 0.85, lidMat: mGull, lid: 0.4, noseR: 0, ears: false, mouth: null, white: 0xe4e8ec });
  const beak = grp(head, [0.05, -0.008, 0]);
  bake(beak, mBeak, (g) => { mesh(g, new THREE.ConeGeometry(0.018, 0.06, 8), mBeak, [0.025, 0, 0], [0, 0, -Math.PI / 2], [1, 1, 0.8]); mesh(g, sph(0.006, 6, 4), toon(0xd82020), [0.03, -0.01, 0]); }, { outline: 0.004 });
  const cap = grp(head, [-0.005, 0.04, 0], [0, 0, 0.2]);
  mesh(cap, cyl(0.05, 0.052, 0.03, 16), mCapW, [0, 0.01, 0]);
  mesh(cap, torus(0.05, 0.01, 6, 18), mCap, [0, 0.0, 0], [Math.PI / 2, 0, 0]);
  const wings = [];
  for (const s of [-1, 1]) {
    const w = grp(gb, [-0.005, 0.1, s * 0.065]);
    mesh(w, sph(0.05, 12, 8), mWing, [-0.04, 0, 0], [0, 0, 0.2], [1.4, 0.45, 0.4]);
    wings.push(w);
  }
  mesh(gb, new THREE.ConeGeometry(0.035, 0.07, 4), mWing, [-0.11, 0.07, 0], [0, 0, Math.PI / 2 + 0.3], [1, 1, 0.4]);
  bake(gull, mLeg, (g) => { for (const s of [-1, 1]) { mesh(g, cyl(0.006, 0.006, 0.04, 5), mLeg, [0.0, 0.015, s * 0.025]); mesh(g, roundedBox(0.04, 0.008, 0.03, 0.004, 1), mLeg, [0.012, 0.0, s * 0.025]); } }, { outline: 0.003 });
  // banderita blanca (etapa 2) y gota de sudor (etapa 1+)
  const flag = grp(gb, [0.08, 0.1, 0.05]);
  mesh(flag, cyl(0.004, 0.004, 0.16, 5), mStick, [0, 0.08, 0]);
  const cloth = mesh(flag, new THREE.PlaneGeometry(0.08, 0.055, 5, 1), mFlag, [0.04, 0.135, 0]); cloth.userData.noOutline = true;
  const clothPos = cloth.geometry.attributes.position; const clothBase = clothPos.array.slice();
  flag.visible = false;
  const sweat = mesh(head, sph(0.012, 8, 6), mSweat, [0.0, 0.03, 0.05], [0, 0, 0], [0.8, 1.3, 0.8]); sweat.userData.noOutline = true;

  gull.traverse((o) => { if (o.isMesh && o.userData.outlineThickness == null) o.userData.outlineThickness = 0.0045; });
  gull.scale.setScalar(1.3);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.05, 0.5, 0); body.add(muzzle);

  finish(root);
  report(root, 'salvavidas');

  // ---------- Daño ----------
  let stage = 0;
  function setDamageStage(n) {
    stage = Math.max(0, Math.min(2, n | 0));
    rings.forEach((r, i) => {
      r.piv.position.copy(r.base); r.piv.rotation.copy(r.rot); r.m.scale.set(1, 1, 1);
      const taped = (stage >= 1 && (i === 1 || i === 3)) || (stage >= 2 && i === 4);
      r.m.material = taped ? mBuoyT : mBuoy;
      if (stage >= 1 && i === 3) { r.m.scale.set(1.04, 1.04, 0.6); r.piv.position.y -= 0.02; r.piv.rotation.z += 0.08; }
      if (stage >= 2) {
        if (i === 4) { r.m.scale.set(1.05, 1.05, 0.55); r.piv.position.set(r.base.x + 0.07, r.base.y - 0.085, r.base.z); r.piv.rotation.z = -0.24; }
        if (i === 2) { r.m.scale.set(1, 1, 0.75); r.piv.position.y -= 0.02; r.piv.rotation.x += 0.12; }
        if (i === 3) { r.piv.position.y -= 0.03; r.piv.rotation.z += 0.12; }
      }
    });
    ropes[2].visible = stage < 2; loose.visible = stage >= 2;
    front.g.rotation.set(0.25 + (stage >= 2 ? 0.45 : 0), Math.PI / 2 - 0.5, stage >= 2 ? 0.2 : 0);
    front.g.position.y = stage >= 2 ? 0.13 : 0.16;
    flag.visible = stage >= 2;
    gull.position.set(-0.02 + (stage >= 2 ? 0.04 : 0), 0.76 - (stage >= 2 ? 0.06 : 0), 0);
  }
  setDamageStage(0);
  if (qp('stage')) setDamageStage(+qp('stage'));

  // ---------- Animación ----------
  const st = actions({ hurt: 0.3, place: 0.42, shoot: 0.6 });
  return {
    root, muzzle, setDamageStage,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.4, 0); body.scale.set(1, 1, 1);
      wall.position.set(0, 0, 0); wall.rotation.set(0, 0, 0);
      const fear = stage / 2;
      // --- idle: la gaviota vigila, gira la cabeza a saltitos, se acicala; más nerviosa con más daño ---
      const cyc = (t % 3.6) / 3.6;
      const look = cyc < 0.3 ? 0 : cyc < 0.55 ? 0.7 : cyc < 0.8 ? -0.5 : 0;
      head.rotation.set(Math.sin(t * 40) * 0.03 * fear, -0.3 + look * (1 - fear * 0.4), 0.1 + Math.sin(t * 3) * 0.05);
      gb.position.set(0, Math.abs(Math.sin(t * 2.4)) * 0.006 + Math.sin(t * 35) * 0.003 * fear, Math.sin(t * 30) * 0.003 * fear);
      gb.rotation.set(0, -0.3, 0);
      wings.forEach((w, i) => { w.rotation.set((i ? -1 : 1) * (0.05 + Math.sin(t * 30) * 0.03 * fear), 0, 0); });
      cap.rotation.set(0, 0, 0.2);
      let blink = blinkAt(t * (1 + fear), seed), eyeS = 1 + fear * 0.3;
      sweat.visible = stage >= 1;
      if (sweat.visible) { const u = (t * 0.9) % 1; sweat.position.set(0.0, 0.03 - u * 0.06, 0.052); sweat.scale.setScalar(u < 0.85 ? 1 : (1 - u) / 0.15); }
      if (flag.visible) {
        flag.rotation.set(Math.sin(t * 9) * 0.35, 0, -0.2);
        for (let i = 0; i < clothPos.count; i++) { const x = clothBase[i * 3]; clothPos.setZ(i, Math.sin(t * 14 + x * 50) * 0.01 * (x + 0.04) * 12); }
        clothPos.needsUpdate = true;
      }
      // respiración de la goma
      rings.forEach((r, i) => { const k = 1 + Math.sin(t * 2 + i) * 0.006; r.piv.scale.set(k, 1, k); });
      const s = st.get('shoot');
      if (s != null) {
        // refuerzo: la gaviota saca pecho y saluda con el ala
        wings[1].rotation.x += kf(s, [[0, 0], [0.12, 1.6], [0.45, 1.6], [0.6, 0]]);
        gb.position.y += kf(s, [[0, 0], [0.1, 0.04], [0.5, 0.03], [0.6, 0]]);
        cap.rotation.z += kf(s, [[0, 0], [0.12, -0.2], [0.5, -0.2], [0.6, 0]]);
        eyeS *= 1.1;
        const sq = kf(s, [[0, 1], [0.1, 0.96], [0.2, 1.03], [0.6, 1]]); wall.scale.set(2 - sq, sq, 2 - sq);
      } else wall.scale.set(1, 1, 1);
      const h = st.get('hurt');
      if (h != null) {
        wall.position.x += wobble(h, 50, 9) * 0.02;
        const sq = 1 + wobble(h, 45, 10) * 0.05; wall.scale.set(2 - sq, sq, 2 - sq);
        gb.position.y += kf(h, [[0, 0], [0.05, 0.08], [0.2, 0.01], [0.3, 0]]);
        wings.forEach((w, i) => (w.rotation.x += (i ? -1 : 1) * kf(h, [[0, 0], [0.05, 1.2], [0.2, 0.3], [0.3, 0]])));
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]]));
      }
      placePose(body, st.get('place'));
      F.blink(blink);
      F.eyes.scale.setScalar(eyeS);
    },
  };
}

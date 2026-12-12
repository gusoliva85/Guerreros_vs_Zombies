// "Lanza-Anclas" — marinero grandote y barbudo, con gorro de lana, camiseta de tirantes a rayas,
// ancla tatuada en el brazo y un ancla de verdad que revolea con la cadena por encima de la cabeza.
// Disparo: acelera el giro, la suelta en arco hacia adelante con un gruñido; el ancla reaparece enganchada.
import {
  THREE, toon, glow, roundedBox, capsule, paintedTexture, PAL,
  mesh, grp, sph, cyl, torus, lumpy,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { openMouth, report, bake } from './_comun2.js';
import { NAV, navMats, marinero, watchCap, navArms, handBaked, anchorGeo, stripeTex } from './_naval.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const M = navMats('ancla', { skin: 0xe2a878, nose: 0xd8806a });
  M.shirt = toon(0xffffff, { map: stripeTex('anclaTank', { stripe: '#24406e', n: 6, w: 0.5 }) });
  const tatTex = paintedTexture('anclaTat', 128, (g, s) => {
    g.fillStyle = '#e2a878'; g.fillRect(0, 0, s, s);
    g.strokeStyle = '#2a4a8a'; g.lineWidth = 5; g.lineCap = 'round';
    const cx = s * 0.25, cy = s * 0.5;
    g.beginPath(); g.moveTo(cx, cy - 26); g.lineTo(cx, cy + 22); g.stroke();
    g.beginPath(); g.arc(cx, cy + 4, 18, 0.2, Math.PI - 0.2); g.stroke();
    g.beginPath(); g.moveTo(cx - 12, cy - 14); g.lineTo(cx + 12, cy - 14); g.stroke();
    g.beginPath(); g.arc(cx, cy - 31, 5, 0, 7); g.stroke();
    g.fillStyle = '#d8322a'; g.beginPath(); g.arc(cx + 14, cy - 24, 6, 0, 7); g.arc(cx + 22, cy - 24, 6, 0, 7); g.fill();
  });
  const mArmSkin = toon(0xffffff, { map: tatTex, rim: 0xffe0c8, rimStrength: 0.3 });
  const mBeard = toon(0x3a2418, { rim: 0x8a6a5a, rimStrength: 0.35 });
  const mCap = toon(0x2c4a7e, { rim: 0xb8d0ff, rimStrength: 0.3 });
  const mIron = toon(0x4a5260, { rim: 0xd0e0ff, rimStrength: 0.55 });
  const mChain = toon(0x8a94a6, { rim: 0xffffff, rimStrength: 0.5 });
  const mWhoosh = glow(0xeaf6ff, 1.2, { transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide });

  // ---------- Cuerpo grandote ----------
  const H = marinero(body, M, {
    R: 0.175, girth: 1.28, legR: 0.062, bootScale: 1.12, gap: 0.09,
    prof: [[0, -0.01], [0.11, -0.01], [0.15, 0.04], [0.168, 0.12], [0.17, 0.19], [0.15, 0.25], [0.085, 0.29], [0, 0.298]],
    face: {
      eyeSize: 0.058, eyeGap: 0.072, eyeY: 0.1, iris: 0x2a1a10, pupil: 0.85, lid: 0.46, lidTilt: 0.2,
      browMat: mBeard, browY: 0.46, browX: 0.38, browTilt: 0.3, browLen: 0.07, browThick: 0.024,
      noseR: 0.05, noseY: -0.08, mouth: null, blushSize: 0.8,
    },
  });
  const { torso, head, F, R } = H;
  // cinturón de cuero con hebilla
  mesh(torso, torus(0.15, 0.02, 6, 30), toon(PAL.leather), [0, 0.02, 0], [Math.PI / 2, 0, 0], [1.28, 1.34, 1]);
  mesh(torso, roundedBox(0.018, 0.05, 0.06, 0.008, 1), M.brass, [0.195, 0.02, 0]).userData.outlineThickness = 0.005;
  // pecho peludo asomando
  mesh(torso, lumpy(sph(0.05, 12, 8), 0.2, 60), mBeard, [0.17, 0.25, 0], [0, 0, 0], [0.4, 0.7, 1.1]).userData.outlineThickness = 0.005;
  // barba frondosa + bigote
  const beard = grp(F.face);
  F.place(beard, 0, -0.66, -0.045);
  bake(beard, mBeard, (g) => {
    mesh(g, lumpy(sph(0.09, 18, 12), 0.12, 40), mBeard, [0, -0.02, -0.04], [0, 0, 0], [1.3, 0.85, 0.8]);
    mesh(g, lumpy(sph(0.045, 12, 8), 0.12, 50, 3), mBeard, [0, 0.1, 0.03], [0, 0, 0], [1.8, 0.5, 0.7]);
  }, { outline: 0.009 });
  const mouth = openMouth(F, { y: -0.4, w: 0.045, h: 0.03, bottomTeeth: false, open: 0.3, out: 0.012 });
  // gorro de lana ladeado con pompón
  const cap = watchCap(head, mCap, R, [-0.01, R * 0.35, 0], [0, 0, 0.12], { key: 'ancla', tall: 0.85 });
  // diente de oro? no: colilla de puro apagado detrás de la oreja
  mesh(head, capsule(0.008, 0.05, 3, 6), toon(0x8a5a2a), [-0.02, 0.0, R * 1.02], [0, 0, 1.2]).userData.outlineThickness = 0.004;

  // ---------- Ancla y cadena (giro por encima de la cabeza) ----------
  const spinP = grp(body, [0.1, 0.9, 0.12]);   // mano derecha arriba
  const spin = grp(spinP);
  const handR = handBaked(spin, M.skin, 0.052, 1, [0, 0, 0]);
  handR.rotation.set(0, 0, Math.PI / 2);
  const chainLen = 0.3;
  const chain = bake(spin, mChain, (g) => {
    for (let i = 0; i < 8; i++) mesh(g, torus(0.022, 0.008, 5, 10), mChain, [0.03 + i * chainLen / 8, -0.01, 0], [i % 2 ? Math.PI / 2 : 0, 0, 0], [1.4, 1, 1]);
  }, { outline: 0.004 });
  const anchor = grp(spin, [chainLen + 0.05, -0.01, 0], [0, 0, Math.PI / 2 + 0.15]);
  mesh(anchor, anchorGeo(1.45), mIron);
  // estela del giro
  const trail = mesh(spinP, new THREE.RingGeometry(chainLen * 0.9, chainLen + 0.2, 28, 1, 0, Math.PI * 0.7), mWhoosh, [0, -0.02, 0], [-Math.PI / 2, 0, 0]);
  trail.userData.noOutline = true;
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.2, 0.92, 0); body.add(muzzle);
  // ancla en vuelo (sólo durante el lanzamiento)
  const flyA = grp(body, [0, 0, 0]);
  mesh(flyA, anchorGeo(1.45), mIron);
  flyA.visible = false;

  // brazo izquierdo: puño en la cadera
  const handL = handBaked(torso, M.skin, 0.052, -1, [0.06, 0.06, -0.21]);
  handL.rotation.set(0.4, 0, 2.6);
  const [armR, armL] = navArms(body, H, M, handR, handL, { r: 0.046, sleeve: 0.2, sleeveR: 1.1, skinMat: mArmSkin, cuff: M.shirt, cuffR: 0.05 });

  finish(root);
  report(root, 'ancla');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.5, hurt: 0.3, place: 0.42 });
  let ang = 0;
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.4, 0); body.scale.set(1, 1, 1);
      // --- idle: revolea el ancla con aire aburrido, mastica, mueve los hombros ---
      let speed = 5.5, lift = 0, blink = blinkAt(t, seed), mo = 0.25 + Math.abs(Math.sin(t * 3)) * 0.12, mw = 1;
      const br = Math.sin(t * 1.8);
      torso.rotation.set(Math.sin(ang) * 0.025, 0, -0.04 + br * 0.015);
      torso.scale.set(1 + br * 0.012, 1 + br * 0.02, 1 + br * 0.012);
      head.rotation.set(Math.sin(ang) * 0.06, -0.25, 0.08 + Math.sin(t * 3) * 0.02);
      spinP.position.set(0.1, 0.9, 0.12);
      cap.rotation.set(0, 0, 0.12);
      anchor.visible = true; anchor.scale.setScalar(1); chain.visible = true;
      flyA.visible = false;
      let trailA = 0.25;
      const s = st.get('shoot');
      if (s != null) {
        speed = kf(s, [[0, 6], [0.15, 16], [0.22, 4], [0.5, 5.5]]);
        trailA = kf(s, [[0, 0.3], [0.15, 0.7], [0.22, 0], [0.5, 0.25]]);
        const thr = kf(s, [[0, 0], [0.14, -0.06], [0.22, 0.12], [0.35, 0.04], [0.5, 0]]);
        spinP.position.x += thr; spinP.position.y += kf(s, [[0, 0], [0.14, 0.05], [0.24, -0.06], [0.5, 0]]);
        torso.rotation.z += kf(s, [[0, 0], [0.14, 0.12], [0.22, -0.22], [0.36, -0.06], [0.5, 0]]);
        body.position.x += kf(s, [[0, 0], [0.14, -0.03], [0.24, 0.04], [0.5, 0]]);
        const sq = kf(s, [[0, 1], [0.14, 0.93], [0.22, 1.06], [0.32, 0.98], [0.5, 1]]);
        body.scale.set(2 - sq, sq, 2 - sq);
        head.rotation.z += kf(s, [[0, 0], [0.14, 0.12], [0.22, -0.15], [0.5, 0]]);
        mo = kf(s, [[0, 0.3], [0.14, 0.6], [0.2, 1.3], [0.36, 1.0], [0.5, 0.3]]); mw = 1.3;
        blink = s > 0.08 && s < 0.2 ? 0.6 : 0;
        // el ancla se suelta y vuela en arco
        const gone = s > 0.2 && s < 0.44;
        anchor.visible = !gone; chain.visible = true;
        if (s >= 0.44) anchor.scale.setScalar(kf(s, [[0.44, 0.2], [0.5, 1]]));
        if (gone) {
          flyA.visible = true;
          const u = (s - 0.2) / 0.24;
          flyA.position.set(0.25 + u * 1.4, 0.95 + Math.sin(u * Math.PI) * 0.35, 0);
          flyA.rotation.set(0, 0, -u * 6);
        }
      }
      ang += speed * dt;
      spin.rotation.set(0, ang, 0.18);
      trail.rotation.set(-Math.PI / 2, 0, ang + Math.PI * 0.1);
      trail.visible = trailA > 0.02; mWhoosh.opacity = trailA;
      anchor.rotation.set(0, 0, Math.PI / 2 + 0.15 + Math.sin(ang * 2) * 0.1);
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 50, 9) * 0.03;
        torso.rotation.z += kf(h, [[0, 0], [0.05, 0.12], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]]));
        mo = 0.9;
        cap.rotation.z += kf(h, [[0, 0], [0.06, 0.2], [0.3, 0]]);
      }
      placePose(body, st.get('place'));
      F.blink(blink);
      mouth.set(mo, mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

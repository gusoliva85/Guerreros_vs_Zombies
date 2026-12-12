// "Torpedero Kamikaze" — marinero temerario con boina de pompón rojo, gafas de buceo en la frente,
// chaleco salvavidas naranja y sonrisa de loco. Carga al hombro un lanzatorpedos con el torpedo asomando
// (ojiva roja con boca de tiburón pintada). Disparo: cuenta atrás con los dedos... ¡FUUUM! el torpedo sale,
// el rebufo lo sienta de culo y queda con el tubo humeando (vacío: es de un solo uso).
import {
  THREE, toon, glow, roundedBox, capsule, paintedTexture, PAL,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, smoothLathe,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';
import { openMouth, report, bake, hazardTex } from './_comun2.js';
import { puffs } from './_comun3.js';
import { NAV, navMats, marinero, navArms, handBaked, vestTex } from './_naval.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const M = navMats('torp', { skin: 0xf0bc90 });
  const mVest = toon(0xffffff, { map: vestTex('torp'), rimStrength: 0.15 });
  const mBeret = toon(0x24406e, { rim: 0xb8d0ff, rimStrength: 0.3 });
  const mPom = toon(0xe0302a);
  const mHair = toon(0x2a1a14);
  const mGoggle = toon(0x2a2a30); const mLens = toon(0x8ae0ff, { transparent: true, opacity: 0.65, rim: 0xffffff, rimStrength: 0.9, emissive: 0x0a3a4a });
  const tubeTex = paintedTexture('torpTube', 256, (g, s) => {
    g.fillStyle = '#5d6a58'; g.fillRect(0, 0, s, s);
    const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, 'rgba(255,255,255,0.2)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)'); g.fillStyle = gr; g.fillRect(0, 0, s, s);
    g.fillStyle = '#e8c020'; g.fillRect(0, s * 0.08, s, s * 0.06); g.fillRect(0, s * 0.86, s, s * 0.06);
    g.fillStyle = '#f2f0e8'; g.font = `bold ${s * 0.12}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save(); g.translate(s * 0.25, s * 0.5); g.rotate(-Math.PI / 2); g.fillText('¡NO TOCAR!', 0, 0, s * 0.7); g.restore();
    g.save(); g.translate(s * 0.75, s * 0.5); g.rotate(-Math.PI / 2); g.fillText('T-06', 0, 0, s * 0.7); g.restore();
  });
  const mTube = toon(0xffffff, { map: tubeTex, rim: 0xd8ffc8, rimStrength: 0.35 });
  const mTubeD = toon(0x343c30);
  const noseTex = paintedTexture('torpNose', 128, (g, s) => {
    g.fillStyle = '#e0302a'; g.fillRect(0, 0, s, s);
    // boca de tiburón (lado cámara, u≈0) y ojo
    g.fillStyle = '#f6f3ec';
    g.beginPath(); g.moveTo(0, s * 0.62); for (let i = 0; i <= 6; i++) g.lineTo(i * s * 0.05, s * (i % 2 ? 0.75 : 0.62)); g.lineTo(s * 0.3, s * 0.85); g.lineTo(0, s * 0.85); g.fill();
    g.beginPath(); g.moveTo(s, s * 0.62); for (let i = 0; i <= 6; i++) g.lineTo(s - i * s * 0.05, s * (i % 2 ? 0.75 : 0.62)); g.lineTo(s * 0.7, s * 0.85); g.lineTo(s, s * 0.85); g.fill();
    g.fillStyle = '#1a1220'; g.beginPath(); g.arc(s * 0.12, s * 0.45, 6, 0, 7); g.fill(); g.beginPath(); g.arc(s * 0.88, s * 0.45, 6, 0, 7); g.fill();
  });
  const mNose = toon(0xffffff, { map: noseTex, rim: 0xffd0c0, rimStrength: 0.4 });
  const mBody = toon(0x8a96a6, { rim: 0xffffff, rimStrength: 0.45 });
  const mFire = glow(0xffb040, 3, { transparent: true, additive: true, depthWrite: false });

  // ---------- Cuerpo ----------
  const H = marinero(body, M, {
    R: 0.19,
    face: {
      eyeSize: 0.07, eyeGap: 0.08, eyeY: -0.03, iris: 0x1a1220, pupil: 0.68, lid: 0.3,
      browMat: mHair, browY: 0.3, browX: 0.44, browTilt: 0.35, browLen: 0.05, browThick: 0.014,
      noseR: 0.03, noseY: -0.2, mouth: null,
    },
  });
  const { torso, head, F, R } = H;
  const mouth = openMouth(F, { y: -0.43, w: 0.07, h: 0.045, bottomTeeth: true, open: 0.6 });
  // chaleco salvavidas naranja (frente y espalda) + cuello acolchado
  const vp = H.prof.slice(2, H.prof.length - 1).map(([r, y]) => [r + 0.022, y]);
  mesh(torso, smoothLathe(vp, 12, 22), mVest, [0, 0, 0], [0, 0, 0], [1, 1, 1.05]);
  mesh(torso, torus(0.085, 0.03, 8, 20), mVest, [0.01, 0.255, 0], [Math.PI / 2, 0, 0]);
  bake(torso, M.dark, (g) => { for (const y of [0.07, 0.15]) { mesh(g, roundedBox(0.02, 0.025, 0.05, 0.008, 1), M.dark, [0.172, y, 0]); } }, { outline: 0.004 });
  // pelo corto asomando + boina con pompón
  mesh(head, lumpy(new THREE.SphereGeometry(R * 1.03, 20, 10, -Math.PI * 0.65, Math.PI * 1.3, Math.PI * 0.25, Math.PI * 0.35), 0.06, 50), mHair, [-0.005, 0, 0]);
  const beret = grp(head, [-0.02, R * 0.72, 0], [0, 0, 0.12]);
  mesh(beret, lumpy(sph(R * 1.0, 24, 12), 0.03, 30), mBeret, [0, 0.02, 0], [0, 0, 0], [1.12, 0.34, 1.12]);
  mesh(beret, torus(R * 0.82, 0.018, 6, 28), M.navy, [0, -0.01, 0], [Math.PI / 2, 0, 0]);
  mesh(beret, lumpy(sph(0.04, 12, 10), 0.15, 60), mPom, [0, 0.085, 0]);
  // gafas de buceo en la frente
  const gog = grp(head, [R * 0.62, R * 0.62, 0], [0, 0, -0.75]);
  bake(gog, mGoggle, (g) => { for (const s of [-1, 1]) mesh(g, torus(0.036, 0.011, 6, 16), mGoggle, [0, 0, s * 0.045], [0, Math.PI / 2, 0]); }, { outline: 0.005 });
  bake(gog, mLens, (g) => { for (const s of [-1, 1]) mesh(g, cyl(0.034, 0.034, 0.01, 14), mLens, [0.004, 0, s * 0.045], [0, 0, Math.PI / 2]); }, { noOutline: true });

  // ---------- Lanzatorpedos al hombro ----------
  const launch = grp(torso, [0.02, 0.27, 0.16]);
  const tubeG = grp(launch);
  mesh(tubeG, cyl(0.065, 0.065, 0.56, 20, true), mTube, [0.02, 0, 0], [0, 0, Math.PI / 2]);
  bake(tubeG, mTubeD, (g) => {
    mesh(g, torus(0.066, 0.012, 6, 20), mTubeD, [0.3, 0, 0], [0, Math.PI / 2, 0]);
    mesh(g, torus(0.066, 0.012, 6, 20), mTubeD, [-0.26, 0, 0], [0, Math.PI / 2, 0]);
    mesh(g, roundedBox(0.05, 0.1, 0.03, 0.01, 1), mTubeD, [0.0, -0.08, 0]);          // empuñadura
    mesh(g, roundedBox(0.03, 0.08, 0.025, 0.01, 1), mTubeD, [0.14, -0.075, 0]);      // agarre delantero
    mesh(g, roundedBox(0.04, 0.03, 0.02, 0.006, 1), mTubeD, [0.1, 0.08, 0]);         // mira
  }, { outline: 0.006 });
  mesh(tubeG, cyl(0.062, 0.062, 0.01, 18), M.dark, [-0.27, 0, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  // torpedo (asoma por delante)
  const torp = grp(tubeG, [0.3, 0, 0]);
  mesh(torp, lathe([[0.058, 0], [0.058, 0.03], [0.05, 0.07], [0.03, 0.105], [0, 0.12]], 18), mNose, [0, 0, 0], [0, 0, -Math.PI / 2]);
  mesh(torp, cyl(0.058, 0.058, 0.18, 18), mBody, [-0.09, 0, 0], [0, 0, Math.PI / 2]);
  // hélice trasera (asoma detrás)
  const prop = grp(tubeG, [-0.31, 0, 0]);
  bake(prop, M.brass, (g) => { mesh(g, cyl(0.012, 0.012, 0.04, 8), M.brass, [0, 0, 0], [0, 0, Math.PI / 2]); for (let i = 0; i < 3; i++) mesh(g, roundedBox(0.012, 0.05, 0.025, 0.006, 1), M.brass, [-0.02, Math.cos(i * 2.09) * 0.025, Math.sin(i * 2.09) * 0.025], [i * 2.09, 0, 0]); }, { outline: 0.004 });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.36, 0, 0); tubeG.add(muzzle);
  const back = grp(tubeG, [-0.32, 0, 0]);
  mesh(back, new THREE.ConeGeometry(0.07, 0.25, 12, 1, true), mFire, [-0.12, 0, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  back.visible = false;
  const smoke = puffs(tubeG, [-0.32, 0, 0], 4, { r: 0.04, up: 0.25, drift: -0.15, color: 0xd8d8d0 });

  const handR = handBaked(tubeG, M.skin, 0.046, 1, [0.0, -0.11, 0.02]);
  handR.rotation.set(0, 0, -0.3);
  const handL = handBaked(tubeG, M.skin, 0.046, -1, [0.14, -0.1, -0.02]);
  handL.rotation.set(0, 0, -0.4);
  const [armR, armL] = navArms(body, H, M, handR, handL, { r: 0.034 });

  finish(root);
  report(root, 'torpedero');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.9, hurt: 0.3, place: 0.42 });
  let fired = false;
  return {
    root, muzzle,
    play(a) { if (a === 'shoot') fired = false; return st.play(a); },
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.4, 0); body.scale.set(1, 1, 1);
      // --- idle: inquieto, ríe solo, acaricia el torpedo; tiembla de emoción ---
      const br = Math.sin(t * 3.4);
      const jitter = Math.sin(t * 37) * 0.004;
      torso.rotation.set(br * 0.02, 0, -0.06 + br * 0.02);
      torso.scale.set(1 + br * 0.01, 1 + br * 0.02, 1 + br * 0.01);
      launch.position.set(0.02, 0.27 + jitter, 0.16); launch.rotation.set(0, 0.08, -0.18 + Math.sin(t * 1.4) * 0.04);
      head.rotation.set(0.06, -0.2 + Math.sin(t * 1.1) * 0.1, 0.1 + Math.sin(t * 6) * 0.03);
      beret.rotation.set(0, 0, 0.12 + Math.sin(t * 6 + 1) * 0.03);
      let blink = blinkAt(t, seed), mo = 0.55 + Math.abs(Math.sin(t * 7)) * 0.25 * (Math.sin(t * 0.8) > 0.4 ? 1 : 0), mw = 1.1, eyeS = 1.05;
      torp.visible = !fired; prop.visible = !fired; torp.position.x = 0.3;
      back.visible = false;
      let smokeK = fired ? 0.5 : 0;
      const s = st.get('shoot');
      if (s != null) {
        // anticipación: se agacha y aprieta; disparo a 0.3 s
        const aim = kf(s, [[0, 0], [0.25, 1], [0.32, 1], [0.9, 0.4]]);
        launch.rotation.z -= aim * 0.12;
        const fire = s >= 0.3;
        if (fire && s < 0.42) { torp.visible = true; torp.position.x = 0.3 + (s - 0.3) * 12; } else if (fire) torp.visible = false;
        prop.visible = !fire;
        if (s > 0.85) fired = true;
        const kick = kf(s, [[0, 0], [0.3, 0], [0.34, 1], [0.6, 0.7], [0.9, 0.5]]);
        launch.position.x -= kick * 0.05;
        launch.rotation.z += wobble(Math.max(0, s - 0.3), 40, 7) * 0.2;
        body.position.x -= kick * 0.07;
        body.position.y -= kf(s, [[0, 0], [0.25, 0.04], [0.32, 0.02], [0.4, 0.07], [0.9, 0.05]]);
        torso.rotation.z += kf(s, [[0, 0], [0.25, -0.12], [0.34, 0.3], [0.6, 0.15], [0.9, 0.1]]);
        head.rotation.z += kf(s, [[0, 0], [0.3, 0], [0.36, 0.3], [0.9, 0.1]]);
        back.visible = s > 0.3 && s < 0.45;
        if (back.visible) { const u = (s - 0.3) / 0.15; back.scale.set(1 + u, 1 - u * 0.5, 1 - u * 0.5); mFire.opacity = 1 - u; }
        smokeK = Math.max(smokeK, kf(s, [[0, 0], [0.3, 0], [0.4, 1.4], [0.9, 0.7]]));
        blink = s < 0.3 ? 0.65 : 0; eyeS = s < 0.3 ? 1 : 1.3;
        mo = kf(s, [[0, 0.3], [0.25, 0.2], [0.34, 1.3], [0.9, 0.9]]); mw = 1.3;
        beret.position.y = R * 0.72 + kf(s, [[0, 0], [0.32, 0], [0.38, 0.08], [0.5, 0], [0.9, 0]]);
      } else beret.position.y = R * 0.72;
      smoke.update(t, smokeK);
      if (fired && s == null) { launch.rotation.z -= 0.05; mo = 0.8; eyeS = 1.15; }
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        torso.rotation.z += kf(h, [[0, 0], [0.05, 0.15], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]]));
        mo = 1.1;
      }
      placePose(body, st.get('place'));
      F.blink(blink);
      F.eyes.scale.setScalar(eyeS);
      mouth.set(mo, mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

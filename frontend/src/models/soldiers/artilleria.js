// "Artillería Pesada" — un obús de campaña descomunal (escudo camuflado, cañón con freno de boca,
// cilindros de retroceso, ruedas con llantas de goma y cola partida con arados) atendido por el
// Artillero Tapón: bajito, cachetón, con orejeras naranjas enormes y un cordel de disparo en la mano.
// `shoot` (0.75 s): tira del cordel → ¡BUM! el cañón retrocede muchísimo, el obús entero salta, sale un
// anillo de humo, y al artillero se le vuela el casco. muzzle en la boca del cañón.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, makeArm, buildFace, starGeo, puffyTorus,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
  fabricTex, smoothLathe, bootTex, rivets,
} from './_comun.js';
import { bake, metalTex, SPIN, report } from './_comun2.js';
import { bootsBaked, handBaked, helmetM1, puffs } from './_comun3.js';

function shieldTex() {
  return paintedTexture('artShield', 256, (g, s) => {
    const img = camoTexture(['#6f7d38', '#4f5c2a', '#8a8d4f', '#3b3f22'], 81).image;
    g.drawImage(img, 0, 0, s, s);
    const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, 'rgba(255,255,230,0.15)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    // número de pieza y marcas de victorias (cráneos de zombi tachados)
    g.fillStyle = '#f2ead0'; g.font = `bold ${s * 0.16}px Arial Black, Arial`; g.textAlign = 'center'; g.fillText('105', s * 0.32, s * 0.38);
    for (let i = 0; i < 5; i++) {
      const x = s * (0.12 + i * 0.09), y = s * 0.7;
      g.fillStyle = '#9fd04a'; g.beginPath(); g.arc(x, y, s * 0.028, 0, 7); g.fill();
      g.strokeStyle = '#d8322a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 9, y - 9); g.lineTo(x + 9, y + 9); g.stroke();
    }
    g.strokeStyle = 'rgba(255,240,210,0.4)'; g.lineWidth = 1.5;
    for (let i = 0; i < 20; i++) { const x = (i * 61) % s, y = (i * 37) % s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10, y + 4); g.stroke(); }
  });
}
function tireTex() {
  return paintedTexture('artTire', 128, (g, s) => {
    g.fillStyle = '#2a2628'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#3e3a3c'; for (let i = 0; i < 16; i++) g.fillRect(i * s / 16, 0, s / 32, s);
  }, { repeat: true });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const camo = camoTexture(CAMO_OLIVE, 82);
  const mOlive = toon(0xffffff, { map: rep(camo, 1.2, 1.2), rimStrength: 0.35 });
  const mShield = toon(0xffffff, { map: shieldTex(), rimStrength: 0.35 });
  const mSteel = toon(0xffffff, { map: metalTex('artSteel', '#5a6450', { repeat: true }), rim: 0xe0ffd0, rimStrength: 0.4 });
  const mDark = toon(0x2e3328, { rimStrength: 0.35 });
  const mIron = toon(0x3e4552, { rim: 0xc8d8ff, rimStrength: 0.4 });
  const mTire = toon(0x2e2a2c, { rim: 0x9a9aa8, rimStrength: 0.3 });
  const mBrass = toon(PAL.brass, { rim: 0xfff0c0, rimStrength: 0.55 });
  const mShellTip = toon(0x5a6a2a);
  const mRed = toon(0xd8322a);
  const mShirt = toon(0xffffff, { map: fabricTex('artillero', {
    camo: CAMO_OLIVE, seed: 83, tile: 4, tileY: 2, folds: 12, seamsU: [0.5], seamsV: [0.2],
    pockets: [{ u: 0.2, v: 0.6, w: 0.09, h: 0.16 }],
    extra: (g, z) => { g.fillStyle = '#e8dcb8'; g.fillRect(z * 0.25, z * 0.26, z * 0.1, z * 0.045); g.fillStyle = '#2a2418'; g.font = `bold ${z * 0.03}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TAPÓN', z * 0.3, z * 0.283, z * 0.09); },
  }) });
  const mSleeve = toon(0xffffff, { map: rep(camo, 0.6, 0.5) });
  const mPants = toon(0xffffff, { map: rep(camo, 0.5, 0.6) });
  const mBoot = toon(0xffffff, { map: bootTex('art', '#3b2b26') }); const mSole = toon(PAL.sole);
  const mSkin = toon(PAL.skinLight, { rim: 0xffe0c8, rimStrength: 0.32 });
  const mBlush = toon(PAL.blush, { rimStrength: 0 });
  const mBrow = toon(0x8a5a2a);
  const mMuff = toon(0xff7a1e, { rim: 0xffe0b0, rimStrength: 0.45 }); const mMuffBand = toon(0x2a2a30);
  const mHelmet = toon(0xffffff, { map: rep(camoTexture(['#7f9142', '#5d6b2c', '#a7a960', '#424a26'], 84), 2, 1), rimStrength: 0.4 });
  const mHelmetRim = toon(0x4f5a28);
  const mCord = toon(0xe8dcb8);

  // ---------- Obús ----------
  const gunS = grp(body, [0.1, 0, -0.04]); gunS.scale.setScalar(1.25);
  const gun = grp(gunS);          // todo el obús (salta al disparar)
  const carriage = grp(gun);
  // eje y ruedas
  mesh(carriage, cyl(0.03, 0.03, 0.56, 12), mDark, [-0.02, 0.17, 0], [Math.PI / 2, 0, 0]);
  const wheels = [];
  for (const sz of [-1, 1]) {
    const w = grp(carriage, [-0.02, 0.17, sz * 0.27]);
    mesh(w, torus(0.13, 0.045, 12, 28), mTire, [0, 0, 0]);
    mesh(w, cyl(0.1, 0.1, 0.05, 22), mOlive, [0, 0, 0], [Math.PI / 2, 0, 0]);
    bake(w, mDark, (q) => {
      mesh(q, cyl(0.04, 0.045, 0.08, 14), mDark, [0, 0, sz * 0.01], [Math.PI / 2, 0, 0]);
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; mesh(q, sph(0.008, 6, 5), mDark, [Math.cos(a) * 0.07, Math.sin(a) * 0.07, sz * 0.027]); }
    }, { outline: 0.005 });
    wheels.push(w);
  }
  // cola partida con arados
  bake(carriage, mOlive, (q) => {
    for (const sz of [-1, 1]) mesh(q, roundedBox(0.5, 0.06, 0.06, 0.02, 2), mOlive, [-0.27, 0.11, sz * 0.09], [0, sz * 0.22, -0.2]);
    mesh(q, roundedBox(0.16, 0.08, 0.24, 0.03, 2), mOlive, [0.0, 0.2, 0]);
  });
  bake(carriage, mDark, (q) => {
    for (const sz of [-1, 1]) {
      mesh(q, roundedBox(0.03, 0.1, 0.1, 0.01, 1), mDark, [-0.5, 0.04, sz * 0.2], [0, sz * 0.22, -0.25]);
      mesh(q, torus(0.025, 0.007, 5, 12), mDark, [-0.45, 0.08, sz * 0.18], [0, sz * 0.22, 0]);
    }
  }, { outline: 0.006 });
  // escudo blindado con ventanilla
  const shield = grp(carriage, [0.06, 0.22, 0]);
  const shGeo = roundedBox(0.03, 0.34, 0.56, 0.012, 2);
  mesh(shield, shGeo, mShield, [0, 0.12, 0], [0, 0, -0.12]);
  mesh(shield, roundedBox(0.03, 0.08, 0.2, 0.01, 1), mShield, [-0.02, 0.32, 0.17], [0, 0, -0.12]);
  rivets(shield, mDark, [[0.02, 0.0, 0.25], [0.02, 0.0, -0.25], [0.05, 0.26, 0.25], [0.05, 0.26, -0.25], [0.035, 0.12, 0.25], [0.035, 0.12, -0.25]], 0.009);
  // cuna y cañón (pivote en los muñones)
  const cradle = grp(carriage, [0.0, 0.3, 0], [0, 0, 0.42]);
  bake(cradle, mSteel, (q) => {
    mesh(q, roundedBox(0.36, 0.08, 0.1, 0.025, 2), mSteel, [0.0, 0.0, 0]);
    for (const sz of [-1, 1]) mesh(q, cyl(0.02, 0.02, 0.4, 10), mSteel, [0.04, 0.06, sz * 0.03], [0, 0, Math.PI / 2]);
  });
  const barrel = grp(cradle, [0, 0.0, 0]);
  mesh(barrel, cyl(0.045, 0.058, 0.6, 20), mSteel, [0.33, 0, 0], [0, 0, -Math.PI / 2]);
  bake(barrel, mIron, (q) => {
    mesh(q, cyl(0.07, 0.07, 0.1, 18), mIron, [0.66, 0, 0], [0, 0, Math.PI / 2]);
    mesh(q, roundedBox(0.04, 0.12, 0.17, 0.01, 1), mIron, [0.66, 0, 0]);
    mesh(q, roundedBox(0.14, 0.12, 0.12, 0.03, 2), mIron, [-0.05, 0, 0]);
    mesh(q, torus(0.058, 0.012, 6, 18), mIron, [0.1, 0, 0], [0, Math.PI / 2, 0]);
    mesh(q, torus(0.05, 0.01, 6, 18), mIron, [0.45, 0, 0], [0, Math.PI / 2, 0]);
  }, { outline: 0.007 });
  mesh(barrel, cyl(0.04, 0.04, 0.012, 16), toon(0x0a0808, { rimStrength: 0 }), [0.712, 0, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.74, 0, 0); barrel.add(muzzle);
  // volante de elevación
  const elev = grp(carriage, [-0.04, 0.3, 0.15]);
  mesh(elev, torus(0.04, 0.008, 6, 18), mRed, [0, 0, 0]);
  mesh(elev, cyl(0.006, 0.006, 0.08, 6), mDark, [0, 0, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
  // pila de obuses
  const shells = grp(body, [-0.45, 0, -0.2]);
  bake(shells, mBrass, (q) => { for (const [x, z, y] of [[0, 0, 0], [0.08, 0.02, 0], [0.04, 0.01, 0.06]]) mesh(q, cyl(0.035, 0.035, 0.12, 14), mBrass, [x, 0.035 + y, z], [Math.PI / 2, 0.3, 0]); });
  bake(shells, mShellTip, (q) => { for (const [x, z, y] of [[0, 0, 0], [0.08, 0.02, 0], [0.04, 0.01, 0.06]]) mesh(q, new THREE.ConeGeometry(0.035, 0.07, 14), mShellTip, [x - 0.03, 0.035 + y, z + 0.09], [Math.PI / 2, 0.3, 0]); });
  // fogonazo y humo
  const mFlash = glow(0xffd36a, 3.2, { transparent: true, depthWrite: false });
  const mCore = glow(0xfff6d8, 4, { transparent: true, depthWrite: false });
  const flash = grp(barrel, [0.78, 0, 0]);
  const fStar = mesh(flash, starGeo(0.2, 0.08, 9), mFlash, [0.03, 0, 0], [0, -0.6, 0]);
  mesh(flash, sph(0.08, 14, 10), mCore, [0.04, 0, 0], [0, 0, 0], [1.8, 1, 1]);
  flash.visible = false;
  const mRing = glow(0xd8d4cc, 1.0, { transparent: true, opacity: 0.8, depthWrite: false });
  const ring = mesh(barrel, puffyTorus(0.08, 0.035, 10, 0.5, 8, 40), mRing, [0.8, 0, 0], [0, Math.PI / 2, 0]);
  ring.userData.noOutline = true; ring.visible = false;
  const smoke = puffs(body, [0.75, 0.7, -0.04], 4, { r: 0.06, up: 0.4, speed: 0.9, color: 0xb0aca4, bright: 0.85, alpha: 0.55, drift: 0.12 });

  // ---------- Artillero Tapón ----------
  const gn = grp(body, [-0.34, 0, 0.3]);
  const gb = grp(gn);
  bootsBaked(gb, { legMat: mPants, bootMat: mBoot, soleMat: mSole, hipY: 0.13, gap: 0.075, legR: 0.052, bootScale: 0.9 });
  const torso = grp(gb, [0, 0.1, 0]);
  mesh(torso, smoothLathe([[0, 0], [0.12, 0], [0.155, 0.04], [0.162, 0.1], [0.15, 0.16], [0.115, 0.2], [0.06, 0.225], [0, 0.23]]), mShirt, [0, 0, 0], [0, 0, 0], [1, 1, 1.06]);
  mesh(torso, torus(0.155, 0.016, 6, 28), toon(0x6a5a32), [0, 0.04, 0], [Math.PI / 2, 0, 0], [1, 1.06, 1]);
  const head = grp(torso, [0.01, 0.38, 0]);
  const R = 0.17;
  mesh(head, sph(R, 28, 20), mSkin, [0, 0, 0], [0, 0, 0], [1.02, 0.95, 1.06]);
  const F = buildFace(head, mSkin, {
    R, ears: false, nostrils: false, eyeSize: 0.048, eyeGap: 0.065, eyeY: 0.05, iris: 0x2a4a6a,
    browMat: mBrow, browY: 0.36, browX: 0.36, browTilt: 0.1, browLen: 0.045, browThick: 0.014,
    noseR: 0.04, noseY: -0.12, blushMat: mBlush, blushY: -0.2, blushSize: 1.3,
    mouth: 'grin', mouthY: -0.42, mouthW: 0.05, mouthH: 0.6,
  });
  // orejeras gigantes
  const muffs = grp(head, [-0.01, 0.0, 0]);
  bake(muffs, mMuff, (q) => { for (const sz of [-1, 1]) { mesh(q, cyl(0.075, 0.07, 0.06, 20), mMuff, [0, -0.01, sz * 0.185], [Math.PI / 2, 0, 0]); mesh(q, sph(0.07, 16, 10), mMuff, [0, -0.01, sz * 0.21], [0, 0, 0], [1, 1, 0.4]); } });
  mesh(muffs, tube([[0, -0.01, 0.18], [-0.02, 0.15, 0.13], [-0.03, 0.21, 0], [-0.02, 0.15, -0.13], [0, -0.01, -0.18]], 0.014, 20, 6), mMuffBand);
  const helmet = helmetM1(head, mHelmet, mHelmetRim, 0.2, [-0.01, 0.1, 0]);
  // cordel de disparo
  const handR = handBaked(gb, mSkin, 0.045, 1);
  const handL = handBaked(gb, mSkin, 0.045, -1);
  const cordGeo = (ax, ay, az) => tube([[ax, ay, az], [ax * 0.5 - 0.06 * 0.5, ay * 0.5 + 0.12, az * 0.5 - 0.15], [-0.04, 0.28, -0.12]], 0.005, 12, 3);
  const cord = mesh(gn, cordGeo(0.2, 0.3, 0), mCord); cord.userData.noOutline = true;
  const shR = new THREE.Object3D(); shR.position.set(0.0, 0.18, 0.14); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0.0, 0.18, -0.14); torso.add(shL);
  const armR = makeArm(gb, shR, handR, mSleeve, mSkin, { r: 0.036, sleeve: 0.55 });
  const armL = makeArm(gb, shL, handL, mSleeve, mSkin, { r: 0.036, sleeve: 0.55 });

  finish(root, 0.011);
  report(root, 'artilleria');

  // ---------- Animación ----------
  const st = actions({ shoot: 0.75, hurt: 0.3, place: 0.42 });
  const V = new THREE.Vector3(), W = new THREE.Vector3();
  let cordKey = '';
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.3 + SPIN, 0); body.scale.set(1, 1, 1);
      gun.position.set(0, 0, 0); gun.rotation.set(0, 0, 0);
      barrel.position.set(0, 0, 0); cradle.rotation.set(0, 0, 0.42);
      wheels.forEach((w) => w.rotation.set(0, 0, 0));
      // --- idle: el artillero se balancea silbando, mira el cielo, ajusta el volante ---
      const br = Math.sin(t * 2.2);
      gn.position.set(-0.34, 0, 0.3); gn.rotation.set(0, 0.35, 0);
      gb.position.set(0, 0, 0); gb.rotation.set(0, 0, 0); gb.scale.set(1, 1, 1);
      torso.rotation.set(br * 0.03, 0, Math.sin(t * 1.1) * 0.04);
      torso.scale.set(1 + br * 0.015, 1 - br * 0.01, 1 + br * 0.015);
      head.rotation.set(Math.sin(t * 0.8) * 0.06, -0.2 + Math.sin(t * 0.5) * 0.25, 0.08 + Math.sin(t * 1.6) * 0.05);
      helmet.position.set(-0.01, 0.1, 0); helmet.rotation.set(0, 0, 0);
      handR.position.set(0.2, 0.3 + Math.sin(t * 2.2) * 0.01, 0.02); handR.rotation.set(-0.3, 0, -0.4);
      handL.position.set(0.13, 0.24, -0.15); handL.rotation.set(0.4, 0, 0.3);
      elev.rotation.set(0, 0, t * 0.6);
      let blink = blinkAt(t, seed), eyeS = 1, mouthS = 0.7 + Math.abs(Math.sin(t * 5)) * 0.4;
      flash.visible = false; ring.visible = false;
      let smokeK = 0;

      const s = st.get('shoot');
      if (s != null) {
        // tirón del cordel
        const pull = kf(s, [[0, 0], [0.1, 1], [0.16, 1], [0.4, 0.2], [0.75, 0]]);
        handR.position.x -= pull * 0.12; handR.position.y += pull * 0.04; handR.rotation.z += pull * 0.6;
        torso.rotation.z += pull * 0.18;
        blink = s < 0.12 ? 0.8 : 0;
        // ¡BUM!
        const rec = kf(s, [[0, 0], [0.11, 0], [0.14, 1], [0.3, 0.75], [0.6, 0.05], [0.75, 0]]);
        barrel.position.x = -rec * 0.2;
        cradle.rotation.z = 0.42 + kf(s, [[0, 0], [0.12, 0], [0.16, 0.1], [0.3, -0.03], [0.45, 0.01], [0.75, 0]]);
        const hop = kf(s, [[0, 0], [0.12, 0], [0.18, 0.07], [0.28, 0], [0.34, 0.015], [0.4, 0], [0.75, 0]]);
        gun.position.y = hop;
        gun.position.x = kf(s, [[0, 0], [0.12, 0], [0.22, -0.09], [0.5, -0.04], [0.75, 0]]);
        gun.rotation.z = kf(s, [[0, 0], [0.12, 0], [0.18, 0.09], [0.3, -0.03], [0.4, 0.01], [0.75, 0]]);
        wheels.forEach((w) => (w.rotation.z = gun.position.x / 0.175));
        const sq = kf(s, [[0, 1], [0.13, 1], [0.17, 0.78], [0.27, 1.12], [0.38, 0.96], [0.5, 1]]);
        gb.scale.set(2 - sq, sq, 2 - sq);
        gb.position.x = kf(s, [[0, 0], [0.13, 0], [0.22, -0.05], [0.75, 0]]);
        helmet.position.y += kf(s, [[0, 0], [0.14, 0], [0.24, 0.22], [0.36, 0.05], [0.44, -0.01], [0.5, 0]]);
        helmet.rotation.z += kf(s, [[0, 0], [0.14, 0], [0.3, 2.2], [0.44, 6.28], [0.75, 6.28]]);
        eyeS = kf(s, [[0, 1], [0.13, 1], [0.17, 1.5], [0.5, 1.3], [0.75, 1]]);
        mouthS = kf(s, [[0, 0.6], [0.13, 0.4], [0.18, 2], [0.5, 1.4], [0.75, 1]]);
        if (s > 0.13 && s < 0.24) {
          flash.visible = true; const u = (s - 0.13) / 0.11;
          flash.scale.setScalar(0.6 + u * 1.2); fStar.rotation.z = u * 0.8;
          mFlash.opacity = 1 - u * 0.6; mCore.opacity = 1 - u;
        }
        if (s > 0.15 && s < 0.6) {
          ring.visible = true; const u = (s - 0.15) / 0.45;
          ring.position.x = 0.8 + u * 0.3; ring.scale.setScalar(0.6 + u * 1.6); mRing.opacity = 0.85 * (1 - u);
        }
        smokeK = kf(s, [[0, 0], [0.15, 0], [0.25, 1], [0.75, 0]]);
      }
      smoke.update(t, smokeK);

      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 50, 9) * 0.025;
        gb.rotation.z += kf(h, [[0, 0], [0.05, 0.16], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]]));
        mouthS = 1.6;
      }
      placePose(body, st.get('place'));
      F.eyes.scale.setScalar(eyeS);
      F.blink(blink);
      F.mouth.scale.set(1, mouthS, 1);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
      // cordel: de la mano al cierre del cañón
      handR.getWorldPosition(V); gn.worldToLocal(V);
      barrel.localToWorld(W.set(-0.1, -0.06, 0.03)); gn.worldToLocal(W);
      const key = V.x.toFixed(3) + V.y.toFixed(3) + W.x.toFixed(3) + W.y.toFixed(3);
      if (key !== cordKey) {
        cordKey = key;
        const mid = V.clone().lerp(W, 0.5); mid.y -= 0.05 * (1 - (st.get('shoot') != null ? kf(st.get('shoot'), [[0, 0], [0.1, 1], [0.3, 0.5], [0.75, 0]]) : 0));
        cord.geometry.dispose();
        cord.geometry = tube([[V.x, V.y, V.z], [mid.x, mid.y, mid.z], [W.x, W.y, W.z]], 0.005, 10, 3);
      }
    },
  };
}

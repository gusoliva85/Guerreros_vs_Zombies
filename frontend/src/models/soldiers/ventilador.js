// "Ventilador Industrial" — ventilador de hangar gigante sobre un carro con ruedas, jaula de rejilla,
// motor con aletas y etiquetas de advertencia; un soldado mecánico (mono con grasa, llave inglesa,
// pelo de punta) lo sujeta del asa. 'shoot' = arranca a toda potencia: aspas borrosas, el carro vibra
// y el mecánico se aferra flameando como una bandera, despeinado (el motor lo retira a los 2 s).
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, makeArm, mitten, legsAndBoots, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, clothTexture,
  fabricTex, smoothLathe, bootTex, laceTex, rivets,
} from './_comun.js';
import { bake, openMouth, setLid, metalTex, hazardTex, SPIN, report } from './_comun2.js';

const FR = 0.3;          // radio del ventilador
const HUB = [0.02, 0.5, -0.06]; // centro del rotor

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const mFrame = toon(0xffffff, { map: metalTex('fanFrame', '#3e6a8a'), rim: 0xd8ecff, rimStrength: 0.45 });
  const mFrameD = toon(0x2a4a62, { rimStrength: 0.4 });
  const mCage = toon(0xc8d0dc, { rim: 0xffffff, rimStrength: 0.5 });
  const mBlade = toon(0xffffff, { map: paintedTexture('fanBlade', 128, (g, s) => {
    g.fillStyle = '#e8e2d0'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#d4202a'; g.fillRect(0, s * 0.8, s, s * 0.2);
    g.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 40; i++) g.fillRect((i * 37) % s, (i * 53) % s, 6, 2);
  }), rimStrength: 0.4, side: THREE.DoubleSide });
  const mMotor = toon(0xffffff, { map: metalTex('fanMotor', '#3a4250', { paint: (g, s) => {
    g.fillStyle = '#f2c418'; g.fillRect(s * 0.1, s * 0.3, s * 0.45, s * 0.3);
    g.fillStyle = '#1c1a1e'; g.font = `900 ${s * 0.1}px Arial Black`; g.fillText('¡NO', s * 0.15, s * 0.43); g.fillText('METER', s * 0.12, s * 0.55);
    g.fillStyle = '#e8e8e8'; g.font = `bold ${s * 0.09}px Arial`; g.fillText('9000 RPM', s * 0.58, s * 0.8);
  } }), rimStrength: 0.45 });
  const mHaz = toon(0xffffff, { map: rep(hazardTex('fan'), 3, 1) });
  const mTire = toon(0x1e1c22, { rimStrength: 0.25 });
  const mRim = toon(0xd4202a, { rimStrength: 0.4 });
  const mMetal = toon(0x8a94a6, { rimStrength: 0.5 });
  const mDark = toon(0x14101a, { rimStrength: 0 });
  const mRed = toon(0xd4202a, { emissive: 0x2a0000, rimStrength: 0.4 });
  const mBlur = toon(0xe8e2d0, { transparent: true, opacity: 0.0, rimStrength: 0.2, depthWrite: false });
  const mLed = glow(0x6aff6a, 2.2);
  // mecánico
  const mOver = toon(0xffffff, { map: fabricTex('mecanico', {
    base: '#6f7d38', seed: 61, seamsU: [0.5], seamsV: [0.2, 0.55], folds: 20,
    pockets: [{ u: 0.25, v: 0.7, w: 0.12, h: 0.12 }],
    extra: (g, z) => {
      g.filter = 'blur(6px)'; g.fillStyle = 'rgba(30,24,20,0.45)';
      for (const [x, y, r] of [[0.1, 0.6, 0.04], [0.35, 0.35, 0.05], [0.7, 0.5, 0.04], [0.2, 0.3, 0.03]]) { g.beginPath(); g.arc(x * z, y * z, r * z, 0, 7); g.fill(); }
      g.filter = 'none';
      g.fillStyle = '#e8dcb8'; g.fillRect(z * 0.13, z * 0.22, z * 0.09, z * 0.04);
      g.fillStyle = '#2a2418'; g.font = `bold ${z * 0.026}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('TUERCAS', z * 0.175, z * 0.241, z * 0.085);
    },
  }) });
  const mSleeve = toon(0xffffff, { map: rep(clothTexture('mecSleeve', '#6f7d38', 'rgba(0,0,0,0.15)', 4), 1, 1) });
  const mSkin = toon(PAL.skinDeep, { rim: 0xffd0a0, rimStrength: 0.32 });
  const mBlush = toon(0xd86a5a, { rimStrength: 0 });
  const mHair = toon(0x2a1a14, { rim: 0xa08070, rimStrength: 0.45 });
  const mBrow = toon(0x1e120c);
  const mGrease = toon(0x2a2420, { rimStrength: 0 });
  const mBoot = toon(0xffffff, { map: bootTex('mec', '#3a2a24') }); const mSole = toon(PAL.sole);
  const mLace = toon(0xffffff, { map: laceTex('mec', '#2e201a', '#c8b890') });
  const mGog = toon(0x2a5a7a, { emissive: 0x0a1a2a, rim: 0xbfefff, rimStrength: 1.0 });
  const mStrap = toon(0x3a3028);
  const mRag = toon(0xd84a3a);
  const mWind = glow(0xffffff, 1.6, { transparent: true, additive: true, depthWrite: false });

  // ---------- Carro con ruedas ----------
  const cart = grp(body);
  mesh(cart, roundedBox(0.4, 0.05, 0.44, 0.015, 2), mFrame, [0, 0.09, -0.06]);
  bake(cart, mHaz, (g) => { for (const z of [0.155, -0.275]) mesh(g, roundedBox(0.4, 0.02, 0.02, 0.006, 1), mHaz, [0, 0.12, z]); }, { outline: 0.004 });
  const wheels = [];
  for (const [x, z] of [[0.15, 0.13], [0.15, -0.25], [-0.15, 0.13], [-0.15, -0.25]]) {
    const w = grp(cart, [x, 0.045, z]);
    mesh(w, torus(0.03, 0.017, 8, 16), mTire);
    mesh(w, cyl(0.022, 0.022, 0.022, 10), mRim, [0, 0, 0], [Math.PI / 2, 0, 0]);
    mesh(w, roundedBox(0.03, 0.05, 0.04, 0.006, 1), mFrameD, [0, 0.035, 0]);
    wheels.push(w);
  }
  // columna y horquilla
  mesh(cart, cyl(0.035, 0.045, 0.24, 14), mFrame, [0.0, 0.23, HUB[2]]);
  mesh(cart, torus(0.04, 0.01, 6, 14), mFrameD, [0, 0.3, HUB[2]], [Math.PI / 2, 0, 0]);
  const yoke = grp(cart, [0, 0.34, HUB[2]]);
  bake(yoke, mFrame, (g) => { for (const sz of [-1, 1]) mesh(g, tube([[0, 0, 0], [-0.02, 0.06, sz * 0.2], [-0.02, 0.16, sz * (FR + 0.03)]], 0.016, 12, 6), mFrame); }, {});
  // ---------- Cabezal ----------
  const headF = grp(cart, HUB);
  const shake = grp(headF);
  // motor trasero con aletas
  mesh(shake, cyl(0.11, 0.12, 0.2, 22), mMotor, [-0.16, 0, 0], [0, 0, Math.PI / 2]);
  bake(shake, mFrameD, (g) => { for (let i = 0; i < 5; i++) mesh(g, torus(0.12, 0.008, 6, 24), mFrameD, [-0.09 - i * 0.035, 0, 0], [0, Math.PI / 2, 0]); }, { outline: 0.004 });
  mesh(shake, sph(0.11, 18, 12), mMotor, [-0.26, 0, 0], [0, 0, 0], [0.45, 1, 1]);
  mesh(shake, cyl(0.006, 0.006, 0.004, 8), mLed, [-0.3, 0.05, 0.0], [0, 0, Math.PI / 2]);
  // cable de alimentación
  mesh(cart, tube([[-0.22, 0.48, HUB[2]], [-0.3, 0.3, 0.0], [-0.22, 0.12, 0.1], [-0.1, 0.1, 0.2]], 0.008, 16, 5), mDark);
  // asas laterales (de donde se aferra el mecánico)
  const handle = grp(shake, [-0.17, -0.02, 0.13]);
  mesh(handle, tube([[0, 0, -0.02], [0, 0, 0.06], [-0.04, 0, 0.12], [-0.12, 0, 0.12]], 0.013, 16, 6), mFrameD);
  mesh(handle, capsule(0.018, 0.06, 4, 10), mRed, [-0.1, 0, 0.12], [0, 0, Math.PI / 2]);
  // jaula: aro exterior, anillos y radios frontales + aro trasero
  mesh(shake, torus(FR + 0.02, 0.018, 8, 40), mFrame, [0.0, 0, 0], [0, Math.PI / 2, 0]);
  bake(shake, mCage, (g) => {
    for (const [r, x] of [[FR, 0.07], [FR * 0.7, 0.09], [FR * 0.42, 0.1]]) mesh(g, torus(r, 0.0055, 5, 36), mCage, [x, 0, 0], [0, Math.PI / 2, 0]);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; mesh(g, tube([[0.1, 0, 0], [0.09, Math.sin(a) * FR * 0.5, Math.cos(a) * FR * 0.5], [0.02, Math.sin(a) * (FR + 0.015), Math.cos(a) * (FR + 0.015)]], 0.0045, 8, 4), mCage); }
    mesh(g, torus(FR * 0.9, 0.006, 5, 36), mCage, [-0.06, 0, 0], [0, Math.PI / 2, 0]);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; mesh(g, tube([[-0.07, Math.sin(a) * 0.1, Math.cos(a) * 0.1], [-0.06, Math.sin(a) * FR * 0.9, Math.cos(a) * FR * 0.9]], 0.0045, 4, 4), mCage); }
  }, { outline: 0.004 });
  // placa central de la rejilla con logotipo
  const badge = mesh(shake, cyl(0.05, 0.05, 0.012, 20), toon(0xffffff, { map: paintedTexture('fanBadge', 128, (g, s) => {
    g.fillStyle = '#d4202a'; g.beginPath(); g.arc(s / 2, s / 2, s / 2, 0, 7); g.fill();
    g.save(); g.translate(s, s); g.rotate(Math.PI); g.fillStyle = '#fff'; g.font = `900 ${s * 0.28}px Arial Black`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VTX', s / 2, s / 2); g.restore();
  }) }), [0.105, 0, 0], [0, 0, -Math.PI / 2]);
  // rotor
  const rotor = grp(shake, [0.02, 0, 0]);
  mesh(rotor, sph(0.05, 16, 12), mRed, [0.01, 0, 0], [0, 0, 0], [0.8, 1, 1]);
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, -0.03); bladeShape.quadraticCurveTo(0.14, -0.1, FR * 0.93, -0.06); bladeShape.quadraticCurveTo(FR, 0.02, FR * 0.9, 0.08); bladeShape.quadraticCurveTo(0.12, 0.08, 0, 0.03);
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1, curveSegments: 10 });
  { const p = bladeGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), a = 0.45; p.setZ(i, p.getZ(i) + y * Math.sin(a) * 0.8); } bladeGeo.computeVertexNormals(); }
  // UV de la extrusión: proyectar a 0..1 para que se vea la punta roja
  { const p = bladeGeo.attributes.position, uv = bladeGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5, p.getX(i) / FR); }
  const bladesG = grp(rotor);
  for (let i = 0; i < 4; i++) {
    const b = mesh(bladesG, bladeGeo, mBlade, [0, 0, 0], [(i / 4) * Math.PI * 2, 0, 0]);
    b.rotation.order = 'XYZ'; b.rotateY(-Math.PI / 2); b.userData.outlineThickness = 0.006;
  }
  const blur = mesh(rotor, cyl(FR * 0.95, FR * 0.95, 0.01, 36), mBlur, [0.0, 0, 0], [0, 0, Math.PI / 2]);
  blur.userData.noOutline = true;
  // líneas de viento
  const winds = [];
  for (let i = 0; i < 4; i++) { const w = mesh(shake, capsule(0.006, 0.18, 3, 6), mWind, [0.3, 0, 0], [0, 0, Math.PI / 2]); w.visible = false; winds.push(w); }

  // ---------- Mecánico ----------
  const mech = grp(body, [-0.24, 0, 0.3], [0, 0.35, 0]);
  mech.scale.setScalar(0.82);
  const mechIn = grp(mech);
  const LB = legsAndBoots(mechIn, { legMat: mOver, bootMat: mBoot, soleMat: mSole, laceMat: mLace, hipY: 0.15, gap: 0.07, legR: 0.05 });
  const legG = [];
  LB.legs.forEach((l, i) => { const g = grp(mechIn, [0, 0.17, (i ? 1 : -1) * 0.07]); legG.push(g); g.attach(l); g.attach(LB.boots[i]); });
  const torso = grp(mechIn, [0, 0.12, 0]);
  mesh(torso, smoothLathe([[0, 0], [0.108, 0.0], [0.142, 0.035], [0.15, 0.1], [0.142, 0.165], [0.115, 0.22], [0.068, 0.258], [0, 0.266]]), mOver, [0, 0, 0], [0, 0, 0], [1, 1, 1.05]);
  // tirantes del mono con botones
  bake(torso, mOver, (g) => { for (const sz of [-1, 1]) mesh(g, tube([[0.14, 0.12, sz * 0.07], [0.12, 0.22, sz * 0.08], [0.04, 0.265, sz * 0.085], [-0.08, 0.23, sz * 0.07]], 0.014, 14, 5), mOver); });
  bake(torso, mMetal, (g) => { for (const sz of [-1, 1]) mesh(g, cyl(0.012, 0.012, 0.008, 10), mMetal, [0.145, 0.13, sz * 0.07], [0, 0, Math.PI / 2]); }, { noOutline: true });
  // llave inglesa en el bolsillo y trapo rojo colgando
  const wrench = grp(torso, [0.08, 0.06, 0.12], [0.3, 0, 0.2]);
  mesh(wrench, roundedBox(0.016, 0.12, 0.008, 0.004, 1), mMetal, [0, 0.03, 0]);
  mesh(wrench, torus(0.018, 0.007, 6, 12, Math.PI * 1.5), mMetal, [0, 0.1, 0], [0, 0, Math.PI * 0.75]);
  const rag = mesh(torso, lumpy(roundedBox(0.012, 0.09, 0.05, 0.006, 2), 0.2, 30), mRag, [-0.04, 0.02, 0.14], [0.2, 0, 0.1]);
  // cabeza
  const neck = grp(torso, [0.01, 0.262, 0]);
  const head = grp(neck, [0, 0.17, 0]);
  const R = 0.19;
  mesh(head, sph(R, 32, 24), mSkin, [0, 0, 0], [0, 0, 0], [1, 0.97, 1.02]);
  const F = buildFace(head, mSkin, {
    R, eyeSize: 0.064, eyeGap: 0.076, eyeY: -0.04, eyeOut: 0.004, pupil: 0.8, iris: 0x2a1a10,
    lidMat: mSkin, lid: 0.5,
    browMat: mBrow, browY: 0.2, browX: 0.4, browLen: 0.055, browThick: 0.016, browTilt: -0.15,
    noseR: 0.036, noseY: -0.22, blushMat: mBlush, earR: 0.055,
    mouth: null,
  });
  const mouth = openMouth(F, { x: -0.04, y: -0.44, w: 0.065, h: 0.04, open: 0.7, roll: 0.15 });
  bake(F.face, mGrease, (g) => { F.place(mesh(g, sph(0.03, 10, 8), mGrease), 0.5, -0.1, -0.008).scale.set(1.4, 0.6, 0.3); F.place(mesh(g, sph(0.02, 8, 6), mGrease), -0.2, 0.42, -0.006).scale.set(1.5, 0.5, 0.3); }, { noOutline: true });
  // pelo de punta (grupo que se despeina)
  const hair = grp(head, [0, 0.0, 0]);
  mesh(hair, new THREE.SphereGeometry(R * 1.03, 26, 12, 0, Math.PI * 2, 0, Math.PI * 0.4), mHair, [-0.01, 0, 0], [0, 0, 0.2]);
  const spikes = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 1.6 - 0.3;
    const sp = grp(hair, [Math.cos(a) * 0.07 - 0.02, R * 0.9, Math.sin(a) * 0.1]);
    mesh(sp, new THREE.ConeGeometry(0.04, 0.12, 8), mHair, [0, 0.05, 0], [0, 0, 0]).userData.outlineThickness = 0.006;
    sp.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5 + 0.2);
    sp.userData.r0 = sp.rotation.clone();
    spikes.push(sp);
  }
  // gafas en la frente
  const gog = grp(head, [0.13, 0.12, 0], [0, 0, -0.6]);
  bake(gog, mStrap, (g) => { mesh(g, roundedBox(0.012, 0.012, 0.03, 0.004, 1), mStrap, [0, 0, 0]); for (const sz of [-1, 1]) mesh(g, cyl(0.035, 0.037, 0.03, 16), mStrap, [0, 0, sz * 0.045], [0, 0, Math.PI / 2]); }, {});
  bake(gog, mGog, (g) => { for (const sz of [-1, 1]) mesh(g, cyl(0.028, 0.028, 0.005, 14), mGog, [0.016, 0, sz * 0.045], [0, 0, Math.PI / 2]); }, { noOutline: true });

  // manos en el asa (en el espacio del asa, para seguir la vibración)
  const handR = mitten(handle, mSkin, 0.046, 1, [-0.07, 0.0, 0.135]);
  const handL = mitten(handle, mSkin, 0.046, -1, [-0.13, 0.0, 0.135]);
  const shR = new THREE.Object3D(); shR.position.set(0.01, 0.21, 0.12); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0.01, 0.21, -0.12); torso.add(shL);
  const mCuff = toon(0x4a5426);
  const armR = makeArm(body, shR, handR, mSleeve, mSkin, { r: 0.034, sleeve: 0.55, cuff: mCuff, cuffAt: 0.53, cuffR: 0.04 });
  const armL = makeArm(body, shL, handL, mSleeve, mSkin, { r: 0.034, sleeve: 0.55, cuff: mCuff, cuffAt: 0.53, cuffR: 0.04 });

  const muzzle = new THREE.Object3D(); muzzle.position.set(0.15, 0, 0); shake.add(muzzle);

  finish(root);
  report(root, 'ventilador');

  // ---------- Animación ----------
  const st = actions({ shoot: 2.0, hurt: 0.3, place: 0.42 });
  let ang = 0;
  return {
    root, muzzle,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.45 + SPIN, 0); body.scale.set(1, 1, 1);
      shake.position.set(0, 0, 0); shake.rotation.set(0, 0, 0);
      cart.position.set(0, 0, 0); cart.rotation.set(0, 0, 0);
      mech.position.set(-0.24, 0, 0.3); mech.rotation.set(0, 0.35, 0);
      mechIn.position.set(0, 0, 0); mechIn.rotation.set(0, 0, 0);
      // --- idle: aspas al ralentí, el mecánico silba y le da palmaditas al motor ---
      let speed = 2.2;
      const br = Math.sin(t * 2.4);
      torso.scale.set(1 + br * 0.012, 1 + br * 0.02, 1 + br * 0.012);
      torso.rotation.set(0, 0, -0.12 + br * 0.015);
      head.rotation.set(Math.sin(t * 0.8) * 0.05, -0.2 + Math.sin(t * 0.45) * 0.15, 0.06 + Math.sin(t * 1.7) * 0.03);
      legG.forEach((g, i) => g.rotation.set(0, 0, 0));
      spikes.forEach((sp, i) => { sp.rotation.copy(sp.userData.r0); sp.rotation.z += Math.sin(t * 3 + i) * 0.04; });
      hair.rotation.set(0, 0, 0);
      rag.rotation.set(0.2 + Math.sin(t * 2) * 0.1, 0, 0.1);
      let blink = blinkAt(t, seed), lid = 0.3, mo = 0.55 + Math.max(0, Math.sin(t * 7)) * 0.15, mw = 0.8;
      F.brows.forEach((b) => { b.position.y = b.userData.baseY; b.rotation.z = b.userData.baseRoll; });
      winds.forEach((w) => (w.visible = false));
      mBlur.opacity = 0;

      // --- máxima potencia ---
      const s = st.get('shoot');
      if (s != null) {
        const pw = kf(s, [[0, 0], [0.08, -0.05], [0.4, 1], [1.85, 1], [2, 0.6]]);
        speed = 2.2 + Math.max(0, pw) * 60;
        // anticipación: el mecánico tira de la cuerda/encendido y se prepara
        const ant = kf(s, [[0, 0], [0.08, 1], [0.16, 0]]);
        mechIn.position.y += ant * -0.02;
        const v = Math.max(0, pw);
        shake.position.set(Math.sin(t * 61) * 0.006 * v, Math.sin(t * 73) * 0.006 * v, Math.sin(t * 57) * 0.004 * v);
        cart.position.x = -v * 0.03 + Math.sin(t * 40) * 0.004 * v;
        mBlur.opacity = Math.min(0.55, v * 0.6);
        // el mecánico flamea: cuerpo horizontal hacia atrás, piernas al aire
        const fly = kf(s, [[0, 0], [0.25, 0], [0.55, 1], [1.85, 1], [2, 0.5]]);
        mech.position.y += fly * (0.22 + Math.sin(t * 22) * 0.02);
        mech.position.x -= fly * 0.2;
        mech.position.z += fly * 0.1;
        mech.rotation.y -= fly * 0.75;
        mechIn.rotation.z = -fly * (0.9 + Math.sin(t * 22) * 0.1);
        mechIn.rotation.x = fly * Math.sin(t * 17) * 0.12;
        legG.forEach((g, i) => { g.rotation.z = fly * Math.sin(t * 26 + i * 2) * 0.35; g.rotation.x = fly * Math.sin(t * 19 + i) * 0.2; });
        torso.rotation.z = -0.12 + fly * 0.1;
        head.rotation.set(Math.sin(t * 30) * 0.06 * v, -0.1, -0.3 * fly);
        hair.rotation.z = fly * 0.5;
        spikes.forEach((sp, i) => { sp.rotation.z = sp.userData.r0.z + v * (0.9 + Math.sin(t * 40 + i) * 0.2); sp.rotation.x = sp.userData.r0.x * (1 - v * 0.6); });
        rag.rotation.set(0.2, 0, 0.1 + fly * 1.3 + Math.sin(t * 35) * 0.3 * fly);
        lid = kf(s, [[0, 0.3], [0.3, 0.8], [1.85, 0.85], [2, 0.4]]);
        mo = 0.6 + v * (0.9 + Math.sin(t * 45) * 0.25); mw = 1 + v * 0.3 + Math.sin(t * 31) * 0.1 * v;
        F.brows.forEach((b) => { b.position.y += v * 0.02; b.rotation.z += v * Math.sin(t * 50) * 0.1; });
        winds.forEach((w, i) => {
          w.visible = v > 0.3;
          const k = (t * 3.2 + i * 0.27) % 1;
          w.position.set(0.2 + k * 0.7, Math.sin(i * 2.1) * 0.18, Math.cos(i * 2.1) * 0.18);
          w.scale.set(1, 0.6 + k * 1.6, 1);
        });
        mWind.opacity = 0.7;
        blink = 0;
      }
      ang += dt * speed;
      rotor.rotation.x = ang;
      bladesG.visible = mBlur.opacity < 0.45;
      const h = st.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        shake.rotation.z += wobble(h, 40, 8) * 0.06;
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]]));
        mo = 1.3; mw = 1.2;
      }
      if (placePose(body, st.get('place'))) blink = Math.max(blink, st.get('place') < 0.15 ? 0.7 : 0);
      setLid(F, 0, Math.max(lid, blink)); setLid(F, 1, Math.max(lid, blink));
      F.blink(blink * 0.5);
      mouth.set(mo, mw);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

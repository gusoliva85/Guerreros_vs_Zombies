// "Cargador de Plasma" — soldado pesado con armadura gris/blanca y neón violeta, mochila-reactor y un
// arma de plasma con horquillas: entre ellas crece un orbe violeta (bucle de ~4 s en idle, con chispas y
// anillos). `shoot` (0.5 s): descarga — destello, retroceso fuerte, el orbe sale y vuelve a cargar desde
// cero. muzzle en el centro del orbe.
import {
  THREE, toon, glow, roundedBox, capsule, PAL,
  mesh, grp, sph, cyl, torus, makeArm, mitten, starGeo, lumpy,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, rivets,
} from './_comun.js';
import { NEON, futMats, trooper, neonTube } from './_futuro.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const M = futMats('plasma', { accent: NEON.violet, accent2: NEON.cyan, base: '#c4c8d2' });
  const mHair = toon(0x2a2030, { rim: 0xc8a0ff, rimStrength: 0.4 });
  const mGlove = toon(0x3a3e4a, { rimStrength: 0.35 });
  const mOrb = glow(0xb890ff, 1.8, { transparent: true, opacity: 0.85, depthWrite: false });
  const mCore = glow(0xf0e0ff, 2.6, { transparent: true, depthWrite: false });
  const mRing = glow(NEON.violet, 1.8, { transparent: true, opacity: 0.7, depthWrite: false, additive: true });
  const mFlash = glow(0xe0c8ff, 3.0, { transparent: true, depthWrite: false, additive: true });

  const H = trooper(body, M, {
    hipY: 0.15, gap: 0.095, legR: 0.062, backpack: true, bootScale: 1.12,
    profile: [[0, 0], [0.13, 0], [0.17, 0.04], [0.185, 0.12], [0.19, 0.19], [0.16, 0.25], [0.09, 0.285], [0, 0.295]],
    torsoScale: [1.05, 1, 1.08], R: 0.175, headY: 0.165,
    face: {
      eyeSize: 0.048, eyeGap: 0.066, eyeY: 0.08, iris: 0x4a2a6a, lidMat: M.skin, lid: 0.5, lidTilt: -0.25,
      browMat: mHair, browY: 0.4, browX: 0.36, browTilt: -0.45, browLen: 0.07, browThick: 0.026,
      noseR: 0.04, noseY: -0.12, earR: 0.046,
      mouth: 'grin', mouthY: -0.44, mouthW: 0.06, mouthH: 0.45,
    },
    shoulder: [0, 0.235, 0.175],
  });
  const { torso, chest, head, F } = H;
  // hombreras más grandes (pesado)
  H.pads.forEach((p) => p.scale.setScalar(1.3));
  // barba de tres días
  const stub = mesh(F.face, new THREE.SphereGeometry(H.R * 1.005, 24, 10, Math.PI * 0.65, Math.PI * 0.7, Math.PI * 0.62, Math.PI * 0.3), toon(0x7a6a70, { transparent: true, opacity: 0.55 }), [0, 0, 0], [0, -Math.PI / 2, 0]);
  stub.userData.noOutline = true;
  // reactor de la mochila (anillo violeta)
  mesh(H.pack, torus(0.05, 0.012, 8, 20), M.neon, [-0.045, 0.0, -0.05], [0, Math.PI / 2, 0]).userData.noOutline = true;

  // ---------- Arma de plasma ----------
  const gun = grp(torso, [0.2, 0.12, 0.06]);
  const rec = grp(gun);
  mesh(rec, roundedBox(0.26, 0.11, 0.12, 0.035, 3), M.armor, [0.02, 0, 0]);
  mesh(rec, roundedBox(0.1, 0.06, 0.08, 0.02, 2), M.dark, [-0.1, -0.06, 0], [0, 0, 0.3]);
  mesh(rec, cyl(0.05, 0.06, 0.06, 18), M.grey, [0.17, 0, 0], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 3; i++) mesh(rec, torus(0.052, 0.008, 6, 20), M.neon, [0.06 + i * 0.035, 0, 0], [0, Math.PI / 2, 0]).userData.noOutline = true;
  rivets(rec, M.grey, [[-0.04, 0.03, 0.062], [0.06, 0.03, 0.062]], 0.007);
  // horquillas
  for (const a of [0, 2.09, 4.19]) {
    const p = grp(rec, [0.2, 0, 0], [a, 0, 0]);
    mesh(p, roundedBox(0.16, 0.02, 0.025, 0.008, 2), M.plate, [0.08, 0.065, 0], [0, 0, -0.15]);
    mesh(p, sph(0.014, 8, 6), M.neon2, [0.16, 0.055, 0]).userData.noOutline = true;
  }
  // cable a la mochila
  neonTube(body, [[-0.15, 0.4, 0.05], [-0.05, 0.25, 0.18], [0.1, 0.25, 0.14]], M.dark, 0.012).userData.noOutline = false;
  // orbe
  const orb = grp(rec, [0.3, 0, 0]);
  const orbM = mesh(orb, lumpy(sph(0.08, 20, 16), 0.08, 12), mOrb); orbM.userData.noOutline = true;
  const core = mesh(orb, sph(0.045, 14, 10), mCore); core.userData.noOutline = true;
  const rings = [0, 1].map((i) => { const r = mesh(orb, torus(0.11, 0.005, 4, 30), mRing, [0, 0, 0], [i * 1.2, i * 0.8, 0]); r.userData.noOutline = true; return r; });
  const sparks = [];
  for (let i = 0; i < 4; i++) { const s = mesh(orb, sph(0.008, 6, 4), mCore); s.userData.noOutline = true; sparks.push(s); }
  const flash = mesh(rec, starGeo(0.18, 0.05, 10), mFlash, [0.32, 0, 0], [0, Math.PI / 2, 0]); flash.userData.noOutline = true; flash.visible = false;
  const muzzle = new THREE.Object3D(); orb.add(muzzle);
  const handR = mitten(rec, mGlove, 0.05, 1, [-0.08, -0.05, 0.07], {});
  const handL = mitten(rec, mGlove, 0.05, -1, [0.1, -0.04, -0.07], {});
  const armR = makeArm(body, H.shR, handR, M.suit, M.suit, { r: 0.047, sleeve: 0.5, sleeveR: 1.2, cuff: M.neon });
  const armL = makeArm(body, H.shL, handL, M.suit, M.suit, { r: 0.047, sleeve: 0.5, sleeveR: 1.2, cuff: M.neon });

  finish(root);

  const S = actions({ shoot: 0.5, hurt: 0.3, place: 0.42 });
  let charge0 = 0; // instante en que empezó la carga actual
  return {
    root, muzzle,
    play: (a) => { const d = S.play(a); if (a === 'shoot') charge0 = S.t + 0.5; return d; },
    update(dt) {
      S.tick(dt);
      const t = S.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.35, 0); body.scale.set(1, 1, 1);
      // --- carga: bucle de 4 s (crece el orbe; cuanto más lleno, más tiembla el arma y más sonríe) ---
      const c = Math.max(0, ((S.t - charge0) % 4) / 4);
      const ch = c * c * (3 - 2 * c);
      orb.scale.setScalar(0.25 + ch * 0.85 + Math.sin(t * 25) * 0.03 * ch);
      orbM.rotation.set(t * 2, t * 3, 0);
      rings.forEach((r, i) => { r.rotation.z = t * (3 + i * 2); r.scale.setScalar(1 + Math.sin(t * 6 + i) * 0.1); });
      sparks.forEach((s, i) => { const a = t * 9 + i * 1.6; s.position.set(Math.cos(a) * 0.1, Math.sin(a * 1.3) * 0.1, Math.sin(a) * 0.1); });
      mOrb.opacity = 0.6 + ch * 0.3;
      const shake = Math.sin(t * 50) * 0.004 * ch;
      gun.position.set(0.21, 0.2 + shake, 0.08); gun.rotation.set(0, 0, 0.22 + Math.sin(t * 1.5) * 0.03);
      torso.rotation.set(0, 0, -0.04 - ch * 0.05 + Math.sin(t * 1.4) * 0.02);
      head.rotation.set(shake * 3, -0.35, -0.1 + ch * 0.05);
      let blink = blinkAt(t, seed), mouthS = 0.5 + ch * 0.6;
      flash.visible = false; rec.position.x = 0;
      const s = S.get('shoot');
      if (s != null) {
        const k = kf(s, [[0, 0], [0.03, 1], [0.2, 0.3], [0.5, 0]]);
        rec.position.x = -k * 0.08; gun.rotation.z += k * 0.35; torso.rotation.z += k * 0.15; body.position.x -= k * 0.03;
        flash.visible = s < 0.15; flash.scale.setScalar(0.5 + s * 6); flash.rotation.x = s * 8;
        orb.scale.setScalar(Math.max(0.01, 1 - s * 8));
        blink = Math.max(blink, k * 0.7); mouthS = 1.3;
      }
      const h = S.get('hurt');
      if (h != null) {
        body.position.z += wobble(h, 55, 9) * 0.03;
        body.rotation.z += kf(h, [[0, 0], [0.05, 0.12], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]])); mouthS = 1.4;
      }
      placePose(body, S.get('place'));
      F.blink(blink);
      F.mouth.scale.set(1, mouthS, 1);
      body.updateWorldMatrix(true, true);
      armR.solve(); armL.solve();
    },
  };
}

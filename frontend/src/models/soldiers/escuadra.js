// "Escuadra Apilable" — una escuadra de soldaditos que se suben uno sobre el casco del otro formando una
// torre cómica y tambaleante (de abajo arriba: el Sargento bigotudo, y cada vez más chiquitos hasta el
// Benjamín con banderín). `setStack(n)` (1..5) muestra n soldados; `shoot` hace disparar a todos en cascada.
// Cada soldadito está "horneado" (≈15 mallas) para que la torre completa quepa en ~80 mallas.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, mitten, limb, stretch, starGeo,
  kf, wobble, blinkAt, nextSeed, actions, finish, easeOutBack,
  fabricTex, smoothLathe, bootTex,
} from './_comun.js';
import { bake, metalTex, woodTex, SPIN, report, qp } from './_comun2.js';
import { bootsBaked } from './_comun3.js';

const SCALES = [1.0, 0.84, 0.72, 0.62, 0.54];
const MAXH = 1.75; // la torre se encoge para no tapar media pantalla
const SKINS = [PAL.skinTan, PAL.skinLight, PAL.skinDeep, 0xf0c090, PAL.skinLight];
const TOP = 0.63; // altura de la coronilla del casco (escala 1)

function trooper(parent, M, i) {
  const g = grp(parent);
  g.scale.setScalar(i === 0 ? 1 : SCALES[i] / SCALES[i - 1]);
  const body = grp(g);
  const skin = toon(SKINS[i], { rim: 0xffe0c8, rimStrength: 0.32 });
  bootsBaked(body, { legMat: M.pants, bootMat: M.boot, soleMat: M.sole, hipY: 0.14, gap: 0.068, legR: 0.05, bootScale: 0.88 });
  const torso = grp(body, [0, 0.11, 0]);
  mesh(torso, smoothLathe([[0, 0], [0.1, 0], [0.13, 0.035], [0.138, 0.1], [0.13, 0.16], [0.105, 0.205], [0.06, 0.232], [0, 0.238]], 20, 24), M.shirt, [0, 0, 0], [0, 0, 0], [1, 1, 1.06]);
  const head = grp(torso, [0.01, 0.39, 0]);
  const R = 0.16;
  bake(head, skin, (q) => {
    mesh(q, sph(R, 24, 18), skin, [0, 0, 0], [0, 0, 0], [1, 0.97, 1.02]);
    for (const sz of [-1, 1]) mesh(q, sph(0.045, 10, 8), skin, [-0.01, -0.01, sz * R * 0.96], [0, 0, 0], [0.6, 1, 0.45]);
    mesh(q, sph(0.036, 12, 10), skin, [R * 0.97, -0.03, 0], [0, 0, 0], [1, 0.85, 1.1]);
  });
  // ojos (blancos + pupilas/cejas horneados) dentro de un grupo para parpadear
  const eyes = grp(head, [R * 0.8, 0.025, 0]);
  bake(eyes, M.white, (q) => { for (const sz of [-1, 1]) mesh(q, sph(0.05, 14, 12), M.white, [0, 0, sz * 0.06], [0, 0, 0], [0.6, 1.15, 1]); }, { outline: 0.006 });
  bake(eyes, M.ink, (q) => {
    for (const sz of [-1, 1]) mesh(q, sph(0.025, 10, 8), M.ink, [0.028, 0.0, sz * 0.056], [0, 0, 0], [0.5, 1.15, 1]);
    for (const sz of [-1, 1]) mesh(q, capsule(0.011, 0.04, 3, 6), M.ink, [0.0, 0.07, sz * 0.06], [Math.PI / 2 + sz * (i === 0 ? 0.3 : -0.2), 0, 0]);
  }, { noOutline: true });
  const mouth = mesh(head, sph(0.032, 14, 10), M.mouth, [R * 0.92, -0.08, 0.01], [0, 0, 0.3], [0.35, 0.6, 1.25]);
  if (i === 0) {
    bake(head, M.hair, (q) => { for (const sz of [-1, 1]) mesh(q, lumpy(capsule(0.026, 0.06, 5, 8), 0.1, 60), M.hair, [R * 1.0, -0.045, sz * 0.04], [sz * 1.25, 0, 0], [1, 1, 0.75]); }, { outline: 0.007 });
  }
  // casco
  const helmet = grp(head, [-0.01, 0.095, 0]);
  bake(helmet, M.helmet, (q) => {
    mesh(q, new THREE.SphereGeometry(0.205, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), M.helmet, [0, 0, 0], [0, 0, 0], [1.02, 0.9, 1]);
    mesh(q, lathe([[0.2, 0.01], [0.222, -0.01], [0.24, -0.026], [0.23, -0.036], [0.198, -0.018]], 24), M.helmet);
  });
  if (i === 4) {
    const fl = grp(helmet, [-0.05, 0.16, 0], [0, 0, 0.15]);
    bake(fl, M.flag, (q) => { mesh(q, cyl(0.006, 0.006, 0.2, 6), M.flag, [0, 0.1, 0]); mesh(q, new THREE.ConeGeometry(0.05, 0.12, 3), M.flag, [-0.05, 0.17, 0], [0, 0, Math.PI / 2], [1, 1, 0.15]); }, { outline: 0.005 });
  }
  const top = new THREE.Object3D(); top.position.set(-0.01, 0.182, 0); helmet.add(top);
  // fusil corto
  const gunP = grp(torso, [0.13, 0.13, 0.06]);
  const gun = grp(gunP);
  bake(gun, M.gun, (q) => {
    mesh(q, roundedBox(0.16, 0.05, 0.04, 0.014, 2), M.gun, [0.04, 0, 0]);
    mesh(q, cyl(0.012, 0.012, 0.15, 10), M.gun, [0.18, 0.012, 0], [0, 0, Math.PI / 2]);
    mesh(q, roundedBox(0.03, 0.07, 0.03, 0.01, 1), M.gun, [0.05, -0.05, 0], [0, 0, -0.2]);
  }, { outline: 0.006 });
  mesh(gun, roundedBox(0.09, 0.06, 0.035, 0.015, 2), M.wood, [-0.07, -0.01, 0], [0, 0, 0.12]);
  const hands = grp(gun);
  bake(hands, skin, (q) => { mitten(q, skin, 0.038, 1, [-0.03, -0.035, 0.035]); mitten(q, skin, 0.038, -1, [0.1, -0.02, -0.03]); }, { outline: 0.006 });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.27, 0.012, 0); gun.add(muzzle);
  const flash = mesh(gun, starGeo(0.08, 0.035, 7), M.flash, [0.28, 0.012, 0], [0, -0.6, 0]); flash.visible = false;
  // brazos (una cápsula por brazo hombro→mano)
  const shR = new THREE.Object3D(); shR.position.set(0, 0.19, 0.115); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0, 0.19, -0.115); torso.add(shL);
  const hR = new THREE.Object3D(); hR.position.set(-0.03, -0.035, 0.035); gun.add(hR);
  const hL = new THREE.Object3D(); hL.position.set(0.1, -0.02, -0.03); gun.add(hL);
  const aR = limb(g, 0.032, M.sleeve), aL = limb(g, 0.032, M.sleeve);
  const A = new THREE.Vector3(), B = new THREE.Vector3();
  const solve = () => {
    for (const [sh, h, a] of [[shR, hR, aR], [shL, hL, aL]]) { sh.getWorldPosition(A); g.worldToLocal(A); h.getWorldPosition(B); g.worldToLocal(B); stretch(a, A, B); }
  };
  return { g, body, torso, head, eyes, mouth, helmet, top, gunP, flash, muzzle, solve, i, popT: null };
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const camo = camoTexture(CAMO_OLIVE, 71);
  const M = {
    shirt: toon(0xffffff, { map: fabricTex('escuadra', {
      camo: CAMO_OLIVE, seed: 71, tile: 4, tileY: 2, folds: 10, seamsU: [0.5], seamsV: [0.25],
      pockets: [{ u: 0.2, v: 0.6, w: 0.09, h: 0.16 }, { u: 0.3, v: 0.6, w: 0.09, h: 0.16 }],
      extra: (g, z) => { g.fillStyle = '#6a5a32'; g.fillRect(0, z * 0.78, z, z * 0.07); g.fillStyle = '#e0aa3c'; g.fillRect(z * 0.23, z * 0.775, z * 0.04, z * 0.08); },
    }) }),
    sleeve: toon(0xffffff, { map: rep(camo, 0.6, 0.5) }),
    pants: toon(0xffffff, { map: rep(camo, 0.5, 0.6) }),
    boot: toon(0xffffff, { map: bootTex('escuadra', '#3b2b26') }), sole: toon(PAL.sole),
    helmet: toon(0xffffff, { map: rep(camoTexture(['#7f9142', '#5d6b2c', '#a7a960', '#424a26'], 72), 2, 1), rimStrength: 0.4 }),
    white: toon(0xe8ecf0, { rimStrength: 0.05 }), ink: toon(0x1a1220, { rimStrength: 0.1 }),
    mouth: toon(PAL.mouth, { rimStrength: 0 }), hair: toon(0x3a2418, { rim: 0x8a6a5a, rimStrength: 0.3 }),
    gun: toon(0xffffff, { map: metalTex('escGun', '#4a5268'), rim: 0xc8d8ff, rimStrength: 0.45 }),
    wood: toon(0xffffff, { map: woodTex('escWood', '#9a6232', '#5e3518') }),
    flag: toon(0xf2c23a, { side: THREE.DoubleSide, rimStrength: 0.3 }),
    flash: glow(0xffd36a, 3.2, { transparent: true, depthWrite: false }),
  };
  const T = [];
  let parent = body;
  for (let i = 0; i < 5; i++) { const tr = trooper(parent, M, i); T.push(tr); parent = tr.top; }

  finish(root, 0.011);
  report(root, 'escuadra');

  let n = 1, gScale = 1;
  const heightOf = (k) => { let hgt = 0; for (let i = 0; i < k; i++) hgt += (TOP + 0.03) * SCALES[i]; return hgt; };
  const setStack = (k) => {
    const nn = Math.max(1, Math.min(5, Math.round(k)));
    for (let i = 0; i < 5; i++) { T[i].g.visible = i < nn; if (i >= n && i < nn) T[i].popT = 0; }
    n = nn;
    return n;
  };
  setStack(+(qp('stack') || 1));
  gScale = Math.min(1, MAXH / heightOf(n));

  const st = actions({ shoot: 0.75, hurt: 0.3, place: 0.42 });
  return {
    root, muzzle: T[0].muzzle, muzzles: T.map((x) => x.muzzle),
    play: st.play, setStack,
    get stack() { return n; },
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.4 + SPIN, 0);
      const want = Math.min(1, MAXH / heightOf(n));
      gScale += (want - gScale) * Math.min(1, dt * 6);
      body.scale.setScalar(gScale);
      const s = st.get('shoot'), h = st.get('hurt'), pl = st.get('place');
      for (const q of T) {
        if (!q.g.visible) continue;
        const i = q.i, ph = i * 0.9;
        // carga: cuanto más abajo y más soldados encima, más se aplasta, suda y tiembla
        const load = (n - 1 - i) / 4;
        const sway = Math.sin(t * (1.6 - i * 0.1) + ph) * (0.03 + i * 0.012) * (n > 1 ? 1 : 0.4);
        q.body.position.set(0, 0, 0); q.body.rotation.set(0, 0, 0);
        const br = Math.sin(t * 2.4 + ph);
        q.body.scale.set(1 + load * 0.08, 1 - load * 0.1 + br * 0.012, 1 + load * 0.08);
        q.torso.rotation.set(sway, 0, sway * 0.6 + Math.sin(t * 13 + i) * 0.012 * load);
        q.head.rotation.set(-sway * 0.6, -0.25, -sway * 0.4 + (i === n - 1 ? 0.06 : -0.06));
        q.helmet.position.set(-0.01, 0.095 - load * 0.05, 0);
        q.gunP.position.set(0.13, 0.13, 0.06);
        q.gunP.rotation.set(0, 0.12, -0.04 + br * 0.03 + Math.sin(t * 13 + i) * 0.015 * load);
        let blink = blinkAt(t, seed + i * 1.3), mouthS = 0.8 + load * 0.6;
        blink = Math.max(blink, load * 0.45);
        q.flash.visible = false;
        if (s != null) {
          const u = s - i * 0.07; // en cascada, como las balas del motor
          if (u >= 0 && u <= 0.4) {
            const kick = kf(u, [[0, 0], [0.04, -0.1], [0.07, 0.6], [0.18, 0.2], [0.3, -0.05], [0.4, 0]]);
            q.gunP.rotation.z += kick; q.gunP.position.x -= kick * 0.05;
            q.torso.rotation.z += kick * 0.25;
            mouthS = 1.6; blink = u < 0.05 ? 0.6 : 0;
            if (u > 0.045 && u < 0.12) { q.flash.visible = true; const w = (u - 0.045) / 0.075; q.flash.scale.setScalar(0.6 + w); q.flash.rotation.z = w; }
          }
        }
        if (h != null) {
          q.body.position.z += wobble(h + i * 0.03, 50, 9) * 0.03;
          blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]])); mouthS = 1.5;
        }
        if (q.popT != null) {
          q.popT += dt;
          const p = Math.min(1, q.popT / 0.42);
          const sy = kf(q.popT, [[0, 0.05], [0.12, 1.25], [0.2, 0.78], [0.29, 1.08], [0.36, 0.97], [0.42, 1]]);
          q.body.scale.y *= sy; q.body.scale.x *= 2 - sy; q.body.scale.z *= 2 - sy;
          q.body.position.y += kf(q.popT, [[0, 0.4], [0.12, 0], [0.42, 0]]);
          if (p >= 1) q.popT = null;
        }
        q.eyes.scale.set(1, Math.max(0.08, 1 - blink), 1);
        q.mouth.scale.set(0.35, 0.6 * mouthS, 1.25);
      }
      if (pl != null) {
        const sy = kf(pl, [[0, 0.05], [0.12, 1.25], [0.2, 0.78], [0.29, 1.08], [0.36, 0.97], [0.42, 1]]);
        const sx = kf(pl, [[0, 0.3], [0.12, 0.82], [0.2, 1.2], [0.29, 0.95], [0.36, 1.02], [0.42, 1]]);
        body.scale.set(sx * gScale, sy * gScale, sx * gScale); body.position.y += kf(pl, [[0, 0.35], [0.12, 0], [0.42, 0]]);
      }
      body.updateWorldMatrix(true, true);
      for (const q of T) if (q.g.visible) q.solve();
    },
  };
}

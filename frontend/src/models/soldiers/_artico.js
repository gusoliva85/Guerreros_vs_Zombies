// Piezas compartidas del Mundo 7 — Frente Ártico: parkas acolchadas de camuflaje nevado, cuellos y
// puños de piel, gorros con orejeras (ushanka original con copo dorado), gorros de lana con pompón,
// capuchas con ribete de piel, bufandas con flecos, narices rojas de frío y aliento de vapor.
// Todo con toon.js y los helpers de _comun*.js (no los modifica).
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy, puffyTorus, starGeo, buildFace, smoothLathe,
  fabricTex, bootTex, limb, stretch,
} from './_comun.js';
import { bake, openMouth, rng } from './_comun2.js';
import { bootsBaked, handBaked, puffs } from './_comun3.js';

export const SNOW_CAMO = ['#dde6ed', '#b2c3d1', '#8ea3b6', '#c9d6e1'];
export const SNOW_CAMO2 = ['#c9d4de', '#a3b4c3', '#7d92a6', '#b8c6d2'];

// ---------- Texturas ----------
/** Piel/pelaje con mechones pintados (repetible). */
export function furTex(key = 'fur', base = '#efe4cf', dark = '#b9a585', light = '#fffaf0') {
  return paintedTexture('arcFur_' + key, 256, (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    const r = rng(9);
    g.lineCap = 'round';
    for (let i = 0; i < 900; i++) {
      const x = r() * s, y = r() * s, l = 6 + r() * 10, a = Math.PI / 2 + (r() - 0.5) * 0.9;
      g.strokeStyle = r() > 0.55 ? dark + 'aa' : light + 'cc'; g.lineWidth = 1.5 + r() * 2;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 3, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  }, { repeat: true });
}
/** Lana tejida con canalé vertical y franjas. */
export function knitTex(key, base = '#c8322e', stripe = '#f4efe4', o = {}) {
  return paintedTexture('arcKnit_' + key, 256, (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    for (const [v0, v1] of o.stripes ?? [[0.42, 0.52], [0.62, 0.68]]) { g.fillStyle = stripe; g.fillRect(0, (1 - v1) * s, s, (v1 - v0) * s); }
    // puntos de tejido en V
    const n = 24, m = 32;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const x = (i + 0.5) * s / n, y = (j + 0.5) * s / m;
      g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(x - 3.5, y - 3); g.lineTo(x, y + 3); g.lineTo(x + 3.5, y - 3); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.13)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x - 3, y - 4); g.lineTo(x, y + 1.5); g.stroke();
    }
    for (let i = 0; i < n; i++) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(i * s / n, 0, 1.5, s); }
  }, { repeat: true });
}
/** Bufanda a rayas. */
export function scarfTex(key, a = '#d8322a', b = '#f4efe4') {
  return knitTex('scarf_' + key, a, b, { stripes: [[0.1, 0.22], [0.4, 0.52], [0.7, 0.82]] });
}
/** Hielo con facetas, burbujas y escarcha. */
export function iceTex(key = 'ice', base = '#bfe8fb', o = {}) {
  return paintedTexture('arcIce_' + key, 256, (g, s) => {
    const gr = g.createLinearGradient(0, 0, s, s); gr.addColorStop(0, '#f2fbff'); gr.addColorStop(0.5, base); gr.addColorStop(1, o.deep ?? '#7cc4ea');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    const r = rng(o.seed ?? 3);
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2;
    for (let i = 0; i < 14; i++) { const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 60); g.stroke(); }
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(r() * s, r() * s, 1 + r() * 2.5, 0, 7); g.fill(); }
    g.filter = 'blur(6px)';
    for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(r() * s, r() * s, 10 + r() * 20, 0, 7); g.fill(); }
    g.filter = 'none';
    if (o.paint) o.paint(g, s, r);
  }, { repeat: !!o.repeat });
}

// ---------- Materiales ----------
/**
 * Juego de materiales árticos por instancia.
 * o: { camo, seed, name, skin, brow, mitt, mittStripe, scarfA, scarfB, boot, pockets, extra, fur, furDark }
 */
export function arcMats(key, o = {}) {
  const camo = o.camo ?? SNOW_CAMO, seed = o.seed ?? 5;
  return {
    parka: toon(0xffffff, { map: fabricTex('arc_' + key, {
      camo, seed, tile: 4, tileY: 2, folds: 16, seamsU: [0.5], seamsV: [0.32, 0.56, 0.8], stitch: 'rgba(90,110,130,0.5)',
      pockets: o.pockets ?? [{ u: 0.14, v: 0.32, w: 0.09, h: 0.13 }, { u: 0.36, v: 0.32, w: 0.09, h: 0.13 }],
      extra: (g, z) => {
        // tapeta central con cremallera
        g.fillStyle = 'rgba(80,96,112,0.35)'; g.fillRect(z * 0.243, 0, z * 0.014, z);
        g.fillStyle = 'rgba(40,46,56,0.6)'; for (let y = 0; y < z; y += 6) g.fillRect(z * 0.246, y, z * 0.008, 3);
        if (o.name) {
          g.fillStyle = '#3a4a5a'; g.fillRect(z * 0.15, z * 0.22, z * 0.085, z * 0.04);
          g.fillStyle = '#f2f6fa'; g.font = `bold ${z * 0.024}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(o.name, z * 0.1925, z * 0.241, z * 0.08);
        }
        // bandera del regimiento ártico (copo) en el hombro del lado cámara
        g.fillStyle = '#2a5a8a'; g.fillRect(z * 0.02, z * 0.16, z * 0.07, z * 0.05);
        g.strokeStyle = '#f2f6fa'; g.lineWidth = 2; const cx = z * 0.055, cy = z * 0.185;
        for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; g.beginPath(); g.moveTo(cx - Math.cos(a) * 9, cy - Math.sin(a) * 9); g.lineTo(cx + Math.cos(a) * 9, cy + Math.sin(a) * 9); g.stroke(); }
        if (o.extra) o.extra(g, z);
      },
    }), rim: 0xdff4ff, rimStrength: 0.32 }),
    sleeve: toon(0xffffff, { map: rep(camoTexture(camo, seed), 0.6, 0.5), rim: 0xdff4ff, rimStrength: 0.3 }),
    pants: toon(0xffffff, { map: rep(camoTexture(o.camo2 ?? SNOW_CAMO2, seed + 1), 0.5, 0.6), rim: 0xdff4ff, rimStrength: 0.3 }),
    fur: toon(0xffffff, { map: rep(furTex(o.furKey ?? 'cream', o.fur ?? '#efe4cf', o.furDark ?? '#b9a585'), 2, 1), rim: 0xffffff, rimStrength: 0.35 }),
    skin: toon(o.skin ?? PAL.skinLight, { rim: 0xffe0c8, rimStrength: 0.32 }),
    nose: toon(0xe0303a, { rim: 0xffc0c0, rimStrength: 0.7, emissive: 0x3a0000 }),
    blush: toon(0xff4f62, { rimStrength: 0 }),
    brow: toon(o.brow ?? 0x5a3a20),
    boot: toon(0xffffff, { map: bootTex('arc_' + (o.bootKey ?? 'a'), o.boot ?? '#5a4232') }),
    sole: toon(PAL.sole),
    mitt: toon(0xffffff, { map: rep(knitTex('mitt_' + key, o.mitt ?? '#c8322e', o.mittStripe ?? '#f4efe4', { stripes: [[0.05, 0.18]] }), 1, 1) }),
    scarf: toon(0xffffff, { map: scarfTex(key, o.scarfA ?? '#d8322a', o.scarfB ?? '#f4efe4') }),
    web: toon(o.web ?? 0x8c9aa6, { rimStrength: 0.3 }),
    brass: toon(PAL.brass, { rimStrength: 0.55 }),
    dark: toon(0x1a1622, { rimStrength: 0 }),
    toggle: toon(0x7a4a26, { rimStrength: 0.4 }),
    furB: toon(0xffffff, { map: rep(furTex('brown', '#8a6440', '#5a3e24', '#c09a70'), 2, 1), rim: 0xffe0c0, rimStrength: 0.3 }),
    snow: toon(0xbccddc, { rim: 0xcfeeff, rimStrength: 0.1 }),
  };
}

// ---------- Prendas ----------
/** Gorro con orejeras (copa acolchada, ala de piel, solapa frontal con copo dorado). */
export function ushanka(head, R, M, o = {}) {
  const h = grp(head, o.p ?? [-0.02, R * 0.36, 0], o.r ?? [0, 0, 0.12]);
  const crownMat = o.crown ?? M.sleeve;
  const fur = o.furMat ?? M.fur;
  mesh(h, lumpy(new THREE.SphereGeometry(R * 1.07, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), 0.025, 22), crownMat, [0, 0, 0], [0, 0, 0], [1.02, 0.8, 1.02]);
  mesh(h, lumpy(torus(R * 1.06, 0.04, 10, 44), 0.1, 46), fur, [0, 0.005, 0], [Math.PI / 2, 0, 0]);
  // solapa frontal levantada (gruesa)
  const fl = R * 1.08;
  mesh(h, lathe([[fl, 0], [fl + 0.03, 0.0], [fl + 0.045, 0.06], [fl + 0.02, 0.125], [fl - 0.012, 0.12], [fl - 0.01, 0.02]], 18, Math.PI / 2 - 0.85, 1.7), fur, [0, 0.01, 0], [0, 0, 0.18]);
  const badge = grp(h, [fl + 0.035, 0.085, 0], [0, Math.PI / 2, 0.18]);
  mesh(badge, cyl(0.03, 0.03, 0.008, 18), o.badgeBg ?? toon(0x2a5a8a, { rimStrength: 0.3 }), [0, 0, 0], [Math.PI / 2, 0, 0]);
  mesh(badge, starGeo(0.026, 0.009, 6), M.brass, [0, 0, 0.006]).userData.noOutline = true;
  const flaps = [];
  for (const s of [-1, 1]) {
    const piv = grp(h, [-0.01, 0.0, s * R * 1.0]);
    mesh(piv, lumpy(capsule(0.056, 0.075, 6, 12), 0.05, 40, s + 3), fur, [0.0, -0.075, s * 0.014], [0, 0, 0], [1, 1, 0.42]);
    flaps.push(piv);
  }
  return { g: h, flaps, badge };
}
/** Gorro de lana con pompón, vuelta y orejeras tejidas con trenzas. */
export function beanie(head, R, M, mat, o = {}) {
  const h = grp(head, o.p ?? [-0.02, R * 0.42, 0], o.r ?? [0, 0, 0.16]);
  mesh(h, new THREE.SphereGeometry(R * 0.98, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), mat, [0, 0, 0], [0, 0, 0], [1.02, 0.92, 1.02]);
  mesh(h, torus(R * 0.98, 0.03, 10, 44), mat, [0, 0.0, 0], [Math.PI / 2, 0, 0], [1, 1, 1.2]);
  const pom = grp(h, [-0.02, R * 0.94, 0]);
  mesh(pom, lumpy(sph(0.062, 16, 12), 0.22, 60), o.pomMat ?? M.fur);
  const flaps = [];
  for (const s of [-1, 1]) {
    const piv = grp(h, [-0.005, -0.01, s * R * 0.98]);
    mesh(piv, new THREE.ConeGeometry(0.06, 0.12, 14, 1), mat, [0, -0.055, s * 0.01], [Math.PI, 0, 0], [1, 1, 0.4]);
    mesh(piv, tube([[0, -0.11, s * 0.01], [0.005, -0.16, s * 0.014], [-0.005, -0.21, s * 0.012]], 0.008, 8, 5), o.braidMat ?? mat).userData.outlineThickness = 0.005;
    mesh(piv, lumpy(sph(0.018, 8, 6), 0.2, 80), o.pomMat ?? M.fur, [-0.005, -0.22, s * 0.012]).userData.outlineThickness = 0.005;
    flaps.push(piv);
  }
  return { g: h, flaps, pom };
}
/** Capucha de parka con ribete de piel enmarcando la cara. */
export function furHood(head, R, M, o = {}) {
  const h = grp(head, [0, 0, 0]);
  const a = o.open ?? 1.12;
  mesh(h, lumpy(new THREE.SphereGeometry(R * 1.16, 28, 18, Math.PI + a, Math.PI * 2 - 2 * a, 0, Math.PI * 0.8), 0.02, 25), o.mat ?? M.parka, [-0.01, 0.0, 0], [0, 0, 0], [1.02, 1.05, 1.02]);
  const ruff = mesh(h, puffyTorus(R * 0.9, 0.04, 18, 0.45, 10, 72), M.fur, [R * 0.5, 0.01, 0], [0, Math.PI / 2, 0], [1.0, 1.08, 1]);
  return { g: h, ruff, flaps: [] };
}
/** Bufanda de lana con nudo y dos puntas con flecos que ondean. Devuelve { g, tails }. */
export function scarf(parent, mat, p = [0, 0, 0], o = {}) {
  const g = grp(parent, p);
  const rr = o.r ?? 0.1;
  mesh(g, lumpy(torus(rr, 0.038, 10, 34), 0.08, 34), mat, [0, 0, 0], [Math.PI / 2, 0, 0], [1, 1.05, 1]);
  mesh(g, lumpy(sph(0.04, 12, 10), 0.1, 40), mat, [rr * 0.72, -0.012, rr * 0.7]);
  const tails = [];
  for (const i of [0, 1]) {
    const piv = grp(g, [rr * 0.72 + i * 0.012, -0.02, rr * 0.7 + i * 0.02]);
    const len = i ? 0.13 : 0.17;
    mesh(piv, roundedBox(0.058, len, 0.02, 0.009, 2), mat, [0, -len / 2, 0], [0, 0.6 - i * 0.4, 0]);
    // flecos horneados
    bake(piv, mat, (t) => { for (let k = 0; k < 4; k++) mesh(t, capsule(0.0045, 0.022, 2, 4), mat, [(k - 1.5) * 0.013 * Math.cos(0.6 - i * 0.4), -len - 0.012, -(k - 1.5) * 0.013 * Math.sin(0.6 - i * 0.4)]); }, { outline: 0.003 });
    tails.push(piv);
  }
  return { g, tails };
}
/** Montoncito de nieve a los pies (1 malla). */
export function snowPatch(parent, M, r = 0.3, p = [0, 0, 0], seed = 1) {
  const m = mesh(parent, lumpy(sph(r, 24, 8), 0.12, 14, seed), M.snow, p, [0, 0, 0], [1, 0.07, 0.9]);
  m.userData.outlineThickness = 0.006;
  return m;
}

// ---------- Brazo con manga acolchada y puño de piel ----------
export function arcArm(parent, shoulder, hand, M, o = {}) {
  const r = o.r ?? 0.036, sleeve = o.sleeve ?? 0.6;
  const sl = limb(parent, r * (o.sleeveR ?? 1.5), o.sleeveMat ?? M.sleeve);
  const fa = limb(parent, r * 0.9, o.foreMat ?? M.mitt);
  const cf = mesh(parent, puffyTorus(r * 1.35, r * 0.55, 9, 0.5, 8, 30), M.fur);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), Mv = new THREE.Vector3(), D = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  return {
    sleeve: sl, fore: fa, cuff: cf,
    solve() {
      shoulder.getWorldPosition(A); parent.worldToLocal(A);
      hand.getWorldPosition(B); parent.worldToLocal(B);
      Mv.lerpVectors(A, B, sleeve);
      stretch(sl, A, Mv);
      D.lerpVectors(A, B, sleeve * 0.9);
      stretch(fa, D, B);
      cf.position.lerpVectors(A, B, sleeve);
      D.subVectors(B, A).normalize(); cf.quaternion.setFromUnitVectors(Z, D);
    },
  };
}

// ---------- Soldado ártico completo ----------
/**
 * Piernas con botas de piel, parka acolchada con cuello de piel, cinturón, cabeza con cara
 * (nariz roja, mejillas de frío), boca abierta expresiva, bufanda, gorro y aliento de vapor.
 * o: { girth, R, prof, face:{...buildFace}, mouth:{...openMouth}, hat:'ushanka'|'beanie'|'hood'|null, hatMat,
 *      scarf:false|{...}, breath:false, belt:false, bootScale, hem:bool }
 */
export function arctic(body, M, o = {}) {
  const g = o.girth ?? 1, gap = 0.074 * g, bs = o.bootScale ?? 1.1;
  const legs = bootsBaked(body, { legMat: M.pants, bootMat: M.boot, soleMat: M.sole, hipY: 0.15, gap, legR: 0.056 * Math.sqrt(g), bootScale: bs });
  bake(body, M.fur, (t) => { for (const s of [-1, 1]) mesh(t, puffyTorus(0.064, 0.024, 10, 0.5, 8, 40), M.fur, [0.012 - 0.008 * bs, 0.128 * bs, s * gap], [Math.PI / 2, 0, 0], bs); }, { outline: 0.007 });
  const torso = grp(body, [0, 0.12, 0]);
  const chest = grp(torso);
  const prof = o.prof ?? [[0, -0.03], [0.13, -0.03], [0.166, 0.02], [0.177, 0.1], [0.168, 0.17], [0.14, 0.224], [0.086, 0.26], [0, 0.27]];
  const top = prof[prof.length - 1][1];
  const ts = [g, 1, g * 1.05];
  const torsoMesh = mesh(chest, smoothLathe(prof), M.parka, [0, 0, 0], [0, 0, 0], ts);
  // dobladillo de piel
  if (o.hem !== false) mesh(chest, puffyTorus(prof[1][0] + 0.005, 0.024, 20, 0.45, 8, 56), M.fur, [0, prof[1][1] + 0.008, 0], [Math.PI / 2, 0, 0], [g, g * 1.05, 1]);
  // cuello de piel (capucha bajada)
  mesh(chest, puffyTorus(0.098, 0.04, 14, 0.42, 10, 48), M.fur, [-0.012, top - 0.02, 0], [Math.PI / 2, 0, 0], [1.05, 1.1, 1]);
  // cinturón + hebilla
  let buckle = null;
  if (o.belt !== false) {
    mesh(torso, torus(0.172, 0.017, 8, 40), M.web, [0, 0.055, 0], [Math.PI / 2, 0, 0], [g, g * 1.05, 1]);
    buckle = mesh(torso, roundedBox(0.022, 0.044, 0.06, 0.01, 2), M.brass, [0.172 * g + 0.012, 0.055, 0]);
  }
  // botones de madera (trenca) horneados
  bake(chest, M.toggle, (t) => {
    for (const y of [0.115, 0.165, 0.205]) {
      let rad = 0; for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) { const a = prof[i - 1], b = prof[i]; rad = a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); break; }
      mesh(t, capsule(0.008, 0.026, 3, 6), M.toggle, [rad * g + 0.006, y, 0], [Math.PI / 2, 0, 0]);
    }
  }, { outline: 0.004 });
  // cabeza
  const neck = grp(torso, [0.01, top - 0.006, 0]);
  const R = o.R ?? 0.19;
  const head = grp(neck, [0, R * 0.9, 0]);
  const skull = mesh(head, sph(R, 32, 24), M.skin, [0, 0, 0], [0, 0, 0], [1, 0.97, 1.02]);
  const F = buildFace(head, M.skin, Object.assign({
    R, eyeSize: 0.064, eyeGap: 0.078, eyeY: -0.02, eyeOut: 0.004, pupil: 0.8, lidMat: M.skin, lid: 0.5,
    mouth: null, ears: false, noseMat: M.nose, noseR: 0.036, noseY: -0.2, nostrils: false,
    blushMat: M.blush, blushY: -0.2, blushSize: 1.25,
    browMat: M.brow, browY: 0.3, browX: 0.4, browLen: 0.06, browThick: 0.017,
  }, o.face || {}));
  if (F.nose) { F.nose.scale.set(1.15, 1.0, 1.05); F.nose.userData.outlineThickness = 0.008; }
  const mouth = o.mouth === false ? null : openMouth(F, Object.assign({ y: -0.43, w: 0.052, h: 0.034, open: 0.6, bottomTeeth: false }, o.mouth || {}));
  // hombros
  const shR = new THREE.Object3D(); shR.position.set(0.01, top * 0.8, 0.135 * g); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0.01, top * 0.8, -0.135 * g); torso.add(shL);
  // bufanda
  const sc = o.scarf === false ? null : scarf(chest, M.scarf, [0.012, top - 0.005, 0], o.scarf || {});
  // gorro
  let hat = null;
  if (o.hat === 'ushanka') hat = ushanka(head, R, M, o.hatOpts || {});
  else if (o.hat === 'beanie') hat = beanie(head, R, M, o.hatMat, o.hatOpts || {});
  else if (o.hat === 'hood') hat = furHood(head, R, M, o.hatOpts || {});
  // aliento
  const breath = o.breath === false ? null : puffs(head, [R * 0.98, -R * 0.42, 0.02], 3, { r: 0.028, up: 0.1, drift: 0.24, speed: 0.55, alpha: 0.55, bright: 1.0, color: 0xf2f8ff });
  const seedPh = (o.seed ?? 0) * 1.3;
  return {
    legs, torso, chest, torsoMesh, neck, head, skull, F, mouth, shR, shL, R, scarf: sc, hat, breath, buckle, top,
    /** Bucle de frío: orejeras, puntas de la bufanda al viento y aliento por ciclos. k = intensidad del aliento. */
    idle(t, k = 1, wind = 1) {
      if (hat) hat.flaps.forEach((f, i) => { const s = i ? 1 : -1; f.rotation.set(s * (0.08 + Math.sin(t * 2.6 + i) * 0.08 * wind), 0, Math.sin(t * 3.1 + i * 1.7) * 0.1 * wind); });
      if (sc) sc.tails.forEach((p, i) => { p.rotation.set(Math.sin(t * 3.3 + i * 1.3 + seedPh) * 0.12 * wind + 0.1, 0, -0.15 - Math.abs(Math.sin(t * 2.1 + i)) * 0.25 * wind); });
      if (breath) { const ph = (t * 0.5 + seedPh) % 1; breath.update(t, k * (ph < 0.6 ? Math.sin((ph / 0.6) * Math.PI) : 0) + 0.12 * k); }
    },
  };
}

export { bake, handBaked, puffs, glow };

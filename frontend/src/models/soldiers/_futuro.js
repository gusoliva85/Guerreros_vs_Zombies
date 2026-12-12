// Piezas compartidas para los soldados del Mundo 5 (Base Futurista): armaduras blancas/grises con
// neón cian y magenta, casco abierto (para ver la cara), visor holográfico, mochilas y paneles.
// Todo se apoya en _comun.js y toon.js (mismo estilo caricatura, contorno y sombras).
import {
  THREE, toon, glow, roundedBox, capsule, paintedTexture, PAL,
  mesh, grp, sph, cyl, lathe, torus, rep, smoothLathe, humanoid, fabricTex, rivets, makeArm, mitten,
} from './_comun.js';

export const NEON = { cyan: 0x36e8ff, magenta: 0xff3ad8, violet: 0xa070ff, orange: 0xff8a2a, green: 0x8aff4a, red: 0xff3060, yellow: 0xffd84a };
const hex = (c) => '#' + new THREE.Color(c).getHexString();

/** Textura de placa de armadura: paneles con juntas, tornillos, raspones y una franja de neón. */
export function armorTex(key, o = {}) {
  return paintedTexture('arm_' + key, 512, (g, s) => {
    g.fillStyle = o.base ?? '#d2d6dc'; g.fillRect(0, 0, s, s);
    // degradado pintado (oclusión arriba/abajo)
    const vg = g.createLinearGradient(0, 0, 0, s);
    vg.addColorStop(0, 'rgba(0,0,0,0.16)'); vg.addColorStop(0.2, 'rgba(0,0,0,0)'); vg.addColorStop(0.55, 'rgba(255,255,255,0.06)'); vg.addColorStop(1, 'rgba(0,0,0,0.24)');
    g.fillStyle = vg; g.fillRect(0, 0, s, s);
    // juntas de paneles
    g.strokeStyle = 'rgba(40,46,60,0.55)'; g.lineWidth = 3;
    for (const u of o.panelsU ?? [0.25, 0.5, 0.75]) { g.beginPath(); g.moveTo(u * s, 0); g.lineTo(u * s, s); g.stroke(); }
    for (const v of o.panelsV ?? [0.3, 0.7]) { g.beginPath(); g.moveTo(0, (1 - v) * s); g.lineTo(s, (1 - v) * s); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1.5;
    for (const u of o.panelsU ?? [0.25, 0.5, 0.75]) { g.beginPath(); g.moveTo(u * s + 3, 0); g.lineTo(u * s + 3, s); g.stroke(); }
    // tornillos
    for (const u of o.panelsU ?? [0.25, 0.5, 0.75]) for (const v of [0.12, 0.88]) {
      g.fillStyle = 'rgba(60,66,80,0.7)'; g.beginPath(); g.arc(u * s + 12, (1 - v) * s, 4, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(u * s + 11, (1 - v) * s - 1, 1.5, 0, 7); g.fill();
    }
    // raspones
    g.strokeStyle = 'rgba(70,70,80,0.3)'; g.lineWidth = 1.2;
    for (let i = 0; i < 30; i++) { const x = (i * 131.7) % s, y = (i * 71.3) % s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + (i % 5) * 3, y + 2 - (i % 3)); g.stroke(); }
    // franja de neón pintada (se ve aunque no brille)
    if (o.stripe) {
      g.fillStyle = hex(o.stripe); g.globalAlpha = 0.9;
      for (const v of o.stripeV ?? [0.5]) g.fillRect(0, (1 - v) * s - 5, s, 10);
      g.globalAlpha = 1;
    }
    if (o.extra) o.extra(g, s);
  });
}

/** Juego de materiales por instancia. accent/accent2 = colores de neón. */
export function futMats(key, o = {}) {
  const accent = o.accent ?? NEON.cyan, accent2 = o.accent2 ?? NEON.magenta;
  return {
    accent, accent2,
    armor: toon(0xffffff, { map: armorTex(key, { base: o.base ?? '#d4d8de', stripe: accent, stripeV: [0.48], extra: o.extra }), rim: 0xc8f4ff, rimStrength: 0.35 }),
    plate: toon(o.plate ?? 0xd0d4dc, { rim: 0xd8f8ff, rimStrength: 0.4 }),
    grey: toon(o.grey ?? 0x737b8a, { rim: 0xb8e8ff, rimStrength: 0.35 }),
    dark: toon(0x2a2e3a, { rim: 0x6ad8ff, rimStrength: 0.4 }),
    suit: toon(0xffffff, { map: fabricTex('fut_' + key, { base: o.suit ?? '#3c4250', seed: key.length + 3, folds: 12, seamsU: [0.5], stitch: 'rgba(120,230,255,0.35)' }) }),
    neon: glow(accent, 1.5),
    neon2: glow(accent2, 1.5),
    neonSoft: glow(accent, 1.0, { transparent: true, opacity: 0.35, depthWrite: false, additive: true }),
    visor: toon(o.visorColor ?? 0x2ad0f0, { transparent: true, opacity: 0.45, rim: 0xffffff, rimStrength: 0.9, emissive: 0x0a3a4a }),
    boot: toon(0x4a5060, { rim: 0x9ae8ff, rimStrength: 0.35 }),
    sole: toon(0x1e2028),
    skin: toon(o.skin ?? 0xf2c49a, { rim: 0xffe0c8, rimStrength: 0.3 }),
  };
}

/** Bota futurista (sustituye a legsAndBoots): caña de placas, puntera redondeada y franja de neón. */
function futBoot(body, M, x, z, sc) {
  const bt = grp(body, [x, 0, z]); bt.scale.setScalar(sc);
  mesh(bt, cyl(0.058, 0.052, 0.09, 18), M.plate, [-0.006, 0.09, 0]);
  mesh(bt, roundedBox(0.17, 0.075, 0.11, 0.036, 3), M.boot, [0.02, 0.045, 0]);
  mesh(bt, sph(0.056, 16, 12), M.boot, [0.075, 0.042, 0], [0, 0, 0], [0.75, 0.65, 0.98]);
  mesh(bt, roundedBox(0.19, 0.024, 0.122, 0.011, 2), M.sole, [0.024, 0.012, 0]);
  mesh(bt, torus(0.059, 0.006, 6, 24), M.neon, [-0.006, 0.12, 0], [Math.PI / 2, 0, 0]).userData.noOutline = true;
  return bt;
}

/**
 * Soldado futurista con armadura. o: igual que humanoid + { R, face, legR, hipY, gap, torsoScale, profile,
 * shoulderPads(bool), backpack(bool), helmet:'open'|'cap'|null, bootScale }.
 * Devuelve lo de humanoid + { helmet, visor, pads, pack, boots }.
 */
export function trooper(body, M, o = {}) {
  const hipY = o.hipY ?? 0.16, gap = o.gap ?? 0.085, legR = o.legR ?? 0.056;
  const H = humanoid(body, {
    legMat: M.suit, bootMat: M.boot, soleMat: M.sole, hipY: 0.02, gap, legR: 0.0001, bootScale: 0.0001,
    torsoY: o.torsoY ?? hipY - 0.03, torsoMat: o.torsoMat ?? M.suit, profile: o.profile, torsoScale: o.torsoScale,
    R: o.R ?? 0.18, skinMat: M.skin, headY: o.headY ?? 0.17, face: o.face, shoulder: o.shoulder,
  });
  // humanoid crea piernas/botas mínimas: las ocultamos y ponemos las nuestras
  for (const m of [...H.L.legs, ...H.L.boots]) m.visible = false;
  const legs = [], boots = [];
  for (const s of [-1, 1]) {
    legs.push(mesh(body, capsule(legR, Math.max(0.01, hipY - 0.09), 6, 14), M.suit, [0, hipY * 0.5 + 0.06, s * gap]));
    mesh(body, sph(legR * 0.95, 14, 10), M.plate, [legR * 0.7, hipY * 0.62 + 0.02, s * gap], [0, 0, 0], [0.6, 0.85, 1.0]);
    boots.push(futBoot(body, M, 0.012, s * gap, o.bootScale ?? 1));
  }
  H.L.legs = legs; H.L.boots = boots;
  const prof = o.profile ?? [[0, 0], [0.11, 0.0], [0.15, 0.04], [0.16, 0.11], [0.15, 0.18], [0.12, 0.235], [0.07, 0.27], [0, 0.28]];
  const top = prof[prof.length - 1][1];
  const ts = o.torsoScale ?? [1, 1, 1.05];
  // peto blindado (frente), placa trasera, cinturón con hebilla de neón, collar
  if (o.chestPlate !== false) {
    const pp = prof.slice(2, prof.length - 1).map(([r, y]) => [r + 0.014, y]);
    mesh(H.chest, smoothLathe(pp, 16, 20, Math.PI / 2 - 1.1, 2.2), o.plateMat ?? M.armor, [0, 0, 0], [0, 0, 0], ts);
    mesh(H.chest, smoothLathe(pp, 16, 16, Math.PI * 1.5 - 0.9, 1.8), M.plate, [0, 0, 0], [0, 0, 0], ts);
  }
  mesh(H.torso, torus(prof[1][0] + 0.035, 0.02, 8, 32), M.grey, [0, 0.03, 0], [Math.PI / 2, 0, 0], [ts[0], ts[2], 1]);
  mesh(H.torso, roundedBox(0.02, 0.045, 0.07, 0.01, 2), M.dark, [prof[1][0] + 0.05, 0.03, 0]);
  mesh(H.torso, roundedBox(0.006, 0.02, 0.045, 0.003, 1), M.neon, [prof[1][0] + 0.061, 0.03, 0]).userData.noOutline = true;
  mesh(H.chest, torus(0.075, 0.02, 8, 24), M.grey, [0.01, top - 0.005, 0], [Math.PI / 2, 0, 0]);
  // hombreras
  const pads = [];
  if (o.shoulderPads !== false) for (const s of [-1, 1]) {
    const p = grp(H.chest, [0, top - 0.05, s * (o.shoulder?.[2] ?? 0.15)]);
    mesh(p, new THREE.SphereGeometry(0.075, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), M.armor, [0, 0, 0], [s * 0.35, 0, 0], [1.1, 0.75, 1]);
    mesh(p, torus(0.074, 0.006, 5, 24), M.neon, [0, 0.0, 0], [Math.PI / 2 + s * 0.35, 0, 0], [1.1, 1, 1]).userData.noOutline = true;
    pads.push(p);
  }
  // mochila de energía
  let pack = null;
  if (o.backpack) {
    pack = grp(H.chest, [-0.17, top * 0.55, 0]);
    mesh(pack, roundedBox(0.08, 0.17, 0.2, 0.03, 3), M.plate);
    mesh(pack, cyl(0.028, 0.028, 0.15, 14), M.dark, [-0.04, 0.0, 0.06]);
    mesh(pack, cyl(0.02, 0.02, 0.12, 12), M.neon, [-0.06, 0.0, 0.06]).userData.noOutline = true;
    mesh(pack, roundedBox(0.012, 0.04, 0.12, 0.004, 1), M.neon2, [-0.042, 0.05, -0.03]).userData.noOutline = true;
  }
  // casco abierto con banda de neón y visor holográfico levantado
  let helmet = null, visor = null;
  const R = H.R;
  if (o.helmet !== null) {
    helmet = grp(H.head, [-0.012, R * 0.12, 0], [0, 0, 0.06]);
    mesh(helmet, new THREE.SphereGeometry(R * 1.1, 32, 16, -Math.PI * 0.55, Math.PI * 1.1, 0, Math.PI * 0.6), M.armor, [0, 0, 0], [0, 0, 0], [1.04, 1.0, 1.04]);
    mesh(helmet, new THREE.SphereGeometry(R * 1.1, 32, 8, Math.PI * 0.55, Math.PI * 0.9, 0, Math.PI * 0.3), M.armor, [0, 0, 0], [0, 0, 0], [1.04, 1.0, 1.04]);
    mesh(helmet, torus(R * 0.99, 0.009, 6, 40, Math.PI * 2), M.neon, [0, R * 0.55, 0], [Math.PI / 2, 0, 0], [1.05, 1.05, 1]).userData.noOutline = true;
    for (const s of [-1, 1]) {
      mesh(helmet, cyl(0.045, 0.045, 0.03, 18), M.grey, [-0.005, -0.02, s * R * 1.1], [Math.PI / 2, 0, 0]);
      mesh(helmet, cyl(0.022, 0.022, 0.034, 14), M.neon2, [-0.005, -0.02, s * R * 1.1], [Math.PI / 2, 0, 0]).userData.noOutline = true;
    }
    mesh(helmet, cyl(0.004, 0.004, 0.12, 6), M.grey, [-0.06, R * 1.1, -R * 0.6], [0.3, 0, 0.2]).userData.noOutline = true;
    mesh(helmet, sph(0.012, 8, 6), M.neon2, [-0.07, R * 1.1 + 0.06, -R * 0.62]).userData.noOutline = true;
    visor = grp(helmet, [0, -0.02, 0]);
    mesh(visor, new THREE.SphereGeometry(R * 1.16, 28, 8, -Math.PI * 0.32, Math.PI * 0.64, Math.PI * 0.18, Math.PI * 0.22), M.visor, [0, 0, 0], [0, 0, -0.75], [1.04, 1, 1.04]).userData.noOutline = true;
  }
  return { ...H, helmet, visor, pads, pack, boots, legs };
}

/** Línea de neón (tubo) entre puntos. */
export function neonTube(parent, pts, mat, r = 0.006) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const m = mesh(parent, new THREE.TubeGeometry(c, Math.max(8, pts.length * 6), r, 6, false), mat);
  m.userData.noOutline = true;
  return m;
}

/** Material holográfico (aditivo, semitransparente). */
export const holo = (color, opacity = 0.45, intensity = 1.2) => glow(color, intensity, { transparent: true, opacity, depthWrite: false, additive: true });

/** Textura de pantalla holográfica con líneas de escaneo y texto. */
export function holoScreenTex(key, lines, color = '#6af4ff') {
  return paintedTexture('holo_' + key, 256, (g, s) => {
    g.clearRect(0, 0, s, s);
    g.fillStyle = 'rgba(40,200,255,0.25)'; g.fillRect(0, 0, s, s);
    g.strokeStyle = color; g.lineWidth = 6; g.strokeRect(6, 6, s - 12, s - 12);
    for (let y = 0; y < s; y += 6) { g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(0, y, s, 2); }
    g.fillStyle = color; g.font = `bold ${s * 0.1}px Arial Black, Arial`; g.textAlign = 'left'; g.textBaseline = 'middle';
    lines.forEach((l, i) => { if (typeof l === 'string') g.fillText(l, s * 0.1, s * (0.2 + i * 0.16), s * 0.8); else { g.fillRect(s * 0.1, s * (0.2 + i * 0.16) - 4, s * 0.8 * l, 8); } });
  });
}

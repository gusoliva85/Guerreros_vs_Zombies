// Piezas compartidas del Mundo 8 (Castillo Medieval-Militar): la "Guardia Real" mezcla tabardos
// heráldicos azul y oro, cota de malla y placas de acero con cascos modernos, radios y camuflaje.
// Todo apoyado en _comun*.js / toon.js (mismo estilo caricatura). Texturas ≤256 px, cacheadas por clave.
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL, CAMO_OLIVE,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, smoothLathe, buildFace, fabricTex, bootTex, laceTex,
} from './_comun.js';
import { bake, woodTex, rng } from './_comun2.js';
import { bootsBaked } from './_comun3.js';

export const HER = { blue: '#2d4fa0', blueD: '#1c3270', gold: '#f0c040', goldD: '#b8862a', red: '#c8302c', white: '#f4ecd8' };

// ---------- Dibujo heráldico ----------
/** Escudo con torre almenada y casquito moderno encima (emblema original de la Guardia Real). */
export function drawCrest(g, cx, cy, s, o = {}) {
  const w = s, h = s * 1.15;
  g.save(); g.translate(cx, cy);
  g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2, -h / 2); g.lineTo(w / 2, 0); g.quadraticCurveTo(w / 2, h * 0.38, 0, h / 2); g.quadraticCurveTo(-w / 2, h * 0.38, -w / 2, 0); g.closePath();
  g.fillStyle = o.field ?? HER.white; g.fill();
  g.lineWidth = s * 0.08; g.strokeStyle = o.border ?? HER.goldD; g.stroke();
  // torre
  g.fillStyle = o.tower ?? HER.blue;
  g.fillRect(-w * 0.2, -h * 0.12, w * 0.4, h * 0.42);
  for (let i = 0; i < 3; i++) g.fillRect(-w * 0.2 + i * w * 0.15, -h * 0.22, w * 0.1, h * 0.12);
  g.fillStyle = o.field ?? HER.white; g.beginPath(); g.arc(0, h * 0.2, w * 0.07, Math.PI, 0); g.fillRect(-w * 0.07, h * 0.2, w * 0.14, h * 0.1); g.fill();
  // casquito
  g.fillStyle = o.helm ?? '#5d6b2c'; g.beginPath(); g.ellipse(0, -h * 0.3, w * 0.17, h * 0.09, 0, Math.PI, 0); g.fill();
  g.fillRect(-w * 0.21, -h * 0.31, w * 0.42, h * 0.035);
  g.restore();
}

/** Tabardo: cuartelado azul/oro con ribete y escudo en el pecho. Mapeo lathe: u=0.25 frente. */
export function tabardTex(key, o = {}) {
  const a = o.a ?? HER.blue, b = o.b ?? HER.gold;
  return fabricTex('tab_' + key, {
    size: 256, base: a, seed: o.seed ?? 5, folds: 10, foldAngle: 1.4, seamsV: o.seamsV ?? [],
    stitch: 'rgba(255,230,160,0.55)',
    extra: (g, s) => {
      // cuartelado: franjas verticales alternas en el frente y la espalda
      const q = o.quarter ?? true;
      if (q) {
        g.globalAlpha = 0.92; g.fillStyle = b;
        g.fillRect(s * 0.25, 0, s * 0.125, s * 0.5); g.fillRect(s * 0.125, s * 0.5, s * 0.125, s * 0.5);
        g.fillRect(s * 0.75, 0, s * 0.125, s * 0.5); g.fillRect(s * 0.625, s * 0.5, s * 0.125, s * 0.5);
        g.globalAlpha = 1;
      }
      // ribetes dorados abajo
      g.fillStyle = HER.goldD; g.fillRect(0, s * 0.93, s, s * 0.04);
      g.fillStyle = HER.gold; g.fillRect(0, s * 0.935, s, s * 0.02);
      if (o.crest !== false) drawCrest(g, s * 0.25, s * (o.crestV ?? 0.42), s * (o.crestS ?? 0.12), o.crestO ?? {});
      if (o.extra) o.extra(g, s);
    },
  });
}

/** Cota de malla: filas de anillas superpuestas. */
export function mailTex(base = '#8a92a2') {
  return paintedTexture('mail_' + base, 128, (g, s) => {
    g.fillStyle = '#3a404c'; g.fillRect(0, 0, s, s);
    const n = 10, c = s / n;
    for (let y = 0; y <= n; y++) for (let x = -1; x <= n; x++) {
      const cx = x * c + (y % 2) * c / 2, cy = y * c * 0.8;
      g.strokeStyle = base; g.lineWidth = c * 0.28; g.beginPath(); g.arc(cx, cy, c * 0.36, 0.1, Math.PI - 0.1); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = c * 0.08; g.beginPath(); g.arc(cx, cy - c * 0.05, c * 0.3, 0.6, Math.PI - 0.9); g.stroke();
    }
  }, { repeat: true });
}

/** Acero pulido de placa: degradado, raspones y un remache en cada esquina. */
export function plateTex(key = 'plate', base = '#aab4c4', o = {}) {
  return paintedTexture('mplate_' + key, 256, (g, s) => {
    const gr = g.createLinearGradient(0, 0, 0, s);
    gr.addColorStop(0, '#e8eef6'); gr.addColorStop(0.35, base); gr.addColorStop(0.7, base); gr.addColorStop(1, '#6a7282');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    const r = rng(o.seed ?? 3);
    g.strokeStyle = 'rgba(60,64,80,0.35)'; g.lineWidth = 1.2;
    for (let i = 0; i < 26; i++) { const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + r() * 14, y + (r() - 0.5) * 6); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(0, s * 0.18, s, s * 0.03);
    if (o.paint) o.paint(g, s, r);
  });
}

/** Tablones de madera con vetas y herrajes. */
export function plankTex(key = 'plank', base = '#8e5a2c', o = {}) {
  return paintedTexture('plank_' + key, 256, (g, s) => {
    const img = woodTex('m8' + base, base, o.dark ?? '#5a3416').image;
    g.drawImage(img, 0, 0, s, s);
    const n = o.n ?? 4;
    for (let i = 1; i < n; i++) {
      g.fillStyle = 'rgba(30,16,6,0.75)'; g.fillRect(0, (i * s) / n - 2, s, 4);
      g.fillStyle = 'rgba(255,220,170,0.25)'; g.fillRect(0, (i * s) / n + 2, s, 2);
    }
    if (o.paint) o.paint(g, s);
  }, { repeat: !!o.repeat });
}

/** Bandera-parche original (verde, blanco, oro con torre). */
export function flagPatchTex() {
  return paintedTexture('m8flag', 64, (g, s) => {
    g.fillStyle = '#2f7a3a'; g.fillRect(0, 0, s, s / 3);
    g.fillStyle = '#f4ecd8'; g.fillRect(0, s / 3, s, s / 3);
    g.fillStyle = '#f0c040'; g.fillRect(0, (2 * s) / 3, s, s / 3);
    g.fillStyle = '#2d4fa0'; g.fillRect(s * 0.42, s * 0.36, s * 0.16, s * 0.28);
    for (let i = 0; i < 3; i++) g.fillRect(s * 0.42 + i * s * 0.06, s * 0.3, s * 0.04, s * 0.06);
    g.strokeStyle = '#1a1220'; g.lineWidth = 4; g.strokeRect(2, 2, s - 4, s - 4);
  });
}

// ---------- Materiales ----------
/** Juego de materiales por instancia (llamar dentro de build). */
export function medMats(key, o = {}) {
  const camo = camoTexture(CAMO_OLIVE, 8);
  return {
    skin: toon(o.skin ?? PAL.skinLight, { rim: 0xffe0c8, rimStrength: 0.32 }),
    blush: toon(PAL.blush, { rimStrength: 0 }),
    brow: toon(o.hair ?? 0x5a3418, { rimStrength: 0.3 }),
    hair: toon(o.hair ?? 0x5a3418, { rim: 0xc8946a, rimStrength: 0.35 }),
    tabard: toon(0xffffff, { map: tabardTex(key, o.tabard ?? {}) }),
    sleeve: toon(0xffffff, { map: rep(paintedTexture('m8sleeve' + (o.sleeve ?? HER.blue), 64, (g, s) => {
      g.fillStyle = o.sleeve ?? HER.blue; g.fillRect(0, 0, s, s);
      g.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 4; i++) g.fillRect(0, i * s / 4, s, 3);
    }, { repeat: true }), 1, 2) }),
    pants: toon(0xffffff, { map: rep(camo, 0.5, 0.6) }),
    camo: toon(0xffffff, { map: rep(camo, 1, 1) }),
    mail: toon(0xffffff, { map: rep(mailTex(), 3, 2), rim: 0xdfe8ff, rimStrength: 0.3 }),
    steel: toon(0xc4ccd8, { rim: 0xffffff, rimStrength: 0.55 }),
    steelT: toon(0xffffff, { map: plateTex(key), rim: 0xffffff, rimStrength: 0.5 }),
    steelD: toon(0x5a6274, { rim: 0xc8d8ff, rimStrength: 0.4 }),
    gold: toon(PAL.gold, { rim: 0xffffff, rimStrength: 0.45, emissive: 0x1a1000 }),
    leather: toon(PAL.leather, { rimStrength: 0.25 }),
    leatherD: toon(PAL.leatherDark),
    wood: toon(0xffffff, { map: rep(woodTex('m8w', '#9a6232', '#5e3518'), 1, 1) }),
    woodD: toon(0x6a4020),
    olive: toon(0x5d6b2c, { rimStrength: 0.35 }),
    helmet: toon(0xffffff, { map: rep(camoTexture(['#7f9142', '#5d6b2c', '#a7a960', '#424a26'], 11), 1.5, 1), rimStrength: 0.4 }),
    boot: toon(0xffffff, { map: bootTex('m8', '#4a3328') }),
    sole: toon(PAL.sole),
    lace: toon(0xffffff, { map: laceTex('m8', '#3e2a20', '#e0d0a8') }),
    dark: toon(0x16121c, { rimStrength: 0 }),
    white: toon(0xf4ecd8, { rimStrength: 0.25 }),
    red: toon(0xc8302c),
    flag: toon(0xffffff, { map: flagPatchTex() }),
    laser: glow(0xff2a2a, 3),
    laserSoft: glow(0xff3a3a, 1.6, { transparent: true, opacity: 0.4, additive: true, depthWrite: false }),
  };
}

// ---------- Cuerpo ----------
/**
 * Soldado chibi de la Guardia: botas horneadas (4 mallas), grebas opcionales, torso con tabardo,
 * cinturón, cabeza con cara. o: { girth, R, prof, torsoMat, greaves, face:{}, hipY, gap, legR, belt:false }
 * Devuelve { torso, chest, neck, head, skull, F, shR, shL, R, top }.
 */
export function guard(body, M, o = {}) {
  const g = o.girth ?? 1;
  const hipY = o.hipY ?? 0.15, gap = (o.gap ?? 0.075) * Math.sqrt(g);
  bootsBaked(body, { legMat: o.legMat ?? M.pants, bootMat: M.boot, soleMat: M.sole, laceMat: o.greaves ? null : M.lace, hipY, gap, legR: (o.legR ?? 0.052) * Math.sqrt(g), bootScale: o.bootScale ?? 1 });
  if (o.greaves) bake(body, M.steel, (q) => {
    for (const s of [-1, 1]) {
      mesh(q, new THREE.CylinderGeometry(0.066, 0.06, 0.1, 16, 1, true, -1.2, 2.4), M.steel, [0.0, 0.09, s * gap]);
      mesh(q, sph(0.04, 12, 8), M.steel, [0.035, 0.155, s * gap], [0, 0, 0], [0.7, 0.8, 1]);
    }
  }, { outline: 0.008 });
  const torso = grp(body, [0, o.torsoY ?? 0.12, 0]);
  const chest = grp(torso);
  const prof = o.prof ?? [[0, -0.01], [0.105, -0.01], [0.142, 0.03], [0.152, 0.1], [0.145, 0.165], [0.118, 0.22], [0.07, 0.262], [0, 0.272]];
  const ts = [g, 1, g * 1.05];
  const torsoMesh = mesh(chest, smoothLathe(prof, 22, 28), o.torsoMat ?? M.tabard, [0, 0, 0], [0, 0, 0], ts);
  const top = prof[prof.length - 1][1];
  if (o.skirt !== false) {
    // faldón del tabardo (delante y detrás), un poco acampanado
    const sk = [[prof[1][0] + 0.012, 0.07], [prof[1][0] + 0.02, 0.0], [prof[1][0] + 0.04, -0.07]];
    bake(chest, o.skirtMat ?? M.tabard, (q) => {
      mesh(q, lathe(sk, 10, Math.PI / 2 - 0.75, 1.5), M.tabard, [0, 0, 0], [0, 0, 0], ts);
      mesh(q, lathe(sk, 10, Math.PI * 1.5 - 0.75, 1.5), M.tabard, [0, 0, 0], [0, 0, 0], ts);
    }, { outline: 0.007 }).material.side = THREE.DoubleSide;
  }
  if (o.belt !== false) {
    mesh(chest, torus(prof[2][0] + 0.004, 0.016, 6, 28), M.leather, [0, 0.04, 0], [Math.PI / 2, 0, 0], [g, g * 1.05, 1]);
    mesh(chest, roundedBox(0.016, 0.04, 0.05, 0.008, 2), M.gold, [(prof[2][0] + 0.016) * g, 0.04, 0]);
  }
  const neck = grp(torso, [0.01, top - 0.006, 0]);
  const R = o.R ?? 0.19;
  const head = grp(neck, [0, R * 0.9, 0]);
  const skull = mesh(head, sph(R, 30, 22), M.skin, [0, 0, 0], [0, 0, 0], [1, 0.97, 1.02]);
  const F = buildFace(head, M.skin, Object.assign({ R, eyeSize: 0.064, eyeGap: 0.078, eyeY: -0.04, eyeOut: 0.004, pupil: 0.8, lidMat: M.skin, lid: 0.5, mouth: null, nostrils: false, ears: false }, o.face || {}));
  // orejas horneadas (1 malla en vez de 4)
  if (o.ears !== false) bake(head, M.skin, (q) => { for (const s of [-1, 1]) mesh(q, sph(0.05, 14, 10), M.skin, [-0.015, -0.01, s * R * 0.96], [0, 0, 0], [0.6, 1, 0.45]); }, { outline: 0.009 });
  const shR = new THREE.Object3D(); shR.position.set(0.01, top * 0.78, 0.124 * g); torso.add(shR);
  const shL = new THREE.Object3D(); shL.position.set(0.01, top * 0.78, -0.124 * g); torso.add(shL);
  return { torso, chest, torsoMesh, neck, head, skull, F, shR, shL, R, top, prof };
}

/** Casco moderno (M1) de camuflaje con barboquejo; 3 mallas. */
export function modernHelmet(head, M, R, o = {}) {
  const h = grp(head, o.p ?? [-0.01, R * 0.5, 0], o.r ?? [0, 0, 0.05]);
  const RR = R * (o.scale ?? 1.2);
  mesh(h, new THREE.SphereGeometry(RR, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), M.helmet, [0, 0, 0], [0, 0, 0], [1.02, o.tall ?? 0.88, 1]);
  mesh(h, lathe([[RR * 0.97, 0.01], [RR * 1.07, -0.012], [RR * 1.17, -0.032], [RR * 1.12, -0.042], [RR * 0.96, -0.02]], 28), M.olive);
  if (o.strap !== false) mesh(h, tube([[-0.02, -0.02, RR * 0.92], [0.03, -R * 0.75, R * 0.7], [0.1, -R * 1.1, 0], [0.03, -R * 0.75, -R * 0.7], [-0.02, -0.02, -RR * 0.92]], 0.007, 24, 4), M.leatherD);
  return h;
}

/** Mira láser (caja + lente con punto rojo brillante). Devuelve { g, dot, beam }. */
export function laserSight(parent, M, p, o = {}) {
  const g = grp(parent, p); g.scale.setScalar(o.scale ?? 1);
  mesh(g, roundedBox(0.07, 0.03, 0.03, 0.01, 2), M.dark);
  mesh(g, cyl(0.013, 0.013, 0.012, 12), M.steelD, [0.038, 0, 0], [0, 0, Math.PI / 2]).userData.outlineThickness = 0.004;
  const dot = mesh(g, sph(0.013, 10, 8), M.laser, [0.048, 0, 0]); dot.userData.noOutline = true;
  let beam = null;
  if (o.beam) {
    beam = mesh(g, cyl(0.0035, 0.0035, 1, 6), M.laserSoft, [0.046 + o.beam / 2, 0, 0], [0, 0, Math.PI / 2], [1, o.beam, 1]);
    beam.userData.noOutline = true;
  }
  return { g, dot, beam };
}

/**
 * Estandarte/banderín de tela que ondea (geometría por instancia). Anclado por su borde izquierdo (x=0),
 * cuelga hacia -Y. Devuelve { mesh, update(t, amp) }.
 */
export function banner(parent, mat, w = 0.12, h = 0.16, p = [0, 0, 0], r = [0, 0, 0], o = {}) {
  const geo = new THREE.PlaneGeometry(w, h, 6, 4);
  geo.translate(w / 2, -h / 2, 0);
  if (o.swallow) { // cola de golondrina abajo
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i); if (y < -h * 0.99) pos.setY(i, y + h * 0.28 * (1 - Math.abs(x / w - 0.5) * 2)); }
  }
  const base = geo.attributes.position.array.slice();
  const m = mesh(parent, geo, mat, p, r);
  m.userData.noOutline = true;
  return {
    mesh: m,
    update(t, amp = 1) {
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3], y = base[i * 3 + 1];
        const k = (-y / h) * 0.7 + (x / w) * 0.3;
        pos.setZ(i, Math.sin(t * 5 + x * 30 - y * 12) * 0.018 * amp * k);
        pos.setX(i, x + Math.sin(t * 3.3 + y * 9) * 0.006 * amp * k);
      }
      pos.needsUpdate = true; geo.computeVertexNormals();
    },
  };
}

/** Textura de estandarte: campo, ribete y emblema. */
export function bannerTex(key, a = HER.blue, b = HER.gold, o = {}) {
  return paintedTexture('bnr_' + key, 128, (g, s) => {
    g.fillStyle = a; g.fillRect(0, 0, s, s);
    g.fillStyle = b; g.fillRect(0, 0, s, s * 0.1); g.fillRect(0, 0, s * 0.08, s); g.fillRect(s * 0.92, 0, s * 0.08, s);
    g.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 5; i++) g.fillRect(i * s / 5 + s * 0.1, s * 0.1, 3, s);
    if (o.paint) o.paint(g, s); else drawCrest(g, s * 0.5, s * 0.5, s * 0.42, { field: b, tower: a, border: '#1a1220' });
  });
}

export { bake, rng };

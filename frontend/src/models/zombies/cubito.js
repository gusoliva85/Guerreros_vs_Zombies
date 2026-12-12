// Zombi Cubito: un recluta del frente ártico que quedó congelado dentro de un bloque de hielo con las manos
// en alto y cara de "¡¿QUÉ?!". Sólo le asoman las piernas por debajo: avanza a pasitos de pingüino
// bamboleando el bloque. Dentro del hielo hay burbujas y un pescadito congelado (de recuerdo).
//  · Armadura 'hielo': setArmorStage(0/1/2) agrieta el bloque (grietas, carámbanos y nieve que caen,
//    esquinas desconchadas). detach('armor') devuelve el bloque; después camina tiritando.
//  · eat con hielo: cabezazos con el bloque entero.
import * as THREE from 'three';
import { toon, glow, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, dentGeometry, swapGeo, smooth, rng } from './_base.js';

const BW = 0.68, BH = 1.08, BD = 0.64, BY = 0.46; // bloque (centro respecto a la cadera)

function iceTex(stage) {
  return paintedTexture('zIceBlock' + stage, 256, (g, S) => {
    const R = rng(300 + stage);
    const gr = g.createLinearGradient(0, 0, S, S);
    gr.addColorStop(0, '#e6f8ff'); gr.addColorStop(0.5, '#a9dcf2'); gr.addColorStop(1, '#d4f1ff');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    // vetas de escarcha y reflejos diagonales
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 6;
    for (let i = 0; i < 3; i++) { const x = S * (0.15 + i * 0.12); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + S * 0.4, S); g.stroke(); g.lineWidth = 3; }
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(255,255,255,${0.35 * R()})`; g.fillRect(R() * S, R() * S, 2, 2); }
    // escarcha en los bordes
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 10; g.strokeRect(0, 0, S, S);
    const crack = (x, y, n, w) => {
      g.lineJoin = 'round';
      const pts = [[x, y]]; let a = R() * Math.PI * 2;
      for (let k = 0; k < n; k++) { a += (R() - 0.5) * 1.4; x += Math.cos(a) * 18; y += Math.sin(a) * 18; pts.push([x, y]); }
      for (const [c, lw] of [['rgba(40,90,130,0.9)', w], ['rgba(255,255,255,0.95)', w * 0.4]]) {
        g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.stroke();
      }
      // ramitas
      for (let k = 1; k < pts.length - 1; k += 2) { g.strokeStyle = 'rgba(40,90,130,0.7)'; g.lineWidth = w * 0.5; g.beginPath(); g.moveTo(...pts[k]); g.lineTo(pts[k][0] + (R() - 0.5) * 30, pts[k][1] + (R() - 0.5) * 30); g.stroke(); }
    };
    if (stage >= 1) { crack(S * 0.3, S * 0.2, 7, 4); crack(S * 0.7, S * 0.6, 6, 4); crack(S * 0.5, S * 0.85, 5, 3); }
    if (stage >= 2) { crack(S * 0.15, S * 0.6, 8, 5); crack(S * 0.8, S * 0.15, 7, 5); crack(S * 0.5, S * 0.45, 9, 6); }
  });
}

let G = null;
function geos() {
  if (G) return G;
  const box = roundedBox(BW, BH, BD, 0.07, 3);
  G = { stages: [box,
    dentGeometry(box, [{ at: [0.34, 0.5, -0.32], r: 0.1, depth: 0.07 }, { at: [-0.3, -0.45, 0.3], r: 0.08, depth: 0.05 }]),
    dentGeometry(box, [{ at: [0.34, 0.5, -0.32], r: 0.16, depth: 0.14 }, { at: [-0.3, -0.45, 0.3], r: 0.13, depth: 0.1 }, { at: [0.3, -0.5, -0.3], r: 0.13, depth: 0.11 }, { at: [-0.34, 0.52, -0.3], r: 0.14, depth: 0.12 }, { at: [0.0, 0.54, 0.0], r: 0.14, depth: 0.08 }])] };
  // carámbanos colgando del borde inferior (A siempre, B caen en estado 1)
  const cone = new THREE.ConeGeometry(1, 1, 6);
  const ic = (x, z, h, r) => xform(cone, [x, -BH / 2 - h / 2 + 0.01, z], [Math.PI, 0, 0], [r, h, r]);
  G.iciA = merge([ic(BW / 2 - 0.04, -BD / 2 + 0.05, 0.12, 0.025), ic(0.1, -BD / 2 + 0.02, 0.08, 0.02), ic(-BW / 2 + 0.05, -BD / 2 + 0.03, 0.1, 0.022)]);
  G.iciB = merge([ic(-0.12, -BD / 2 + 0.02, 0.14, 0.026), ic(BW / 2 - 0.02, 0.1, 0.09, 0.02), ic(0.22, -BD / 2 + 0.03, 0.06, 0.016), ic(-BW / 2 + 0.02, 0.15, 0.11, 0.02)]);
  // nieve acumulada encima (bulto irregular)
  const snow = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = snow.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setY(i, y * (0.8 + 0.3 * Math.sin(x * 7) * Math.cos(z * 5))); }
  snow.computeVertexNormals();
  G.snow = snow;
  // burbujas atrapadas
  G.bubbles = merge([[0.25, 0.3, -0.25, 0.025], [0.2, 0.36, -0.22, 0.015], [-0.22, -0.2, -0.26, 0.02], [0.28, -0.35, 0.2, 0.022], [-0.25, 0.42, 0.22, 0.018]].map(([x, y, z, r]) => xform(new THREE.SphereGeometry(r, 8, 6), [x, y, z])));
  // pescadito congelado
  G.fish = merge([xform(new THREE.SphereGeometry(1, 12, 8), [0, 0, 0], null, [0.06, 0.032, 0.018]), xform(new THREE.ConeGeometry(0.03, 0.04, 4), [-0.075, 0, 0], [0, 0, Math.PI / 2], [1, 1, 0.4])]);
  return G;
}

export function build(opts = {}) {
  let hasIce = true;
  const frozenBase = (B) => {
    const p = B.base();
    // congelado con las manos en alto y cara de sorpresa
    p.spineZ = -0.06; p.chestZ = 0.02; p.headZ = 0.12; p.headY = 0.42; p.headX = 0.05; p.jaw = 0.5;
    p.lShZ = 2.7; p.lShY = 0.55; p.lElb = 0.35; p.lWr = 0.2; p.rShZ = 2.5; p.rShY = -0.55; p.rElb = 0.45; p.rWr = 0.25;
    return p;
  };
  const iceWalk = (dt, S, B) => {
    const p = frozenBase(B);
    S.walkPh = (S.walkPh + dt / 0.75) % 1;
    const w = S.walkPh * Math.PI * 2, s = Math.sin(w);
    // pasitos de pingüino: piernas cortas y rápidas, el bloque se bambolea hacia el pie apoyado
    p.lHip = 0.3 * s; p.rHip = -0.3 * s; p.lKnee = -0.3 * Math.max(0, s); p.rKnee = -0.3 * Math.max(0, -s); p.lFoot = -0.2 * s; p.rFoot = 0.2 * s;
    p.fallX = 0.13 * Math.sin(w); p.spineY = 0.08 * s; p.hipsY = -0.02 + 0.025 * Math.abs(Math.cos(w));
    p.jaw = 0.5 + 0.04 * Math.sin(S.time * 40); // castañeteo
    return p;
  };
  const iceEat = (dt, S, B) => {
    const p = frozenBase(B);
    S.eatPh = (S.eatPh + dt / 0.7) % 1;
    const e = S.eatPh;
    // cabezazo con el bloque entero: se echa atrás y cae de golpe hacia delante
    const back = smooth(0, 0.45, e) * (1 - smooth(0.45, 0.55, e));
    const hit = smooth(0.45, 0.55, e) * (1 - smooth(0.6, 1, e));
    p.pivX = 0.2; p.fallZ = 0.12 * back - 0.2 * hit;
    p.lHip = 0.2; p.rHip = -0.15; p.lFoot = 0; p.rFoot = 0.1;
    p.jaw = 0.5 + 0.2 * hit;
    return p;
  };
  const iceIdle = (dt, S, B) => {
    const p = frozenBase(B);
    p.fallX = 0.04 * Math.sin(S.time * 2); p.jaw = 0.5 + 0.04 * Math.sin(S.time * 40);
    return p;
  };

  const z = createZombie({
    seed: 72, hair: true, bandaid: false, stubble: false, hunch: 0.6, gait: 'drag', walkPeriod: 1.3, faceTurn: 0.36,
    armPose: [1.6, 1.35], browSlant: [-0.5, 0.75], smallLid: 0.0, bigLid: 0, eyeScale: 1.12, bareShin: true, skin: '#9cc7cf',
    uniform: ['#7a8a6a', '#66755a', '#8c9b7a', '#56634a'], pants: '#5a6474',
    actions: {
      walk: { pose: (dt, S, B) => (hasIce ? iceWalk(dt, S, B) : B.walk(dt)), blend: 0.2 },
      eat: { pose: (dt, S, B) => (hasIce ? iceEat(dt, S, B) : B.eat(dt)), blend: 0.2 },
      idle: { pose: (dt, S, B) => (hasIce ? iceIdle(dt, S, B) : B.idle(dt)), blend: 0.25 },
    },
    // sin hielo: tirita de frío
    poseMod: (p, S) => {
      if (hasIce || S.action === 'die') return;
      const t = S.time;
      p.spineX += 0.03 * Math.sin(t * 47); p.headX += 0.04 * Math.sin(t * 53); p.jaw = 0.12 + 0.06 * Math.abs(Math.sin(t * 38));
      p.lShY += 0.25; p.rShY -= 0.25; p.lElb += 0.6; p.rElb += 0.6; // se abraza
    },
    ...opts,
  });
  const { skull, rig, chest, mats } = z;
  const g = geos();

  // carámbano en la nariz y escarcha en las cejas (se quedan siempre)
  const mFrost = toon(0xe9f8ff, { rim: 0xffffff, rimStrength: 0.6 });
  mesh(new THREE.ConeGeometry(0.014, 0.07, 5), mFrost, skull, [0.235, -0.05, -0.02], [0, 0, Math.PI + 0.25]).userData.outlineThickness = 0.004;
  mesh(merge([xform(new THREE.SphereGeometry(1, 8, 6), [0.15, 0.17, -0.12], null, [0.05, 0.018, 0.04]), xform(new THREE.SphereGeometry(1, 8, 6), [-0.02, 0.25, -0.05], null, [0.12, 0.03, 0.1])]), mFrost, skull);

  // ---------- el bloque de hielo
  const mIce = toon(0xffffff, { map: iceTex(0), transparent: true, opacity: 0.5, rim: 0xffffff, rimStrength: 0.85, emissive: 0x1a3a50, emissiveIntensity: 0.25 });
  mIce.depthWrite = false;
  const mSnow = toon(0xf6fbff, { rim: 0xffffff, rimStrength: 0.35 });
  const mIci = toon(0xc8ecff, { rim: 0xffffff, rimStrength: 0.7, transparent: true, opacity: 0.85 });
  const armorG = group(rig.hips, [0.02, BY, 0]);
  const wob = group(armorG);
  // cara trasera primero (BackSide) y luego la delantera: el interior se lee mejor
  const back = mesh(g.stages[0], mIce, wob);
  back.userData.noOutline = true; back.renderOrder = 2;
  const mIceBack = mIce.clone(); mIceBack.side = THREE.BackSide; mIceBack.opacity = 0.32;
  mIceBack.userData = mIce.userData; mIceBack.onBeforeCompile = mIce.onBeforeCompile; mIceBack.customProgramCacheKey = mIce.customProgramCacheKey;
  const inner = mesh(g.stages[0], mIceBack, wob);
  inner.userData.noOutline = true; inner.renderOrder = 1;
  const snowTop = mesh(g.snow, mSnow, wob, [0.02, BH / 2 - 0.02, 0], [0, 0.3, 0], [BW * 0.5, 0.09, BD * 0.48]);
  snowTop.userData.outlineThickness = 0.009;
  const snowB = mesh(g.snow, mSnow, wob, [-0.12, BH / 2 + 0.035, 0.08], null, [0.14, 0.07, 0.12]);
  const iciA = mesh(g.iciA, mIci, wob); iciA.userData.outlineThickness = 0.005;
  const iciB = mesh(g.iciB, mIci, wob); iciB.userData.outlineThickness = 0.005;
  const bub = mesh(g.bubbles, toon(0xffffff, { transparent: true, opacity: 0.7, rimStrength: 0.9 }), wob);
  bub.userData.noOutline = true; bub.renderOrder = 3;
  mesh(g.fish, toon(0xf08a3a, { rimStrength: 0.4 }), wob, [0.22, -0.4, -0.22], [0.2, 0.4, 0.5]).userData.outlineThickness = 0.005;
  // aristas brillantes (sin contorno negro, que oscurecería el interior)
  const edge = glow(0xe8fbff, 1.15, { transparent: true, opacity: 0.6 });
  const eg = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) eg.push(xform(new THREE.CylinderGeometry(0.009, 0.009, BH - 0.12, 4), [sx * (BW / 2 - 0.012), 0, sz * (BD / 2 - 0.012)]));
  for (const sy of [-1, 1]) for (const sz of [-1, 1]) eg.push(xform(new THREE.CylinderGeometry(0.008, 0.008, BW - 0.12, 4), [0, sy * (BH / 2 - 0.012), sz * (BD / 2 - 0.012)], [0, 0, Math.PI / 2]));
  const edges = mesh(merge(eg), edge, wob); edges.renderOrder = 3;

  const texes = [iceTex(0), iceTex(1), iceTex(2)];
  let stage = 0;
  z.setArmor({
    object: armorG,
    setStage(n) {
      if (n === stage) return;
      stage = n;
      swapGeo(back, g.stages[n]); swapGeo(inner, g.stages[n]);
      mIce.map = texes[n]; mIce.needsUpdate = true; mIceBack.map = texes[n]; mIceBack.needsUpdate = true;
      mIce.opacity = 0.5 + 0.12 * n; // más opaco al agrietarse
      iciB.visible = n < 1; snowB.visible = n < 1; edges.visible = n < 2;
      snowTop.scale.set(BW * 0.5 * (1 - 0.25 * n), 0.09, BD * 0.48 * (1 - 0.25 * n));
      armorG.rotation.set(0.02 * n, 0, -0.03 * n);
    },
    onDetach() { hasIce = false; },
  });

  // el bloque tiembla con retraso al pisar
  let v = 0, x = 0, last = 0;
  z.onUpdate((dt, p, S) => {
    const tgt = p.fallX * 2 + p.hipsY * 6;
    const acc = (tgt - last) / Math.max(dt, 1e-3); last = tgt;
    v += (-x * 260 - v * 12 - acc * 0.25) * dt; x += v * dt; x = Math.max(-0.06, Math.min(0.06, x));
    wob.rotation.x = x;
    // contra-rotación: el bloque no se dobla con la columna (está congelado entero)
    if (hasIce) wob.rotation.z = 0;
  });
  return z.finish();
}

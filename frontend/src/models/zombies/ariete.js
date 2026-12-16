// Zombis del Ariete: cuatro zombis chiquitos cargando un tronco de ariete (~1.8 de largo) con cabeza de
// hierro remachada y pinchos. Marchan al paso (más o menos), el tronco rebota con ellos.
//  · walk: marcha al paso.  · eat: topetazos cortos con el tronco y el de delante muerde.
//  · smash (~0.8 s): retroceden cogiendo carrerilla y embisten; ¡CLONC! (impacto ~0.45 s).
//  · idle: descansan con el tronco al hombro.  · hurt: respingo general.
//  · die (~1.3 s): el tronco cae al suelo y los cuatro se desploman cada uno a su manera.
//  · detach('head'|'arm'): del zombi de delante (lado cámara).
import * as THREE from 'three';
import { toon, outline, shadows, paintedTexture } from '../../core/toon.js';
import { mesh, group, merge, xform, smooth, rng } from './_base.js';
import { miniZombie, miniMats, poseMini, lerp, cylX } from './_extra.js';

const SMASH = 0.8, DIE = 1.3, LOG_Y = 0.37;

function barkTex() {
  return paintedTexture('zRamBark', 256, (g, S) => {
    const R = rng(131);
    g.fillStyle = '#6e4a2c'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 90; i++) {
      g.strokeStyle = `rgba(${R() < 0.6 ? '35,22,12' : '150,110,70'},${0.3 + 0.4 * R()})`; g.lineWidth = 2 + R() * 3;
      const y = R() * S; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(S * 0.3, y + (R() - 0.5) * 16, S * 0.6, y + (R() - 0.5) * 16, S, y); g.stroke();
    }
    for (let i = 0; i < 6; i++) { const x = R() * S, y = R() * S; g.fillStyle = 'rgba(30,18,10,0.85)'; g.beginPath(); g.ellipse(x, y, 10, 6, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(160,120,80,0.6)'; g.lineWidth = 2; g.stroke(); }
    // musgo
    for (let i = 0; i < 5; i++) { const x = R() * S, y = R() * S, r = 14 + R() * 20; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(90,130,50,0.7)'); q.addColorStop(1, 'rgba(90,130,50,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  }, { repeat: true });
}

export function build() {
  const root = new THREE.Group();
  const all = group(root);
  const M = miniMats({ skin: '#8eb59e', uniform: ['#6b5a44', '#5a4a36', '#7c6a52', '#4e402e'], pants: '#5a4a3a', seed: 133 });
  const mBark = toon(0xffffff, { map: barkTex(), rimStrength: 0.25 });
  mBark.map.repeat.set(3, 1);
  const mIron = toon(0x5c6066, { rim: 0xffffff, rimStrength: 0.45 });
  const mRivet = toon(0xb0b6ba, { rim: 0xffffff, rimStrength: 0.6 });
  const mHatA = toon(0x7a6a4a, { rimStrength: 0.3 });

  // ---------- tronco
  const log = group(all, [0, LOG_Y, 0]);
  mesh(cylX(0.11, 0.1, -0.95, 0.78, 16), mBark, log).userData.outlineThickness = 0.013;
  // muñón de rama + aros de hierro
  mesh(merge([xform(new THREE.CylinderGeometry(0.03, 0.04, 0.12, 8), [-0.3, 0.1, 0.02], [0.3, 0, -0.4]), xform(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 14), [-0.95, 0, 0], [0, 0, Math.PI / 2])]), toon(0x8a6440), log).userData.outlineThickness = 0.008;
  mesh(merge([0.45, -0.1, -0.6].map((x) => xform(new THREE.TorusGeometry(0.112, 0.016, 6, 18), [x, 0, 0], [0, Math.PI / 2, 0]))), mIron, log).userData.outlineThickness = 0.006;
  // cabeza de ariete: capuchón de hierro con pinchos y una calavera de zombi grabada
  const ram = group(log, [0.8, 0, 0]);
  mesh(merge([cylX(0.13, 0.15, -0.06, 0.12, 16), xform(new THREE.SphereGeometry(0.15, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), [0.12, 0, 0], [0, 0, -Math.PI / 2], [0.7, 1, 1]),
    ...[0, 1, 2, 3, 4, 5].map((i) => { const a = i * Math.PI / 3; return xform(new THREE.ConeGeometry(0.025, 0.09, 6), [0.03, Math.cos(a) * 0.15, Math.sin(a) * 0.15], [a, 0, 0]); })]), mIron, ram).userData.outlineThickness = 0.011;
  mesh(merge([[0.22, 0.04, -0.05], [0.22, 0.04, 0.05], [0.235, -0.04, 0]].map((p, i) => xform(new THREE.SphereGeometry(i < 2 ? 0.03 : 0.018, 8, 6), p))), toon(0x1c1618, { rimStrength: 0 }), ram).userData.noOutline = true;

  // ---------- los cuatro zombis (alternando lados del tronco; el 0 delante, lado cámara)
  const spec = [[0.5, -0.24, 'helmet', 1], [0.12, 0.24, null, 5], [-0.26, -0.24, null, 9], [-0.64, 0.24, 'helmet', 13]];
  const crew = spec.map(([x, zz, hat, seed], i) => miniZombie(all, { mats: M, pos: [x, 0, zz], scale: 0.86, belt: false, hat, hatMat: hat === 'cap' ? mHatA : undefined, seed, browSlant: i % 2 ? [0.6, -0.2] : [-0.2, 0.6] }));
  const lead = crew[0];

  const S = { action: 'walk', at: 0, time: 0, hurtT: 9, from: null, blend: 1, detHead: false, detArm: false, ph: 0 };
  const poses = [{}, {}, {}, {}];
  let logY = 0, logZ = 0, allX = 0;

  function frame(dt) {
    const a = S.action, t = S.time, at = S.at;
    const out = [];
    logY = 0; logZ = 0; allX = 0;
    if (a === 'walk') S.ph = (S.ph + dt / 0.8) % 1;
    const w = S.ph * Math.PI * 2;
    for (let i = 0; i < 4; i++) {
      const side = spec[i][1] < 0 ? -1 : 1; // lado respecto al tronco
      const ws = Math.sin(w + (i === 2 ? Math.PI : 0)); // el tercero va con el paso cambiado
      const p = { spineZ: -0.25, headZ: 0.3, headY: side < 0 ? 0.35 : -0.15, jaw: 0.2, lHip: 0, rHip: 0, y: 0 };
      // brazos hacia el tronco (que está del lado contrario a 'side')
      const inL = side > 0; // si el zombi está en +Z, el tronco queda a su izquierda (-Z)
      p.lSh = 0.55; p.rSh = 0.55; p.lElb = 0.7; p.rElb = 0.7;
      p.lShX = inL ? 0.45 : -0.15; p.rShX = inL ? -0.15 : 0.45;
      p.lShY = 0.2; p.rShY = -0.2;
      if (a === 'walk') {
        p.lHip = 0.5 * ws; p.rHip = -0.5 * ws; p.y = 0.03 * Math.abs(Math.cos(w)); p.spineZ = -0.3 + 0.05 * Math.sin(2 * w);
        p.headZ = 0.3 + 0.08 * Math.sin(2 * w + i); p.jaw = 0.25 + 0.15 * Math.max(0, Math.sin(2 * w + i));
      } else if (a === 'idle') {
        p.spineZ = -0.1; p.headY += 0.4 * Math.sin(t * 0.7 + i * 1.7); p.jaw = 0.15 + 0.05 * Math.sin(t * 2 + i); p.lHip = 0.05; p.rHip = -0.05;
      } else if (a === 'eat') {
        const e = (t / 0.62) % 1, k = e < 0.45 ? -Math.sin(e / 0.45 * Math.PI / 2) : e < 0.6 ? lerp(-1, 1.1, (e - 0.45) / 0.15) : lerp(1.1, 0, (e - 0.6) / 0.4);
        p.spineZ = -0.3 - 0.15 * k; p.lHip = 0.3; p.rHip = -0.3; p.jaw = i === 0 ? 0.35 - 0.3 * Math.max(0, k) : 0.3;
        if (i === 0) { p.headZ = 0.3 - 0.3 * k; }
        allX = 0.05 * k;
      } else if (a === 'smash') {
        const back = smooth(0, 0.3, at) * (1 - smooth(0.32, 0.42, at)), hit = smooth(0.36, 0.45, at), rec = smooth(0.55, 0.8, at);
        const run = at > 0.3 && at < 0.45 ? Math.sin((at - 0.3) / 0.15 * Math.PI * 2 + i) : 0;
        allX = -0.18 * back + 0.25 * hit * (1 - rec);
        p.spineZ = -0.2 + 0.15 * back - 0.4 * hit * (1 - rec); p.headZ = 0.2 + 0.2 * back + 0.3 * hit * (1 - rec);
        p.lHip = -0.3 * back + 0.6 * run + 0.4 * hit * (1 - rec); p.rHip = 0.3 * back - 0.6 * run - 0.2 * hit * (1 - rec);
        p.jaw = 0.2 + 0.5 * hit * (1 - rec); p.wide = 1 + 0.4 * hit * (1 - rec);
        logY = 0.02 * back;
      }
      out.push(p);
    }
    if (a === 'die') {
      const drop = smooth(0.1, 0.45, at), slump = smooth(0.35, 0.9, at), bounce = at > 0.45 ? Math.exp(-(at - 0.45) * 9) * Math.sin((at - 0.45) * 30) * 0.03 : 0;
      logY = -(LOG_Y - 0.1) * drop * drop + bounce; logZ = 0;
      out.forEach((p, i) => {
        const dir = i % 2 ? 1 : -1;
        p.bodyX = dir * -1.3 * slump * (i === 1 ? 0.0 : 1); p.bodyZ = i === 1 ? -1.4 * slump : 0;
        p.spineZ = -0.2 + 0.3 * slump; p.headZ = 0.3 + 0.3 * slump; p.jaw = 0.5;
        p.lSh = lerp(1.0, 2.8, smooth(0, 0.3, at)) * (1 - slump) + 2.2 * slump; p.rSh = lerp(1.0, 2.6, smooth(0, 0.3, at)) * (1 - slump) + 2.0 * slump;
        p.lHip = 0.4 * slump; p.rHip = -0.2 * slump; p.dead = smooth(0.85, 1.0, at);
        p.y = 0.12 * slump;
      });
    }
    return out;
  }

  function update(dt) {
    S.time += dt; S.at += dt; S.hurtT += dt;
    if (S.action === 'smash' && S.at >= SMASH) inst.play('walk');
    const ps = frame(dt);
    if (S.hurtT < 0.32 && S.action !== 'die') {
      const h = Math.sin(Math.min(1, S.hurtT / 0.32 * 2.2) * Math.PI) * (1 - S.hurtT / 0.32 * 0.4);
      ps.forEach((p) => { p.spineZ += 0.3 * h; p.headZ += 0.3 * h; p.jaw += 0.3 * h; p.wide = (p.wide || 1) + 0.3 * h; });
      logY += 0.02 * h;
    }
    if (S.from && S.blend < 0.2) { S.blend += dt; const k = smooth(0, 1, S.blend / 0.2); ps.forEach((p, i) => { for (const key in p) p[key] = lerp(S.from[i][key] ?? p[key], p[key], k); }); }
    ps.forEach((p, i) => { poses[i] = p; poseMini(crew[i], p, S.time); });
    // el tronco sigue la altura media de los porteadores
    const bob = ps.reduce((s, p) => s + (p.y || 0), 0) / 4;
    log.position.set(0, LOG_Y + bob + logY, logZ);
    log.rotation.z = S.action === 'walk' ? 0.03 * Math.sin(S.ph * Math.PI * 2) : S.action === 'die' ? 0.08 * smooth(0.1, 0.45, S.at) : 0;
    all.position.x = allX;
  }

  const inst = {
    root,
    update(dt) { update(dt); },
    play(a) {
      if (a === 'hurt') { S.hurtT = 0; return 0.32; }
      S.from = poses.map((p) => Object.assign({}, p)); S.blend = 0;
      S.action = a; S.at = 0;
      if (a === 'die') return DIE;
      if (a === 'smash') return SMASH;
      return 0;
    },
    detach(part) {
      if (part === 'head' && !S.detHead) { S.detHead = true; lead.neckStump.visible = true; return lead.headPivot; }
      if (part === 'arm' && !S.detArm) { S.detArm = true; lead.armStump.visible = true; return lead.arms.L.fore; }
      return null;
    },
  };
  inst.muzzle = ram;
  outline(root); shadows(root);
  update(0);
  return inst;
}

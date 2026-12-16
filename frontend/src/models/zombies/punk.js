// Zombi Punk: cresta verde fosforito enorme, campera de cuero negra con tachas y parches de bandas
// inventadas, vaqueros rotos, imperdible en la oreja, cadena colgando del cinturón y muñequera de pinchos.
//  · walk: andar chulesco, cabeceando al ritmo.  · jump (~0.6 s): pogo (dos botes) con empujón al frente.
import * as THREE from 'three';
import { toon, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, smooth, rng, pantsTexture } from './_base.js';
import { tube } from './_extra.js';

const JUMP = 0.6;

function leatherTex() {
  return paintedTexture('zPunkLeather', 256, (g, S) => {
    const R = rng(151);
    g.fillStyle = '#26222a'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(255,255,255,${0.06 + 0.08 * R()})`; g.lineWidth = 2 + R() * 4; const x = R() * S, y = R() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 50, y + R() * 30); g.stroke(); }
    // tachas
    for (let y = 18; y < S * 0.3; y += 22) for (let x = 10; x < S; x += 22) { g.fillStyle = '#c9cfd3'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - 1.5, y - 1.5, 2, 0, 7); g.fill(); }
    // cremallera frontal (u=0.25 → +X)
    g.fillStyle = '#b8bec2'; g.fillRect(S * 0.27, 0, 5, S); for (let y = 0; y < S; y += 6) g.fillRect(S * 0.27 - 3, y, 11, 2);
    // parche de banda en la espalda/lado cámara
    g.fillStyle = '#e8e2c8'; g.fillRect(S * 0.42, S * 0.4, 70, 52);
    g.fillStyle = '#c8302a'; g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.fillText('LOS', S * 0.42 + 35, S * 0.4 + 20); g.fillText('PODRIDOS', S * 0.42 + 35, S * 0.4 + 42);
    g.fillStyle = '#e8c23a'; g.beginPath(); g.arc(S * 0.78, S * 0.6, 16, 0, 7); g.fill(); g.fillStyle = '#26222a'; g.font = 'bold 22px sans-serif'; g.fillText('A', S * 0.78, S * 0.6 + 8);
    for (let i = 0; i < 4; i++) { const x = R() * S, y = R() * S, r = 10 + R() * 18; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(90,140,80,0.4)'); q.addColorStop(1, 'rgba(90,140,80,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  });
}

export function build(opts = {}) {
  const strut = (dt, S, B) => {
    const p = B.walk(dt);
    const w = S.walkPh * Math.PI * 2;
    p.headZ += 0.15 * Math.sin(w * 2); p.headX += 0.1 * Math.sin(w); // cabeceo
    p.spineZ = -0.08 + 0.05 * Math.sin(2 * w); p.chestZ = 0.05;
    p.lShZ = 0.35 + 0.25 * Math.sin(w + 1); p.rShZ = 0.3 + 0.25 * Math.sin(w + Math.PI + 1); p.lElb = 0.3; p.rElb = 0.3; p.lWr = 0; p.rWr = 0;
    p.jaw = 0.1 + 0.1 * Math.abs(Math.sin(2 * w));
    return p;
  };
  const pogo = (dt, S, B) => {
    const p = B.base(), t = S.at;
    const h = Math.abs(Math.sin(Math.min(1, t / 0.5) * Math.PI * 2)) * (1 - smooth(0.5, 0.6, t));
    const shove = smooth(0.25, 0.35, t) * (1 - smooth(0.45, 0.6, t));
    p.hipsY = 0.25 * h - 0.05; p.sq = 1 + 0.1 * h - 0.05;
    p.lHip = 0.15 * h; p.rHip = -0.1 * h; p.lKnee = -0.4 * (1 - h); p.rKnee = -0.4 * (1 - h); p.lFoot = 0.3 * h; p.rFoot = 0.3 * h;
    p.spineZ = -0.1 - 0.35 * shove; p.headZ = 0.3 + 0.4 * h - 0.2 * shove; p.jaw = 0.5 + 0.2 * h; // ¡OI!
    p.lShZ = 2.6 - 1.2 * shove; p.rShZ = 2.4 - 1.0 * shove; p.lElb = 0.3 - 0.3 * shove; p.rElb = 0.4 - 0.3 * shove; p.lShY = 0.3; p.rShY = -0.3;
    return p;
  };
  const z = createZombie({
    seed: 91, hair: false, bandaid: false, stubble: true, hunch: 0.6, gait: 'drag', walkPeriod: 1.05, faceTurn: 0.34,
    armPose: [0.5, 0.4], browSlant: [-0.45, 0.6], smallLid: 0.55, bigLid: 0.2, bareShin: true, skin: '#9cbca6', proud: true,
    uniform: ['#26222a', '#26222a', '#26222a', '#26222a'], pants: '#4a6a9a',
    actions: { walk: { pose: strut, blend: 0.2 }, jump: { dur: JUMP, next: 'walk', blend: 0.06, pose: pogo } },
    ...opts,
  });
  const { skull, rig, arms, chest, mats } = z;
  mats.jacket.map = leatherTex(); mats.jacket.needsUpdate = true;
  mats.jacket.userData.rimStrength.value = 0.45;
  mats.jacketPlain.color.set(0x1c1a20);
  mats.boot.color.set(0x1e1a1c);
  mats.patchA.color.set(0xc8302a);

  // cresta: abanico de pinchos por la línea media del cráneo
  const mHawk = toon(0x7cff3a, { emissive: 0x1a4a08, emissiveIntensity: 0.5, rimStrength: 0.4 });
  {
    const cone = new THREE.ConeGeometry(1, 1, 6);
    const parts = [];
    for (let i = 0; i < 8; i++) {
      const e = 0.85 + i * 0.27; // de la frente (arriba-delante) a la nuca
      const h = 0.2 + 0.1 * Math.sin(i / 7 * Math.PI);
      const r = 0.235 + h / 2 - 0.03;
      parts.push(xform(cone, [Math.cos(e) * r, Math.sin(e) * r * 1.04, 0], [0, 0, e - Math.PI / 2 - 0.15], [0.05, h, 0.028]));
    }
    mesh(merge(parts), mHawk, skull, [0.0, 0.02, 0]).userData.outlineThickness = 0.009;
  }
    // imperdible en la oreja y aro en la nariz
  const mSteel = toon(0xc9cfd3, { rim: 0xffffff, rimStrength: 0.6 });
  mesh(merge([xform(new THREE.TorusGeometry(0.03, 0.005, 4, 12), [0, -0.04, -0.24], [0, 0, 0], [0.5, 1, 1]), xform(new THREE.SphereGeometry(0.009, 6, 4), [0, -0.004, -0.24])]), mSteel, skull).userData.noOutline = true;
  mesh(new THREE.TorusGeometry(0.018, 0.005, 4, 12), mSteel, skull, [0.235, -0.04, -0.02], [0, Math.PI / 2, 0]).userData.noOutline = true;
  // tachas en las hombreras (pinchos)
  const spike = new THREE.ConeGeometry(0.014, 0.04, 6);
  for (const s of ['L', 'R']) {
    const sz = s === 'L' ? -1 : 1;
    mesh(merge([[-0.03, 0.06, 0], [0.03, 0.06, 0], [0, 0.065, sz * 0.03], [0, 0.06, -sz * 0.03]].map((p) => xform(spike, p))), mSteel, arms[s].sh).userData.outlineThickness = 0.004;
  }
  // muñequera de pinchos
  mesh(merge([xform(new THREE.CylinderGeometry(0.047, 0.047, 0.04, 12), [0, -0.12, 0]), ...[0, 1, 2, 3, 4, 5].map((i) => { const a = i * Math.PI / 3; return xform(spike, [Math.cos(a) * 0.05, -0.12, Math.sin(a) * 0.05], [Math.sin(a) * Math.PI / 2, 0, -Math.cos(a) * Math.PI / 2]); })]), toon(0x1e1a1c), arms.L.fore).userData.outlineThickness = 0.004;
  // cadena colgando del cinturón (lado cámara)
  const chain = group(rig.spine, [0.12, 0.02, -0.17]);
  {
    const links = [];
    for (let i = 0; i < 7; i++) { const u = i / 6; links.push(xform(new THREE.TorusGeometry(0.014, 0.004, 4, 8), [-0.24 * u, -0.09 * Math.sin(u * Math.PI), 0], [0, i % 2 ? Math.PI / 2 : 0, 0])); }
    mesh(merge(links), mSteel, chain).userData.noOutline = true;
  }
  // cuello de la campera levantado
  mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.08, 16, 1, true), mats.jacketPlain, chest, [0.0, 0.11, 0], [0, 0, -0.2]).material.side = THREE.DoubleSide;

  z.onUpdate((dt, p, S) => { chain.rotation.x = 0.3 * Math.sin(S.time * 7); });
  return z.finish();
}

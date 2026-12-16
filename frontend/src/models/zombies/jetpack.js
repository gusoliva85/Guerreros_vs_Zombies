// Zombi Jetpack: aviador zombi con gorro de cuero, antiparras y bufanda roja al viento. A la espalda lleva una
// mochila cohete casera: dos extintores rojos atados con cinta a una tabla, con toberas que escupen llamas.
//  · fly (bucle): cuerpo inclinado hacia delante, brazos al frente "a lo superhéroe", piernas colgando y
//    pataleando, llamas largas y bufanda flameando.  · walk: anda con la mochila tosiendo llamitas.
//  · eat, die, hurt, idle.
import * as THREE from 'three';
import { toon, glow, roundedBox, paintedTexture } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, rng } from './_base.js';
import { strip, tube } from './_z56.js';

function extTex() {
  return paintedTexture('z56ext', 128, (g, S) => {
    const R = rng(9);
    g.fillStyle = '#d23228'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#f2ecd8'; g.fillRect(0, S * 0.42, S, S * 0.2);
    g.fillStyle = '#20232a'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillText('CO₂', S * 0.25, S * 0.56); g.fillText('CO₂', S * 0.75, S * 0.56);
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '40,10,10' : '255,230,220'},${0.1 * R()})`; g.fillRect(R() * S, R() * S, 3, 2); }
    for (let i = 0; i < 4; i++) { const x = R() * S; g.fillStyle = 'rgba(40,30,30,0.5)'; g.fillRect(x, S * 0.75, 3, S * 0.25); }
  });
}

export function build(opts = {}) {
  const flyPose = (dt, S, B) => {
    const p = B.base(), t = S.time;
    p.pivY = 0.62; p.fallZ = -0.85 + 0.06 * Math.sin(t * 2.3); p.fallX = 0.08 * Math.sin(t * 1.7);
    p.spineZ = 0.0; p.chestZ = 0.05; p.hipsY = 0;
    p.headZ = 0.75 + 0.06 * Math.sin(t * 3); p.headX = 0.1 * Math.sin(t * 1.4); p.jaw = 0.45 + 0.12 * Math.sin(t * 9); p.headY = 0.4;
    p.lShZ = 2.5 + 0.08 * Math.sin(t * 4); p.rShZ = 2.35 + 0.08 * Math.sin(t * 4 + 1); p.lShY = 0.2; p.rShY = -0.2; p.lElb = 0.1; p.rElb = 0.15; p.lWr = 0.2; p.rWr = 0.1;
    // piernas colgando y pataleando despacio
    p.lHip = 0.35 + 0.25 * Math.sin(t * 5); p.lKnee = -0.7 - 0.3 * Math.sin(t * 5 + 1); p.lFoot = 0.5;
    p.rHip = 0.2 + 0.25 * Math.sin(t * 5 + 2.6); p.rKnee = -0.9 - 0.3 * Math.sin(t * 5 + 3.6); p.rFoot = 0.5;
    return p;
  };
  const z = createZombie({
    seed: 53, hair: false, bandaid: true, hunch: 0.9, gait: 'drag', walkPeriod: 1.25, faceTurn: 0.38,
    armPose: [1.6, 1.4], browSlant: [0.5, -0.3], eyeScale: 1.06,
    uniform: ['#7a6248', '#6a543d', '#8c7356', '#5a4632'], pants: '#5a5f4a',
    actions: { fly: { pose: flyPose, blend: 0.3 } },
    ...opts,
  });
  const { rig, skull, chest, mats } = z;
  strip(z, { tag: true, chain: true, buttons: true, epaulettes: true, lace: true });

  const mLeather = toon(0x6a4328, { rim: 0xffd8b0, rimStrength: 0.3 });
  const mExt = toon(0xffffff, { map: extTex(), rim: 0xffd0c8, rimStrength: 0.45 });
  const mWood = toon(0x9a6b3e);
  const mTape = toon(0xb8bcbf, { rim: 0xffffff, rimStrength: 0.4 });
  const mSteel = toon(0x8c9499, { rim: 0xffffff, rimStrength: 0.5 });
  const mDark = toon(0x2a2624);
  const mScarf = toon(0xd8342a, { rim: 0xffd0c0, rimStrength: 0.3 });
  const mLens = toon(0x6fd0e8, { rim: 0xffffff, rimStrength: 0.9, emissive: 0x0a3040, emissiveIntensity: 0.5 });
  const gOut = glow(0xff7a1a, 2.2, { transparent: true, opacity: 0.85, depthWrite: false });
  const gIn = glow(0xffe680, 2.8);

  // ---------- gorro de aviador con orejeras + antiparras
  mesh(merge([
    xform(new THREE.SphereGeometry(0.245, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), [0, 0, 0], null, [1, 1.08, 0.99]),
    xform(new THREE.SphereGeometry(0.07, 12, 8), [-0.02, -0.05, -0.215], null, [1, 1.4, 0.4]),
    xform(new THREE.SphereGeometry(0.07, 12, 8), [-0.02, -0.05, 0.215], null, [1, 1.4, 0.4]),
  ]), mLeather, skull, [-0.015, 0.02, 0], [0, 0, 0.28]).userData.outlineThickness = 0.01;
  const gog = group(skull, [0.17, 0.19, 0], [0, 0, -0.7]);
  mesh(merge([
    xform(new THREE.CylinderGeometry(0.052, 0.058, 0.05, 14), [0, 0, -0.07], [0, 0, Math.PI / 2]),
    xform(new THREE.CylinderGeometry(0.052, 0.058, 0.05, 14), [0, 0, 0.07], [0, 0, Math.PI / 2]),
  ]), mSteel, gog).userData.outlineThickness = 0.007;
  mesh(merge([xform(new THREE.CircleGeometry(0.042, 14), [0.026, 0, -0.07], [0, Math.PI / 2, 0]), xform(new THREE.CircleGeometry(0.042, 14), [0.026, 0, 0.07], [0, Math.PI / 2, 0])]), mLens, gog).userData.noOutline = true;
  // ---------- bufanda: nudo al cuello + cola que flamea
  mesh(new THREE.TorusGeometry(0.1, 0.04, 8, 18), mScarf, chest, [0.04, 0.1, 0], [Math.PI / 2, 0.3, 0]).userData.outlineThickness = 0.009;
  const scarf = group(chest, [-0.06, 0.1, -0.08]);
  const sc1 = group(scarf);
  mesh(roundedBox(0.2, 0.025, 0.08, 0.012, 2), mScarf, sc1, [-0.1, 0, 0]);
  const sc2 = group(sc1, [-0.19, 0, 0]);
  mesh(merge([xform(roundedBox(0.18, 0.025, 0.075, 0.012, 2), [-0.09, 0, 0]), ...[0, 1, 2].map((i) => xform(new THREE.ConeGeometry(0.012, 0.04, 4), [-0.19, 0, -0.025 + i * 0.025], [0, 0, Math.PI / 2]))]), mScarf, sc2);

  // ---------- mochila cohete: tabla + 2 extintores + cinta + toberas + llamas
  const pack = group(chest, [-0.26, -0.08, 0], [0, 0, -0.08]);
  mesh(roundedBox(0.03, 0.42, 0.34, 0.012, 2), mWood, pack, [0.03, 0, 0]);
  mesh(merge([xform(new THREE.CapsuleGeometry(0.075, 0.26, 8, 14), [-0.06, 0.0, -0.09]), xform(new THREE.CapsuleGeometry(0.075, 0.26, 8, 14), [-0.06, 0.0, 0.09])]), mExt, pack).userData.outlineThickness = 0.011;
  mesh(merge([
    xform(new THREE.CylinderGeometry(0.085, 0.085, 0.04, 14), [-0.06, 0.06, -0.09]), xform(new THREE.CylinderGeometry(0.085, 0.085, 0.04, 14), [-0.06, 0.06, 0.09]),
    xform(new THREE.CylinderGeometry(0.085, 0.085, 0.04, 14), [-0.06, -0.08, -0.09]), xform(new THREE.CylinderGeometry(0.085, 0.085, 0.04, 14), [-0.06, -0.08, 0.09]),
  ]), mTape, pack).userData.outlineThickness = 0.006;
  mesh(merge([
    xform(new THREE.CylinderGeometry(0.035, 0.055, 0.07, 12), [-0.06, -0.24, -0.09]), xform(new THREE.CylinderGeometry(0.035, 0.055, 0.07, 12), [-0.06, -0.24, 0.09]),
    xform(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 8), [-0.06, 0.22, -0.09]), xform(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 8), [-0.06, 0.22, 0.09]),
    xform(new THREE.TorusGeometry(0.035, 0.01, 5, 10, Math.PI), [-0.03, 0.25, 0], [0, 0, 0]),
  ]), mDark, pack).userData.outlineThickness = 0.006;
  // tirantes
  mesh(merge([
    tube([[-0.18, 0.12, -0.12], [0.0, 0.13, -0.17], [0.15, 0.06, -0.16], [0.21, -0.1, -0.12], [0.12, -0.28, -0.1]], 0.014, 12, 5),
    tube([[-0.18, 0.12, 0.12], [0.0, 0.13, 0.17], [0.15, 0.06, 0.16], [0.21, -0.1, 0.12], [0.12, -0.28, 0.1]], 0.014, 12, 5),
  ]), mLeather, chest);
  const flames = group(pack, [-0.06, -0.28, 0]);
  const fo = mesh(merge([xform(new THREE.ConeGeometry(0.05, 0.3, 10), [0, -0.15, -0.09], [Math.PI, 0, 0]), xform(new THREE.ConeGeometry(0.05, 0.3, 10), [0, -0.15, 0.09], [Math.PI, 0, 0])]), gOut, flames);
  const fi = mesh(merge([xform(new THREE.ConeGeometry(0.028, 0.18, 8), [0, -0.09, -0.09], [Math.PI, 0, 0]), xform(new THREE.ConeGeometry(0.028, 0.18, 8), [0, -0.09, 0.09], [Math.PI, 0, 0])]), gIn, flames);
  fo.renderOrder = 4;

  z.onUpdate((dt, p, S) => {
    const t = S.time, fly = S.action === 'fly';
    const dead = S.action === 'die';
    // llamas: largas en vuelo, tos intermitente al caminar, apagadas al morir (salvo un último petardeo)
    let len;
    if (fly) len = 1.3 + 0.25 * Math.sin(t * 37) + 0.15 * Math.sin(t * 23);
    else if (dead) len = S.at < 0.5 ? 0.6 * Math.abs(Math.sin(S.at * 30)) : 0;
    else len = (Math.sin(t * 2.1) > 0.4 ? 0.55 : 0.12) + 0.1 * Math.sin(t * 31);
    flames.visible = len > 0.03;
    flames.scale.set(1 + 0.1 * Math.sin(t * 29), Math.max(0.03, len), 1 + 0.1 * Math.sin(t * 29));
    // bufanda flameando
    const wind = fly ? 1 : 0.35;
    scarf.rotation.set(0.2, -0.3, (fly ? 0.15 : 1.15) + 0.15 * Math.sin(t * 7) * wind);
    sc1.rotation.z = 0.25 * Math.sin(t * 9) * wind; sc2.rotation.z = 0.4 * Math.sin(t * 9 - 1.2) * wind;
  });
  return z.finish();
}

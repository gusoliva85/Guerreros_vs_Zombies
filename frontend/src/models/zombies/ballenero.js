// Zombi Ballenero: viejo pescador zombi con impermeable amarillo, sombrero de agua con ala larga detrás,
// barbaza blanca enmarañada (se mueve con la mandíbula), botas de goma y una escopeta-arpón de madera y latón
// con la soga enrollada colgando.
//  · shoot (~0.7 s): apunta, dispara (el arpón sale, retroceso que lo hace trastabillar) y recarga.
//    muzzle = punta del arpón.  · walk, eat, die, hurt, idle.
import * as THREE from 'three';
import { toon, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, smooth, rng } from './_base.js';
import { strip, tube } from './_z56.js';

const SHOOT = 0.7;
function woodTex() {
  return paintedTexture('z56wood', 128, (g, S) => {
    const R = rng(3);
    g.fillStyle = '#8a5a32'; g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(60,35,18,0.55)'; g.lineWidth = 2;
    for (let i = 0; i < 14; i++) { const y = R() * S; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= S; x += 16) g.lineTo(x, y + Math.sin(x * 0.05 + i) * 4); g.stroke(); }
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(255,230,190,${0.08 * R()})`; g.fillRect(R() * S, R() * S, 3, 1); }
  }, { repeat: true });
}

export function build(opts = {}) {
  const fired = { v: 0 };
  const holdGun = (p, S) => {
    // escopeta en las manos: derecha en la culata, izquierda bajo el cañón
    p.rShZ = 0.75; p.rShY = -0.35; p.rShX = -0.1; p.rElb = 1.35; p.rWr = 0.1;
    p.lShZ = 1.25; p.lShY = -0.5; p.lElb = 0.35; p.lWr = -0.2;
  };
  const shootPose = (dt, S, B) => {
    const p = B.idle(dt), u = S.at;
    const aim = smooth(0, 0.18, u), kick = u > 0.22 ? Math.exp(-(u - 0.22) * 9) * Math.sin(Math.min(Math.PI, (u - 0.22) * 14)) : 0;
    holdGun(p, S);
    p.spineZ = -0.05 + 0.1 * aim + 0.28 * kick; p.headZ = 0.15 - 0.1 * aim + 0.35 * kick; p.hipsX = -0.06 * kick;
    p.jaw = 0.1 + 0.5 * kick; p.lHip = 0.2; p.rHip = -0.25 - 0.2 * kick; p.rKnee = -0.15;
    p.rShZ += 0.4 * kick; p.lShZ += 0.4 * kick;
    return p;
  };
  const z = createZombie({
    seed: 37, hair: false, bandaid: false, hunch: 0.95, gait: 'drag', walkPeriod: 1.4, faceTurn: 0.36,
    armPose: [1.3, 0.9], browSlant: [0.15, -0.5], smallLid: 0.65, bigLid: 0.15, bareShin: false, teeth: true,
    uniform: ['#f0c22e', '#e5b326', '#f7d65a', '#d9a41f'], pants: '#2d3a52', skin: '#93b39c',
    poseMod: (p, S) => { if (S.action !== 'die' && S.action !== 'shoot') holdGun(p, S); if (S.action === 'eat') { p.rShZ = 0.4; p.lShZ = 0.9; } },
    actions: { shoot: { pose: shootPose, dur: SHOOT, next: 'walk', blend: 0.1, onPlay() { fired.v = 0; } } },
    ...opts,
  });
  const { rig, skull, jaw, chest, mats, arms } = z;
  strip(z, { tag: true, chain: true, buttons: true, epaulettes: true, patches: true, lace: true, belt: true });

  // botas de goma amarillas, impermeable con broches
  mats.boot.color.set(0xe8b72a); mats.sole.color.set(0x2a2a2a);
  const mYel = toon(0xf2c42e, { rim: 0xfff6c8, rimStrength: 0.4 });
  const mBeard = toon(0xe9e6dc, { rim: 0xffffff, rimStrength: 0.25 });
  const mWood = toon(0xffffff, { map: woodTex(), rimStrength: 0.25 });
  const mBrass = toon(0xd2a64a, { rim: 0xfff0b0, rimStrength: 0.5 });
  const mSteel = toon(0xb7bfc4, { rim: 0xffffff, rimStrength: 0.5 });
  const mRope = toon(0xc8a46a, { rimStrength: 0.15 });
  const mDark = toon(0x2a2624);

  // broches oscuros en la pechera y cuello alto
  mesh(merge([0, 1, 2].map((i) => xform(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 10), [0.205 - i * 0.004, -0.02 - i * 0.09, -0.03], [0, 0, Math.PI / 2]))), mDark, chest).userData.noOutline = true;
  mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.09, 18, 1, true), mYel, chest, [0.02, 0.09, 0], [0, 0, -0.2]).userData.outlineThickness = 0.009;

  // sombrero de agua: copa redonda + ala ancha que cae por detrás
  {
    const brim = new THREE.CylinderGeometry(0.36, 0.36, 0.022, 28);
    const pa = brim.attributes.position;
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), r = Math.hypot(x, pa.getZ(i)); const back = Math.max(0, -x / 0.36); const front = Math.max(0, x / 0.36); pa.setX(i, x * (1 + back * 0.45 - front * 0.3)); pa.setY(i, pa.getY(i) - Math.max(0, r - 0.2) * (0.5 + back * 0.9)); }
    brim.computeVertexNormals();
    const hat = group(skull, [-0.02, 0.2, 0], [0, 0, 0.22]);
    mesh(merge([xform(new THREE.SphereGeometry(0.22, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), [0, 0.0, 0], null, [1.02, 0.85, 1]), xform(new THREE.TorusGeometry(0.215, 0.018, 6, 24), [0, 0.01, 0], [Math.PI / 2, 0, 0])]), mYel, hat).userData.outlineThickness = 0.011;
    mesh(brim, mYel, hat, [0, 0.0, 0]).userData.outlineThickness = 0.011;
    // barboquejo
    mesh(tube([[0.0, 0.0, -0.21], [0.05, -0.18, -0.21], [0.13, -0.33, -0.12], [0.16, -0.36, 0.0]], 0.008, 12, 4), mDark, hat).userData.noOutline = true;
  }
  // barba enmarañada (cuelga de la mandíbula) + patillas en el cráneo
  {
    const R = rng(41), puffs = [];
    for (let i = 0; i < 16; i++) {
      const a = -1.2 + (i / 15) * 2.4, low = R();
      puffs.push(xform(new THREE.IcosahedronGeometry(0.055 + R() * 0.02, 1), [0.13 + Math.cos(a) * 0.07 - low * 0.03, -0.13 - low * 0.12 + Math.abs(a) * 0.04, Math.sin(a) * 0.15]));
    }
    puffs.push(xform(new THREE.ConeGeometry(0.07, 0.16, 8), [0.12, -0.27, 0.0], [0, 0, Math.PI - 0.3]));
    mesh(merge(puffs), mBeard, jaw).userData.outlineThickness = 0.01;
    const side = [];
    for (const zz of [-1, 1]) for (let i = 0; i < 3; i++) side.push(xform(new THREE.IcosahedronGeometry(0.045, 1), [0.04 + i * 0.04, -0.06 - i * 0.04, zz * (0.2 - i * 0.015)]));
    // bigote de morsa
    side.push(xform(new THREE.SphereGeometry(0.06, 12, 8), [0.225, -0.05, -0.05], [0, 0, 0.3], [0.6, 0.5, 1.2]), xform(new THREE.SphereGeometry(0.06, 12, 8), [0.225, -0.05, 0.05], [0, 0, 0.3], [0.6, 0.5, 1.2]));
    mesh(merge(side), mBeard, skull).userData.outlineThickness = 0.009;
  }

  // escopeta-arpón (en el pecho, del lado derecho, apuntando a +X)
  const gun = group(chest, [0.12, -0.13, 0.08], [0, 0.05, 0.05]);
  const recoil = group(gun);
  mesh(merge([
    xform(roundedBox(0.28, 0.07, 0.06, 0.025, 2), [-0.12, -0.01, 0], [0, 0, 0.12]),       // culata
    xform(roundedBox(0.05, 0.09, 0.045, 0.015, 2), [0.02, -0.06, 0], [0, 0, -0.3]),       // empuñadura
    xform(roundedBox(0.26, 0.05, 0.06, 0.02, 2), [0.14, 0.0, 0]),                          // guardamanos
  ]), mWood, recoil).userData.outlineThickness = 0.01;
  mesh(merge([
    xform(new THREE.CylinderGeometry(0.024, 0.028, 0.46, 12), [0.25, 0.04, 0], [0, 0, Math.PI / 2]),
    xform(new THREE.TorusGeometry(0.032, 0.01, 6, 14), [0.05, 0.04, 0], [0, Math.PI / 2, 0]),
    xform(new THREE.TorusGeometry(0.032, 0.01, 6, 14), [0.45, 0.04, 0], [0, Math.PI / 2, 0]),
    xform(new THREE.CylinderGeometry(0.03, 0.026, 0.04, 12), [0.49, 0.04, 0], [0, 0, Math.PI / 2]),
  ]), mBrass, recoil).userData.outlineThickness = 0.008;
  // arpón asomando: vara + punta con lengüetas
  const harp = group(recoil, [0.5, 0.04, 0]);
  mesh(merge([
    xform(new THREE.CylinderGeometry(0.009, 0.009, 0.12, 6), [0.06, 0, 0], [0, 0, Math.PI / 2]),
    xform(new THREE.ConeGeometry(0.03, 0.12, 8), [0.17, 0, 0], [0, 0, -Math.PI / 2]),
    xform(new THREE.ConeGeometry(0.012, 0.07, 4), [0.12, 0.025, 0], [0, 0, 0.6]),
    xform(new THREE.ConeGeometry(0.012, 0.07, 4), [0.12, -0.025, 0], [0, 0, Math.PI - 0.6]),
  ]), mSteel, harp).userData.outlineThickness = 0.007;
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.24, 0, 0); harp.add(muzzle);
  // soga: del arpón al rollo colgado del guardamanos
  mesh(merge([
    tube([[0.5, 0.06, 0.0], [0.42, 0.0, 0.04], [0.3, -0.07, 0.06], [0.18, -0.12, 0.06], [0.1, -0.14, 0.05]], 0.009, 14, 5),
    xform(new THREE.TorusGeometry(0.06, 0.018, 6, 16), [0.08, -0.17, 0.06], [0.2, 0.3, 0]),
    xform(new THREE.TorusGeometry(0.055, 0.018, 6, 16), [0.08, -0.17, 0.08], [0.1, 0.45, 0.2]),
  ]), mRope, recoil).userData.outlineThickness = 0.006;

  z.onUpdate((dt, p, S) => {
    let k = 0, rc = 0;
    if (S.action === 'shoot') {
      const u = S.at;
      k = u < 0.22 ? 0 : u < 0.5 ? 1 : 1 - smooth(0.5, 0.66, u);         // arpón fuera / recarga
      rc = u > 0.22 ? Math.exp(-(u - 0.22) * 10) * Math.sin(Math.min(Math.PI, (u - 0.22) * 16)) : 0;
      gun.rotation.z = 0.3 + 0.2 * smooth(0, 0.18, u) * (1 - smooth(0.55, 0.7, u)) + 0.35 * rc;
    } else gun.rotation.z = S.action === 'eat' ? -0.5 : 0.3 + 0.03 * Math.sin(S.time * 2);
    recoil.position.x = -0.07 * rc;
    harp.position.x = 0.5 + 0.6 * k; harp.visible = k < 0.5;
  });
  const inst = z.finish();
  inst.muzzle = muzzle;
  return inst;
}

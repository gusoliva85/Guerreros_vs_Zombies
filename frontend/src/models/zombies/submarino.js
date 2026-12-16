// Zombi Submarino: un zombi metido entero en un minisubmarino oxidado. Saca la cabeza por la escotilla de la
// torreta (con la tapa abierta), los brazos por dos juntas de goma laterales y las piernas por debajo.
// Hélice trasera que gira al andar, timones en cruz, ojos de buey con luz, periscopio que vigila (~1.55 de alto).
//  · walk: anadea bajo el casco, que cabecea y alabea; brazos "remando".  · eat: embiste y muerde.
//  · Armadura metal: setArmorStage(1) abolladuras, un ojo de buey roto, remiendo remachado;
//    (2) periscopio doblado, tapa de escotilla caída, una pala de hélice perdida y fuga de vapor.
//  · detach('armor') suelta el submarino entero (casco, torreta, periscopio, hélice); el zombi queda a pie.
//  · die, hurt, idle.
import * as THREE from 'three';
import { toon, glow, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, dentGeometry, swapGeo } from './_base.js';
import { strip, plateTex } from './_z56.js';

const HY = 0.27, RZ = 0.32, RY = 0.27; // centro del casco sobre la cadera y radios
const NECK_UP = 0.29;
let G = null;
function geos() {
  if (G) return G;
  // perfil del casco a lo largo de Y (luego se tumba sobre X): popa afinada, proa redonda
  const prof = [[0.0, -0.66], [0.06, -0.64], [0.13, -0.56], [0.22, -0.4], [0.27, -0.2], [0.29, 0.0], [0.29, 0.25], [0.27, 0.42], [0.22, 0.54], [0.13, 0.62], [0.0, 0.66]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const hull = new THREE.LatheGeometry(prof, 26);
  hull.rotateZ(-Math.PI / 2); // +Y → +X
  hull.scale(1, RY / 0.29, RZ / 0.29);
  hull.computeVertexNormals();
  G = {
    hull: [hull,
      dentGeometry(hull, [{ at: [0.35, 0.12, -0.25], r: 0.1, depth: 0.035 }, { at: [-0.3, 0.15, -0.26], r: 0.09, depth: 0.03 }]),
      dentGeometry(hull, [{ at: [0.35, 0.12, -0.25], r: 0.13, depth: 0.07 }, { at: [-0.3, 0.15, -0.26], r: 0.12, depth: 0.06 }, { at: [0.1, -0.15, 0.27], r: 0.1, depth: 0.05 }, { at: [0.5, -0.05, 0.12], r: 0.09, depth: 0.05 }])],
  };
  const blade = roundedBox(0.03, 0.15, 0.06, 0.012, 1);
  G.prop3 = merge([0, 1, 2].map((i) => xform(blade, [0, 0.08 * Math.cos(i * 2.094), 0.08 * Math.sin(i * 2.094)], [i * 2.094 + 0.4, 0, 0])));
  G.prop2 = merge([0, 1].map((i) => xform(blade, [0, 0.08 * Math.cos(i * 2.094), 0.08 * Math.sin(i * 2.094)], [i * 2.094 + 0.4, 0, 0])));
  return G;
}

export function build(opts = {}) {
  let armored = true;
  const z = createZombie({
    seed: 67, hair: true, bandaid: false, stubble: true, hunch: 0.15, gait: 'drag', walkPeriod: 1.5, faceTurn: 0.4,
    armPose: [1.2, 1.2], browSlant: [0.55, -0.25], eyeScale: 1.08, bareShin: true,
    uniform: ['#5b6a7d', '#4b5868', '#6c7a8a', '#414b58'], pants: '#6e5a48',
    poseMod: (p, S) => {
      if (!armored || S.action === 'die') return;
      // brazos que salen por los laterales y "reman"
      const w = S.time * (S.action === 'walk' ? 4.2 : 2);
      p.lShX = 1.25; p.rShX = 1.25; p.lShY = 0; p.rShY = 0;
      p.lShZ = 0.5 + 0.45 * Math.sin(w); p.rShZ = 0.5 + 0.45 * Math.sin(w + Math.PI);
      p.lElb = 0.5 + 0.2 * Math.sin(w + 1); p.rElb = 0.5 + 0.2 * Math.sin(w + Math.PI + 1); p.lWr = -0.4; p.rWr = -0.4;
      if (S.action === 'eat') { p.lShZ = 1.2 + 0.3 * Math.sin(S.time * 10); p.rShZ = 1.2 + 0.3 * Math.sin(S.time * 10 + 2); }
      p.spineZ *= 0.4; p.spineY *= 0.3; p.chestZ *= 0.4;
    },
    ...opts,
  });
  const { rig, mats } = z;
  strip(z, { tag: true, chain: true, buttons: true, epaulettes: true, patches: true, belt: true });
  const g = geos();
  rig.headPivot.position.y += NECK_UP; // cuello estirado hasta la escotilla

  const mHull = toon(0xffffff, { map: plateTex('sub', '#5d6b5a', { rivets: [0.18, 0.45, 0.72, 0.9], rust: 16, scratches: 20, seed: 71, panel: [[0.02, 0.05, 0.46, 0.9], [0.52, 0.05, 0.46, 0.9]] }), rim: 0xe0ffe8, rimStrength: 0.3 });
  const mTower = toon(0xffffff, { map: plateTex('subT', '#6a7866', { rivets: [0.1, 0.88], rust: 10, seed: 72, text: [{ s: 'Z-7', x: 0.75, y: 0.5, size: 70, color: '#f0e6c4', sx: 0.6 }, { s: 'Z-7', x: 0.25, y: 0.5, size: 70, color: '#f0e6c4', sx: 0.6 }] }), rim: 0xe0ffe8, rimStrength: 0.3 });
  const mRed = toon(0xa8362a, { rim: 0xffc0a0, rimStrength: 0.3 });
  const mBrass = toon(0xc9a046, { rim: 0xfff0b0, rimStrength: 0.5 });
  const mDark = toon(0x262a2c, { rimStrength: 0.3 });
  const mRubber = toon(0x1e1e20, { rimStrength: 0.25 });
  const mPort = glow(0xffd77a, 1.6);
  const mPortBroken = toon(0x1a1416);
  const mSteam = toon(0xffffff, { transparent: true, opacity: 0.7, rimStrength: 0.1 });

  // ---------------- el submarino (armadura) cuelga de la cadera: no se inclina con la joroba
  const sub = group(rig.hips, [0.04, HY, 0]);
  const rock = group(sub);
  const hull = mesh(g.hull[0], mHull, rock); hull.userData.outlineThickness = 0.014;
  // franja roja de flotación + anillo de proa
  mesh(merge([
    xform(new THREE.TorusGeometry(0.29, 0.022, 6, 28), [0.42, 0, 0], [0, Math.PI / 2, 0], [1, RY / 0.29, RZ / 0.29]),
    xform(new THREE.TorusGeometry(0.28, 0.02, 6, 28), [-0.25, 0, 0], [0, Math.PI / 2, 0], [1, RY / 0.29 * 0.98, RZ / 0.29 * 0.98]),
  ]), mRed, rock).userData.outlineThickness = 0.007;
  // ojos de buey (lado cámara) con luz cálida
  const ports = [[0.3, 0.04], [-0.12, 0.05]];
  mesh(merge(ports.map(([x, y]) => xform(new THREE.TorusGeometry(0.06, 0.018, 8, 18), [x, y, -RZ * 0.96], [0, 0, 0]))), mBrass, rock).userData.outlineThickness = 0.006;
  const portA = mesh(new THREE.CircleGeometry(0.055, 16), mPort, rock, [ports[0][0], ports[0][1], -RZ * 0.965], [0, Math.PI, 0]);
  const portB = mesh(new THREE.CircleGeometry(0.055, 16), mPort, rock, [ports[1][0], ports[1][1], -RZ * 0.965], [0, Math.PI, 0]);
  const cracked = mesh(new THREE.CircleGeometry(0.055, 7), mPortBroken, rock, [ports[1][0], ports[1][1], -RZ * 0.97], [0, Math.PI, 0.3]);
  cracked.visible = false; cracked.userData.noOutline = true;
  // juntas de goma por donde salen los brazos
  mesh(merge([xform(new THREE.TorusGeometry(0.07, 0.03, 8, 16), [0.07, -0.05, -RZ * 0.9]), xform(new THREE.TorusGeometry(0.07, 0.03, 8, 16), [0.07, -0.05, RZ * 0.9])]), mRubber, rock).userData.outlineThickness = 0.007;
  // remiendo remachado (estado 1+)
  const patch = mesh(roundedBox(0.16, 0.12, 0.03, 0.02, 2), mBrass, rock, [0.42, 0.13, -0.22], [0.5, -0.4, 0]); patch.visible = false;
  // torreta con escotilla abierta (la cabeza asoma por ella)
  const tower = group(rock, [0.08, RY - 0.03, 0]);
  mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.2, 22, 1, true), mTower, tower, [0, 0.1, 0], null, [1.15, 1, 1]).userData.outlineThickness = 0.011;
  tower.children[0].material.side = THREE.DoubleSide;
  mesh(merge([xform(new THREE.TorusGeometry(0.2, 0.025, 8, 24), [0, 0.2, 0], [Math.PI / 2, 0, 0], [1.15, 1, 1]), xform(new THREE.CylinderGeometry(0.02, 0.02, 0.08, 8), [-0.24, 0.21, 0], [Math.PI / 2, 0, 0])]), mBrass, tower).userData.outlineThickness = 0.007;
  const hatch = group(tower, [-0.24, 0.21, 0]);
  mesh(merge([xform(new THREE.CylinderGeometry(0.17, 0.17, 0.035, 20), [0, 0, 0]), xform(new THREE.TorusGeometry(0.07, 0.014, 6, 14), [0, 0.03, 0], [Math.PI / 2, 0, 0])]), mTower, hatch, [-0.17, 0, 0]).userData.outlineThickness = 0.009;
  // periscopio
  const peri = group(tower, [-0.2, 0.15, -0.06]);
  const periTop = group(peri, [0, 0.4, 0]);
  mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.42, 10), mDark, peri, [0, 0.2, 0]).userData.outlineThickness = 0.006;
  mesh(merge([xform(roundedBox(0.12, 0.06, 0.06, 0.02, 2), [0.03, 0.02, 0]), xform(new THREE.CylinderGeometry(0.024, 0.024, 0.01, 12), [0.09, 0.02, 0], [0, 0, Math.PI / 2])]), mDark, periTop).userData.outlineThickness = 0.006;
  mesh(new THREE.CircleGeometry(0.02, 10), glow(0x9fe8ff, 1.8), periTop, [0.096, 0.02, 0], [0, Math.PI / 2, 0]);
  // popa: timones en cruz + hélice
  const stern = group(rock, [-0.62, 0, 0]);
  mesh(merge([xform(roundedBox(0.16, 0.34, 0.025, 0.012, 2), [0.04, 0, 0]), xform(roundedBox(0.16, 0.025, 0.38, 0.012, 2), [0.04, 0, 0])]), mRed, stern).userData.outlineThickness = 0.008;
  const prop = group(stern, [-0.06, 0, 0]);
  mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.06, 10), mBrass, prop, [0, 0, 0], [0, 0, Math.PI / 2]);
  const blades = mesh(g.prop3, mBrass, prop); blades.userData.outlineThickness = 0.006;
  // fuga de vapor (estado 2)
  const steam = mesh(new THREE.IcosahedronGeometry(0.06, 1), mSteam, rock, [0.1, -0.15, 0.3]); steam.userData.noOutline = true; steam.visible = false;

  let stage = 0;
  z.setArmor({
    object: sub,
    setStage(n) {
      stage = n;
      swapGeo(hull, g.hull[n]);
      swapGeo(blades, n >= 2 ? g.prop2 : g.prop3);
      patch.visible = n >= 1; cracked.visible = n >= 1; portB.visible = n < 1;
      peri.rotation.set(n >= 2 ? -0.5 : 0, 0, n >= 2 ? 0.4 : 0);
      periTop.rotation.z = n >= 2 ? -0.9 : 0;
      steam.visible = n >= 2;
    },
    onDetach() { armored = false; rig.headPivot.position.y -= NECK_UP; },
  });

  let spin = 0;
  z.onUpdate((dt, p, S) => {
    if (!armored) return;
    const t = S.time, a = S.action;
    const walk = a === 'walk';
    spin += (walk ? 14 : a === 'eat' ? 20 : a === 'die' ? 0 : 3) * dt;
    prop.rotation.x = spin;
    // cabeceo/alabeo del casco con el paso
    const w = S.walkPh * Math.PI * 2;
    rock.rotation.set(walk ? 0.06 * Math.sin(w) : 0.02 * Math.sin(t * 1.3), 0, walk ? 0.04 * Math.sin(2 * w) : a === 'eat' ? -0.08 - 0.06 * Math.sin(t * 10) : 0.02 * Math.sin(t * 1.1));
    // escotilla abierta que traquetea; caída en estado 2
    hatch.rotation.z = stage >= 2 ? 2.2 : 1.9 + 0.08 * Math.sin(t * 9);
    // periscopio que vigila
    periTop.rotation.y = 0.6 * Math.sin(t * 0.7);
    if (steam.visible) { const k = (t * 1.6) % 1; steam.position.set(0.1 + k * 0.1, -0.12 + k * 0.25, 0.3 + k * 0.1); steam.scale.setScalar(0.4 + k * 1.5); mSteam.opacity = 0.75 * (1 - k); }
    // los ojos de buey parpadean
    mPort.color.setScalar(Math.sin(t * 2.3) > -0.8 ? 1.6 : 0.6).multiply(new THREE.Color(0xffd77a));
  });
  return z.finish();
}

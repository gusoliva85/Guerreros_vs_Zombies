// Helpers extra para los zombis de los mundos 7-9 (no modifica _base.js).
//  · tube(): tubo por puntos.  · sparks(): partículas glow en una sola malla instanciada.
//  · miniZombie(): zombi chiquito y barato (~20 mallas) con el mismo estilo/texturas que createZombie,
//    para modelos con varios zombis (trineo, ariete). Se anima con poseMini().
//  · flingSelf(): si el motor no se lleva una pieza soltada (p. ej. los esquís), la anima el propio modelo.
import * as THREE from 'three';
import { toon, glow, roundedBox, capsule } from '../../core/toon.js';
import { mesh, group, merge, xform, headTexture, skinTexture, uniformTexture, pantsTexture, dirAE, rng } from './_base.js';

export const ZA = new THREE.Vector3(0, 0, 1);
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp01 = (x) => Math.max(0, Math.min(1, x));

/** Tubo por una lista de puntos [x,y,z]. */
export function tube(pts, r, seg = 12, rad = 6, closed = false) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), seg, r, rad, closed);
}
/** Cilindro a lo largo de X entre x0 y x1. */
export function cylX(r0, r1, x0, x1, seg = 12, y = 0, z = 0) {
  return xform(new THREE.CylinderGeometry(r1, r0, Math.abs(x1 - x0), seg), [(x0 + x1) / 2, y, z], [0, 0, -Math.PI / 2]);
}

/**
 * Partículas glow instanciadas (1 draw call). api.set(i, x, y, z, s) / api.hide(i). Coordenadas en el padre.
 */
export function sparks(parent, n, color, intensity = 2.4, geo = null, o = {}) {
  const g = geo || new THREE.IcosahedronGeometry(1, 0);
  const mat = glow(color, intensity, { transparent: true, opacity: o.opacity ?? 0.95, additive: o.additive ?? true, depthWrite: false });
  const im = new THREE.InstancedMesh(g, mat, n);
  im.userData.noOutline = true; im.castShadow = false; im.receiveShadow = false; im.frustumCulled = false; im.renderOrder = 4;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
  const api = {
    mesh: im, mat,
    set(i, x, y, z, s, rot = 0) { q.setFromAxisAngle(ZA, rot); m4.compose(v.set(x, y, z), q, s3.set(s, s, s)); im.setMatrixAt(i, m4); im.instanceMatrix.needsUpdate = true; },
    hide(i) { api.set(i, 0, 0, 0, 0.00001); },
    hideAll() { for (let i = 0; i < n; i++) api.hide(i); },
  };
  api.hideAll();
  parent.add(im);
  return api;
}

/**
 * Si el motor no reubicó la pieza soltada (sigue colgando de `home`), el modelo la lanza él mismo:
 * devuelve un updater (dt) => void que la hace volar con gravedad y desaparecer.
 */
export function flingSelf(obj, home, vel = [1.2, 2.2, 0.4], spin = [3, 0, 6], life = 1.1) {
  const v = new THREE.Vector3(...vel);
  let t = 0;
  return (dt) => {
    if (!obj.visible || obj.parent !== home) return; // el motor se la llevó → no tocar
    t += dt;
    v.y -= 6 * dt;
    obj.position.addScaledVector(v, dt);
    if (obj.position.y < 0.02) { obj.position.y = 0.02; v.y = Math.abs(v.y) * 0.3; v.x *= 0.6; v.z *= 0.6; }
    obj.rotation.x += spin[0] * dt; obj.rotation.y += spin[1] * dt; obj.rotation.z += spin[2] * dt;
    if (t > life) obj.visible = false;
  };
}

// ---------------------------------------------------------------- mini zombi
const MG = {};
function miniGeos() {
  if (MG.ready) return MG;
  MG.ready = true;
  const prof = [[0.0, -0.04], [0.12, -0.035], [0.152, 0.0], [0.162, 0.06], [0.158, 0.13], [0.142, 0.19], [0.112, 0.235], [0.06, 0.255], [0.0, 0.26]].map(([r, y]) => new THREE.Vector2(r, y));
  MG.torso = new THREE.LatheGeometry(prof, 18);
  MG.belt = merge([xform(new THREE.TorusGeometry(0.155, 0.017, 6, 20), [0, 0.035, 0], [Math.PI / 2, 0, 0]), xform(roundedBox(0.016, 0.04, 0.05, 0.006, 1), [0.157, 0.035, 0])]);
  MG.leg = merge([xform(capsule(0.052, 0.09, 4, 10), [0, -0.07, 0]), xform(capsule(0.045, 0.08, 4, 10), [0.01, -0.19, 0])]);
  const boot = roundedBox(0.17, 0.085, 0.11, 0.038, 2);
  MG.boot = merge([xform(boot, [0.035, -0.27, 0]), xform(roundedBox(0.18, 0.022, 0.118, 0.01, 1), [0.035, -0.31, 0])]);
  MG.sleeve = merge([xform(new THREE.SphereGeometry(0.058, 12, 8), [0, 0, 0]), xform(capsule(0.048, 0.07, 4, 10), [0, -0.06, 0])]);
  const fing = capsule(0.012, 0.03, 3, 6);
  MG.fore = merge([xform(capsule(0.032, 0.08, 4, 8), [0, -0.05, 0]), xform(new THREE.SphereGeometry(1, 10, 8), [-0.003, -0.125, 0], null, [0.032, 0.042, 0.038]),
    xform(fing, [-0.01, -0.17, -0.02], [0.12, 0, -0.5]), xform(fing, [-0.012, -0.178, 0.0], [0, 0, -0.55]), xform(fing, [-0.01, -0.168, 0.02], [-0.14, 0, -0.45])]);
  // cráneo con bultos
  const g = new THREE.SphereGeometry(0.19, 20, 14);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const d = v.clone().normalize();
    let k = 1 + 0.03 * Math.sin(d.x * 5 + 1) * Math.sin(d.y * 4 + 2);
    if (d.y > 0) k *= 1 + d.y * 0.08;
    if (d.x < -0.3) k *= 1 - (-d.x - 0.3) * 0.12;
    k += 0.03 * Math.exp(-((d.x - 0.75) ** 2 + (d.y - 0.45) ** 2 + d.z * d.z) / 0.05);
    v.multiplyScalar(k); p.setXYZ(i, v.x, v.y * 1.04, v.z * 0.97);
  }
  g.computeVertexNormals();
  MG.cranium = g;
  MG.sphere = new THREE.SphereGeometry(1, 14, 10);
  MG.jaw = xform(new THREE.SphereGeometry(1, 16, 10), [0.07, -0.058, 0], null, [0.148, 0.082, 0.14]);
  const tooth = roundedBox(0.03, 0.045, 0.02, 0.008, 1);
  MG.teeth = merge([xform(tooth, [0.19, -0.02, -0.07], [0, 0.4, 0.2]), xform(tooth, [0.205, -0.015, 0.02], [0, -0.1, -0.15], [1, 1.25, 1]), xform(tooth, [0.18, -0.02, 0.085], [0, -0.5, 0.1], [0.8, 0.8, 1])]);
  MG.nose = merge([xform(MG.sphere, [0.188, -0.004, -0.015], [0, 0, 0.4], [0.038, 0.03, 0.034]), xform(MG.sphere, [-0.01, 0, -0.185], [0.3, 0, 0.5], [0.034, 0.05, 0.018]), xform(MG.sphere, [-0.01, 0.01, 0.185], [-0.2, 0, -0.2], [0.035, 0.058, 0.018])]);
  MG.stump = new THREE.CylinderGeometry(1, 1, 1, 10);
  MG.helmet = merge([xform(new THREE.SphereGeometry(0.215, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), [0, 0, 0], null, [1, 0.92, 1]), xform(new THREE.TorusGeometry(0.22, 0.02, 6, 22), [0, 0.005, 0], [Math.PI / 2, 0, 0], [1.08, 1.08, 1])]);
  MG.cap = merge([xform(new THREE.CylinderGeometry(0.17, 0.2, 0.11, 16), [0, 0.03, 0]), xform(new THREE.CylinderGeometry(0.13, 0.13, 0.014, 14, 1, false, -Math.PI / 2, Math.PI), [0.15, -0.02, 0], [0, 0, -0.15], [1.1, 1, 1.35])]);
  MG.beanie = merge([xform(new THREE.SphereGeometry(0.2, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), [0, 0, 0], null, [1, 1.05, 1]), xform(new THREE.TorusGeometry(0.19, 0.035, 6, 20), [0, 0.0, 0], [Math.PI / 2, 0, 0]), xform(new THREE.SphereGeometry(0.05, 10, 8), [-0.03, 0.22, 0])]);
  return MG;
}

/** Materiales compartidos por los minis de un mismo modelo (por instancia del modelo). */
export function miniMats(o = {}) {
  const skin = o.skin || '#8eb59e', seed = o.seed || 31;
  const sc = new THREE.Color(skin);
  return {
    head: toon(0xffffff, { map: headTexture(skin, seed, { scar: false }), rim: 0xd8fff0, rimStrength: 0.18 }),
    skin: toon(0xffffff, { map: skinTexture(skin, seed + 1), rim: 0xd8fff0, rimStrength: 0.18 }),
    skinPlain: toon(sc.clone().multiplyScalar(0.9), { rim: 0xd8fff0, rimStrength: 0.25 }),
    jacket: toon(0xffffff, { map: uniformTexture(o.uniform || ['#5b6a7d', '#4b5868', '#6c7a8a', '#414b58'], seed + 3), rim: 0xcfe0ff, rimStrength: 0.25 }),
    pants: toon(0xffffff, { map: pantsTexture(o.pants || '#6e5a48', seed + 5) }),
    boot: toon(0x3a302d, { rimStrength: 0.35 }),
    leather: toon(0x5e4330),
    mouth: toon(0x3a0f1c, { rimStrength: 0 }),
    teeth: toon(0xf2e7bd, { rimStrength: 0.15 }),
    eyeWhite: toon(0xe4e0bf, { rimStrength: 0 }),
    pupil: toon(0x161216, { rimStrength: 0 }),
    brow: toon(0x2c3430, { rimStrength: 0.04 }),
    flesh: toon(0x8a2a3a), bone: toon(0xf0e8cc),
    helmet: toon(o.helmet ?? 0x5a6570, { rim: 0xe8f2ff, rimStrength: 0.45 }),
  };
}

/**
 * Zombi chiquito. cfg: { mats, hat: 'helmet'|'cap'|'beanie'|null, hatMat, eyeBig, eyeSmall, browSlant:[a,b], legs (bool), seed }
 * Devuelve { root, body, hips, spine, chest, headPivot, skull, jaw, arms:{L,R}, legs:{L,R}, eyes, hat, armStump, neckStump }.
 */
export function miniZombie(parent, cfg = {}) {
  const G = miniGeos();
  const M = cfg.mats;
  const root = group(parent, cfg.pos, cfg.rot);
  if (cfg.scale) root.scale.setScalar(cfg.scale);
  const body = group(root);
  const hips = group(body, [0, 0.3, 0]);
  const legs = {};
  if (cfg.legs !== false) {
    for (const [side, sz] of [['L', -1], ['R', 1]]) {
      const leg = group(hips, [0, 0, sz * 0.075]);
      mesh(G.leg, M.pants, leg);
      mesh(G.boot, M.boot, leg);
      legs[side] = leg;
    }
  }
  const spine = group(hips, [0, 0.0, 0]);
  mesh(G.torso, M.jacket, spine, null, null, [1, 1, 0.88]);
  if (cfg.belt !== false) mesh(G.belt, M.leather, spine, null, null, [1, 1, 0.88]);
  const chest = group(spine, [0, 0.19, 0]);
  const arms = {};
  for (const [side, sz] of [['L', -1], ['R', 1]]) {
    const sh = group(chest, [0.0, 0.02, sz * 0.15]);
    mesh(G.sleeve, M.jacket, sh);
    const elbow = group(sh, [0, -0.11, 0]);
    const fore = group(elbow);
    mesh(G.fore, M.skin, fore);
    arms[side] = { sh, elbow, fore };
  }
  const armStump = group(arms.L.elbow);
  mesh(G.stump, M.flesh, armStump, [0, -0.01, 0], null, [0.04, 0.016, 0.04]);
  armStump.visible = false;
  const headPivot = group(chest, [0.035, 0.06, 0]);
  const neckStump = group(chest, [0.04, 0.06, 0]);
  mesh(G.stump, M.flesh, neckStump, null, null, [0.05, 0.02, 0.05]);
  mesh(G.stump, M.bone, neckStump, [0, 0.02, 0], null, [0.016, 0.03, 0.016]);
  neckStump.visible = false;
  const skull = group(headPivot, [0, 0.16, 0]);
  if (cfg.headScale) skull.scale.setScalar(cfg.headScale);
  mesh(G.cranium, M.head, skull);
  mesh(G.sphere, M.mouth, skull, [0.085, -0.062, 0], null, [0.105, 0.064, 0.1]);
  const jaw = group(skull, [0, -0.05, 0]);
  mesh(G.jaw, M.head, jaw);
  mesh(G.teeth, M.teeth, jaw).userData.outlineThickness = 0.006;
  mesh(G.nose, M.skinPlain, skull);
  // ojos desparejos (grande hacia la cámara, -Z)
  const eyes = [];
  const R = rng(cfg.seed || 1);
  for (const [az, el, r, pr, dist] of [[-0.5, 0.18, cfg.eyeBig || 0.07, 0.022, 0.16], [0.47, 0.2, cfg.eyeSmall || 0.047, 0.022, 0.168]]) {
    const dir = dirAE(az, el);
    const e = group(skull);
    e.position.copy(dir.clone().multiplyScalar(dist));
    e.quaternion.setFromUnitVectors(ZA, dir);
    const inner = group(e);
    mesh(G.sphere, M.eyeWhite, inner, null, null, [r, r, r * 0.9]);
    const look = group(inner);
    const pup = mesh(G.sphere, M.pupil, look, [0, 0, r * 0.86], null, [pr, pr, pr * 0.45]);
    pup.userData.outlineThickness = 0.004;
    eyes.push({ e, inner, look, pup, ph: R() * 3 });
  }
  // cejas
  const bs = cfg.browSlant || [0.35, -0.45];
  {
    const parts = [];
    for (const [az, el, len, slant] of [[-0.5, 0.52, 0.09, bs[0]], [0.47, 0.47, 0.07, bs[1]]]) {
      const n = dirAE(az, el), t = new THREE.Vector3(-Math.sin(az), 0, Math.cos(az));
      const axis = t.multiplyScalar(Math.cos(slant)).add(new THREE.Vector3(0, Math.sin(slant), 0)).normalize();
      const m4 = new THREE.Matrix4().compose(n.multiplyScalar(0.198), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis), new THREE.Vector3(1, 1, 1));
      parts.push(capsule(0.017, len, 3, 6).applyMatrix4(m4));
    }
    mesh(merge(parts), M.brow, skull);
  }
  let hat = null;
  if (cfg.hat) {
    const hg = cfg.hat === 'helmet' ? G.helmet : cfg.hat === 'cap' ? G.cap : G.beanie;
    hat = mesh(hg, cfg.hatMat || M.helmet, skull, cfg.hat === 'helmet' ? [0, 0.06, 0] : [0, 0.09, 0], cfg.hatRot || [0.15, 0, 0.12]);
    hat.userData.outlineThickness = 0.011;
  }
  return { root, body, hips, spine, chest, headPivot, skull, jaw, arms, legs, eyes, hat, armStump, neckStump, t0: R() * 5 };
}

/** Aplica una pose a un mini (campos opcionales, en radianes). */
export function poseMini(m, p, time) {
  m.body.position.set(p.x || 0, p.y || 0, 0);
  m.body.rotation.set(p.bodyX || 0, 0, p.bodyZ || 0);
  m.hips.position.y = 0.3 + (p.hipsY || 0);
  m.spine.rotation.set(p.spineX || 0, p.spineY || 0, p.spineZ ?? -0.2);
  m.headPivot.rotation.set(p.headX || 0, p.headY ?? 0.35, p.headZ ?? 0.25);
  m.jaw.rotation.z = -(p.jaw ?? 0.15);
  m.arms.L.sh.rotation.set(p.lShX || 0, p.lShY ?? 0.15, p.lSh ?? 1.4); m.arms.L.elbow.rotation.z = p.lElb ?? 0.1;
  m.arms.R.sh.rotation.set(-(p.rShX || 0), p.rShY ?? -0.15, p.rSh ?? 1.3); m.arms.R.elbow.rotation.z = p.rElb ?? 0.1;
  if (m.legs.L) { m.legs.L.rotation.set(p.lHipX || 0, 0, p.lHip || 0); m.legs.R.rotation.set(p.rHipX || 0, 0, p.rHip || 0); }
  // ojos: parpadeo descoordinado + pupilas que vagan; muertos → cerrados
  const t = time + m.t0;
  m.eyes.forEach((e, i) => {
    const per = i ? 4.1 : 3.3, x = (t + e.ph) % per;
    const b = x < 0.13 ? Math.sin((x / 0.13) * Math.PI) : 0;
    const dead = p.dead || 0;
    e.inner.scale.set(1, Math.max(0.08, (1 - b) * (1 - 0.85 * dead)) * (p.wide || 1), 1);
    e.look.rotation.set(0.25 * Math.sin(t * (1.7 + i * 0.6)) - 0.1, (i ? 0.3 : -0.35) + 0.25 * Math.sin(t * 1.1 + i), 0);
  });
}

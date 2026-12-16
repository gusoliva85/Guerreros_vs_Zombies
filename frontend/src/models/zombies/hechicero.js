// Zombi Hechicero de Guerra: un viejo zombi con túnica violeta llena de parches militares (galones,
// insignias, un bolsillo de chaqueta cosido), barba gris larga y deshilachada, y un sombrero puntiagudo
// con la punta doblada que atraviesa un casco militar. Lleva una varita torcida con una estrella que
// brilla y suelta chispas.
//  · summon (~1 s): se echa atrás, dibuja círculos con la varita (estela de chispas) y la apunta al frente.
import * as THREE from 'three';
import { toon, glow, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, smooth, rng, raggedTube } from './_base.js';
import { sparks } from './_extra.js';

const SUMMON = 1.0;

function robeTex() {
  return paintedTexture('zWizRobe', 256, (g, S) => {
    const R = rng(121);
    g.fillStyle = '#5a3a86'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 1200; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '20,10,30' : '230,210,255'},${0.08 * R()})`; g.fillRect(R() * S, R() * S, 3, 2); }
    // estrellitas y lunas bordadas
    g.fillStyle = '#e8c23a';
    for (let i = 0; i < 14; i++) { const x = R() * S, y = R() * S * 0.8; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 3 : 7; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }
    // parches militares: galones, insignia redonda, rectángulo de camuflaje
    g.fillStyle = '#6b7a3a'; g.fillRect(S * 0.08, S * 0.35, 50, 40); g.fillStyle = '#4f5c2a'; g.fillRect(S * 0.1, S * 0.37, 20, 14); g.fillRect(S * 0.18, S * 0.42, 22, 12);
    g.strokeStyle = 'rgba(20,20,10,0.8)'; g.setLineDash([4, 3]); g.lineWidth = 2; g.strokeRect(S * 0.08, S * 0.35, 50, 40);
    g.setLineDash([]);
    g.fillStyle = '#e8c23a'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(S * 0.45, S * 0.5 + i * 12); g.lineTo(S * 0.45 + 18, S * 0.5 + 10 + i * 12); g.lineTo(S * 0.45 + 36, S * 0.5 + i * 12); g.lineTo(S * 0.45 + 36, S * 0.5 + 5 + i * 12); g.lineTo(S * 0.45 + 18, S * 0.5 + 15 + i * 12); g.lineTo(S * 0.45, S * 0.5 + 5 + i * 12); g.fill(); }
    g.fillStyle = '#b8392c'; g.beginPath(); g.arc(S * 0.75, S * 0.3, 18, 0, 7); g.fill(); g.fillStyle = '#f0e4c2'; g.beginPath(); g.arc(S * 0.75, S * 0.3, 8, 0, 7); g.fill();
    // bajo chamuscado y embarrado
    const gr = g.createLinearGradient(0, S * 0.75, 0, S); gr.addColorStop(0, 'rgba(30,20,20,0)'); gr.addColorStop(1, 'rgba(30,20,20,0.6)');
    g.fillStyle = gr; g.fillRect(0, S * 0.75, S, S * 0.25);
  }, { repeat: true });
}

export function build(opts = {}) {
  const st = { cast: 0, wave: 0 };
  const summonPose = (dt, S, B) => {
    const p = B.base(), t = S.at;
    const up = smooth(0, 0.2, t), swirl = smooth(0.15, 0.3, t) * (1 - smooth(0.68, 0.76, t)), point = smooth(0.7, 0.8, t), rec = smooth(0.85, 1.0, t);
    const a = (t - 0.15) * Math.PI * 2 * 2.2;
    p.spineZ = -0.15 + 0.3 * up - 0.45 * point + 0.3 * rec; p.chestZ = 0.05 * up; p.headZ = 0.2 + 0.25 * up - 0.2 * point; p.headY = 0.25; p.jaw = 0.1 + 0.5 * swirl + 0.3 * point * (1 - rec);
    p.rShZ = 1.3 + 1.3 * up - 1.2 * point + 0.2 * rec + 0.35 * Math.sin(a) * swirl; p.rShX = 0.3 * Math.cos(a) * swirl; p.rShY = -0.1; p.rElb = 0.4 - 0.3 * point; p.rWr = 0.3 * Math.sin(a * 1.5) * swirl;
    p.lShZ = 1.2 + 0.6 * up - 0.3 * point; p.lShY = 0.5; p.lElb = 0.6; p.lWr = 0.4; // mano abierta, como conjurando
    p.lHip = -0.15 - 0.2 * point; p.rHip = 0.2 + 0.25 * point; p.rKnee = -0.3 * point; p.lFoot = 0.1;
    p.sq = 1 + 0.04 * up - 0.06 * point;
    st.cast = swirl + point * (1 - rec); st.wave = swirl;
    return p;
  };
  const z = createZombie({
    seed: 83, hair: false, bandaid: false, stubble: false, mustache: false, hunch: 1.15, gait: 'drag', walkPeriod: 1.45, faceTurn: 0.36,
    armPose: [1.6, 1.1], browSlant: [0.7, -0.1], smallLid: 0.5, bigLid: 0.25, eyeScale: 0.95, bareShin: false, skin: '#93b39c',
    uniform: ['#5a3a86', '#4e317a', '#674696', '#432a6c'], pants: '#3e2c56',
    actions: { summon: { dur: SUMMON, next: 'walk', blend: 0.1, pose: summonPose } },
    poseMod: (p, S) => { // la varita en alto, sostenida con pompa
      if (S.action === 'summon' || S.action === 'die') return;
      p.rShZ = 1.25 + 0.08 * Math.sin(S.time * 2.4); p.rShY = -0.15; p.rElb = 0.6; p.rWr = 0.2;
    },
    ...opts,
  });
  const { skull, jaw, rig, arms, mats } = z;
  const mRobe = toon(0xffffff, { map: robeTex(), rim: 0xe0c8ff, rimStrength: 0.3 });
  mats.jacket.map = robeTex(); mats.jacket.needsUpdate = true;
  mats.jacketPlain.color.set(0x4a2f72);

  // ---------- falda de la túnica hasta los tobillos (bajo deshilachado)
  const skirt = raggedTube(0.235, 0.3, 0.36, 22, 41, 0.05);
  mesh(skirt, mRobe, rig.hips, [0, -0.17, 0], null, [1, 1, 0.92]).material.side = THREE.DoubleSide;
  // fajín de cuerda con borla
  const mRope = toon(0xd8b25a, { rimStrength: 0.35 });
  mesh(merge([xform(new THREE.TorusGeometry(0.222, 0.016, 6, 26), [0, 0.04, 0], [Math.PI / 2, 0, 0], [1, 0.88, 1]), xform(new THREE.CylinderGeometry(0.01, 0.01, 0.14, 5), [0.16, -0.03, -0.15], [0, 0, 0.1]), xform(new THREE.ConeGeometry(0.025, 0.05, 8), [0.17, -0.11, -0.155])]), mRope, rig.spine).userData.outlineThickness = 0.006;
  // mangas acampanadas
  for (const s of ['L', 'R']) mesh(new THREE.CylinderGeometry(0.075, 0.12, 0.13, 14, 1, true), mRobe, arms[s].fore, [0, -0.03, 0]).material.side = THREE.DoubleSide;

  // ---------- barba larga y deshilachada (en la mandíbula)
  const mBeard = toon(0xe6e2d6, { rimStrength: 0.35 });
  {
    const cone = new THREE.ConeGeometry(1, 1, 6);
    const parts = [[0.18, -0.16, 0.0, 0.0, 0.065, 0.26], [0.15, -0.13, -0.08, -0.25, 0.05, 0.2], [0.15, -0.13, 0.08, 0.25, 0.05, 0.2], [0.2, -0.2, -0.03, -0.1, 0.035, 0.24], [0.11, -0.08, -0.14, -0.6, 0.045, 0.14], [0.11, -0.08, 0.14, 0.6, 0.045, 0.14]];
    mesh(merge(parts.map(([x, y, zz, rx, r, h]) => xform(cone, [x + 0.05, y - h * 0.25, zz], [rx, 0, Math.PI - 0.15], [r * 1.25, h * 1.1, r]))), mBeard, jaw).userData.outlineThickness = 0.008;
    // bigote caído
    mesh(merge([xform(new THREE.CapsuleGeometry(0.022, 0.07, 4, 8), [0.235, -0.05, -0.05], [0.9, 0, 0.3]), xform(new THREE.CapsuleGeometry(0.022, 0.07, 4, 8), [0.235, -0.05, 0.05], [-0.9, 0, 0.3])]), mBeard, skull).userData.outlineThickness = 0.007;
  }

  // ---------- sombrero puntiagudo que atraviesa un casco militar
  const hatG = group(skull, [-0.01, 0.17, 0], [0.05, 0, 0.2]);
  const mHelm = toon(0x5c6a58, { rim: 0xe8f2ff, rimStrength: 0.45 });
  mesh(merge([xform(new THREE.SphereGeometry(0.255, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), [0, -0.03, 0], null, [1, 0.85, 1]), xform(new THREE.TorusGeometry(0.255, 0.022, 6, 26), [0, -0.0, 0], [Math.PI / 2, 0, 0], [1.08, 1.08, 1])]), mHelm, hatG).userData.outlineThickness = 0.011;
  const mHat = toon(0xffffff, { map: robeTex(), rim: 0xe0c8ff, rimStrength: 0.35 });
  // cono en tres tramos: el último doblado y caído
  const hat1 = group(hatG, [0, 0.12, 0]);
  mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.2, 16), mHat, hat1, [0, 0.07, 0]);
  const hat2 = group(hat1, [0, 0.17, 0], [0, 0, 0.25]);
  mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.18, 14), mHat, hat2, [0, 0.08, 0]);
  const hat3 = group(hat2, [0, 0.17, 0], [0, 0, 1.2]);
  mesh(new THREE.ConeGeometry(0.05, 0.17, 12), mHat, hat3, [0, 0.07, 0]);
  mesh(new THREE.SphereGeometry(0.025, 8, 6), toon(0xe8c23a, { rimStrength: 0.4 }), hat3, [0, 0.16, 0]);

  // ---------- varita (mano derecha), estrella brillante y chispas
  const wand = group(arms.R.wrist, [-0.004, -0.05, 0]);
  const wAim = group(wand);
  mesh(merge([xform(new THREE.CylinderGeometry(0.009, 0.014, 0.36, 6), [0.15, 0, 0], [0, 0, -Math.PI / 2 + 0.05]), xform(new THREE.SphereGeometry(0.018, 8, 6), [0.06, 0.004, 0]), xform(new THREE.SphereGeometry(0.014, 8, 6), [0.2, 0.01, 0])]), toon(0x5e3e26), wAim).userData.outlineThickness = 0.005;
  const starShape = new THREE.Shape();
  for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 0.022 : 0.05; const x = Math.cos(a) * r, y = Math.sin(a) * r; k ? starShape.lineTo(x, y) : starShape.moveTo(x, y); }
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.016, bevelEnabled: false }); starGeo.translate(0, 0, -0.008);
  const starG = group(wAim, [0.35, 0.01, 0]);
  const star = mesh(starGeo, glow(0xffe070, 2.4), starG, null, [0, Math.PI / 2 - 0.4, 0]);
  const halo = mesh(new THREE.SphereGeometry(0.07, 12, 8), glow(0xc080ff, 1.4, { transparent: true, opacity: 0.25, additive: true, depthWrite: false }), starG);
  halo.renderOrder = 4;
  const fx = sparks(rig.root, 14, 0xffd870, 2.6, new THREE.OctahedronGeometry(1, 0));
  const fx2 = sparks(rig.root, 8, 0xc080ff, 2.4, new THREE.OctahedronGeometry(1, 0));
  const muzzle = group(starG);

  const trail = Array.from({ length: 14 }, () => new THREE.Vector3());
  let head = 0, acc = 0;
  const tmp = new THREE.Vector3();
  z.onUpdate((dt, p, S) => {
    const t = S.time;
    const chain = p.fallZ + p.spineZ + p.chestZ + p.rShZ + p.rElb + p.rWr;
    const want = S.action === 'summon' ? 0.35 + 0.6 * st.wave * Math.sin(t * 20) : 0.55;
    wand.rotation.set(-p.rShX, 0, want - chain);
    // punta del sombrero bamboleante
    hat3.rotation.z = 1.2 + 0.25 * Math.sin(t * 5) - (p.headZ - 0.3) * 0.5;
    hat2.rotation.z = 0.25 + 0.06 * Math.sin(t * 5 - 0.6);
    // estrella: gira y late (más al conjurar)
    const cast = S.action === 'summon' ? st.cast : 0;
    starG.rotation.x = t * (2 + 10 * cast);
    starG.scale.setScalar(1 + 0.15 * Math.sin(t * 7) + 0.6 * cast);
    halo.scale.setScalar(0.8 + 0.15 * Math.sin(t * 9) + 0.5 * cast);
    // estela de chispas: guarda posiciones de la punta
    rig.root.updateMatrixWorld(true);
    tmp.set(0, 0, 0); starG.localToWorld(tmp); rig.root.worldToLocal(tmp);
    acc += dt;
    if (acc > 0.035) { acc = 0; head = (head + 1) % 14; trail[head].copy(tmp); }
    for (let i = 0; i < 14; i++) {
      const age = ((head - i + 14) % 14) / 14;
      const v = trail[i];
      const s = (cast > 0.05 ? 0.03 : 0.014) * (1 - age);
      if (p.dead > 0.5 || (cast < 0.05 && i % 3)) { fx.hide(i); continue; }
      fx.set(i, v.x + 0.02 * Math.sin(i * 7 + t * 3), v.y - age * 0.12, v.z + 0.02 * Math.cos(i * 5), s, t * 4 + i);
    }
    for (let i = 0; i < 8; i++) {
      if (cast < 0.05) { fx2.hide(i); continue; }
      const k = ((t * 1.6) + i / 8) % 1, a = i * 0.8 + t * 6;
      fx2.set(i, tmp.x + Math.cos(a) * 0.18 * k, tmp.y + Math.sin(a) * 0.18 * k, tmp.z + 0.1 * Math.sin(a * 1.3) * k, 0.025 * (1 - k) * cast);
    }
  });
  const inst = z.finish();
  inst.muzzle = muzzle;
  for (const s of [fx, fx2]) s.mesh.castShadow = false;
  return inst;
}

// Zombi Saltador: atleta zombi con cinta en la frente y dorsal, que corre con una pértiga hecha con el
// mástil telescópico de una antena de radio. Acciones extra: 'jump' (salto con pértiga ~0.9 s) y
// 'bonk' (se estampa contra un muro alto). detach('armor') devuelve la pértiga.
import * as THREE from 'three';
import { toon, paintedTexture, roundedBox } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, smooth, easeOutBack } from './_base.js';

const JUMP = 0.9, BONK = 0.95;

function stripeTex() {
  return paintedTexture('zMastStripe', 128, (g, S) => {
    g.fillStyle = '#e9e4d6'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#c8382c'; for (let y = 0; y < S; y += 32) g.fillRect(0, y, S, 16);
    g.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 300; i++) g.fillRect((i * 37) % S, (i * 53) % S, 2, 2);
  }, { repeat: true });
}
function bibTex() {
  return paintedTexture('zBib07', 128, (g, S) => {
    g.fillStyle = '#f1ede0'; g.fillRect(0, 0, S, S);
    g.fillStyle = 'rgba(90,70,40,0.25)'; g.beginPath(); g.arc(S * 0.7, S * 0.7, 30, 0, 7); g.fill();
    g.fillStyle = '#1d1a20'; g.font = 'bold 74px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('07', S / 2, S / 2 + 4);
    g.strokeStyle = '#1d1a20'; g.lineWidth = 6; g.strokeRect(6, 6, S - 12, S - 12);
    g.fillStyle = '#c8382c'; for (const [x, y] of [[14, 14], [S - 14, 14], [14, S - 14], [S - 14, S - 14]]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  });
}

export function build(opts = {}) {
  let hasPole = true, poleUsed = false;
  const st = { poleTheta: -0.12, poleDrop: 0, poleVis: 1, bonkSx: 1, dizzy: 0 };

  const runPose = (dt, S, B) => {
    const p = B.base();
    S.walkPh = (S.walkPh + dt / 0.5) % 1;
    const w = S.walkPh * Math.PI * 2, s = Math.sin(w);
    p.spineZ = -0.32 + 0.05 * Math.sin(2 * w + 0.4); p.chestZ = -0.04; p.spineY = -0.1 * s;
    p.headZ = 0.48 + 0.06 * Math.sin(2 * w - 0.6); p.headX = 0.05 * Math.sin(w); p.jaw = 0.3 + 0.12 * Math.sin(2 * w);
    p.lHip = 0.75 * s + 0.1; p.lKnee = -Math.max(0, Math.sin(w + 1.0)) * 1.3 - 0.12; p.lFoot = -(p.lHip + p.lKnee) * 0.6;
    p.rHip = -0.75 * s + 0.1; p.rKnee = -Math.max(0, Math.sin(w + Math.PI + 1.0)) * 1.3 - 0.12; p.rFoot = -(p.rHip + p.rKnee) * 0.6;
    p.hipsY = -0.035 + 0.045 * Math.abs(Math.cos(w)); p.fallX = 0.04 * s;
    // pértiga en ristre: derecha en la cadera, izquierda delante
    p.rShZ = 0.55 + 0.05 * s; p.rShY = 0; p.rElb = 1.05; p.rWr = 0.15;
    p.lShZ = 1.15 + 0.06 * s; p.lShY = -0.25; p.lElb = 0.55; p.lWr = -0.2;
    st.poleTheta = -0.14 + 0.05 * Math.sin(2 * w);
    return p;
  };
  const jumpPose = (dt, S, B) => {
    const p = B.base(), t = S.at;
    const crouch = smooth(0, 0.18, t) * (1 - smooth(0.18, 0.3, t));
    const up = smooth(0.18, 0.4, t);
    // salto mortal hacia atrás sobre la pértiga: 0 → 2π, con pivote en la cadera
    let flip = smooth(0.25, 0.82, t) * Math.PI * 2;
    if (t >= 0.82) flip -= Math.PI * 2;
    p.pivY = 0.55; p.fallZ = flip;
    p.hipsY = -0.12 * crouch;
    p.sq = 1 - 0.12 * crouch + 0.14 * up * (1 - smooth(0.4, 0.55, t));
    const land = smooth(0.8, 0.86, t) * (1 - smooth(0.86, 0.9, t));
    p.sq -= 0.18 * land; p.hipsY -= 0.1 * land;
    p.spineZ = lerpN(-0.3, 0.1, up) ; p.headZ = 0.4 - 0.3 * up + 0.3 * smooth(0.7, 0.85, t);
    p.lHip = 0.5 * crouch + 1.3 * up * (1 - smooth(0.6, 0.85, t)); p.rHip = 0.3 * crouch + 1.1 * up * (1 - smooth(0.6, 0.85, t));
    p.lKnee = -1.1 * crouch - 0.6 * up * (1 - smooth(0.55, 0.8, t)) - 0.5 * land; p.rKnee = -0.9 * crouch - 0.9 * up * (1 - smooth(0.55, 0.8, t)) - 0.5 * land;
    p.lFoot = 0.3 * crouch; p.rFoot = 0.3 * crouch;
    // brazos arriba agarrando la pértiga; al soltarla se abren en estrella
    const rel = smooth(0.5, 0.62, t);
    p.rShZ = lerpN(0.6, 2.9, up) - 0.6 * rel; p.rElb = lerpN(1.0, 0.1, up); p.rShY = 0; p.rShX = 0.6 * rel;
    p.lShZ = lerpN(1.2, 2.8, up) - 0.6 * rel; p.lElb = lerpN(0.5, 0.15, up); p.lShY = -0.2 * (1 - rel); p.lShX = 0.7 * rel;
    p.jaw = 0.2 + 0.5 * up * (1 - smooth(0.75, 0.88, t));
    st.poleTheta = lerpN(-0.14, -0.7, smooth(0, 0.18, t));
    st.poleTheta = lerpN(st.poleTheta, -Math.PI / 2, up);
    st.poleDrop = smooth(0.5, 0.75, t);
    if (t > 0.5 && !poleUsed) { poleUsed = true; }
    if (t > 0.78) hasPole = false;
    return p;
  };
  const bonkPose = (dt, S, B) => {
    const t = S.at;
    const p = hasPole ? B.base() : B.idle(0);
    // 0-0.06 ¡plaf!; 0.06-0.4 pegado al muro temblando; 0.4-0.65 se despega y cae de culo hacia atrás; luego mareo
    const hit = smooth(0, 0.05, t), peel = smooth(0.38, 0.6, t);
    st.bonkSx = 1 - 0.55 * hit + 0.55 * peel + Math.sin(t * 40) * 0.04 * hit * (1 - peel) + Math.sin((t - 0.6) * 20) * 0.12 * Math.exp(-Math.max(0, t - 0.6) * 8) * peel;
    p.spineZ = -0.05 + 0.35 * peel * (1 - smooth(0.7, 0.95, t)); p.headZ = 0.15 + 0.4 * peel * (1 - smooth(0.7, 0.95, t));
    p.fallZ = 0.25 * peel * (1 - smooth(0.7, 0.95, t));
    p.lShZ = lerpN(2.6, 0.5, peel); p.rShZ = lerpN(2.5, 0.4, peel); p.lShY = 0.9 * (1 - peel); p.rShY = -0.9 * (1 - peel);
    p.lElb = 0.6; p.rElb = 0.6; p.lWr = 0.3; p.rWr = 0.3;
    p.lHip = -0.1 + 0.6 * peel; p.rHip = 0.1 + 0.5 * peel; p.lKnee = -0.2 - 0.6 * peel; p.rKnee = -0.6 * peel;
    p.hipsY = -0.12 * peel * (1 - smooth(0.7, 0.95, t));
    p.jaw = 0.05 + 0.3 * peel;
    st.dizzy = smooth(0.45, 0.6, t);
    p.headX = 0.25 * Math.sin(t * 14) * st.dizzy; p.headY = 0.3 + 0.3 * Math.cos(t * 14) * st.dizzy;
    hasPole = false;
    return p;
  };

  const z = createZombie({
    seed: 5, hair: false, bandaid: false, hunch: 0.45, gait: 'drag', walkPeriod: 1.0, faceTurn: 0.3,
    armPose: [1.6, 1.4], uniform: ['#40598a', '#3a5281', '#4a649a', '#354b77'], pants: '#5a5f6e', bodyWidth: 0.9, headScale: 0.96, browSlant: [0.15, -0.6], smallLid: 0.2,
    actions: {
      walk: { pose: (dt, S, B) => (hasPole ? runPose(dt, S, B) : B.walk(dt)) },
      jump: { dur: JUMP, next: 'walk', blend: 0.08, pose: jumpPose },
      bonk: { dur: BONK, next: 'walk', blend: 0.04, pose: bonkPose },
    },
    ...opts,
  });
  const { skull, arms, chest, mats, rig } = z;

  // cinta en la frente con nudo y colas que ondean
  const mBand = toon(0xc8382c, { rimStrength: 0.3 });
  const band = group(skull, [0, 0.105, 0], [0, 0, 0.16]);
  mesh(new THREE.TorusGeometry(0.236, 0.024, 8, 32), mBand, band, null, [Math.PI / 2, 0, 0], [1, 0.98, 1]);
  const tails = group(band, [-0.235, 0, 0.02]);
  mesh(merge([xform(new THREE.SphereGeometry(1, 10, 8), [-0.01, 0, 0], null, [0.03, 0.028, 0.03]),
    xform(new THREE.CapsuleGeometry(0.018, 0.09, 4, 8), [-0.04, -0.05, 0.02], [0.3, 0, -0.9], [1, 1, 0.45]),
    xform(new THREE.CapsuleGeometry(0.016, 0.075, 4, 8), [-0.03, -0.06, -0.03], [-0.4, 0, -1.2], [1, 1, 0.45])]), mBand, tails);
  // dorsal "07" con imperdibles
  mesh(roundedBox(0.008, 0.11, 0.13, 0.003, 1), toon(0xffffff, { map: bibTex() }), chest, [0.205, -0.07, -0.03], [0, -0.35, 0.18]).userData.outlineThickness = 0.006;
  // muñequera
  mesh(new THREE.TorusGeometry(0.044, 0.016, 6, 14), mBand, arms.L.fore, [0, -0.12, 0], [Math.PI / 2, 0, 0]);

  // pértiga = mástil telescópico de antena (eje +X, agarre en el origen)
  const mMetal = toon(0xaab3b8, { rim: 0xffffff, rimStrength: 0.45 });
  const mStripe = toon(0xffffff, { map: stripeTex() });
  const mDark = toon(0x2b2b30);
  const pole = group(arms.R.wrist, [-0.004, -0.05, 0]);
  const aim = group(pole);
  const cyl = (r, x0, x1) => xform(new THREE.CylinderGeometry(r, r, x1 - x0, 10), [(x0 + x1) / 2, 0, 0], [0, 0, Math.PI / 2]);
  mesh(merge([cyl(0.024, -0.38, 0.42), cyl(0.014, 1.0, 1.42)]), mMetal, aim);
  mesh(cyl(0.019, 0.42, 1.0), mStripe, aim);
  mesh(merge([cyl(0.03, 0.4, 0.45), cyl(0.024, 0.98, 1.03), cyl(0.03, -0.4, -0.35)]), mDark, aim).userData.outlineThickness = 0.006;
  // punta: dipolo cruzado y bola roja
  mesh(merge([xform(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 5), [1.36, 0, 0], [Math.PI / 2, 0, 0]), xform(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 5), [1.3, 0, 0])]), mMetal, aim).userData.outlineThickness = 0.005;
  mesh(new THREE.SphereGeometry(0.03, 10, 8), mBand, aim, [1.44, 0, 0]);

  let detachedPole = false;
  z.setArmor({ object: pole, onDetach() { hasPole = false; poleUsed = true; detachedPole = true; } });

  z.onUpdate((dt, p, S) => {
    // colas de la cinta
    tails.rotation.set(0.3 * Math.sin(S.time * 13), 0.4 * Math.sin(S.time * 9 + 1), 0.25 * Math.sin(S.time * 11));
    // aplastamiento contra el muro (eje X local = frente)
    const sx = S.action === 'bonk' ? st.bonkSx : 1;
    rig.body.scale.set(sx, 1 + (1 - sx) * 0.5, 1 + (1 - sx) * 0.9);
    // ojos en espiral durante el mareo
    if (S.action === 'bonk' && st.dizzy > 0) { rig.eyes[0].look.rotation.z = S.time * 20; rig.eyes[1].look.rotation.z = -S.time * 24; rig.eyes[0].look.rotation.x = 0.35 * Math.sin(S.time * 20); rig.eyes[1].look.rotation.x = 0.35 * Math.cos(S.time * 24); }
    if (detachedPole) return;
    // la pértiga mantiene su ángulo de mundo compensando la cadena del brazo derecho
    const chain = p.fallZ + p.spineZ + p.chestZ + p.rShZ + p.rElb + p.rWr;
    const runOrJump = S.action === 'walk' || S.action === 'jump';
    const drop = S.action === 'jump' ? st.poleDrop : 0;
    pole.visible = hasPole || (S.action === 'jump' && S.at < 0.78);
    if (!pole.visible) return;
    if (!runOrJump) st.poleTheta = -0.3;
    pole.rotation.set(-p.rShX, 0, st.poleTheta - chain + drop * 1.2);
    pole.position.set(-0.004 - drop * 0.3, -0.05 - drop * 0.4, 0);
    const k = 1 - smooth(0.6, 1, drop);
    aim.scale.setScalar(Math.max(0.001, k));
  });
  return z.finish();
}

function lerpN(a, b, t) { return a + (b - a) * t; }

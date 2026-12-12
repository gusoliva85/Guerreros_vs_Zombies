// Zombi del Parte de Guerra: oficinista militar anciano y miope, encorvado, con gafas de culo de botella,
// guardapolvo de oficina y el periódico "PARTE DE GUERRA" desplegado (su armadura).
// Acción extra 'rage': pataleta (cara roja, vapor por las orejas); después su 'walk' es una carrera furiosa.
import * as THREE from 'three';
import { toon, paintedTexture } from '../../core/toon.js';
import { createZombie, mesh, group, merge, xform, dirAE, smooth, rng, raggedTube } from './_base.js';

const PW = 0.34, PH = 0.44; // tamaño de cada página

function pageTex(side, stage) {
  return paintedTexture('zPaper' + side + stage, 256, (g, S) => {
    const R = rng(60 + side * 7);
    g.fillStyle = '#ece4cc'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(90,70,40,${0.08 * R()})`; g.fillRect(R() * S, R() * S, 2, 2); }
    g.fillStyle = '#1e1a1c'; g.textBaseline = 'top';
    const lines = (x, y, w, n) => { for (let i = 0; i < n; i++) g.fillRect(x, y + i * 9, w * (i % 5 === 4 ? 0.6 : 1), 4); };
    if (side === 0) {
      g.font = 'bold 34px serif'; g.textAlign = 'center';
      g.fillText('PARTE DE', S / 2, 10); g.fillText('GUERRA', S / 2, 42);
      g.fillRect(10, 80, S - 20, 4); g.fillRect(10, 87, S - 20, 1.5);
      g.font = 'bold 24px sans-serif'; g.fillStyle = '#9a1f1f';
      g.fillText('¡AVANZAN!', S / 2, 96);
      g.fillStyle = '#1e1a1c';
      lines(12, 132, 108, 12); lines(134, 132, 108, 12);
    } else {
      // foto: un tanquecito y un zombi saludando, en tramado
      g.fillStyle = '#8f8a7c'; g.fillRect(14, 14, S - 28, 110);
      g.fillStyle = '#3a3634'; g.fillRect(40, 80, 90, 26); g.fillRect(70, 66, 40, 16); g.fillRect(108, 70, 40, 5);
      g.beginPath(); g.arc(180, 62, 16, 0, 7); g.fill(); g.fillRect(172, 76, 16, 30); g.fillRect(186, 56, 26, 5);
      g.strokeStyle = '#1e1a1c'; g.lineWidth = 3; g.strokeRect(14, 14, S - 28, 110);
      g.font = 'bold 20px sans-serif'; g.textAlign = 'left'; g.fillStyle = '#1e1a1c';
      g.fillText('Sin novedad en', 14, 134); g.fillText('el frente', 14, 156);
      lines(14, 184, 228, 7);
    }
    // borde gris de impresión
    g.strokeStyle = 'rgba(60,50,40,0.5)'; g.lineWidth = 3; g.strokeRect(2, 2, S - 4, S - 4);
    // daño: agujeros y desgarros (transparentes)
    if (stage >= 1) {
      g.globalCompositeOperation = 'destination-out';
      const holeAt = (x, y, r) => { g.beginPath(); for (let a = 0; a < 7; a += 0.6) g.lineTo(x + Math.cos(a) * r * (0.6 + R() * 0.6), y + Math.sin(a) * r * (0.6 + R() * 0.6)); g.fill(); };
      holeAt(side ? 70 : 180, side ? 190 : 175, 30); holeAt(side ? 200 : 40, side ? 140 : 120, 16);
      if (stage >= 2) {
        holeAt(side ? 190 : 70, side ? 60 : 215, 34); holeAt(side ? 150 : 140, 232, 22);
        // esquina arrancada
        g.beginPath(); g.moveTo(side ? S : 0, 0); g.lineTo(side ? S - 90 : 90, 0); g.lineTo(side ? S - 60 : 60, 30); g.lineTo(side ? S - 70 : 70, 55); g.lineTo(side ? S : 0, 90); g.fill();
      }
      g.globalCompositeOperation = 'source-over';
    }
  });
}

export function build(opts = {}) {
  let angry = 0, raged = false, hasPaper = true;
  const steam = { k: 0 };

  const holdPaper = (p) => {
    if (!hasPaper) return;
    p.lShZ = 1.05; p.lShY = 0.25; p.lElb = 0.85; p.lWr = -0.1;
    p.rShZ = 1.0; p.rShY = 0.05; p.rElb = 0.95; p.rWr = -0.1;
  };
  const walkPose = (dt, S, B) => {
    if (!(raged || !hasPaper)) {
      const p = B.walk(dt);
      // lee mientras arrastra los pies; cabeza gacha leyendo
      p.headZ = 0.12 + 0.04 * Math.sin(S.walkPh * Math.PI * 4); p.headY = 0.2; p.jaw = 0.1;
      holdPaper(p);
      return p;
    }
    // carrera furiosa
    const p = B.base();
    S.walkPh = (S.walkPh + dt / 0.46) % 1;
    const w = S.walkPh * Math.PI * 2, s = Math.sin(w);
    p.spineZ = -0.45; p.chestZ = -0.05; p.headZ = 0.55; p.headX = 0.12 * Math.sin(w * 2); p.jaw = 0.4 + 0.25 * Math.abs(Math.sin(w * 2));
    p.lHip = 0.7 * s + 0.1; p.lKnee = -Math.max(0, Math.sin(w + 1)) * 1.2 - 0.1; p.lFoot = -(p.lHip + p.lKnee) * 0.6;
    p.rHip = -0.7 * s + 0.1; p.rKnee = -Math.max(0, Math.sin(w + Math.PI + 1)) * 1.2 - 0.1; p.rFoot = -(p.rHip + p.rKnee) * 0.6;
    p.hipsY = -0.03 + 0.04 * Math.abs(Math.cos(w)); p.fallX = 0.06 * s;
    // puños al aire agitándose
    p.lShZ = 2.3 + 0.4 * s; p.lElb = 1.0; p.lWr = 0.4; p.lShY = 0.3;
    p.rShZ = 2.3 - 0.4 * s; p.rElb = 1.0; p.rWr = 0.4; p.rShY = -0.3;
    return p;
  };
  const ragePose = (dt, S, B) => {
    const p = B.base(), t = S.at;
    const stomp = Math.sin(t * 22);
    // anticipación: se queda tieso, luego pataleta
    const a = smooth(0, 0.15, t), go = smooth(0.15, 0.25, t);
    p.spineZ = -0.1 + 0.15 * a - 0.1 * go; p.chestZ = 0.05;
    p.headZ = 0.25 + 0.15 * a; p.headX = 0.25 * Math.sin(t * 30) * go; p.jaw = 0.2 + 0.45 * go * Math.abs(Math.sin(t * 15));
    p.lHip = go * Math.max(0, stomp) * 0.9; p.lKnee = -go * Math.max(0, stomp) * 1.4;
    p.rHip = go * Math.max(0, -stomp) * 0.9; p.rKnee = -go * Math.max(0, -stomp) * 1.4;
    p.hipsY = -0.02 - 0.03 * go * Math.abs(stomp);
    p.lShZ = 2.5 + 0.35 * Math.sin(t * 26) * go; p.lElb = 1.1; p.lShY = 0.3; p.lWr = 0.5;
    p.rShZ = 2.5 + 0.35 * Math.sin(t * 26 + 1.5) * go; p.rElb = 1.1; p.rShY = -0.3; p.rWr = 0.5;
    p.sq = 1 + 0.05 * Math.sin(t * 44) * go;
    if (hasPaper) holdPaper(p);
    angry = Math.max(angry, smooth(0.1, 0.5, t));
    steam.k = go;
    if (t > 0.3) raged = true;
    return p;
  };

  const z = createZombie({
    seed: 6, hair: false, bandaid: false, mustache: true, scar: false, hunch: 1.35, gait: 'drag', walkPeriod: 1.6, faceTurn: 0.35,
    eyeScale: 1.25, eyePush: 0.012, smallLid: 0.25, bigLid: 0.15, browSlant: [-0.35, 0.35],
    armPose: [1.0, 1.0], uniform: ['#8a8f96', '#7b8088', '#9aa0a6', '#6e737b'], pants: '#5d5248', bareShin: false,
    actions: {
      walk: { pose: walkPose },
      rage: { dur: 1.1, next: 'walk', blend: 0.1, pose: ragePose },
      idle: { pose: (dt, S, B) => { const p = B.idle(dt); holdPaper(p); p.headZ = 0.1; return p; } },
    },
    ...opts,
  });
  const { skull, chest, mats, rig } = z;
  mats.stache.color.set(0xe6e2d6); mats.brow.color.set(0xd8d4ca);
  const baseHead = mats.head.color.clone(), baseSkin = mats.skin.color.clone();
  const red = new THREE.Color(1.55, 0.5, 0.42);
  const redE = new THREE.Color(0.32, 0.0, 0.0);

  // pelo canoso a los lados de la calva
  const mHair = toon(0xe8e4da, { rimStrength: 0.1 });
  const puff = new THREE.SphereGeometry(1, 12, 8);
  mesh(merge([xform(puff, [-0.08, 0.06, -0.2], [0, 0, 0.3], [0.08, 0.06, 0.05]), xform(puff, [-0.14, 0.0, -0.17], null, [0.06, 0.06, 0.05]),
    xform(puff, [-0.08, 0.06, 0.2], [0, 0, 0.3], [0.08, 0.06, 0.05]), xform(puff, [-0.14, 0.0, 0.17], null, [0.06, 0.06, 0.05])]), mHair, skull).userData.outlineThickness = 0.008;
  // guardapolvo largo de oficina
  mesh(raggedTube(0.215, 0.255, 0.2, 20, 12, 0.03), mats.jacket, rig.spine, [0, -0.1, 0], null, [1, 1, 0.88]);
  // bolígrafos en el bolsillo
  mesh(merge([xform(new THREE.CylinderGeometry(0.007, 0.007, 0.07, 6), [0, 0, 0]), xform(new THREE.CylinderGeometry(0.007, 0.007, 0.06, 6), [0, -0.005, 0.016])]), toon(0x2c4a8a), chest, [0.17, 0.0, -0.11], [0.2, 0, -0.25]).userData.outlineThickness = 0.005;

  // gafas de culo de botella
  const mRim = toon(0x231c1a, { rimStrength: 0.15 });
  const mLens = toon(0xcfe8ff, { transparent: true, opacity: 0.32, rim: 0xffffff, rimStrength: 0.8 });
  mLens.depthWrite = false;
  const glasses = group(skull);
  const rims = [], lensG = [];
  const bridgePts = [];
  for (const [az, el, r] of [[-0.5, 0.17, 0.088 * 1.25 + 0.012], [0.47, 0.2, 0.06 * 1.25 + 0.012]]) {
    const d = dirAE(az, el), c = d.clone().multiplyScalar(0.27);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d);
    const m4 = new THREE.Matrix4().compose(c, q, new THREE.Vector3(1, 1, 1));
    rims.push(new THREE.TorusGeometry(r, 0.014, 6, 22).applyMatrix4(m4));
    lensG.push(new THREE.CircleGeometry(r, 20).applyMatrix4(m4));
    bridgePts.push(c);
  }
  const brid = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([bridgePts[0], new THREE.Vector3(0.265, 0.07, 0.0), bridgePts[1]]), 6, 0.009, 5);
  const arm1 = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([bridgePts[0].clone().add(new THREE.Vector3(-0.03, 0, -0.1)), new THREE.Vector3(0.05, 0.05, -0.235), new THREE.Vector3(-0.04, 0.02, -0.235)]), 6, 0.007, 4);
  const arm2 = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([bridgePts[1].clone().add(new THREE.Vector3(-0.03, 0, 0.07)), new THREE.Vector3(0.05, 0.05, 0.235), new THREE.Vector3(-0.04, 0.02, 0.235)]), 6, 0.007, 4);
  mesh(merge([...rims, brid, arm1, arm2]), mRim, glasses).userData.outlineThickness = 0.006;
  const lens = mesh(merge(lensG), mLens, glasses); lens.userData.noOutline = true; lens.renderOrder = 2;

  // vapor de las orejas
  const mSteam = toon(0xffffff, { transparent: true, opacity: 0.85, rimStrength: 0.1 });
  const puffs = [];
  for (const sz of [-1, 1]) {
    const pg = group(skull, [-0.02, 0.02, sz * 0.24]);
    const pm = mesh(merge([xform(puff, [0, 0, 0], null, [0.04, 0.04, 0.04]), xform(puff, [0.01, 0.05, sz * 0.03], null, [0.05, 0.05, 0.05]), xform(puff, [-0.01, 0.11, sz * 0.05], null, [0.06, 0.06, 0.06])]), mSteam, pg);
    pm.userData.noOutline = true; pg.visible = false;
    puffs.push(pg);
  }

  // periódico desplegado (armadura)
  const paper = group(chest, [0.34, -0.16, -0.02], [0, 0.45, 0.22]);
  const pageGeo = new THREE.BoxGeometry(0.006, PH, PW, 1, 4, 6);
  pageGeo.translate(0, PH / 2, 0);
  { // ligera curvatura de papel
    const p = pageGeo.attributes.position;
    for (let i = 0; i < p.count; i++) { const zz = p.getZ(i); p.setX(i, p.getX(i) - 0.25 * (zz * zz) / PW); }
    pageGeo.computeVertexNormals();
  }
  const texes = [0, 1, 2].map((s) => [pageTex(0, s), pageTex(1, s)]);
  const mPage = [toon(0xffffff, { map: texes[0][0], rimStrength: 0.15 }), toon(0xffffff, { map: texes[0][1], rimStrength: 0.15 })];
  for (const m of mPage) { m.alphaTest = 0.5; m.side = THREE.DoubleSide; }
  const pageL = group(paper, [0, 0, 0], [0, 0.4, 0]);
  const pageR = group(paper, [0, 0, 0], [0, -0.4, 0]);
  const pl = mesh(pageGeo.clone().translate(0, 0, -PW / 2), mPage[0], pageL);
  const pr = mesh(pageGeo.clone().translate(0, 0, PW / 2), mPage[1], pageR);
  pl.userData.outlineThickness = pr.userData.outlineThickness = 0.006;

  let stage = 0;
  z.setArmor({
    object: paper,
    setStage(n) {
      stage = n;
      mPage[0].map = texes[n][0]; mPage[1].map = texes[n][1]; mPage.forEach((m) => (m.needsUpdate = true));
      pageR.rotation.set(n >= 2 ? 0.35 : 0, -0.4 - n * 0.12, n >= 2 ? -0.25 : 0); // página que se dobla
    },
    onDetach() { hasPaper = false; },
  });

  z.onUpdate((dt, p, S) => {
    // cara roja de rabia
    const k = Math.max(angry * (S.action === 'rage' ? 1 : 0.55), 0);
    mats.head.color.copy(baseHead).lerp(red, k); mats.skin.color.copy(baseSkin).lerp(red, k * 0.6);
    mats.head.emissive.copy(redE).multiplyScalar(k);
    // vapor intermitente
    const on = S.action === 'rage' ? steam.k : (raged ? 0.6 : 0);
    puffs.forEach((pg, i) => {
      const c = (S.time * 2.2 + i * 0.5) % 1;
      pg.visible = on > 0.05;
      pg.scale.setScalar((0.4 + c * 1.1) * on);
      pg.position.y = 0.02 + c * 0.12;
    });
    // al comer baja el periódico
    if (hasPaper) {
      const eat = S.action === 'eat' ? 1 : 0;
      const shake = S.action === 'rage' ? steam.k : 0;
      paper.rotation.set(0.25 * Math.sin(S.time * 37) * shake, 0.45, 0.22 - 1.4 * eat + 0.03 * Math.sin(S.time * 3) + 0.2 * Math.sin(S.time * 29) * shake);
      paper.position.y = -0.16 - 0.1 * eat;
    }
    // las gafas se ladean al enfadarse
    glasses.rotation.x = 0.12 * angry; glasses.position.y = -0.01 * angry;
  });
  return z.finish();
}

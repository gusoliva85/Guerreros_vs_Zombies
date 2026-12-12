// "Muro de Sacos" — muro de sacos terreros a lo ancho de la celda con un soldadito nervioso que asoma
// el casco y los ojos por encima. setDamageStage(0/1/2): sacos rotos, arena que se escapa, el de arriba
// se hunde y el soldadito cada vez más asustado (sudor, temblor y, al final, banderita blanca).
import {
  THREE, toon, glow, roundedBox, capsule, camoTexture, paintedTexture, PAL, CAMO_OLIVE,
  mesh, grp, sph, cyl, torus, rep, lumpy, mitten, buildFace,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish,
} from './_comun.js';

function burlapTex(key, base, torn) {
  return paintedTexture(key, 256, (g, z) => {
    g.fillStyle = base; g.fillRect(0, 0, z, z);
    // trama de arpillera
    for (let i = 0; i < z; i += 4) {
      g.fillStyle = 'rgba(70,50,20,0.13)'; g.fillRect(i, 0, 2, z);
      g.fillStyle = 'rgba(255,240,200,0.08)'; g.fillRect(0, i, z, 2);
    }
    for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? 'rgba(80,60,30,0.18)' : 'rgba(255,245,210,0.14)'; g.fillRect((i * 67.3) % z, (i * 31.7) % z, 5, 2); }
    // costura del borde y cuerda atada en un extremo
    g.strokeStyle = 'rgba(70,50,25,0.65)'; g.lineWidth = 3; g.setLineDash([8, 6]);
    g.beginPath(); g.moveTo(z * 0.04, 0); g.lineTo(z * 0.04, z); g.stroke();
    g.beginPath(); g.moveTo(0, z * 0.5); g.lineTo(z, z * 0.5); g.stroke();
    g.setLineDash([]);
    g.fillStyle = 'rgba(60,40,20,0.35)'; g.filter = 'blur(3px)';
    g.fillRect(z * 0.46, 0, z * 0.08, z); g.filter = 'none';
    // estampado
    g.fillStyle = 'rgba(60,50,35,0.55)'; g.font = `bold ${z * 0.1}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('ARENA', z * 0.25, z * 0.25);
    g.fillText('ARENA', z * 0.75, z * 0.75);
    if (torn) {
      // desgarrones con arena asomando
      for (const [x, y, r] of [[0.3, 0.68, 0.1], [0.72, 0.3, 0.08], [0.85, 0.8, 0.06]]) {
        g.fillStyle = '#2a1a0c'; g.beginPath();
        for (let a = 0; a < 7; a += 0.5) { const rr = z * r * (0.6 + ((a * 13) % 5) / 8); g.lineTo(z * x + Math.cos(a) * rr * 1.4, z * y + Math.sin(a) * rr); }
        g.fill();
        g.fillStyle = '#d8b46a'; g.beginPath(); g.ellipse(z * x, z * y + z * r * 0.25, z * r * 0.8, z * r * 0.45, 0, 0, 7); g.fill();
        g.strokeStyle = 'rgba(80,60,30,0.9)'; g.lineWidth = 2;
        for (let k = 0; k < 6; k++) { const a = k * 1.05; g.beginPath(); g.moveTo(z * x + Math.cos(a) * z * r * 1.2, z * y + Math.sin(a) * z * r * 0.9); g.lineTo(z * x + Math.cos(a) * z * r * 1.7, z * y + Math.sin(a) * z * r * 1.3); g.stroke(); }
      }
    }
  });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const tints = ['#c9a86c', '#b8975c', '#d2b47a'];
  const mBag = tints.map((c, i) => toon(0xffffff, { map: burlapTex('sandbag' + i, c, false), rimStrength: 0.18 }));
  const mBagT = tints.map((c, i) => toon(0xffffff, { map: burlapTex('sandbagT' + i, c, true), rimStrength: 0.18 }));
  const mTie = toon(0x8a6a3a);
  const mSand = toon(0xd8b46a, { rimStrength: 0.1 });
  const mHelmet = toon(0xffffff, { map: rep(camoTexture(CAMO_OLIVE, 31), 1.5, 1), rim: 0xd8e8a0, rimStrength: 0.4 });
  const mNet = toon(0x3d4524);
  const mStrap = toon(0x5a4a2a);
  const mSkin = toon(0xf2c49a, { rim: 0xffe0c8, rimStrength: 0.3 });
  const mGlove = toon(0x6a7a3a, { rimStrength: 0.3 });
  const mSweat = toon(0x9ad8ff, { emissive: 0x103040, rim: 0xffffff, rimStrength: 0.8 });
  const mFlag = toon(0xe0ddd4, { side: THREE.DoubleSide }); const mStick = toon(0x8a5a2a);
  const mLeaf = toon(0x5a8a2a);

  // ---------- Muro: 6 hiladas en aparejo, ligeramente en talud ----------
  const wall = grp(body);
  const bags = [];
  const pillow = (w, h, d, sd) => {
    const gg = roundedBox(w, h, d, 0.06, 4); const pp = gg.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i);
      const e = Math.max(Math.abs(x) / (w / 2), Math.abs(z) / (d / 2));
      pp.setY(i, y * (1.18 - 0.5 * e * e * e));
      pp.setZ(i, z * (1 - 0.12 * Math.abs(y) / (h / 2)));
    }
    return lumpy(gg, 0.05, 11, sd);
  };
  const geo = pillow(0.25, 0.135, 0.27, 1);
  const geoS = pillow(0.25, 0.135, 0.2, 2);
  const rows = [
    { y: 0.06, x: 0.0, z: [-0.375, -0.125, 0.125, 0.375] },
    { y: 0.18, x: -0.01, z: [-0.36, -0.13, 0.13, 0.36], short: [0, 3] },
    { y: 0.3, x: -0.02, z: [-0.355, -0.115, 0.125, 0.365] },
    { y: 0.42, x: -0.03, z: [-0.34, -0.12, 0.12, 0.34], short: [0, 3] },
    { y: 0.54, x: -0.04, z: [-0.33, -0.1, 0.13, 0.35] },
    { y: 0.665, x: -0.05, z: [-0.3, -0.06, 0.18, 0.37] },
  ];
  rows.forEach((r, ri) => r.z.forEach((z, k) => {
    const isS = r.short && r.short.includes(k);
    const piv = grp(wall, [r.x + ((k * 7 + ri * 3) % 5 - 2) * 0.006, r.y, z], [((k + ri) % 3 - 1) * 0.04, ((k * 5 + ri) % 3 - 1) * 0.06, ((k + ri * 2) % 3 - 1) * 0.03]);
    const ti = (k + ri) % 3;
    const m = mesh(piv, isS ? geoS : geo, mBag[ti], [0, 0, 0], [0, 0, 0], [1, 1.0, 1]);
    bags.push({ piv, m, ti, ri, k, base: piv.position.clone(), rot: piv.rotation.clone() });
  }));
  // amarres (sólo en la hilada de arriba y una intermedia, del lado de cámara)
  for (const b of bags.filter((b) => b.k === 3 && b.ri % 2 === 0)) {
    mesh(b.piv, lumpy(sph(0.03, 10, 8), 0.2, 30), mTie, [0.0, 0, 0.13], [0, 0, 0], [1, 0.7, 0.6]).userData.outlineThickness = 0.004;
  }
  // tablón de refuerzo y estaca
  mesh(wall, roundedBox(0.05, 0.42, 0.05, 0.01, 1), toon(0x7a5230), [0.17, 0.21, 0.46], [0, 0, -0.08]);
  mesh(wall, roundedBox(0.03, 0.04, 0.06, 0.008, 1), toon(0x7a5230), [0.18, 0.43, 0.46]).userData.noOutline = true;
  // hierbajos en la base
  for (const z of [-0.44, 0.2]) for (let i = 0; i < 3; i++) mesh(wall, new THREE.ConeGeometry(0.012, 0.08, 4), mLeaf, [0.16, 0.03, z + i * 0.025], [0, 0, (i - 1) * 0.4]).userData.noOutline = true;

  // ---------- Arena derramada (aparece con el daño) ----------
  const spills = [];
  const mkSpill = (b, dz, stage) => {
    const g = grp(wall, [b.base.x + 0.125, b.base.y - 0.02, b.base.z + dz]);
    const stream = mesh(g, cyl(0.016, 0.026, 1, 8), mSand, [0, 0, 0]); stream.userData.noOutline = true;
    const pile = mesh(wall, lumpy(sph(0.1, 16, 8), 0.15, 9), mSand, [b.base.x + 0.17, 0, b.base.z + dz], [0, 0, 0], [1, 0.35, 1]);
    const grains = [];
    for (let i = 0; i < 2; i++) { const gr = mesh(g, sph(0.008, 6, 4), mSand); gr.userData.noOutline = true; grains.push(gr); }
    spills.push({ g, stream, pile, grains, h: b.base.y - 0.02, stage, b });
  };
  const tornIdx = [[1, 3, 1], [3, 1, 1], [4, 3, 2], [2, 0, 2], [5, 2, 2]];
  const torn = tornIdx.map(([ri, k, stage]) => ({ b: bags.find((b) => b.ri === ri && b.k === k), stage }));
  mkSpill(torn[0].b, 0.04, 1); mkSpill(torn[1].b, -0.03, 1); mkSpill(torn[2].b, 0.0, 2);

  // ---------- Soldadito asomado ----------
  const peek = grp(body, [-0.2, 0.7, 0.04]);
  const sold = grp(peek);
  mesh(sold, sph(0.11, 20, 14), toon(0xffffff, { map: rep(camoTexture(CAMO_OLIVE, 33), 0.8, 0.8) }), [-0.04, -0.08, 0], [0, 0, 0], [0.9, 1, 1.3]);
  const head = grp(sold, [0, 0.05, 0], [0, -0.25, 0]);
  const R = 0.135;
  mesh(head, sph(R, 32, 24), mSkin);
  const F = buildFace(head, mSkin, {
    R, eyeSize: 0.056, eyeGap: 0.062, eyeY: 0.1, iris: 0x2a4a6a, pupil: 0.8, lidMat: mSkin, lid: 0.1,
    browMat: toon(0x3a2a1a), browY: 0.5, browX: 0.36, browTilt: 0.45, browLen: 0.05, browThick: 0.016,
    noseR: 0.03, noseY: -0.12, earR: 0.035, mouth: 'o', mouthY: -0.45, mouthW: 0.03,
  });
  // casco con red, hojas y barboquejo
  const helmet = grp(head, [-0.02, 0.05, 0], [0, 0, 0.12]);
  mesh(helmet, new THREE.SphereGeometry(R * 1.2, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), mHelmet, [0, 0.01, 0], [0, 0, 0], [1.08, 0.95, 1.05]);
  mesh(helmet, torus(R * 1.22, 0.012, 6, 36), mHelmet, [0, 0.008, 0], [Math.PI / 2, 0, 0], [1.08, 1.05, 1]);
  const net = mesh(helmet, new THREE.SphereGeometry(R * 1.225, 14, 7, 0, Math.PI * 2, 0, Math.PI * 0.45), new THREE.MeshBasicMaterial({ color: 0x2a3018, wireframe: true }), [0, 0.012, 0], [0, 0, 0], [1.08, 0.95, 1.05]);
  net.userData.noOutline = true;
  mesh(helmet, torus(R * 1.06, 0.01, 5, 30), mNet, [0, 0.05, 0], [Math.PI / 2, 0, 0], [1.08, 1.05, 1]).userData.outlineThickness = 0.004;
  for (const [a, rz] of [[2.3, 0.5], [3.0, -0.3]]) mesh(helmet, new THREE.ConeGeometry(0.02, 0.09, 4), mLeaf, [Math.cos(a) * R * 1.0, 0.1, Math.sin(a) * R * 1.0], [0.3, 0, rz], [1, 1, 0.35]).userData.outlineThickness = 0.004;
  for (const sz of [-1, 1]) mesh(helmet, capsule(0.006, 0.1, 3, 6), mStrap, [0.02, -0.06, sz * R * 0.98], [0, 0, 0.15]).userData.noOutline = true;
  // gota de sudor
  const sweat = grp(head, [0.04, 0.08, R * 0.95]);
  mesh(sweat, sph(0.016, 12, 10), mSweat, [0, 0, 0], [0, 0, 0], [1, 1.3, 1]);
  mesh(sweat, new THREE.ConeGeometry(0.0135, 0.025, 10), mSweat, [0, 0.025, 0]).userData.noOutline = true;
  // manos agarrando el borde del muro
  const hands = [];
  for (const sz of [-1, 1]) {
    const h = mitten(body, mGlove, 0.045, sz, [0.0, 0.75, sz * 0.15], { fingerMat: mSkin });
    h.rotation.set(0, 0, -1.5);
    hands.push(h);
  }
  // banderita blanca (etapa 2)
  const flag = grp(body, [-0.04, 0.66, 0.24]);
  mesh(flag, cyl(0.006, 0.006, 0.32, 6), mStick, [0, 0.16, 0]);
  const cloth = mesh(flag, new THREE.PlaneGeometry(0.13, 0.09, 6, 1), mFlag, [0.066, 0.27, 0]);
  const clothPos = cloth.geometry.attributes.position; const clothBase = clothPos.array.slice();
  flag.visible = false;

  const muzzle = new THREE.Object3D(); muzzle.position.set(0.05, 0.5, 0); body.add(muzzle);

  finish(root);

  // ---------- Estado de daño ----------
  let stage = 0;
  function setDamageStage(s) {
    stage = Math.max(0, Math.min(2, s | 0));
    torn.forEach(({ b, stage: ts }) => { b.m.material = stage >= ts ? mBagT[b.ti] : mBag[b.ti]; });
    spills.forEach((sp) => { sp.g.visible = stage >= sp.stage; sp.pile.visible = stage >= sp.stage; });
    // saco de arriba hundido / caído en la etapa 2
    for (const b of bags) {
      b.piv.position.copy(b.base); b.piv.rotation.copy(b.rot); b.m.scale.set(1, 1, 1);
      if (stage >= 1 && b.ri === 5 && b.k === 3) { b.m.scale.set(1, 0.8, 0.95); b.piv.position.y -= 0.015; }
      if (stage >= 2 && b.ri === 5 && b.k === 3) { b.m.scale.set(1.05, 0.55, 0.9); b.piv.position.set(b.base.x + 0.08, b.base.y - 0.05, b.base.z + 0.02); b.piv.rotation.z = -0.5; }
      if (stage >= 2 && b.ri === 4 && b.k === 3) { b.m.scale.set(1, 0.72, 1); b.piv.position.y -= 0.025; }
      if (stage >= 2 && b.ri === 5 && b.k === 0) { b.piv.rotation.x += 0.2; b.piv.position.y -= 0.02; }
    }
    flag.visible = stage >= 2;
  }
  setDamageStage(0);

  // ---------- Animación ----------
  const st = actions({ hurt: 0.3, place: 0.42, shoot: 0.5 });
  return {
    root, muzzle, setDamageStage,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.45, 0); body.scale.set(1, 1, 1);
      wall.position.set(0, 0, 0);
      // --- idle: asoma, mira a un lado y a otro, se esconde. Más miedo con más daño ---
      const fear = stage / 2;
      const cyc = (t % 4.2) / 4.2;
      const up = kf(cyc, [[0, 0.0], [0.08, 1], [0.6, 1], [0.66, 0.15], [0.78, 0.15], [0.84, 1], [1, 1]]) * (1 - fear * 0.45);
      const shake = Math.sin(t * 40) * (0.002 + fear * 0.007);
      peek.position.set(-0.2, 0.7 + up * 0.2, 0.04 + shake);
      const look = kf(cyc, [[0, 0], [0.15, 0.6], [0.3, 0.6], [0.38, -0.6], [0.52, -0.6], [0.58, 0], [1, 0]]);
      head.rotation.set(shake * 4, -0.55 + look * 0.45, 0.08 - fear * 0.1);
      let eyeS = 1 + fear * 0.3, blink = blinkAt(t * (1 + fear), seed);
      let mouthS = 0.6 + fear * 0.7 + Math.abs(Math.sin(t * 25)) * fear * 0.5;
      hands.forEach((h, i) => { h.position.set(0.06, 0.74 + up * 0.02 + Math.sin(t * 30 + i) * fear * 0.004, (i ? 1 : -1) * 0.15); });
      // sudor: cae en bucle desde la etapa 1
      sweat.visible = stage >= 1;
      if (sweat.visible) { const u = (t * 0.8) % 1; sweat.position.set(0.05, 0.09 - u * 0.12, 0.118); sweat.scale.setScalar(u < 0.85 ? 1 : (1 - u) / 0.15); }
      // arena que cae
      spills.forEach((sp, i) => {
        if (!sp.g.visible) return;
        const len = sp.h * (0.95 + Math.sin(t * 7 + i) * 0.03);
        sp.stream.scale.set(1, len, 1); sp.stream.position.y = -len / 2;
        sp.grains.forEach((gr, j) => { const u = (t * 1.3 + j * 0.5 + i * 0.3) % 1; gr.position.set(0.01 * (j - 0.5), -u * sp.h, 0.012 * (j ? 1 : -1)); });
        sp.pile.scale.set(1 + stage * 0.15, 0.35 + stage * 0.08, 1 + stage * 0.15);
      });
      // bandera blanca agitándose
      if (flag.visible) {
        flag.rotation.set(Math.sin(t * 9) * 0.35, 0, 0.1);
        for (let i = 0; i < clothPos.count; i++) {
          const x = clothBase[i * 3];
          clothPos.setZ(i, Math.sin(t * 14 + x * 40) * 0.015 * (x + 0.065) * 10);
        }
        clothPos.needsUpdate = true;
      }

      const h = st.get('hurt');
      if (h != null) {
        wall.position.x += wobble(h, 50, 9) * 0.02;
        peek.position.y -= kf(h, [[0, 0], [0.05, 0.12], [0.24, 0.12], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]]));
        mouthS = 1.5;
      }
      // super (refuerzo): el soldadito asoma orgulloso un instante
      const s = st.get('shoot');
      if (s != null) { peek.position.y += kf(s, [[0, 0], [0.1, 0.08], [0.4, 0.08], [0.5, 0]]); eyeS *= 1.1; mouthS = 0.4; }
      placePose(body, st.get('place'));
      F.blink(blink);
      F.eyes.scale.setScalar(eyeS);
      F.mouth.scale.set(1, mouthS, 1);
    },
  };
}

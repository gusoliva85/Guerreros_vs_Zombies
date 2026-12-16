// "Iglú Blindado" — iglú de bloques de hielo reforzado con flejes de acero remachados, túnel de entrada
// con carámbanos y, en la oscuridad de la puerta, unos ojos que espían bajo el ala de un casco. Chimenea
// de estufa humeando y banderín del regimiento ártico. Muro defensivo: setDamageStage(0/1/2) → grietas,
// bloques que faltan, un fleje suelto colgando, tablones clavados de urgencia y la chimenea torcida
// (los ojos se ponen cada vez más nerviosos). `shoot` (refuerzo) = los ojos asoman orgullosos.
import {
  THREE, toon, glow, roundedBox, paintedTexture,
  mesh, grp, sph, cyl, lathe, tube, torus, lumpy,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, rivets,
} from './_comun.js';
import { cartoonEyes } from '../../core/toon.js';
import { SPIN, report, qp, rng, woodTex, metalTex } from './_comun2.js';
import { puffs } from './_comun3.js';
import { bake } from './_artico.js';

const RD = 0.37, HD = 0.66; // radio y altura de la cúpula

function blockTex(stage) {
  return paintedTexture('arcIgluBlocks' + stage, 256, (g, s) => {
    const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, '#9fcbe6'); gr.addColorStop(0.6, '#d6ecf8'); gr.addColorStop(1, '#eef8ff');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    const rows = 6, r = rng(5 + stage);
    for (let j = 0; j < rows; j++) {
      const y = j * s / rows, n = 8;
      g.fillStyle = 'rgba(70,120,160,0.55)'; g.fillRect(0, y - 2, s, 4);
      g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(0, y + 3, s, 2);
      for (let i = 0; i < n; i++) {
        const x = (i + (j % 2) * 0.5) * s / n;
        g.fillStyle = 'rgba(70,120,160,0.55)'; g.fillRect(x - 2, y, 4, s / rows);
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 4, y + 6, s / n - 12, 3);
        g.fillStyle = `rgba(${r() > 0.5 ? '120,170,210' : '240,250,255'},0.18)`; g.fillRect(x + 3, y + 3, s / n - 6, s / rows - 6);
      }
    }
    g.filter = 'blur(3px)';
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.arc(r() * s, r() * s, 3 + r() * 6, 0, 7); g.fill(); }
    g.filter = 'none';
    // grietas
    const nc = [0, 5, 12][stage];
    for (let i = 0; i < nc; i++) {
      let x = r() * s, y = r() * s * 0.85, a = Math.PI * (0.3 + r() * 0.4);
      g.strokeStyle = 'rgba(20,50,80,0.85)'; g.lineWidth = 2 + r() * 2.5; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 7; k++) { a += (r() - 0.5) * 1; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); }
      g.stroke();
    }
  }, { repeat: false });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);

  // ---------- Materiales ----------
  const texs = [0, 1, 2].map(blockTex);
  const mIce = toon(0xffffff, { map: texs[0], rim: 0xe8f8ff, rimStrength: 0.45, emissive: 0x0a2a40, emissiveIntensity: 0.25 });
  const mIceD = toon(0x8cc4e6, { rim: 0xffffff, rimStrength: 0.6, emissive: 0x0a2a40, emissiveIntensity: 0.3 });
  const mSteel = toon(0xffffff, { map: metalTex('iglu', '#5a6676'), rim: 0xd8e8ff, rimStrength: 0.5 });
  const mRivet = toon(0xb8c4d0, { rimStrength: 0.5 });
  const mDark = toon(0x0c0e16, { rimStrength: 0 });
  const mHelmet = toon(0x6f7d38, { rimStrength: 0.3 });
  const mPipe = toon(0x3a3540, { rim: 0xff9a50, rimStrength: 0.3 });
  const mFlag = toon(0x2a5a8a, { side: THREE.DoubleSide });
  const mPole = toon(0x9a5a2a);
  const mWood = toon(0xffffff, { map: woodTex('igluPlank', '#a8743a', '#5e3518') });
  const mTape = toon(0xe8e0c8);
  const mSnow = toon(0xbccddc, { rim: 0xcfeeff, rimStrength: 0.1 });
  const mHole = toon(0x3a6a90, { rimStrength: 0.2 });

  const wall = grp(body);
  // nieve a los pies
  mesh(wall, lumpy(sph(0.46, 24, 8), 0.12, 14, 2), mSnow, [0.02, 0, 0], [0, 0, 0], [1, 0.08, 0.92]).userData.outlineThickness = 0.006;
  // cúpula de bloques
  const domePts = [];
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI / 2; domePts.push([Math.cos(a) * RD, Math.sin(a) * HD]); }
  domePts[14][0] = 0;
  const dome = mesh(wall, lathe(domePts, 32), mIce);
  // flejes de acero: aro de base + 3 meridianos (horneados) y remaches
  const strapPts = (ph) => { const p = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI / 2 * 0.96; p.push([Math.cos(a) * (RD + 0.012) * Math.sin(ph), Math.sin(a) * (HD + 0.012), Math.cos(a) * (RD + 0.012) * Math.cos(ph)]); } return p; };
  const loosePh = Math.PI * 0.62;
  bake(wall, mSteel, (t) => {
    mesh(t, torus(RD + 0.01, 0.022, 6, 40), mSteel, [0, 0.06, 0], [Math.PI / 2, 0, 0], [1, 1, 1.6]);
    for (const ph of [Math.PI * 0.18, Math.PI * 1.25, Math.PI * 1.7]) mesh(t, tube(strapPts(ph), 0.016, 14, 4), mSteel, [0, 0, 0], [0, 0, 0], [1, 1, 1]);
  }, { outline: 0.006 });
  const rv = [];
  for (const ph of [Math.PI * 0.18, Math.PI * 1.25, Math.PI * 1.7, loosePh]) for (const k of [0.15, 0.45, 0.75]) { const a = k * Math.PI / 2; rv.push([Math.cos(a) * (RD + 0.03) * Math.sin(ph), Math.sin(a) * (HD + 0.03), Math.cos(a) * (RD + 0.03) * Math.cos(ph)]); }
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; rv.push([Math.sin(a) * (RD + 0.035), 0.06, Math.cos(a) * (RD + 0.035)]); }
  bake(wall, mRivet, (t) => rivets(t, mRivet, rv, 0.011), { noOutline: true });
  // fleje que se suelta (etapa 2)
  const loose = grp(wall, [Math.sin(loosePh) * (RD + 0.012), HD * 0.98, Math.cos(loosePh) * (RD + 0.012)]);
  const lp = strapPts(loosePh).map(([x, y, z]) => [x - Math.sin(loosePh) * (RD + 0.012), y - HD * 0.98, z - Math.cos(loosePh) * (RD + 0.012)]);
  mesh(loose, tube(lp, 0.016, 14, 4), mSteel);

  // túnel de entrada (+X)
  const tun = grp(wall, [RD * 0.82, 0, 0]);
  mesh(tun, new THREE.CylinderGeometry(0.2, 0.2, 0.2, 18, 1, false, 0, Math.PI), mIce, [0.06, 0, 0], [0, 0, Math.PI / 2], [1, 1, 1.05]).scale.set(1, 1, 1.2);
  mesh(tun, new THREE.CircleGeometry(0.15, 20, 0, Math.PI), mDark, [0.165, 0.0, 0], [0, Math.PI / 2, 0], [1, 1.2, 1]).userData.noOutline = true;
  mesh(tun, torus(0.195, 0.022, 6, 24, Math.PI), mSteel, [0.165, 0, 0], [0, Math.PI / 2, 0], [1, 1.2, 1]);
  bake(tun, mIceD, (t) => { [-0.15, -0.08, 0, 0.08, 0.15].forEach((z, i) => { const y = Math.sqrt(Math.max(0, 0.04 - z * z)) * 1.2; mesh(t, new THREE.ConeGeometry(0.014, 0.05 + (i % 2) * 0.03, 6), mIceD, [0.17, y - 0.03, z], [Math.PI, 0, 0]); }); }, { outline: 0.004 });
  // ojos que espían en la oscuridad, con el ala del casco encima
  const peek = grp(tun, [0.19, 0.1, 0]);
  const eyes = cartoonEyes({ size: 0.04, gap: 0.045, iris: 0x1a1a2a, white: 0xf4f6ff });
  eyes.rotation.y = Math.PI / 2; peek.add(eyes);
  const brim = mesh(peek, new THREE.SphereGeometry(0.1, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), mHelmet, [-0.04, 0.035, 0], [0, 0, -0.35], [1, 0.6, 1]);
  void brim;
  const muzzle = new THREE.Object3D(); muzzle.position.set(0.2, 0.12, 0); tun.add(muzzle);

  // chimenea con humo y banderín
  const chim = grp(wall, [-0.12, HD * 0.85, -0.08], [0.15, 0, -0.18]);
  mesh(chim, cyl(0.032, 0.032, 0.18, 12), mPipe, [0, 0.07, 0]);
  mesh(chim, new THREE.ConeGeometry(0.055, 0.04, 12), mPipe, [0, 0.18, 0]);
  const smoke = puffs(chim, [0, 0.2, 0], 3, { r: 0.04, up: 0.28, drift: -0.06, speed: 0.4, alpha: 0.55, color: 0xc8c8cc, bright: 0.85 });
  const flagG = grp(wall, [0.06, HD * 0.95, 0.1]);
  mesh(flagG, cyl(0.006, 0.006, 0.28, 6), mPole, [0, 0.14, 0]);
  const cloth = mesh(flagG, new THREE.PlaneGeometry(0.13, 0.08, 6, 1), mFlag, [0.066, 0.23, 0]);
  const cPos = cloth.geometry.attributes.position, cBase = cPos.array.slice();

  // daño: agujeros de bloques, tablones clavados, cinta
  const holes = [];
  [[0.3, 0.26, 0.18, 1], [-0.05, 0.45, 0.3, 1], [0.15, 0.12, 0.33, 2], [0.28, 0.5, -0.05, 2]].forEach(([x, y, z, stg]) => {
    const n = new THREE.Vector3(x, y * RD / HD, z).normalize();
    const h = mesh(wall, roundedBox(0.09, 0.06, 0.02, 0.01, 1), mHole, [n.x * RD * 0.99, y, n.z * RD * 0.99]);
    h.lookAt(new THREE.Vector3(n.x * 2, y + n.y, n.z * 2)); h.userData.outlineThickness = 0.004;
    holes.push({ m: h, stage: stg });
  });
  const planks = grp(wall, [RD * 0.6, 0.3, RD * 0.66], [0, -0.84, 0.35]);
  bake(planks, mWood, (t) => { mesh(t, roundedBox(0.03, 0.08, 0.3, 0.01, 1), mWood, [0, 0, 0], [0.4, 0, 0]); mesh(t, roundedBox(0.03, 0.08, 0.3, 0.01, 1), mWood, [0.012, 0.01, 0], [-0.5, 0, 0]); });
  const tape = grp(wall, [RD * 0.2, 0.5, RD * 0.6], [0, -1.27, 0.5]);
  mesh(tape, roundedBox(0.01, 0.03, 0.16, 0.004, 1), mTape, [0, 0, 0], [0.7, 0, 0]);
  mesh(tape, roundedBox(0.01, 0.03, 0.16, 0.004, 1), mTape, [0.002, 0, 0], [-0.7, 0, 0]);

  finish(root);
  report(root, 'iglu');

  // ---------- Daño ----------
  let stage = 0;
  function setDamageStage(n) {
    stage = Math.max(0, Math.min(2, n | 0));
    mIce.map = texs[stage]; mIce.needsUpdate = true;
    holes.forEach((h) => (h.m.visible = stage >= h.stage));
    planks.visible = stage >= 2; tape.visible = stage >= 1;
    chim.rotation.set(0.15, 0, -0.18 - stage * 0.25);
    dome.scale.set(1, 1 - stage * 0.04, 1);
  }
  setDamageStage(qp('stage') ? +qp('stage') : 0);

  // ---------- Animación ----------
  const st = actions({ hurt: 0.3, place: 0.42, shoot: 0.5 });
  return {
    root, muzzle, setDamageStage,
    play: st.play,
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.35 + SPIN, 0); body.scale.set(1, 1, 1);
      wall.position.set(0, 0, 0); wall.rotation.set(0, 0, 0);
      const fear = stage / 2;
      // --- idle: los ojos miran a un lado y otro, se esconden; más nerviosos con daño ---
      const cyc = (t % 4) / 4;
      const look = kf(cyc, [[0, 0], [0.15, 0.5], [0.35, 0.5], [0.45, -0.5], [0.65, -0.5], [0.75, 0], [1, 0]]);
      const hide = kf(cyc, [[0, 0], [0.8, 0], [0.85, 1], [0.92, 1], [0.97, 0], [1, 0]]);
      const shake = Math.sin(t * 40) * fear * 0.004;
      peek.position.set(0.19 - hide * 0.03, 0.1 - hide * 0.08 + shake, look * 0.03);
      peek.scale.setScalar(1 - hide * 0.6);
      eyes.children.forEach((e) => { e.children[1].position.x = look * 0.015; });
      let blink = blinkAt(t * (1 + fear), seed), eyeS = 1 + fear * 0.25;
      loose.rotation.set(0, 0, 0);
      if (stage >= 2) loose.rotation.set(0.35 + Math.sin(t * 2.5) * 0.06, 0, 0.25 + Math.sin(t * 3) * 0.05);
      smoke.update(t, 1 - fear * 0.4);
      for (let i = 0; i < cPos.count; i++) { const x = cBase[i * 3]; cPos.setZ(i, Math.sin(t * 9 + x * 40) * 0.012 * (x + 0.065) * 10); }
      cPos.needsUpdate = true;
      const h = st.get('hurt');
      if (h != null) {
        wall.position.x += wobble(h, 55, 10) * 0.015;
        wall.rotation.z += wobble(h, 40, 9) * 0.03;
        peek.position.x -= kf(h, [[0, 0], [0.05, 0.08], [0.24, 0.08], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.9], [0.22, 0.9], [0.3, 0]]));
      }
      const s = st.get('shoot');
      if (s != null) { peek.position.x += kf(s, [[0, 0], [0.1, 0.06], [0.4, 0.06], [0.5, 0]]); eyeS *= 1.2; }
      placePose(body, st.get('place'));
      eyes.userData.blink(blink);
      eyes.scale.setScalar(eyeS);
    },
  };
}

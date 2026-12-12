// "Mini-tanque de emergencia" (defensa final de carril). Tanquecito de juguete con orugas,
// torreta con piloto diminuto (casco + gafas), baliza naranja. Mira hacia +X, ~0.68 de largo.
// Acciones: 'idle' (motor ronroneando), 'drive' (arranca con rebote, orugas animadas, humo).
import * as THREE from 'three';
import { toon, glow, outline, shadows, roundedBox, cartoonEyes, paintedTexture } from '../../core/toon.js';
import { treadTexture } from './texturas.js';

const G = {};
// Banda de oruga: cinta que recorre un "estadio" en el plano XY, extruida en Z.
// La coordenada u recorre el perímetro → desplazar texture.offset.x anima la oruga.
function beltGeometry(len = 0.5, r = 0.085, w = 0.11) {
  const key = `belt${len}_${r}_${w}`;
  if (G[key]) return G[key];
  const half = len / 2 - r;
  const pts = [], nrm = [];
  const N = 64;
  const per = 4 * half + 2 * Math.PI * r;
  for (let i = 0; i <= N; i++) {
    let s = (i / N) * per, x, y, nx, ny;
    if (s < 2 * half) { x = half - s; y = r; nx = 0; ny = 1; }
    else if ((s -= 2 * half) < Math.PI * r) { const a = Math.PI / 2 + s / r; x = -half + Math.cos(a) * r; y = Math.sin(a) * r; nx = Math.cos(a); ny = Math.sin(a); }
    else if ((s -= Math.PI * r) < 2 * half) { x = -half + s; y = -r; nx = 0; ny = -1; }
    else { s -= 2 * half; const a = -Math.PI / 2 + s / r; x = half + Math.cos(a) * r; y = Math.sin(a) * r; nx = Math.cos(a); ny = Math.sin(a); }
    pts.push([x, y]); nrm.push([nx, ny]);
  }
  const pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    for (const zz of [-w / 2, w / 2]) {
      pos.push(pts[i][0], pts[i][1], zz); nor.push(nrm[i][0], nrm[i][1], 0); uv.push((i / N) * 6, zz > 0 ? 1 : 0);
    }
  }
  for (let i = 0; i < N; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return (G[key] = g);
}
function stadiumSide(len = 0.5, r = 0.085) {
  const key = `side${len}_${r}`;
  if (G[key]) return G[key];
  const half = len / 2 - r, sh = new THREE.Shape();
  sh.moveTo(-half, -r); sh.lineTo(half, -r); sh.absarc(half, 0, r, -Math.PI / 2, Math.PI / 2, false);
  sh.lineTo(-half, r); sh.absarc(-half, 0, r, Math.PI / 2, Math.PI * 1.5, false);
  return (G[key] = new THREE.ShapeGeometry(sh, 10));
}
function hazardTexture() {
  return paintedTexture('gvz_hazard', 128, (g, S) => {
    g.fillStyle = '#ffc21a'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#26221e';
    for (let i = -2; i < 6; i++) { g.beginPath(); g.moveTo(i * S / 4, S); g.lineTo(i * S / 4 + S / 8, S); g.lineTo(i * S / 4 + S / 8 + S / 2, 0); g.lineTo(i * S / 4 + S / 2, 0); g.closePath(); g.fill(); }
  });
}
function numberTexture() {
  return paintedTexture('gvz_tank_num', 128, (g, S) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#6e8f36'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#fff4d6'; g.beginPath(); g.arc(S / 2, S / 2, S * 0.36, 0, 7); g.fill();
    g.fillStyle = '#d8402e'; g.font = `bold ${S * 0.5}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('SOS', S / 2, S / 2 + 2);
  });
}

export function build() {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const hullG = new THREE.Group(); body.add(hullG);
  const M = (geo, mat, p = [0, 0, 0], s = 1, r = [0, 0, 0], parent = hullG) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...p);
    if (typeof s === 'number') m.scale.setScalar(s); else m.scale.set(...s);
    m.rotation.set(...r);
    parent.add(m);
    return m;
  };

  const green = toon(0x7aa03a, { rim: 0xf4ffc0, rimStrength: 0.35 });
  const greenD = toon(0x5a7a2a, { rimStrength: 0.25 });
  const dark = toon(0x34363c, { rimStrength: 0.2 });
  const steel = toon(0x9aa0a8, { rim: 0xffffff, rimStrength: 0.45 });
  const yellow = toon(0xffc21a, { rimStrength: 0.3 });

  // ---- orugas
  const treadTex = treadTexture().clone(); treadTex.needsUpdate = true;
  treadTex.wrapS = treadTex.wrapT = THREE.RepeatWrapping;
  const treadMat = toon(0xffffff, { map: treadTex, rimStrength: 0.2 });
  const wheels = [];
  for (const zz of [-0.2, 0.2]) {
    const belt = M(beltGeometry(0.62, 0.085, 0.12), treadMat, [0, 0.085, zz]);
    belt.userData.outlineThickness = 0.009;
    for (const sgn of [-1, 1]) {
      const side = M(stadiumSide(0.6, 0.078), dark, [0, 0.085, zz + sgn * 0.061], 1, [0, sgn < 0 ? Math.PI : 0, 0]);
      side.userData.noOutline = true;
    }
    // ruedas visibles en el lado exterior
    const sgn = Math.sign(zz);
    for (let k = 0; k < 4; k++) {
      const wx = -0.225 + k * 0.15;
      const wg = new THREE.Group(); wg.position.set(wx, 0.085, zz + sgn * 0.064); hullG.add(wg);
      const w = M(new THREE.CylinderGeometry(0.058, 0.058, 0.02, 16), steel, [0, 0, 0], 1, [Math.PI / 2, 0, 0], wg);
      const hub = M(new THREE.CylinderGeometry(0.024, 0.024, 0.024, 10), yellow, [0, 0, sgn * 0.004], 1, [Math.PI / 2, 0, 0], wg);
      const bolt = M(new THREE.BoxGeometry(0.008, 0.07, 0.026), dark, [0, 0, sgn * 0.002], 1, [0, 0, 0], wg);
      hub.userData.noOutline = bolt.userData.noOutline = true;
      wheels.push(wg);
    }
    // guardabarros
    M(roundedBox(0.66, 0.03, 0.15, 0.012), greenD, [0.0, 0.185, zz]);
  }

  // ---- casco (hull)
  const hull = M(roundedBox(0.5, 0.15, 0.3, 0.055), green, [0, 0.23, 0]);
  M(roundedBox(0.14, 0.1, 0.3, 0.04), green, [0.24, 0.2, 0], 1, [0, 0, -0.55]);
  // placa frontal con rayas de peligro
  const plate = M(new THREE.PlaneGeometry(0.12, 0.27), toon(0xffffff, { map: hazardTexture(), rimStrength: 0.1 }), [0.24 + 0.052 * 0.523, 0.2 + 0.052 * 0.853, 0]);
  plate.rotation.set(-Math.PI / 2, 0, -0.55, 'ZYX'); plate.userData.noOutline = true;
  // faros
  for (const zz of [-0.1, 0.1]) {
    M(new THREE.CylinderGeometry(0.03, 0.034, 0.03, 14), dark, [0.25, 0.29, zz], 1, [0, 0, Math.PI / 2]);
    const l = M(new THREE.CircleGeometry(0.024, 14), glow(0xfff2b0, 2.4), [0.267, 0.29, zz], 1, [0, Math.PI / 2, 0]);
    l.userData.noOutline = true;
  }
  // emblema lateral
  for (const sgn of [-1, 1]) {
    const e = M(new THREE.CircleGeometry(0.045, 20), toon(0xffffff, { map: numberTexture(), rimStrength: 0 }), [-0.04, 0.235, sgn * 0.151], 1, [0, sgn < 0 ? Math.PI : 0, 0]);
    e.userData.noOutline = true;
  }
  // tubo de escape trasero
  M(new THREE.CylinderGeometry(0.022, 0.026, 0.09, 10), steel, [-0.27, 0.28, -0.09], 1, [0, 0, Math.PI / 2 - 0.5]);
  const exhaustTip = new THREE.Object3D(); exhaustTip.position.set(-0.31, 0.31, -0.09); hullG.add(exhaustTip);
  // caja de herramientas trasera
  M(roundedBox(0.08, 0.08, 0.16, 0.02), greenD, [-0.22, 0.32, 0.06]);
  // remaches
  for (const [x, z] of [[0.18, 0.13], [0.18, -0.13], [-0.18, 0.13], [-0.18, -0.13]]) {
    const r = M(new THREE.SphereGeometry(0.012, 8, 6), steel, [x, 0.305, z]); r.userData.noOutline = true;
  }

  // ---- torreta
  const turret = new THREE.Group(); turret.position.set(0.0, 0.3, 0); hullG.add(turret);
  M(new THREE.CylinderGeometry(0.13, 0.14, 0.04, 24), greenD, [0, 0.01, 0], 1, [0, 0, 0], turret);
  const dome = M(new THREE.SphereGeometry(0.13, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), green, [0, 0.02, 0], [1, 0.75, 1], [0, 0, 0], turret);
  // cañón rechoncho
  const gun = new THREE.Group(); gun.position.set(0.1, 0.06, 0); turret.add(gun);
  M(new THREE.CylinderGeometry(0.03, 0.034, 0.22, 14), greenD, [0.11, 0, 0], 1, [0, 0, -Math.PI / 2], gun);
  M(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 14), dark, [0.23, 0, 0], 1, [0, 0, -Math.PI / 2], gun);
  const muzzleHole = M(new THREE.CircleGeometry(0.03, 12), toon(0x101010), [0.261, 0, 0], 1, [0, Math.PI / 2, 0], gun);
  muzzleHole.userData.noOutline = true;
  M(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 14), greenD, [0.01, 0, 0], 1, [0, 0, -Math.PI / 2], gun);
  // escotilla abierta
  M(new THREE.CylinderGeometry(0.075, 0.075, 0.015, 18), greenD, [-0.1, 0.16, 0], 1, [0, 0, 1.2], turret);
  M(new THREE.TorusGeometry(0.075, 0.014, 6, 20), dark, [0, 0.115, 0], 1, [Math.PI / 2, 0, 0], turret);

  // ---- piloto diminuto (casco + gafas subidas), mira de reojo a la cámara
  const pilot = new THREE.Group(); pilot.position.set(0.0, 0.13, 0); pilot.rotation.y = -0.65; turret.add(pilot);
  const skin = toon(0xf2c08e, { rim: 0xffe8cf, rimStrength: 0.3 });
  M(new THREE.CylinderGeometry(0.055, 0.065, 0.07, 14), toon(0x5d6b33), [0, 0.0, 0], 1, [0, 0, 0], pilot);
  M(new THREE.SphereGeometry(0.086, 22, 16), skin, [0, 0.1, 0], [1, 0.95, 1], [0, 0, 0], pilot);
  // nariz y mofletes
  M(new THREE.SphereGeometry(0.016, 10, 8), toon(0xe8a070), [0.085, 0.085, 0], 1, [0, 0, 0], pilot).userData.noOutline = true;
  for (const zz of [-0.045, 0.045]) M(new THREE.SphereGeometry(0.016, 10, 8), toon(0xf09a80, { rimStrength: 0 }), [0.072, 0.072, zz], [0.5, 0.7, 1], [0, 0, 0], pilot).userData.noOutline = true;
  // casco
  M(new THREE.SphereGeometry(0.094, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), toon(0x667a35, { rimStrength: 0.35 }), [0, 0.125, 0], [1, 0.85, 1], [0, 0, 0], pilot);
  M(new THREE.CylinderGeometry(0.106, 0.106, 0.012, 22), toon(0x56682c), [0.008, 0.126, 0], 1, [0, 0, -0.1], pilot);
  // ojos grandes
  const eyes = cartoonEyes({ size: 0.026, gap: 0.034, iris: 0x2a1a10 });
  eyes.position.set(0.07, 0.108, 0); eyes.rotation.y = Math.PI / 2; pilot.add(eyes);
  // gafas de piloto subidas sobre el casco
  const goggleRim = toon(0x8a5a2a, { rimStrength: 0.3 });
  const lens = glow(0x9fe8ff, 1.6, { transparent: true, opacity: 0.85 });
  for (const zz of [-0.034, 0.034]) {
    M(new THREE.TorusGeometry(0.026, 0.009, 6, 16), goggleRim, [0.07, 0.17, zz], 1, [0, Math.PI / 2, -0.5], pilot);
    const ln = M(new THREE.CircleGeometry(0.024, 14), lens, [0.075, 0.172, zz], 1, [0, Math.PI / 2, -0.5], pilot);
    ln.rotation.order = 'YXZ'; ln.rotation.set(-0.5, Math.PI / 2, 0); ln.userData.noOutline = true;
  }
  const strap = M(new THREE.TorusGeometry(0.093, 0.007, 6, 24), toon(0x3a2a1a), [0, 0.15, 0], 1, [Math.PI / 2 - 0.2, 0, 0], pilot);
  strap.rotation.order = 'ZXY'; strap.rotation.set(Math.PI / 2, 0, 0.35); strap.userData.noOutline = true;
  // sonrisa
  const smile = M(new THREE.TorusGeometry(0.02, 0.006, 6, 12, Math.PI), toon(0x5a2216), [0.08, 0.062, 0], 1, [0, Math.PI / 2, Math.PI], pilot);
  smile.userData.noOutline = true;
  // manita (saluda al arrancar)
  const hand = M(new THREE.SphereGeometry(0.024, 10, 8), skin, [0.0, 0.07, 0.085], 1, [0, 0, 0], pilot);

  // ---- antena con banderín y baliza naranja
  M(new THREE.CylinderGeometry(0.005, 0.006, 0.3, 6), dark, [-0.09, 0.2, -0.07], 1, [0, 0, 0.1], turret).userData.noOutline = true;
  const pen = M(new THREE.PlaneGeometry(0.08, 0.04), toon(0xe0402e, { side: THREE.DoubleSide, rimStrength: 0.1 }), [-0.14, 0.32, -0.07], 1, [0, 0, 0], turret);
  pen.userData.noOutline = true;
  const beaconBase = M(new THREE.CylinderGeometry(0.03, 0.034, 0.02, 12), dark, [-0.08, 0.11, 0.08], 1, [0, 0, 0], turret);
  const beaconMat = glow(0xff8a1a, 1.2, { transparent: true, opacity: 0.95 });
  const beacon = M(new THREE.SphereGeometry(0.03, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), beaconMat, [-0.08, 0.12, 0.08], [1, 1.3, 1], [0, 0, 0], turret);
  const beam = M(new THREE.ConeGeometry(0.06, 0.18, 12, 1, true), glow(0xffa040, 1.5, { transparent: true, opacity: 0.0, additive: true, depthWrite: false }), [-0.08, 0.14, 0.08], 1, [0, 0, 0], turret);
  beam.geometry.translate(0, 0, 0);
  beam.userData.noOutline = true;

  // ---- humo de escape
  const smokeMat = toon(0xd8d4cc, { transparent: true, opacity: 0.7, rimStrength: 0.2 });
  smokeMat.depthWrite = false;
  const puffs = [];
  for (let i = 0; i < 7; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), smokeMat.clone());
    p.userData.noOutline = true; p.visible = false; p.castShadow = false;
    body.add(p);
    puffs.push({ m: p, ph: i / 7 });
  }

  outline(root, 0.011);
  shadows(root, true, false);
  for (const p of puffs) p.m.castShadow = false;
  beam.castShadow = false;

  // ---- animación
  let mode = 'idle', mt = 0;
  const _v = new THREE.Vector3();
  function update(dt, t) {
    mt += dt;
    const drive = mode === 'drive';
    // motor
    const purr = drive ? 0 : Math.sin(t * 42) * 0.0035 + Math.sin(t * 17) * 0.002;
    // arranque: cabeceo hacia atrás y rebote
    const k = Math.min(1, mt / 0.45);
    const start = drive ? Math.sin(k * Math.PI) * (1 - k * 0.3) : 0;
    const bump = drive ? Math.abs(Math.sin(t * 22)) * 0.012 : 0;
    body.position.y = purr + bump + start * 0.03;
    body.rotation.z = drive ? start * 0.18 + Math.sin(t * 22) * 0.012 : Math.sin(t * 2) * 0.004;
    body.position.x = drive ? -start * 0.03 : 0;
    hullG.scale.set(1 + (drive ? -start * 0.06 : 0), 1 + (drive ? start * 0.06 : Math.sin(t * 42) * 0.008), 1);
    // orugas y ruedas
    const speed = drive ? 2.4 * Math.min(1, mt / 0.3) : 0;
    treadTex.offset.x -= speed * dt * 1.6;
    for (const w of wheels) w.rotation.z -= speed * dt * 9;
    // torreta y piloto
    turret.rotation.y = drive ? Math.sin(t * 9) * 0.03 : Math.sin(t * 0.9) * 0.12;
    pilot.position.y = 0.12 + (drive ? Math.abs(Math.sin(t * 22)) * 0.008 : Math.sin(t * 2.2) * 0.006);
    pilot.rotation.z = drive ? -0.15 : 0;
    hand.position.set(drive ? 0.03 : 0.0, drive ? 0.2 + Math.sin(t * 18) * 0.02 : 0.06, 0.09);
    const blink = (t % 3.1) < 0.12 ? 1 : 0;
    eyes.userData.blink(blink);
    pen.rotation.y = Math.sin(t * (drive ? 14 : 4)) * 0.4 + (drive ? 0.3 : 0);
    // baliza
    beaconMat.color.setRGB(1, 0.54, 0.1).multiplyScalar(drive ? (Math.sin(t * 14) > 0 ? 3 : 1.1) : 1.2);
    beam.material.opacity = drive ? 0.25 + Math.max(0, Math.sin(t * 14)) * 0.35 : 0;
    // humo
    const life = drive ? 0.7 : 1.6;
    exhaustTip.getWorldPosition(_v); body.worldToLocal(_v);
    for (const p of puffs) {
      const kk = ((t / life) + p.ph) % 1;
      const vis = drive || p.ph < 0.45;
      p.m.visible = vis;
      if (!vis) continue;
      const sz = (drive ? 0.03 + kk * 0.07 : 0.015 + kk * 0.03);
      p.m.scale.setScalar(sz * (kk < 0.1 ? kk / 0.1 : 1));
      p.m.position.set(_v.x - kk * (drive ? 0.35 : 0.06), _v.y + kk * (drive ? 0.18 : 0.12), _v.z + Math.sin(kk * 5 + p.ph * 9) * 0.02);
      p.m.material.opacity = (drive ? 0.75 : 0.45) * (1 - kk);
    }
  }

  return {
    root,
    update,
    play(action) {
      mode = action === 'drive' ? 'drive' : 'idle';
      mt = 0;
      return 0;
    },
  };
}

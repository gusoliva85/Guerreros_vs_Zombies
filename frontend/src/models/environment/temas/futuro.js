// Mundo 5 — "Base Futurista": plataforma de paneles metálicos con juntas de neón cian (pulsos de
// datos que corren por los carriles), valla de energía al fondo, torres con anillos, hologramas,
// antenas con balizas, plataformas de carga para los mini-tanques y un robot aspiradora con casco.
import {
  THREE, C, toon, glow, outline, paintedTexture, Baker, rng, fbm, smooth, mat4, geo,
  terrain, detailTexture, tileBoard, boardSlab, blot, bevel, skyDome, bake, inst, bagsMesh,
  halos, smoke, makeFlag, signBoard, lettering, tankPads, finish, lightPools,
} from './kit.js';
import { sandbagWall } from '../props.js';
import { flagTexture } from '../texturas.js';

const CYAN = 0x4ff4ff, MAG = 0xff4fd8;

function height(x, z) {
  // plataforma plana; terrazas escalonadas al fondo y a los lados
  let h = -0.03;
  h += 0.18 * smooth(-1.75, -1.85, z) + 0.3 * smooth(-3.3, -3.4, z) + 0.5 * smooth(-6, -6.1, z);
  h += smooth(-12, -30, z) * 2;
  h -= 0.12 * smooth(6.6, 6.7, z);
  return h;
}
function color(x, z, out) {
  const n = fbm(x * 0.3 + 2, z * 0.3);
  out.set('#3e4664').lerp(C('#363d5a'), smooth(0.4, 0.7, n));
  // franja de peligro amarilla en la entrada de los zombis
  // carril de servicio delante
  out.lerp(C('#5a6488'), (1 - smooth(0.3, 0.42, Math.abs(z - 5.15))) * 0.7);
  // terrazas
  out.lerp(C('#565f84'), smooth(-1.75, -1.85, z) * 0.8);
  out.lerp(C('#6a6090'), smooth(-3.3, -3.4, z) * 0.6);
  // zona de la base: suelo más claro
  out.lerp(C('#5e6a90'), smooth(-0.7, -1.2, x) * smooth(-1.3, -0.7, z) * (1 - smooth(5.0, 5.6, z)) * 0.8);
  return out;
}

function paintTile(g, S, v, R) {
  const A = v < 2;
  const base = A ? '#a9b5cf' : '#6c7a9e';
  const gr = g.createLinearGradient(0, 0, S, S);
  gr.addColorStop(0, A ? '#b8c3db' : '#7987aa'); gr.addColorStop(1, base);
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  // panel interior rebajado
  const m = S * 0.1;
  g.fillStyle = A ? 'rgba(90,100,140,0.16)' : 'rgba(40,50,90,0.18)'; g.fillRect(m, m, S - 2 * m, S - 2 * m);
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3; g.strokeRect(m + 2, m + 2, S - 2 * m - 4, S - 2 * m - 4);
  g.strokeStyle = 'rgba(30,35,60,0.35)'; g.lineWidth = 2; g.strokeRect(m, m, S - 2 * m, S - 2 * m);
  // detalles por variante: rejilla / escotilla circular
  if (v % 2) {
    g.fillStyle = 'rgba(30,35,60,0.35)';
    for (let k = 0; k < 6; k++) g.fillRect(S * 0.32, S * 0.36 + k * S * 0.05, S * 0.36, S * 0.022);
  } else {
    g.strokeStyle = 'rgba(30,35,60,0.3)'; g.lineWidth = 3; g.beginPath(); g.arc(S / 2, S / 2, S * 0.2, 0, 7); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.arc(S / 2 - 1, S / 2 - 1, S * 0.17, 3.6, 5.6); g.stroke();
  }
  // tornillos
  for (const [x, y] of [[m * 0.5, m * 0.5], [S - m * 0.5, m * 0.5], [m * 0.5, S - m * 0.5], [S - m * 0.5, S - m * 0.5]]) {
    g.fillStyle = 'rgba(40,45,70,0.6)'; g.beginPath(); g.arc(x + 1, y + 1, 4, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill();
  }
  for (let i = 0; i < 5; i++) blot(g, R() * S, R() * S, S * 0.2, 'rgba(255,255,255,0.08)');
  bevel(g, S, 1.4, 'rgba(20,25,50,0.7)');
}

function floorDetail() {
  return paintedTexture('gvz_fut_floor', 512, (g, S) => {
    g.fillStyle = '#e6e8f0'; g.fillRect(0, 0, S, S);
    const R = rng(3);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const x = i * S / 4, y = j * S / 4, w = S / 4;
      g.fillStyle = `rgba(255,255,255,${0.1 + R() * 0.2})`; g.fillRect(x + 4, y + 4, w - 8, w - 8);
      g.strokeStyle = 'rgba(80,85,110,0.4)'; g.lineWidth = 3; g.strokeRect(x + 2, y + 2, w - 4, w - 4);
      if (R() < 0.3) { g.fillStyle = 'rgba(80,85,110,0.35)'; for (let k = 0; k < 5; k++) g.fillRect(x + w * 0.25, y + w * 0.3 + k * 10, w * 0.5, 4); }
      g.fillStyle = 'rgba(80,85,110,0.5)'; for (const [a, b] of [[10, 10], [w - 10, 10], [10, w - 10], [w - 10, w - 10]]) { g.beginPath(); g.arc(x + a, y + b, 3, 0, 7); g.fill(); }
    }
  }, { repeat: true });
}

function pulseTexture() {
  return paintedTexture('gvz_fut_pulse', 256, (g, S) => {
    g.clearRect(0, 0, S, S);
    const gr = g.createLinearGradient(0, 0, S, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0.25)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.25)'); gr.addColorStop(0.92, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0.25)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
  }, { repeat: true, srgb: false });
}

function fieldTexture() {
  return paintedTexture('gvz_fut_field', 256, (g, S) => {
    g.clearRect(0, 0, S, S);
    for (let y = 0; y < S; y += 16) { g.fillStyle = `rgba(255,255,255,${y % 32 ? 0.25 : 0.55})`; g.fillRect(0, y, S, 4); }
    const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0.5)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
  }, { repeat: true, srgb: false });
}

function holoTexture() {
  return paintedTexture('gvz_fut_holo', 256, (g, S) => {
    g.clearRect(0, 0, S, S);
    g.strokeStyle = '#ffffff'; g.lineWidth = 10;
    // cara de zombi tachada (cartel holográfico)
    g.beginPath(); g.arc(S / 2, S / 2, S * 0.36, 0, 7); g.stroke();
    g.lineWidth = 8; g.beginPath(); g.arc(S / 2, S * 0.48, S * 0.18, 0, 7); g.stroke();
    for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(S / 2 + sx * S * 0.1 - 8, S * 0.44 - 8); g.lineTo(S / 2 + sx * S * 0.1 + 8, S * 0.44 + 8); g.moveTo(S / 2 + sx * S * 0.1 + 8, S * 0.44 - 8); g.lineTo(S / 2 + sx * S * 0.1 - 8, S * 0.44 + 8); g.stroke(); }
    g.lineWidth = 12; g.beginPath(); g.moveTo(S * 0.25, S * 0.25); g.lineTo(S * 0.75, S * 0.75); g.stroke();
    for (let y = 0; y < S; y += 6) { g.clearRect(0, y, S, 2); }
  }, { srgb: false });
}

function tower(b, x, z, h, r, R) {
  const y = height(x, z);
  b.group([x, y, z], 0, 1, () => {
    b.add(geo.cyl(16), 0xdfe4ee, [0, h / 2, 0], 0, [r, h, r]);
    b.add(geo.cyl(16), 0xb8c0d0, [0, 0.12, 0], 0, [r * 1.3, 0.24, r * 1.3]);
    for (let k = 1; k < h / 0.6; k++) b.add(geo.cyl(16), 0x9aa4ba, [0, k * 0.6, 0], 0, [r * 1.06, 0.05, r * 1.06]);
    // ventanas encendidas
    for (let k = 0; k < h / 0.6 - 1; k++) b.add(geo.box(), R() < 0.5 ? CYAN : 0xffffff, [0, 0.35 + k * 0.6, r * 0.98], 0, [r * 0.8, 0.08, 0.02], 'glow', R() < 0.5 ? 1.5 : 0.9);
    b.add(geo.cone(16), 0xeef2f8, [0, h + 0.25, 0], 0, [r * 0.9, 0.5, r * 0.9]);
    b.add(geo.cyl(6), 0x8a92a4, [0, h + 0.8, 0], 0, [0.02, 0.8, 0.02]);
  });
  return [x, y + h + 1.22, z];
}

export function buildFuturo() {
  const root = new THREE.Group(); root.name = 'campo_futuro';
  const anim = [], uTime = { value: 0 };
  const b = new Baker(), bags = [], halo = [], pools = [], beacons = [];
  const R = rng(505);

  terrain(root, height, color, { map: floorDetail(), uvScale: 1.0, res: 3 });
  tileBoard(root, {
    key: 'gvz_board_futuro_v1', variants: 4, paint: paintTile, rotate: false,
    variant: (c, r) => ((c + r) % 2 ? 2 : 0) + ((c * 3 + r) % 3 === 0 ? 1 : 0),
    tint: (c, r, col) => col.multiplyScalar(0.97 + R() * 0.04),
  });
  boardSlab(b, 0x3a4060, 0x5a6488);

  // ---- juntas de neón entre carriles (pulsos que corren hacia la base)
  {
    const pos = [], uv = [], idx = [], col = [];
    const strip = (x0, x1, z, w, c) => {
      const i0 = pos.length / 3, cc = new THREE.Color(c);
      for (let k = 0; k < 4; k++) col.push(cc.r, cc.g, cc.b);
      pos.push(x0, 0.006, z - w, x1, 0.006, z - w, x1, 0.006, z + w, x0, 0.006, z + w);
      uv.push(x0 / 3, 0, x1 / 3, 0, x1 / 3, 1, x0 / 3, 1);
      idx.push(i0, i0 + 3, i0 + 1, i0 + 1, i0 + 3, i0 + 2);
    };
    for (let r = 0; r <= 5; r++) strip(-0.5, 8.5, r - 0.5, r === 0 || r === 5 ? 0.03 : 0.018, r === 0 || r === 5 ? MAG : CYAN);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    const tex = pulseTexture();
    const mat = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, color: new THREE.Color(1, 1, 1).multiplyScalar(0.9), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
    const m = new THREE.Mesh(g, mat); m.renderOrder = 1; m.userData.noOutline = true; root.add(m);
    anim.push((dt, t) => { tex.offset.x = t * 0.35; });
  }
  // bordes del tablero: perfil metálico con tira
  for (const z of [-0.6, 4.6]) b.add(geo.rbox(9.3, 0.06, 0.08, 0.02), 0x9aa4ba, [4, 0.0, z], 0, 1, 'metal');

  // ---- base: plataformas de carga de los mini-tanques + búnker futurista
  for (let r = 0; r < 5; r++) {
    b.group([-0.98, 0, r], 0, 1, () => {
      b.add(geo.cyl(6), 0x6a7498, [0, 0.0, 0], [0, Math.PI / 6, 0], [0.44, 0.04, 0.44], 'metal');
      b.add(geo.torus(0.06, 4, 6), CYAN, [0, 0.025, 0], [Math.PI / 2, 0, Math.PI / 6], [0.38, 0.38, 0.3], 'glow', 1.4);
    });
    pools.push({ p: [-0.98, r], r: 0.55, color: '#1a5a70' });
  }
  b.group([-2.45, 0, 1.0], 0, 1, () => {
    b.add(geo.rbox(1.15, 0.8, 2.6, 0.3, 3), 0xe8ecf4, [0, 0.38, 0]);
    b.add(geo.rbox(1.25, 0.08, 2.7, 0.04), 0x9aa4ba, [0, 0.06, 0], 0, 1, 'metal');
    b.add(geo.box(), CYAN, [0.58, 0.5, -0.1], 0, [0.02, 0.05, 2.1], 'glow', 1.8);
    b.add(geo.rbox(0.08, 0.2, 1.4, 0.04), 0x2a3048, [0.56, 0.62, -0.1]);
    b.add(geo.box(), 0x9ff8ff, [0.6, 0.62, -0.1], 0, [0.01, 0.12, 1.25], 'glow', 1.2);
    // compuerta deslizante
    b.add(geo.rbox(0.56, 0.62, 0.06, 0.04), 0x8a96b4, [0.1, 0.33, 1.3], 0, 1, 'metal');
    b.add(geo.box(), CYAN, [0.1, 0.33, 1.335], 0, [0.02, 0.5, 0.01], 'glow', 1.6);
    // cúpula radar + antena
    b.add(geo.hemi(), 0xdfe6f2, [-0.15, 0.78, -0.6], 0, [0.32, 0.3, 0.32]);
    b.add(geo.torus(0.12, 6, 24), MAG, [-0.15, 0.8, -0.6], [Math.PI / 2, 0, 0], 0.32, 'glow', 1.4);
    b.add(geo.cyl(8), 0x8a92a4, [-0.15, 1.5, -0.6], 0, [0.025, 1.1, 0.025]);
    // paneles solares
    b.group([-0.05, 0.85, 0.5], [0, 0, 0.3], 1, () => {
      b.add(geo.rbox(0.6, 0.025, 0.6, 0.01), 0x2a3048, [0, 0, 0]);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) b.add(geo.box(), 0x3c7dff, [-0.21 + i * 0.14, 0.014, -0.21 + j * 0.14], 0, [0.12, 0.006, 0.12], 'glow', 0.55);
    });
  });
  beacons.push([-2.6, 2.08, 0.4]);
  // helipuerto para drones (izquierda delante)
  b.group([-2.4, 0, 3.75], 0, 1, () => {
    b.add(geo.cyl(24), 0x5e6a90, [0, 0.03, 0], 0, [0.65, 0.06, 0.65], 'metal');
    b.add(geo.torus(0.04, 4, 32), 0xf2c83a, [0, 0.065, 0], [Math.PI / 2, 0, 0], [0.55, 0.55, 0.4]);
    for (const [x, z, w, d] of [[-0.15, 0, 0.06, 0.5], [0.15, 0, 0.06, 0.5], [0, 0, 0.3, 0.06]]) b.add(geo.box(), 0xf2f4f8, [x, 0.065, z], 0, [w, 0.01, d]);
    for (let k = 0; k < 8; k++) { const a = k * 0.785; b.add(geo.cyl(8), CYAN, [Math.cos(a) * 0.62, 0.07, Math.sin(a) * 0.62], 0, [0.03, 0.02, 0.03], 'glow', 2); }
  });

  // ---- valla de energía del fondo
  const postsX = [];
  for (let x = -4.6; x <= 13.5; x += 1.5) postsX.push(x);
  for (const x of postsX) {
    const z = -1.0, y = height(x, z);
    b.group([x, y, z], 0, 1, () => {
      b.add(geo.rbox(0.16, 0.72, 0.16, 0.04), 0xdfe4ee, [0, 0.36, 0]);
      b.add(geo.rbox(0.2, 0.06, 0.2, 0.02), 0x8a96b4, [0, 0.72, 0], 0, 1, 'metal');
      b.add(geo.box(), Math.round(x / 1.5) % 2 ? MAG : CYAN, [0, 0.45, 0.08], 0, [0.05, 0.4, 0.01], 'glow', 1.8);
    });
    halo.push({ p: [x, y + 0.78, -1.0], color: '#2aa8c0', size: 0.4, flicker: 0.1, speed: 3 });
  }
  {
    const tex = fieldTexture();
    const mat = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(CYAN).multiplyScalar(0.55), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const w = postsX[postsX.length - 1] - postsX[0];
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.58), mat);
    f.position.set((postsX[0] + postsX[postsX.length - 1]) / 2, height(4, -1) + 0.36, -1.0); f.userData.noOutline = true; f.renderOrder = 2;
    tex.repeat.set(w / 2, 1);
    root.add(f);
    anim.push((dt, t) => { tex.offset.y = -t * 0.25; mat.opacity = 0.8 + Math.sin(t * 7) * 0.1; });
  }
  // terraza: módulos, tubos de energía y contenedores
  for (let x = -5; x < 14; x += 2.2 + R() * 0.8) {
    const z = -2.4 - R() * 0.4, y = height(x, z), w = 0.8 + R() * 0.6;
    b.group([x, y, z], [0, (R() - 0.5) * 0.2, 0], 1, () => {
      b.add(geo.rbox(w, 0.5, 0.6, 0.12), R() < 0.5 ? 0xa8b2cc : 0x8e9abc, [0, 0.25, 0]);
      b.add(geo.box(), R() < 0.6 ? CYAN : MAG, [0, 0.3, 0.305], 0, [w * 0.7, 0.04, 0.01], 'glow', 1.5);
    });
  }
  for (const zz of [-2.0, -2.1]) b.add(geo.cyl(10), zz === -2.0 ? 0x7a86a8 : 0x5e6a90, [4, height(4, zz) + 0.08, zz], [0, 0, Math.PI / 2], [0.05, 22, 0.05], 'metal');
  // torres y antenas
  for (const [x, z, h, r] of [[-3.6, -3.9, 3.2, 0.42], [1.4, -4.3, 4.4, 0.5], [6.2, -4.0, 3.6, 0.38], [10.4, -3.8, 4.0, 0.46], [14, -4.4, 3.0, 0.4]]) beacons.push(tower(b, x, z, h, r, R));
  for (const [x, z] of [[3.6, -2.9], [8.4, -2.8], [12.4, -2.6]]) {
    const y = height(x, z);
    b.group([x, y, z], 0, 1, () => {
      for (const a of [0, 2.1, 4.2]) b.add(geo.cyl(6), 0x9aa4ba, [Math.cos(a) * 0.1, 0.8, Math.sin(a) * 0.1], [Math.sin(a) * 0.06, 0, -Math.cos(a) * 0.06], [0.02, 1.6, 0.02]);
      for (const k of [0.5, 1.0, 1.4]) b.add(geo.torus(0.1, 4, 12), 0x9aa4ba, [0, k, 0], [Math.PI / 2, 0, 0], 0.13 - k * 0.04);
    });
    beacons.push([x, y + 1.65, z]);
  }
  // ciudad futurista lejana (cinemática)
  for (let i = 0; i < 18; i++) {
    const x = -22 + i * 3 + R(), z = -16 - R() * 10, h = 4 + R() * 9, w = 0.8 + R() * 1.2;
    b.add(R() < 0.5 ? geo.cyl(12) : geo.box(), 0x9aa6c8, [x, height(x, z) + h / 2, z], 0, [w, h, w], 'far');
    if (R() < 0.6) b.add(geo.box(), R() < 0.5 ? CYAN : MAG, [x, height(x, z) + h * (0.5 + R() * 0.4), z + w * 0.52], 0, [w * 0.8, 0.12, 0.02], 'glow', 1.4);
  }

  // ---- derecha: compuerta de cuarentena rota (por ahí entran los zombis)
  b.group([10.2, height(10.2, -0.9), -0.9], [0, -0.15, 0], 1, () => {
    for (const px of [-0.55, 0.55]) b.add(geo.rbox(0.2, 1.4, 0.2, 0.05), 0xdfe4ee, [px, 0.7, 0]);
    b.add(geo.rbox(1.4, 0.2, 0.24, 0.05), 0xdfe4ee, [0, 1.45, 0]);
    for (let k = 0; k < 5; k++) b.add(geo.box(), k % 2 ? 0x2a2a34 : 0xf2c83a, [-0.56 + k * 0.28, 1.45, 0.125], 0, [0.28, 0.12, 0.01]);
    b.add(geo.rbox(0.9, 0.5, 0.06, 0.03), 0x8a96b4, [0.15, 0.25, 0.1], [0, 0, 0.5], 1, 'metal'); // hoja caída
    b.add(geo.box(), MAG, [0, 1.2, 0.12], 0, [0.9, 0.04, 0.01], 'glow', 2);
  });
  halo.push({ p: [10.2, height(10.2, -0.9) + 1.2, -0.75], color: '#a0207a', size: 1.0, flicker: 0.4, speed: 11 });
  // franja de peligro (amarilla/negra) en la entrada de los zombis
  for (let k = 0; k < 20; k++) b.add(geo.box(), k % 2 ? 0x2a2a34 : 0xf2c83a, [8.95, 0.008, -0.5 + k * 0.25 + 0.125], [0, 0.5, 0], [0.12, 0.01, 0.28], 'soft');
  // contenedores-cápsula y conos holográficos a la derecha
  for (const [x, z, r] of [[12.4, 1.2, 0.3], [12.7, 3.6, -0.4]]) b.group([x, height(x, z), z], [0, r, 0], 1, () => {
    b.add(geo.rbox(0.7, 0.4, 0.45, 0.14), 0xe8ecf4, [0, 0.2, 0]);
    b.add(geo.box(), MAG, [0, 0.22, 0.226], 0, [0.5, 0.05, 0.01], 'glow', 1.6);
  });

  // ---- primer plano: baranda con luces y cápsulas de suministro
  for (let x = -2.5; x < 12.5; x += 1.2) {
    const z = 5.75, y = height(x, z);
    b.add(geo.rbox(0.08, 0.32, 0.08, 0.02), 0xdfe4ee, [x, y + 0.16, z]);
    b.add(geo.cyl(8), Math.round(x / 1.2) % 2 ? MAG : CYAN, [x, y + 0.34, z], 0, [0.045, 0.03, 0.045], 'glow', 2);
  }
  b.add(geo.cyl(8), 0x9aa4ba, [5, height(5, 5.75) + 0.27, 5.75], [0, 0, Math.PI / 2], [0.025, 15, 0.025], 'metal');
  for (const [x, z, r, c] of [[0.6, 6.05, 0.3, CYAN], [3.6, 6.1, -0.2, MAG], [7.4, 6.0, 0.5, CYAN]]) b.group([x, height(x, z), z], [0, r, 0], 0.75, () => {
    b.add(geo.rbox(0.5, 0.3, 0.32, 0.1), 0xe8ecf4, [0, 0.15, 0]);
    b.add(geo.rbox(0.52, 0.06, 0.34, 0.02), 0x8a96b4, [0, 0.3, 0], 0, 1, 'metal');
    b.add(geo.box(), c, [0, 0.16, 0.162], 0, [0.3, 0.04, 0.01], 'glow', 1.6);
  });
  // charcos de luz del piso (cian/magenta)
  pools.push({ p: [10.2, -0.5], r: 1.1, color: '#5a1a50', flicker: 0.3, speed: 11 });
  for (const x of [-1.5, 2.1, 5.7, 9.3]) pools.push({ p: [x, 5.75], r: 0.6, color: '#164a5a' });

  const baked = bake(b, root, { extra: {} });
  baked.far.receiveShadow = false;
  lightPools(root, anim, pools, height);

  // ---- hologramas giratorios sobre proyectores
  for (const [hx, hz, col, s] of [[3.0, -2.1, CYAN, 0.9], [7.6, -2.2, MAG, 0.8]]) {
    const y = height(hx, hz);
    const base = new THREE.Mesh(geo.cyl(16), toon(0xdfe4ee)); base.scale.set(0.22, 0.12, 0.22); base.position.set(hx, y + 0.06, hz); outline(base); root.add(base);
    const ring = new THREE.Mesh(geo.torus(0.1, 4, 24), glow(col, 2)); ring.rotation.x = Math.PI / 2; ring.scale.setScalar(0.2); ring.position.set(hx, y + 0.13, hz); root.add(ring);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.45 * s, 0.7, 20, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(0.35), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    cone.rotation.x = Math.PI; cone.position.set(hx, y + 0.5, hz); cone.userData.noOutline = true; root.add(cone);
    const tex = holoTexture();
    const pm = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(col).multiplyScalar(1.8), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(0.9 * s, 0.9 * s), pm); plane.position.set(hx, y + 1.25, hz); plane.userData.noOutline = true; root.add(plane);
    anim.push((dt, t) => { plane.rotation.y = t * 1.2; plane.position.y = y + 1.25 + Math.sin(t * 1.8) * 0.05; pm.opacity = (Math.sin(t * 23) > -0.9 ? 0.9 : 0.3); });
  }
  // ---- balizas rojas parpadeantes (una draw call)
  {
    const bm = new THREE.InstancedMesh(geo.sph(10, 8), glow(0xff3a4a, 3), beacons.length);
    beacons.forEach((p, i) => bm.setMatrixAt(i, mat4(p, 0, 0.06)));
    root.add(bm);
    halo.push(...beacons.map((p) => ({ p, color: '#c02030', size: 0.5, flicker: 0.9, speed: 3 })));
  }
  // ---- robot aspiradora con casco (recorre el carril de servicio)
  {
    const bot = new THREE.Group();
    const body = new THREE.Mesh(geo.cyl(20), toon(0xf2f4f8)); body.scale.set(0.2, 0.08, 0.2); body.position.y = 0.06;
    const top = new THREE.Mesh(geo.cyl(20), toon(0x5e6a90)); top.scale.set(0.16, 0.02, 0.16); top.position.y = 0.11;
    const helm = new THREE.Mesh(geo.hemi(), toon(0x5f6e34)); helm.scale.set(0.12, 0.09, 0.12); helm.position.y = 0.12;
    const eye = new THREE.Mesh(geo.box(), glow(CYAN, 2.5)); eye.scale.set(0.1, 0.02, 0.01); eye.position.set(0, 0.07, 0.2);
    bot.add(body, top, helm, eye); outline(bot); root.add(bot);
    bot.traverse((o) => { if (o.isMesh && !o.userData.isOutlineMesh) o.castShadow = true; });
    anim.push((dt, t) => {
      const k = (t * 0.06) % 1, ping = k < 0.5 ? k * 2 : 2 - k * 2, x = -1.6 + ping * 12.8;
      bot.position.set(x, height(x, 5.15), 5.15 + Math.sin(t * 2.3) * 0.05);
      bot.rotation.y = (k < 0.5 ? Math.PI / 2 : -Math.PI / 2) + Math.sin(t * 9) * 0.1;
    });
  }
  // bandera
  {
    const f = makeFlag(flagTexture(), 0.42, 0.28); f.mesh.position.set(-2.6, 1.85, 0.4); f.mesh.rotation.y = -0.5; root.add(f.mesh);
    anim.push((dt, t) => f.upd(t, 0.8, 5));
  }
  halos(root, anim, halo);
  skyDome(root, 'gvz_sky_fut', [[0, '#1a1f5a'], [0.3, '#3a3f8a'], [0.45, '#7a6ac0'], [0.5, '#d89ad8'], [0.53, '#6070a8'], [1, '#3a4068']]);
  return finish(root, anim, uTime, new THREE.Fog(0x7080b8, 14, 42));
}

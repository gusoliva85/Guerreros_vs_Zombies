// Kit compartido de los escenarios por mundo (temas). Mantiene el contrato de campo.js:
// grilla 9×5 (x 0..8, z 0..4, y=0), base del jugador a la izquierda (mini-tanques en x≈-0.95),
// entrada de zombis a la derecha (x≥9.5). Todo lo estático se hornea con Baker (pocas draw calls).
import * as THREE from 'three';
import { toon, glow, outline, camoTexture, paintedTexture } from '../../../core/toon.js';
import { Baker, instanced, instancedOutline, windify, rng, fbm, smooth, mat4 } from '../lib.js';
import { burlapTexture, woodTexture, radialTexture } from '../texturas.js';
import { geo, sandbagGeometry } from '../props.js';

export { THREE, toon, glow, outline, camoTexture, paintedTexture, Baker, instanced, instancedOutline, windify, rng, fbm, smooth, mat4, geo };
export const C = (h) => new THREE.Color(h);

/** Distancia (en XZ) al borde del tablero; 0 dentro. */
export function boardDist(x, z, m = 0.62) {
  const dx = Math.max(-m - x, 0, x - 8 - m), dz = Math.max(-m - z, 0, z - 4 - m);
  return Math.hypot(dx, dz);
}

// ---------------------------------------------------------------- terreno
/**
 * Terreno con color por vértice. height(x,z) y color(x,z,outColor).
 * Cubre x -31..39, z -33..17 (la cámara de juego ve x -4..12, z -4.5..8).
 */
export function terrain(root, height, color, { map = null, W = 70, D = 50, cx = 4, cz = -8, res = 3, uvScale = 1.6, matOpts = {} } = {}) {
  const g = new THREE.PlaneGeometry(W, D, Math.round(W * res), Math.round(D * res));
  g.rotateX(-Math.PI / 2);
  g.translate(cx, 0, cz);
  const p = g.attributes.position, uv = g.attributes.uv;
  const col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, height(x, z));
    color(x, z, c);
    // oclusión que enmarca el tablero
    const d = boardDist(x, z, 0.58);
    c.multiplyScalar(0.74 + 0.26 * smooth(0.0, 0.45, d));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    uv.setXY(i, x / uvScale, -z / uvScale);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = toon(0xffffff, { map, rimStrength: 0, ...matOpts });
  m.vertexColors = true;
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true;
  mesh.name = 'terreno';
  root.add(mesh);
  return mesh;
}

/** Textura de detalle repetible (gris claro que multiplica al color del terreno). */
export function detailTexture(key, paint) {
  return paintedTexture(key, 512, (g, S) => {
    g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, S, S);
    const R = rng(key.length * 7 + 3);
    // manchas suaves con envoltura
    for (let i = 0; i < 36; i++) {
      const x = R() * S, y = R() * S, r = 20 + R() * 50;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      const light = R() < 0.5;
      gr.addColorStop(0, light ? 'rgba(255,255,255,0.3)' : 'rgba(150,150,150,0.2)'); gr.addColorStop(1, light ? 'rgba(255,255,255,0)' : 'rgba(150,150,150,0)');
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.save(); g.translate(ox, oy); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
    }
    paint(g, S, R);
  }, { repeat: true });
}

// ---------------------------------------------------------------- tablero
/**
 * Tablero 9×5 de casillas independientes (UNA malla, UNA draw call). Las casillas se pintan en un
 * atlas ≤512 px de n×n variantes: paint(g, S, variante, R) dibuja una casilla en [0,S]².
 * variant(c, r) → índice de variante; tint(c, r, color) → multiplicador por casilla (variación/mojado).
 * rotate: rota aleatoriamente las casillas 0/90/180/270° para romper la repetición.
 */
export function tileBoard(root, { key, variants = 4, paint, variant, tint, rotate = true, matOpts = {} }) {
  const n = Math.ceil(Math.sqrt(variants)), S = 512, cell = Math.floor(S / n);
  const tex = paintedTexture(key, S, (g) => {
    for (let v = 0; v < variants; v++) {
      const ox = (v % n) * cell, oy = Math.floor(v / n) * cell;
      g.save(); g.translate(ox, oy); g.beginPath(); g.rect(0, 0, cell, cell); g.clip();
      paint(g, cell, v, rng(31 + v * 17));
      g.restore();
    }
  });
  tex.generateMipmaps = true;
  const pos = [], nor = [], uvs = [], cols = [], idx = [];
  const R = rng(5), c = new THREE.Color();
  const pad = 2 / S;
  for (let col = 0; col < 9; col++) for (let row = 0; row < 5; row++) {
    const v = variant(col, row);
    const u0 = (v % n) * cell / S + pad, u1 = ((v % n) + 1) * cell / S - pad;
    const v1 = 1 - Math.floor(v / n) * cell / S - pad, v0 = 1 - (Math.floor(v / n) + 1) * cell / S + pad;
    // esquinas (x,z): NO, NE, SE, SO  → uv con rotación
    const corners = [[col - 0.5, row - 0.5], [col + 0.5, row - 0.5], [col + 0.5, row + 0.5], [col - 0.5, row + 0.5]];
    const uvc = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]];
    const rot = rotate ? Math.floor(R() * 4) : 0;
    c.setRGB(1, 1, 1); if (tint) tint(col, row, c);
    const base = pos.length / 3;
    for (let k = 0; k < 4; k++) {
      pos.push(corners[k][0], 0.002, corners[k][1]);
      nor.push(0, 1, 0);
      uvs.push(...uvc[(k + rot) % 4]);
      cols.push(c.r, c.g, c.b);
    }
    idx.push(base, base + 3, base + 1, base + 1, base + 3, base + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.setIndex(idx);
  const m = toon(0xffffff, { map: tex, rimStrength: 0, ...matOpts });
  m.vertexColors = true;
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true;
  mesh.name = 'tablero';
  root.add(mesh);
  return mesh;
}

/** Losa bajo el tablero (canto visible). */
export function boardSlab(b, side = 0x6e5232, lip = 0x4f8a2c) {
  b.add(geo.rbox(9.14, 0.2, 5.14, 0.05, 2), side, [4, -0.1, 2]);
  b.add(geo.rbox(9.24, 0.06, 5.24, 0.03, 2), lip, [4, -0.07, 2]);
}

/** Ruido de pintura útil para casillas: manchas radiales. */
export function blot(g, x, y, r, col) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/,\s*[\d.]+\)$/, ',0)'));
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
}
/** Biselado de casilla: borde claro arriba-izq y oscuro abajo-der + línea de junta. */
export function bevel(g, S, k = 1, join = 'rgba(20,15,10,0.35)') {
  const w = S * 0.035;
  g.fillStyle = `rgba(255,255,255,${0.16 * k})`; g.fillRect(0, 0, S, w); g.fillRect(0, 0, w, S);
  g.fillStyle = `rgba(0,0,0,${0.16 * k})`; g.fillRect(0, S - w, S, w); g.fillRect(S - w, 0, w, S);
  g.strokeStyle = join; g.lineWidth = S * 0.012; g.strokeRect(0, 0, S, S);
}

// ---------------------------------------------------------------- cielo
export function skyDome(root, key, stops) {
  const tex = paintedTexture(key, 256, (g, S) => {
    const gr = g.createLinearGradient(0, 0, 0, S);
    for (const [k, c] of stops) gr.addColorStop(k, c);
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(190, 32, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.position.set(4, -8, -10); sky.renderOrder = -10; sky.userData.noOutline = true;
  root.add(sky);
  return sky;
}

// ---------------------------------------------------------------- materiales horneados
/** Hornea el Baker con los materiales estándar (+extra) y aplica contornos/sombras. */
export function bake(b, root, { camo = ['#aaa383', '#8c8a64', '#bdb795', '#76764e'], extra = {}, outlined = ['plain', 'wood', 'camo', 'metal'] } = {}) {
  const mats = {
    plain: toon(0xffffff),
    wood: toon(0xffffff, { map: woodTexture() }),
    camo: toon(0xffffff, { map: camoTexture(camo, 4) }),
    metal: toon(0xffffff, { rim: 0xffffff, rimStrength: 0.45 }),
    glow: glow(0xffffff, 1),
    far: toon(0xffffff, { rimStrength: 0.05 }),
    thin: toon(0xffffff, { rimStrength: 0.2 }),
    soft: toon(0xffffff, { rimStrength: 0 }),
    ...extra,
  };
  const baked = b.build(mats, root);
  for (const k of outlined) if (baked[k]) { outline(baked[k]); baked[k].castShadow = true; baked[k].receiveShadow = true; }
  if (baked.thin) baked.thin.castShadow = true;
  if (baked.soft) baked.soft.receiveShadow = true;
  return baked;
}

/** InstancedMesh con contorno y sombras. */
export function inst(root, g, mat, mats, cols, { line = 0.01, cast = true, receive = true } = {}) {
  if (!mats.length) return null;
  const m = instanced(g, mat, mats, cols);
  m.castShadow = cast; m.receiveShadow = receive;
  if (line) instancedOutline(m, line);
  root.add(m);
  return m;
}

/** Sacos terreros instanciados (una draw call + contorno). */
export function bagsMesh(root, bags, palette = ['#d6c08e', '#c8b07c', '#ddcb9e', '#bba06e']) {
  const R = rng(4);
  return inst(root, sandbagGeometry(), toon(0xffffff, { map: burlapTexture() }), bags, bags.map(() => palette[Math.floor(R() * palette.length)]), { line: 0.011 });
}

// ---------------------------------------------------------------- hierba / matas con viento
let _tuft = null;
export function tuftGeometry() {
  if (_tuft) return _tuft;
  const R = rng(2), pos = [];
  for (let i = 0; i < 9; i++) {
    const g = new THREE.ConeGeometry(0.014, 0.22 + R() * 0.14, 3);
    g.translate(0, 0.11, 0); g.rotateZ((R() - 0.5) * 0.7); g.rotateY(R() * 6.28);
    g.translate((R() - 0.5) * 0.08, 0, (R() - 0.5) * 0.08);
    pos.push(...g.toNonIndexed().attributes.position.array);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const cc = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i += 3) { const k = 0.4 + 0.55 * Math.min(1, Math.max(0, pos[i + 1] / 0.3)); cc[i] = cc[i + 1] = cc[i + 2] = k; }
  out.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
  out.computeVertexNormals();
  return (_tuft = out);
}
/** list: [[x,y,z,s,color], ...] */
export function tufts(root, uTime, list, { rim = 0xf4ffb0, key = 'wind', amount = 1.6 } = {}) {
  if (!list.length) return null;
  const mat = windify(toon(0xffffff, { side: THREE.DoubleSide, rim, rimStrength: 0.12 }), uTime, { amount, key });
  mat.vertexColors = true;
  const R = rng(17);
  const m = instanced(tuftGeometry(), mat, list.map(([x, y, z, s]) => mat4([x, y, z], [0, R() * 6.28, 0], [s, s * (0.8 + R() * 0.5), s])), list.map((l) => l[4]), { decorativo: true });
  m.receiveShadow = true;
  root.add(m);
  return m;
}

// ---------------------------------------------------------------- halos de luz (una draw call)
/**
 * Puntos aditivos con tamaño por punto (en unidades de mundo) y parpadeo opcional.
 * list: [{ p:[x,y,z], color, size, flicker=0, speed=8 }]
 */
export function halos(root, anim, list) {
  if (!list.length) return null;
  const n = list.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), siz = new Float32Array(n), fl = new Float32Array(n * 2);
  list.forEach((h, i) => {
    pos.set(h.p, i * 3);
    const c = new THREE.Color(h.color); col.set([c.r, c.g, c.b], i * 3);
    siz[i] = h.size; fl[i * 2] = h.flicker || 0; fl[i * 2 + 1] = h.speed || 8;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('size', new THREE.BufferAttribute(siz, 1));
  g.setAttribute('fl', new THREE.BufferAttribute(fl, 2));
  const uni = { uTime: { value: 0 }, uScale: { value: 500 }, map: { value: radialTexture() }, uGain: { value: 1 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `attribute float size; attribute vec2 fl; attribute vec3 color; uniform float uTime; uniform float uScale; varying vec3 vC; varying float vA;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv;
        float f = 1.0 - fl.x * (0.5 + 0.5 * sin(uTime * fl.y + position.x * 3.1 + position.z * 1.7)) * (0.7 + 0.3 * sin(uTime * fl.y * 2.3 + position.y * 5.0));
        gl_PointSize = size * uScale / -mv.z * (0.85 + 0.15 * f); vC = color; vA = f; }`,
    fragmentShader: `uniform sampler2D map; uniform float uGain; varying vec3 vC; varying float vA;
      void main(){ float a = texture2D(map, gl_PointCoord).a; gl_FragColor = vec4(vC * a * vA * uGain, 1.0); }`,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false; pts.renderOrder = 5; pts.userData.noOutline = true;
  pts.onBeforeRender = (r, s, cam) => {
    const h = r.getDrawingBufferSize(_v2).y;
    uni.uScale.value = h / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov || 30) / 2));
  };
  root.add(pts);
  anim.push((dt, t) => { uni.uTime.value = t; });
  return pts;
}
const _v2 = new THREE.Vector2();

// ---------------------------------------------------------------- humo instanciado
/** srcs: [{p, n, life, rise, size, col, drift}] */
export function smoke(root, anim, srcs, { rim = 0xffffff, rimStrength = 0.3, emissive = 0x000000 } = {}) {
  const puffs = [];
  for (const s of srcs) for (let i = 0; i < s.n; i++) puffs.push({ s, ph: i / s.n });
  const mat = toon(0xffffff, { rim, rimStrength, emissive });
  const sm = new THREE.InstancedMesh(geo.sph(12, 8), mat, puffs.length);
  puffs.forEach((p, i) => sm.setColorAt(i, new THREE.Color(p.s.col)));
  sm.frustumCulled = false;
  root.add(sm);
  const M = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  anim.push((dt, t) => {
    puffs.forEach((p, i) => {
      const s = p.s, k = ((t / s.life) + p.ph) % 1;
      V.set(s.p[0] + k * s.drift + Math.sin(k * 7 + i * 1.7) * s.size * 0.9 * k, s.p[1] + k * s.rise, s.p[2] - k * s.drift * 0.3 + Math.cos(k * 5 + i * 2.3) * s.size * 0.6 * k);
      const sc = s.size * (0.5 + k * 1.2) * (k < 0.12 ? k / 0.12 : 1) * (k > 0.6 ? Math.max(0.001, (1 - k) / 0.4) : 1) * (0.85 + ((i * 37) % 10) * 0.03);
      S.set(sc, sc * 0.9, sc);
      sm.setMatrixAt(i, M.compose(V, Q, S));
    });
    sm.instanceMatrix.needsUpdate = true;
  });
  return sm;
}

// ---------------------------------------------------------------- banderas / telas
export function makeFlag(tex, w, h, segX = 12, segY = 5) {
  const g = new THREE.PlaneGeometry(w, h, segX, segY);
  g.translate(w / 2, 0, 0);
  const base = g.attributes.position.array.slice();
  const m = new THREE.Mesh(g, toon(0xffffff, { map: tex, side: THREE.DoubleSide, rimStrength: 0.1 }));
  m.castShadow = true;
  m.userData.noOutline = true;
  const upd = (t, amp = 1, speed = 6) => {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1], k = x / w;
      p.setZ(i, Math.sin(x * 7 - t * speed + y * 2) * 0.06 * amp * k + Math.sin(x * 3.1 - t * speed * 0.6) * 0.03 * k);
      p.setY(i, y - k * k * 0.05 * amp);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
  };
  return { mesh: m, upd };
}

/** Cartel con textura pintada (cara sin contorno) sobre un tablero con contorno. */
export function signBoard(root, tex, w, h, pos, rot = [0, 0, 0], frame = 0x8a6a42) {
  const sg = new THREE.Mesh(geo.rbox(w + 0.04, h + 0.04, 0.05, 0.015), toon(frame));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), toon(0xffffff, { map: tex, rimStrength: 0.05 }));
  face.position.z = 0.027; face.userData.noOutline = true;
  sg.add(face); sg.position.set(...pos); sg.rotation.set(...rot);
  sg.castShadow = true;
  outline(sg); root.add(sg);
  return sg;
}

/** Texto en canvas centrado con contorno (para carteles). */
export function lettering(g, text, x, y, size, fill, stroke = null, lw = 0) {
  g.font = `900 ${size}px "Arial Black", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.lineJoin = 'round'; g.strokeText(text, x, y); }
  g.fillStyle = fill; g.fillText(text, x, y);
}

// ---------------------------------------------------------------- base del jugador
/** Rampas de los mini-tanques (x = -0.95, una por fila). */
export function tankPads(b, col = 0x8f6e44, dark = 0x6b4f30) {
  for (let r = 0; r < 5; r++) {
    b.group([-0.98, 0, r], 0, 1, () => {
      b.add(geo.sph(20, 8), col, [0.02, -0.03, 0], 0, [0.52, 0.06, 0.38], 'soft');
      for (const zz of [-0.17, 0.17]) for (let k = 0; k < 6; k++) b.add(geo.box(), dark, [-0.34 + k * 0.13, 0.018, zz], 0, [0.07, 0.012, 0.1], 'soft');
    });
  }
}

/**
 * Búnker de mando (x≈-2.45, z -0.25..2.25). pal: { body:'camo'|color, trim, door, doorIn, light }
 * Devuelve la posición de la punta de la antena para la luz intermitente.
 */
export function bunker(b, pal = {}) {
  const P = { body: 'camo', trim: 0x8e8a70, door: 0x52602f, doorIn: 0x667a3a, light: 0xffc86a, hatch: 0x6d7a45, ...pal };
  b.group([-2.45, 0, 1.0], 0, 1, () => {
    if (P.body === 'camo') b.add(geo.rbox(1.1, 0.78, 2.5, 0.22, 3), 0xffffff, [0, 0.36, 0], 0, 1, 'camo');
    else b.add(geo.rbox(1.1, 0.78, 2.5, 0.22, 3), P.body, [0, 0.36, 0]);
    b.add(geo.rbox(1.28, 0.14, 2.7, 0.06, 2), P.trim, [0, 0.8, 0]);
    b.add(geo.rbox(0.08, 0.16, 1.5, 0.04), 0x2a2522, [0.55, 0.52, -0.1]);
    b.add(geo.box(), P.light, [0.54, 0.5, -0.1], 0, [0.03, 0.06, 1.3], 'glow', 1.6);
    b.add(geo.rbox(0.12, 0.05, 1.7, 0.02), new THREE.Color(P.trim).multiplyScalar(0.85), [0.6, 0.42, -0.1]);
    b.add(geo.rbox(0.56, 0.66, 0.08, 0.03), P.door, [0.1, 0.33, 1.25]);
    b.add(geo.rbox(0.46, 0.56, 0.05, 0.03), P.doorIn, [0.1, 0.32, 1.28]);
    b.add(geo.sph(10, 8), 0xd8b040, [0.28, 0.32, 1.32], 0, 0.035);
    b.add(geo.rbox(0.62, 0.06, 0.22, 0.02), new THREE.Color(P.trim).multiplyScalar(1.1), [0.1, 0.03, 1.38]);
    // antena
    b.add(geo.cyl(8), 0x55585e, [-0.35, 1.6, -0.6], 0, [0.025, 1.6, 0.025]);
    b.add(geo.cyl(8), 0x6a6e75, [-0.35, 0.95, -0.6], 0, [0.07, 0.15, 0.07]);
    for (const y of [1.35, 1.75, 2.1]) b.add(geo.box(), 0x55585e, [-0.35, y, -0.6], 0, [0.3 - (y - 1.3) * 0.15, 0.02, 0.02]);
    // escotilla
    b.add(geo.cyl(18), P.hatch, [-0.1, 0.9, 0.55], 0, [0.2, 0.06, 0.2]);
    b.add(geo.torus(0.25, 6, 16), 0x55585e, [-0.1, 0.94, 0.55], [Math.PI / 2, 0, 0], 0.17);
  });
  return [-2.8, 2.42, 0.4];
}

/** Cierra el escenario: niebla + función update (contrato de buildField). */
export function finish(root, anim, uTime, fog) {
  if (fog) root.userData.fog = fog;
  return {
    root,
    update(dt, t) {
      uTime.value = t;
      const sc = root.parent;
      if (fog && sc && sc.isScene && !sc.fog) sc.fog = fog;
      for (const f of anim) f(dt, t);
    },
  };
}

/** Rueda de vehículo (neumático + llanta). */
export function wheel(b, p, r = 0.13, w = 0.08, rim = 0x9a9ea6, rot = [Math.PI / 2, 0, 0]) {
  b.group(p, rot, 1, () => {
    b.add(geo.cyl(14), 0x2a2a2e, [0, 0, 0], 0, [r, w, r]);
    b.add(geo.cyl(10), rim, [0, 0.005, 0], 0, [r * 0.55, w * 1.04, r * 0.55]);
  });
}

/** Escombro: lista de matrices de piedras alrededor de un punto. */
export function rubbleAt(out, cols, x, y, z, rad, n, R, palette, s0 = 0.05, s1 = 0.12) {
  for (let i = 0; i < n; i++) {
    const a = R() * 6.28, d = Math.sqrt(R()) * rad, s = s0 + R() * (s1 - s0);
    const h = (1 - d / rad) * rad * 0.35;
    out.push(mat4([x + Math.cos(a) * d, y + h * R() + s * 0.3, z + Math.sin(a) * d * 0.8], [R() * 3, R() * 3, R() * 3], [s, s * (0.6 + R() * 0.5), s]));
    cols.push(palette[Math.floor(R() * palette.length)]);
  }
}

/**
 * Charcos de luz falsos sobre el suelo (quads aditivos fusionados: UNA draw call).
 * list: [{ p:[x,z], r, color, y=height, flicker=0 }]. Parpadeo por shader.
 */
export function lightPools(root, anim, list, heightFn = () => 0) {
  if (!list.length) return null;
  const pos = [], uv = [], col = [], fl = [], idx = [];
  const seg = 6; // malla que sigue el terreno
  for (const L of list) {
    const c = new THREE.Color(L.color), base = pos.length / 3;
    for (let j = 0; j <= seg; j++) for (let i = 0; i <= seg; i++) {
      const u = i / seg, v = j / seg, x = L.p[0] + (u - 0.5) * 2 * L.r, z = L.p[1] + (v - 0.5) * 2 * L.r * (L.squash || 1);
      pos.push(x, (L.y ?? Math.max(heightFn(x, z), 0.002)) + 0.012, z); uv.push(u, v); col.push(c.r, c.g, c.b); fl.push(L.flicker || 0, L.speed || 7);
    }
    for (let j = 0; j < seg; j++) for (let i = 0; i < seg; i++) {
      const a = base + j * (seg + 1) + i;
      idx.push(a, a + seg + 1, a + 1, a + 1, a + seg + 1, a + seg + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('fl', new THREE.Float32BufferAttribute(fl, 2));
  g.setIndex(idx);
  const uni = { uTime: { value: 0 }, map: { value: radialTexture() } };
  const mat = new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: `attribute vec3 color; attribute vec2 fl; uniform float uTime; varying vec3 vC; varying vec2 vUv;
      void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0);
        float f = 1.0 - fl.x * (0.5 + 0.5 * sin(uTime * fl.y + w.x * 2.7 + w.z * 1.3)) * (0.6 + 0.4 * sin(uTime * fl.y * 2.1 + w.x));
        vC = color * f; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D map; varying vec3 vC; varying vec2 vUv;
      void main(){ float a = texture2D(map, vUv).a; gl_FragColor = vec4(vC * a * 1.7, 1.0); }`,
  });
  const m = new THREE.Mesh(g, mat);
  m.renderOrder = 1; m.userData.noOutline = true; m.frustumCulled = false;
  root.add(m);
  anim.push((dt, t) => { uni.uTime.value = t; });
  return m;
}

/** Llamas instanciadas (antorchas, fogatas): list [{p, s}] — UNA draw call, parpadeo por instancia. */
export function flames(root, anim, list, color = 0xff8a2a) {
  if (!list.length) return null;
  const g = new THREE.ConeGeometry(1, 1, 10); g.translate(0, 0.5, 0);
  const outer = new THREE.InstancedMesh(g, glow(color, 2.4, { transparent: true, opacity: 0.92 }), list.length);
  const inner = new THREE.InstancedMesh(g, glow(0xffe27a, 3), list.length);
  outer.frustumCulled = inner.frustumCulled = false;
  root.add(outer, inner);
  const M = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler();
  anim.push((dt, t) => {
    list.forEach((f, i) => {
      const k = 1 + Math.sin(t * 13 + i * 2.1) * 0.12 + Math.sin(t * 7.3 + i) * 0.1;
      E.set(Math.sin(t * 5 + i) * 0.12, 0, Math.sin(t * 6.1 + i * 1.7) * 0.15); Q.setFromEuler(E);
      V.set(...f.p); S.set(f.s * 0.5, f.s * 1.3 * k, f.s * 0.5); outer.setMatrixAt(i, M.compose(V, Q, S));
      S.set(f.s * 0.28, f.s * 0.75 * k, f.s * 0.28); inner.setMatrixAt(i, M.compose(V, Q, S));
    });
    outer.instanceMatrix.needsUpdate = inner.instanceMatrix.needsUpdate = true;
  });
  return outer;
}

/** Árbol seco retorcido (horneado). */
export function deadTree(b, x, y, z, s, R, col = 0x4a3a32, bucket = 'plain') {
  b.group([x, y, z], [0, R() * 6.28, (R() - 0.5) * 0.15], s, () => {
    b.add(geo.cone(7), col, [0, 0.55, 0], 0, [0.09, 1.1, 0.09], bucket);
    const branch = (px, py, pz, a, tilt, len, w, depth) => {
      const dx = Math.sin(tilt) * Math.cos(a), dz = Math.sin(tilt) * Math.sin(a), dy = Math.cos(tilt);
      b.add(geo.cone(5), col, [px + dx * len / 2, py + dy * len / 2, pz + dz * len / 2], [Math.atan2(dz, dy) * 1, 0, -Math.atan2(dx, dy)], [w, len, w], bucket);
      if (depth > 0) for (let k = 0; k < 2; k++) branch(px + dx * len * 0.8, py + dy * len * 0.8, pz + dz * len * 0.8, a + (R() - 0.5) * 2, tilt + (R() - 0.3) * 0.6, len * 0.6, w * 0.6, depth - 1);
    };
    for (let k = 0; k < 3; k++) branch(0, 0.5 + k * 0.18, 0, R() * 6.28, 0.6 + R() * 0.5, 0.45, 0.04, 1);
  });
}

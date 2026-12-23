// Librería de estilo caricatura: materiales toon, contornos (inverted hull), flash de impacto,
// tintes de estado y texturas procedurales. TODOS los modelos deben construirse con esto
// para que el juego tenga una estética coherente.
import * as THREE from 'three';

// ---------- Rampa de sombreado ----------
let _ramp = null;
/** Textura de rampa de 4 tonos con transición suave (aspecto cel-shading HD, no "plano"). */
export function toonRamp() {
  if (_ramp) return _ramp;
  const w = 256;
  const c = document.createElement('canvas');
  c.width = w; c.height = 1;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0.0, '#5a5a6a');
  grad.addColorStop(0.30, '#7c7c8c');
  grad.addColorStop(0.36, '#b4b4bc');
  grad.addColorStop(0.62, '#c8c8cc');
  grad.addColorStop(0.68, '#f2f2f2');
  grad.addColorStop(0.93, '#ffffff');
  grad.addColorStop(1.0, '#ffffff');
  g.fillStyle = grad; g.fillRect(0, 0, w, 1);
  _ramp = new THREE.CanvasTexture(c);
  _ramp.colorSpace = THREE.NoColorSpace;
  _ramp.minFilter = _ramp.magFilter = THREE.LinearFilter;
  _ramp.generateMipmaps = false;
  return _ramp;
}

// Material.clone() copia userData por JSON: los THREE.Color quedan como {r,g,b} planos. Se rehacen acá.
export function repararUniforms(m) {
  const u = m.userData || {};
  for (const k of ['rim', 'tint']) if (u[k] && u[k].value && !u[k].value.isColor) { const v = u[k].value; u[k].value = new THREE.Color(v.r, v.g, v.b); }
  return u;
}

// ---------- Rim light (brillo de borde) inyectado en MeshToonMaterial ----------
function addRim(mat, rimColor, rimStrength) {
  mat.userData.rim = { value: new THREE.Color(rimColor) };
  mat.userData.rimStrength = { value: rimStrength };
  mat.userData.flash = { value: 0 };
  mat.userData.tint = { value: new THREE.Color(1, 1, 1) };
  mat.userData.tintAmt = { value: 0 };
  // `function` (no flecha): three la llama como método del material, así un clon usa SUS uniforms y no los del original.
  mat.onBeforeCompile = function (shader) {
    const u = repararUniforms(this);
    shader.uniforms.uRim = u.rim;
    shader.uniforms.uRimStrength = u.rimStrength;
    shader.uniforms.uFlash = u.flash;
    shader.uniforms.uTint = u.tint;
    shader.uniforms.uTintAmt = u.tintAmt;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform vec3 uRim; uniform float uRimStrength; uniform float uFlash; uniform vec3 uTint; uniform float uTintAmt;`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
{
  vec3 vd = normalize(vViewPosition);
  float rim = 1.0 - clamp(dot(normalize(vNormal), vd), 0.0, 1.0);
  rim = smoothstep(0.62, 0.82, rim);
  gl_FragColor.rgb += uRim * rim * uRimStrength;
  gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * uTint + uTint * 0.12, uTintAmt);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0), uFlash);
}`);
  };
  mat.customProgramCacheKey = () => 'toonRim';
  return mat;
}

/**
 * Material toon estándar.
 * @param {number|string} color
 * @param {object} [o] { map, emissive, emissiveIntensity, rim (color), rimStrength, transparent, opacity, side }
 */
export function toon(color, o = {}) {
  const mat = new THREE.MeshToonMaterial({
    color,
    gradientMap: toonRamp(),
    map: o.map || null,
    emissive: o.emissive ?? 0x000000,
    emissiveIntensity: o.emissiveIntensity ?? 1,
    transparent: !!o.transparent,
    opacity: o.opacity ?? 1,
    side: o.side ?? THREE.FrontSide,
  });
  return addRim(mat, o.rim ?? 0xfff2d8, o.rimStrength ?? 0.28);
}

/** Material que brilla (fogonazos, ojos, LEDs, hielo). No recibe sombras; alimenta el bloom. */
export function glow(color, intensity = 2.5, o = {}) {
  const c = new THREE.Color(color).multiplyScalar(intensity);
  const mat = new THREE.MeshBasicMaterial({ color: c, transparent: !!o.transparent, opacity: o.opacity ?? 1, toneMapped: false, depthWrite: o.depthWrite ?? true, blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending });
  mat.userData.noFlash = true;
  return mat;
}

// ---------- Contorno (inverted hull) ----------
const _outlineMats = new Map();
export function outlineMaterial(thickness, color) {
  const key = thickness + '_' + color;
  if (_outlineMats.has(key)) return _outlineMats.get(key);
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
       vec4 _wp = modelViewMatrix * vec4(position, 1.0);
       float _dist = max(1.0, -_wp.z * 0.12);
       transformed += normalize(normal) * ${thickness.toFixed(4)} * _dist;`);
  };
  m.customProgramCacheKey = () => 'outline' + key;
  m.userData.isOutline = true; m.userData.grosor = thickness;
  _outlineMats.set(key, m);
  return m;
}

/**
 * Añade contorno negro caricaturesco a todas las mallas de `root`
 * (salvo las marcadas con mesh.userData.noOutline = true o materiales glow).
 * Llamar UNA vez al final de construir el modelo.
 */
export function outline(root, thickness = 0.012, color = 0x1a1220) {
  const meshes = [];
  root.traverse((o) => {
    if (o.isMesh && !o.userData.noOutline && !o.userData.isOutlineMesh && !(o.material && o.material.userData && o.material.userData.noFlash)) meshes.push(o);
  });
  for (const m of meshes) {
    const hull = new THREE.Mesh(m.geometry, outlineMaterial(m.userData.outlineThickness ?? thickness, color));
    hull.userData.isOutlineMesh = true;
    hull.castShadow = false; hull.receiveShadow = false;
    hull.raycast = () => {};
    m.add(hull);
  }
  return root;
}

/** Activa sombras en todo el modelo. */
export function shadows(root, cast = true, receive = true) {
  root.traverse((o) => {
    if (o.isMesh && !o.userData.isOutlineMesh) { o.castShadow = cast; o.receiveShadow = receive; }
  });
  return root;
}

/** Recolecta los materiales toon de un modelo (para flash/tinte por instancia). */
export function collectMaterials(root) {
  const set = new Set();
  root.traverse((o) => {
    if (o.isMesh && !o.userData.isOutlineMesh) {
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) if (m && m.userData && m.userData.flash) set.add(m);
    }
  });
  return [...set];
}

/** Flash blanco de impacto (0..1). */
export function setFlash(mats, v) { for (const m of mats) m.userData.flash.value = v; }

/** Tinte de estado (p.ej. congelado azul). amt 0..1 */
export function setTint(mats, color, amt) {
  for (const m of mats) { repararUniforms(m); m.userData.tint.value.set(color); m.userData.tintAmt.value = amt; }
}

// ---------- Helpers de geometría redondeada (aspecto "juguete" caricatura) ----------
export function roundedBox(w, h, d, r = 0.05, seg = 3) {
  // Caja con bordes redondeados (sin dependencias externas).
  const g = new THREE.BoxGeometry(w, h, d, seg * 2, seg * 2, seg * 2);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  const hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const c = new THREE.Vector3(
      THREE.MathUtils.clamp(v.x, -hw, hw),
      THREE.MathUtils.clamp(v.y, -hh, hh),
      THREE.MathUtils.clamp(v.z, -hd, hd));
    const n = v.clone().sub(c);
    if (n.lengthSq() > 0) n.normalize().multiplyScalar(r);
    p.setXYZ(i, c.x + n.x, c.y + n.y, c.z + n.z);
  }
  g.computeVertexNormals();
  return g;
}

export function capsule(radius, length, cap = 8, radial = 16) {
  return new THREE.CapsuleGeometry(radius, length, cap, radial);
}

// ---------- Texturas procedurales ----------
const _texCache = new Map();
/** Textura de camuflaje caricaturesco. colors: array de 3-4 colores css. */
export function camoTexture(colors = ['#6b7a3a', '#4f5c2a', '#8a8d4f', '#3b3f22'], seed = 1, size = 256) {
  size = tamTex(size);
  const key = 'camo' + colors.join() + seed + size;
  if (_texCache.has(key)) return _texCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = colors[0]; g.fillRect(0, 0, size, size);
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let k = 1; k < colors.length; k++) {
    g.fillStyle = colors[k];
    for (let i = 0; i < 14; i++) {
      const x = rnd() * size, y = rnd() * size, r = size * (0.06 + rnd() * 0.1);
      for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
        g.beginPath();
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
          const rr = r * (0.6 + rnd() * 0.6);
          g.lineTo(x + ox + Math.cos(a) * rr * 1.4, y + oy + Math.sin(a) * rr);
        }
        g.closePath(); g.fill();
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = ANISO;
  _texCache.set(key, t);
  return t;
}

/** Textura genérica pintada con una función (ctx, size) => void. Cacheada por key. */
// En celulares las texturas pintadas se hacen más chicas (menos memoria de video). En PC, escala 1.
let TEX_ESCALA = 1, ANISO = 8;
/** Escala de las texturas procedurales creadas desde ahora (1 = original). */
// Filtrado anisotrópico 4× en celular: el piso inclinado no se ve borroneado.
export function setEscalaTexturas(k) { TEX_ESCALA = k; ANISO = k < 1 ? 4 : 8; }
const tamTex = (n) => (TEX_ESCALA >= 1 ? n : Math.max(16, Math.round(n * TEX_ESCALA)));

export function paintedTexture(key, size, paint, { repeat = false, srgb = true } = {}) {
  if (_texCache.has(key)) return _texCache.get(key);
  size = tamTex(size);
  const c = document.createElement('canvas'); c.width = c.height = size;
  paint(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = ANISO;
  _texCache.set(key, t);
  return t;
}

/** Ojos caricaturescos reutilizables: devuelve grupo con dos ojos, y método blink(t 0..1). */
export function cartoonEyes({ white = 0xffffff, iris = 0x2a1a10, size = 0.06, gap = 0.07, glowIris = false, glowIntensity = 3 } = {}) {
  const grp = new THREE.Group();
  const eyes = [];
  for (const sx of [-1, 1]) {
    const e = new THREE.Group();
    const ball = new THREE.Mesh(new THREE.SphereGeometry(size, 20, 16), toon(white, { rimStrength: 0.05 }));
    ball.scale.set(1, 1.15, 0.7);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(size * 0.48, 16, 12), glowIris ? glow(iris, glowIntensity) : toon(iris));
    pupil.position.set(0, 0, size * 0.55);
    pupil.scale.set(1, 1.15, 0.5);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(size * 0.14, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    shine.position.set(size * 0.18, size * 0.22, size * 0.82);
    shine.userData.noOutline = true;
    e.add(ball, pupil, shine);
    e.position.x = sx * gap;
    grp.add(e);
    eyes.push(e);
  }
  grp.userData.blink = (t) => { for (const e of eyes) e.scale.y = Math.max(0.08, 1 - t); };
  return grp;
}

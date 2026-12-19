// Optimizador automático de modelos (draw calls).
//
// Los personajes están hechos de decenas de piezas sueltas (más su contorno y su sombra): cada pieza es un
// draw call. Este módulo los convierte, sin tocar los modelos, en unas pocas mallas con esqueleto:
//  1. Con un modelo "sonda" del mismo tipo se reproducen todas las acciones, etapas de daño/armadura, pilas y
//     desprendimientos, y se anota qué nodos cambian de posición/rotación/escala ("móviles") y cuáles cambian
//     de visibilidad, padre, geometría o material ("inestables").
//  2. En cada instancia real, las piezas estables se juntan en una SkinnedMesh por clase de material. Cada
//     vértice sigue a un "hueso", que es el nodo original del modelo que lo mueve (la propia pieza si se anima,
//     o su ancestro móvil más cercano). Los materiales lisos pasan su color a los vértices para compartir uno.
//  3. Las piezas originales quedan en la escena (el código de animación las sigue moviendo) pero no se dibujan:
//     se pasan a una capa que la cámara no ve. Las inestables (efectos, daño, partes que se caen) no se tocan.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toon, repararUniforms } from '../core/toon.js';

const ACCIONES = ['idle', 'walk', 'eat', 'shoot', 'shoot_back', 'produce', 'hurt', 'place', 'armed', 'fuse', 'summon',
  'fly', 'jump', 'die', 'dig', 'emerge', 'smash', 'throw', 'grab', 'descend', 'ascend', 'collect', 'chew', 'grow',
  'rage', 'bonk', 'drive', 'fall', 'roll', 'sleep'];
const DETACH = ['arm', 'head', 'armor', 'skis', 'parachute', 'imp'];
const DEFAULT_OBR = THREE.Object3D.prototype.onBeforeRender;
const CAPA_OCULTA = 30;

const esHull = (o) => !!(o.userData && o.userData.isOutlineMesh);
function fusionable(o) {
  if (!o.isMesh || esHull(o) || o.isInstancedMesh || o.isSkinnedMesh) return false;
  if (Array.isArray(o.material) || !o.geometry || !o.geometry.attributes.position) return false;
  if (o.onBeforeRender !== DEFAULT_OBR || o.morphTargetInfluences) return false;
  return true;
}
/** Todos los nodos (sin contornos) con su camino de índices desde la raíz. */
function nodos(root) {
  const out = [];
  const rec = (o, p) => { out.push([p, o]); o.children.forEach((c, i) => { if (!esHull(c)) rec(c, p + '/' + i); }); };
  rec(root, '');
  return out;
}
// Estado de un material (lo que el código puede animar): se compara número a número.
const matEstado = (m) => {
  repararUniforms(m);
  const c = m.color, e = m.emissive, r = m.userData && m.userData.rim && m.userData.rim.value;
  return [c ? c.r : 0, c ? c.g : 0, c ? c.b : 0, e ? e.r : 0, e ? e.g : 0, e ? e.b : 0, m.emissiveIntensity, m.opacity, m.transparent, m.visible,
    m.map, m.side, r && r.isColor ? r.r : r, r && r.isColor ? r.g : 0, r && r.isColor ? r.b : 0];
};
const matCambio = (m, b) => { const a = matEstado(m); for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return true; return false; };

/** Materiales lisos (sin texturas): su color se puede pasar a los vértices y compartir un material. */
// (el brillo de borde se unifica por personaje: las diferencias entre piezas casi no se ven)
function claseColor(m) {
  if (m.vertexColors || m.alphaMap) return null;
  const tex = m.map ? m.map.uuid : '-';
  if (m.isMeshToonMaterial && !m.emissiveMap && m.emissive.getHex() === 0 && !m.transparent && m.userData.rim && m.userData.rim.value && m.userData.rim.value.isColor && m.userData.rimStrength)
    return ['toon', m.side, tex].join(':');
  if (m.isMeshBasicMaterial) return ['basic', m.side, m.transparent, m.blending, m.depthWrite, m.toneMapped, !!m.userData.noFlash, tex].join(':');
  return null;
}
function materialHorneado(ref) {
  let m;
  if (ref.isMeshToonMaterial) m = toon(0xffffff, { map: ref.map || null, rim: ref.userData.rim.value.getHex(), rimStrength: ref.userData.rimStrength.value, side: ref.side });
  else {
    // la opacidad de cada pieza viaja en el alfa del color de vértice
    m = new THREE.MeshBasicMaterial({ color: 0xffffff, map: ref.map || null, side: ref.side, transparent: ref.transparent, opacity: 1,
      blending: ref.blending, depthWrite: ref.depthWrite, toneMapped: ref.toneMapped });
    m.userData.noFlash = ref.userData.noFlash;
  }
  m.vertexColors = true; m.userData.optim = true;
  return m;
}

// Contorno para mallas con esqueleto: el grosor viaja por vértice (cada pieza conserva el suyo).
const _hullMats = new Map();
function hullMaterial(color) {
  if (_hullMats.has(color)) return _hullMats.get(color);
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute float aGrosor;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
       vec4 _wp = modelViewMatrix * vec4(position, 1.0);
       float _dist = max(1.0, -_wp.z * 0.12);
       transformed += normalize(normal) * aGrosor * _dist;`);
  };
  m.customProgramCacheKey = () => 'hullSkin';
  _hullMats.set(color, m);
  return m;
}

// ---------- Sonda ----------
const _cache = new Map();
// Las sondas se guardan en el navegador (por compilación): la segunda vez el nivel arranca sin recalcular.
const LS = 'gvz-sonda:' + (typeof __BUILD__ !== 'undefined' && !import.meta.env.DEV ? __BUILD__ : '') + ':';
const SETS = ['movil', 'inestable', 'matMovil', 'leidos', 'raices'];
function leerGuardada(clave) {
  if (LS.endsWith('::')) return undefined;
  try {
    const t = localStorage.getItem(LS + clave); if (!t) return undefined;
    const o = JSON.parse(t); if (o === null) return null;
    for (const k of SETS) o[k] = new Set(o[k]);
    return o;
  } catch { return undefined; }
}
function guardar(clave, res) {
  if (LS.endsWith('::')) return;
  try {
    // limpia las de compilaciones anteriores
    for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k && k.startsWith('gvz-sonda:') && !k.startsWith(LS)) localStorage.removeItem(k); }
    const o = res && { ...res }; if (o) for (const k of SETS) o[k] = [...o[k]];
    localStorage.setItem(LS + clave, JSON.stringify(o));
  } catch { /* sin espacio: no pasa nada */ }
}
/** ¿Ya está sondeado este tipo? */
export const sondeado = (clave) => _cache.has(clave);
function sondear(build, clave) {
  if (_cache.has(clave)) return _cache.get(clave);
  const g = leerGuardada(clave);
  if (g !== undefined) { _cache.set(clave, g); return g; }
  let res = null;
  const warn = console.warn; console.warn = () => {};
  // Se registra qué nodos lee el código del modelo (posición/rotación global): ésos no se sacan de la escena.
  const leidos = new Set(), O = THREE.Object3D.prototype, orig = {};
  for (const f of ['getWorldPosition', 'getWorldQuaternion', 'getWorldScale', 'getWorldDirection', 'localToWorld', 'worldToLocal']) {
    orig[f] = O[f]; O[f] = function (...a) { leidos.add(this); return orig[f].apply(this, a); };
  }
  try {
    const m = build();
    m.update && m.update(1 / 60, 0);
    const lista = nodos(m.root);
    const tfN = (o) => [o.position.x, o.position.y, o.position.z, o.quaternion.x, o.quaternion.y, o.quaternion.z, o.quaternion.w, o.scale.x, o.scale.y, o.scale.z];
    const cambio = (o, b) => { const P0 = o.position, q = o.quaternion, e = o.scale, d = (v, i) => Math.abs(v - b[i]) > 5e-5;
      return d(P0.x, 0) || d(P0.y, 1) || d(P0.z, 2) || d(q.x, 3) || d(q.y, 4) || d(q.z, 5) || d(q.w, 6) || d(e.x, 7) || d(e.y, 8) || d(e.z, 9); };
    const baseTfN = new Map(lista.map(([p, o]) => [p, tfN(o)]));
    // estado "otro": [visible, padre, geometría, material, capas]
    const ot = (o) => [o.visible, o.parent, o.isMesh ? o.geometry : null, o.isMesh ? o.material : null, o.layers.mask];
    const baseOt = new Map(lista.map(([p, o]) => [p, ot(o)]));
    const mallas = lista.filter(([, o]) => o.isMesh && !Array.isArray(o.material));
    const baseMat = new Map(mallas.map(([p, o]) => [p, matEstado(o.material)]));
    const movil = new Set(), inestable = new Set(), matMovil = new Set(), duro = new Set();
    const revisar = () => {
      for (const [p, o] of lista) {
        if (!movil.has(p) && cambio(o, baseTfN.get(p))) movil.add(p);
        if (duro.has(p)) continue;
        const b = baseOt.get(p);
        if (o.parent !== b[1] || o.layers.mask !== b[4] || (o.isMesh && (o.geometry !== b[2] || o.material !== b[3]))) { duro.add(p); inestable.add(p); }
        else if (o.visible !== b[0]) inestable.add(p);
      }
      for (const [p, o] of mallas) if (!matMovil.has(p) && matCambio(o.material, baseMat.get(p))) matMovil.add(p);
    };
    const marcarArbol = (g) => { if (!g || !g.isObject3D) return; const set = new Set(); g.traverse((o) => set.add(o)); for (const [p, o] of lista) if (set.has(o)) { inestable.add(p); duro.add(p); } };
    let t = 0;
    const correr = (seg, dt = 0.12) => { for (let k = 0; k < seg / dt; k++) { t += dt; try { m.update(dt, t); } catch { /* */ } revisar(); } };
    for (const a of ACCIONES) { try { m.play && m.play(a); } catch { /* */ } correr(2.6); }
    try { m.play && m.play('idle'); } catch { /* */ }
    correr(10, 0.2); // eventos esporádicos (parpadeos, gestos)
    for (const st of [1, 2]) {
      try { m.setArmorStage && m.setArmorStage(st); } catch { /* */ }
      try { m.setDamageStage && m.setDamageStage(st); } catch { /* */ }
      correr(1.2);
    }
    for (let n = 2; n <= 5; n++) { try { m.setStack && m.setStack(n); } catch { /* */ } correr(0.6); }
    // Lo que se desprende (brazo, cabeza, armadura...) queda fuera entero.
    // Cada parte que se desprende se arma aparte (su propio esqueleto), así puede irse volando sola.
    const raicesO = new Set();
    for (const d of DETACH) {
      let g = null; try { g = m.detach && m.detach(d); } catch { /* */ }
      if (g && g.isObject3D) { const pr = lista.find(([, o]) => o === g); if (pr) { raicesO.add(g); inestable.add(pr[0]); } else marcarArbol(g); }
      correr(0.5);
    }
    // Puntos que el motor usa por referencia.
    for (const k of ['muzzle', 'muzzleBack']) marcarArbol(m[k]);
    if (Array.isArray(m.muzzles)) m.muzzles.forEach(marcarArbol);
    const leidosP = new Set(lista.filter(([, o]) => leidos.has(o)).map(([p]) => p));
    // Raíces de sub-esqueletos: partes que se desprenden y grupos que sólo se muestran/ocultan (etapas de daño...).
    const raices = new Set(lista.filter(([p, o]) => raicesO.has(o) || (inestable.has(p) && !duro.has(p) && o.children.some((c) => !esHull(c)))).map(([p]) => p));
    res = { movil, inestable, matMovil, leidos: leidosP, raices, firma: lista.map(([p, o]) => p + (o.isMesh ? 'm' : '')).join('|') };
    m.root.traverse((o) => { if (o.isMesh && !esHull(o) && o.geometry) o.geometry.dispose(); });
  } catch (e) {
    res = null; if (globalThis.__optimDebug) console.log('sonda', clave, e && e.stack);
  }
  console.warn = warn;
  for (const f in orig) O[f] = orig[f];
  _cache.set(clave, res); guardar(clave, res);
  return res;
}

// ---------- Construcción de las mallas con esqueleto ----------
function geoPieza(g, color, hueso, grosor, alfa = null) {
  const out = new THREE.BufferGeometry();
  const n = g.attributes.position.count;
  out.setAttribute('position', g.attributes.position.clone());
  out.setAttribute('uv', g.attributes.uv ? g.attributes.uv.clone() : new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  const nc = alfa === null ? 3 : 4;
  const col = new Float32Array(n * nc), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), gr = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    if (color) { col[i * nc] = color.r; col[i * nc + 1] = color.g; col[i * nc + 2] = color.b; } else col[i * nc] = col[i * nc + 1] = col[i * nc + 2] = 1;
    if (nc === 4) col[i * 4 + 3] = alfa;
    si[i * 4] = hueso; sw[i * 4] = 1; gr[i] = grosor;
  }
  out.setAttribute('color', new THREE.BufferAttribute(col, nc));
  out.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  out.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  out.setAttribute('aGrosor', new THREE.BufferAttribute(gr, 1));
  if (g.index) out.setIndex(g.index.clone());
  else { const idx = new Uint32Array(n); for (let i = 0; i < n; i++) idx[i] = i; out.setIndex(new THREE.BufferAttribute(idx, 1)); }
  if (g.attributes.normal) out.setAttribute('normal', g.attributes.normal.clone()); else out.computeVertexNormals();
  return out;
}

const _inv = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion();
const escMedia = (m) => { const s = new THREE.Vector3(); m.decompose(_p, _q, s); return (Math.abs(s.x) + Math.abs(s.y) + Math.abs(s.z)) / 3; };
function esqueletizar(top, info) {
  top.updateMatrixWorld(true);
  const todos = nodos(top), camino = new Map(todos.map(([p, o]) => [o, p]));
  const P = (o) => camino.get(o);
  const tot = { piezas: 0, mallas: 0, huesos: 0, sacadas: 0, dbg: globalThis.__optimDebug ? [] : null };
  // Primero la raíz del modelo, después cada parte desprendible que no esté dentro de algo inestable.
  const bases = [top, ...todos.filter(([p]) => info.raices && info.raices.has(p)).map(([, o]) => o)];
  for (const base of bases) {
    if (base !== top) {
      let a = base.parent, ok = true;
      while (a && a !== top) { if (!info.raices.has(P(a)) && (info.inestable.has(P(a)) || !a.visible)) { ok = false; break; } a = a.parent; }
      if (!ok) continue;
    }
    const r = esqBase(base, base === top, info, P);
    if (r && r.dbg && tot.dbg) tot.dbg.push(...r.dbg);
    if (!r || !r.mallas) continue;
    tot.piezas += r.piezas; tot.mallas += r.mallas; tot.huesos += r.huesos; tot.sacadas += r.sacadas;
    if (base !== top) base.userData.liberar = () => liberarFusionadas(base);
  }
  return tot.mallas ? tot : (tot.dbg ? { dbgNull: tot.dbg } : null);
}
function esqBase(root, esTop, info, P) {
  // nodos de esta base, sin entrar en otras partes desprendibles
  const lista = [];
  const rec = (o) => { lista.push([P(o), o]); for (const c of o.children) if (!esHull(c) && !(info.raices && info.raices.has(P(c)))) rec(c); };
  rec(root);
  // Un nodo está "bloqueado" si él o algún ancestro cambia de visibilidad/padre: no se puede juntar.
  const bloqueado = new Map();
  const esBloqueado = (o) => {
    if (!o) return false;
    if (o === root) return false;
    if (bloqueado.has(o)) return bloqueado.get(o);
    const v = (o !== root && info.inestable.has(P(o))) || !o.visible || esBloqueado(o.parent);
    bloqueado.set(o, v); return v;
  };
  const huesos = [], idxHueso = new Map();
  const hueso = (o) => { if (!idxHueso.has(o)) { idxHueso.set(o, huesos.length); huesos.push(o); } return idxHueso.get(o); };
  hueso(root);
  const escRaiz = escMedia(root.matrixWorld);
  const grupos = new Map(), piezas = [];
  const dbg = globalThis.__optimDebug ? [] : null;
  for (const [p, o] of lista) {
    if (!fusionable(o) || esBloqueado(o) || !o.layers.isEnabled(0)) {
      if (dbg && o.isMesh && !esHull(o)) { let a = o, r = ''; while (a && a !== root) { if (info.inestable.has(P(a))) { r = 'inest:' + P(a) + ':' + (a.name || a.type); break; } if (!a.visible) { r = 'oculto:' + P(a); break; } a = a.parent; } dbg.push(p + ' ' + (fusionable(o) ? '' : 'nofus ') + r); }
      continue;
    }
    // hueso: la propia pieza si se mueve; si no, el primer ancestro que se mueve (o la raíz)
    let h = o;
    if (!info.movil.has(p)) { h = o.parent; while (h !== root && !info.movil.has(P(h))) h = h.parent; }
    const clase = info.matMovil.has(p) ? null : claseColor(o.material);
    const k = [clase || o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder].join('|');
    const hull = o.children.find(esHull);
    const grosor = hull && hull.visible ? (hull.material.userData.grosor || 0.011) * (escMedia(o.matrixWorld) / escRaiz) : 0;
    if (!grupos.has(k)) grupos.set(k, { clase, ref: o, items: [] });
    grupos.get(k).items.push({ o, h, grosor, hullColor: hull ? hull.material.color.getHex() : null });
    piezas.push(o);
  }
  if (piezas.length < (esTop ? 4 : 2)) return { piezas: 0, mallas: 0, huesos: 0, sacadas: 0, dbg };
  // Geometría en el espacio de la raíz (pose actual = pose de enlace).
  _inv.copy(root.matrixWorld).invert();
  const aRaiz = (o) => new THREE.Matrix4().multiplyMatrices(_inv, o.matrixWorld);
  const mallas = [], contornoGeos = new Map();
  for (const { clase, ref, items } of grupos.values()) {
    const conAlfa = !!clase && ref.material.isMeshBasicMaterial;
    const geos = items.map(({ o, h, grosor }) => { const g = geoPieza(o.geometry, clase ? o.material.color : null, hueso(h), grosor, conAlfa ? o.material.opacity : null); g.applyMatrix4(aRaiz(o)); return g; });
    const geo = mergeGeometries(geos, false); geos.forEach((g) => g.dispose());
    if (!geo) continue;
    geo.userData.optim = true;
    const mat = clase ? materialHorneado(ref.material) : ref.material;
    const sm = new THREE.SkinnedMesh(geo, mat);
    sm.castShadow = ref.castShadow; sm.receiveShadow = ref.receiveShadow; sm.renderOrder = ref.renderOrder; sm.frustumCulled = false;
    mallas.push(sm);
    for (const it of items) {
      if (!(it.grosor > 0)) continue;
      const g = geoPieza(it.o.geometry, null, hueso(it.h), it.grosor); g.applyMatrix4(aRaiz(it.o));
      if (!contornoGeos.has(it.hullColor)) contornoGeos.set(it.hullColor, []);
      contornoGeos.get(it.hullColor).push(g);
    }
  }
  for (const [color, geos] of contornoGeos) {
    const geo = mergeGeometries(geos, false); geos.forEach((g) => g.dispose());
    if (!geo) continue;
    geo.userData.optim = true;
    const h = new THREE.SkinnedMesh(geo, hullMaterial(color));
    h.userData.isOutlineMesh = true; h.castShadow = h.receiveShadow = false; h.frustumCulled = false; h.raycast = () => {};
    mallas.push(h);
  }
  const esqueleto = new THREE.Skeleton(huesos); // calcula las inversas con la pose actual
  for (const sm of mallas) { root.add(sm); sm.updateMatrixWorld(true); sm.bind(esqueleto, sm.matrixWorld); }
  // Piezas originales: las que sirven de hueso, sostienen otras o el código lee, quedan en la escena sin dibujarse;
  // el resto (piezas quietas sueltas) se saca, así no se recalculan sus matrices en cada cuadro.
  const huesoSet = new Set(huesos);
  let sacadas = 0;
  for (const o of piezas) for (const c of [...o.children]) if (esHull(c)) o.remove(c);
  const sacable = new Set(piezas.filter((o) => !huesoSet.has(o) && o.children.length === 0 && !info.leidos.has(P(o))));
  // Algunos modelos buscan piezas por índice (ojo.children[1]): sólo se sacan las del final de cada padre,
  // para que ningún hermano que queda cambie de lugar.
  const padres = new Set([...sacable].map((o) => o.parent));
  for (const pa of padres) {
    for (let i = pa.children.length - 1; i >= 0; i--) {
      const c = pa.children[i];
      if (esHull(c) || (c.isMesh && c.material && c.material.userData && c.material.userData.optim && c.isSkinnedMesh)) continue;
      if (!sacable.has(c)) break;
      pa.remove(c); sacable.delete(c); sacadas++;
    }
  }
  for (const o of piezas) if (o.parent) o.layers.set(CAPA_OCULTA);
  return { piezas: piezas.length, mallas: mallas.length, huesos: huesos.length, sacadas, dbg };
}

/**
 * Construye un modelo optimizado. `build` crea una instancia nueva; `clave` identifica el tipo
 * (mismo id + mismas opciones = misma estructura).
 */
export function construirOptimizado(build, clave) {
  const info = sondear(build, clave);
  const m = build();
  if (!info) { m.optimRazon = 'sonda'; return m; }
  const lista = nodos(m.root);
  if (lista.map(([p, o]) => p + (o.isMesh ? 'm' : '')).join('|') !== info.firma) { m.optimRazon = 'firma'; return m; } // estructura distinta: tal cual
  m.update && m.update(1 / 60, 0); // mismo estado de reposo que la sonda
  try { m.optim = esqueletizar(m.root, info); } catch (e) { console.warn('optimizar:', clave, e); }
  return m;
}

/** Libera las geometrías/materiales creados por el optimizador. */
export function liberarFusionadas(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    if (o.geometry && o.geometry.userData.optim) o.geometry.dispose();
    if (o.material && o.material.userData && o.material.userData.optim && !o.material.userData.flash) o.material.dispose();
    if (o.isSkinnedMesh && !o.userData.isOutlineMesh && o.skeleton && o.skeleton.boneTexture) o.skeleton.dispose();
  });
}

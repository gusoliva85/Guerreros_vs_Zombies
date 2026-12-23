// Kit de los jefes Zombot: chasis común (piloto zombi en cúpula de vidrio, hombros, materiales de chapa pintada),
// cinco tipos de locomoción y la animación base (idle, walk, shoot, summon, die). Cada mundo arma su jefe con
// zombot(cfg) en _zb_*.js. Convenciones: el modelo mira a +X; el lado -Z es el que ve la cámara (detalles ahí).
import * as THREE from 'three';
import { toon, glow, outline, outlineMaterial, shadows, roundedBox, capsule, cartoonEyes } from '../../core/toon.js';
import { mesh, group, merge, xform, smooth } from './_base.js';
import { plateTex } from './_z56.js';
import { treadTexture } from '../environment/texturas.js';
import { paintedTexture } from '../../core/toon.js';

export { mesh, group, merge, xform, smooth, roundedBox, capsule, toon, glow };
const hex = (c) => '#' + new THREE.Color(c).getHexString();
export const R1 = (seed) => { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); };

// ---------------------------------------------------------------- materiales
function materiales(cfg) {
  const c = cfg.colores;
  const placa = (k, base, extra = {}) => toon(0xffffff, {
    map: plateTex(`zb${cfg.mundo}${k}`, hex(base), { size: 512, seed: 70 + cfg.mundo * 3 + k.length, rust: cfg.oxido ?? 7,
      panel: [[0.04, 0.06, 0.42, 0.88], [0.54, 0.06, 0.42, 0.88]], rivets: [0.035, 0.965], ...extra }),
    rim: c.rim ?? 0xf0ffd0, rimStrength: cfg.rimFuerza ?? 0.35,
  });
  return {
    placa: placa('p', c.base, { hazard: cfg.franjas ? [[0.8, 0.12]] : null, text: [{ s: `ZB-0${cfg.mundo}`, x: cfg.textoX ?? 0.74, y: 0.42, size: cfg.textoTam ?? 64, color: '#f2e8c8', sx: 0.75 }] }),
    placaLisa: placa('l', c.base),
    placaOsc: placa('o', c.oscuro, { rust: 3 }),
    base: toon(c.base, { rim: c.rim ?? 0xf0ffd0, rimStrength: cfg.rimFuerza ?? 0.35 }),
    oscuro: toon(c.oscuro, { rim: c.rim ?? 0xfff2d8, rimStrength: cfg.rimFuerza ? cfg.rimFuerza * 0.8 : 0.3 }),
    acento: toon(c.acento, { rim: 0xfff0c0, rimStrength: 0.4 }),
    metal: toon(0xaab3b8, { rim: 0xffffff, rimStrength: 0.55 }),
    goma: toon(0x2a2c2e, { rimStrength: 0.25 }),
    articulacion: toon(0x737a84, { rim: 0xffffff, rimStrength: 0.45 }),
    piel: toon(c.piel ?? 0x8fae6a, { rim: 0xd8ffb0, rimStrength: 0.45 }),
    pielOsc: toon(new THREE.Color(c.piel ?? 0x8fae6a).multiplyScalar(0.7), { rimStrength: 0.2 }),
    hueso: toon(0xf1ead2),
    rojo: toon(0xc8352a),
    luz: glow(c.luz, 2.4),
    luzSuave: glow(c.luz, 1.4),
    tinte: [],
    vidrio: new THREE.MeshPhongMaterial({ color: c.vidrio ?? 0xbfe8ff, transparent: true, opacity: 0.15, shininess: 30, specular: 0x222222, depthWrite: false }),
  };
}

/** Rótula/hombro: chapa oscura con perno claro (no una bola negra lisa). */
export function rotula(padre, M, r = 0.24, p = null) {
  const g = group(padre, p);
  mesh(new THREE.SphereGeometry(r, 18, 14), M.articulacion, g);
  // aro de junta y tres pernos chicos del lado de la cámara
  mesh(new THREE.TorusGeometry(r * 0.98, r * 0.07, 6, 24), M.oscuro, g, [0, 0, 0], [0, 0, 0]).userData.noOutline = true;
  for (let i = 0; i < 3; i++) { const a = -0.6 + i * 0.6; const b = mesh(new THREE.SphereGeometry(r * 0.09, 6, 5), M.metal, g, [Math.sin(a) * r * 0.6, Math.cos(a) * r * 0.5, -r * 0.82]); b.userData.noOutline = true; }
  return g;
}

// ---------------------------------------------------------------- piloto zombi en su cúpula
function piloto(cabina, M, cfg) {
  mesh(new THREE.CylinderGeometry(0.52, 0.6, 0.2, 28), M.oscuro, cabina);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; const r = mesh(new THREE.SphereGeometry(0.03, 8, 6), M.metal, cabina, [Math.cos(a) * 0.56, 0.03, Math.sin(a) * 0.56]); r.userData.noOutline = true; }
  const p = group(cabina, [0, 0.36, 0]);
  p.scale.setScalar(1.35);
  // hombros y pecho del piloto (uniforme)
  mesh(capsule(0.2, 0.18), toon(cfg.colores.uniforme ?? 0x55603e), p, [0, -0.2, 0], [Math.PI / 2, 0, 0], [1.2, 1, 0.9]);
  const cabeza = group(p, [0.02, 0.1, 0]);
  const craneo = mesh(new THREE.SphereGeometry(0.27, 24, 18), M.piel, cabeza, [0, 0, 0], null, [1, 1.06, 0.98]);
  craneo.userData.outlineThickness = 0.012;
  // mandíbula colgante con dientes
  const mand = group(cabeza, [0.12, -0.14, 0]);
  mesh(roundedBox(0.2, 0.09, 0.3, 0.04, 2), M.piel, mand, [0.04, -0.04, 0]);
  mesh(roundedBox(0.04, 0.05, 0.22, 0.015, 1), toon(0x3a1418), mand, [0.13, 0.01, 0]).userData.noOutline = true;
  for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(0.03, 0.045, 0.035), M.hueso, mand, [0.145, 0.025, -0.08 + i * 0.055 + (i % 2) * 0.01], [0, 0, i % 2 ? 0.2 : -0.15]).userData.noOutline = true;
  // ojos (uno más grande), cejas y cicatriz cosida del lado de la cámara
  const ojos = cartoonEyes({ glowIris: true, glowIntensity: 1.4, iris: cfg.colores.ojos ?? 0xffe040, size: 0.075 });
  ojos.rotation.y = Math.PI / 2 + 0.35; ojos.position.set(0.21, 0.05, -0.04); cabeza.add(ojos);
  ojos.children[0] && ojos.children[0].scale.setScalar(1.18);
  for (const [z, r] of [[-0.12, 0.35], [0.06, -0.25]]) mesh(roundedBox(0.05, 0.03, 0.12, 0.012, 1), M.pielOsc, cabeza, [0.22, 0.15, z], [r, 0.3, 0]);
  mesh(roundedBox(0.012, 0.15, 0.012, 0.005, 1), toon(0x2a1a1a), cabeza, [0.06, 0.1, -0.25], [0.2, 0, 0.3]).userData.noOutline = true;
  for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(0.05, 0.008, 0.012), toon(0x2a1a1a), cabeza, [0.06 + (i - 1.5) * 0.012, 0.05 + i * 0.033, -0.255], [0.2, 0, 0.3]).userData.noOutline = true;
  mesh(new THREE.SphereGeometry(0.06, 12, 10), M.piel, cabeza, [-0.02, 0.0, -0.26], null, [0.6, 1, 0.5]); // oreja
  if (cfg.sombrero) cfg.sombrero(cabeza, M);
  // cúpula de vidrio con brillo y aro
  let cupula = null;
  if (cfg.cupula !== false) {
    cupula = mesh(new THREE.SphereGeometry(0.55, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2), M.vidrio, cabina, [0, 0.08, 0], null, [1.12, 1.45, 1.12]); cupula.userData.noOutline = true;
    const brillo = mesh(new THREE.TorusGeometry(0.42, 0.022, 6, 20, 1.1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, toneMapped: false }), cabina, [0.1, 0.62, -0.2], [0.5, -0.6, 1.9]);
    brillo.userData.noOutline = true;
    mesh(new THREE.TorusGeometry(0.55, 0.05, 10, 36), M.metal, cabina, [0, 0.08, 0], [Math.PI / 2, 0, 0]);
  }
  return {
    p, cabeza, mand, ojos, cupula,
    update(t, ira = 0) {
      p.rotation.y = -0.3 + Math.sin(t * 0.9) * 0.18; p.position.y = 0.4 + Math.sin(t * 5) * 0.012;
      mand.rotation.z = -0.12 - Math.abs(Math.sin(t * 6)) * (0.15 + ira * 0.25);
      cabeza.rotation.z = 0.2 + Math.sin(t * 1.3) * 0.06 + ira * 0.12; // cara levantada hacia la cámara alta
      ojos.userData.blink && ojos.userData.blink((t % 4) > 3.86 ? 1 : 0);
    },
    morir(k, at) { cabeza.rotation.z = -k * 0.6 + Math.sin(at * 22) * 0.2 * (1 - k); mand.rotation.z = -0.5 * k; if (cupula) cupula.material.opacity = 0.3 * (1 - k * 0.5); },
  };
}

// ---------------------------------------------------------------- locomociones
// Cada una arma la parte de abajo en `cuerpo` y devuelve { alto, update(t, andando, dt, k) , bob(t, andando) }.
const LOCOS = {
  /** Dos piernas de mecha. cfg.pierna = { grosor, separacion, pie: 'garra'|'bota'|'plataforma', flex, abre, mat }
   *  flex: rodillas flexionadas (rad; >0 rodilla adelante, <0 hacia atrás tipo ave). abre: piernas abiertas (rad). */
  piernas(cuerpo, M, cfg) {
    const o = { grosor: 1, separacion: 0.58, pie: 'garra', alto: 1.3, flex: 0, abre: 0, ...(cfg.pierna || {}) };
    const g = o.grosor, piernas = [], F = o.flex;
    // con las rodillas flexionadas o las piernas abiertas la cadera baja para que los pies sigan en el suelo
    const baja = (o.alto - 0.14) * (1 - Math.cos(F) * Math.cos(o.abre));
    for (const lado of [-1, 1]) {
      const cadera = group(cuerpo, [0, o.alto - baja, lado * o.separacion]);
      rotula(cadera, M, 0.24 * g);
      mesh(capsule(0.2 * g, 0.42), o.matMuslo || M.placaLisa, cadera, [0, -0.34, 0]);
      mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 10), M.metal, cadera, [-0.2 * g, -0.32, 0], [0, 0, 0.12]); // pistón
      const rodilla = group(cadera, [0, -0.68, 0]);
      mesh(new THREE.SphereGeometry(0.19 * g, 16, 12), M.metal, rodilla);
      mesh(roundedBox(0.2 * g, 0.2 * g, 0.36 * g, 0.06, 2), o.matRodillera || M.acento, rodilla, [0.14 * g, 0.02, 0]);
      mesh(roundedBox(0.36 * g, 0.56, 0.38 * g, 0.08, 2), o.matCanilla || M.placaLisa, rodilla, [0, -0.3, 0]);
      const tob = group(rodilla, [0, -o.alto + 0.68 + 0.14, 0]);
      if (o.pie === 'plataforma') {
        mesh(roundedBox(0.62, 0.32, 0.44, 0.08, 2), o.matPie || M.acento, tob, [0.08, -0.05, 0]);
        mesh(roundedBox(0.66, 0.08, 0.48, 0.03, 1), M.goma, tob, [0.08, -0.2, 0]);
      } else {
        mesh(roundedBox(0.72, 0.2, 0.5 * g, 0.07, 2), o.matPie || M.oscuro, tob, [0.12, -0.05, 0]);
        if (o.pie === 'garra') for (const z of [-0.15, 0, 0.15]) mesh(new THREE.ConeGeometry(0.06, 0.22, 8), M.goma, tob, [0.52, -0.09, z * g], [0, 0, -Math.PI / 2]);
        else mesh(roundedBox(0.2, 0.12, 0.46 * g, 0.04, 1), M.goma, tob, [0.5, -0.09, 0]);
      }
      piernas.push({ cadera, rodilla, tob });
    }
    return {
      piernas, alto: o.alto + 0.3 - baja,
      update(t, andando) {
        const s = andando ? Math.sin(t * 3.2) : 0;
        piernas.forEach((p, i) => {
          const si = i ? -s : s, lado = i ? 1 : -1;
          p.cadera.rotation.z = F + si * 0.32; p.rodilla.rotation.z = -2 * F - Math.max(0, si) * 0.55 * Math.sign(F || 1);
          p.cadera.rotation.x = -lado * o.abre; p.tob.rotation.x = lado * o.abre;
          p.tob.rotation.z = -p.cadera.rotation.z - p.rodilla.rotation.z;
        });
      },
      bob: (t, andando) => (andando ? Math.abs(Math.cos(t * 3.2)) * 0.08 - 0.04 : Math.sin(t * 1.6) * 0.025),
    };
  },
  /** Orugas de tanque. */
  orugas(cuerpo, M, cfg) {
    const tex = treadTexture().clone(); tex.needsUpdate = true; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 1);
    const mOruga = toon(0x4a4a48, { map: tex, rimStrength: 0.2 });
    const ruedas = [];
    for (const lado of [-1, 1]) {
      const z = lado * 0.66;
      const tr = group(cuerpo, [0, 0.36, z]);
      // banda: caja redondeada larga + extremos cilíndricos
      mesh(roundedBox(1.7, 0.62, 0.44, 0.26, 4), mOruga, tr);
      for (let i = 0; i < 4; i++) {
        const w = group(tr, [-0.6 + i * 0.4, -0.04, lado * 0.23]);
        mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.06, 18), M.oscuro, w, null, [Math.PI / 2, 0, 0]);
        mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 12), M.metal, w, null, [Math.PI / 2, 0, 0]);
        for (let k = 0; k < 4; k++) mesh(new THREE.BoxGeometry(0.03, 0.22, 0.02), M.metal, w, [0, 0, lado * 0.035], [0, 0, (k * Math.PI) / 4]).userData.noOutline = true;
        ruedas.push(w);
      }
      // faldón blindado
      mesh(roundedBox(1.8, 0.2, 0.08, 0.04, 2), M.placaLisa, tr, [0, 0.34, lado * 0.25]);
    }
    mesh(roundedBox(1.3, 0.38, 1.0, 0.1, 2), M.placaOsc, cuerpo, [0, 0.58, 0]);
    return {
      alto: 0.76,
      update(t, andando, dt) { if (!andando) return; for (const w of ruedas) w.rotation.z -= dt * 2.4; tex.offset.x -= dt * 0.5; },
      bob: (t, andando) => (andando ? Math.sin(t * 14) * 0.012 : Math.sin(t * 1.6) * 0.01),
    };
  },
  /** Baúl de gira (flight case) sobre cuatro ruedas giratorias, con un monitor de piso adelante. */
  ruedas(cuerpo, M, cfg) {
    const mCase = toon(0x26222c, { rim: cfg.colores.rim ?? 0xffffff, rimStrength: 0.6 }); M.tinte.push(mCase);
    const caja = group(cuerpo, [0, 0.5, 0]);
    mesh(roundedBox(1.7, 0.52, 1.5, 0.06, 2), mCase, caja);
    for (const x of [-0.84, 0.84]) for (const z of [-0.74, 0.74]) mesh(roundedBox(0.12, 0.56, 0.12, 0.03, 1), M.metal, caja, [x, 0, z]); // esquineros
    for (const y of [-0.27, 0.27]) mesh(roundedBox(1.72, 0.05, 1.52, 0.02, 1), M.metal, caja, [0, y, 0]); // perfiles de aluminio
    mesh(roundedBox(0.3, 0.08, 0.06, 0.02, 1), M.metal, caja, [0.3, 0.05, -0.77]); // manija
    const tex = paintedTexture('zb_case', 256, (g, S) => {
      g.fillStyle = '#26222c'; g.fillRect(0, 0, S, S * 0.3);
      g.fillStyle = '#f2e8c8'; g.font = `bold ${S * 0.14}px sans-serif`; g.textAlign = 'center'; g.fillText('WORLD TOUR', S / 2, S * 0.2);
    });
    tex.repeat.set(1, 0.3); tex.offset.set(0, 0.7);
    mesh(new THREE.PlaneGeometry(0.9, 0.27), toon(0xffffff, { map: tex, rimStrength: 0 }), caja, [-0.3, -0.06, -0.76], [0, Math.PI, 0]).userData.noOutline = true;
    const ruedas = [];
    // ruedas grandes con llanta de neón, asomadas por fuera del baúl (se ven desde la cámara alta)
    const mLlanta = glow(0xff3aa8, 1.5);
    for (const x of [-0.62, 0.62]) for (const z of [-0.9, 0.9]) {
      const h = group(cuerpo, [x, 0.3, z]);
      mesh(roundedBox(0.16, 0.06, 0.16, 0.02, 1), M.metal, h, [0, 0.03, 0]);
      const w = group(h, [0, -0.06, 0]);
      mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 20), M.goma, w, null, [Math.PI / 2, 0, 0]);
      mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.14, 16), mLlanta, w, null, [Math.PI / 2, 0, 0]).userData.noOutline = true;
      mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 10), M.metal, w, null, [Math.PI / 2, 0, 0]);
      ruedas.push(w);
    }
    // monitor de piso inclinado adelante
    const mon = group(cuerpo, [0.98, 0.18, -0.2], [0, 0, 0.5]);
    mesh(roundedBox(0.3, 0.36, 0.6, 0.05, 2), mCase, mon);
    mesh(new THREE.CircleGeometry(0.12, 16), toon(0x444448), mon, [0.155, 0, 0], [0, Math.PI / 2, 0]).userData.noOutline = true;
    return {
      alto: 0.76,
      update(t, andando, dt) { if (andando) for (const w of ruedas) w.rotation.z -= dt * 5; },
      bob: (t, andando) => (andando ? Math.abs(Math.sin(t * 9)) * 0.02 : Math.sin(t * 1.6) * 0.008),
    };
  },
  /** Seis patas de escorpión (marcha en trípode). */
  patas6(cuerpo, M, cfg) {
    const patas = [];
    for (const lado of [-1, 1]) for (let i = 0; i < 3; i++) {
      const x = -0.5 + i * 0.5;
      const cad = group(cuerpo, [x, 0.72, lado * 0.52], [0, lado * (0.25 - i * 0.25), 0]);
      rotula(cad, M, 0.15);
      const femur = group(cad, [0, 0, 0], [lado * 0.9, 0, 0]);
      mesh(capsule(0.105, 0.36), M.placaLisa, femur, [0, 0.26, 0]);
      const rod = group(femur, [0, 0.5, 0], [lado * 1.95, 0, 0]);
      mesh(new THREE.SphereGeometry(0.13, 12, 10), M.metal, rod);
      // tibia arqueada: dos tramos con codo hacia afuera
      mesh(capsule(0.1, 0.34), M.base, rod, [0, 0.24, 0]);
      const codo = group(rod, [0, 0.48, 0], [lado * -0.35, 0, 0]);
      mesh(new THREE.SphereGeometry(0.1, 10, 8), M.oscuro, codo);
      mesh(new THREE.ConeGeometry(0.1, 0.55, 10), M.base, codo, [0, 0.27, 0], [Math.PI, 0, 0]);
      mesh(new THREE.SphereGeometry(0.05, 8, 6), M.goma, codo, [0, 0.55, 0]);
      patas.push({ cad, femur, fase: (i + (lado > 0 ? 1 : 0)) % 2, lado, y0: cad.rotation.y });
    }
    return {
      alto: 0.72,
      update(t, andando) {
        for (const p of patas) {
          const s = andando ? Math.sin(t * 6 + p.fase * Math.PI) : Math.sin(t * 1.5 + p.fase) * 0.1;
          p.cad.rotation.y = p.y0 + s * 0.25 * p.lado; p.femur.rotation.x = p.lado * (0.9 + Math.max(0, s) * 0.3);
        }
      },
      bob: (t, andando) => (andando ? Math.abs(Math.sin(t * 6)) * 0.04 : Math.sin(t * 1.6) * 0.02),
    };
  },
  /** Flota sobre propulsores. */
  flota(cuerpo, M, cfg) {
    const anillos = [];
    for (const [x, z] of [[-0.4, -0.45], [-0.4, 0.45], [0.4, -0.45], [0.4, 0.45]]) {
      const tob = group(cuerpo, [x, 0.75, z]);
      mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.3, 20), M.placaLisa, tob);
      // tobera acampanada (oscura) con su boca encendida
      const bell = new THREE.CylinderGeometry(0.13, 0.21, 0.2, 18, 1, true);
      mesh(bell, toon(cfg.colores.oscuro, { side: THREE.DoubleSide, rim: 0xffffff, rimStrength: 0.35 }), tob, [0, -0.24, 0]);
      mesh(new THREE.TorusGeometry(0.21, 0.025, 6, 20), M.metal, tob, [0, -0.34, 0], [Math.PI / 2, 0, 0]).userData.noOutline = true;
      mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 20), M.luz, tob, [0, -0.3, 0]).userData.noOutline = true;
      // puntal que ancla la cápsula al casco
      const dir = new THREE.Vector3(-x, 0.55, -z).normalize();
      const pu = mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.62, 10), M.metal, tob, dir.clone().multiplyScalar(0.36).toArray());
      pu.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      const a = mesh(new THREE.TorusGeometry(0.24, 0.03, 8, 24), M.luzSuave, tob, [0, -0.44, 0], [Math.PI / 2, 0, 0]); a.userData.noOutline = true;
      const cono = mesh(new THREE.ConeGeometry(0.16, 0.55, 16, 1, true), glow(cfg.colores.luz, 1.6, { transparent: true, opacity: 0.35, additive: true, depthWrite: false }), tob, [0, -0.6, 0], [Math.PI, 0, 0]);
      cono.userData.noOutline = true;
      anillos.push(a, cono);
    }
    return {
      alto: 0.95,
      update(t) { anillos.forEach((a, i) => { const k = 1 + Math.sin(t * 9 + i) * 0.12; a.scale.set(k, k, k); }); },
      bob: (t, andando) => 0.25 + Math.sin(t * 1.8) * 0.08 + (andando ? Math.sin(t * 3.6) * 0.03 : 0),
    };
  },
  /** Tentáculos de pulpo como patas: tubos lisos y ahusados (una sola malla con esqueleto; los huesos son los tramos). */
  tentaculos(cuerpo, M, cfg) {
    const tents = [], huesos = [];
    const N = 6, SEG = 7, L = 0.22, RAD = 10, POR = 3; // POR anillos por tramo
    const mVentosa = toon(cfg.colores.ventosa ?? 0xf0b8a8);
    const mTent = toon(cfg.colores.tentaculo ?? 0x8a4a9a, { rim: 0xffd0f0, rimStrength: 0.35 });
    const radio = (x) => { const u = x / (SEG * L); return 0.17 * (1 - u * 0.78) * (u > 0.93 ? Math.sqrt(Math.max(0, (1 - u) / 0.07)) : 1); };
    const pos = [], nor = [], idx = [], si = [], sw = [];
    cuerpo.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(cuerpo.matrixWorld).invert(), m = new THREE.Matrix4(), nm = new THREE.Matrix3();
    const v = new THREE.Vector3(), n = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + 0.3;
      const raiz = group(cuerpo, [Math.cos(a) * 0.45, 0.95, Math.sin(a) * 0.45], [0, -a, 0]);
      const base = group(raiz, [0, 0, 0], [0, 0, -1.0]);
      let padre = base; const segs = [];
      for (let k = 0; k < SEG; k++) {
        const sg = group(padre, k ? [L, 0, 0] : [0, 0, 0]);
        // ventosas del lado de abajo, en tramos alternos
        if (k % 2 === 0) { const r = radio(k * L + L / 2); const vs = mesh(new THREE.CylinderGeometry(r * 0.35, r * 0.4, 0.03, 10), mVentosa, sg, [L / 2, -r * 0.9, 0]); vs.userData.noOutline = true; }
        segs.push(sg); padre = sg;
      }
      tents.push({ segs, fase: i * 1.1 });
      // tubo recto a lo largo de +X en el marco de `base` (pose de reposo: todos los tramos sin girar)
      cuerpo.updateMatrixWorld(true); m.multiplyMatrices(inv, base.matrixWorld); nm.getNormalMatrix(m);
      const b0 = pos.length / 3, h0 = huesos.length, anillos = SEG * POR + 1;
      for (let j = 0; j < anillos; j++) {
        const x = (j / (anillos - 1)) * SEG * L, r = radio(x);
        const sx = x / L, k = Math.min(SEG - 1, Math.floor(sx)), f = sx - k;
        // mezcla suave con el tramo anterior cerca de cada articulación
        let ka = k, kb = k, wb = 0;
        if (f < 0.35 && k > 0) { ka = k - 1; kb = k; wb = 0.5 + f / 0.7; } else if (f > 0.65 && k < SEG - 1) { ka = k; kb = k + 1; wb = (f - 0.65) / 0.7; }
        for (let q = 0; q < RAD; q++) {
          const th = (q / RAD) * Math.PI * 2;
          n.set(0, Math.cos(th), Math.sin(th)); v.set(x, n.y * r, n.z * r).applyMatrix4(m); n.applyMatrix3(nm).normalize();
          pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z);
          si.push(h0 + ka, h0 + kb, 0, 0); sw.push(1 - wb, wb, 0, 0);
        }
      }
      for (let j = 0; j < anillos - 1; j++) for (let q = 0; q < RAD; q++) {
        const A = b0 + j * RAD + q, B = b0 + j * RAD + ((q + 1) % RAD), C = A + RAD, D = B + RAD;
        idx.push(A, B, C, B, D, C);
      }
      huesos.push(...segs);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    geo.setIndex(idx);
    const tubo = new THREE.SkinnedMesh(geo, mTent); tubo.frustumCulled = false; tubo.userData.noOutline = true;
    cuerpo.add(tubo); cuerpo.updateMatrixWorld(true);
    const esq = new THREE.Skeleton(huesos); tubo.bind(esq);
    const casco = new THREE.SkinnedMesh(geo, outlineMaterial(0.02, 0x1a1220)); casco.frustumCulled = false;
    casco.userData.isOutlineMesh = true; casco.castShadow = false; casco.raycast = () => {};
    cuerpo.add(casco); casco.bind(esq, tubo.bindMatrix);
    return {
      alto: 1.0,
      update(t, andando) {
        const v = andando ? 3.5 : 1.4, amp = andando ? 0.32 : 0.16;
        for (const te of tents) te.segs.forEach((s, k) => { if (k) s.rotation.z = 0.18 + Math.sin(t * v + te.fase - k * 0.7) * amp; s.rotation.y = Math.sin(t * v * 0.7 + te.fase + k) * 0.08; });
      },
      bob: (t, andando) => (andando ? Math.sin(t * 3.5) * 0.06 : Math.sin(t * 1.4) * 0.04),
    };
  },
};

// ---------------------------------------------------------------- jefe completo
/**
 * cfg: { mundo, colores:{base, oscuro, acento, luz, piel?, ojos?, uniforme?, vidrio?}, locomocion, pierna?, franjas?, oxido?,
 *        chasis(torso, M) → { cabina:[x,y,z], hombroF:[x,y,z], hombroA:[x,y,z] },
 *        armaFrente(hombro, M) → { muzzle, disparo?(k) }, brazoAtras(hombro, M) → { invocar?(k) },
 *        sombrero?(cabeza, M), extras?(Z, M), anim?(Z, accion, k, at, t), cupula?, adelante?, carga? }
 */
export function zombot(cfg) {
  const M = materiales(cfg);
  const root = new THREE.Group();
  const cuerpo = group(root, [(cfg.adelante || 0) + 0.25, 0, 0]); // adelante: corre el jefe hacia el tablero (no se corta en el borde); +0.25 para todos: margen ≥40 px al borde derecho (zona segura del celular)
  const loco = LOCOS[cfg.locomocion](cuerpo, M, cfg);
  const torso = group(cuerpo, [0, loco.alto, 0]);
  const ch = cfg.chasis(torso, M);
  const cabina = group(torso, ch.cabina);
  const P = piloto(cabina, M, cfg);
  const hombroF = group(torso, ch.hombroF), hombroA = group(torso, ch.hombroA);
  const armaF = cfg.armaFrente(hombroF, M) || {};
  const armaA = cfg.brazoAtras(hombroA, M) || {};
  const Z = { root, cuerpo, torso, cabina, piloto: P, hombroF, hombroA, armaF, armaA, M, ch, loco };
  // onda en el suelo al invocar
  const onda = mesh(new THREE.TorusGeometry(1, 0.09, 6, 40), glow(cfg.colores.luz, 2, { transparent: true, opacity: 0.8, additive: true, depthWrite: false }), root, [0, 0.06, 0], [Math.PI / 2, 0, 0]);
  onda.userData.noOutline = true; onda.visible = false; Z.onda = onda;
  if (cfg.extras) cfg.extras(Z, M);
  // orbe de carga en la boca del arma (anticipación del disparo)
  const padreOrbe = (cfg.orbeEn && cfg.orbeEn(Z)) || armaF.muzzle || ch.muzzle;
  const orbe = mesh(new THREE.SphereGeometry(1, 16, 12), glow(cfg.colores.luz, 2.5, { transparent: true, opacity: 0.9, additive: true, depthWrite: false }), padreOrbe || root);
  orbe.userData.noOutline = true; orbe.visible = false; Z.orbe = orbe;
  // materiales que se tiñen del color de la luz al invocar (los jefes pueden sumar los suyos a M.tinte)
  const tintes = [...new Set([M.base, M.placa, M.placaLisa, M.placaOsc, M.oscuro, ...M.tinte])];
  const luzC = new THREE.Color(cfg.colores.luz);
  for (const m of tintes) m.userData.emi0 = m.emissive.clone();
  const tenir = (v) => { for (const m of tintes) { const e = m.userData.emi0; m.emissive.setRGB(e.r + luzC.r * v, e.g + luzC.g * v, e.b + luzC.b * v); } };
  outline(root, 0.02); shadows(root);

  let accion = 'idle', at = 0, t = 0;
  const durs = { shoot: 0.9, summon: 1.2, die: 2.5 };
  return {
    root, muzzle: armaF.muzzle || new THREE.Object3D(),
    play(a) { accion = a; at = 0; return durs[a] || 0; },
    update(dt) {
      at += dt; t += dt;
      if ((accion === 'shoot' || accion === 'summon') && at >= durs[accion]) { accion = 'idle'; at = 0; }
      const andando = accion === 'walk';
      loco.update(t, andando, dt);
      cuerpo.position.y = loco.bob(t, andando);
      torso.rotation.set(0, 0, 0); hombroF.rotation.set(0, 0, 0); hombroA.rotation.set(0, 0, 0);
      torso.rotation.x = Math.sin(t * 1.2) * 0.025;
      if (andando) torso.rotation.z = -0.04 + Math.sin(t * 3.2) * 0.02;
      let k = 0, ira = 0;
      torso.scale.set(1, 1, 1); onda.visible = false;
      if (accion === 'shoot') {
        // anticipación (se echa atrás y se aplasta) → golpe hacia delante → retroceso
        k = at / durs.shoot; ira = 1;
        const ant = smooth(0, 0.30, k) * (1 - smooth(0.30, 0.38, k));
        const gol = smooth(0.30, 0.40, k) * (1 - smooth(0.45, 0.8, k));
        torso.rotation.z = 0.1 * ant - 0.09 * gol;
        torso.scale.set(1 + 0.04 * ant, 1 - 0.08 * ant + 0.05 * gol, 1 + 0.04 * ant);
        hombroF.rotation.z = smooth(0, 0.25, k) * 0.45 * (1 - smooth(0.7, 1, k)) - 0.15 * gol;
        if (cfg.carga) { // carga marcada: el arma se levanta/echa atrás y el cuerpo se balancea antes de disparar
          const c = smooth(0, 0.32, k) * (1 - smooth(0.38, 0.45, k));
          hombroF.rotation.z += cfg.carga * c; torso.rotation.z += cfg.carga * 0.22 * c - cfg.carga * 0.12 * gol;
        }
        // el arma dispara con k corrido: el fogonazo sale con el golpe, después de la carga
        armaF.disparo && armaF.disparo(Math.max(0, (k - 0.12) / 0.88));
        orbe.visible = k < 0.38;
        orbe.scale.setScalar(Math.max(0.001, 0.35 * (cfg.orbeEsc ?? 1) * smooth(0, 0.30, k) * (1 + 0.1 * Math.sin(at * 18 * Math.PI * 2))));
      } else if (accion === 'summon') {
        // brazos arriba → golpe al suelo con onda a los pies
        const u = at / durs.summon;
        const arriba = smooth(0, 0.4, u) * (1 - smooth(0.5, 0.62, u));
        const golpe = smooth(0.5, 0.62, u) * (1 - smooth(0.75, 1, u));
        k = arriba; ira = Math.max(arriba, golpe);
        hombroF.rotation.z = arriba * 1.1 - golpe * 0.25; hombroA.rotation.z = arriba * 1.5 - golpe * 0.3;
        torso.rotation.z = 0.12 * arriba - 0.14 * golpe;
        torso.scale.set(1 + 0.06 * golpe, 1 + 0.05 * arriba - 0.1 * golpe, 1 + 0.06 * golpe);
        armaA.invocar && armaA.invocar(arriba);
        // dos pulsos de luz en la chapa mientras junta energía
        tenir(0.35 * Math.abs(Math.sin(u * Math.PI * 4)) * smooth(0.06, 0.12, u) * (1 - smooth(0.5, 0.56, u)));
        if (u > 0.48) { const w = smooth(0.48, 1, u); onda.visible = true; onda.scale.setScalar(1 + w * 2.4); onda.material.opacity = 0.85 * (1 - w); }
      } else if (accion === 'die') {
        k = Math.min(1, at / 2);
        torso.rotation.z = -k * 0.45; torso.rotation.x = Math.sin(at * 18) * 0.04 * (1 - k);
        hombroF.rotation.z = -k * 0.8; hombroA.rotation.z = -k * 0.6;
      }
      if (accion !== 'shoot') { orbe.visible = false; if (armaF.disparo) armaF.disparo(0); }
      if (accion !== 'summon') tenir(0);
      if (accion !== 'summon' && armaA.invocar) armaA.invocar(0);
      if (accion === 'die') P.morir(k, at); else P.update(t, ira);
      cfg.anim && cfg.anim(Z, accion, k, at, t, dt);
    },
  };
}

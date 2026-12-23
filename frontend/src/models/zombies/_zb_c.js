// Zombots de los Mundos 7–9: Glaciar (ártico), Dragón de Hierro (castillo) y Rockstar (rock & roll).
import * as THREE from 'three';
import { zombot, mesh, group, roundedBox, capsule, toon, glow, R1, rotula, smooth } from './_zombot_kit.js';
import { paintedTexture } from '../../core/toon.js';

/** Mechones de pelaje blanco irregulares alrededor de un tramo (cápsula a lo largo de Y, inclinada rz) o de un hombro (esfera). */
let mPelo = null; // se crea por jefe (el juego libera los materiales al sacar el modelo)
function pelaje(padre, centro, r, largo, rz, n, seed, esfera = false) {
  const R = R1(seed), g = group(padre, centro, [0, 0, rz]);
  for (let i = 0; i < n; i++) {
    // repartidos sobre todo hacia la cámara (−Z) y hacia afuera
    const a = -Math.PI / 2 + (i / (n - 1 || 1) - 0.5) * 2.6 + (R() - 0.5) * 0.4;
    const y = esfera ? (R() - 0.3) * r * 0.6 : (R() - 0.5) * largo * 0.8;
    const dx = Math.cos(a), dz = Math.sin(a), rr = r * (0.92 + R() * 0.1);
    const geo = i % 2 ? new THREE.ConeGeometry(0.11 + R() * 0.05, 0.34 + R() * 0.16, 7) : capsule(0.09 + R() * 0.04, 0.16 + R() * 0.12);
    const m = mesh(geo, mPelo, g, [dx * rr, y, dz * rr]);
    // apunta hacia afuera y un poco hacia abajo
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, -0.45 - R() * 0.4, dz).normalize());
    m.userData.outlineThickness = 0.008;
  }
  return g;
}

// ================================================================ 7 · ZOMBOT GLACIAR
// Mole blindada blanca y celeste cubierta de cristales de hielo y nieve, con puños de pelaje, carámbanos,
// rayo congelante de antena parabólica y un puño-mazo con púas de hielo. Piloto con gorro de piel con orejeras.
export function glaciar() {
  mPelo = toon(0xf2f6fa, { rim: 0xd8e8f4, rimStrength: 0.15 });
  return zombot({
    mundo: 7, locomocion: 'piernas', oxido: 2, carga: 0.6, textoTam: 40, adelante: 0.3,
    pierna: { grosor: 1.25, pie: 'bota', separacion: 0.62, alto: 0.95, flex: 0.3 }, // patas cortas de yeti
    colores: { base: 0x2c4c78, oscuro: 0x1c2e46, acento: 0x9fd8f4, luz: 0x8fe4ff, piel: 0x8cc060, uniforme: 0x5a6a80, rim: 0xb8e4ff, vidrio: 0xbfe8ff },
    chasis(torso, M) {
      // tronco de yeti: ancho arriba (hombros enormes) y angosto en la cintura
      const tronco = roundedBox(1.6, 1.3, 1.85, 0.42, 4);
      { const p = tronco.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 0.78 + (y + 0.65) / 1.3 * 0.3; p.setZ(i, p.getZ(i) * k); p.setX(i, p.getX(i) * (0.85 + (y + 0.65) / 1.3 * 0.2)); } tronco.computeVertexNormals(); }
      mesh(tronco, M.placa, torso, [0, 0.52, 0]);
      const mHielo = toon(0xa8e4ff, { rim: 0xffffff, rimStrength: 0.7, transparent: false });
      const mNieve = toon(0xf8fbff, { rim: 0xd8f0ff, rimStrength: 0.3 });
      const R = R1(7);
      // racimos de cristales (hombro trasero, espalda y frente)
      for (const [x, y, z, n, s] of [[-0.5, 1.2, 0.5, 6, 1.55], [-0.75, 0.85, -0.35, 4, 1.5], [0.5, 1.18, -0.7, 4, 1.6], [-0.25, 1.2, -0.75, 3, 1.5]]) {
        for (let i = 0; i < n; i++) {
          const c = mesh(new THREE.OctahedronGeometry(0.12 * s, 0), mHielo, torso, [x + (R() - 0.5) * 0.3, y + R() * 0.1, z + (R() - 0.5) * 0.3], [(R() - 0.5) * 0.9, R() * 3, (R() - 0.5) * 0.9], [0.55, 1.7 + R() * 1.3, 0.55]);
          c.userData.outlineThickness = 0.01;
        }
      }
      // nieve acumulada arriba
      for (let i = 0; i < 7; i++) mesh(new THREE.SphereGeometry(0.22 + R() * 0.1, 14, 10), mNieve, torso, [-0.6 + i * 0.2, 1.17, (R() - 0.5) * 1.3], null, [1.2, 0.45, 1.2]);
      // carámbanos colgando del borde inferior (lado cámara)
      for (let i = 0; i < 9; i++) { const c = mesh(new THREE.ConeGeometry(0.035 + R() * 0.02, 0.18 + R() * 0.18, 8), mHielo, torso, [-0.6 + i * 0.15, -0.1, -0.76], [Math.PI, 0, 0]); c.userData.noOutline = true; }
      // copo de nieve pintado
      const copo = paintedTexture('zb_copo', 128, (g, S) => { g.fillStyle = '#dfeaf4'; g.fillRect(0, 0, S, S); g.strokeStyle = '#3a7ab8'; g.lineWidth = S * 0.06; g.lineCap = 'round'; g.translate(S / 2, S / 2); for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, S * 0.38); g.moveTo(0, S * 0.22); g.lineTo(S * 0.1, S * 0.32); g.moveTo(0, S * 0.22); g.lineTo(-S * 0.1, S * 0.32); g.stroke(); } });
      mesh(new THREE.CircleGeometry(0.18, 20), toon(0xffffff, { map: copo, rimStrength: 0 }), torso, [0.1, 0.55, -0.875], [0, Math.PI, 0]).userData.noOutline = true;
      // cuello de pelaje alrededor de la cúpula: un aro grueso y desparejo de piel blanca
      const pel = new THREE.TorusGeometry(0.64, 0.17, 8, 26);
      { const p = pel.attributes.position, c = new THREE.Vector3(); for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x); c.set(Math.cos(a) * 0.64, Math.sin(a) * 0.64, 0);
          const k = 1 + Math.sin(a * 9) * 0.22 + Math.sin(a * 23 + z * 9) * 0.1; p.setXYZ(i, c.x + (x - c.x) * k, c.y + (y - c.y) * k, z * k * (z > 0 ? 1.15 : 0.8));
        } pel.computeVertexNormals(); }
      const cuello = mesh(pel, toon(0xe2d4bc, { rim: 0xffffff, rimStrength: 0.25 }), torso, [0.08, 1.2, 0], [Math.PI / 2, 0, 0], [1.05, 1.05, 1]);
      cuello.userData.outlineThickness = 0.012;
      return { cabina: [0.08, 1.17, 0], hombroF: [0.15, 0.7, -1.12], hombroA: [0.1, 0.7, 1.12], mHielo, mNieve };
    },
    sombrero(cabeza, M) { // ushanka: copa de paño, ala de piel clara levantada al frente y orejeras caídas
      const piel = toon(0xd8c4a0, { rim: 0xffffff, rimStrength: 0.25 }), pano = toon(0x2e3e5a);
      cabeza = group(cabeza, [-0.06, 0.02, 0], [0, 0, 0.3]); // echado hacia atrás: se le ve la cara desde arriba
      mesh(roundedBox(0.52, 0.2, 0.56, 0.1, 3), pano, cabeza, [-0.02, 0.3, 0]);
      mesh(roundedBox(0.58, 0.12, 0.62, 0.06, 2), piel, cabeza, [-0.02, 0.2, 0]);
      mesh(roundedBox(0.1, 0.2, 0.5, 0.05, 2), piel, cabeza, [0.26, 0.3, 0], [0, 0, -0.25]); // ala delantera levantada
      mesh(new THREE.OctahedronGeometry(0.045), glow(0x9fe8ff, 2), cabeza, [0.32, 0.3, 0]).userData.noOutline = true; // insignia copo
      for (const z of [-0.3, 0.3]) mesh(roundedBox(0.2, 0.3, 0.07, 0.04, 2), piel, cabeza, [-0.02, -0.06, z], [z > 0 ? -0.12 : 0.12, 0, 0]);
    },
    armaFrente(h, M) { // rayo congelante
      mesh(new THREE.SphereGeometry(0.3, 18, 14), M.acento, h);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; mesh(new THREE.SphereGeometry(0.11, 10, 8), toon(0xf0e8dc), h, [Math.cos(a) * 0.22, -0.22, Math.sin(a) * 0.22]); } // puño de pelaje
      // brazo largo de yeti: el rayo cuelga bajo, casi a la altura de las rodillas
      mesh(capsule(0.16, 0.72), M.placaLisa, h, [0.13, -0.56, 0], [0, 0, 0.25]);
      pelaje(h, [0.13, -0.56, 0], 0.17, 0.72, 0.25, 5, 71);
      mesh(new THREE.SphereGeometry(0.17, 14, 10), M.acento, h, [0.26, -1.0, 0]);
      const rayo = group(h, [0.34, -1.16, 0]);
      mesh(roundedBox(0.45, 0.3, 0.3, 0.08, 2), M.oscuro, rayo);
      const bob = [];
      for (let i = 0; i < 3; i++) { const b = mesh(new THREE.TorusGeometry(0.12, 0.03, 8, 20), M.luz, rayo, [0.3 + i * 0.12, 0, 0], [0, Math.PI / 2, 0]); b.userData.noOutline = true; bob.push(b); }
      mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.45, 10), M.metal, rayo, [0.45, 0, 0], [0, 0, -Math.PI / 2]);
      const disco = mesh(new THREE.SphereGeometry(0.26, 20, 10, 0, Math.PI * 2, 0, Math.PI / 3), M.placaLisa, rayo, [0.62, 0, 0], [0, 0, -Math.PI / 2]);
      disco.material.side = THREE.DoubleSide;
      const punta = mesh(new THREE.OctahedronGeometry(0.09), glow(0x9fe8ff, 3), rayo, [0.82, 0, 0], null, [1.6, 0.8, 0.8]); punta.userData.noOutline = true;
      const muzzle = new THREE.Object3D(); muzzle.position.x = 0.9; rayo.add(muzzle);
      // carga: una bola de frío que crece en la parábola antes de disparar
      const carga = mesh(new THREE.SphereGeometry(0.16, 14, 10), glow(0xbff2ff, 2.2, { transparent: true, opacity: 0.85, additive: true, depthWrite: false }), rayo, [0.86, 0, 0]);
      carga.userData.noOutline = true; carga.visible = false;
      const halo = mesh(new THREE.TorusGeometry(0.3, 0.03, 6, 24), glow(0x8fe4ff, 2.4, { transparent: true, opacity: 0.8, additive: true, depthWrite: false }), rayo, [0.66, 0, 0], [0, Math.PI / 2, 0]);
      halo.userData.noOutline = true; halo.visible = false;
      return { muzzle, bob, punta, disparo(k) {
        const c = smooth(0, 0.36, k) * (1 - smooth(0.4, 0.5, k));
        carga.visible = c > 0.02; carga.scale.setScalar(0.3 + c * 1.5); carga.material.opacity = 0.5 + c * 0.45;
        halo.visible = c > 0.05; halo.scale.setScalar(0.6 + c * 0.6); halo.rotation.x = k * 20;
        bob.forEach((b) => b.scale.setScalar(1 + c * 0.35));
        punta.scale.set(1.6 + Math.sin(k * Math.PI) * 1.5, 0.8, 0.8); rayo.position.x = 0.34 - (k > 0.4 && k < 0.55 ? 0.12 : 0);
      } };
    },
    brazoAtras(h, M) { // puño con púas de hielo
      mesh(new THREE.SphereGeometry(0.3, 18, 14), M.acento, h);
      // brazo largo con el puño apoyado en el suelo (andar de gorila)
      mesh(capsule(0.17, 0.8), M.placaLisa, h, [0.1, -0.6, 0], [0, 0, 0.18]);
      pelaje(h, [0.1, -0.6, 0], 0.18, 0.8, 0.18, 5, 72);
      mesh(new THREE.SphereGeometry(0.18, 14, 10), M.acento, h, [0.2, -1.08, 0]);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; mesh(new THREE.SphereGeometry(0.1, 10, 8), toon(0xe2d4bc), h, [0.24 + Math.cos(a) * 0.16, -1.2, Math.sin(a) * 0.16]); } // puño de pelaje
      const puno = group(h, [0.3, -1.46, 0]);
      mesh(roundedBox(0.56, 0.46, 0.5, 0.14, 3), M.placaLisa, puno);
      const R = R1(9);
      for (let i = 0; i < 5; i++) { const c = mesh(new THREE.ConeGeometry(0.06, 0.3, 6), toon(0xa8e4ff, { rim: 0xffffff, rimStrength: 0.7 }), puno, [0.15 + R() * 0.1, 0.1 - i * 0.07, -0.15 + i * 0.075], [0, 0, -1.2 - R() * 0.4]); c.userData.outlineThickness = 0.008; }
      return { puno, invocar(k) { puno.rotation.z = -k * 0.6; } };
    },
    extras(Z, M) {
      // pelaje en hombros y pantorrillas: se lee "yeti peludo"
      pelaje(Z.hombroF, [0, 0.1, 0], 0.3, 0.1, 0, 5, 73, true);
      pelaje(Z.hombroA, [0, 0.1, 0], 0.3, 0.1, 0, 5, 74, true);
      Z.loco.piernas.forEach((p, i) => pelaje(p.rodilla, [0, -0.3, 0], 0.22, 0.4, 0, 5, 75 + i));
    },
    anim(Z, accion, k, at, t) {
      if (accion !== 'shoot') Z.armaF.bob.forEach((b, i) => b.scale.setScalar(1 + Math.sin(t * 7 - i * 1.2) * 0.12));
      Z.armaF.punta.rotation.x = t * 3;
      Z.torso.rotation.z += -0.08; // encorvado hacia delante, como un yeti
    },
  });
}

// ================================================================ 8 · ZOMBOT DRAGÓN DE HIERRO
// Dragón de hierro remachado: cuello y cabeza con mandíbula que se abre y garganta encendida, alas de murciélago
// con costillas de metal, cola con púas, escudo heráldico y maza con cadena. El piloto (con corona) va en el lomo.
export function dragon() {
  return zombot({
    mundo: 8, locomocion: 'piernas', oxido: 8, textoX: 0.55, adelante: 0.65, // corrido hacia el tablero: el ala no se corta
    pierna: { grosor: 1.1, pie: 'garra', alto: 1.2 },
    colores: { base: 0x62666f, oscuro: 0x3a2a22, acento: 0x9a2a22, luz: 0xff7a20, uniforme: 0x6a2a3a, rim: 0xffe0c0 },
    chasis(torso, M) {
      const lomo = mesh(new THREE.SphereGeometry(0.75, 28, 18), M.placa, torso, [-0.05, 0.45, 0], null, [1.25, 0.85, 0.95]);
      lomo.userData.outlineThickness = 0.016;
      // placas del lomo (crestas)
      for (let i = 0; i < 5; i++) mesh(new THREE.ConeGeometry(0.1, 0.28, 4), M.acento, torso, [-0.7 + i * 0.12, 0.98 - Math.abs(i - 2) * 0.04, 0.45], [0, 0, 0.3]);
      // cuello y cabeza
      const cuello = group(torso, [0.75, 0.75, -0.1], [0, 0, -0.5]);
      for (let i = 0; i < 3; i++) mesh(new THREE.SphereGeometry(0.24 - i * 0.02, 16, 12), i % 2 ? M.base : M.placaLisa, cuello, [i * 0.22, 0, 0]);
      const cabeza = group(cuello, [0.72, 0.05, 0], [0, 0, 0.75]);
      const mHierro = M.placaLisa;
      mesh(roundedBox(0.6, 0.26, 0.42, 0.1, 3), mHierro, cabeza, [0.15, 0.06, 0]);
      mesh(roundedBox(0.3, 0.16, 0.32, 0.06, 2), mHierro, cabeza, [0.5, 0.02, 0]); // hocico
      for (const z of [-0.08, 0.08]) mesh(new THREE.SphereGeometry(0.03, 8, 6), toon(0x1a1a1a), cabeza, [0.65, 0.07, z]).userData.noOutline = true; // narinas
      const mOjo = glow(0xffc030, 3);
      for (const z of [-0.2, 0.2]) {
        const ojo = mesh(new THREE.SphereGeometry(0.06, 12, 10), mOjo, cabeza, [0.2, 0.16, z], null, [1, 0.6, 0.6]); ojo.userData.noOutline = true;
        mesh(roundedBox(0.16, 0.04, 0.08, 0.02, 1), M.oscuro, cabeza, [0.2, 0.22, z], [z > 0 ? 0.3 : -0.3, 0, -0.2]);
        mesh(new THREE.ConeGeometry(0.05, 0.35, 8), toon(0xe8dcc0), cabeza, [-0.1, 0.25, z], [z > 0 ? 0.4 : -0.4, 0, 1.0]); // cuernos
      }
      for (let i = 0; i < 5; i++) for (const z of [-0.14, 0.14]) mesh(new THREE.ConeGeometry(0.025, 0.08, 6), M.hueso, cabeza, [0.35 + i * 0.07, -0.06, z], [Math.PI, 0, 0]).userData.noOutline = true;
      const mand = group(cabeza, [0.0, -0.06, 0]);
      mesh(roundedBox(0.62, 0.1, 0.36, 0.05, 2), M.base, mand, [0.3, -0.05, 0]);
      for (let i = 0; i < 4; i++) for (const z of [-0.12, 0.12]) mesh(new THREE.ConeGeometry(0.022, 0.07, 6), M.hueso, mand, [0.35 + i * 0.08, 0.02, z]).userData.noOutline = true;
      const fuego = mesh(new THREE.SphereGeometry(0.1, 12, 10), glow(0xffa030, 3), cabeza, [0.35, -0.04, 0], null, [2, 0.6, 1]); fuego.userData.noOutline = true;
      const llama = mesh(new THREE.ConeGeometry(0.2, 0.9, 14, 1, true), glow(0xff8020, 2, { transparent: true, opacity: 0.7, additive: true, depthWrite: false }), cabeza, [1.1, -0.05, 0], [0, 0, Math.PI / 2]); llama.userData.noOutline = true;
      const muzzle = new THREE.Object3D(); muzzle.position.set(0.7, -0.04, 0); cabeza.add(muzzle);
      // remaches dorados en el lomo y el cuello (lado cámara)
      const mRemache = toon(0xd8a83a, { rim: 0xfff4c0, rimStrength: 0.6 });
      for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; mesh(new THREE.SphereGeometry(0.035, 8, 6), mRemache, torso, [-0.05 + Math.sin(a) * 0.9, 0.45 + Math.cos(a) * 0.52, -0.62]).userData.noOutline = true; }
      for (let i = 0; i < 3; i++) mesh(new THREE.SphereGeometry(0.03, 8, 6), mRemache, cuello, [i * 0.22, 0.05, -0.22]).userData.noOutline = true;
      return { cabina: [-0.35, 0.92, 0], hombroF: [0.35, 0.4, -0.78], hombroA: [0.35, 0.4, 0.78], cuello, cabeza, mand, fuego, llama, muzzle, mOjo };
    },
    sombrero(cabeza, M) { // corona
      const oro = toon(0xe8b830, { rim: 0xfff4c0, rimStrength: 0.6 });
      mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.12, 20, 1, true), oro, cabeza, [-0.02, 0.27, 0], [0, 0, -0.1]).material.side = THREE.DoubleSide;
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; mesh(new THREE.ConeGeometry(0.05, 0.14, 4), oro, cabeza, [-0.02 + Math.cos(a) * 0.22, 0.39, Math.sin(a) * 0.22], [0, 0, -0.1]); }
      mesh(new THREE.SphereGeometry(0.04, 10, 8), toon(0xc8202a), cabeza, [0.2, 0.28, 0]).userData.noOutline = true;
    },
    armaFrente(h, M) { // escudo heráldico
      rotula(h, M, 0.22);
      mesh(capsule(0.12, 0.35), M.placaLisa, h, [0.1, -0.3, 0], [0, 0, 0.3]);
      const esc = group(h, [0.42, -0.6, -0.36], [0, 0.25, 0]);
      const blason = paintedTexture('zb_blason', 256, (g, S) => {
        g.fillStyle = '#9a2a22'; g.fillRect(0, 0, S, S); g.fillStyle = '#e8b830'; g.fillRect(S * 0.44, 0, S * 0.12, S); g.fillRect(0, S * 0.38, S, S * 0.12);
        g.fillStyle = '#2a2a2a'; g.beginPath(); g.arc(S * 0.5, S * 0.44, S * 0.17, 0, 7); g.fill();
        g.fillStyle = '#d8e8b0'; g.beginPath(); g.arc(S * 0.5, S * 0.42, S * 0.12, 0, 7); g.fill();
        g.fillStyle = '#2a2a2a'; g.beginPath(); g.arc(S * 0.46, S * 0.41, S * 0.03, 0, 7); g.arc(S * 0.55, S * 0.41, S * 0.035, 0, 7); g.fill();
      });
      const sh = new THREE.Shape(); sh.moveTo(-0.32, 0.35); sh.lineTo(0.32, 0.35); sh.lineTo(0.32, -0.05); sh.quadraticCurveTo(0.3, -0.35, 0, -0.5); sh.quadraticCurveTo(-0.3, -0.35, -0.32, -0.05); sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
      // UV planas para el blasón
      { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 0.35) / 0.7, (p.getY(i) + 0.52) / 0.9); }
      mesh(g, toon(0xffffff, { map: blason }), esc, [0, 0, -0.04], [0, Math.PI, 0]);
      return { muzzle: null };
    },
    brazoAtras(h, M) { // maza con cadena
      rotula(h, M, 0.22);
      mesh(capsule(0.12, 0.35), M.placaLisa, h, [0.12, -0.3, 0], [0, 0, 0.5]);
      const mano = group(h, [0.35, -0.6, 0]);
      mesh(roundedBox(0.2, 0.18, 0.2, 0.05, 1), M.oscuro, mano);
      mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 10), toon(0x6a4a2a), mano, [0.15, 0.05, 0], [0, 0, -1.2]);
      const pend = group(mano, [0.33, 0.12, 0]);
      for (let i = 0; i < 4; i++) mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 10), M.metal, pend, [0, -0.05 - i * 0.065, 0], [0, i % 2 ? Math.PI / 2 : 0, 0]).userData.noOutline = true;
      const bola = group(pend, [0, -0.42, 0]);
      mesh(new THREE.IcosahedronGeometry(0.17, 1), toon(0x3a3a3e, { rim: 0xffffff, rimStrength: 0.5 }), bola);
      for (let i = 0; i < 12; i++) { const v = new THREE.Vector3().setFromSphericalCoords(0.17, Math.acos(1 - 2 * (i + 0.5) / 12), i * 2.4); const c = mesh(new THREE.ConeGeometry(0.035, 0.12, 6), M.metal, bola, v.toArray()); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()); c.position.addScaledVector(v.clone().normalize(), 0.05); }
      return { pend, invocar(k) { pend.rotation.z = -k * 0.9; } };
    },
    extras(Z, M) {
      const t = Z.torso;
      // alas de murciélago
      const forma = new THREE.Shape();
      forma.moveTo(0, 0); forma.lineTo(1.3, 0.55); forma.quadraticCurveTo(1.15, 0.2, 1.25, -0.1); forma.quadraticCurveTo(0.95, 0.0, 0.85, -0.3); forma.quadraticCurveTo(0.6, -0.15, 0.45, -0.45); forma.quadraticCurveTo(0.3, -0.2, 0, -0.25); forma.closePath();
      // membrana de dos caras simples (no DoubleSide): con DoubleSide la cara de atrás se iluminaba casi blanca
      const mMemb = toon(0x6a2a2a, { rim: 0xffb080, rimStrength: 0.15 });
      const gMemb = new THREE.ShapeGeometry(forma, 6);
      const gMembAtras = gMemb.clone(); gMembAtras.translate(0, 0, -0.004);
      { const ix = gMembAtras.index.array; for (let i = 0; i < ix.length; i += 3) { const k = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = k; }
        const n = gMembAtras.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0, -1); }
      Z.alas = [];
      for (const s of [-1, 1]) {
        const ala = group(t, [-0.05, 0.95, s * 0.45], [0, s > 0 ? -2.05 : 1.5, 0]); // el ala de atrás barre hacia adelante: no se sale por la derecha
        const in2 = group(ala, [0, 0, 0], [s > 0 ? 1.05 : 0.4, 0, 0.55]); if (s > 0) in2.scale.setScalar(0.8); // ala de atrás más chica y pegada // el ala de adelante muestra la membrana (no de canto) in2.scale.setScalar(1.3); // alas más chicas y paradas: no se salen del borde
        mesh(gMemb, mMemb, in2); mesh(gMembAtras, mMemb, in2);
        for (const [x, y] of [[1.3, 0.55], [1.25, -0.1], [0.85, -0.3], [0.45, -0.45]]) { const l = Math.hypot(x, y); const c = mesh(new THREE.CylinderGeometry(0.02, 0.035, l, 6), M.base, in2, [x / 2, y / 2, 0.01], [0, 0, -Math.atan2(x, y)]); c.userData.noOutline = true; }
        mesh(new THREE.ConeGeometry(0.04, 0.16, 6), M.hueso, in2, [1.35, 0.62, 0], [0, 0, -1.0]);
        Z.alas.push({ ala, s });
      }
      // cola con púas
      Z.cola = [];
      let padre = group(t, [-0.9, 0.3, 0], [0, 0, 2.5]); // cola baja y recogida: no se sale por la derecha
      for (let i = 0; i < 6; i++) {
        const s = group(padre, i ? [0, 0.22, 0] : [0, 0, 0]);
        mesh(new THREE.SphereGeometry(0.16 - i * 0.02, 12, 10), i % 2 ? M.placaLisa : M.base, s, [0, 0.1, 0], null, [1, 1.3, 1]);
        mesh(new THREE.ConeGeometry(0.04, 0.12, 4), M.acento, s, [-0.1 + i * 0.01, 0.1, 0], [0, 0, 1.2]);
        Z.cola.push(s); padre = s;
      }
      mesh(new THREE.ConeGeometry(0.12, 0.25, 4), M.acento, padre, [0, 0.3, 0]);
    },
    anim(Z, accion, k, at, t) {
      const c = Z.ch;
      // el fuego sale con el golpe (k ≥ 0.38), después de la carga
      const kf = accion === 'shoot' ? Math.max(0, (k - 0.38) / 0.62) : 0;
      const fuego = kf > 0 ? Math.sin(Math.min(1, kf * 1.3) * Math.PI) : 0;
      const abre = Math.max(fuego * 0.6, accion === 'shoot' ? 0.3 * smooth(0, 0.3, k) * (1 - smooth(0.45, 0.6, k)) : 0); // boca entreabierta mientras carga
      c.mand.rotation.z = -0.08 - abre - Math.abs(Math.sin(t * 1.5)) * 0.05;
      c.cuello.rotation.z = -0.5 + Math.sin(t * 1.1) * 0.06 - fuego * 0.25;
      c.llama.visible = fuego > 0.3; c.llama.scale.set(1, fuego * (1 + Math.sin(t * 40) * 0.1), 1);
      c.fuego.scale.set(2 + fuego * 2, 0.6 + fuego, 1);
      // ojos y garganta a media luz en reposo; a pleno sólo al disparar
      const luz = accion === 'shoot' ? 0.5 + 0.5 * smooth(0, 0.3, k) : 0.5;
      c.mOjo.color.setHex(0xffc030).multiplyScalar(3 * luz); c.fuego.material.color.setHex(0xffa030).multiplyScalar(3 * luz);
      const aleteo = accion === 'summon' ? k * 0.6 : 0;
      if (accion === 'summon') { Z.hombroA.rotation.z *= 0.7; c.mand.rotation.z -= k * 0.5; } // ruge y alza el mangual sin esconderlo
      Z.alas.forEach(({ ala, s }) => (ala.rotation.x = s * (Math.sin(t * (accion === 'walk' ? 4 : 1.5)) * 0.12 + aleteo)));
      Z.cola.forEach((s, i) => (s.rotation.z = (i ? -0.25 : 0) + Math.sin(t * 2 - i * 0.6) * 0.12));
    },
  });
}

// ================================================================ 9 · ZOMBOT ROCKSTAR
// Torre de amplificadores con parlantes que laten, reflectores en los hombros, botas de plataforma con estrella,
// guitarra eléctrica en V gigante y la otra mano haciendo cuernitos. Piloto con cresta fucsia y anteojos de estrella.
export function rockstar() {
  return zombot({
    mundo: 9, locomocion: 'ruedas', oxido: 1, rimFuerza: 0.75, adelante: 0.3, // torre de amplis rodando sobre su baúl de gira
    colores: { base: 0x3a3048, oscuro: 0x1c1822, acento: 0xff3aa8, luz: 0xff40c0, uniforme: 0x1a1a1a, ojos: 0xff60e0, rim: 0xff58d0, vidrio: 0xffd0f4 },
    chasis(torso, M) {
      const tela = paintedTexture('zb_ampli', 256, (g, S) => {
        g.fillStyle = '#1c181e'; g.fillRect(0, 0, S, S);
        g.strokeStyle = 'rgba(255,255,255,0.07)'; g.lineWidth = 1; for (let i = -S; i < S * 2; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + S, S); g.stroke(); g.beginPath(); g.moveTo(i, S); g.lineTo(i + S, 0); g.stroke(); }
        g.fillStyle = '#e8c860'; g.font = `italic bold ${S * 0.13}px serif`; g.textAlign = 'center'; g.fillText('Zombot', S / 2, S * 0.14);
        g.fillStyle = '#ff40c0'; g.beginPath(); const z = [[0.78, 0.2], [0.7, 0.42], [0.76, 0.42], [0.68, 0.62], [0.84, 0.36], [0.77, 0.36], [0.83, 0.2]]; g.moveTo(z[0][0] * S, z[0][1] * S); for (const [x, y] of z) g.lineTo(x * S, y * S); g.fill();
      });
      // torre de amplificadores: gabinete grande abajo (dos parlantes) y el cabezal más chico arriba, torcido
      const mTolex = toon(0x3a2f48, { rim: 0xff58d0, rimStrength: 0.75 }); M.tinte.push(mTolex); // se tiñe al invocar
      mesh(roundedBox(1.3, 0.92, 1.62, 0.1, 2), mTolex, torso, [0, 0.3, 0]);
      const cab = group(torso, [-0.05, 0.98, 0], [0, 0.1, 0.04]);
      mesh(roundedBox(1.0, 0.44, 1.3, 0.08, 2), mTolex, cab);
      const panel = paintedTexture('zb_cabezal', 256, (g, S) => {
        g.fillStyle = '#1c181e'; g.fillRect(0, 0, S, S);
        g.fillStyle = '#e8c860'; g.font = `italic bold ${S * 0.3}px serif`; g.textAlign = 'center'; g.fillText('Zombot', S * 0.42, S * 0.62);
        g.fillStyle = '#ff40c0'; g.beginPath(); const z = [[0.86, 0.12], [0.78, 0.5], [0.85, 0.5], [0.76, 0.9], [0.95, 0.4], [0.87, 0.4], [0.93, 0.12]]; g.moveTo(z[0][0] * S, z[0][1] * S); for (const [x, y] of z) g.lineTo(x * S, y * S); g.fill();
      });
      mesh(new THREE.PlaneGeometry(0.92, 0.36), toon(0xffffff, { map: panel, rimStrength: 0 }), cab, [0, 0, -0.655], [0, Math.PI, 0]).userData.noOutline = true;
      for (let i = 0; i < 5; i++) mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 12), toon(0xe8c860), cab, [0.3, 0.24, -0.45 + i * 0.2]);
      // calcomanía de estrella en el cabezal
      const est = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.05 : 0.11; i ? est.lineTo(Math.cos(a) * r, Math.sin(a) * r) : est.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      mesh(new THREE.ShapeGeometry(est), toon(0xffe040, { rimStrength: 0 }), cab, [-0.38, 0.05, -0.66], [0, Math.PI, 0.2]).userData.noOutline = true;
      // LEDs de neón en los bordes del frente del gabinete
      const led = glow(0x40f0ff, 2.4);
      for (const y of [-0.14, 0.74]) mesh(new THREE.BoxGeometry(1.25, 0.035, 0.035), led, torso, [0, y, -0.82]).userData.noOutline = true;
      for (const x of [-0.63, 0.63]) mesh(new THREE.BoxGeometry(0.035, 0.9, 0.035), glow(0xff40c0, 2.4), torso, [x, 0.3, -0.82]).userData.noOutline = true;
      const rejilla = paintedTexture('zb_ampli2', 256, (g, S) => {
        g.fillStyle = '#1c181e'; g.fillRect(0, 0, S, S);
        g.strokeStyle = 'rgba(255,255,255,0.07)'; g.lineWidth = 1; for (let i = -S; i < S * 2; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + S, S); g.stroke(); g.beginPath(); g.moveTo(i, S); g.lineTo(i + S, 0); g.stroke(); }
      });
      mesh(new THREE.PlaneGeometry(1.18, 0.8), toon(0xffffff, { map: rejilla, rimStrength: 0 }), torso, [0, 0.3, -0.815], [0, Math.PI, 0]).userData.noOutline = true;
      // esquineros metálicos
      for (const x of [-0.62, 0.62]) for (const y of [-0.13, 0.73]) mesh(roundedBox(0.1, 0.1, 1.66, 0.03, 1), M.metal, torso, [x, y, 0]);
      // parlantes (lado cámara): dos grandes en el gabinete y uno chico en el cabezal
      const conos = [];
      for (const [x, y, r, pad] of [[-0.3, 0.3, 0.27, torso], [0.3, 0.3, 0.27, torso]]) {
        const pa = group(pad, [x, y, -0.83]);
        mesh(new THREE.TorusGeometry(r, 0.035, 8, 24), M.metal, pa);
        const cono = group(pa);
        mesh(new THREE.ConeGeometry(r * 0.95, 0.12, 24, 1, true), toon(0x2a2a2c, { side: THREE.DoubleSide }), cono, [0, 0, 0.04], [-Math.PI / 2, 0, 0]);
        mesh(new THREE.SphereGeometry(r * 0.3, 12, 10), toon(0x444448), cono, [0, 0, 0.0], null, [1, 1, 0.5]);
        conos.push(cono);
      }
      // tachas sobre el cabezal
      for (let i = 0; i < 8; i++) mesh(new THREE.ConeGeometry(0.03, 0.07, 6), M.metal, cab, [-0.42 + i * 0.12, 0.25, -0.55]).userData.noOutline = true;
      return { cabina: [-0.05, 1.2, 0], hombroF: [0.5, 0.62, -0.92], hombroA: [0.1, 0.62, 0.92], conos };
    },
    sombrero(cabeza, M) { // cresta y anteojos de estrella
      for (let i = 0; i < 6; i++) mesh(new THREE.ConeGeometry(0.05, 0.3 - Math.abs(i - 2.5) * 0.05, 8), toon(0xff3aa8, { rim: 0xffd0f0, rimStrength: 0.5 }), cabeza, [0.18 - i * 0.08, 0.32 - Math.abs(i - 2.5) * 0.02, 0], [0, 0, 0.5 - i * 0.18]);
      const est = new THREE.Shape();
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.04 : 0.09; i ? est.lineTo(Math.cos(a) * r, Math.sin(a) * r) : est.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      const mGafas = toon(0xff3aa8, { rimStrength: 0.4 });
      const g = new THREE.ExtrudeGeometry(est, { depth: 0.02, bevelEnabled: false });
      // anteojos de estrella subidos a la frente: los ojos quedan a la vista
      for (const z of [-0.1, 0.1]) mesh(g, mGafas, cabeza, [0.2, 0.24, z], [0, Math.PI / 2 + 0.35, -0.6]);
      mesh(new THREE.BoxGeometry(0.02, 0.02, 0.1), mGafas, cabeza, [0.21, 0.25, 0]);
    },
    armaFrente(h, M) { // guitarra en V
      mesh(new THREE.SphereGeometry(0.24, 16, 12), M.acento, h);
      mesh(capsule(0.12, 0.38), M.base, h, [0.12, -0.32, 0], [0, 0, 0.6]);
      const gt = group(h, [0.25, -0.62, -0.2], [0, 0, 0.5]);
      const v = new THREE.Shape(); v.moveTo(0, 0); v.lineTo(-0.7, 0.42); v.lineTo(-0.62, 0.14); v.lineTo(-0.25, 0); v.lineTo(-0.62, -0.14); v.lineTo(-0.7, -0.42); v.closePath();
      const cuerpo = new THREE.ExtrudeGeometry(v, { depth: 0.08, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 });
      cuerpo.translate(0, 0, -0.04);
      mesh(cuerpo, toon(0xe8202a, { rim: 0xffd0d0, rimStrength: 0.5 }), gt, [0, 0, 0]);
      mesh(new THREE.BoxGeometry(0.85, 0.07, 0.04), toon(0x3a2418), gt, [0.38, 0, 0]);
      mesh(roundedBox(0.2, 0.1, 0.05, 0.02, 1), toon(0x1a1a1a), gt, [0.88, 0.02, 0], [0, 0, 0.2]);
      for (const y of [-0.02, 0, 0.02]) mesh(new THREE.BoxGeometry(1.2, 0.004, 0.004), M.metal, gt, [0.25, y, -0.06]).userData.noOutline = true;
      mesh(new THREE.BoxGeometry(0.06, 0.18, 0.02), M.metal, gt, [-0.2, 0, -0.06]).userData.noOutline = true;
      const muzzle = new THREE.Object3D(); muzzle.position.set(0.95, 0, 0); gt.add(muzzle);
      const destello = mesh(new THREE.SphereGeometry(0.16, 12, 10), glow(0xfff0fa, 3), gt, [1.05, 0.02, 0]); destello.userData.noOutline = true; destello.visible = false;
      const onda = mesh(new THREE.TorusGeometry(0.3, 0.035, 6, 28), glow(0xff40c0, 2.4, { transparent: true, opacity: 0.9, additive: true, depthWrite: false }), gt, [1.1, 0.02, 0], [0, Math.PI / 2, 0]); onda.userData.noOutline = true; onda.visible = false;
      return { muzzle, gt, disparo(k) {
        // apunta la guitarra como un rifle hacia los carriles: destello y onda de sonido
        const ap = smooth(0, 0.25, k) * (1 - smooth(0.75, 1, k));
        gt.rotation.z = 0.5 - ap * 1.15; gt.rotation.x = k > 0.3 && k < 0.7 ? Math.sin(k * 60) * 0.06 : 0;
        destello.visible = k > 0.3 && k < 0.42;
        onda.visible = k > 0.3 && k < 0.8; const w = Math.max(0, (k - 0.3) / 0.5); onda.position.x = 1.1 + w * 0.9; onda.scale.setScalar(1 + w * 2); onda.material.opacity = 0.9 * (1 - w);
      } };
    },
    brazoAtras(h, M) { // cuernitos
      mesh(new THREE.SphereGeometry(0.24, 16, 12), M.acento, h);
      mesh(capsule(0.12, 0.38), M.base, h, [0.12, -0.32, 0], [0, 0, 0.3]);
      const mano = group(h, [0.3, -0.72, 0], [0, 0, 0.2]);
      mesh(roundedBox(0.24, 0.22, 0.22, 0.07, 2), M.base, mano);
      for (const z of [-0.07, 0.07]) mesh(capsule(0.035, 0.18), M.base, mano, [0.05, 0.22, z], [0, 0, -0.15]);
      for (let i = 0; i < 4; i++) mesh(new THREE.ConeGeometry(0.02, 0.05, 6), M.metal, mano, [0.12, 0.05 - i * 0.04, -0.12]).userData.noOutline = true;
      return { mano, invocar(k) { mano.rotation.z = 0.2 + k * 0.6; } };
    },
    extras(Z, M) {
      Z.focos = [];
      for (const h of [Z.hombroF, Z.hombroA]) {
        const f = group(h, [-0.05, 0.28, 0], [0, 0, -0.5]);
        mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.2, 14), M.oscuro, f);
        mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 14), glow(0xfff0f8, 1.3), f, [0, 0.11, 0]).userData.noOutline = true;
        Z.focos.push(f);
      }
    },
    anim(Z, accion, k, at, t) {
      const golpe = Math.pow(Math.abs(Math.sin(t * 4.2)), 6) * (accion === 'shoot' ? 0.5 : 0.18) + (accion === 'summon' ? Math.abs(Math.sin(at * 14)) * 0.5 : 0);
      Z.ch.conos.forEach((c) => { c.position.z = -golpe * 0.25; c.scale.setScalar(1 + golpe * 0.5); });
      Z.focos.forEach((f, i) => (f.rotation.x = Math.sin(t * 1.3 + i * 2) * 0.3));
      Z.piloto.cabeza.rotation.z += accion === 'shoot' ? Math.sin(t * 16) * 0.12 : 0;
      if (accion === 'summon') Z.hombroF.rotation.z *= 0.5; // la guitarra no tapa la cara
      if (accion === 'shoot' && k < 0.3) Z.hombroF.rotation.z += Math.sin(at * 20 * Math.PI * 2) * 0.15 * (1 - smooth(0.24, 0.3, k)); // rasgueo de carga
    },
  });
}

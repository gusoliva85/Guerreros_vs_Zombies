// Zombots de los Mundos 4–6: Escorpión (desierto), Omega (futuro) y Kraken (puerto).
import * as THREE from 'three';
import { zombot, mesh, group, roundedBox, capsule, toon, glow, R1, rotula, smooth } from './_zombot_kit.js';
import { stripeTexture } from '../environment/texturas.js';
import { paintedTexture } from '../../core/toon.js';

/** Pinza de dos mandíbulas (la de abajo se abre). Devuelve { abrir(k) }. */
function pinza(padre, M, mat, escala = 1) {
  const p = group(padre, [0, 0, 0], null);
  p.scale.setScalar(escala);
  mesh(roundedBox(0.32, 0.26, 0.28, 0.08, 2), mat, p);
  const sup = group(p, [0.12, 0.05, 0]);
  const g = new THREE.ConeGeometry(0.11, 0.5, 12); g.rotateZ(-Math.PI / 2); g.scale(1, 0.7, 1);
  mesh(g, mat, sup, [0.25, 0.03, 0], [0, 0, 0.18]);
  const inf = group(p, [0.12, -0.06, 0]);
  mesh(g, M.oscuro, inf, [0.2, -0.02, 0], [0, 0, -0.15], [0.8, 0.8, 0.8]);
  for (let i = 0; i < 3; i++) mesh(new THREE.ConeGeometry(0.02, 0.06, 6), M.hueso, sup, [0.15 + i * 0.09, -0.06, 0], [0, 0, Math.PI]).userData.noOutline = true;
  return { p, abrir(k) { sup.rotation.z = 0.15 + k * 0.4; inf.rotation.z = -0.1 - k * 0.55; } };
}

// ================================================================ 4 · ZOMBOT ESCORPIÓN
// Escorpión mecánico de seis patas color arena: caparazón de placas, dos pinzas y una cola segmentada que se
// arquea por encima de la cabina con un aguijón-cañón brillante. Piloto con antiparras y pañuelo.
export function escorpion() {
  return zombot({
    mundo: 4, locomocion: 'patas6', oxido: 5,
    colores: { base: 0x8a4a2c, oscuro: 0x3a2418, acento: 0xd8a050, luz: 0xff7a20, uniforme: 0xb8a070, rim: 0xffd8a8 },
    chasis(torso, M) {
      const cap = mesh(new THREE.SphereGeometry(0.8, 28, 18), M.placa, torso, [0, 0.12, 0], null, [1.15, 0.5, 0.85]);
      cap.userData.outlineThickness = 0.016;
      // placas segmentadas del lomo
      for (let i = 0; i < 4; i++) mesh(new THREE.SphereGeometry(0.5 - i * 0.06, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.placaLisa, torso, [-0.15 - i * 0.22, 0.3 - i * 0.03, 0], [0, 0, 0.35], [0.5, 0.5, 1.15]);
      // calavera de vaca en el frente y bidones a los costados
      const cal = group(torso, [0.88, 0.18, -0.05], [0, Math.PI / 2, 0]);
      mesh(roundedBox(0.26, 0.22, 0.12, 0.06, 2), M.hueso, cal);
      for (const x of [-0.06, 0.06]) mesh(new THREE.SphereGeometry(0.035, 8, 6), toon(0x2a1a10), cal, [x, 0.03, 0.06]).userData.noOutline = true;
      for (const s of [-1, 1]) mesh(new THREE.ConeGeometry(0.035, 0.28, 8), M.hueso, cal, [s * 0.2, 0.1, 0], [0, 0, -s * 1.1]);
      for (const x of [-0.45, 0.0]) {
        const b = group(torso, [x, 0.0, -0.78]);
        mesh(roundedBox(0.22, 0.3, 0.12, 0.03, 2), toon(0x4a6a32), b);
        mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.05, 8), M.oscuro, b, [0.06, 0.17, 0]);
      }
      return { cabina: [0.2, 0.42, 0], hombroF: [0.6, 0.05, -0.55], hombroA: [0.6, 0.05, 0.55] };
    },
    sombrero(cabeza, M) { // antiparras y pañuelo del desierto
      mesh(new THREE.TorusGeometry(0.255, 0.025, 6, 24), toon(0x5a3a22), cabeza, [-0.02, 0.2, 0], [Math.PI / 2, 0.45, 0]);
      for (const z of [-0.09, 0.09]) { // antiparras subidas a la frente: los ojos quedan a la vista
        const l = group(cabeza, [0.13, 0.27, z], [0, 0, 0.5]);
        mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 14), M.metal, l, null, [0, 0, Math.PI / 2]);
        mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.01, 14), glow(0xffb050, 1.4), l, [0.035, 0, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
      }
      // pañuelo anudado al cuello (no tapa la boca) con la punta colgando
      mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 20), toon(0xc84a2a), cabeza, [-0.02, -0.25, 0], [Math.PI / 2, 0, 0]);
      mesh(new THREE.ConeGeometry(0.09, 0.16, 4), toon(0xc84a2a), cabeza, [0.14, -0.33, -0.08], [Math.PI, 0, 0.3]);
    },
    armaFrente(h, M) {
      rotula(h, M, 0.16);
      const b1 = group(h, [0, 0, 0], [0, 0.5, 0.3]);
      mesh(capsule(0.09, 0.35), M.placaLisa, b1, [0.25, 0, 0], [0, 0, Math.PI / 2]);
      const pz = group(b1, [0.55, 0, 0], [0, -0.3, -0.2]);
      const P = pinza(pz, M, M.base, 1.2);
      const muzzle = new THREE.Object3D(); muzzle.position.x = 0.8; pz.add(muzzle);
      return { muzzle, disparo(k) { P.abrir(k > 0.2 && k < 0.6 ? 1 : 0.2); } };
    },
    brazoAtras(h, M) {
      rotula(h, M, 0.16);
      const b1 = group(h, [0, 0, 0], [0, -0.5, 0.3]);
      mesh(capsule(0.09, 0.35), M.placaLisa, b1, [0.25, 0, 0], [0, 0, Math.PI / 2]);
      const pz = group(b1, [0.55, 0, 0], [0, 0.3, -0.2]);
      const P = pinza(pz, M, M.base, 1.05);
      return { invocar(k) { P.abrir(0.2 + k * 0.8); } };
    },
    extras(Z, M) {
      // cola de 8 segmentos arqueada sobre la cabina
      const segs = [];
      let padre = group(Z.torso, [-0.85, 0.25, 0], [0, 0, 0.7]);
      for (let i = 0; i < 8; i++) {
        const r = 0.2 - i * 0.015;
        const s = group(padre, i ? [0, 0.27, 0] : [0, 0, 0]);
        mesh(new THREE.SphereGeometry(r, 16, 12), i % 2 ? M.placaLisa : M.base, s, [0, 0.13, 0], null, [1, 1.1, 1]);
        mesh(new THREE.TorusGeometry(r * 0.95, 0.02, 6, 16), M.oscuro, s, [0, 0.24, 0], [Math.PI / 2, 0, 0]).userData.noOutline = true;
        segs.push(s); padre = s;
      }
      const agu = group(padre, [0, 0.3, 0]);
      mesh(new THREE.SphereGeometry(0.15, 14, 12), M.acento, agu, [0, 0.05, 0]);
      mesh(new THREE.ConeGeometry(0.08, 0.42, 12), M.oscuro, agu, [0, 0.3, 0]);
      const brillo = mesh(new THREE.ConeGeometry(0.05, 0.16, 10), M.luz, agu, [0, 0.42, 0]); brillo.userData.noOutline = true;
      // estallido del aguijón al picar (solo en el golpe)
      const estallido = mesh(new THREE.SphereGeometry(0.09, 14, 12), glow(0xffb040, 2.6, { transparent: true, opacity: 0.8 }), agu, [0, 0.62, 0]);
      estallido.userData.noOutline = true; estallido.visible = false;
      Z.cola = segs; Z.aguijon = brillo; Z.estallido = estallido;
    },
    anim(Z, accion, k, at, t) {
      // disparo en dos tiempos bien distintos:
      //  carga (k 0–0.26): la cola se echa atrás y se enrosca apretada, el aguijón brilla cargando
      //  picotazo (k 0.26–0.6): la cola se estira y latiguea por encima de la cabina, aguijón adelante con estallido
      // latigazo de la base de la cola (grados, + = hacia delante): recogida −15° (k 0–0.30), golpe +55° (0.30–0.40),
      // rebote −8° y vuelta al reposo
      const sh = accion === 'shoot';
      const carga = sh ? smooth(0, 0.30, k) * (1 - smooth(0.30, 0.36, k)) : 0;
      const pica = sh ? smooth(0.30, 0.40, k) * (1 - smooth(0.46, 0.56, k)) : 0;
      const rebote = sh ? smooth(0.46, 0.56, k) * (1 - smooth(0.56, 0.8, k)) : 0;
      const ang = (-15 * carga + 55 * pica - 8 * rebote) * Math.PI / 180;
      Z.cola.forEach((s, i) => {
        const reposo = (i ? -0.32 : 0) + Math.sin(t * 2 - i * 0.5) * 0.04 * (1 - carga - pica);
        s.rotation.z = i ? reposo - carga * 0.14 + pica * (i < 6 ? 0.13 : -0.15) : reposo - ang; // arco alto: la cola pasa por arriba de la cúpula
      });
      const latido = Math.abs(Math.sin(t * 5)) * 0.4 * (1 - pica);
      Z.aguijon.scale.setScalar(1 + latido + carga * (0.6 + Math.abs(Math.sin(t * 30)) * 0.3) + pica * 0.3);
      Z.estallido.visible = pica > 0.5;
      if (Z.estallido.visible) Z.estallido.scale.setScalar(0.8 + (1 - pica) * 1.6);
    },
  });
}

// ================================================================ 5 · ZOMBOT OMEGA
// Prototipo futurista que flota sobre cuatro propulsores: cuerpo-huevo blanco con franjas de neón, núcleo de
// energía en el pecho, halo giratorio, cañón de plasma con bobinas y una mano que genera una esfera de energía.
export function omega() {
  return zombot({
    mundo: 5, locomocion: 'flota', oxido: 0, carga: 0.6,
    colores: { base: 0xe2e6ef, oscuro: 0x353a4a, acento: 0x2e3446, luz: 0xff3a8a, uniforme: 0x3a3a52, ojos: 0x40f0ff, vidrio: 0xffc8e8, rim: 0xd8f4ff },
    chasis(torso, M) {
      const huevo = mesh(new THREE.SphereGeometry(0.78, 32, 22), M.placaLisa, torso, [0, 0.4, 0], null, [1.05, 0.9, 1.05]);
      huevo.userData.outlineThickness = 0.016;
      // franjas de neón
      for (const [y, s] of [[0.15, 1.0], [0.55, 0.93]]) mesh(new THREE.TorusGeometry(0.8 * s, 0.025, 8, 48), M.luz, torso, [0, y, 0], [Math.PI / 2, 0, 0], [1.05, 1.05, 1]).userData.noOutline = true;
      // panel oscuro y núcleo en el pecho (cara a la cámara)
      mesh(new THREE.SphereGeometry(0.42, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2.4), M.oscuro, torso, [0.25, 0.35, -0.55], [-Math.PI / 2 - 0.2, 0, 0], [1, 0.45, 1]);
      const nucleo = mesh(new THREE.SphereGeometry(0.17, 18, 14), glow(0xff3a8a, 3), torso, [0.3, 0.38, -0.74]); nucleo.userData.noOutline = true;
      const anillo = mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 24), M.metal, torso, [0.3, 0.38, -0.72], [0, -0.3, 0]);
      // aletas traseras
      for (const z of [-0.35, 0.35]) mesh(roundedBox(0.5, 0.4, 0.05, 0.04, 2), M.oscuro, torso, [-0.75, 0.75, z], [0, 0, 0.6]);
      // insignia Ω
      const insig = paintedTexture('zb_omega', 128, (g, S) => { g.fillStyle = '#e2e6ef'; g.fillRect(0, 0, S, S); g.fillStyle = '#ff3a8a'; g.font = `bold ${S * 0.7}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Ω', S / 2, S * 0.55); });
      mesh(new THREE.CircleGeometry(0.13, 20), toon(0xffffff, { map: insig, rimStrength: 0 }), torso, [-0.3, 0.5, -0.8], [0, Math.PI + 0.35, 0]).userData.noOutline = true;
      return { cabina: [0.05, 1.0, 0], hombroF: [0.1, 0.55, -0.98], hombroA: [0.1, 0.55, 0.98], nucleo, anillo };
    },
    sombrero(cabeza, M) { // visor cibernético
      mesh(new THREE.TorusGeometry(0.265, 0.04, 8, 28, Math.PI * 1.2), M.oscuro, cabeza, [-0.02, 0.17, 0], [Math.PI / 2, 0.45, -Math.PI * 0.6]);
      mesh(roundedBox(0.05, 0.05, 0.34, 0.02, 1), glow(0x40f0ff, 1.3), cabeza, [0.2, 0.22, -0.02], [0, 0.35, -0.5]).userData.noOutline = true; // visor en la frente
      mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), M.metal, cabeza, [-0.1, 0.35, 0.12], [0.3, 0, 0.2]);
      mesh(new THREE.SphereGeometry(0.03, 8, 6), M.luz, cabeza, [-0.13, 0.5, 0.17]).userData.noOutline = true;
    },
    armaFrente(h, M) { // cañón de plasma (piezas flotando separadas)
      mesh(new THREE.SphereGeometry(0.24, 18, 14), M.placaLisa, h);
      mesh(new THREE.TorusGeometry(0.25, 0.02, 6, 24), M.luz, h, null, [0, 0, Math.PI / 2]).userData.noOutline = true;
      const ant = group(h, [0.1, -0.45, 0], [0, 0, 0.5]);
      mesh(capsule(0.12, 0.3), M.oscuro, ant);
      // vástagos que unen hombro, antebrazo y cañón (antes parecían piezas sueltas)
      mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 10), M.metal, h, [0.06, -0.22, 0], [0, 0, 0.3]).userData.noOutline = true;
      mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 10), M.metal, h, [0.24, -0.6, 0], [0, 0, 0.75]).userData.noOutline = true;
      const canon = group(h, [0.35, -0.75, 0]);
      mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.7, 20), M.placaLisa, canon, [0.3, 0, 0], [0, 0, -Math.PI / 2]);
      const bob = [];
      for (let i = 0; i < 3; i++) { const b = mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 24), M.luz, canon, [0.15 + i * 0.2, 0, 0], [0, Math.PI / 2, 0]); b.userData.noOutline = true; bob.push(b); }
      const emisor = mesh(new THREE.SphereGeometry(0.11, 14, 12), glow(0x40f0ff, 3), canon, [0.72, 0, 0]); emisor.userData.noOutline = true;
      const muzzle = new THREE.Object3D(); muzzle.position.x = 0.8; canon.add(muzzle);
      return { muzzle, bob, emisor, disparo(k) { const c = k > 0 ? 1 + Math.sin(k * Math.PI) * 0.9 : 1; emisor.scale.setScalar(c); canon.position.x = 0.35 - (k > 0.45 && k < 0.6 ? 0.12 : 0); } };
    },
    brazoAtras(h, M) { // mano con esfera de energía
      mesh(new THREE.SphereGeometry(0.24, 18, 14), M.placaLisa, h);
      const ant = group(h, [0.1, -0.45, 0], [0, 0, 0.3]);
      mesh(capsule(0.12, 0.3), M.oscuro, ant);
      mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 10), M.metal, h, [0.05, -0.22, 0], [0, 0, 0.2]).userData.noOutline = true;
      const mano = group(h, [0.25, -0.82, 0], [0, 0, 0.6]);
      mesh(roundedBox(0.26, 0.12, 0.26, 0.05, 2), M.placaLisa, mano);
      for (const [z, r] of [[-0.09, 0.2], [0, 0], [0.09, -0.2]]) mesh(capsule(0.035, 0.14), M.oscuro, mano, [0.17, 0.04, z], [r, 0, -0.9]);
      const orbe = mesh(new THREE.SphereGeometry(0.13, 16, 12), glow(0xff3a8a, 2.6, { transparent: true, opacity: 0.85 }), mano, [0.05, 0.25, 0]); orbe.userData.noOutline = true;
      return { orbe, invocar(k) { orbe.scale.setScalar(1 + k * 1.6); } };
    },
    extras(Z, M) {
      // mástil curvo en la espalda que sostiene el halo (antes flotaba suelto)
      const mastil = new THREE.CatmullRomCurve3([[-0.7, 0.75, 0], [-0.84, 1.26, 0], [-0.62, 1.74, 0], [-0.46, 1.86, 0]].map((v) => new THREE.Vector3(...v)));
      mesh(new THREE.TubeGeometry(mastil, 12, 0.045, 8), M.oscuro, Z.torso);
      mesh(new THREE.SphereGeometry(0.07, 10, 8), M.luz, Z.torso, [-0.46, 1.86, 0]).userData.noOutline = true;
      const halo = group(Z.torso, [0, 1.87, 0]); // por encima de los ojos del piloto
      mesh(new THREE.TorusGeometry(0.42, 0.015, 8, 40), M.luz, halo, null, [Math.PI / 2, 0, 0]).userData.noOutline = true;
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; mesh(new THREE.OctahedronGeometry(0.05), M.placaLisa, halo, [Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42]); }
      Z.halo = halo;
    },
    anim(Z, accion, k, at, t) {
      Z.halo.rotation.y = t * 1.2; Z.halo.position.y = 1.87 + Math.sin(t * 2) * 0.015;
      if (accion === 'summon') Z.hombroF.rotation.z *= 0.45; // el cañón no tapa la cara del piloto
      const latido = 1 + Math.abs(Math.sin(t * 3)) * 0.18;
      Z.ch.nucleo.scale.setScalar(latido); Z.ch.anillo.rotation.z = t * 2;
      Z.armaF.bob.forEach((b, i) => b.scale.setScalar(1 + Math.sin(t * 8 - i) * 0.08));
      if (accion !== 'summon') Z.armaA.orbe.position.y = 0.25 + Math.sin(t * 3) * 0.03;
    },
  });
}

// ================================================================ 6 · ZOMBOT KRAKEN
// Campana de buzo de bronce con ojos de buey, percebes y algas, montada sobre seis tentáculos violetas.
// Arpón con soga en un brazo, ancla enorme en el otro, salvavidas y periscopio. Piloto: capitán zombi.
export function kraken() {
  return zombot({
    mundo: 6, locomocion: 'tentaculos', oxido: 10, carga: 0.5, adelante: 0.1,
    colores: { base: 0xb88a42, oscuro: 0x2c3e48, acento: 0x3f7f8a, luz: 0x60e8ff, tentaculo: 0x8a4aa0, ventosa: 0xf2b8c8, uniforme: 0x1e2a48, rim: 0xd0f4ff, vidrio: 0xc8f0ff },
    chasis(torso, M) {
      const perfil = [[0, -0.15], [0.62, -0.15], [0.72, 0.0], [0.78, 0.4], [0.74, 0.8], [0.6, 1.0], [0, 1.02]].map(([x, y]) => new THREE.Vector2(x, y));
      const campana = mesh(new THREE.LatheGeometry(perfil, 28), M.placa, torso, [0, 0, 0]);
      campana.userData.outlineThickness = 0.016;
      for (const y of [-0.08, 0.92]) mesh(new THREE.TorusGeometry(y < 0 ? 0.66 : 0.62, 0.04, 8, 36), M.oscuro, torso, [0, y, 0], [Math.PI / 2, 0, 0]);
      // ojos de buey (lado cámara y frente)
      for (const [a, y, r] of [[-Math.PI / 2 - 0.15, 0.45, 0.2], [-Math.PI / 2 + 0.75, 0.35, 0.14], [-0.15, 0.5, 0.16]]) {
        const ob = group(torso, [Math.cos(a) * 0.76, y, Math.sin(a) * 0.76], [0, -a + Math.PI / 2, 0]);
        mesh(new THREE.TorusGeometry(r, 0.045, 10, 24), M.acento, ob, [0, 0, 0.02]);
        mesh(new THREE.CircleGeometry(r * 0.92, 20), glow(0x60e8ff, 0.9), ob, [0, 0, 0.01]).userData.noOutline = true;
        for (let i = 0; i < 8; i++) { const b = (i / 8) * Math.PI * 2; mesh(new THREE.SphereGeometry(0.018, 6, 5), M.metal, ob, [Math.cos(b) * (r + 0.05), Math.sin(b) * (r + 0.05), 0.05]).userData.noOutline = true; }
      }
      // percebes
      const R = R1(6);
      for (let i = 0; i < 16; i++) { const a = R() * Math.PI * 2, y = R() * 0.8; const b = mesh(new THREE.ConeGeometry(0.04 + R() * 0.03, 0.06, 7), toon(0xd8d0bc), torso, [Math.cos(a) * 0.76, y, Math.sin(a) * 0.76], [Math.sin(a) * 1.4, 0, -Math.cos(a) * 1.4]); b.userData.noOutline = true; }
      // algas colgando
      const mAlga = toon(0x3a8a3a, { side: THREE.DoubleSide, rimStrength: 0.2 });
      const algas = [];
      for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 - 1 + i * 0.4; const g = group(torso, [Math.cos(a) * 0.7, 0.0, Math.sin(a) * 0.7], [0, -a + Math.PI / 2, 0]); mesh(new THREE.PlaneGeometry(0.08, 0.4 + (i % 3) * 0.12, 1, 3), mAlga, g, [0, -0.2, 0.02]).userData.noOutline = true; algas.push(g); }
      return { cabina: [0, 1.02, 0], hombroF: [0.05, 0.55, -0.86], hombroA: [0.05, 0.55, 0.86], algas };
    },
    sombrero(cabeza, M) { // gorra de capitán
      mesh(new THREE.CylinderGeometry(0.31, 0.27, 0.16, 22), toon(0xd8c9a3, { rimStrength: 0.15 }), cabeza, [-0.02, 0.24, 0], [0, 0, -0.1]);
      mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.06, 22), toon(0x1e2a48), cabeza, [-0.01, 0.15, 0], [0, 0, -0.1]);
      mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 16, 1, false, -1.2, 2.4), toon(0x1a1a1a), cabeza, [0.12, 0.14, 0], [0, 0, -0.25]);
      mesh(new THREE.SphereGeometry(0.045, 10, 8), toon(0xe0b84a), cabeza, [0.27, 0.22, 0], null, [0.4, 1, 1]);
    },
    armaFrente(h, M) { // arpón
      mesh(new THREE.SphereGeometry(0.24, 16, 12), M.acento, h);
      mesh(capsule(0.12, 0.38), M.base, h, [0.12, -0.32, 0], [0, 0, 0.4]);
      const arma = group(h, [0.35, -0.68, 0]);
      mesh(roundedBox(0.5, 0.26, 0.26, 0.07, 2), M.placaLisa, arma);
      mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.7, 14), M.oscuro, arma, [0.5, 0.03, 0], [0, 0, -Math.PI / 2]);
      const arpon = group(arma, [0.5, 0.03, 0]);
      mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.8, 8), M.metal, arpon, [0.1, 0, 0], [0, 0, -Math.PI / 2]);
      mesh(new THREE.ConeGeometry(0.07, 0.2, 10), M.metal, arpon, [0.58, 0, 0], [0, 0, -Math.PI / 2]);
      for (const s of [-1, 1]) mesh(new THREE.ConeGeometry(0.025, 0.12, 6), M.metal, arpon, [0.45, s * 0.05, 0], [0, 0, Math.PI / 2 + s * 0.6]);
      mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 16), toon(0xd8c090), arma, [-0.05, -0.2, 0], [0, Math.PI / 2, 0]); // soga
      const muzzle = new THREE.Object3D(); muzzle.position.x = 0.7; arpon.add(muzzle);
      // fogonazo de aire comprimido en la boca del lanzador
      const soplo = mesh(new THREE.SphereGeometry(0.14, 10, 8), glow(0xd8f8ff, 2, { transparent: true, opacity: 0.8, additive: true, depthWrite: false }), arma, [0.88, 0.03, 0], null, [1.4, 1, 1]);
      soplo.userData.noOutline = true; soplo.visible = false;
      return { muzzle, arma, disparo(k) {
        arpon.position.x = 0.5 + (k > 0.35 ? Math.min(1, (k - 0.35) * 5) * 0.7 * (1 - Math.max(0, (k - 0.7) * 3.3)) : 0);
        // retroceso: el lanzador patea hacia atrás y arriba al soltar el arpón y vuelve despacio
        const r = k > 0.35 ? Math.exp(-(k - 0.35) * 9) * Math.min(1, (k - 0.35) * 25) : 0;
        arma.position.x = 0.35 - r * 0.22; arma.rotation.z = r * 0.35;
        soplo.visible = k > 0.35 && k < 0.5; soplo.scale.setScalar(1 + (k - 0.35) * 6);
      } };
    },
    brazoAtras(h, M) { // ancla
      mesh(new THREE.SphereGeometry(0.24, 16, 12), M.acento, h);
      mesh(capsule(0.12, 0.38), M.base, h, [0.12, -0.32, 0], [0, 0, 0.3]);
      const ancla = group(h, [0.34, -0.45, 0.1], [0, 0, 0.3]);
      const mAncla = toon(0x3a3e44, { rim: 0xffffff, rimStrength: 0.45 });
      mesh(new THREE.TorusGeometry(0.08, 0.03, 8, 16), mAncla, ancla, [0, 0.12, 0]);
      mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.9, 10), mAncla, ancla, [0, -0.38, 0]);
      mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 10), mAncla, ancla, [0, -0.05, 0], [0, 0, Math.PI / 2]);
      mesh(new THREE.TorusGeometry(0.34, 0.05, 8, 24, Math.PI), mAncla, ancla, [0, -0.5, 0], [0, 0, Math.PI]);
      for (const s of [-1, 1]) mesh(new THREE.ConeGeometry(0.09, 0.22, 4), mAncla, ancla, [s * 0.34, -0.47, 0], [0, 0, s * 0.5]);
      return { ancla, invocar(k) { ancla.rotation.z = 0.3 - k * 1.2; } };
    },
    extras(Z, M) {
      const t = Z.torso;
      const sv = mesh(new THREE.TorusGeometry(0.22, 0.07, 10, 24), toon(0xffffff, { map: stripeTexture('#e8382a', '#f4f0e8', 'zb_salvavidas') }), t, [-0.55, 0.45, -0.55], [0, 0.8, 0]);
      sv.userData.outlineThickness = 0.012;
      const placa = paintedTexture('zb_kraken', 256, (g, S) => {
        g.fillStyle = '#c89a48'; g.fillRect(0, 0, S, S * 0.4); g.strokeStyle = '#6a4a1a'; g.lineWidth = S * 0.03; g.strokeRect(S * 0.03, S * 0.03, S * 0.94, S * 0.34);
        g.fillStyle = '#3a2410'; g.font = `bold ${S * 0.16}px serif`; g.textAlign = 'center'; g.fillText('S.S. KRAKEN', S / 2, S * 0.26);
      });
      placa.repeat.set(1, 0.4); placa.offset.set(0, 0.6);
      const pl = mesh(new THREE.PlaneGeometry(0.5, 0.2), toon(0xffffff, { map: placa, rimStrength: 0 }), t, [-0.25, 0.82, -0.72], [0, Math.PI + 0.32, 0]); pl.userData.noOutline = true;
      const peri = group(t, [-0.35, 1.0, 0.3]);
      mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.7, 10), M.oscuro, peri, [0, 0.35, 0]);
      mesh(roundedBox(0.22, 0.12, 0.12, 0.04, 1), M.oscuro, peri, [0.06, 0.72, 0]);
      mesh(new THREE.CircleGeometry(0.045, 12), M.luz, peri, [0.18, 0.72, 0], [0, Math.PI / 2, 0]).userData.noOutline = true;
      Z.peri = peri;
    },
    anim(Z, accion, k, at, t) {
      Z.peri.rotation.y = Math.sin(t * 0.7) * 0.8;
      Z.ch.algas.forEach((a, i) => (a.rotation.x = Math.sin(t * 2 + i) * 0.25));
    },
  });
}

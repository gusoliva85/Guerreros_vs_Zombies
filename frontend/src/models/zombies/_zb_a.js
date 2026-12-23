// Zombots de los Mundos 1–3: Acorazado (trinchera), Demoledor (ciudad) y Sepulturero (noche).
import * as THREE from 'three';
import { zombot, mesh, group, merge, xform, roundedBox, capsule, toon, glow, R1, rotula, smooth } from './_zombot_kit.js';
import { sandbagGeometry } from '../environment/props.js';
import { burlapTexture, woodTexture } from '../environment/texturas.js';
import { paintedTexture } from '../../core/toon.js';
import { plateTex } from './_z56.js';

// ================================================================ 1 · ZOMBOT ACORAZADO
// Tanque de trinchera con orugas: casco en cuña con sacos terreros arriba, obús enorme, garra de grúa,
// alambre de púas en el paragolpes, bandera zombi y el piloto con casco de plato de la Gran Guerra.
export function acorazado() {
  // acento óxido en placas del chasis y la hombrera: lo separa de los tanques aliados (oliva liso)
  const mOxido = toon(0xffffff, { map: plateTex('zb1oxido', '#c8602a', { size: 256, seed: 41, rust: 10, panel: true, rivets: [0.08, 0.92] }), rim: 0xffe6b0, rimStrength: 0.6 });
  return zombot({
    mundo: 1, locomocion: 'orugas', oxido: 9, franjas: true, carga: 0.55, rimFuerza: 0.8,
    // oliva muy oscuro (no el oliva medio de antes): se separa del pasto y la tierra también en grises; borde de luz cálido fuerte
    colores: { base: 0x4a5026, oscuro: 0x20231a, acento: 0xe0b040, luz: 0xff5a2a, uniforme: 0x6a6a48, rim: 0xffe6b0 },
    chasis(torso, M) {
      // casco en cuña (frente inclinado)
      const casco = roundedBox(1.7, 0.95, 1.5, 0.14, 3);
      { const p = casco.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); if (x > 0.2) p.setX(i, x - (y + 0.48) * 0.28 * ((x - 0.2) / 0.65)); } casco.computeVertexNormals(); }
      mesh(casco, M.placa, torso, [0, 0.45, 0]);
      // placas de blindaje atornilladas del lado de la cámara
      // placas de acento óxido: separan al jefe de los tanques aliados (oliva liso)
      for (const [x, y] of [[-0.45, 0.42], [0.15, 0.42]]) mesh(roundedBox(0.52, 0.5, 0.06, 0.04, 2), mOxido, torso, [x, y, -0.78]);
      for (let i = 0; i < 8; i++) mesh(new THREE.SphereGeometry(0.03, 8, 6), M.metal, torso, [-0.7 + i * 0.16, 0.7, -0.81]).userData.noOutline = true;
      // franja de peligro amarilla y negra en la base del casco y moldura clara en el borde superior: recortan
      // la silueta contra el pasto (también en escala de grises)
      const fr = paintedTexture('zb_franja1', 128, (g, S) => { g.fillStyle = '#e8b832'; g.fillRect(0, 0, S, S); g.fillStyle = '#1c1812'; for (let x = -S; x < S * 2; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 16, 0); g.lineTo(x + 16 + S, S); g.lineTo(x + S, S); g.fill(); } });
      fr.wrapS = THREE.RepeatWrapping; fr.repeat.set(5, 1);
      mesh(roundedBox(1.36, 0.13, 0.05, 0.03, 1), toon(0xffffff, { map: fr, rimStrength: 0.2 }), torso, [-0.12, 0.81, -0.78]);
      const mMoldura = toon(0xd8c79a, { rim: 0xffffff, rimStrength: 0.5 });
      mesh(roundedBox(1.5, 0.05, 0.06, 0.02, 1), mMoldura, torso, [-0.05, 0.12, -0.79]);
      // faro y rejilla
      mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.12, 16), M.oscuro, torso, [0.58, 0.62, -0.5], [0, 0, Math.PI / 2 - 0.3]);
      mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 16), M.luz, torso, [0.64, 0.64, -0.5], [0, 0, Math.PI / 2 - 0.3]).userData.noOutline = true;
      for (let i = 0; i < 4; i++) mesh(roundedBox(0.02, 0.05, 0.5, 0.01, 1), M.goma, torso, [0.66 - i * 0.04, 0.28 + i * 0.1, 0.25], [0, 0, -0.3]);
      // sacos terreros alrededor de la cabina
      const R = R1(3);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const s = mesh(sandbagGeometry(), toon([0xd6c08e, 0xc8b07c, 0xddcb9e][i % 3], { map: burlapTexture() }), torso, [Math.cos(a) * 0.72, 0.98 + R() * 0.03, Math.sin(a) * 0.62], [0, -a + Math.PI / 2, (R() - 0.5) * 0.2], [1.25, 1.3, 1.25]);
        s.userData.outlineThickness = 0.012;
      }
      // tubos de escape con humo
      for (const z of [-0.45, 0.45]) mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.55, 12), M.goma, torso, [-0.78, 0.95, z], [0, 0, 0.25]);
      return { cabina: [0.05, 0.98, 0], hombroF: [0.25, 0.55, -0.95], hombroA: [0.1, 0.6, 0.95] };
    },
    sombrero(cabeza, M) { // casco de plato (Brodie)
      // echado hacia atrás y de ala más corta: la cara se ve desde la cámara alta
      const c = group(cabeza, [-0.05, 0.04, 0], [0, 0, 0.3]);
      mesh(new THREE.SphereGeometry(0.29, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.3), M.base, c, [0, 0.07, 0]);
      mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.025, 28), M.base, c, [0.01, 0.1, 0]);
      mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8), M.oscuro, c, [0, 0.33, 0]);
    },
    armaFrente(h, M) { // obús
      rotula(h, M, 0.24);
      mesh(roundedBox(0.55, 0.16, 0.5, 0.06, 2), mOxido, h, [0, 0.2, -0.04], [0.15, 0, -0.15]); // hombrera
      const brazo = group(h, [0, 0, 0], [0, 0, -0.5]);
      mesh(capsule(0.15, 0.4), M.oscuro, brazo, [0, -0.3, 0]);
      const canon = group(h, [0.25, -0.55, -0.05]);
      mesh(roundedBox(0.55, 0.42, 0.42, 0.1, 2), M.placaLisa, canon);
      const tubo = group(canon, [0, 0.05, 0]);
      mesh(new THREE.CylinderGeometry(0.13, 0.16, 1.4, 18), toon(0x4a4f55, { rim: 0xffffff, rimStrength: 0.55 }), tubo, [0.8, 0, 0], [0, 0, -Math.PI / 2]); // caño pavonado
      for (const x of [0.45, 0.95]) mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 18), M.oscuro, tubo, [x, 0, 0], [0, 0, -Math.PI / 2]);
      mesh(roundedBox(0.2, 0.3, 0.38, 0.05, 2), M.oscuro, tubo, [1.55, 0, 0]); // freno de boca
      mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 14), toon(0x141414), tubo, [1.55, 0, 0], [0, 0, -Math.PI / 2]).userData.noOutline = true;
      const muzzle = new THREE.Object3D(); muzzle.position.x = 1.7; tubo.add(muzzle);
      const fogon = mesh(new THREE.SphereGeometry(0.25, 12, 10), glow(0xffc060, 3), tubo, [1.8, 0, 0], null, [1.4, 1, 1]); fogon.userData.noOutline = true; fogon.visible = false;
      return { muzzle, disparo(k) { tubo.position.x = k > 0.35 && k < 0.6 ? -0.2 : 0; fogon.visible = k > 0.35 && k < 0.47; } };
    },
    brazoAtras(h, M) { // garra de grúa
      rotula(h, M, 0.24);
      mesh(capsule(0.13, 0.5), M.metal, h, [0.12, -0.38, 0], [0, 0, 0.3]);
      const mano = group(h, [0.32, -0.8, 0]);
      mesh(roundedBox(0.3, 0.22, 0.3, 0.06, 2), M.oscuro, mano);
      const dedos = [];
      for (const z of [-0.1, 0.1]) { const d = group(mano, [0.05, -0.1, z]); mesh(new THREE.ConeGeometry(0.06, 0.34, 10), M.goma, d, [0.07, -0.13, 0], [0, 0, Math.PI + 0.4]); dedos.push(d); }
      return { invocar(k) { dedos.forEach((d, i) => (d.rotation.x = (i ? 1 : -1) * k * 0.6)); } };
    },
    extras(Z, M) {
      const t = Z.torso;
      // alambre de púas en el paragolpes
      // bandera zombi en mástil trasero
      mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.3, 6), M.goma, t, [-0.75, 1.5, 0.55]);
      const tex = paintedTexture('zb_bandera1', 128, (g, S) => {
        g.fillStyle = '#2a2a24'; g.fillRect(0, 0, S, S);
        g.fillStyle = '#d8e8b0'; g.beginPath(); g.arc(S * 0.5, S * 0.42, S * 0.22, 0, 7); g.fill();
        g.fillStyle = '#2a2a24'; g.beginPath(); g.arc(S * 0.42, S * 0.4, S * 0.06, 0, 7); g.arc(S * 0.6, S * 0.4, S * 0.07, 0, 7); g.fill();
        g.fillStyle = '#d8e8b0'; for (let i = 0; i < 4; i++) g.fillRect(S * (0.36 + i * 0.08), S * 0.62, S * 0.05, S * 0.08);
        g.strokeStyle = '#d8e8b0'; g.lineWidth = S * 0.05; g.beginPath(); g.moveTo(S * 0.15, S * 0.8); g.lineTo(S * 0.85, S * 0.95); g.moveTo(S * 0.85, S * 0.8); g.lineTo(S * 0.15, S * 0.95); g.stroke();
      });
      const band = mesh(new THREE.PlaneGeometry(0.6, 0.42, 6, 1), toon(0xffffff, { map: tex, side: THREE.DoubleSide, rimStrength: 0.1 }), t, [-0.45, 1.95, 0.55]);
      band.userData.noOutline = true; Z.bandera = band;
      // periscopio
      mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 10), M.oscuro, t, [-0.35, 1.45, -0.35]);
      mesh(roundedBox(0.14, 0.1, 0.1, 0.03, 1), M.oscuro, t, [-0.3, 1.72, -0.35]);
      mesh(new THREE.PlaneGeometry(0.06, 0.05), M.luzSuave, t, [-0.22, 1.72, -0.35], [0, Math.PI / 2, 0]).userData.noOutline = true;
      // cinta de munición colgando
      for (let i = 0; i < 7; i++) mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 8), M.acento, t, [0.35 - i * 0.07, 0.1 - Math.sin(i / 6 * Math.PI) * 0.12, -0.82]);
    },
    anim(Z, accion, k, at, t) {
      if (Z.bandera) Z.bandera.rotation.y = Math.sin(t * 3) * 0.25;
      if (accion === 'summon') { Z.hombroF.rotation.z *= 0.5; Z.hombroA.rotation.z *= 0.55; } // obús a ~30°, no vertical
    },
  });
}

// ================================================================ 2 · ZOMBOT DEMOLEDOR
// Máquina de obra en dos piernas: cabina de excavadora amarilla con franjas de peligro, baliza giratoria,
// martillo neumático en un brazo y bola de demolición con cadena en el otro; pluma con cuchara a la espalda y conos.
export function demoledor() {
  return zombot({
    mundo: 2, locomocion: 'piernas', franjas: true, oxido: 6, adelante: 0.6, // corrido hacia el tablero: la pluma no se sale de la pantalla
    orbeEn: (Z) => Z.armaA.centro, orbeEsc: 1.6, // el orbe de carga envuelve la bola
    pierna: { grosor: 1.1, pie: 'bota', flex: 0.4 }, // agachado como una máquina pesada
    colores: { base: 0xe0a92a, oscuro: 0x3a3632, acento: 0xd8d2c4, luz: 0xff8a20, uniforme: 0x4a5a78 },
    chasis(torso, M) {
      // cuerpo de excavadora en cuña: el frente baja inclinado hacia la panza
      const caja = roundedBox(1.62, 0.9, 1.8, 0.14, 3);
      { const p = caja.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); if (x > 0.1 && y < 0.2) p.setX(i, x - (0.2 - y) * 0.45 * ((x - 0.1) / 0.71)); } caja.computeVertexNormals(); }
      mesh(caja, M.placa, torso, [0, 0.36, 0]);
      // jaula antivuelco sobre la cúpula (arco con franjas) y faros de obra
      const jaula = group(torso, [0.0, 0.84, 0]);
      const mArco = toon(0x2e2a26, { rim: 0xfff0c0, rimStrength: 0.45 });
      mesh(new THREE.TorusGeometry(0.74, 0.05, 8, 22, Math.PI), mArco, jaula, [0, 0, 0], [0, Math.PI / 2, 0], [1, 1.28, 1]);
      for (const z of [-0.74, 0.74]) mesh(roundedBox(0.16, 0.08, 0.16, 0.03, 1), M.oscuro, jaula, [0, 0.02, z]);
      for (const z of [-0.36, 0.36]) {
        const f = group(jaula, [0.05, 0.86, z]);
        mesh(roundedBox(0.14, 0.12, 0.16, 0.03, 1), M.oscuro, f);
        mesh(new THREE.PlaneGeometry(0.1, 0.08), glow(0xfff0b0, 2.2), f, [0.075, 0, 0], [0, Math.PI / 2, 0]).userData.noOutline = true;
      }
      // contrapeso trasero
      mesh(roundedBox(0.36, 0.7, 1.5, 0.12, 2), M.placaOsc, torso, [-0.92, 0.32, 0]);
      // pistones hidráulicos (lado cámara)
      for (const x of [-0.45, 0.35]) {
        const pi = group(torso, [x, -0.25, -0.95], [0, 0, x < 0 ? 0.35 : -0.35]);
        mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 12), M.oscuro, pi, [0, 0.2, 0]);
        mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 10), M.metal, pi, [0, -0.1, 0]);
      }
      // franja de peligro en la panza (lado cámara)
      const fr = paintedTexture('zb_franja2', 128, (g, S) => { g.fillStyle = '#e2b437'; g.fillRect(0, 0, S, S); g.fillStyle = '#1e1a16'; for (let x = -S; x < S * 2; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 16, 0); g.lineTo(x + 16 + S, S); g.lineTo(x + S, S); g.fill(); } });
      fr.wrapS = THREE.RepeatWrapping; fr.repeat.set(4, 1);
      mesh(roundedBox(1.45, 0.16, 0.05, 0.03, 1), toon(0xffffff, { map: fr }), torso, [0, -0.02, -0.92]);
      // cartel "PELIGRO"
      const cartel = paintedTexture('zb_peligro', 256, (g, S) => { g.fillStyle = '#f0e8d8'; g.fillRect(0, 0, S, S * 0.5); g.fillStyle = '#c8352a'; g.fillRect(0, 0, S, S * 0.2); g.fillStyle = '#fff'; g.font = `bold ${S * 0.14}px sans-serif`; g.textAlign = 'center'; g.fillText('PELIGRO', S / 2, S * 0.16); g.fillStyle = '#222'; g.font = `bold ${S * 0.11}px sans-serif`; g.fillText('ZOMBI TRABAJANDO', S / 2, S * 0.38); });
      mesh(new THREE.PlaneGeometry(0.62, 0.31), toon(0xffffff, { map: cartel, rimStrength: 0 }), torso, [0.05, 0.42, -0.91], [0, Math.PI, 0]).userData.noOutline = true;
      // escape
      mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.7, 12), M.goma, torso, [-0.6, 1.1, 0.4]);
      mesh(new THREE.CylinderGeometry(0.1, 0.07, 0.1, 12), M.goma, torso, [-0.6, 1.47, 0.4]);
      return { cabina: [0.12, 0.84, 0], hombroF: [0.2, 0.5, -1.06], hombroA: [0.15, 0.5, 1.08] };
    },
    sombrero(cabeza, M) { // casco de obra con linterna
      const c = group(cabeza, [-0.06, 0.05, 0], [0, 0, 0.32]); // echado hacia atrás: la cara se ve desde la cámara alta
      mesh(new THREE.SphereGeometry(0.3, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.1), toon(0xf2c230), c, [0, 0.08, 0]);
      mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.025, 24, 1, false, -0.4, 3.6), toon(0xf2c230), c, [0.03, 0.1, 0]);
      mesh(roundedBox(0.3, 0.03, 0.05, 0.01, 1), toon(0xe0b020), c, [0, 0.3, 0]);
      mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 12), M.oscuro, c, [0.27, 0.2, 0], [0, 0, Math.PI / 2]);
      mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.01, 12), glow(0xfff0b0, 2.5), c, [0.3, 0.2, 0], [0, 0, Math.PI / 2]).userData.noOutline = true;
    },
    armaFrente(h, M) { // martillo neumático
      rotula(h, M, 0.28);
      mesh(capsule(0.14, 0.4), M.base, h, [0.1, -0.34, 0], [0, 0, 0.35]);
      const mart = group(h, [0.3, -0.72, 0], [0, 0, 0.9]);
      mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.6, 18), M.acento, mart, [0, 0, 0]);
      for (const y of [-0.2, 0, 0.2]) mesh(new THREE.TorusGeometry(0.17, 0.025, 6, 18), M.oscuro, mart, [0, y, 0], [Math.PI / 2, 0, 0]);
      mesh(roundedBox(0.5, 0.06, 0.06, 0.02, 1), M.goma, mart, [0, 0.38, 0]); // manija
      const punta = group(mart, [0, -0.3, 0]);
      mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.35, 10), M.metal, punta, [0, -0.17, 0]);
      mesh(new THREE.ConeGeometry(0.05, 0.12, 8), M.metal, punta, [0, -0.4, 0], [Math.PI, 0, 0]);
      const muzzle = new THREE.Object3D(); muzzle.position.y = -0.45; punta.add(muzzle);
      return { muzzle, disparo(k) { punta.position.y = -0.3 - (k > 0.2 && k < 0.8 ? Math.abs(Math.sin(k * 90)) * 0.08 : 0); } };
    },
    brazoAtras(h, M) { // bola de demolición
      rotula(h, M, 0.28);
      mesh(capsule(0.14, 0.42), M.base, h, [0.15, -0.32, 0], [0, 0, 0.6]);
      const pin = group(h, [0.42, -0.6, 0.14]);
      mesh(roundedBox(0.2, 0.16, 0.2, 0.04, 1), M.oscuro, pin);
      const pend = group(pin, [0, -0.08, 0]);
      for (let i = 0; i < 5; i++) mesh(new THREE.TorusGeometry(0.045, 0.014, 6, 12), M.metal, pend, [0, -0.06 - i * 0.075, 0], [0, i % 2 ? Math.PI / 2 : 0, 0]).userData.noOutline = true;
      const bola = mesh(new THREE.SphereGeometry(0.3, 22, 16), toon(0x2e2e30, { rim: 0xffffff, rimStrength: 0.5 }), pend, [0, -0.66, 0]);
      bola.userData.outlineThickness = 0.016;
      mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 10), M.metal, pend, [0, -0.38, 0]);
      const centro = group(pend, [0, -0.66, 0]);
      return { pend, centro, invocar(k) { pend.rotation.z = -k * 1.4; } };
    },
    extras(Z, M) {
      const t = Z.torso;
      // baliza giratoria
      const bal = group(t, [-0.35, 1.06, -0.45]);
      mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.06, 14), M.oscuro, bal);
      mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.12, 14), glow(0xff9a20, 2.2, { transparent: true, opacity: 0.9 }), bal, [0, 0.09, 0]).userData.noOutline = true;
      const haz = mesh(new THREE.ConeGeometry(0.1, 0.5, 10, 1, true), glow(0xffb040, 1.4, { transparent: true, opacity: 0.25, additive: true, depthWrite: false }), bal, [0.25, 0.09, 0], [0, 0, Math.PI / 2]); haz.userData.noOutline = true;
      Z.baliza = bal;
      // pluma de excavadora: sube desde la espalda hacia atrás y cuelga la cuchara detrás de la máquina.
      // Le da al Demoledor una silueta asimétrica de máquina de obra, distinta de los otros bípedos.
      const mAm = toon(0xe0a92a, { rim: 0xfff0c0, rimStrength: 0.4 });
      const pluma = group(t, [-0.7, 0.75, 0.1], [0, 0, -0.6]); // más corta y parada: no se va por arriba/derecha
      mesh(roundedBox(0.26, 1.02, 0.24, 0.07, 2), mAm, pluma, [0, 0.5, 0]);
      mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.3, 14), M.oscuro, pluma, null, [Math.PI / 2, 0, 0]);
      mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.56, 10), M.metal, pluma, [0.18, 0.38, 0], [0, 0, -0.12]); // pistón
      mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.4, 10), M.oscuro, pluma, [0.2, 0.2, 0], [0, 0, -0.12]);
      const brazo = group(pluma, [0, 1.0, 0], [0, 0, 1.9]);
      mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.28, 14), M.oscuro, brazo, null, [Math.PI / 2, 0, 0]);
      mesh(roundedBox(0.18, 0.7, 0.17, 0.06, 2), mAm, brazo, [0, 0.35, 0]);
      const cuch = group(brazo, [0, 0.72, 0], [0, 0, -0.5]); cuch.scale.setScalar(1.3);
      const cg = new THREE.CylinderGeometry(0.26, 0.26, 0.42, 14, 1, true, 0, Math.PI);
      const cm = mesh(cg, toon(0xc8901e, { side: THREE.DoubleSide, rim: 0xfff0c0, rimStrength: 0.4 }), cuch, [0.0, 0.18, 0], [Math.PI / 2, 0, -Math.PI / 2]);
      cm.userData.outlineThickness = 0.012;
      for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(0.12, 0.06, 0.06), M.metal, cuch, [-0.3, 0.24, -0.15 + i * 0.1]); // dientes
      Z.brazo = brazo;
      // cono de tránsito en el hombro
      const cono = group(Z.hombroF, [-0.05, 0.25, 0]);
      mesh(new THREE.ConeGeometry(0.13, 0.36, 16), toon(0xff6a20), cono, [0, 0.18, 0]);
      mesh(new THREE.CylinderGeometry(0.092, 0.108, 0.06, 16), toon(0xf4f0e8), cono, [0, 0.16, 0]).userData.noOutline = true;
      mesh(roundedBox(0.3, 0.04, 0.3, 0.01, 1), toon(0xff6a20), cono);
    },
    anim(Z, accion, k, at, t) {
      Z.baliza.rotation.y = t * 5;
      // la cuchara se balancea; al invocar cava hacia abajo
      Z.brazo.rotation.z = 1.9 + Math.sin(t * 1.3) * 0.05 + (accion === 'summon' ? k * 0.4 : 0);
      const pend = Z.armaA.pend;
      if (accion === 'shoot') {
        // barrido de la bola: se carga hacia atrás y la revolea hacia delante
        // carga (k 0–0.30): la bola va atrás y arriba del hombro; después el latigazo hacia delante
        const ant = smooth(0, 0.30, k) * (1 - smooth(0.30, 0.40, k)), sw = smooth(0.30, 0.42, k) * (1 - smooth(0.6, 1, k));
        // brazo en alto y la bola colgando hacia atrás sobre el hombro (−1.15), visible desde la cámara
        pend.rotation.z = -1.15 * ant + 1.5 * sw; Z.hombroA.rotation.z = 2.4 * ant + 0.9 * sw;
      } else if (accion !== 'summon') pend.rotation.z = Math.sin(t * 2.2) * (accion === 'walk' ? 0.35 : 0.12);
    },
  });
}

// ================================================================ 3 · ZOMBOT SEPULTURERO
// Encorvado y flaco: torso-ataúd de madera con flejes de hierro, galera, capa harapienta, farol de luz verde
// colgando de un brazo y pala gigante en el otro; lápida "R.I.P." a la espalda.
export function sepulturero() {
  return zombot({
    mundo: 3, locomocion: 'piernas', oxido: 4, rimFuerza: 0.6, adelante: 0.5,
    pierna: { grosor: 0.8, pie: 'garra', alto: 1.45, separacion: 0.5 },
    colores: { base: 0x9290bc, oscuro: 0x3a3450, acento: 0x8a8070, luz: 0x8dff6a, piel: 0x9fb88a, ojos: 0x9dff7a, uniforme: 0x2a2630, vidrio: 0xc8ffd8, rim: 0x9dff7a },
    chasis(torso, M) {
      // ataúd: hexágono alargado extruido (de canto, la tapa mira a la cámara)
      const s = new THREE.Shape();
      s.moveTo(-0.62, -0.22); s.lineTo(0.15, -0.5); s.lineTo(0.62, -0.32); s.lineTo(0.62, 0.32); s.lineTo(0.15, 0.5); s.lineTo(-0.62, 0.22); s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 4 });
      g.translate(0, 0, -0.45); g.rotateZ(Math.PI / 2);
      const tex = woodTexture().clone(); tex.needsUpdate = true; tex.repeat.set(1.5, 1.5);
      const mMadera = toon(0x7a5a44, { map: tex, rim: 0x9dff7a, rimStrength: 0.7, emissive: 0x0c2a08 }); M.tinte.push(mMadera);
      const ataud = mesh(g, mMadera, torso, [-0.05, 0.6, 0], [0, 0, -0.2]);
      ataud.userData.outlineThickness = 0.016;
      // flejes de hierro y bisagras
      for (const y of [-0.25, 0.3]) mesh(new THREE.BoxGeometry(0.98, 0.06, 1.02), M.oscuro, ataud, [0, y, 0]);
      for (const y of [-0.3, 0.35]) mesh(roundedBox(0.12, 0.08, 0.05, 0.02, 1), M.metal, ataud, [0.2, y, -0.52]);
      // tapa con cruz y R.I.P. bien visibles (cara a la cámara)
      const tapa = paintedTexture('zb_tapa', 256, (g, S) => {
        g.clearRect(0, 0, S, S);
        g.fillStyle = '#e8e2cc'; g.strokeStyle = '#1a1410'; g.lineWidth = S * 0.03;
        g.fillRect(S * 0.42, S * 0.06, S * 0.16, S * 0.6); g.strokeRect(S * 0.42, S * 0.06, S * 0.16, S * 0.6);
        g.fillRect(S * 0.24, S * 0.2, S * 0.52, S * 0.14); g.strokeRect(S * 0.24, S * 0.2, S * 0.52, S * 0.14);
        g.font = `bold ${S * 0.2}px serif`; g.textAlign = 'center'; g.lineWidth = S * 0.035; g.strokeText('R.I.P.', S / 2, S * 0.9); g.fillText('R.I.P.', S / 2, S * 0.9);
      });
      const dec = mesh(new THREE.PlaneGeometry(0.72, 0.72), new THREE.MeshBasicMaterial({ map: tapa, transparent: true, color: 0xd8ffd0 }), ataud, [0, 0.05, -0.5], [0, Math.PI, 0]);
      dec.userData.noOutline = true;
      return { cabina: [0.15, 1.02, 0], hombroF: [0.2, 0.72, -0.62], hombroA: [0.15, 0.72, 0.62] };
    },
    sombrero(cabeza, M) { // galera con cinta
      // echada hacia atrás y de ala corta: desde la cámara alta se le tiene que ver la cara
      mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.025, 24), M.oscuro, cabeza, [-0.05, 0.22, 0], [0, 0, 0.28]);
      const copa = group(cabeza, [-0.08, 0.22, 0], [0, 0, 0.28]);
      mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.42, 20), M.oscuro, copa, [0, 0.21, 0], [0, 0, 0.12]);
      mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.07, 20), toon(0x6a3a7a), copa, [0, 0.04, 0]);
    },
    armaFrente(h, M) { // pala gigante
      rotula(h, M, 0.2);
      mesh(capsule(0.1, 0.5), M.base, h, [0.08, -0.36, 0], [0, 0, 0.2]);
      const pala = group(h, [0.2, -0.75, -0.3], [-0.15, 0, -0.5]); // por fuera de la pierna delantera
      mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 10), toon(0x7a5a3a, { map: woodTexture() }), pala, [0, 0.2, 0]);
      mesh(roundedBox(0.22, 0.08, 0.08, 0.03, 1), toon(0x7a5a3a), pala, [0, 1.0, 0]);
      const hoja = roundedBox(0.42, 0.55, 0.04, 0.03, 2);
      { const p = hoja.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0) p.setX(i, p.getX(i) * (1 + y * 1.1)); p.setZ(i, p.getZ(i) + p.getX(i) * p.getX(i) * 0.5); } hoja.computeVertexNormals(); }
      mesh(hoja, M.metal, pala, [0, -0.85, 0]);
      mesh(new THREE.SphereGeometry(0.05, 8, 6), toon(0x5a3a2a), pala, [0.08, -0.95, -0.03], null, [1, 0.5, 0.3]).userData.noOutline = true; // tierra
      const muzzle = new THREE.Object3D(); muzzle.position.y = -1.1; pala.add(muzzle);
      return { muzzle, disparo(k) { pala.rotation.z = -0.5 + (k > 0 ? Math.sin(Math.min(1, k * 1.6) * Math.PI) * -0.9 : 0); } };
    },
    brazoAtras(h, M) { // farol verde
      rotula(h, M, 0.2);
      mesh(capsule(0.1, 0.45), M.base, h, [0.18, -0.25, 0], [0, 0, 0.9]);
      const mano = group(h, [0.45, -0.42, 0]);
      mesh(roundedBox(0.16, 0.14, 0.16, 0.04, 1), M.oscuro, mano);
      const farol = group(mano, [0, -0.1, 0]);
      mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12, Math.PI), M.metal, farol, [0, -0.02, 0], [0, 0, Math.PI]).userData.noOutline = true;
      const caja = group(farol, [0, -0.25, 0]);
      mesh(new THREE.ConeGeometry(0.15, 0.1, 4), M.oscuro, caja, [0, 0.14, 0], [0, Math.PI / 4, 0]);
      mesh(new THREE.BoxGeometry(0.18, 0.04, 0.18), M.oscuro, caja, [0, -0.12, 0]);
      for (const [x, z] of [[-0.08, -0.08], [0.08, -0.08], [-0.08, 0.08], [0.08, 0.08]]) mesh(new THREE.BoxGeometry(0.02, 0.22, 0.02), M.oscuro, caja, [x, 0, z]).userData.noOutline = true;
      const llama = mesh(new THREE.SphereGeometry(0.075, 12, 10), glow(0x9dff7a, 3), caja, [0, -0.01, 0], null, [1, 1.4, 1]); llama.userData.noOutline = true;
      const halo = mesh(new THREE.SphereGeometry(0.22, 14, 10), glow(0x8dff6a, 1.2, { transparent: true, opacity: 0.22, additive: true, depthWrite: false }), caja); halo.userData.noOutline = true;
      return { farol, llama, halo, invocar(k) { farol.rotation.z = -k * 0.8; } };
    },
    extras(Z, M) {
      const t = Z.torso;
      // capa harapienta con volumen: media campana abierta que envuelve la espalda, borde de abajo en jirones
      const H = 1.35, cg = new THREE.CylinderGeometry(0.64, 0.86, H, 18, 5, true, Math.PI * 0.9, Math.PI * 1.2);
      { const p = cg.attributes.position; for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = (H / 2 - y) / H, th = Math.atan2(x, z);
          const pl = 1 + Math.sin(th * 7) * 0.07 * u; p.setX(i, x * pl); p.setZ(i, z * pl); // pliegues que se abren hacia abajo
          if (u > 0.99) p.setY(i, y + (Math.round(th * 4.5) % 2 ? 0.22 : 0) + Math.sin(th * 13) * 0.04); // jirones
        } cg.computeVertexNormals(); }
      const capa = group(t, [-0.12, 1.12, 0]);
      const tela = mesh(cg, toon(0x5a2a7a, { side: THREE.DoubleSide, rim: 0x9dff7a, rimStrength: 0.35 }), capa, [0, -H / 2, 0]);
      tela.userData.outlineThickness = 0.012;
      // cuello alto de la capa
      mesh(new THREE.CylinderGeometry(0.7, 0.64, 0.22, 18, 1, true, Math.PI * 0.85, Math.PI * 1.3), toon(0x6a3a8a, { side: THREE.DoubleSide, rimStrength: 0.3 }), capa, [0, 0.08, 0]);
      Z.capa = capa;
      // lápida maciza a la espalda, atada sobre la capa
      const lap = paintedTexture('zb_rip', 128, (g, S) => {
        g.fillStyle = '#b4b4bc'; g.fillRect(0, 0, S, S);
        for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${i % 2 ? '40,40,50' : '220,220,230'},0.12)`; g.fillRect((i * 37) % S, (i * 61) % S, 3, 3); }
        g.fillStyle = '#24242c'; g.font = `bold ${S * 0.26}px serif`; g.textAlign = 'center'; g.fillText('R.I.P.', S / 2, S * 0.55);
        g.fillStyle = 'rgba(60,120,40,0.6)'; g.fillRect(0, S * 0.82, S, S * 0.18);
      });
      const mPiedra = toon(0xb4b4bc, { rim: 0x9dff7a, rimStrength: 0.4 });
      const lp = group(t, [-1.0, 1.3, -0.45], [0.4, Math.PI - 0.3, 0.15]); lp.scale.setScalar(1.3); // la cara con "R.I.P." mira a la cámara
      mesh(roundedBox(0.52, 0.62, 0.2, 0.05, 2), toon(0xffffff, { map: lap, rim: 0x9dff7a, rimStrength: 0.4 }), lp);
      mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.2, 18, 1, false, 0, Math.PI), mPiedra, lp, [0, 0.3, 0], [Math.PI / 2, 0, Math.PI / 2]);
      mesh(new THREE.SphereGeometry(0.12, 10, 8), toon(0x4a8a3a), lp, [0.18, 0.42, 0.02], null, [1, 0.5, 1.1]).userData.noOutline = true; // musgo
      mesh(new THREE.BoxGeometry(0.06, 0.7, 0.2), M.oscuro, lp, [-0.24, 0.05, -0.04]); // correa (por detrás del texto)
      // cadenas colgando del ataúd
      for (let i = 0; i < 6; i++) mesh(new THREE.TorusGeometry(0.035, 0.01, 5, 10), M.metal, t, [0.35, 0.1 - i * 0.06, -0.55], [0, i % 2 ? Math.PI / 2 : 0, 0]).userData.noOutline = true;
    },
    anim(Z, accion, k, at, t) {
      const a = Z.armaA;
      const brillo = accion === 'shoot' ? 1 + Math.sin(Math.min(1, k * 1.4) * Math.PI) * 1.2 : 1;
      a.llama.scale.set((1 + Math.sin(t * 17) * 0.15) * brillo, (1.4 + Math.sin(t * 13) * 0.25) * brillo, brillo);
      a.halo.scale.setScalar((1 + Math.sin(t * 9) * 0.1) * (1 + (brillo - 1) * 0.8));
      if (accion === 'summon') Z.hombroF.rotation.z *= 0.35; // la pala no cruza la cara
      if (accion !== 'summon') a.farol.rotation.z = Math.sin(t * 2.4) * 0.18;
      Z.capa.rotation.z = 0.04 + Math.sin(t * 2.1) * 0.04 + (accion === 'walk' ? 0.08 : 0);
      Z.torso.rotation.z += -0.12; // siempre encorvado
    },
  });
}

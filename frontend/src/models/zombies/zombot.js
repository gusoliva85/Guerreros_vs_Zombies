// Jefe Zombot: un mecha gigante de chatarra militar pilotado por un zombi dentro de una cúpula de vidrio.
// Los colores y el accesorio cambian según el mundo (opts.mundo 1..9). Mira hacia +X.
import * as THREE from 'three';
import { toon, glow, outline, shadows, roundedBox, capsule, cartoonEyes } from '../../core/toon.js';

const PALETAS = {
  1: { casco: 0x5f6b3a, detalle: 0x3a4224, luz: 0xff5030 },   // Trinchera: verde oliva
  2: { casco: 0x7a6a5a, detalle: 0x4a3f36, luz: 0xffa030 },   // Ciudad: chatarra marrón
  3: { casco: 0x3c4660, detalle: 0x232a3c, luz: 0x9fff70 },   // Noche: azul oscuro, luz verde
  4: { casco: 0xc8a060, detalle: 0x7a5a30, luz: 0xff7020 },   // Desierto: arena
  5: { casco: 0xd8dce8, detalle: 0x5a6070, luz: 0xff3070 },   // Futuro: blanco y neón
  6: { casco: 0x3a6a8a, detalle: 0x1f3a50, luz: 0x60e0ff },   // Puerto: azul naval
  7: { casco: 0xe8f0f8, detalle: 0x7a90a8, luz: 0x80d8ff },   // Ártico: blanco hielo
  8: { casco: 0x8a8a90, detalle: 0x5a3a20, luz: 0xff6a20 },   // Castillo: hierro y madera
  9: { casco: 0x2a2030, detalle: 0xc02050, luz: 0xff40c0 },   // Rock: negro y fucsia
};

export function build(opts = {}) {
  const mundo = opts.mundo || 1;
  const P = PALETAS[mundo] || PALETAS[1];
  const mCasco = toon(P.casco), mDet = toon(P.detalle), mMetal = toon(0x50545c), mOscuro = toon(0x26282c);
  const mPiel = toon(0x8fae6a), mVidrio = new THREE.MeshPhongMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.32, shininess: 120, specular: 0xffffff, depthWrite: false });
  const mLuz = glow(P.luz, 2.2);

  const root = new THREE.Group();
  const cuerpo = new THREE.Group(); root.add(cuerpo);
  const S = 1.0;

  // Piernas (articuladas en la cadera)
  const piernas = [];
  for (const lado of [-1, 1]) {
    const cadera = new THREE.Group(); cadera.position.set(0, 1.25 * S, lado * 0.55); cuerpo.add(cadera);
    const muslo = new THREE.Mesh(capsule(0.22, 0.5), mDet); muslo.position.y = -0.35; cadera.add(muslo);
    const rodilla = new THREE.Group(); rodilla.position.y = -0.7; cadera.add(rodilla);
    const rotula = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), mMetal); rodilla.add(rotula);
    const canilla = new THREE.Mesh(roundedBox(0.36, 0.55, 0.36, 0.08), mCasco); canilla.position.y = -0.3; rodilla.add(canilla);
    const pie = new THREE.Mesh(roundedBox(0.75, 0.2, 0.5, 0.07), mDet); pie.position.set(0.12, -0.6, 0); rodilla.add(pie);
    const garra = new THREE.Mesh(roundedBox(0.2, 0.12, 0.46, 0.04), mOscuro); garra.position.set(0.5, -0.64, 0); rodilla.add(garra);
    piernas.push({ cadera, rodilla });
  }

  // Torso
  const torso = new THREE.Group(); torso.position.y = 1.55 * S; cuerpo.add(torso);
  const caja = new THREE.Mesh(roundedBox(1.25, 1.0, 1.45, 0.18), mCasco); caja.position.y = 0.35; torso.add(caja);
  const panza = new THREE.Mesh(roundedBox(0.2, 0.55, 0.9, 0.06), mDet); panza.position.set(0.63, 0.25, 0); torso.add(panza);
  for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mLuz); l.position.set(0.74, 0.42 - i * 0.16, 0.3); l.userData.noOutline = true; torso.add(l); }
  const rejilla = new THREE.Mesh(roundedBox(0.12, 0.3, 0.6, 0.04), mOscuro); rejilla.position.set(0.66, 0.2, -0.25); torso.add(rejilla);
  // número de serie pintado (placa)
  const placa = new THREE.Mesh(roundedBox(0.04, 0.22, 0.42, 0.03), toon(0xf2d040)); placa.position.set(0.65, 0.62, -0.32); torso.add(placa);
  // remaches
  for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), mMetal); r.position.set(0.63, 0.75, -0.6 + i * 0.24); r.userData.noOutline = true; torso.add(r); }
  // chimeneas de escape
  for (const z of [-0.45, 0.45]) { const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.5, 12), mOscuro); ch.position.set(-0.55, 0.95, z); ch.rotation.z = 0.3; torso.add(ch); }

  // Cúpula con el piloto zombi
  const cabina = new THREE.Group(); cabina.position.set(0.05, 0.92, 0); torso.add(cabina);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.16, 24), mDet); cabina.add(base);
  const piloto = new THREE.Group(); piloto.position.y = 0.28; cabina.add(piloto);
  const cabeza = new THREE.Mesh(new THREE.SphereGeometry(0.3, 22, 18), mPiel); cabeza.scale.set(1, 1.05, 1); piloto.add(cabeza);
  const ojos = cartoonEyes({ glowIris: true, iris: 0xffe040 }); ojos.rotation.y = Math.PI / 2; ojos.position.set(0.24, 0.05, 0); ojos.scale.setScalar(1.35); piloto.add(ojos);
  const boca = new THREE.Mesh(roundedBox(0.05, 0.08, 0.22, 0.02), toon(0x3a1a1a)); boca.position.set(0.27, -0.13, 0.02); boca.userData.noOutline = true; piloto.add(boca);
  for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.04), toon(0xf4f0d0)); d.position.set(0.295, -0.1, -0.06 + i * 0.07); d.userData.noOutline = true; piloto.add(d); }
  const gorra = new THREE.Mesh(new THREE.SphereGeometry(0.31, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.4), mDet); gorra.position.y = 0.06; gorra.rotation.z = -0.15; piloto.add(gorra);
  const cupula = new THREE.Mesh(new THREE.SphereGeometry(0.52, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2), mVidrio); cupula.position.y = 0.06; cupula.userData.noOutline = true; cabina.add(cupula);
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.045, 10, 32), mMetal); aro.rotation.x = Math.PI / 2; aro.position.y = 0.07; cabina.add(aro);
  // antena con luz
  const antena = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.6, 8), mOscuro); antena.position.set(-0.3, 0.6, 0.35); cabina.add(antena);
  const punta = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), mLuz); punta.position.set(-0.3, 0.92, 0.35); punta.userData.noOutline = true; cabina.add(punta);

  // Brazos: izquierdo (hacia la cámara, +Z) cañón; derecho garra
  const hombroC = new THREE.Group(); hombroC.position.set(0.1, 0.55, 0.88); torso.add(hombroC);
  hombroC.add(new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), mDet));
  const brazoC = new THREE.Mesh(capsule(0.14, 0.45), mMetal); brazoC.position.set(0.15, -0.35, 0.05); brazoC.rotation.z = 0.4; hombroC.add(brazoC);
  const canon = new THREE.Group(); canon.position.set(0.35, -0.65, 0.08); hombroC.add(canon);
  const tubo = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.95, 16), mCasco); tubo.rotation.z = -Math.PI / 2; tubo.position.x = 0.3; canon.add(tubo);
  const boquilla = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.14, 16), mOscuro); boquilla.rotation.z = -Math.PI / 2; boquilla.position.x = 0.8; canon.add(boquilla);
  const muzzle = new THREE.Object3D(); muzzle.position.x = 0.9; canon.add(muzzle);

  const hombroG = new THREE.Group(); hombroG.position.set(0.1, 0.55, -0.88); torso.add(hombroG);
  hombroG.add(new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), mDet));
  const brazoG = new THREE.Mesh(capsule(0.14, 0.5), mMetal); brazoG.position.set(0.12, -0.4, -0.05); brazoG.rotation.z = 0.3; hombroG.add(brazoG);
  const mano = new THREE.Group(); mano.position.set(0.3, -0.8, -0.05); hombroG.add(mano);
  mano.add(new THREE.Mesh(roundedBox(0.3, 0.24, 0.3, 0.06), mDet));
  const dedos = [];
  for (const z of [-0.1, 0.1]) { const d = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.32, 10), mOscuro); d.position.set(0.12, -0.2, z); d.rotation.z = Math.PI + 0.4; mano.add(d); dedos.push(d); }

  // Accesorio temático
  const acc = new THREE.Group(); torso.add(acc);
  if (mundo === 8) { // cuernos de dragón
    for (const z of [-0.4, 0.4]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.5, 12), toon(0xf0e0c0)); c.position.set(0.2, 1.0, z); c.rotation.x = z > 0 ? -0.4 : 0.4; acc.add(c); }
  } else if (mundo === 9) { // cresta punk
    for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.4, 8), toon(0xff40c0)); c.position.set(-0.3 + i * 0.15, 1.05, 0); acc.add(c); }
  } else if (mundo === 7) { // carámbanos
    for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.22, 8), toon(0xdff4ff)); c.position.set(0.64, -0.1, -0.6 + i * 0.24); c.rotation.z = Math.PI; c.userData.noOutline = true; acc.add(c); }
  } else if (mundo === 6) { // ancla al hombro
    const a = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 8, 20, Math.PI), mOscuro); a.position.set(-0.2, 0.9, -0.5); a.rotation.z = Math.PI; acc.add(a);
  } else { // bandera pirata zombi
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 6), mOscuro); m.position.set(-0.6, 1.2, -0.5); acc.add(m);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.3), toon(0x2a2a2a, { side: THREE.DoubleSide })); b.position.set(-0.38, 1.5, -0.5); b.userData.noOutline = true; acc.add(b);
  }

  outline(root, 0.02); shadows(root);

  let accion = 'idle', at = 0, t0 = 0;
  const durs = { shoot: 0.9, summon: 1.2, die: 2.5 };
  return {
    root, muzzle,
    play(a) { accion = a; at = 0; return durs[a] || 0; },
    update(dt) {
      at += dt; t0 += dt;
      const paso = accion === 'walk' ? Math.sin(t0 * 3.2) : 0;
      piernas[0].cadera.rotation.z = paso * 0.35; piernas[1].cadera.rotation.z = -paso * 0.35;
      piernas[0].rodilla.rotation.z = -Math.max(0, paso) * 0.5; piernas[1].rodilla.rotation.z = -Math.max(0, -paso) * 0.5;
      cuerpo.position.y = accion === 'walk' ? Math.abs(Math.cos(t0 * 3.2)) * 0.08 : Math.sin(t0 * 1.6) * 0.03;
      torso.rotation.x = Math.sin(t0 * 1.2) * 0.03;
      piloto.rotation.y = Math.sin(t0 * 0.9) * 0.25; piloto.position.y = 0.28 + Math.sin(t0 * 5) * 0.01;
      boca.scale.y = 1 + Math.abs(Math.sin(t0 * 6)) * 0.6;
      punta.scale.setScalar(0.8 + Math.abs(Math.sin(t0 * 4)) * 0.6);
      ojos.userData.blink && ojos.userData.blink((t0 % 4) > 3.88 ? 1 : 0);
      hombroC.rotation.z = 0; hombroG.rotation.z = 0; canon.position.x = 0.35; torso.rotation.z = 0;
      if (accion === 'shoot' && at < durs.shoot) {
        const k = at / durs.shoot;
        hombroC.rotation.z = Math.sin(Math.min(1, k * 3) * Math.PI / 2) * 0.35;
        canon.position.x = 0.35 - (k > 0.3 && k < 0.5 ? 0.18 : 0);
      } else if (accion === 'summon' && at < durs.summon) {
        const k = Math.sin((at / durs.summon) * Math.PI);
        hombroC.rotation.z = k * 1.2; hombroG.rotation.z = k * 1.4; torso.rotation.z = -k * 0.12;
        dedos.forEach((d, i) => (d.rotation.x = (i ? 1 : -1) * k * 0.6));
      } else if (accion === 'die') {
        const k = Math.min(1, at / 2);
        torso.rotation.z = -k * 0.5; hombroC.rotation.z = -k * 0.8; hombroG.rotation.z = -k * 0.6;
        piloto.rotation.z = Math.sin(at * 20) * 0.2 * (1 - k); cupula.material.opacity = 0.32 * (1 - k * 0.6);
      } else if (accion === 'shoot' || accion === 'summon') accion = 'idle';
    },
  };
}

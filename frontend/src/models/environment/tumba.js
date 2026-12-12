// Tumba de guerra: fusil clavado en un montículo con un casco encima y una placa. Obstáculo del Frente Nocturno.
import * as THREE from 'three';
import { toon, glow, outline, shadows, roundedBox } from '../../core/toon.js';

export function build() {
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const tierra = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), toon(0x6a5238));
  tierra.scale.set(1.15, 0.38, 0.9); body.add(tierra);
  for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.DodecahedronGeometry(0.05 + Math.random() * 0.03, 0), toon(0x8a8478)); const a = (i / 6) * 6.28; p.position.set(Math.cos(a) * 0.36, 0.03, Math.sin(a) * 0.28); p.rotation.set(Math.random() * 3, Math.random() * 3, 0); body.add(p); }
  const fusil = new THREE.Group(); fusil.position.set(0, 0.08, 0); fusil.rotation.z = 0.08; body.add(fusil);
  const culata = new THREE.Mesh(roundedBox(0.07, 0.22, 0.05, 0.02), toon(0x7a4a24)); culata.position.y = 0.52; fusil.add(culata);
  const cañon = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 8), toon(0x3a3a40)); cañon.position.y = 0.2; fusil.add(cañon);
  const cuerpo = new THREE.Mesh(roundedBox(0.06, 0.2, 0.05, 0.015), toon(0x5a3a20)); cuerpo.position.y = 0.36; fusil.add(cuerpo);
  const casco = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), toon(0x4f5c2a));
  casco.position.y = 0.6; casco.rotation.z = 0.25; casco.scale.set(1, 0.85, 1); fusil.add(casco);
  const ala = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 6, 22), toon(0x3e4820)); ala.rotation.x = Math.PI / 2; ala.position.y = 0.6; ala.rotation.y = 0.25; fusil.add(ala);
  const placa = new THREE.Mesh(roundedBox(0.09, 0.05, 0.01, 0.01), toon(0xc8c8b8, { rimStrength: 0.6 })); placa.position.set(0.03, 0.42, 0.04); placa.rotation.z = -0.3; fusil.add(placa);
  const vela = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 8), toon(0xf0e8d0)); vela.position.set(0.2, 0.06, 0.16); body.add(vela);
  const llama = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), glow(0xffb040, 3)); llama.scale.y = 1.6; llama.position.set(0.2, 0.13, 0.16); body.add(llama);
  const luz = new THREE.PointLight(0xffa040, 0.5, 1.6); luz.position.set(0.2, 0.25, 0.16); body.add(luz);
  outline(root); shadows(root);
  let t = Math.random() * 10;
  return { root, play() { return 0; }, update(dt) { t += dt; const f = 0.85 + Math.sin(t * 13) * 0.1 + Math.sin(t * 7.3) * 0.08; llama.scale.set(f, 1.6 * f, f); luz.intensity = 0.4 * f; } };
}

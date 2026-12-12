// Modelo provisional genérico (se reemplaza por el arte final de cada personaje).
import * as THREE from 'three';
import { toon, glow, outline, shadows, capsule, cartoonEyes } from '../core/toon.js';

export function placeholder({ color = 0x6b7a3a, height = 0.8, zombie = false, armor = null, gun = false } = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const torso = new THREE.Mesh(capsule(0.2, height * 0.35), toon(color));
  torso.position.y = height * 0.45; body.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 16), toon(zombie ? 0x9fb07a : 0xf2c79a));
  head.position.y = height * 0.9; body.add(head);
  const eyes = cartoonEyes({ glowIris: zombie, iris: zombie ? 0xffe040 : 0x2a1a10 });
  eyes.rotation.y = Math.PI / 2; eyes.position.set(0.16, height * 0.93, 0); body.add(eyes);
  let armorMesh = null, arm = null, muzzle = new THREE.Object3D();
  if (armor) { armorMesh = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), toon(armor)); armorMesh.position.y = height * 0.95; body.add(armorMesh); }
  arm = new THREE.Mesh(capsule(0.06, 0.25), toon(color)); arm.position.set(0.12, height * 0.55, 0.2); arm.rotation.z = -1.2; body.add(arm);
  if (gun) { const g = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.08, 0.08), toon(0x333333)); g.position.set(0.3, height * 0.55, 0.15); body.add(g); muzzle.position.set(0.5, height * 0.55, 0.15); }
  body.add(muzzle);
  outline(root); shadows(root);
  let action = zombie ? 'walk' : 'idle', at = 0, t0 = 0;
  return {
    root, muzzle,
    update(dt, t) {
      at += dt; t0 += dt;
      if (action === 'walk') { body.rotation.z = Math.sin(t0 * 4) * 0.08; body.position.y = Math.abs(Math.sin(t0 * 4)) * 0.04; }
      else if (action === 'eat') { body.rotation.z = -0.2 + Math.sin(t0 * 12) * 0.1; }
      else if (action === 'die') { body.rotation.z = Math.min(1, at / 0.8) * 1.5; }
      else { body.scale.y = 1 + Math.sin(t0 * 3) * 0.03; if (at < 0.2) body.position.x = -0.05 * (1 - at / 0.2); else body.position.x = 0; }
      eyes.userData.blink((t0 % 3.5) > 3.4 ? 1 : 0);
    },
    play(a) { if (a === 'shoot' || a === 'produce' || a === 'hurt' || a === 'place') { at = 0; return 0.3; } action = a; at = 0; return a === 'die' ? 1.0 : 0; },
    setArmorStage() {},
    detach(part) { if (part === 'armor' && armorMesh) { const m = armorMesh; armorMesh = null; return m; } if (part === 'arm' && arm) { const m = arm; arm = null; return m; } if (part === 'head') { return head; } return null; },
  };
}

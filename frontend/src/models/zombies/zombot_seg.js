// Segmento invisible del jefe Zombot (uno por fila). No se dibuja: sólo existe para recibir impactos.
import * as THREE from 'three';
export function build() {
  const root = new THREE.Group();
  return { root, muzzle: new THREE.Object3D(), update() {}, play() { return 0; }, setArmorStage() {}, detach() { return null; } };
}

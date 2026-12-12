// Genera retratos PNG de los modelos 3D para las tarjetas y el HUD (renderizado offscreen).
import * as THREE from 'three';
import { buildModel } from '../models/index.js';

export function makeThumbs(list) {
  const S = 256;
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(S, S); r.setPixelRatio(1);
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xe8f4ff, 0x7a6a4a, 1.5));
  const key = new THREE.DirectionalLight(0xfff0d0, 2.6); key.position.set(2, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfe0ff, 1.4); rim.position.set(-3, 2, -4); scene.add(rim);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
  const out = {};
  for (const { key: k, id, yaw = -0.5, fit = 'body', action } of list) {
    const m = buildModel(id);
    if (action) m.play(action);
    m.update(0.5, 0.5);
    m.root.rotation.y = yaw;
    scene.add(m.root);
    m.root.updateMatrixWorld(true);
    const box = new THREE.Box3();
    m.root.traverse((o) => { if (o.isMesh && !o.userData.isOutlineMesh && o.visible) box.expandByObject(o); });
    const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    let h, cy;
    if (fit === 'head') { h = size.y * 0.5; cy = box.max.y - h * 0.5; }
    else { h = Math.max(size.y, size.x * 0.9) * 1.04; cy = c.y + size.y * 0.04; }
    const d = h / 2 / Math.tan(THREE.MathUtils.degToRad(15));
    cam.position.set(c.x, cy + h * 0.12, c.z + d); cam.lookAt(c.x, cy, c.z);
    r.render(scene, cam);
    out[k] = r.domElement.toDataURL('image/png');
    scene.remove(m.root);
  }
  r.dispose(); r.forceContextLoss();
  return out;
}

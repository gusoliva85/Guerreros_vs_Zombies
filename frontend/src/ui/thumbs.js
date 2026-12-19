// Genera retratos de los modelos 3D para las tarjetas y el HUD (renderizado offscreen).
// En el juego se usan las imágenes ya generadas de public/retratos/ (tools/retratos.mjs); esto queda como
// respaldo para los que falten.
import * as THREE from 'three';
import { buildModel } from '../models/index.js';
import { setDetalle, getDetalle } from '../core/three-lod.js';

// S: lado en píxeles (tools/icono.mjs lo pide grande para el ícono de la app).
export function makeThumbs(list, formato = 'image/png', calidad = 0.9, S = 256) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(S, S); r.setPixelRatio(1);
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xe8f4ff, 0x7a6a4a, 1.5));
  const key = new THREE.DirectionalLight(0xfff0d0, 2.6); key.position.set(2, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfe0ff, 1.4); rim.position.set(-3, 2, -4); scene.add(rim);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
  const out = {};
  const det = getDetalle(); setDetalle(1); // los retratos, con el detalle completo
  for (const { key: k, id, yaw = -0.5, fit = 'body', action, alto = Infinity, preparar } of list) {
    const m = buildModel(id);
    if (action) m.play(action);
    if (preparar) preparar(m.root); // p. ej. tools/icono.mjs oculta piezas que ensucian el ícono
    m.update(0.5, 0.5);
    m.root.rotation.y = yaw;
    scene.add(m.root);
    m.root.updateMatrixWorld(true);
    const box = new THREE.Box3();
    // encuadre: sólo piezas que se ven, ni vacías ni hilos (sogas, cables) que estiran la caja
    const vis = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
    m.root.traverse((o) => {
      if (!o.isMesh || o.userData.isOutlineMesh || !vis(o) || !o.geometry.attributes.position || !o.geometry.attributes.position.count) return;
      const b = new THREE.Box3().setFromObject(o); if (b.isEmpty() || !isFinite(b.min.x + b.max.x)) return;
      if (b.min.y > alto) return;
      const t = b.getSize(new THREE.Vector3()); const d = [t.x, t.y, t.z].sort((a, b2) => a - b2); if (d[1] < 0.04 || (d[1] < 0.1 && d[2] > 1)) return;
      box.union(b);
    });
    const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    let h, cy;
    if (fit === 'head') { h = size.y * 0.5; cy = box.max.y - h * 0.5; }
    else { h = Math.max(size.y, size.x * 0.9) * 1.04; cy = c.y + size.y * 0.04; }
    const d = h / 2 / Math.tan(THREE.MathUtils.degToRad(15));
    cam.position.set(c.x, cy + h * 0.12, c.z + d); cam.lookAt(c.x, cy, c.z);
    r.render(scene, cam);
    out[k] = r.domElement.toDataURL(formato, calidad);
    scene.remove(m.root);
  }
  setDetalle(det);
  r.dispose(); r.forceContextLoss();
  return out;
}

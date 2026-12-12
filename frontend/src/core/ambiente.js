// Ambientes de iluminación por mundo (día / noche). Ajusta luces, niebla, exposición y bloom del stage.
import * as THREE from 'three';

const PRESETS = {
  dia: { hemiSky: 0xcfe9ff, hemiGround: 0x6b5a3a, hemi: 1.25, sun: 0xfff0d0, sunI: 2.6, rim: 0xb8d8ff, rimI: 0.9, exp: 1.05, bloom: 0.38, fondo: 0x8fd3ff, niebla: null },
  desierto: { hemiSky: 0xffe6c0, hemiGround: 0x9a7040, hemi: 1.2, sun: 0xffd8a0, sunI: 2.9, rim: 0xffc080, rimI: 0.8, exp: 1.05, bloom: 0.42, fondo: 0xf0c890, niebla: 0xe8c08a },
  playa: { hemiSky: 0xcfeeff, hemiGround: 0xc8a870, hemi: 1.15, sun: 0xfff0d8, sunI: 2.8, rim: 0xbfe8ff, rimI: 0.9, exp: 1.02, bloom: 0.4, fondo: 0x9fd8f0, niebla: 0xb0e0f0 },
  futuro: { hemiSky: 0xa8c8ff, hemiGround: 0x403060, hemi: 1.0, sun: 0xd8e4ff, sunI: 2.4, rim: 0x60f0ff, rimI: 1.3, exp: 0.98, bloom: 0.62, fondo: 0x6070a8, niebla: 0x7080b8 },
  artico: { hemiSky: 0xdff0ff, hemiGround: 0x8aa0c0, hemi: 1.3, sun: 0xeaf4ff, sunI: 2.3, rim: 0xc8e8ff, rimI: 1.1, exp: 1.0, bloom: 0.45, fondo: 0xc8dcf0, niebla: 0xd0e2f4 },
  castillo: { hemiSky: 0xffd8b0, hemiGround: 0x6a5040, hemi: 1.1, sun: 0xffc890, sunI: 2.5, rim: 0xffa070, rimI: 1.0, exp: 1.0, bloom: 0.45, fondo: 0xe8a878, niebla: 0xd8a080 },
  rock: { hemiSky: 0xb0a0e0, hemiGround: 0x302040, hemi: 0.85, sun: 0xffd0f0, sunI: 1.9, rim: 0xff4060, rimI: 1.4, exp: 0.95, bloom: 0.6, fondo: 0x302050, niebla: 0x403060 },
  noche: { hemiSky: 0x4a5a9a, hemiGround: 0x14121e, hemi: 0.55, sun: 0x8fa8ff, sunI: 0.95, rim: 0x7fa0ff, rimI: 1.4, exp: 0.82, bloom: 0.5, fondo: 0x0e1430, niebla: 0x161c3a },
};

let luciernagas = null;
export function aplicarAmbiente(stage, nombre = 'dia') {
  const p = PRESETS[nombre] || PRESETS.dia;
  stage.hemi.color.set(p.hemiSky); stage.hemi.groundColor.set(p.hemiGround); stage.hemi.intensity = p.hemi;
  stage.sun.color.set(p.sun); stage.sun.intensity = p.sunI;
  stage.rim.color.set(p.rim); stage.rim.intensity = p.rimI;
  stage.renderer.toneMappingExposure = p.exp;
  stage.bloom.strength = p.bloom;
  if (!stage._fogDia && stage.scene.fog) stage._fogDia = { color: stage.scene.fog.color.clone(), near: stage.scene.fog.near, far: stage.scene.fog.far };
  if (stage.scene.fog) {
    if (p.niebla) { stage.scene.fog.color.set(p.niebla); stage.scene.fog.near = 14; stage.scene.fog.far = 42; }
    else if (stage._fogDia) { stage.scene.fog.color.copy(stage._fogDia.color); stage.scene.fog.near = stage._fogDia.near; stage.scene.fog.far = stage._fogDia.far; }
  }
  if (stage.scene.background && stage.scene.background.isColor) stage.scene.background.set(p.fondo);
  // luciérnagas / brasas flotantes de noche
  if (luciernagas) { stage.scene.remove(luciernagas); luciernagas = null; }
  if (nombre === 'noche') {
    const n = 120, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = -3 + Math.random() * 16; pos[i * 3 + 1] = 0.2 + Math.random() * 2.5; pos[i * 3 + 2] = -3 + Math.random() * 10; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ color: new THREE.Color(0xd8ff70).multiplyScalar(3), size: 0.07, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    luciernagas = new THREE.Points(g, m); luciernagas.userData.base = pos.slice();
    stage.scene.add(luciernagas);
  }
  if (nombre === 'artico') {
    const n = 420, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = -4 + Math.random() * 18; pos[i * 3 + 1] = Math.random() * 7; pos[i * 3 + 2] = -4 + Math.random() * 12; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; const cx = cv.getContext('2d');
    const gr = cx.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 32, 32);
    const m = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(cv), color: 0xffffff, size: 0.12, transparent: true, opacity: 0.9, depthWrite: false });
    nieve = new THREE.Points(g, m); stage.scene.add(nieve); stage._nieve = nieve;
  } else if (stage._nieve) { stage.scene.remove(stage._nieve); stage._nieve = null; nieve = null; }
}
let nieve = null;
let _tPrev = 0;
export function actualizarAmbiente(t) {
  if (nieve) {
    const dt = Math.min(0.05, Math.max(0, t - _tPrev)); _tPrev = t;
    const a = nieve.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) {
      a.array[i * 3 + 1] -= dt * (0.5 + (i % 7) * 0.08);
      a.array[i * 3] -= dt * (0.35 + Math.sin(t + i) * 0.2);
      if (a.array[i * 3 + 1] < 0) { a.array[i * 3 + 1] = 7; a.array[i * 3] = -4 + Math.random() * 18; }
    }
    a.needsUpdate = true;
  }
  if (!luciernagas) return;
  const a = luciernagas.geometry.attributes.position, b = luciernagas.userData.base;
  for (let i = 0; i < a.count; i++) {
    a.array[i * 3] = b[i * 3] + Math.sin(t * 0.7 + i) * 0.3;
    a.array[i * 3 + 1] = b[i * 3 + 1] + Math.sin(t * 1.3 + i * 2.1) * 0.15;
    a.array[i * 3 + 2] = b[i * 3 + 2] + Math.cos(t * 0.6 + i * 1.7) * 0.3;
  }
  a.needsUpdate = true;
  luciernagas.material.opacity = 0.6 + Math.sin(t * 3) * 0.3;
}

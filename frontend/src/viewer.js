// Visor para revisión visual. Parámetros URL:
//  ?model=pistolero&action=shoot&cam=close|game&t=1.2   → un modelo (cam close = retrato 3/4)
//  ?scene=field                                          → escenario completo desde la cámara de juego con personajes de muestra
//  ?lineup=soldiers|zombies                              → todos en fila
// window.__ready = true cuando terminó de preparar la escena (usado por tools/captura.mjs).
import * as THREE from 'three';
const q = new URLSearchParams(location.search);
import { createStage } from './core/stage.js';
import { GAME_CAMERA, applyCamera, SOLDIER_YAW, ZOMBIE_YAW } from './core/cameras.js';
import { buildModel, SOLDIER_IDS, ZOMBIE_IDS } from './models/index.js';
import { buildField } from './models/environment/campo.js';
import { aplicarAmbiente, actualizarAmbiente } from './core/ambiente.js';

// tema → ambiente de luz (igual que en el juego: mundo 1..9)
const AMB = { trinchera: 'dia', ciudad: 'dia', noche: 'noche', desierto: 'desierto', futuro: 'futuro', puerto: 'playa', artico: 'artico', castillo: 'castillo', rock: 'rock' };
const TEMA = q.get('tema') || 'trinchera';

const stage = createStage(document.getElementById('app'));
const { scene, camera } = stage;
const insts = [];
const OPTS = q.get('mundo') ? { mundo: +q.get('mundo') } : undefined;
const add = (id, x, z, yaw, action) => {
  const m = buildModel(id, OPTS); m.root.position.set(x, 0, z); m.root.rotation.y = yaw;
  scene.add(m.root); if (action) m.play(action); insts.push(m); return m;
};
const isZ = (id) => ZOMBIE_IDS.includes(id);
let field = null;

if (q.get('scene') === 'field') {
  field = buildField(TEMA); scene.add(field.root);
  if (field.root.userData.fog) scene.fog = field.root.userData.fog;
  aplicarAmbiente(stage, q.get('amb') || AMB[TEMA] || 'dia');
  applyCamera(camera, q.get('cam') === 'wide' ? { pos: [3.6, 9, 20], target: [3.6, 0, -2], fov: 40 } : GAME_CAMERA);
  const demo = [['cocinero', 0, 0], ['pistolero', 1, 1], ['ametrallador', 2, 2], ['mortero', 0, 3], ['bazuca', 1, 4], ['cocinero', 0, 2], ['pistolero', 2, 0]];
  if (q.get('pj') !== '0') for (const [id, c, r] of demo) add(id, c, r, SOLDIER_YAW);
  const zs = [['recluta', 6.2, 0], ['casco', 7.4, 1], ['blindado', 5.6, 2], ['abanderado', 8.1, 3], ['recluta', 4.3, 4], ['casco', 8.6, 4]];
  if (q.get('pj') !== '0') for (const [id, x, r] of zs) add(id, x, r, ZOMBIE_YAW, 'walk');
  for (let r = 0; r < 5; r++) add('minitanque', -0.95, r, 0);
  stage.aimSun(4, 0, 2);
  // agua de marea de prueba (Mundo 6): ?agua=5 → borde del agua en x=5 (como game.js)
  if (q.has('agua')) {
    const x0 = parseFloat(q.get('agua')) - 0.5, x1 = 10.8;
    const agua = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 6), new THREE.MeshPhongMaterial({ color: 0x2c9fd0, emissive: 0x062a40, specular: 0xbfefff, shininess: 80, transparent: true, opacity: 0.86, depthWrite: false }));
    agua.rotation.x = -Math.PI / 2; agua.position.set((x0 + x1) / 2, 0.05, 2); agua.renderOrder = 2; scene.add(agua);
  }
} else if (q.get('lineup')) {
  const ids = q.get('lineup') === 'zombies' ? ZOMBIE_IDS : SOLDIER_IDS;
  if (q.get('ground') !== '0') { field = buildField(); scene.add(field.root); }
  ids.forEach((id, i) => add(id, i * 1.3, 2, isZ(id) ? ZOMBIE_YAW : SOLDIER_YAW, isZ(id) ? (q.get('action') || 'walk') : q.get('action')));
  const cx = (ids.length - 1) * 1.3 / 2;
  camera.fov = 30; camera.position.set(cx, 2.6, 2 + 6.4); camera.lookAt(cx, 0.55, 2); camera.updateProjectionMatrix();
  stage.aimSun(cx, 0, 2);
} else {
  const id = q.get('model') || 'pistolero';
  if (q.get('ground') !== '0') { field = buildField(); scene.add(field.root); }
  const m = add(id, 2, 2, q.has('yaw') ? +q.get('yaw') : isZ(id) ? ZOMBIE_YAW : SOLDIER_YAW);
  if (q.get('action')) m.play(q.get('action'));
  if (q.get('cam') === 'game') applyCamera(camera, GAME_CAMERA);
  else if (q.get('cam') === 'jefe') { camera.fov = 30; camera.position.set(0.2, 2.6, 2 + 9); camera.lookAt(2, 1.5, 2); camera.updateProjectionMatrix(); }
  else { camera.fov = 28; camera.position.set(2, 1.25, 2 + 3.6); camera.lookAt(2, 0.5, 2); camera.updateProjectionMatrix(); }
  stage.aimSun(2, 0, 2);
}
document.getElementById('info').textContent = location.search;

// Avance de tiempo determinista opcional (t=segundos) para capturas en un instante concreto.
const fixedT = q.has('t') ? parseFloat(q.get('t')) : null;
let time = 0;
if (fixedT !== null) {
  const steps = Math.round(fixedT * 60);
  for (let i = 0; i < steps; i++) { time += 1 / 60; for (const m of insts) m.update(1 / 60, time); field && field.update(1 / 60, time); actualizarAmbiente(time); }
  stage.render();
  for (const m of insts) m.root.visible = false;
  stage.renderer.render(scene, camera); window.__drawCalls = stage.renderer.info.render.calls;
  for (const m of insts) m.root.visible = true; document.getElementById('info').textContent = location.search + '  calls=' + window.__drawCalls;
  stage.render(); window.__ready = true;
} else {
  let last = performance.now();
  stage.renderer.setAnimationLoop(() => {
    const now = performance.now(); const dt = Math.min((now - last) / 1000, 0.05); last = now; time += dt;
    for (const m of insts) m.update(dt, time); field && field.update(dt, time); actualizarAmbiente(time);
    stage.render();
  });
  setTimeout(() => (window.__ready = true), 600);
}

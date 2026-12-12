// Página de prueba de efectos: /vfx-test.html?fx=all|explosion|ice|goo|metal|flesh|muzzle|dust|sparkle|trails&t=2&cam=game|close&x=4&z=2
// Con t: simula de forma determinista hasta t y renderiza una vez (window.__ready). Sin t: bucle en vivo.
import * as THREE from 'three';
import { createStage } from '../core/stage.js';
import { GAME_CAMERA, applyCamera, SOLDIER_YAW, ZOMBIE_YAW } from '../core/cameras.js';
import { buildField } from '../models/environment/campo.js';
import { buildModel } from '../models/index.js';
import { VFX } from './vfx.js';
import { buildBullet, buildShell, buildIceRocket, buildGlob, buildBoomerang } from '../game/projectiles.js';

const q = new URLSearchParams(location.search);
const fx = q.get('fx') || 'all';
const stage = createStage(document.getElementById('app'));
const { scene, camera } = stage;
const field = buildField(); scene.add(field.root);
const world = new THREE.Group(); scene.add(world);
const vfx = new VFX(world, camera, stage.renderer);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const models = [];
const addM = (id, x, z, yaw, act) => { const m = buildModel(id); m.root.position.set(x, 0, z); m.root.rotation.y = yaw; if (act) m.play(act); world.add(m.root); models.push(m); return m; };

let seed = 7; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const T = q.has('t') ? parseFloat(q.get('t')) : null;
const period = parseFloat(q.get('period') || '3');
const events = [];
const at = (time, fn) => events.push({ time, fn });
const projs = [];
const shoot = (kind, x, y, z, speed) => {
  const m = kind === 'bala' ? buildBullet() : kind === 'hielo' ? buildIceRocket() : kind === 'glob' ? buildGlob() : kind === 'boom' ? buildBoomerang() : buildShell();
  m.position.set(x, y, z); world.add(m); projs.push({ kind, m, x, y, z, speed, life: 0, x0: x });
};
const cx = parseFloat(q.get('x') || '4'), cz = parseFloat(q.get('z') || '2');
const age = (a) => (T ?? period) - a; // dispara para que en el instante T el efecto tenga 'a' segundos

if (fx === 'all') {
  addM('pistolero', 1, 0, SOLDIER_YAW); addM('recluta', 4.2, 0, ZOMBIE_YAW, 'walk'); addM('casco', 5.4, 2, ZOMBIE_YAW, 'walk'); addM('blindado', 6.6, 3, ZOMBIE_YAW, 'walk');
  at(age(0.03), () => vfx.muzzle(V(1.35, 0.55, 0), 1, 1));
  at(age(0.5), () => shoot('bala', 1.4, 0.55, 0, 8)); at(age(0.25), () => shoot('bala', 1.4, 0.55, 0, 8));
  at(age(0.07), () => vfx.impact(V(4.0, 0.6, 0), 0x9bd25a, false));
  for (let i = 0; i < 4; i++) at(age(0.1 + i * 0.3), () => vfx.casing(V(1.15, 0.55, 0)));
  at(age(0.2), () => vfx.explosion(V(4.5, 0.35, 1), 0.9));
  at(age(3.2), () => vfx.explosion(V(1.5, 0.35, 2), 0.55));
  at(age(0.8), () => vfx.explosion(V(7.6, 0.35, 1), 0.55));
  at(age(0.35), () => vfx.ice(V(3, 0.5, 3), 0.75));
  at(age(0.18), () => { vfx.impact(V(5.2, 0.8, 2), 0xffd040, false); vfx.impact(V(5.2, 0.8, 2), 0xffe880, false); });
  at(age(0.06), () => vfx.impact(V(6.4, 0.6, 3), 0x9bd25a, true));
  at(age(0.3), () => vfx.dust(V(0.5, 0, 4), 10, 1.2));
  at(age(0.15), () => vfx.sparkle(V(2, 0.6, 4), 0x7dff5a, 16));
  at(age(0.15), () => vfx.ring(V(2, 0, 4), 1.2, 0x7dff5a));
  at(age(0.7), () => shoot('hielo', 1.4, 0.5, 4, 6));
  at(age(0.6), () => shoot('obus', 2.5, 0.6, 4, 0));
  at(age(0.4), () => shoot('glob', 6, 0.6, 4, 0));
  for (let i = 0; i < 20; i++) at(age(1.2 - i * 0.06), () => vfx.fire(V(8.2, 0.4, 4)));
} else {
  const p = V(cx, fx === 'muzzle' ? 0.55 : fx === 'ice' ? 0.5 : 0.4, cz);
  const a = parseFloat(q.get('age') || '0.25');
  const fns = {
    explosion: () => vfx.explosion(p, parseFloat(q.get('s') || '1')), ice: () => vfx.ice(p, 0.75),
    goo: () => { vfx.impact(p, 0xffd040, false); vfx.impact(p, 0xffe880, false); }, metal: () => vfx.impact(p, 0x9bd25a, true),
    flesh: () => vfx.impact(p, 0x9bd25a, false), muzzle: () => vfx.muzzle(p, 1, 1), mortar: () => vfx.muzzle(p, 0.3, 1.4),
    dust: () => vfx.dust(p, 14, 1.3), sparkle: () => { vfx.sparkle(p, 0xffe070, 12); vfx.ring(p, 1.2, 0xffe070); },
  };
  at(age(a), fns[fx] || fns.explosion);
  if (fx === 'trails') { shoot('hielo', cx - 3, 0.5, cz, 6); shoot('obus', cx - 3, 0.6, cz + 0.6, 0); shoot('glob', cx - 2, 0.6, cz - 0.6, 0); shoot('bala', cx - 3, 0.55, cz - 1, 8); }
}

if (q.get('cam') === 'close') { camera.fov = 30; camera.position.set(cx, 2.4, cz + 5.2); camera.lookAt(cx, 0.5, cz); camera.updateProjectionMatrix(); stage.aimSun(cx, 0, cz); }
else { applyCamera(camera, GAME_CAMERA); stage.aimSun(4, 0, 2); }
document.getElementById('info').textContent = location.search;

const _v = new THREE.Vector3();
function stepProj(dt) {
  for (let i = projs.length - 1; i >= 0; i--) {
    const p = projs[i]; p.life += dt;
    if (p.kind === 'bala' || p.kind === 'hielo') {
      p.x += p.speed * dt; p.m.position.set(p.x, p.y, p.z);
      if (p.kind === 'hielo') { p.m.userData.flame.scale.set(1, 0.7 + Math.random() * 0.6, 1); if (Math.random() < 0.7) vfx.trail(_v.set(p.x - 0.25, p.y, p.z), 0xe6f8ff, 0.1); }
    } else if (p.kind === 'obus' || p.kind === 'glob') {
      const k = Math.min(1, p.life / 1.0), x = p.x0 + 3 * k, y = 0.6 + Math.sin(k * Math.PI) * 2.2 - 0.05 * k;
      p.m.position.set(x, y, p.z); p.m.rotation.z = Math.atan2(Math.cos(k * Math.PI) * 2.2 * Math.PI, 3);
      if (Math.random() < 0.5) vfx.trail(p.m.position, 0xd0d0d0, 0.08);
    }
    if (p.life > 2.5) { world.remove(p.m); projs.splice(i, 1); }
  }
}
let time = 0;
function step(dt) {
  const prev = time; time += dt;
  for (const e of events) { const tt = T !== null ? e.time : e.time; if (tt >= prev && tt < time) e.fn(); }
  stepProj(dt);
  for (const m of models) m.update(dt, time);
  field.update(dt, time);
  vfx.update(dt);
}
if (T !== null) {
  const n = Math.round(T * 60);
  for (let i = 0; i < n; i++) step(1 / 60);
  stage.render(); window.__ready = true;
} else {
  const clock = new THREE.Clock();
  stage.renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (time + dt >= period) { time = 0; }
    step(dt); stage.render();
  });
  setTimeout(() => (window.__ready = true), 600);
}

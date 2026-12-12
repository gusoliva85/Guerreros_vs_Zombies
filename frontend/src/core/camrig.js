// Rig de cámara: transiciones suaves entre encuadres, enfoque y temblor.
import * as THREE from 'three';
// En pantallas más angostas que 16:9 se abre el FOV para que entre todo el campo.
const ajustarFov = (fov, aspect) => (aspect >= 1.7 ? fov : (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * (1.7 / aspect)) * 180) / Math.PI);
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export class CamRig {
  constructor(camera) { this.camera = camera; this.pos = new THREE.Vector3(); this.target = new THREE.Vector3(); this.fov = 30; this.tw = null; this.shake = 0; this.orbit = null; }
  set(p) { this.pos.set(...p.pos); this.target.set(...p.target); this.fov = p.fov; this.tw = null; this.orbit = null; }
  tween(p, dur = 1.5) {
    this.orbit = null;
    return new Promise((res) => { this.tw = { p0: this.pos.clone(), t0: this.target.clone(), f0: this.fov, p1: new THREE.Vector3(...p.pos), t1: new THREE.Vector3(...p.target), f1: p.fov, k: 0, dur, res }; });
  }
  focus(target, dur = 1.5) {
    const dir = this.pos.clone().sub(this.target).normalize();
    return this.tween({ pos: target.clone().addScaledVector(dir, 6).toArray(), target: target.toArray(), fov: this.fov }, dur);
  }
  startOrbit(center, radius, height, speed = 0.05) { this.orbit = { center, radius, height, speed, a: 0.6 }; }
  update(dt, shake = 0) {
    if (this.tw) {
      const t = this.tw; t.k = Math.min(1, t.k + dt / t.dur); const e = ease(t.k);
      this.pos.lerpVectors(t.p0, t.p1, e); this.target.lerpVectors(t.t0, t.t1, e); this.fov = t.f0 + (t.f1 - t.f0) * e;
      if (t.k >= 1) { this.tw = null; t.res(); }
    } else if (this.orbit) {
      const o = this.orbit; o.a += dt * o.speed;
      this.pos.set(o.center.x + Math.sin(o.a) * o.radius, o.height + Math.sin(o.a * 2) * 0.2, o.center.z + Math.cos(o.a) * o.radius);
      this.target.copy(o.center);
    }
    const c = this.camera;
    c.position.copy(this.pos);
    if (shake > 0) c.position.add(new THREE.Vector3((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake, 0));
    const f = ajustarFov(this.fov, c.aspect);
    if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); }
    c.lookAt(this.target);
  }
}

// "Ración de combate" (recurso): hamburguesa militar dorada sobre una lata de rancho con banderita,
// halo dorado pulsante. Acciones: 'fall' (cuelga de un paracaídas que se balancea),
// 'idle' (en el suelo, flotando y girando), 'collect' (squash rápido + desaparece).
import * as THREE from 'three';
import { toon, glow, outline, shadows, paintedTexture } from '../../core/toon.js';
import { flagTexture, stripeTexture, radialTexture } from './texturas.js';

// ---------- geometrías cacheadas ----------
const G = {};
function lathe(key, pts, seg = 28) {
  return G[key] || (G[key] = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg));
}
const bunBottom = () => lathe('bb', [[0, 0], [0.13, 0], [0.158, 0.012], [0.168, 0.03], [0.165, 0.045], [0.15, 0.052], [0, 0.052]]);
const patty = () => lathe('pa', [[0, 0], [0.16, 0], [0.176, 0.012], [0.18, 0.026], [0.174, 0.04], [0.158, 0.048], [0, 0.048]]);
const bunTop = () => lathe('bt', (() => {
  const p = [[0, 0]];
  p.push([0.165, 0], [0.172, 0.012]);
  for (let i = 1; i <= 9; i++) { const a = (i / 9) * Math.PI / 2; p.push([Math.cos(a) * 0.172, 0.012 + Math.sin(a) * 0.11]); }
  p.push([0, 0.122]);
  return p;
})());
function lettuce() {
  if (G.le) return G.le;
  const g = new THREE.CylinderGeometry(0.19, 0.17, 0.018, 48, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
    if (r > 0.12) { const a = Math.atan2(z, x); p.setY(i, p.getY(i) + Math.sin(a * 11) * 0.012 - 0.004); const k = 1 + Math.sin(a * 11 + 1) * 0.04; p.setX(i, x * k); p.setZ(i, z * k); }
  }
  g.computeVertexNormals();
  return (G.le = g);
}
function cheese() {
  if (G.ch) return G.ch;
  const g = new THREE.BoxGeometry(0.3, 0.012, 0.3, 12, 1, 12);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const out = Math.max(0, Math.hypot(x, z) - 0.15);
    p.setY(i, p.getY(i) - out * out * 6);
  }
  g.rotateY(Math.PI / 4);
  g.computeVertexNormals();
  return (G.ch = g);
}
function seeds() {
  if (G.se) return G.se;
  const list = [];
  const pts = [[0, 0.07], [0.06, 0.03], [-0.05, 0.06], [0.03, -0.06], [-0.07, -0.02], [0.09, -0.04], [-0.02, -0.1], [0.1, 0.06], [-0.1, 0.07], [0.0, 0.0], [-0.09, -0.09], [0.06, 0.1]];
  for (const [x, z] of pts) {
    const r = Math.hypot(x, z), y = 0.012 + Math.sqrt(Math.max(0, 1 - (r / 0.172) ** 2)) * 0.11;
    const g = new THREE.SphereGeometry(1, 8, 6);
    g.scale(0.011, 0.006, 0.018);
    g.rotateY(Math.atan2(x, z) + 0.6);
    g.rotateX(-r * 4 * 0.6);
    g.translate(x, y + 0.002, z);
    list.push(g.toNonIndexed());
  }
  const pos = [], nor = [];
  for (const g of list) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return (G.se = out);
}
function canopyGeo() {
  if (G.cn) return G.cn;
  // cúpula con 8 gajos y borde festoneado
  const g = new THREE.SphereGeometry(0.3, 32, 10, 0, Math.PI * 2, 0, Math.PI * 0.42);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = Math.atan2(z, x);
    const puff = 1 + Math.abs(Math.sin(a * 4)) * 0.06;
    p.setXYZ(i, x * puff, y * 0.72, z * puff);
  }
  g.computeVertexNormals();
  return (G.cn = g);
}
function haloTexture() {
  return paintedTexture('gvz_halo_soft2', 128, (g, S) => {
    const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.42, 'rgba(255,255,255,0.85)');
    gr.addColorStop(0.62, 'rgba(255,255,255,0.4)'); gr.addColorStop(0.82, 'rgba(255,255,255,0.1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
  });
}
function raysTexture() {
  return paintedTexture('gvz_rays', 256, (g, S) => {
    const c = S / 2, n = 12;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, w = 0.13;
      const gr = g.createRadialGradient(c, c, S * 0.12, c, c, S * 0.5);
      gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(c + Math.cos(a - w) * S * 0.1, c + Math.sin(a - w) * S * 0.1);
      g.lineTo(c + Math.cos(a - w * 0.25) * S * 0.5, c + Math.sin(a - w * 0.25) * S * 0.5);
      g.lineTo(c + Math.cos(a + w * 0.25) * S * 0.5, c + Math.sin(a + w * 0.25) * S * 0.5);
      g.lineTo(c + Math.cos(a + w) * S * 0.1, c + Math.sin(a + w) * S * 0.1);
      g.closePath(); g.fill();
    }
  });
}
function canLabel() {
  return paintedTexture('gvz_can_label', 256, (g, S) => {
    g.fillStyle = '#5e7a2e'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#4a6224'; g.fillRect(0, 0, S, S * 0.14); g.fillRect(0, S * 0.86, S, S * 0.14);
    g.fillStyle = '#f2c94a'; g.fillRect(0, S * 0.14, S, S * 0.05); g.fillRect(0, S * 0.81, S, S * 0.05);
    for (const cx of [S * 0.25, S * 0.75]) {
      g.fillStyle = '#ffe07a'; g.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? S * 0.07 : S * 0.16; g.lineTo(cx + Math.cos(a) * r * 0.55, S * 0.5 + Math.sin(a) * r); }
      g.closePath(); g.fill();
      g.strokeStyle = '#3a4a18'; g.lineWidth = 3; g.stroke();
    }
  });
}

export function build() {
  const root = new THREE.Group();
  const swing = new THREE.Group(); swing.position.y = 1.0; root.add(swing);
  const content = new THREE.Group(); content.position.y = -1.0; swing.add(content);
  const body = new THREE.Group(); content.add(body);
  const S0 = 1.15; // escala global de la ración (~0.45 de diámetro)
  const meshes = [];
  const add = (parent, geo, mat, p = [0, 0, 0], s = 1, r = [0, 0, 0]) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...p);
    if (typeof s === 'number') m.scale.setScalar(s); else m.scale.set(...s);
    m.rotation.set(...r);
    parent.add(m); meshes.push(m);
    return m;
  };

  // ---- lata de rancho
  const tin = toon(0xffffff, { map: canLabel(), rim: 0xfff0b0, rimStrength: 0.35 });
  const metal = toon(0xd7d9de, { rim: 0xffffff, rimStrength: 0.5 });
  const can = add(body, new THREE.CylinderGeometry(0.125, 0.12, 0.13, 28), tin, [0, 0.075, 0]);
  add(body, new THREE.TorusGeometry(0.125, 0.012, 8, 28), metal, [0, 0.14, 0], 1, [Math.PI / 2, 0, 0]);
  add(body, new THREE.TorusGeometry(0.12, 0.012, 8, 28), metal, [0, 0.012, 0], 1, [Math.PI / 2, 0, 0]);

  // ---- hamburguesa (dorada y brillante)
  const bunMat = toon(0xf0a640, { emissive: 0x6a3400, emissiveIntensity: 0.35, rim: 0xffe9a0, rimStrength: 0.55 });
  const burger = new THREE.Group(); burger.position.y = 0.15; body.add(burger);
  add(burger, bunBottom(), bunMat, [0, 0, 0]);
  add(burger, lettuce(), toon(0x6fcf3a, { rim: 0xeaffb0, rimStrength: 0.4 }), [0, 0.06, 0]);
  add(burger, patty(), toon(0x6b3a1f, { rim: 0xffb070, rimStrength: 0.35 }), [0, 0.066, 0]);
  const ch = add(burger, cheese(), toon(0xffc626, { emissive: 0x5a3800, emissiveIntensity: 0.4, rimStrength: 0.4 }), [0, 0.118, 0]);
  ch.userData.outlineThickness = 0.008;
  add(burger, new THREE.CylinderGeometry(0.15, 0.15, 0.018, 24), toon(0xe0422e, { rimStrength: 0.4 }), [0.015, 0.133, 0.01]);
  const top = add(burger, bunTop(), bunMat, [0, 0.14, 0]);
  const sd = add(burger, seeds(), toon(0xfff3d0, { rimStrength: 0.1 }), [0, 0.14, 0]);
  sd.userData.noOutline = true;
  // brillo especular caricaturesco en el pan
  const shine = add(burger, new THREE.SphereGeometry(1, 12, 8), glow(0xfff6d8, 1.3), [-0.05, 0.245, 0.07], [0.04, 0.012, 0.022], [0.3, 0.6, -0.35]);
  shine.userData.noOutline = true;
  // banderita en palillo
  add(burger, new THREE.CylinderGeometry(0.006, 0.006, 0.2, 6), toon(0xe8d6a8), [0.02, 0.32, -0.01], 1, [0, 0, -0.08]);
  const fl = new THREE.PlaneGeometry(0.11, 0.075, 6, 2); fl.translate(0.055, 0, 0);
  const flag = add(burger, fl, toon(0xffffff, { map: flagTexture(), side: THREE.DoubleSide, rimStrength: 0.1 }), [0.03, 0.385, -0.01], 1, [0, -0.3, 0]);
  flag.userData.noOutline = true;
  const flagBase = fl.attributes.position.array.slice();

  // destellos orbitando
  const sparkMat = glow(0xfff2a8, 3.2);
  const sparks = [];
  for (let i = 0; i < 3; i++) {
    const s = add(content, new THREE.OctahedronGeometry(0.022), sparkMat, [0, 0.2, 0]);
    s.scale.set(1, 1.8, 1);
    sparks.push(s);
  }

  // halo glow pulsante (billboard)
  const haloMat = glow(0xffb321, 1.15, { transparent: true, opacity: 0.75, depthWrite: false });
  haloMat.map = haloTexture();
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.78), haloMat);
  halo.position.y = 0.22; halo.renderOrder = 2; halo.userData.noOutline = true;
  content.add(halo);
  const raysMat = glow(0xffe066, 1.3, { transparent: true, opacity: 0.75, depthWrite: false });
  raysMat.map = raysTexture();
  const rays = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), raysMat);
  rays.position.z = -0.01; rays.renderOrder = 1; rays.userData.noOutline = true;
  halo.add(rays);
  const _q = new THREE.Quaternion();
  halo.onBeforeRender = (r, sc, cam) => {
    halo.parent.getWorldQuaternion(_q).invert();
    halo.quaternion.copy(_q.multiply(cam.quaternion));
    halo.updateMatrixWorld();
  };

  // sombra de contacto (sólo en el suelo)
  const blobMat = glow(0x000000, 1, { transparent: true, opacity: 0.3, depthWrite: false });
  blobMat.map = radialTexture();
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), blobMat);
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.006; blob.userData.noOutline = true;
  root.add(blob);

  // ---- paracaídas (sólo en 'fall')
  const chute = new THREE.Group(); chute.name = 'paracaidas'; content.add(chute);
  const canopyMat = toon(0xffffff, { map: stripeTexture('#ff6a3d', '#f3dfb8', 'gvz_chute'), side: THREE.DoubleSide, rimStrength: 0.25 });
  const canopy = add(chute, canopyGeo(), canopyMat, [0, 0.82, 0]);
  add(chute, new THREE.SphereGeometry(0.035, 10, 8), toon(0xff6a3d), [0, 1.04, 0]);
  const cordMat = toon(0xf4ecd8, { rimStrength: 0 });
  const anchor = new THREE.Vector3(0, 0.42, 0);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    const rimP = new THREE.Vector3(Math.cos(a) * 0.29, 0.82 + 0.3 * Math.cos(Math.PI * 0.42) * 0.72, Math.sin(a) * 0.29);
    const len = rimP.distanceTo(anchor);
    const c = add(chute, new THREE.CylinderGeometry(0.004, 0.004, len, 4), cordMat);
    c.position.copy(rimP).add(anchor).multiplyScalar(0.5);
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), rimP.clone().sub(anchor).normalize());
    c.userData.noOutline = true;
  }
  // arnés: cruz sobre la hamburguesa
  add(chute, new THREE.TorusGeometry(0.03, 0.008, 6, 14), toon(0x8a6a3a), [0, 0.42, 0], 1, [Math.PI / 2, 0, 0]);
  add(chute, new THREE.CylinderGeometry(0.005, 0.005, 0.1, 4), cordMat, [0, 0.37, 0]).userData.noOutline = true;

  outline(root, 0.011);
  shadows(root, true, false);
  halo.castShadow = blob.castShadow = rays.castShadow = false;
  const inner = new THREE.Group(); while (body.children.length) inner.add(body.children[0]); inner.scale.setScalar(S0); body.add(inner);
  for (const s of sparks) s.castShadow = false;

  // ---- animación
  let mode = 'idle', mt = 0;
  const setMode = (m) => {
    mode = m; mt = 0;
    chute.visible = m === 'fall';
    blob.visible = m !== 'fall';
    body.scale.setScalar(1); content.scale.setScalar(1);
    halo.visible = true;
  };
  setMode('idle');

  function update(dt, t) {
    mt += dt;
    // banderita
    const p = flag.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = flagBase[i * 3], k = x / 0.11;
      p.setZ(i, Math.sin(x * 50 - t * 9) * 0.008 * k);
    }
    p.needsUpdate = true;
    flag.geometry.computeVertexNormals();
    // halo y destellos
    const pulse = 1 + Math.sin(t * 4.2) * 0.1;
    halo.scale.setScalar(pulse);
    haloMat.opacity = 0.68 + Math.sin(t * 4.2) * 0.12;
    rays.rotation.z = t * 0.6;
    raysMat.opacity = mode === 'collect' ? raysMat.opacity : 0.7 + Math.sin(t * 4.2 + 1) * 0.15;
    sparks.forEach((s, i) => {
      const a = t * 1.6 + i * 2.094;
      s.position.set(Math.cos(a) * 0.24, 0.22 + Math.sin(t * 2.3 + i) * 0.08, Math.sin(a) * 0.24);
      const tw = 0.6 + 0.5 * Math.max(0, Math.sin(t * 5 + i * 1.7));
      s.scale.set(tw, tw * 1.8, tw);
      s.rotation.y = t * 3;
    });

    if (mode === 'fall') {
      swing.rotation.z = Math.sin(t * 2.2) * 0.2;
      swing.rotation.x = Math.sin(t * 1.7 + 1) * 0.08;
      content.position.y = -1.0;
      canopy.scale.set(1 + Math.sin(t * 3.1) * 0.03, 1 - Math.sin(t * 3.1) * 0.05, 1 + Math.sin(t * 3.1) * 0.03);
      body.rotation.y = Math.sin(t * 1.3) * 0.3;
      body.position.y = 0;
    } else if (mode === 'idle') {
      swing.rotation.set(0, 0, 0);
      content.position.y = -1.0;
      body.position.y = 0.05 + Math.sin(t * 2.6) * 0.025;
      body.rotation.y = t * 0.9;
      const k = Math.min(1, mt / 0.25);
      // pequeño rebote al aterrizar
      const land = mt < 0.35 ? Math.sin(mt / 0.35 * Math.PI) * 0.15 : 0;
      body.scale.set(1 + land, 1 - land, 1 + land);
      blob.scale.setScalar(0.85 + k * 0.15 - (body.position.y - 0.05) * 2);
    } else if (mode === 'collect') {
      const k = Math.min(1, mt / 0.32);
      const sq = Math.sin(Math.min(1, k / 0.45) * Math.PI);
      if (k < 0.45) body.scale.set(1 + sq * 0.35, 1 - sq * 0.4, 1 + sq * 0.35);
      else { const e = (k - 0.45) / 0.55; body.scale.set(1 - e, 1 + e * 0.4 - e, 1 - e).max(new THREE.Vector3(0.001, 0.001, 0.001)); body.position.y = 0.05 + e * 0.25; }
      halo.scale.setScalar(1 + k * 0.8);
      haloMat.opacity = 0.75 * (1 - k); raysMat.opacity = 0.5 * (1 - k);
      blob.visible = k < 0.5;
      for (const s of sparks) s.visible = k < 0.6;
    }
  }

  return {
    root,
    update,
    play(action) {
      if (action === 'collect') { setMode('collect'); return 0.32; }
      setMode(action === 'fall' ? 'fall' : 'idle');
      for (const s of sparks) s.visible = true;
      return 0;
    },
  };
}

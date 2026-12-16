// "Trampilla de Mazmorra" — trampilla de tablones con herrajes de hierro, encastrada en un marco de piedra
// con cinta de peligro moderna y un cartel pintado "MAZMORRA". Casi plana, legible desde arriba.
// idle / `armed` = cerrada (armed la cierra de un portazo); `shoot` = se abre de golpe y queda abierta
// (mostrando el pozo oscuro con dos ojitos asustados) hasta el próximo play('armed').
import {
  THREE, toon, glow, roundedBox, paintedTexture,
  mesh, grp, sph, cyl, torus,
  kf, wobble, nextSeed, placePose, finish,
} from './_comun.js';
import { report, hazardTex } from './_comun2.js';
import { medMats, plankTex, bake } from './_medieval.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const M = medMats('trampilla');
  const doorTex = plankTex('trampilla', '#8e5a2c', { n: 5, paint: (g, s) => {
    g.save(); g.translate(s * 0.44, s * 0.5);
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(-s * 0.34, -s * 0.07, s * 0.68, s * 0.14);
    g.fillStyle = 'rgba(250,236,200,0.92)'; g.font = `bold ${s * 0.1}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText("MAZMORRA", 0, s * 0.02, s * 0.6);
    g.restore();
  } });
  const mDoor = toon(0xffffff, { map: doorTex });
  const stoneTex = paintedTexture('m8stone', 128, (g, s) => {
    g.fillStyle = '#8e8a80'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 400; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)'; g.fillRect((i * 53.3) % s, (i * 31.7) % s, 3, 3); }
    g.strokeStyle = 'rgba(40,36,30,0.7)'; g.lineWidth = 3;
    for (let y = 0; y < 2; y++) { g.beginPath(); g.moveTo(0, (y + 0.5) * s / 2); g.lineTo(s, (y + 0.5) * s / 2); g.stroke(); for (let x = 0; x < 3; x++) { const xx = (x + (y % 2) * 0.5) * s / 3; g.beginPath(); g.moveTo(xx, y * s / 2 + s / 4); g.lineTo(xx, y * s / 2 + s * 0.75); g.stroke(); } }
  }, { repeat: true });
  const mStone = toon(0xffffff, { map: stoneTex });
  const mHaz = toon(0xffffff, { map: hazardTex('m8tramp') });
  const mIron = toon(0x3a3e48, { rim: 0xc8d8ff, rimStrength: 0.4 });
  const pitTex = paintedTexture('m8pit', 128, (g, s) => {
    const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s * 0.7);
    gr.addColorStop(0, '#000000'); gr.addColorStop(0.6, '#0c0810'); gr.addColorStop(1, '#3a3028');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(120,110,100,0.5)'; g.lineWidth = 3;
    for (let i = 0; i < 3; i++) { const y = s * (0.1 + i * 0.1); g.beginPath(); g.moveTo(s * 0.1, y); g.lineTo(s * 0.9, y); g.stroke(); }
  });
  const mPit = new THREE.MeshBasicMaterial({ map: pitTex });
  const mEye = glow(0xfff080, 2.2);

  // ---------- Marco de piedra con cinta de peligro ----------
  const W = 0.66, T = 0.08, H = 0.05;
  bake(body, mStone, (q) => {
    for (const s of [-1, 1]) {
      mesh(q, roundedBox(W + T * 2, H, T, 0.02, 2), mStone, [0, H / 2, s * (W / 2 + T / 2)]);
      mesh(q, roundedBox(T, H, W, 0.02, 2), mStone, [s * (W / 2 + T / 2), H / 2, 0]);
    }
  }, { outline: 0.008 });
  bake(body, mHaz, (q) => {
    for (const s of [-1, 1]) mesh(q, roundedBox(0.24, 0.006, 0.05, 0.003, 1), mHaz, [s * 0.2, H + 0.002, W / 2 + T / 2]);
    mesh(q, roundedBox(0.05, 0.006, 0.4, 0.003, 1), mHaz, [W / 2 + T / 2, H + 0.002, 0]);
  }, { noOutline: true });
  // pozo oscuro y ojitos
  const pit = mesh(body, new THREE.PlaneGeometry(W, W), mPit, [0, 0.006, 0], [-Math.PI / 2, 0, 0]);
  pit.userData.noOutline = true; pit.receiveShadow = false;
  const eyes = grp(body, [0.12, 0.012, 0.03]);
  for (const z of [-0.035, 0.035]) mesh(eyes, sph(0.018, 10, 8), mEye, [0, 0, z], [0, 0, 0], [1, 0.35, 0.7]).userData.noOutline = true;
  // ---------- Hoja de la trampilla (bisagra en -X) ----------
  const hinge = grp(body, [-W / 2, H - 0.012, 0]);
  const door = grp(hinge);
  const D = W - 0.02;
  mesh(door, roundedBox(D, 0.03, D, 0.01, 2), mDoor, [D / 2 + 0.01, 0, 0]);
  bake(door, mIron, (q) => {
    for (const z of [-0.22, 0.22]) mesh(q, roundedBox(D * 0.92, 0.012, 0.04, 0.004, 1), mIron, [D / 2 + 0.01, 0.018, z]);
    for (const z of [-0.22, 0.22]) mesh(q, cyl(0.018, 0.018, 0.08, 10), mIron, [0.0, 0.0, z], [Math.PI / 2, 0, 0]);
    for (const z of [-0.22, 0.22]) for (const x of [0.08, 0.32, 0.56]) mesh(q, sph(0.01, 6, 5), mIron, [x, 0.026, z + 0.012]);
    mesh(q, cyl(0.02, 0.02, 0.01, 10), mIron, [D * 0.88, 0.02, 0]);
  }, { outline: 0.005 });
  const ring = mesh(door, torus(0.035, 0.007, 6, 16), mIron, [D * 0.88, 0.024, 0.035], [Math.PI / 2, 0, 0]);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.05, 0); body.add(muzzle);
  // polvo del portazo
  const mDust = toon(0xd8c8a8, { transparent: true, opacity: 0.7, rimStrength: 0 });
  const dust = [];
  for (let i = 0; i < 5; i++) { const d = mesh(body, sph(0.04, 10, 8), mDust); d.userData.noOutline = true; d.visible = false; dust.push(d); }

  finish(root, 0.01);
  report(root, 'trampilla');

  // ---------- Animación (estado abierto/cerrado persistente) ----------
  let open = false, tOpen = null, tClose = null, tHurt = null, tPlace = null, time = 0;
  return {
    root, muzzle,
    play(a) {
      if (a === 'shoot') { open = true; tOpen = 0; tClose = null; return 0.4; }
      if (a === 'armed') { open = false; tClose = 0; tOpen = null; return 0.35; }
      if (a === 'hurt') { tHurt = 0; return 0.3; }
      if (a === 'place') { tPlace = 0; return 0.42; }
      if (a === 'idle') return 0;
      return 0;
    },
    update(dt) {
      time += dt;
      const t = time + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); body.scale.set(1, 1, 1);
      let ang = open ? 1.75 : 0;
      // cerrada: la hoja traquetea de vez en cuando (algo se mueve ahí abajo)
      if (!open && tClose == null) { const c = (t % 3.7) / 3.7; ang = c > 0.85 ? Math.abs(Math.sin(c * 90)) * 0.06 * Math.sin((c - 0.85) / 0.15 * Math.PI) : 0; }
      let dustU = -1;
      if (tOpen != null) {
        tOpen += dt;
        ang = kf(tOpen, [[0, 0], [0.08, 2.05], [0.16, 1.6], [0.24, 1.82], [0.32, 1.72], [0.4, 1.75]]);
        dustU = tOpen < 0.5 ? tOpen / 0.5 : -1;
        if (tOpen > 0.5) tOpen = null;
      }
      if (tClose != null) {
        tClose += dt;
        ang = kf(tClose, [[0, 1.75], [0.12, 0], [0.18, 0.12], [0.24, 0], [0.29, 0.04], [0.35, 0]]);
        if (tClose > 0.12) dustU = Math.min(1, (tClose - 0.12) / 0.4);
        if (tClose > 0.55) tClose = null;
      }
      if (tHurt != null) { tHurt += dt; body.position.x += wobble(tHurt, 50, 9) * 0.02; if (!open) ang += Math.max(0, wobble(tHurt, 40, 10)) * 0.15; if (tHurt > 0.3) tHurt = null; }
      if (tPlace != null) { placePose(body, tPlace); tPlace += dt; if (tPlace > 0.42) tPlace = null; }
      hinge.rotation.z = ang;
      ring.rotation.y = Math.sin(t * 2) * 0.2;
      // ojitos: sólo con la trampilla abierta, parpadean
      eyes.visible = ang > 0.6;
      eyes.scale.y = (t % 2.6) < 0.12 ? 0.1 : 1;
      eyes.position.x = 0.12 + Math.sin(t * 0.8) * 0.06;
      dust.forEach((d, i) => {
        d.visible = dustU >= 0;
        if (dustU >= 0) { const a = i * 1.26; d.position.set(Math.cos(a) * (0.3 + dustU * 0.15), 0.04 + dustU * 0.06, Math.sin(a) * (0.3 + dustU * 0.15)); d.scale.setScalar((1 - dustU) * 1.2 + 0.2); d.material.opacity = 0.7 * (1 - dustU); }
      });
    },
  };
}

// "Escudo Holográfico" — generador de suelo hexagonal con dos pilones emisores que proyectan una pared de
// hexágonos semitransparente (glow cian). El generador tiene una carita de LED (tranquila → preocupada).
// setDamageStage(0/1/2): la pared parpadea, aparecen grietas magenta y en la etapa 2 faltan celdas y saltan
// chispas de los pilones.
import {
  THREE, toon, glow, roundedBox, capsule, PAL, paintedTexture,
  mesh, grp, sph, cyl, torus, starGeo,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, rivets,
} from './_comun.js';
import { NEON, futMats } from './_futuro.js';

function hexTex(stage) {
  return paintedTexture('hexWall' + stage, 512, (g, s) => {
    g.clearRect(0, 0, s, s);
    const r = s / 9, h = r * Math.sqrt(3) / 2;
    let sd = 11;
    const rnd = () => ((sd = (sd * 9301 + 49297) % 233280) / 233280);
    const hex = (cx, cy, rr) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); };
    for (let col = -1; col < 8; col++) for (let row = -1; row < 10; row++) {
      const cx = col * r * 1.5 + r * 0.6, cy = row * h * 2 + (col % 2 ? h : 0);
      const v = rnd();
      if (stage === 2 && v < 0.26) continue; // celda caída
      g.fillStyle = `rgba(80,230,255,${0.16 + v * 0.14})`; hex(cx, cy, r * 0.92); g.fill();
      g.strokeStyle = 'rgba(170,250,255,0.95)'; g.lineWidth = 4; hex(cx, cy, r * 0.92); g.stroke();
      if (stage >= 1 && v > (stage === 1 ? 0.82 : 0.6)) {
        g.strokeStyle = 'rgba(255,90,220,1)'; g.lineWidth = 6; g.beginPath();
        let x = cx - r * 0.6, y = cy - r * 0.3; g.moveTo(x, y);
        for (let k = 0; k < 4; k++) { x += r * 0.35; y += (rnd() - 0.5) * r * 0.7; g.lineTo(x, y); }
        g.stroke();
      }
    }
    // borde superior/inferior más brillante
    const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, 'rgba(160,250,255,0.5)'); gr.addColorStop(0.08, 'rgba(0,0,0,0)'); gr.addColorStop(0.92, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(160,250,255,0.6)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
  });
}

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const M = futMats('escudo', { accent: NEON.cyan, accent2: NEON.magenta });
  const texs = [hexTex(0), hexTex(1), hexTex(2)];
  const mWall = new THREE.MeshBasicMaterial({ map: texs[0], color: new THREE.Color(0xffffff).multiplyScalar(1.15), transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  mWall.userData.noFlash = true;
  const mFace = glow(NEON.cyan, 1.6); const mFaceW = glow(NEON.magenta, 1.6);
  const mSpark = glow(0xffd0f8, 2.5, { transparent: true, depthWrite: false, additive: true });

  // ---------- Generador de suelo ----------
  const gen = grp(body);
  mesh(gen, roundedBox(0.3, 0.06, 0.98, 0.03, 3), M.armor, [0, 0.03, 0]);
  for (const sx of [-1, 1]) mesh(gen, roundedBox(0.008, 0.008, 0.9, 0.003, 1), M.neon, [sx * 0.152, 0.045, 0]).userData.noOutline = true;
  mesh(gen, roundedBox(0.16, 0.05, 0.7, 0.02, 2), M.dark, [0, 0.08, 0]);
  // pilones emisores
  const pylons = [];
  for (const sz of [-1, 1]) {
    const p = grp(gen, [0, 0.06, sz * 0.4]);
    mesh(p, cyl(0.035, 0.05, 0.86, 6), M.plate, [0, 0.43, 0]);
    mesh(p, roundedBox(0.012, 0.7, 0.03, 0.004, 1), M.neon, [0.04, 0.45, 0]).userData.noOutline = true;
    mesh(p, cyl(0.055, 0.055, 0.05, 6), M.grey, [0, 0.05, 0]);
    mesh(p, sph(0.045, 14, 10), M.neon, [0, 0.9, 0]).userData.noOutline = true;
    mesh(p, torus(0.05, 0.01, 6, 16), M.grey, [0, 0.88, 0], [Math.PI / 2, 0, 0]);
    rivets(p, M.grey, [[0.04, 0.2, 0], [0.04, 0.65, 0]], 0.007);
    const sp = mesh(p, starGeo(0.07, 0.02, 6), mSpark, [0.04, 0.6, 0], [0, Math.PI / 2, 0]); sp.userData.noOutline = true; sp.visible = false;
    pylons.push({ p, sp });
  }
  // barra superior fina
  mesh(gen, cyl(0.008, 0.008, 0.8, 6), M.grey, [0, 0.95, 0], [Math.PI / 2, 0, 0]).userData.noOutline = true;
  // pared hexagonal
  const wall = mesh(gen, new THREE.PlaneGeometry(0.78, 0.8), mWall, [0, 0.52, 0], [0, Math.PI / 2, 0]);
  wall.userData.noOutline = true;
  // carita LED en el frontal del generador
  const face = grp(gen, [0.156, 0.035, 0.18], [0, 0, 0]);
  mesh(face, roundedBox(0.012, 0.05, 0.12, 0.006, 1), M.dark, [0, 0, 0]);
  const eyes = [], eyesW = [];
  for (const z of [-0.022, 0.022]) {
    const e = mesh(face, roundedBox(0.004, 0.018, 0.01, 0.002, 1), mFace, [0.008, 0.008, z]); e.userData.noOutline = true; eyes.push(e);
    const w = mesh(face, roundedBox(0.004, 0.006, 0.016, 0.002, 1), mFaceW, [0.008, 0.012, z], [z > 0 ? 0.5 : -0.5, 0, 0]); w.userData.noOutline = true; eyesW.push(w);
  }
  const mouth = mesh(face, torus(0.012, 0.003, 4, 10, Math.PI), mFace, [0.008, -0.012, 0], [0, Math.PI / 2, Math.PI]); mouth.userData.noOutline = true;
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.5, 0); gen.add(muzzle);

  finish(root);

  let stage = 0;
  function setDamageStage(s) { stage = Math.max(0, Math.min(2, s | 0)); mWall.map = texs[stage]; mWall.needsUpdate = true; }

  { const _d = typeof location !== "undefined" && new URLSearchParams(location.search).get("dmg"); if (_d) setDamageStage(+_d); } // DEBUG-QUITAR
  const S = actions({ hurt: 0.3, place: 0.6, shoot: 0.6 });
  return {
    root, muzzle, setDamageStage,
    play: S.play,
    update(dt) {
      S.tick(dt);
      const t = S.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.45, 0); body.scale.set(1, 1, 1);
      // --- idle: la pared ondula y respira; con daño parpadea y se desplaza (glitch) ---
      const flick = stage === 0 ? 0 : (stage === 1 ? ((t * 7) % 1 < 0.08 ? 1 : 0) : ((t * 11) % 1 < 0.25 ? 1 : 0));
      mWall.opacity = (0.75 + Math.sin(t * 3) * 0.1) * (1 - flick * 0.7);
      wall.position.set(flick ? Math.sin(t * 90) * 0.01 : 0, 0.52, flick && stage === 2 ? Math.sin(t * 70) * 0.02 : 0);
      wall.scale.set(1, 1 + Math.sin(t * 2) * 0.01, 1);
      pylons.forEach(({ sp }, i) => { sp.visible = stage === 2 && ((t * 3 + i * 0.5) % 1) < 0.15; sp.rotation.x = t * 10; });
      // carita: feliz → seria → preocupada
      let blink = blinkAt(t, seed);
      const worried = stage >= 1;
      eyesW.forEach((w) => (w.visible = worried));
      mouth.rotation.z = stage === 0 ? Math.PI : 0; mouth.position.y = stage === 0 ? -0.012 : -0.018;
      const h = S.get('hurt');
      if (h != null) {
        gen.position.x = wobble(h, 50, 9) * 0.015; mWall.opacity *= 1 - kf(h, [[0, 0], [0.05, 0.6], [0.3, 0]]);
        blink = Math.max(blink, kf(h, [[0, 0], [0.04, 0.85], [0.22, 0.85], [0.3, 0]]));
      } else gen.position.x = 0;
      // aparición (place) y refuerzo (super 'shoot'): la pared se despliega desde el suelo
      const p = S.get('place') ?? S.get('shoot');
      if (p != null) { const u = Math.min(1, p / 0.45); wall.scale.y = Math.max(0.02, u); wall.position.y = 0.12 + 0.4 * u; mWall.opacity = Math.min(1, mWall.opacity + (1 - u)); }
      placePose(body, S.get('place') != null ? Math.min(0.42, S.get('place')) : null);
      eyes.forEach((e) => e.scale.set(1, Math.max(0.1, 1 - blink), 1));
    },
  };
}

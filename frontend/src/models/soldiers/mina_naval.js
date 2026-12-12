// "Mina Naval" — mina esférica de hierro remachado con cuernos de contacto, cara cómica pintada en relieve
// y una lucecita en la coronilla. Flota sobre un collar de corcho con una cadena que se hunde.
// idle (desarmada): dormita con ojos entrecerrados, sonrisita y burbujas, cabecea con las olas.
// armed: se despierta de golpe, cejas enojadas, dientes apretados, luz roja que parpadea (glow) y tiembla.
import {
  THREE, toon, glow, roundedBox, capsule, paintedTexture, PAL,
  mesh, grp, sph, cyl, lathe, tube, torus, rep, lumpy,
  kf, wobble, blinkAt, nextSeed, actions, placePose, finish, buildFace,
} from './_comun.js';
import { openMouth, report, bake } from './_comun2.js';
import { NAV, waterMats, foamRing, ropeTex } from './_naval.js';

export function build() {
  const seed = nextSeed();
  const root = new THREE.Group();
  const body = grp(root);
  const mine = grp(body, [0, 0.36, 0]);

  // ---------- Materiales ----------
  const ironTex = paintedTexture('minaIron', 256, (g, s) => {
    g.fillStyle = '#3e4a56'; g.fillRect(0, 0, s, s);
    const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, 'rgba(255,255,255,0.14)'); gr.addColorStop(1, 'rgba(0,0,0,0.25)'); g.fillStyle = gr; g.fillRect(0, 0, s, s);
    // juntas de placas + remaches
    g.strokeStyle = 'rgba(10,14,20,0.6)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, s * 0.5); g.lineTo(s, s * 0.5); g.stroke();
    for (const u of [0.125, 0.375, 0.625, 0.875]) { g.beginPath(); g.moveTo(u * s, s * 0.5); g.lineTo(u * s, 0); g.stroke(); }
    g.fillStyle = 'rgba(200,210,225,0.5)';
    for (let i = 0; i < 32; i++) { g.beginPath(); g.arc((i + 0.5) * s / 32, s * 0.5 - 7, 2.4, 0, 7); g.fill(); g.beginPath(); g.arc((i + 0.5) * s / 32, s * 0.5 + 7, 2.4, 0, 7); g.fill(); }
    // óxido y algas
    for (let i = 0; i < 26; i++) { g.fillStyle = i % 3 ? 'rgba(160,80,30,0.35)' : 'rgba(60,110,50,0.45)'; g.beginPath(); g.arc((i * 61.7) % s, s * 0.6 + ((i * 37.1) % (s * 0.4)), 3 + (i % 4) * 2, 0, 7); g.fill(); }
    // número de serie (lado cámara, u≈0) y franja de peligro
    g.fillStyle = '#e8c020'; g.fillRect(0, s * 0.62, s, s * 0.04);
    g.fillStyle = 'rgba(240,236,220,0.85)'; g.font = `bold ${s * 0.07}px Arial Black, Arial`; g.textAlign = 'center';
    g.fillText('M-6', s * 0.06, s * 0.78); g.fillText('M-6', s * 0.56, s * 0.78);
  });
  const mIron = toon(0xffffff, { map: ironTex, rim: 0xa8c8ff, rimStrength: 0.45 });
  const mHorn = toon(0x5a6674, { rim: 0xd0e0ff, rimStrength: 0.5 });
  const mHornTip = toon(0xe8c020, { rim: 0xffffff, rimStrength: 0.4 });
  const mCork = toon(0xc88a4a); const mCorkD = toon(0x9a6430);
  const mChain = toon(0x6a7480, { rim: 0xffffff, rimStrength: 0.4 });
  const mBrow = toon(0x1a1e24);
  const mLid = toon(0x4a5664, { rimStrength: 0.2 });
  const mLightOff = toon(0x7a2a2a, { rim: 0xffb0a0, rimStrength: 0.3 });
  const mLight = glow(0xff2a1a, 3, { transparent: true, opacity: 1 });
  const mLightHalo = glow(0xff3a20, 1.6, { transparent: true, opacity: 0.4, additive: true, depthWrite: false });
  const W = waterMats();
  const mZ = glow(0xd8f4ff, 1.2, { transparent: true, opacity: 0.8, depthWrite: false });

  // ---------- Esfera + cara ----------
  const R = 0.2;
  mesh(mine, sph(R, 30, 22), mIron);
  const F = buildFace(mine, mIron, {
    R, eyeSize: 0.06, eyeGap: 0.075, eyeY: 0.08, iris: 0x1a1220, pupil: 0.85, lidMat: mLid, lid: 0.5,
    browMat: mBrow, browY: 0.44, browX: 0.36, browTilt: 0, browLen: 0.06, browThick: 0.016,
    noseR: 0, ears: false, mouth: null, white: 0xe8ecf0,
  });
  const mouth = openMouth(F, { y: -0.2, w: 0.075, h: 0.04, bottomTeeth: true, open: 0.15 });
  // banda ecuatorial con remaches (relieve)
  mesh(mine, torus(R * 1.0, 0.012, 6, 36), mHorn, [0, -0.01, 0], [Math.PI / 2, 0, 0]);
  // cuernos de contacto (Hertz) — fusionados por material
  const hornDirs = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; hornDirs.push([Math.cos(a), 0.35, Math.sin(a)]); }
  hornDirs.push([0, 1, 0]);
  hornDirs.push([-0.5, -0.6, 0.6], [-0.5, -0.6, -0.6]);
  const tmpUp = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const hornXf = hornDirs.filter((d) => !(d[0] > 0.6 && Math.abs(d[2]) < 0.6)).map((d) => {
    dir.set(d[0], d[1], d[2]).normalize(); q.setFromUnitVectors(tmpUp, dir); e.setFromQuaternion(q);
    return { p: dir.clone(), r: [e.x, e.y, e.z] };
  });
  bake(mine, mHorn, (g) => { for (const h of hornXf) mesh(g, cyl(0.016, 0.026, 0.07, 10), mHorn, [h.p.x * (R + 0.025), h.p.y * (R + 0.025), h.p.z * (R + 0.025)], h.r); }, { outline: 0.006 });
  bake(mine, mHornTip, (g) => { for (const h of hornXf) mesh(g, sph(0.02, 10, 8), mHornTip, [h.p.x * (R + 0.065), h.p.y * (R + 0.065), h.p.z * (R + 0.065)]); }, { outline: 0.005 });
  // lucecita de coronilla (sobre el cuerno superior se reemplaza por una baliza)
  const beacon = grp(mine, [-0.06, R * 0.96, -0.05], [0, 0, 0.3]);
  mesh(beacon, cyl(0.022, 0.026, 0.02, 12), mHorn, [0, 0.0, 0]);
  const bulb = mesh(beacon, sph(0.024, 12, 10), mLightOff, [0, 0.025, 0]);
  const halo = mesh(beacon, sph(0.06, 12, 10), mLightHalo, [0, 0.025, 0]); halo.userData.noOutline = true; halo.visible = false;
  // collar de corcho flotante + cadena
  const collar = grp(body, [0, 0.12, 0]);
  mesh(collar, torus(0.16, 0.05, 10, 28), mCork, [0, 0, 0], [Math.PI / 2, 0, 0]);
  mesh(collar, torus(0.16, 0.052, 4, 28), toon(0xffffff, { map: rep(ropeTex(), 12, 1) }), [0, 0, 0], [Math.PI / 2, 0, 0], [1, 1, 0.25]).userData.outlineThickness = 0.004;
  bake(collar, mCorkD, (g) => { for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; mesh(g, roundedBox(0.03, 0.11, 0.02, 0.008, 1), mCorkD, [Math.cos(a) * 0.16, 0, Math.sin(a) * 0.16], [0, -a, 0]); } }, { outline: 0.004 });
  const chain = bake(body, mChain, (g) => { for (let i = 0; i < 5; i++) mesh(g, torus(0.016, 0.0055, 5, 10), mChain, [0, 0.16 - i * 0.026, 0], [0, i % 2 ? Math.PI / 2 : 0, 0], [1, 1.4, 1]); }, { outline: 0.004 });
  const foam = foamRing(body, W.foam, 0.24, 0.02, [0, 0.04, 0]); W.foam.opacity = 0.5;
  // burbujas "zzz" de dormida
  const zz = [];
  for (let i = 0; i < 3; i++) { const b = mesh(mine, sph(0.014 + i * 0.006, 10, 8), mZ, [0, 0, 0]); b.userData.noOutline = true; zz.push(b); }

  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0, 0); mine.add(muzzle);

  finish(root);
  report(root, 'mina_naval');

  // ---------- Animación ----------
  const st = actions({ armed: 0.5, hurt: 0.3, place: 0.42 });
  let armed = false;
  return {
    root, muzzle,
    play(a) {
      if (a === 'armed') armed = true;
      if (a === 'idle') armed = false;
      return st.play(a);
    },
    update(dt) {
      st.tick(dt);
      const t = st.t + seed;
      body.position.set(0, 0, 0); body.rotation.set(0, -0.35, 0); body.scale.set(1, 1, 1);
      // flotación con las olas
      const bob = Math.sin(t * 2.1) * 0.02;
      mine.position.set(0, 0.36 + bob, 0);
      mine.rotation.set(Math.sin(t * 1.7) * 0.08, Math.sin(t * 0.5) * 0.15 - 0.2, Math.sin(t * 1.3) * 0.08);
      collar.position.y = 0.12 + bob * 0.8; collar.rotation.set(Math.sin(t * 1.7) * 0.06, 0, Math.sin(t * 1.3) * 0.06);
      chain.position.y = bob * 0.6;
      foam.scale.setScalar(1 + Math.sin(t * 2.1) * 0.05);
      let blink, lid, mo, mw, browT, browY, eyeS = 1, light = 0;
      if (!armed) {
        // dormida: párpados a media asta, sonrisita, burbujitas
        blink = 0; lid = 0.55 + Math.sin(t * 0.9) * 0.08; mo = 0.25 + Math.sin(t * 0.9) * 0.08; mw = 0.9; browT = -0.1; browY = 0;
        zz.forEach((b, i) => { const u = (t * 0.45 + i / 3) % 1; b.visible = true; b.position.set(0.1 + u * 0.06, R * 0.7 + u * 0.22, 0.12 + Math.sin(u * 6 + i) * 0.03); b.scale.setScalar(Math.sin(u * Math.PI)); });
      } else {
        // armada: enojada, dientes, temblor, luz roja que parpadea
        zz.forEach((b) => (b.visible = false));
        blink = blinkAt(t, seed) * 0.5; lid = 0.18; mo = 0.32 + Math.abs(Math.sin(t * 9)) * 0.05; mw = 1.25; browT = 0.55; browY = -0.012;
        mine.position.x += Math.sin(t * 43) * 0.004;
        mine.rotation.z += Math.sin(t * 31) * 0.02;
        light = (Math.sin(t * 7) > 0 ? 1 : 0.25);
      }
      const a = st.get('armed');
      if (a != null) {
        // se despierta de un respingo: salta, ojos como platos, luego frunce el ceño
        mine.position.y += kf(a, [[0, 0], [0.08, 0.12], [0.2, -0.02], [0.3, 0.02], [0.5, 0]]);
        const sq = kf(a, [[0, 1], [0.08, 1.15], [0.2, 0.88], [0.3, 1.05], [0.5, 1]]);
        mine.scale.set(2 - sq, sq, 2 - sq);
        eyeS = kf(a, [[0, 1], [0.08, 1.45], [0.25, 1.3], [0.5, 1]]);
        lid = kf(a, [[0, 0.6], [0.08, 0], [0.3, 0], [0.5, 0.18]]);
        browT = kf(a, [[0, -0.1], [0.08, -0.3], [0.3, -0.3], [0.42, 0.55]]);
        mo = kf(a, [[0, 0.25], [0.08, 1.1], [0.3, 0.8], [0.5, 0.35]]);
        light = a > 0.1 ? light : 0;
      } else mine.scale.set(1, 1, 1);
      const h = st.get('hurt');
      if (h != null) {
        mine.position.x += wobble(h, 50, 9) * 0.03;
        lid = Math.max(lid, kf(h, [[0, 0], [0.04, 1], [0.22, 1], [0.3, 0]]));
        mo = 0.7;
      }
      placePose(body, st.get('place'));
      F.blink(blink);
      F.eyes.scale.setScalar(eyeS);
      F.lids.forEach((l) => (l.rotation.x = -1.4 + lid * 2.0));
      F.brows.forEach((b, i) => { b.rotation.z = b.userData.baseRoll + (i ? -browT : browT); b.position.y = b.userData.baseY + browY; });
      mouth.set(mo, mw);
      bulb.material = light > 0.5 ? mLight : mLightOff;
      halo.visible = light > 0.5; halo.scale.setScalar(1 + Math.sin(t * 14) * 0.15);
    },
  };
}

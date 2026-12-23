// Comportamientos especiales de zombis (data-driven). config.js → ZOMBIS[id].tipo.
// Ganchos opcionales:
//   alAparecer(g,z) · actualizar(g,z,dt) · velocidad(z) → multiplicador · mordisco(z) → multiplicador
//   alEncontrar(g,z,soldado) → true si NO debe comer (p.ej. salta) · mover(g,z,dt) → true si controla el movimiento
//   alPerderArmadura(g,z)
import * as THREE from 'three';
import { setTint } from '../core/toon.js';
const _v = new THREE.Vector3();

export const ZCOMP = {
  // Salta por encima del primer soldado (salvo muros altos).
  saltador: {
    alAparecer(g, z) { z.pertiga = true; },
    velocidad(z) { return z.pertiga ? 2 : 1; },
    alEncontrar(g, z, s) {
      if (!z.pertiga || z.saltoT !== undefined) return z.saltoT !== undefined;
      z.pertiga = false;
      if (s.def.bloqueaSaltos) {
        z.model.play('bonk'); g.sfx('impacto_metal', z.x, { pitch: 0.6 }); g.vfx.impact(_v.set(z.x - 0.3, 0.9, z.r), 0xffffff, true);
        z.model.detach && g._detach(z, 'armor', new THREE.Vector3(1, 2.5, 0.3));
        return false;
      }
      z.saltoT = 0; z.saltoDesde = z.x; z.saltoHasta = s.x - 0.55;
      z.model.play('jump'); g.sfx('z_pertiga', z.x);
      return true;
    },
    mover(g, z, dt) {
      if (z.saltoT === undefined) return false;
      z.saltoT += dt / 0.9;
      const k = Math.min(1, z.saltoT);
      z.x = z.saltoDesde + (z.saltoHasta - z.saltoDesde) * k;
      z.model.root.position.y = Math.sin(k * Math.PI) * 1.1;
      if (k >= 1) { z.saltoT = undefined; z.model.root.position.y = 0; z.model.play('walk'); g.vfx.dust(_v.set(z.x, 0, z.r), 6, 0.8); }
      return true;
    },
  },

  // Al romperle el periódico se enfurece: corre y muerde el doble.
  periodico: {
    velocidad(z) { return z.furia ? 2.6 : 1; },
    mordisco(z) { return z.furia ? 2 : 1; },
    alPerderArmadura(g, z) {
      z.furia = true; z.model.play('rage');
      g.sfx('z_rabieta', z.x, { volume: 0.8 });
      g.vfx.sparkle(_v.set(z.x, 1.2, z.r), 0xff4020, 8);
      z.rageT = 0.8; // pataleta antes de correr
    },
    mover(g, z, dt) { if (z.rageT > 0) { z.rageT -= dt; return true; } return false; },
  },

  // Invoca reclutas a su alrededor cada cierto tiempo.
  sargento: {
    alAparecer(g, z) { z.invT = 4; },
    actualizar(g, z, dt) {
      if (z.x > 8.8) return;
      z.invT -= dt;
      if (z.invT > 0) return;
      z.invT = 12; z.invocando = 1.2;
      z.model.play('summon'); g.sfx('z_silbato', z.x, { pitch: 0.95 + Math.random() * 0.1 });
      const puntos = [[0, -1], [0, 1], [-0.8, 0], [0.8, 0]];
      for (const [dx, dr] of puntos) {
        const r = z.r + dr; if (r < 0 || r > 4) continue;
        g.later(0.4, () => { const n = g._spawnZombie('recluta', r, Math.min(9.4, z.x + dx)); n.model.root.position.y = -0.9; n.surgir = 0.9; g.vfx.dust(_v.set(n.x, 0, r), 10, 1); });
      }
    },
    mover(g, z, dt) { if (z.invocando > 0) { z.invocando -= dt; return true; } return false; },
  },

  // Vuela con un globo: sólo lo alcanzan soldados antiaéreos, el ventilador o explosiones.
  globo: {
    alAparecer(g, z) { z.volando = true; z.altura = 1.0; z.model.play('fly'); },
    actualizar(g, z) { if (z.volando) z.model.root.position.y = z.altura + Math.sin(g.time * 2 + z.r) * 0.08; },
    alPerderArmadura(g, z) {
      // el "armor" del globo es el propio globo: al reventar, cae y sigue a pie
      z.volando = false; z.cayendo = 0;
      g.sfx('z_globo', z.x, { pitch: 0.9 + Math.random() * 0.2 });
    },
    mover(g, z, dt) {
      if (z.cayendo === undefined) return false;
      z.cayendo += dt;
      z.model.root.position.y = Math.max(0, z.altura * (1 - z.cayendo / 0.35));
      if (z.cayendo >= 0.35) { z.cayendo = undefined; z.model.play('walk'); g.vfx.dust(_v.set(z.x, 0, z.r), 8, 1); }
      return true;
    },
  },

  // Avanza bajo tierra hasta la primera columna, emerge y camina HACIA LA DERECHA comiendo por la espalda.
  excavador: {
    alAparecer(g, z) { z.volando = true; z.bajoTierra = true; z.model.play('dig'); z.model.root.position.y = -0.75; g.sfx('z_excava', z.x, { volume: 0.7 }); },
    velocidad(z) { return z.bajoTierra ? 2.2 : 1; },
    mover(g, z, dt) {
      if (z.emergeT !== undefined) {
        z.emergeT -= dt; z.model.root.position.y = -0.75 * Math.max(0, z.emergeT / 0.8);
        if (z.emergeT <= 0) { z.emergeT = undefined; z.model.root.position.y = 0; z.model.play('walk'); }
        return true;
      }
      if (!z.bajoTierra) return false;
      z.x -= z.def.velocidad * 2.2 * dt;
      if (Math.random() < 0.25) g.vfx.dust(_v.set(z.x, 0, z.r), 1, 0.6);
      if (z.x <= 0.15) {
        z.bajoTierra = false; z.volando = false; z.dir = 1; z.emergeT = 0.8;
        z.model.root.rotation.y = -0.5; z.model.play('emerge');
        g.vfx.dust(_v.set(z.x, 0, z.r), 16, 1.3); g.sfx('z_emerge', z.x);
      }
      return true;
    },
  },

  // Cae en paracaídas en medio del campo.
  paracaidista: {
    alAparecer(g, z) {
      z.x = 2.5 + Math.random() * 5; z.volando = true; z.caida = 0; z.model.play('fly');
      z.model.root.position.set(z.x, 6, z.r); g.sfx('mortero_silbido', z.x, { pitch: 1.4, volume: 0.3 });
    },
    mover(g, z, dt) {
      if (z.caida === undefined) return false;
      z.caida += dt / 3;
      z.model.root.position.y = 6 * (1 - Math.min(1, z.caida));
      z.shadow.scale.setScalar(0.8 * (0.4 + Math.min(1, z.caida) * 0.6));
      if (z.caida >= 1) { z.caida = undefined; z.volando = false; z.model.root.position.y = 0; z.model.play('walk'); g.vfx.dust(_v.set(z.x, 0, z.r), 12, 1.1); g.sfx('z_aterriza', z.x); z.model.detach && g._detach(z, 'parachute', new THREE.Vector3(-0.3, 1.2, 0)); }
      return true;
    },
  },

  // Gigante: aplasta al soldado de un golpe y, herido, lanza un diablillo.
  coloso: {
    alAparecer(g, z) { z.lanzo = false; },
    alEncontrar(g, z, s) {
      if (z.golpeT === undefined) { z.golpeT = 1.1; z.golpeObj = s; z.model.play('smash'); }
      return true;
    },
    actualizar(g, z) {
      if (!z.lanzo && z.hp < z.def.vida * 0.5 && z.x > 3.5) {
        z.lanzo = true; z.lanzandoT = 1.2; z.model.play('throw');
        g.later(0.6, () => { if (z.dying) return; const n = g._spawnZombie('diablillo', z.r, z.x - 0.3); n.arco = { x0: z.x - 0.3, x1: Math.max(1.5, z.x - 4.5), t: 0, dur: 1.2, h: 2.5, giro: true }; g.sfx('z_lanza', z.x); });
      }
    },
    mover(g, z, dt) {
      if (z.lanzandoT > 0) { z.lanzandoT -= dt; if (z.lanzandoT <= 0) z.model.play('walk'); return true; }
      if (z.golpeT === undefined) return false;
      z.golpeT -= dt;
      if (z.golpeT <= 0) {
        const s = z.golpeObj; z.golpeT = undefined; z.golpeObj = null;
        if (s && s.alive) {
          if (s.blindaje) { g._danarBlindaje(s, 99999); } else { s.beh.alMorir && s.beh.alMorir(g, s, z); g._removeSoldier(s); }
          g.vfx.dust(_v.set(s.x, 0, s.r), 20, 1.6); g.vfx.ring(_v.set(s.x, 0, s.r), 1.3, 0xffffff); g.vfx.shake = Math.max(g.vfx.shake, 0.3);
          g.sfx('z_pisoton', s.x);
        }
        z.model.play('walk');
      }
      return true;
    },
  },

  // Baja de un helicóptero sobre un soldado y se lo lleva.
  rapel: {
    alAparecer(g, z) {
      const cand = g.soldiers.filter((s) => s.alive && !s.rapelado && s.bloquea);
      const s = cand.length ? cand[Math.floor(Math.random() * cand.length)] : null;
      if (s) { s.rapelado = true; z.objetivo = s; z.r = s.r; z.x = s.x + 0.05; }
      else { z.r = Math.floor(Math.random() * 5); z.x = 1 + Math.floor(Math.random() * 7); }
      z.fase = 'baja'; z.faseT = 0; z.model.play('descend'); z.model.root.position.set(z.x, 6, z.r);
      g.sfx('z_helicoptero', z.x, { volume: 0.8 });
    },
    mover(g, z, dt) {
      z.faseT += dt;
      const s = z.objetivo;
      if (z.fase === 'baja') { z.model.root.position.y = 6 * (1 - Math.min(1, z.faseT / 1.5)); if (z.faseT >= 1.5) { z.fase = 'agarra'; z.faseT = 0; z.model.play('grab'); } }
      else if (z.fase === 'agarra') { if (z.faseT >= 2.5) { z.fase = 'sube'; z.faseT = 0; z.model.play('ascend'); if (s && s.alive) { g.grid[s.r][s.c] = null; s.bloquea = false; } } }
      else if (z.fase === 'sube') {
        const y = (z.faseT / 1.2) * 6; z.model.root.position.y = y;
        if (s && s.alive) { s.model.root.position.y = y; s.shadow.visible = false; }
        if (z.faseT >= 1.2) {
          if (s && s.alive) { s.alive = true; g.grid[s.r][s.c] = s; g._removeSoldier(s, true); }
          z.dying = true; z.dieT = 0; z.dieDur = 0.01; z.model.root.visible = false;
        }
      }
      return true;
    },
  },

  // Apisonadora: aplasta soldados al pasar; los abrojos la revientan.
  apisonadora: {
    alEncontrar() { return true; },
    actualizar(g, z) {
      for (const s of [...g.soldiers]) {
        if (s.r !== z.r || Math.abs(s.x - z.x) > 0.45) continue;
        if (s.def.tipo === 'abrojos') { g._removeSoldier(s, true); g._explosion(z.x, z.r, 99999, 0.3, 0, 1); return; }
        if (s.alive && s.bloquea !== undefined) { s.beh.alMorir && s.beh.alMorir(g, s, z); g._removeSoldier(s); g.vfx.dust(_v.set(s.x, 0, s.r), 14, 1.3); g.sfx('casco_cae', s.x, { pitch: 0.6 }); }
      }
    },
  },

  // Ladrón: atrae raciones cercanas con un imán.
  ladron: {
    alAparecer(g, z) { z.botin = 0; },
    actualizar(g, z) {
      if (z.x > 9) return;
      for (const p of g.pickups) {
        if (p.kind !== 'racion' || (p.state !== 'ground' && p.state !== 'fall')) continue;
        const q = p.model.root.position;
        if (Math.hypot(q.x - z.x, q.z - z.r) < 2.5) { p.state = 'robada'; p.ladron = z; if (p.shadow) { g.world.remove(p.shadow); p.shadow = null; } }
      }
    },
  },

  // Proyecta burbujas de energía sobre los zombis cercanos.
  generador_escudo: {
    alAparecer(g, z) { z.genT = 2; },
    actualizar(g, z, dt) {
      z.genT -= dt; if (z.genT > 0 || z.x > 9) return;
      z.genT = 6; z.model.play('summon'); g.sfx('z_escudo_gen', z.x, { volume: 0.7 });
      for (const o of g.zombies) {
        if (o.dying || o === z || o.burbuja > 0 || Math.abs(o.r - z.r) > 1 || Math.abs(o.x - z.x) > 1.5) continue;
        o.burbuja = 200;
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x7ff0ff).multiplyScalar(1.6), transparent: true, opacity: 0.25, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending }));
        m.position.y = 0.65; m.scale.y = 1.2; o.model.root.add(m); o.burbujaMesh = m;
        g._haz(new THREE.Vector3(z.x, 1, z.r), new THREE.Vector3(o.x, 0.7, o.r), 0x7ff0ff, 0.03);
      }
    },
  },

  // Dron: vuela, se posa sobre el primer soldado de su fila y lo electrocuta.
  dron: {
    alAparecer(g, z) { z.volando = true; z.altura = 1.5; z.model.play('fly'); g.sfx('z_dron', z.x, { volume: 0.7 }); },
    mover(g, z, dt) {
      z.model.root.position.y = z.altura + Math.sin(g.time * 5 + z.r) * 0.06;
      const s = g.soldiers.find((s) => s.r === z.r && Math.abs(s.x - z.x) < 0.15);
      if (s) {
        z.zapT = (z.zapT || 0) - dt;
        if (z.zapT <= 0) { z.zapT = 0.5; if ((z.zapN = (z.zapN || 0) + 1) % 2 === 1) g.sfx('z_zap', z.x, { volume: 0.6, pitch: 0.9 + Math.random() * 0.2 }); /* suena 1 de cada 2 descargas */ g._rayo(new THREE.Vector3(z.x, z.altura, z.r), new THREE.Vector3(s.x, 0.5, s.r)); s.hp -= 25; s.flash = 0.8; if (s.hp <= 0) g._removeSoldier(s); }
        return true;
      }
      z.x -= z.def.velocidad * dt;
      if (z.x < -1.55 && g.state === 'playing') g._lose(z);
      return true;
    },
  },

  // Jetpack: vuela bajo y rápido por encima de todo (el mini-tanque y los antiaéreos lo frenan).
  jetpack: {
    alAparecer(g, z) { z.volando = true; z.altura = 0.7; z.bajo = true; z.model.play('fly'); g.sfx('z_jetpack', z.x, { volume: 0.7 }); },
    actualizar(g, z) { if (z.volando) { z.model.root.position.y = z.altura + Math.sin(g.time * 7 + z.r) * 0.05; if (Math.random() < 0.4) g.vfx.fire(_v.set(z.x + 0.2, z.altura + 0.3, z.r)); } },
  },

  // Mecha: empuja al soldado una casilla hacia atrás antes de morder.
  mecha: {
    alEncontrar(g, z, s) {
      if (z.empujoA === s) return false;
      z.empujoA = s;
      if (s.c > 0 && !g.grid[s.r][s.c - 1] && !g._tumbaEn(s.c - 1, s.r) && s.def.tipo !== 'muro') {
        g._moverSoldier(s, s.c - 1); g.sfx('z_hidraulico', z.x);
        z.model.play('shoot'); return true;
      }
      return false;
    },
  },

  // ---------------- Mundo 6 ----------------
  // Buzo: sumergido en el agua (inmune a balas) hasta que llega a morder.
  buzo: {
    actualizar(g, z, dt) {
      const agua = g._esAgua(z.x);
      const cerca = g.soldiers.some((s) => s.r === z.r && !s.sumergido && s.bloquea && s.x < z.x && z.x - s.x < 0.9);
      const quiere = agua && !cerca && !z.eating;
      if (quiere !== !!z.buceando) {
        z.buceando = quiere; z.volando = quiere; z.bajoTierra = quiere;
        z.model.play(quiere ? 'dig' : 'emerge'); // nada sumergido (asoma el snorkel) / sale de un salto
        g.vfx.ring(_v.set(z.x, 0.07, z.r), 0.7, 0xffffff); g.sfx('chapuzon', z.x, { volume: 0.6 });
      }
      if (z.buceando) { z.model.root.position.y += (-0.85 - z.model.root.position.y) * Math.min(1, dt * 4); if (Math.random() < dt * 3) g.vfx.sparkle(_v.set(z.x, 0.08, z.r), 0xdff6ff, 1); }
    },
    velocidad(z) { return z.buceando ? 1.3 : 1; },
  },
  // Surfista: rapidísimo en el agua mientras conserve la tabla.
  surfista: {
    velocidad(z) { return z.enAgua && z.armor > 0 ? 2.6 : 1; },
  },
  // Ballenero: arponea al soldado más adelantado de su fila y lo arrastra.
  arpon: {
    alAparecer(g, z) { z.arpT = 3; },
    actualizar(g, z, dt) {
      if (z.eating || z.x > 9.2 || z.stunT > 0 || z.frozenT > 0) return;
      z.arpT -= dt; if (z.arpT > 0) return;
      const s = g.soldiers.filter((s) => s.r === z.r && s.x < z.x - 0.6 && z.x - s.x < 4 && !s.sumergido).sort((a, b) => b.x - a.x)[0];
      if (!s) { z.arpT = 0.5; return; }
      z.arpT = 9; z.model.play('shoot'); g.sfx('z_arpon', z.x);
      g._haz(new THREE.Vector3(z.x - 0.2, 0.9, z.r), new THREE.Vector3(s.x, 0.6, s.r), 0x9a7a50, 0.015);
      const nc = s.c + 1;
      if (nc <= 8 && nc < z.x - 0.5 && !g.grid[s.r][nc] && !g._tumbaEn(nc, s.r) && s.def.tipo !== 'muro') { g._moverSoldier(s, nc); g.sfx('impacto_metal', s.x, { pitch: 1.4 }); }
      else { s.hp -= 150; s.flash = 1; s.model.play('hurt'); if (s.hp <= 0) g._removeSoldier(s); }
    },
  },

  // ---------------- Mundo 7 ----------------
  esquiador: {
    alAparecer(g, z) { z.esquis = true; },
    velocidad(z) { return z.esquis ? 3 : 1; },
    alEncontrar(g, z, s) {
      if (!z.esquis) return false;
      z.esquis = false; s.hp -= 100; s.flash = 1;
      g._stunZombie(z, 1.2); g.vfx.dust(_v.set(z.x, 0.2, z.r), 12, 1.2); g.sfx('impacto', z.x, { pitch: 0.7 });
      z.model.detach && z.model.detach('skis');
      return false;
    },
  },
  crio: {
    alEncontrar(g, z, s) {
      if (z.criUsado) return false;
      z.criUsado = true; z.model.play('shoot'); g.sfx('z_nitrogeno', z.x);
      for (let i = 0; i < 6; i++) g.later(i * 0.05, () => g.vfx.trail(_v.set(z.x - 0.15 - i * 0.06, 0.7, z.r), 0xdff4ff, 0.25));
      g.later(0.3, () => g._congelarSoldado(s, 12));
      return true;
    },
  },
  trineo: {
    actualizar(g, z) {
      if (z.descargado || z.x > 6.2) return;
      z.descargado = true;
      for (let i = 0; i < 3; i++) { const n = g._spawnZombie(i === 2 ? 'casco' : 'recluta', z.r, z.x + 0.35 * i); n.arco = { x0: z.x, x1: z.x - 0.4 + i * 0.4, t: 0, dur: 0.6, h: 0.7 }; }
      g.vfx.dust(_v.set(z.x, 0.1, z.r), 16, 1.3); g.sfx('z_trineo', z.x);
      g._killZombie(z, true);
    },
    alEncontrar(g, z) { z.x = Math.min(z.x, 6.2); return true; },
  },
  yeti: {
    alAparecer(g, z) { z.brillante = true; z.yeti = 2; },
  },

  // ---------------- Mundo 8 ----------------
  // Hechicero: convierte en gallina a un soldado cercano cada tanto.
  hechicero: {
    alAparecer(g, z) { z.hechizoT = 5; },
    actualizar(g, z, dt) {
      if (z.x > 9 || z.stunT > 0 || z.frozenT > 0) return;
      z.hechizoT -= dt; if (z.hechizoT > 0) return;
      const ops = g.soldiers.filter((s) => s.id !== 'pollo' && !s.def.agua && Math.abs(s.r - z.r) <= 1 && s.x < z.x && z.x - s.x < 3.5 && !(s.congeladoT > 0));
      if (!ops.length) { z.hechizoT = 0.5; return; }
      z.hechizoT = 9; z.model.play('summon'); g.sfx('ev_hechizo', z.x);
      const s = ops.sort((a, b) => b.x - a.x)[0];
      g._rayo(new THREE.Vector3(z.x - 0.2, 1.2, z.r), new THREE.Vector3(s.x, 0.6, s.r));
      g.later(0.35, () => {
        if (!s.alive) return;
        const { c, r } = s; g._removeSoldier(s, true);
        g._placeSoldier('pollo', c, r);
        g.vfx.sparkle(_v.set(c, 0.6, r), 0xc080ff, 16); g.vfx.ring(_v.set(c, 0.05, r), 0.8, 0xc080ff);
        g.sfx('ev_gallina', c);
      });
    },
  },
  // Bufón: esquiva un tercio de las balas.
  bufon: {
    esquivar(g, z, src) {
      if (src !== 'bala' && src !== 'fuego' || Math.random() > 0.33) return false;
      z.model.play('jump'); g.vfx.sparkle(_v.set(z.x, 1, z.r), 0xffe070, 4); g.sfx('z_esquiva', z.x, { volume: 0.6 });
      return true;
    },
  },
  // Ariete: el primer soldado que encuentra recibe un golpazo enorme.
  ariete: {
    alEncontrar(g, z, s) {
      if (z.golpeo) return false;
      z.golpeo = true; z.model.play('smash');
      if (s.blindaje) g._danarBlindaje(s, 1500); else s.hp -= 1000;
      s.flash = 1; g.vfx.dust(_v.set(s.x, 0.3, s.r), 16, 1.4); g.vfx.shake = Math.max(g.vfx.shake, 0.08); g.sfx('z_ariete', s.x);
      if (s.hp <= 0) g._removeSoldier(s);
      g._stunZombie(z, 0.8);
      return true;
    },
  },
  // Arquero: se planta a distancia y dispara flechas al soldado más adelantado de su fila.
  arquero: {
    mover(g, z, dt) {
      const s = g.soldiers.filter((s) => s.r === z.r && s.x < z.x && !s.sumergido).sort((a, b) => b.x - a.x)[0];
      if (s && z.x - s.x < 3.2 && z.x < 8.6) {
        if (z.stunT > 0 || z.frozenT > 0) return true;
        z.flechaT = (z.flechaT ?? 0.8) - dt;
        if (z.flechaT <= 0) {
          z.flechaT = 2.2; z.model.play('shoot'); g.sfx('z_flecha', z.x, { volume: 0.7, pitch: 0.9 + Math.random() * 0.2 });
          g._haz(new THREE.Vector3(z.x - 0.2, 0.9, z.r), new THREE.Vector3(s.x + 0.1, 0.7, s.r), 0x9a7a50, 0.012);
          g.later(0.15, () => { if (!s.alive) return; if (s.blindaje) g._danarBlindaje(s, 25); else s.hp -= 25; s.flash = 0.8; if (s.hp <= 0) g._removeSoldier(s); });
        }
        return true;
      }
      return false;
    },
  },

  // ---------------- Mundo 9 ----------------
  punk: {
    alEncontrar(g, z, s) {
      if (g.musica !== 'rock' || z.pogoA === s) return false;
      z.pogoA = s;
      if (s.c > 0 && !g.grid[s.r][s.c - 1] && !g._tumbaEn(s.c - 1, s.r) && s.def.tipo !== 'muro') {
        z.model.play('jump'); g._moverSoldier(s, s.c - 1); g.sfx('impacto', s.x, { pitch: 0.8 }); return true;
      }
      return false;
    },
  },
  breakdance: {
    alEncontrar(g, z, s) {
      if (z.giroUsado) return false;
      z.giroUsado = true;
      if (s.def.bloqueaSaltos) return false;
      const x1 = s.x - 0.6;
      if (g.soldiers.some((o) => o.r === z.r && Math.abs(o.x - x1) < 0.45 && o.bloquea)) return false;
      z.model.play('jump'); z.arco = { x0: z.x, x1, t: 0, dur: 0.9, h: 0.25, giro: true }; g.sfx('z_scratch', z.x, { volume: 0.7 });
      g.vfx.dust(_v.set(z.x, 0.05, z.r), 10, 1);
      return true;
    },
  },
  estrella_rock: {
    alAparecer(g, z) { z.acordeT = 6; },
    actualizar(g, z, dt) {
      if (z.x > 9 || z.stunT > 0 || z.frozenT > 0) return;
      z.acordeT -= dt; if (z.acordeT > 0) return;
      z.acordeT = 10; z.model.play('summon');
      for (let i = 0; i < 4; i++) g.later(i * 0.1, () => g.vfx.ring(_v.set(z.x - i * 1.2, 0.6, z.r), 0.8, 0xff4060));
      g.sfx('ev_acorde', z.x); g.vfx.shake = Math.max(g.vfx.shake, 0.05);
      for (const s of g.soldiers) if (s.r === z.r && s.x < z.x) { s.aturdidoT = 3; setTint(s.mats, 0xffe070, 0.35); }
    },
  },

  // Segmento invisible del jefe Zombot (uno por fila): recibe los impactos y los pasa al jefe.
  segjefe: { mover(g, z) { z.x = 9.05; return true; } },
};

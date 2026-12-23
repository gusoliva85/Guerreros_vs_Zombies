// Comportamientos de soldados (data-driven). Cada soldado de config.js declara `tipo` y sus parámetros;
// aquí vive la lógica. Interfaz: { alColocar?(g,s), actualizar(g,s,dt), alMorder?(g,s,z), bloquea?: bool }
import * as THREE from 'three';

const _v = new THREE.Vector3();
const R = (a, b) => a + Math.random() * (b - a);

export const COMPORTAMIENTOS = {
  // ---------------- Economía ----------------
  generador: {
    alColocar(g, s) { s.timer = (s.def.produce.primera + R(-1, 1)) * g.ritmoRaciones; },
    actualizar(g, s, dt) {
      s.timer -= dt;
      if (s.timer > 0) return;
      const p = s.def.produce;
      s.timer = (p.intervalo + R(-1, 1)) * g.ritmoRaciones;
      if (p.crece && !s.crecido && s.t >= p.crece.t) { s.crecido = true; s.model.play('grow'); g.vfx.sparkle(_v.set(s.x, 0.6, s.r), 0xffe070, 10); }
      let valor = s.crecido ? p.crece.valor : p.valor;
      if (s.def.musical && g.musica === 'rock') valor *= 2;
      if (g.soldiers.some((o) => o.def.tipo === 'intendente' && o !== s && Math.abs(o.c - s.c) <= 1 && Math.abs(o.r - s.r) <= 1)) valor = Math.round(valor * 1.5);
      const d = s.model.play('produce') || 0.6;
      g.sfxSoldado(s, 'cocinar', { volume: 0.6 });
      const n = Math.max(1, Math.round(valor / 25));
      for (let i = 0; i < n; i++) g.later(d * 0.85 + i * 0.18, () => {
        if (!s.alive) return;
        s.model.muzzle.getWorldPosition(_v);
        g._spawnPickup('pop', _v.clone(), s, 'racion', valor < 25 ? valor : 25);
      });
    },
  },

  // ---------------- Disparo recto ----------------
  tirador: {
    alColocar(g, s) { s.timer = 0.5; s.burst = 0; s.burstT = 0; },
    actualizar(g, s, dt) {
      const d = s.def.disparo;
      if (s.burst > 0) {
        s.burstT -= dt;
        if (s.burstT <= 0) { g._fire(s); s.burst--; s.burstT = d.separacion || 0.1; }
      }
      s.timer -= dt;
      if (s.timer > 0) return;
      const filas = d.filas || [0];
      const adelante = filas.some((dr) => g._laneHasTarget(s.r + dr, s.x, d.antiaereo, d.alcance));
      const atras = d.atras && g._laneHasTargetBehind(s.r, s.x);
      if (!adelante && !atras) { s.timer = 0.1; return; }
      s.timer = d.intervalo * R(0.97, 1.03);
      s.model.play(adelante ? 'shoot' : 'shoot_back');
      g._fire(s, { soloAtras: !adelante });
      s.burst = adelante ? (d.rafaga || 1) - 1 : 0; s.burstT = d.separacion || 0.1;
      return;
      s.timer = d.intervalo * R(0.97, 1.03);
      s.model.play('shoot');
      g._fire(s);
      s.burst = (d.rafaga || 1) - 1; s.burstT = d.separacion || 0.1;
    },
  },

  // ---------------- Lanzadores (parábola) ----------------
  lanzador: {
    alColocar(g, s) { s.timer = 0.6; s.disparos = 0; },
    actualizar(g, s, dt) {
      s.timer -= dt;
      if (s.timer > 0) return;
      if (!g._laneHasTarget(s.r, s.x)) { s.timer = 0.1; return; }
      s.timer = s.def.disparo.intervalo * R(0.97, 1.03);
      s.disparos++;
      s.model.play('shoot');
      g.later(0.18, () => s.alive && g._fire(s));
    },
  },

  // ---------------- Muro ----------------
  muro: {
    alColocar(g, s) { s.etapa = 0; },
    alMorder(g, s, z) {
      s.ultMordida = 0;
      if (!s.def.empujaAlMorder || z.def.grande) return;
      s.model.play('shoot'); z.empuje = s.def.empujaAlMorder; z.eating = null;
      g.sfx('impacto_metal', s.x, { pitch: 0.8, volume: 0.5 });
    },
    actualizar(g, s, dt) {
      if (s.def.regenera) { s.ultMordida = (s.ultMordida ?? 9) + dt; if (s.ultMordida > 3) s.hp = Math.min(s.def.vida, s.hp + s.def.regenera * dt); }
      const k = s.hp / s.def.vida;
      const etapa = k < 0.34 ? 2 : k < 0.67 ? 1 : 0;
      if (etapa !== s.etapa) { s.etapa = etapa; s.model.setDamageStage && s.model.setDamageStage(etapa); }
    },
  },

  // ---------------- Mina: se arma y explota al contacto ----------------
  mina: {
    alColocar(g, s) { s.armT = s.def.mina.armado; s.armada = false; },
    actualizar(g, s, dt) {
      if (!s.armada) {
        s.armT -= dt;
        if (s.armT <= 0) { s.armada = true; s.model.play('armed'); g.vfx.dust(_v.set(s.x, 0, s.r), 8, 0.8); g.sfx('colocar', s.x, { pitch: 1.4 }); }
        return;
      }
      const z = g.zombies.find((z) => !z.dying && !z.volando && z.r === s.r && Math.abs(z.x - s.x) < 0.56);
      if (z) {
        g._explosion(s.x, s.r, s.def.mina.danio, 0.6, 0, 0.9);
        g._removeSoldier(s, true);
      }
    },
  },

  // ---------------- Instantáneo con mecha (dinamita 3×3) ----------------
  explosivo: {
    alColocar(g, s) { s.fuse = s.def.explosivo.mecha; s.model.play('fuse'); g.sfx('cocinar', s.x, { pitch: 2.2, volume: 0.5 }); },
    actualizar(g, s, dt) {
      s.fuse -= dt;
      if (s.fuse > 0) {
        if (Math.random() < 0.5) { s.model.muzzle.getWorldPosition(_v); g.vfx.fire(_v); }
        return;
      }
      const e = s.def.explosivo;
      if (e.linea) { for (let x = 0; x <= 9; x++) g.later(x * 0.05, () => g.vfx.explosion(_v.set(x, 0.3, s.r), 0.9)); g._explosion(4.5, s.r, e.danio, e.radioX, 0, 0.01); g.vfx.shake = 0.35; }
      else g._explosion(s.x, s.r, e.danio, e.radioX, e.radioFilas, 1.6);
      g._removeSoldier(s, true);
    },
  },

  // ---------------- Trampa de hielo: congela al primer zombi que la toca ----------------
  trampa_hielo: {
    alColocar(g, s) {},
    actualizar(g, s) {
      const z = g.zombies.find((z) => !z.dying && !z.volando && z.r === s.r && Math.abs(z.x - s.x) < 0.45);
      if (!z) return;
      g._freezeZombie(z, s.def.congela);
      s.model.muzzle.getWorldPosition(_v);
      g.vfx.ice(_v.set(z.x, 0.5, z.r), 0.6);
      g.sfx('congelar', z.x);
      g._removeSoldier(s, true);
    },
  },

  // ---------------- Abrojos: daño a quien pisa ----------------
  abrojos: {
    alColocar(g, s) { s.timer = 0; },
    actualizar(g, s, dt) {
      s.timer -= dt; if (s.timer > 0) return;
      const zs = g.zombies.filter((z) => !z.dying && !z.volando && z.r === s.r && Math.abs(z.x - s.x) < 0.5);
      if (!zs.length) return;
      s.timer = s.def.abrojos.intervalo;
      s.model.play('shoot');
      for (const z of zs) { g._damageZombie(z, s.def.abrojos.danio, 'abrojos'); g.vfx.impact(_v.set(z.x, 0.15, z.r), 0x9bd25a, false); }
    },
  },

  // ---------------- Aplastador: salta sobre el zombi cercano ----------------
  aplastador: {
    alColocar(g, s) { s.saltando = false; },
    actualizar(g, s, dt) {
      if (s.saltando) {
        s.st += dt; const k = Math.min(1, s.st / 0.7);
        const x = s.c + (s.tx - s.c) * Math.min(1, k * 1.6);
        s.model.root.position.set(x, Math.sin(Math.min(1, k * 1.25) * Math.PI) * 1.4, s.r);
        if (k >= 1) {
          for (const z of g.zombies) if (!z.dying && !z.volando && z.r === s.r && Math.abs(z.x - s.tx) < 0.6) g._killZombie(z, true);
          g.vfx.dust(_v.set(s.tx, 0, s.r), 18, 1.6); g.vfx.ring(_v.set(s.tx, 0, s.r), 1.2, 0xffffff);
          g.vfx.shake = Math.max(g.vfx.shake, 0.22); g.sfx('explosion', s.tx, { pitch: 0.6, volume: 0.8 });
          g._removeSoldier(s, true);
        }
        return;
      }
      const a = s.def.aplasta.alcance;
      const z = g.zombies.find((z) => !z.dying && !z.volando && z.r === s.r && z.x > s.x - 0.7 && z.x < s.x + a);
      if (z) { s.saltando = true; s.st = 0; s.tx = z.x; s.model.play('shoot'); g.sfx('colocar', s.x, { pitch: 0.6 }); g.grid[s.r][s.c] = null; s.bloquea = false; }
    },
  },

  // ---------------- Ventilador: expulsa a los voladores ----------------
  ventilador: {
    alColocar(g, s) { s.t2 = 0; s.model.play('shoot'); g.sfx('ventilador', s.x, { volume: 0.8 }); },
    actualizar(g, s, dt) {
      s.t2 += dt;
      if (Math.random() < 0.6) g.vfx.trail(_v.set(s.x + 0.4 + Math.random() * 3, 0.3 + Math.random() * 1.5, Math.random() * 4.4), 0xffffff, 0.1);
      for (const z of g.zombies) if (!z.dying && z.volando) { z.dying = true; z.voladoT = 0; z.dieT = 0; z.dieDur = 1.6; }
      if (s.t2 > 2) g._removeSoldier(s, true);
    },
  },

  // ---------------- Cañón manual ----------------
  canon: {
    alColocar(g, s) { s.carga = s.def.canon.carga; s.listo = false; },
    actualizar(g, s, dt) {
      if (s.listo) { if (Math.random() < 0.05) g.vfx.sparkle(_v.set(s.x, 0.9, s.r), 0xffd34d, 2); return; }
      s.carga -= dt;
      if (s.carga <= 0) { s.listo = true; s.model.play('armed'); g.sfx('tarjeta', s.x); }
    },
    disparar(g, s, x, r) {
      s.listo = false; s.carga = s.def.canon.carga;
      s.model.play('shoot'); s.model.muzzle.getWorldPosition(_v);
      g.vfx.muzzle(_v.clone(), 1, 2); g.vfx.shake = Math.max(g.vfx.shake, 0.15); g.sfxSoldado(s, 'mortero_salida', { pitch: 0.7 });
      g.later(0.9, () => { const c = s.def.canon; g._explosion(x, r, c.danio, c.radioX, c.radioFilas, 1.3); });
    },
  },

  // ---------------- Lanzallamas: llama perforante de corto alcance ----------------
  llama: {
    alColocar(g, s) { s.timer = 0.6; },
    actualizar(g, s, dt) {
      s.timer -= dt; if (s.timer > 0) return;
      const L = s.def.llama;
      const zs = g.zombies.filter((z) => !z.dying && !z.volando && z.r === s.r && z.x > s.x && z.x < s.x + L.alcance);
      if (!zs.length) { s.timer = 0.1; return; }
      s.timer = L.intervalo;
      s.model.play('shoot');
      s.model.muzzle.getWorldPosition(_v); const o = _v.clone();
      for (let i = 0; i < 14; i++) g.later(i * 0.018, () => g.vfx.fire(_v.set(o.x + (i / 14) * L.alcance, o.y - 0.15 + Math.random() * 0.2, s.r + (Math.random() - 0.5) * 0.2)));
      for (let i = 0; i < 4; i++) g.later(i * 0.05, () => g.vfx.trail(_v.set(o.x + 0.5 + i * 0.9, o.y, s.r), 0x444040, 0.18));
      for (const z of zs) { g._damageZombie(z, L.danio, 'fuego'); z.slowT = 0; z.frozenT = 0; }
      g.sfxSoldado(s, 'explosion', { volume: 0.35, pitch: 1.6 });
    },
  },

  // ---------------- Zapador: retira una tumba ----------------
  zapador: {
    alColocar(g, s) { s.timer = 1.6; s.model.play('shoot'); g.sfx('pala', s.x); },
    actualizar(g, s, dt) {
      s.timer -= dt;
      if (Math.random() < 0.2) g.vfx.dust(_v.set(s.x, 0, s.r), 2, 0.6);
      if (s.timer > 0) return;
      const t = g._tumbaEn(s.c, s.r); if (t) g._quitarTumba(t);
      g._removeSoldier(s, true);
    },
  },

  // ---------------- Perro de guerra: se traga un zombi y mastica ----------------
  perro: {
    alColocar(g, s) { s.mastica = 0; },
    actualizar(g, s, dt) {
      if (s.mastica > 0) { s.mastica -= dt; if (s.mastica <= 0) s.model.play('idle'); return; }
      const z = g.zombies.find((z) => !z.dying && !z.volando && z.r === s.r && z.x > s.x - 0.1 && z.x < s.x + s.def.perro.alcance && !z.def.grande);
      if (!z) return;
      s.model.play('shoot'); g.sfx('mordisco', s.x, { pitch: 0.7, volume: 1 });
      g.later(0.25, () => {
        if (!s.alive || z.dying) return;
        g._tragar(z, s);
        s.mastica = s.def.perro.masticar; s.model.play('chew');
      });
    },
  },

  // ---------------- Fogata: potencia las balas que pasan ----------------
  fogata: {
    alColocar() {},
    actualizar(g, s) { if (Math.random() < 0.35) { s.model.muzzle.getWorldPosition(_v); g.vfx.fire(_v); } },
  },

  // ---------------- Mundo 4 ----------------
  repostero: {
    alColocar() {},
    actualizar() {},
    alMorder(g, s) { if (Math.random() < 0.45) { s.model.muzzle.getWorldPosition(_v); g._spawnPickup('pop', _v.clone(), s, 'racion', 15); } },
  },
  electricista: {
    alColocar(g, s) { s.timer = 0.6; },
    actualizar(g, s, dt) {
      s.timer -= dt; if (s.timer > 0) return;
      const R0 = s.def.rayo;
      let actual = g.zombies.filter((z) => !z.dying && !z.bajoTierra && z.r === s.r && z.x > s.x - 0.2 && z.x < Math.min(9.4, s.x + R0.alcance)).sort((a, b) => a.x - b.x)[0];
      if (!actual) { s.timer = 0.1; return; }
      s.timer = R0.intervalo;
      s.model.play('shoot');
      s.model.muzzle.getWorldPosition(_v); let desde = _v.clone();
      const golpeados = new Set();
      for (let k = 0; k < R0.saltos && actual; k++) {
        golpeados.add(actual);
        const hasta = new THREE.Vector3(actual.x, actual.volando ? 1.6 : 0.7, actual.r);
        g._rayo(desde, hasta);
        g._damageZombie(actual, R0.danio, 'rayo');
        desde = hasta;
        actual = g.zombies.filter((z) => !z.dying && !z.bajoTierra && !golpeados.has(z) && Math.hypot(z.x - hasta.x, z.r - hasta.z) < 1.6).sort((a, b) => Math.hypot(a.x - hasta.x, a.r - hasta.z) - Math.hypot(b.x - hasta.x, b.r - hasta.z))[0];
      }
      g.sfxSoldado(s, 'impacto_metal', { pitch: 2.2, volume: 0.5 });
    },
  },
  senuelo: {
    alColocar() {},
    actualizar(g, s) {
      for (const z of g.zombies) {
        if (z.dying || z.volando || z.def.grande || z.cambiando || Math.abs(z.r - s.r) !== 1) continue;
        if (z.x > s.x && z.x < s.x + s.def.atrae) {
          z.cambiando = true; z.zDesde = z.r; z.r = s.r; z.cambioT = 0; s.model.play('shoot');
          if (s.t - (s.gritoT ?? -9) > 2) { s.gritoT = s.t; g.sfx('senuelo_grito', s.x, { volume: 0.8 }); } // "¡eh, acá!" (como mucho cada 2 s)
        }
      }
    },
  },
  aturdidor: {
    alColocar(g, s) { s.carga = 0; },
    actualizar(g, s, dt) {
      if (s.carga > 0) { s.carga -= dt; return; }
      const zs = g.zombies.filter((z) => !z.dying && !z.volando && z.r === s.r && Math.abs(z.x - s.x) < 0.45);
      if (!zs.length) return;
      s.carga = s.def.aturde.recarga; s.model.play('shoot');
      for (const z of zs) g._stunZombie(z, s.def.aturde.t);
      g.vfx.sparkle(_v.set(s.x, 0.4, s.r), 0xffe060, 12); g.vfx.ring(_v.set(s.x, 0, s.r), 0.9, 0xffe060);
      g.sfx('mareo', s.x, { volume: 0.8 });
    },
  },
  picante: {
    alColocar() {},
    // Cuando un zombi empieza a morderlo, se infla y se pone al rojo (mecha visual).
    actualizar(g, s) {
      const mordido = g.zombies.some((z) => z.eating === s && !z.dying);
      if (mordido && !s.encendido) { s.encendido = true; s.model.play('fuse'); }
      else if (!mordido) s.encendido = false;
    },
    alMorir(g, s, z) {
      if (!z) return;
      g._stunZombie(z, s.def.gas.aturde);
      for (let i = 0; i < 10; i++) g.vfx.trail(_v.set(z.x + Math.random() * 1.2, 0.3 + Math.random() * 0.6, z.r), 0x9ad040, 0.25);
      for (const o of g.zombies) if (o !== z && !o.dying && o.r === z.r && o.x > z.x && o.x < z.x + 1.5) g._damageZombie(o, s.def.gas.danio, 'gas');
      g.sfx('impacto', z.x, { pitch: 0.5, volume: 1 });
    },
  },
  trampolin: {
    alColocar() {},
    actualizar(g, s) {
      const z = g.zombies.find((z) => !z.dying && !z.volando && !z.def.grande && z.r === s.r && Math.abs(z.x - s.x) < 0.4 && !z.arco);
      if (!z) return;
      s.model.play('shoot');
      z.arco = { x0: z.x, x1: 9.2, t: 0, dur: 1.2, h: 3 }; z.eating = null;
      g.sfx('boing', s.x); g.later(0.3, () => g._removeSoldier(s, true));
    },
  },

  // ---------------- Mundo 5 ----------------
  intendente: { alColocar() {}, actualizar(g, s) { if (Math.random() < 0.02) g.vfx.sparkle(_v.set(s.x, 0.9, s.r), 0xffd34d, 3); } },
  estrella: {
    alColocar(g, s) { s.timer = 0.6; },
    actualizar(g, s, dt) {
      s.timer -= dt; if (s.timer > 0) return;
      if (!g.zombies.some((z) => !z.dying && !z.volando && z.x < 9.4)) { s.timer = 0.15; return; }
      s.timer = s.def.disparo.intervalo; s.model.play('shoot');
      const dirs = [[0, -1], [0, 1], [-1, 0], [0.82, -0.57], [0.82, 0.57]];
      for (const [dx, dz] of dirs) g._balaLibre(s, dx, dz, s.def.disparo.danio);
      g.sfxSoldado(s, 'pistola', { pitch: 1.5, volume: 0.6 });
    },
  },
  lupa: {
    alColocar(g, s) { s.timer = 0.6; },
    actualizar(g, s, dt) {
      s.timer -= dt; if (s.timer > 0) return;
      const R0 = s.def.rayoSolar;
      const z = g._firstZombieAhead(s.r, s.x);
      if (!z || g.raciones < R0.costo) { s.timer = 0.2; return; }
      s.timer = R0.intervalo; g.raciones -= R0.costo; s.model.play('shoot');
      s.model.muzzle.getWorldPosition(_v); g._haz(_v.clone(), new THREE.Vector3(z.x, 0.7, z.r), 0xffe680, 0.07);
      g._damageZombie(z, R0.danio, 'fuego'); g.vfx.explosion(_v.set(z.x, 0.6, z.r), 0.3);
      g.sfxSoldado(s, 'laser', { pitch: 0.55, volume: 0.6 });
    },
  },
  sonico: {
    alColocar(g, s) { s.timer = 0.6; },
    actualizar(g, s, dt) {
      s.timer -= dt; if (s.timer > 0) return;
      const o = s.def.onda;
      const zs = g.zombies.filter((z) => !z.dying && !z.bajoTierra && Math.abs(z.r - s.r) <= 1 && Math.abs(z.x - s.x) < o.radio);
      if (!zs.length) { s.timer = 0.1; return; }
      s.timer = o.intervalo; s.model.play('shoot');
      g.vfx.ring(_v.set(s.x, 0, s.r), o.radio * 1.4, 0xff70d0); g.vfx.ring(_v.set(s.x, 0.5, s.r), o.radio, 0xffffff);
      for (const z of zs) g._damageZombie(z, o.danio, 'sonido');
      g.sfxSoldado(s, 'explosion', { pitch: 2.4, volume: 0.5 });
    },
  },
  ventisca: {
    alColocar(g, s) { s.t2 = 0; s.model.play('shoot'); g.sfx('hielo', s.x, { pitch: 0.6, volume: 1 }); },
    actualizar(g, s, dt) {
      s.t2 += dt;
      if (s.t2 < 0.3) return;
      if (!s.hecho) {
        s.hecho = true; const v = s.def.ventisca;
        for (const z of g.zombies) if (!z.dying && z.r === s.r && !z.def.grande) { z.empuje = v.empuje; g._freezeZombie(z, v.congela); }
        for (let x = s.x; x < 10; x += 0.5) g.vfx.ice(_v.set(x, 0.4, s.r), 0.4);
      }
      if (s.t2 > 1.2) g._removeSoldier(s, true);
    },
  },
  bomba_fetida: {
    alColocar() {}, actualizar() {},
    alMorder(g, s, z) {
      if (z.def.grande || z.cambiando) return;
      const ops = [s.r - 1, s.r + 1].filter((r) => r >= 0 && r < 5);
      const nr = ops[Math.floor(Math.random() * ops.length)];
      z.cambiando = true; z.zDesde = z.r; z.r = nr; z.cambioT = 0; z.eating = null; z.empuje = 0.3;
      for (let i = 0; i < 5; i++) g.vfx.trail(_v.set(z.x, 0.6 + Math.random() * 0.5, s.r), 0x9ad040, 0.2);
      s.hp -= 60;
    },
  },
  laser: {
    alColocar(g, s) { s.timer = 0.8; },
    actualizar(g, s, dt) {
      s.timer -= dt; if (s.timer > 0) return;
      if (!g._laneHasTarget(s.r, s.x)) { s.timer = 0.1; return; }
      s.timer = s.def.laser.intervalo; s.model.play('shoot');
      s.model.muzzle.getWorldPosition(_v); const a = _v.clone();
      g._haz(a, new THREE.Vector3(10.5, a.y, s.r), 0xff3060, 0.05);
      for (const z of g.zombies) if (!z.dying && !z.volando && z.r === s.r && z.x > s.x) { g._damageZombie(z, s.def.laser.danio, 'laser'); g.vfx.sparkle(_v.set(z.x, a.y, z.r), 0xff6080, 4); }
      g.sfxSoldado(s, 'laser', { volume: 0.6 });
    },
  },
  plasma: {
    alColocar(g, s) { s.carga = s.def.plasma.carga; },
    actualizar(g, s, dt) {
      if (s.carga > 0) { s.carga -= dt; if (Math.random() < 0.3) { s.model.muzzle.getWorldPosition(_v); g.vfx.sparkle(_v, 0x9f7dff, 1); } return; }
      const z = g._firstZombieAhead(s.r, s.x); if (!z) return;
      s.carga = s.def.plasma.carga; s.model.play('shoot');
      s.model.muzzle.getWorldPosition(_v); g._bolaPlasma(s, _v.clone(), z);
    },
  },

  // ---------------- Mundo 6 ----------------
  balsa: { alColocar() {}, actualizar() {} },
  red: {
    alColocar(g, s) { s.timer = 0.5; },
    actualizar(g, s, dt) {
      s.timer -= dt; if (s.timer > 0) return;
      const z = g.zombies.find((z) => !z.dying && z.r === s.r && !(z.volando && !z.bajoTierra) && Math.abs(z.x - s.x) < 0.55);
      if (!z) return;
      s.model.play('shoot');
      for (let i = 0; i < 3; i++) g.vfx.ring(_v.set(s.x, 0.06, s.r), 0.4 + i * 0.3, 0xffffff);
      g.sfx('red_agua', s.x, { volume: 0.9 });
      if (z.def.grande) g._damageZombie(z, 1800, 'red');
      else { z.bajoTierra = false; z.volando = false; g._tragar(z, s); }
      g._removeSoldier(s, true);
    },
  },
  torpedo: {
    alColocar(g, s) {
      s.model.play('shoot'); s.t2 = 0;
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.32, 4, 10), new THREE.MeshStandardMaterial({ color: 0x5a6670, metalness: 0.6, roughness: 0.35 }));
      m.rotation.z = Math.PI / 2; m.position.set(s.x + 0.3, 0.12, s.r); g.world.add(m); s.torp = { m, x: s.x + 0.3 };
      g.sfx('cohete', s.x, { pitch: 0.7 });
    },
    actualizar(g, s, dt) {
      const t = s.torp; if (!t) return;
      t.x += s.def.torpedo.velocidad * dt; t.m.position.x = t.x;
      if (Math.random() < 0.7) g.vfx.trail(_v.set(t.x - 0.2, 0.1, s.r), 0xffffff, 0.12);
      const z = g.zombies.find((z) => !z.dying && z.r === s.r && !(z.volando && !z.bajoTierra) && Math.abs(z.x - t.x) < 0.35);
      if (z || t.x > 10) {
        if (z) { z.bajoTierra = false; z.volando = false; g._damageZombie(z, s.def.torpedo.danio, 'explosion'); g.vfx.explosion(_v.set(t.x, 0.3, s.r), 1); g.vfx.shake = Math.max(g.vfx.shake, 0.08); g.sfx('explosion', t.x); }
        g.world.remove(t.m); t.m.geometry.dispose(); t.m.material.dispose(); s.torp = null;
        g._removeSoldier(s, true);
      }
    },
  },
  faro: {
    alColocar(g, s) { s.timer = 3; },
    actualizar(g, s, dt) {
      s.timer -= dt; if (s.timer > 0) return;
      const f = s.def.faro;
      const zs = g.zombies.filter((z) => !z.dying && !z.bajoTierra && Math.hypot(z.x - s.x, z.r - s.r) < f.radio);
      if (!zs.length) { s.timer = 0.2; return; }
      s.timer = f.intervalo; s.model.play('shoot');
      g.vfx.ring(_v.set(s.x, 0.05, s.r), f.radio * 1.3, 0xfff2a0); g.vfx.sparkle(_v.set(s.x, 1.1, s.r), 0xfff2a0, 14);
      for (const z of zs) g._stunZombie(z, f.aturde);
      g.sfx('faro', s.x, { volume: 0.7 });
    },
  },

  // ---------------- Mundo 7 ----------------
  calor: {
    alColocar() {},
    actualizar(g, s) { if (Math.random() < 0.12) { s.model.muzzle.getWorldPosition(_v); g.vfx.fire(_v); } },
  },
  avalancha: {
    // El propio modelo (bola con cara) rueda por la fila y crece mientras junta nieve.
    alColocar(g, s) {
      s.model.play('shoot'); s.hits = new Set(); s.bola = { x: s.x };
      g.sfx('avalancha', s.x);
    },
    actualizar(g, s, dt) {
      const b = s.bola; if (!b) return;
      b.x += s.def.avalancha.velocidad * dt;
      const sc = 1 + Math.min(0.5, (b.x - s.x) * 0.06);
      s.model.root.position.x = b.x; s.model.root.scale.setScalar(sc);
      if (s.shadow) { s.shadow.position.x = b.x; s.shadow.scale.setScalar(sc); }
      if (Math.random() < 0.8) g.vfx.dust(_v.set(b.x - 0.3, 0.05, s.r), 2, 0.7);
      for (const z of g.zombies) if (!z.dying && !z.volando && z.r === s.r && !s.hits.has(z) && Math.abs(z.x - b.x) < 0.45 * sc) {
        s.hits.add(z); g._damageZombie(z, s.def.avalancha.danio, 'golpe'); z.slowT = Math.max(z.slowT, 4); if (!z.def.grande) z.empuje = 0.6;
        g.vfx.ice(_v.set(z.x, 0.4, z.r), 0.6); g.vfx.shake = Math.max(g.vfx.shake, 0.05);
      }
      if (b.x > 10.5) { s.bola = null; g.vfx.ice(_v.set(b.x, 0.4, s.r), 1); g._removeSoldier(s, true); }
    },
  },
  quitanieves: {
    alColocar(g, s) { s.t2 = 0; s.model.play('shoot'); g.sfx('quitanieves', s.x); },
    actualizar(g, s, dt) {
      s.t2 += dt;
      if (s.t2 > 0.4 && !s.hecho) {
        s.hecho = true;
        for (const z of g.zombies) if (!z.dying && !z.volando && z.r === s.r && z.x > s.x && !z.def.grande) { z.empuje = Math.max(0, 9.2 - z.x); z.eating = null; }
        for (let x = s.x; x < 10; x += 0.4) g.vfx.dust(_v.set(x, 0.1, s.r), 3, 1);
      }
      // la maquinita sale arrancando por la fila
      if (s.t2 > 0.4) { const x = s.x + (s.t2 - 0.4) ** 2 * 9; s.model.root.position.x = x; if (s.shadow) s.shadow.position.x = x; }
      if (s.t2 > 1.2) g._removeSoldier(s, true);
    },
  },

  // ---------------- Mundo 8 ----------------
  corneta: {
    alColocar(g, s) { s.notaT = 0; s.notaN = 0; },
    actualizar(g, s, dt) {
      const c = s.def.corneta;
      for (const o of g.soldiers) if (o !== s && o.timer !== undefined && Math.abs(o.c - s.c) <= c.radio && Math.abs(o.r - s.r) <= c.radio && o.def.tipo !== 'generador' && o.def.tipo !== 'mina') o.timer -= dt * c.extra;
      s.notaT -= dt; if (s.notaT <= 0) {
        s.notaT = 1.2; s.model.play('shoot'); s.model.muzzle.getWorldPosition(_v); g.vfx.sparkle(_v, 0xffd84a, 3);
        if ((s.notaN = (s.notaN || 0) + 1) % 5 === 1) g.sfx('corneta_floreo', s.x, { volume: 0.4 }); // floreo 1 de cada 5 notas (~6 s)
      }
    },
  },
  medico: {
    alColocar(g, s) { s.curaT = 1; },
    actualizar(g, s, dt) {
      s.curaT -= dt; if (s.curaT > 0) return; s.curaT = 1;
      const m = s.def.medico;
      for (const o of g.soldiers) {
        if (Math.abs(o.c - s.c) > m.radio || Math.abs(o.r - s.r) > m.radio) continue;
        const max = o.def.vida * (o.stack || 1);
        if (o.hp < max) { o.hp = Math.min(max, o.hp + m.cura); g.vfx.sparkle(_v.set(o.x, 0.9, o.r), 0x7dff8a, 2); }
      }
    },
  },
  trampilla: {
    alColocar(g, s) { s.cerradaT = 1; },
    actualizar(g, s, dt) {
      if (s.cerradaT > 0) { s.cerradaT -= dt; if (s.cerradaT <= 0) { s.model.play('armed'); g.vfx.dust(_v.set(s.x, 0, s.r), 6, 0.7); } return; }
      const z = g.zombies.find((z) => !z.dying && !z.volando && z.r === s.r && Math.abs(z.x - s.x) < 0.45);
      if (!z) return;
      s.model.play('shoot'); s.cerradaT = s.def.trampilla.recarga;
      if (z.def.grande) g._damageZombie(z, 1000, 'golpe'); else g._tragar(z, s);
      g.vfx.dust(_v.set(s.x, 0, s.r), 14, 1.2); g.sfx('casco_cae', s.x, { pitch: 0.5 });
    },
  },
  amplificador: {
    alColocar(g, s) { s.timer = 1.5; },
    actualizar(g, s, dt) {
      s.timer -= dt; if (s.timer > 0) return;
      const a = s.def.amplificador;
      const zs = g.zombies.filter((z) => !z.dying && !z.volando && z.r === s.r && z.x > s.x && z.x - s.x < a.alcance);
      if (!zs.length) { s.timer = 0.2; return; }
      s.timer = a.intervalo; s.model.play('shoot');
      for (let i = 0; i < 3; i++) g.later(i * 0.08, () => g.vfx.ring(_v.set(s.x + 0.4 + i * 0.5, 0.5, s.r), 0.4 + i * 0.2, 0xff60c0));
      for (const z of zs) if (!z.def.grande) { z.empuje = a.empuje; z.eating = null; }
      g.sfxSoldado(s, 'explosion', { pitch: 2.2, volume: 0.5 });
    },
  },
  opera: {
    alColocar(g, s) { s.timer = 2; },
    actualizar(g, s, dt) {
      s.timer -= dt; if (s.timer > 0) return;
      const zs = g.zombies.filter((z) => !z.dying && !z.bajoTierra && z.x < 9.6);
      if (!zs.length) { s.timer = 0.3; return; }
      s.timer = s.def.opera.intervalo; s.model.play('shoot');
      g.vfx.ring(_v.set(s.x, 0.8, s.r), 3, 0xffd0ff); g.vfx.ring(_v.set(s.x, 0.8, s.r), 1.8, 0xffffff);
      for (const z of zs) { g._damageZombie(z, s.def.opera.danio, 'sonido'); g.vfx.sparkle(_v.set(z.x, 1.1, z.r), 0xffd0ff, 2); }
      g.sfxSoldado(s, 'soprano', { volume: 0.7 });
    },
  },
  pollo: {
    alColocar(g, s) { s.cacaT = 2; s.cacareoT = R(6, 12); },
    actualizar(g, s, dt) {
      s.cacaT -= dt; if (s.cacaT <= 0) { s.cacaT = R(2, 5); s.model.play('shoot'); g.vfx.sparkle(_v.set(s.x, 0.6, s.r), 0xffffff, 3); }
      s.cacareoT -= dt; if (s.cacareoT <= 0) { s.cacareoT = R(6, 12); g.sfx('ev_gallina', s.x, { volume: 0.3 }); } // cacarea cada tanto
    },
  },

  // ---------------- Cuerpo a cuerpo: golpea delante y detrás ----------------
  cuerpo: {
    alColocar(g, s) { s.timer = 0.2; s.lado = 1; },
    actualizar(g, s, dt) {
      s.timer -= dt;
      if (s.timer > 0) return;
      const c = s.def.cuerpo;
      const objetivos = g.zombies.filter((z) => !z.dying && !z.volando && z.r === s.r && z.x > s.x - c.atras && z.x < s.x + c.adelante);
      if (!objetivos.length) { s.timer = 0.1; return; }
      s.timer = c.intervalo;
      const z = objetivos.reduce((a, b) => (Math.abs(a.x - s.x) < Math.abs(b.x - s.x) ? a : b));
      const dir = z.x >= s.x ? 1 : -1;
      s.model.play(dir > 0 ? 'shoot' : 'shoot_back');
      g._damageZombie(z, c.danio, 'golpe');
      g.vfx.impact(_v.set(z.x - 0.2 * dir, 0.6, z.r), 0x9bd25a, z.armor > 0);
      g.sfxSoldado(s, 'impacto', { volume: 0.5, pitch: R(1.1, 1.4) }, z.x);
    },
  },
};

// ---------------- Súper habilidades (Inyección de Adrenalina) ----------------
// Cada tipo define `super(g, s)` (inicio) y opcionalmente `superTick(g, s, dt)` mientras s.superT > 0.
export const SUPERS = {
  generador: { dur: 1.2, inicio(g, s) { s.model.play('produce'); for (let i = 0; i < 6; i++) g.later(0.3 + i * 0.12, () => { s.model.muzzle.getWorldPosition(_v); g._spawnPickup('pop', _v.clone(), s); }); } },
  llama: { dur: 3, inicio(g, s) { s.superCd = 0; }, tick(g, s, dt) {
    s.superCd -= dt; if (s.superCd > 0) return; s.superCd = 0.25;
    for (let x = s.x + 0.5; x < 9.5; x += 0.6) g.vfx.fire(_v.set(x, 0.5, s.r));
    for (const z of g.zombies) if (!z.dying && z.r === s.r && z.x > s.x) g._damageZombie(z, 25, 'fuego'); } },
  perro: { dur: 1, inicio(g, s) { s.mastica = 0; g.zombies.filter((z) => !z.dying && !z.volando && z.r === s.r && z.x > s.x && z.x < s.x + 3.5 && !z.def.grande).slice(0, 3).forEach((z, i) => g.later(i * 0.25, () => !z.dying && g._tragar(z, s))); } },
  fogata: { dur: 4, inicio(g, s) { for (const z of g.zombies) if (!z.dying && z.r === s.r) { g._damageZombie(z, 120, 'fuego'); g.vfx.fire(_v.set(z.x, 0.6, z.r)); } } },
  electricista: { dur: 2.5, inicio(g, s) { s.superCd = 0; }, tick(g, s, dt) { s.superCd -= dt; if (s.superCd > 0) return; s.superCd = 0.3;
    const zs = g.zombies.filter((z) => !z.dying && !z.bajoTierra); const z = zs[Math.floor(Math.random() * zs.length)]; if (!z) return;
    s.model.muzzle.getWorldPosition(_v); g._rayo(_v.clone(), new THREE.Vector3(z.x, 0.7, z.r)); g._damageZombie(z, 60, 'rayo'); } },
  repostero: { dur: 0.6, inicio(g, s) { for (let i = 0; i < 5; i++) g.later(i * 0.12, () => { s.model.muzzle.getWorldPosition(_v); g._spawnPickup('pop', _v.clone(), s); }); } },
  laser: { dur: 2.5, inicio(g, s) { s.superCd = 0; }, tick(g, s, dt) { s.superCd -= dt; if (s.superCd > 0) return; s.superCd = 0.35;
    for (const dr of [-1, 0, 1]) { const r = s.r + dr; if (r < 0 || r > 4) continue; g._haz(new THREE.Vector3(s.x + 0.3, 0.6, r), new THREE.Vector3(10.5, 0.6, r), 0xff3060, 0.06);
      for (const z of g.zombies) if (!z.dying && z.r === r && z.x > s.x) g._damageZombie(z, 40, 'laser'); } } },
  plasma: { dur: 0.3, inicio(g, s) { s.carga = 0; g.zombies.filter((z) => !z.dying && !z.volando).slice(0, 5).forEach((z, i) => g.later(i * 0.2, () => { s.model.muzzle.getWorldPosition(_v); g._bolaPlasma(s, _v.clone(), z); })); } },
  sonico: { dur: 2, inicio(g, s) { s.superCd = 0; }, tick(g, s, dt) { s.superCd -= dt; if (s.superCd > 0) return; s.superCd = 0.4; g.vfx.ring(_v.set(s.x, 0, s.r), 3.5, 0xff70d0);
    for (const z of g.zombies) if (!z.dying && Math.abs(z.r - s.r) <= 2 && Math.abs(z.x - s.x) < 3) g._damageZombie(z, 60, 'sonido'); } },
  estrella: { dur: 2, inicio(g, s) { s.superCd = 0; }, tick(g, s, dt) { s.superCd -= dt; if (s.superCd > 0) return; s.superCd = 0.15;
    const a = Math.random() * 6.28; g._balaLibre(s, Math.cos(a), Math.sin(a), 20); } },
  amplificador: { dur: 0.3, inicio(g, s) { for (const z of g.zombies) if (!z.dying && !z.volando && !z.def.grande && Math.abs(z.r - s.r) <= 1 && z.x > s.x) { z.empuje = 2.5; z.eating = null; } g.vfx.ring(_v.set(s.x, 0.5, s.r), 4, 0xff60c0); } },
  opera: { dur: 0.3, inicio(g, s) { for (const z of g.zombies) if (!z.dying && !z.bajoTierra) { g._damageZombie(z, 150, 'sonido'); g._stunZombie(z, 2); } g.vfx.ring(_v.set(s.x, 0.8, s.r), 8, 0xffd0ff); } },
  corneta: { dur: 4, inicio(g, s) { for (const o of g.soldiers) if (o.timer !== undefined && o.def.tipo !== 'mina') o.timer = Math.min(o.timer, 0.05); }, tick(g, s, dt) { for (const o of g.soldiers) if (o !== s && o.timer !== undefined && o.def.tipo !== 'generador' && o.def.tipo !== 'mina') o.timer -= dt; } },
  medico: { dur: 0.3, inicio(g, s) { for (const o of g.soldiers) { o.hp = Math.max(o.hp, o.def.vida * (o.stack || 1)); g.vfx.sparkle(_v.set(o.x, 0.9, o.r), 0x7dff8a, 6); } } },
  trampilla: { dur: 0.1, inicio(g, s) { s.cerradaT = 0; for (const z of g.zombies) if (!z.dying && !z.volando && !z.def.grande && z.r === s.r && z.x > s.x) g._tragar(z, s); } },
  calor: { dur: 0.3, inicio(g, s) { for (const o of g.soldiers) if (o.congeladoT > 0) g._descongelar(o); for (const z of g.zombies) if (!z.dying && Math.abs(z.r - s.r) <= 1 && Math.abs(z.x - s.x) < 2.5) { g._damageZombie(z, 200, 'fuego'); g.vfx.fire(_v.set(z.x, 0.6, z.r)); } } },
  avalancha: { dur: 0.1, inicio() {} },
  faro: { dur: 0.3, inicio(g, s) { for (const z of g.zombies) if (!z.dying && !z.bajoTierra) g._stunZombie(z, 5); g.vfx.ring(_v.set(s.x, 0.05, s.r), 9, 0xfff2a0); g.vfx.flash && g.vfx.flash(); } },
  canon: { dur: 0.5, inicio(g, s) { const zs = g.zombies.filter((z) => !z.dying); zs.slice(0, 4).forEach((z, i) => g.later(i * 0.3, () => COMPORTAMIENTOS.canon.disparar(g, s, z.x, z.r))); } },
  abrojos: { dur: 2, inicio(g, s) { for (const z of g.zombies) if (!z.dying && z.r === s.r) g._damageZombie(z, 200, 'abrojos'); } },
  aplastador: { dur: 0.3, inicio(g, s) { s.def = { ...s.def, aplasta: { ...s.def.aplasta, alcance: 9 } }; } },
  tirador: { dur: 3.2, inicio(g, s) { s.superCd = 0; }, tick(g, s, dt) {
    s.superCd -= dt; if (s.superCd > 0) return; s.superCd = s.def.disparo.tipo === 'cohete_hielo' ? 0.22 : 0.075;
    s.model.play('shoot'); g._fire(s, { super: true }); } },
  lanzador: { dur: 1.5, inicio(g, s) {
    const objetivos = g.zombies.filter((z) => !z.dying && z.x < 9.4);
    objetivos.forEach((z, i) => g.later(i * 0.12, () => { if (s.alive && !z.dying) { s.model.play('shoot'); g._fire(s, { target: z, forcePegote: true }); } })); } },
  muro: { dur: 0.6, inicio(g, s) { s.hp = s.def.vida * 2; s.etapa = -1; s.model.setDamageStage && s.model.setDamageStage(0); s.blindado = true; } },
  mina: { dur: 0.4, inicio(g, s) { s.armT = 0; } },
  cuerpo: { dur: 3, inicio(g, s) { s.superCd = 0; }, tick(g, s, dt) {
    s.superCd -= dt; if (s.superCd > 0) return; s.superCd = 0.12;
    const zs = g.zombies.filter((z) => !z.dying && Math.abs(z.r - s.r) <= 1 && Math.abs(z.x - s.x) < 1.6);
    if (!zs.length) return;
    const z = zs[Math.floor(Math.random() * zs.length)];
    s.model.play(z.x >= s.x ? 'shoot' : 'shoot_back'); g._damageZombie(z, s.def.cuerpo.danio * 1.5, 'golpe');
    g.vfx.impact(_v.set(z.x - 0.2, 0.6, z.r), 0x9bd25a, z.armor > 0); } },
};

/** Comportamientos que los zombis no muerden (se pisan). */
export const NO_BLOQUEA = new Set(['trampilla', 'avalancha', 'quitanieves', 'red', 'torpedo', 'ventisca', 'trampa_hielo', 'explosivo', 'abrojos', 'ventilador', 'zapador', 'aturdidor', 'trampolin']);

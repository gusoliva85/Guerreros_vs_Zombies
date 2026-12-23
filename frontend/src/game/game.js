// Lógica principal de una partida: grilla, soldados, zombis, proyectiles, raciones,
// mini-tanques, oleadas, input y condiciones de victoria/derrota.
import * as THREE from 'three';
import { buildModel, buildModelOpt } from '../models/index.js';
import { liberarFusionadas } from '../models/optimizar.js';
import { collectMaterials, setFlash, setTint } from '../core/toon.js';
import { GRID, GAME_CAMERA, SOLDIER_YAW, ZOMBIE_YAW } from '../core/cameras.js';
import { SOLDADOS, ZOMBIS, ECONOMIA } from './config.js';
import { buildBullet, buildShell, buildIceRocket, blobShadow } from './projectiles.js';
import { VFX } from '../vfx/vfx.js';
import { COMPORTAMIENTOS, NO_BLOQUEA, SUPERS } from './comportamientos.js';
import { ZCOMP } from './zombisComp.js';
import { MOVIL } from '../core/movil.js';
import { buildBoomerang, buildGlob, buildSyringe } from './projectiles.js';

// Desplazamiento visual del jefe Zombot hacia la izquierda (su lógica sigue en j.x; los impactos, en los segmentos).
const JEFE_DX = -0.45;
// Respaldo si el audio no cargó (o en los audios de prueba de tools/): los sonidos genéricos de zombi.
// game.js no importa nada de audio: así el audio queda fuera de la carga crítica (import dinámico en main.js).
const SON_ZOMBI_DEF = { voz: 'gemido', muerte: 'zombi_muere', mordisco: 'mordisco' };

const V = () => new THREE.Vector3();
const _v = V(), _v2 = V();
const R = (a, b) => a + Math.random() * (b - a);
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const ENTRADA_X = 9.7;      // donde aparecen los zombis
const LIMITE_TANQUE = -0.45; // si un zombi cruza esto, arranca el mini-tanque
const LIMITE_DERROTA = -1.55;

function disposeMats(root) {
  liberarFusionadas(root);
  root.traverse((o) => { if (o.isMesh && !o.userData.isOutlineMesh && o.material && o.material.userData && o.material.userData.flash) o.material.dispose(); });
}

export class Game {
  constructor({ stage, hud, audio, nivel, camRig }) {
    this.radioRecoger = MOVIL ? 0.75 : 0.42; // con el dedo se toca menos preciso
    this.stage = stage; this.hud = hud; this.audio = audio; this.nivel = nivel; this.camRig = camRig;
    this.scene = stage.scene; this.camera = stage.camera;
    this.world = new THREE.Group(); this.scene.add(this.world);
    this.vfx = new VFX(this.world, this.camera, stage.renderer);
    this.raciones = nivel.racionesIniciales ?? ECONOMIA.racionesIniciales;
    // dificultad: raciones más seguido (cocineros y cielo), zombis más/menos duros y rápidos
    this.ritmoRaciones = ECONOMIA.ritmoRaciones / (nivel.kRitmo || 1);
    this.kVida = nivel.kVida || 1; this.kVel = nivel.kVel || 1; this.kMordida = nivel.kMordida || 1;
    this.grid = Array.from({ length: GRID.rows }, () => Array(GRID.cols).fill(null));
    this.soldiers = []; this.zombies = []; this.projectiles = []; this.pickups = []; this.tanks = [];
    this.timers = [];
    this.cooldowns = {}; for (const id of nivel.soldados) this.cooldowns[id] = 0;
    this.selected = null; // id de soldado, 'pala' o 'adrenalina'
    this.adrenalina = 0;
    this.brillantesPendientes = Math.max(1, Math.round(nivel.oleadas.length / 4));
    this.state = 'intro';
    this.time = 0;
    this.speed = 1;
    this.paused = false;
    this.wave = { idx: 0, timer: nivel.primeraOleada, spawnedAll: false, total: nivel.oleadas.length, pendientes: 0 };
    this.skyTimer = nivel.sinCielo ? Infinity : ECONOMIA.caidaCielo.primera * this.ritmoRaciones;
    this.tumbas = [];
    this.charcos = [];
    for (const [c, r] of nivel.tumbas || []) this._spawnTumba(c, r);
    this.viento = !!nivel.viento; this.vientoT = 22;
    this.musicaOn = !!nivel.musica; this.musica = null; this.musicaT = 0; this.musicaIdx = -1;
    this.marea = nivel.marea || null;
    if (this.marea) this._crearAgua();
    this.energia = nivel.energia || [];
    for (const e of this.energia) {
      const col = { cian: 0x40f0ff, magenta: 0xff40d0, ambar: 0xffb020 }[e.color];
      const m = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.44, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(2.2), toneMapped: false, transparent: true, opacity: 0.85, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(e.c, 0.04, e.r); m.renderOrder = 3; this.world.add(m); e.mesh = m;
    }
    this.hover = null;
    this.ray = new THREE.Raycaster();
    this.ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this._buildCursor();
    for (let r = 0; r < GRID.rows; r++) this._spawnTank(r);
  }

  // ---------------- Utilidades ----------------
  later(t, fn) { this.timers.push({ t, fn }); }
  sfx(name, x = 4, o = {}) {
    // terminada la partida solo suenan los jingles de cierre (o.fin): nada de tiros ni mordiscos de fondo
    if ((this.state === 'lost' || this.state === 'won') && !o.fin) return;
    this.audio.sfx(name, { pan: THREE.MathUtils.clamp((x - 4) / 7, -0.8, 0.8), ...o });
  }
  /** Sonido de ataque del soldado según SONIDO_SOLDADO (sfx_armas.js); sin entrada usa `defecto` con `o`.
   *  Si hay entrada en la tabla, las opciones `o` del llamador se ignoran A PROPÓSITO: estaban calibradas
   *  para el sonido genérico viejo y el efecto propio ya trae su volumen y tono. */
  sfxSoldado(s, defecto = 'pistola', o = {}, x = s.x) {
    const e = this.audio.sonidoSoldado?.(s.id);
    if (!e) { this.sfx(defecto, x, o); return; }
    this.sfx(e.sfx, x, { volume: e.volume ?? 0.8, pitch: (e.pitch ?? 1) * R(0.92, 1.08) });
  }
  /** Sonido de zombi (voz, muerte, mordisco) según su tipo; con respaldo genérico si el audio no lo ofrece. */
  _sonZombi(id, tipo) { return this.audio.sonidoZombi?.(id, tipo) ?? { nombre: SON_ZOMBI_DEF[tipo], pitch: 1 }; }

  _buildCursor() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 10; g.fillStyle = 'rgba(255,255,255,0.28)';
    g.beginPath(); g.roundRect(8, 8, 112, 112, 22); g.fill(); g.stroke();
    const tex = new THREE.CanvasTexture(c);
    this.cursor = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.98), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: 0xffffff }));
    this.cursor.rotation.x = -Math.PI / 2; this.cursor.position.y = 0.035; this.cursor.visible = false; this.cursor.renderOrder = 3;
    this.world.add(this.cursor);
    this.ghost = null; this.ghostId = null;
  }

  _setGhost(id) {
    if (this.ghost) { this.world.remove(this.ghost.root); disposeMats(this.ghost.root); this.ghost = null; }
    this.ghostId = id;
    if (!id || id === 'pala') return;
    const m = buildModel(id);
    m.root.traverse((o) => {
      if (!o.isMesh) return;
      if (o.userData.isOutlineMesh) { o.visible = false; return; }
      o.castShadow = false;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const mm of ms) { mm.transparent = true; mm.opacity = 0.5; mm.depthWrite = false; }
    });
    m.root.rotation.y = SOLDIER_YAW; m.root.visible = false;
    this.ghost = m; this.world.add(m.root);
  }

  // ---------------- Selección / input ----------------
  select(id) {
    if (this.state !== 'playing') return;
    if (id === this.selected || id === null) { this.selected = null; this._setGhost(null); this.sfx('tarjeta'); return; }
    if (id === 'adrenalina' && this.adrenalina <= 0) { this.sfx('sin_raciones'); return; }
    if (id !== 'pala' && id !== 'adrenalina') {
      const def = SOLDADOS[id];
      if (this.cooldowns[id] > 0) { this.sfx('sin_raciones'); return; }
      if (this.raciones < def.coste) { this.sfx('sin_raciones'); this.hud.flashRations(); return; }
    }
    this.selected = id; this._setGhost(id); this.sfx('tarjeta');
  }

  _rayFromNdc(ndc) { this.ray.setFromCamera(ndc, this.camera); return this.ray.ray; }

  pointerMove(ndc) {
    const ray = this._rayFromNdc(ndc);
    const hit = ray.intersectPlane(this.ground, _v);
    this.hover = null;
    if (hit) {
      const c = Math.round(hit.x), r = Math.round(hit.z);
      if (c >= 0 && c < GRID.cols && r >= 0 && r < GRID.rows) this.hover = { c, r };
    }
    // ¿sobre una ración? → cursor de mano
    return this._pickupUnder(ray) ? 'pointer' : (this.selected && this.hover ? 'crosshair' : 'default');
  }

  _pickupUnder(ray) {
    let best = null, bd = Infinity;
    for (const p of this.pickups) {
      if (p.state === 'collect') continue;
      p.model.root.getWorldPosition(_v2);
      const d = ray.distanceSqToPoint(_v2);
      if (d < this.radioRecoger * this.radioRecoger && d < bd) { bd = d; best = p; }
    }
    return best;
  }

  pointerDown(ndc, button = 0) {
    if (this.state !== 'playing' || this.paused) return;
    if (button === 2) { this.select(null); return; }
    const ray = this._rayFromNdc(ndc);
    const p = this._pickupUnder(ray);
    if (p) { this._collect(p); return; }
    this.pointerMove(ndc);
    if (!this.hover) return;
    const { c, r } = this.hover;
    if (this.selected === 'apuntar') {
      const s = this.apuntando; this.selected = null; this.apuntando = null;
      if (s && s.alive && s.listo) COMPORTAMIENTOS.canon.disparar(this, s, c, r);
      return;
    }
    if (!this.selected) {
      const s = this.grid[r][c];
      if (s && s.def.tipo === 'canon' && s.listo) { this.selected = 'apuntar'; this.apuntando = s; this.sfx('tarjeta', c); }
      return;
    }
    if (this.selected === 'adrenalina') {
      const s = this.grid[r][c];
      if (s && SUPERS[s.def.tipo] && !(s.superT > 0)) { this.adrenalina--; this._activarSuper(s); this.selected = null; }
      else this.sfx('sin_raciones');
      return;
    }
    if (this.selected === 'pala') {
      const s = this.grid[r][c];
      if (s) { this._removeSoldier(s, true); this.sfx('pala', c); }
      this.selected = null; this._setGhost(null);
      return;
    }
    const id = this.selected, def = SOLDADOS[id];
    if (!this._puedeColocar(id, c, r)) { this.sfx('sin_raciones'); return; }
    if (this.raciones < def.coste || this.cooldowns[id] > 0) { this.sfx('sin_raciones'); return; }
    this.raciones -= def.coste;
    this.cooldowns[id] = def.recarga;
    this._placeSoldier(id, c, r);
    this.selected = null; this._setGhost(null);
  }

  // ---------------- Tumbas de guerra (obstáculos) ----------------
  _spawnTumba(c, r) {
    const model = buildModelOpt('tumba');
    model.root.position.set(c, 0, r); model.root.rotation.y = R(-0.3, 0.3);
    this.world.add(model.root);
    const t = { c, r, x: c, hp: 600 * (this.kVida || 1), model, // se ablanda con la dificultad, como los zombis
      mats: collectMaterials(model.root), flash: 0 };
    this.tumbas.push(t);
    return t;
  }
  _tumbaEn(c, r) { return this.tumbas.find((t) => t.c === c && t.r === r) || null; }
  _danarTumba(t, dmg) {
    t.hp -= dmg; t.flash = 1;
    if (t.hp <= 0) this._quitarTumba(t);
  }
  _quitarTumba(t) {
    if (!this.tumbas.includes(t)) return;
    this.tumbas.splice(this.tumbas.indexOf(t), 1);
    this.vfx.dust(_v.set(t.x, 0.2, t.r), 16, 1.3);
    this.vfx.impact(_v.set(t.x, 0.4, t.r), 0x8a7a6a, true);
    this.sfx('ev_tumba_rompe', t.x);
    this.world.remove(t.model.root); disposeMats(t.model.root);
  }

  /** Reglas de colocación según el tipo de soldado. */
  // ---------------- Agua y marea (Mundo 6) ----------------
  _crearAgua() {
    this.mareaX = this.marea.max;
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const cx = cv.getContext('2d');
    const gr = cx.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#2c9fd0'); gr.addColorStop(1, '#1f86bd'); cx.fillStyle = gr; cx.fillRect(0, 0, 256, 256);
    cx.strokeStyle = 'rgba(255,255,255,0.35)'; cx.lineCap = 'round';
    for (let i = 0; i < 26; i++) { const x = Math.random() * 256, y = Math.random() * 256, w = 18 + Math.random() * 30; cx.lineWidth = 2 + Math.random() * 3;
      cx.beginPath(); cx.moveTo(x, y); cx.quadraticCurveTo(x + w / 2, y - 6, x + w, y); cx.stroke(); }
    const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.repeat.set(4, 4);
    this.aguaTex = tex;
    const mat = new THREE.MeshPhongMaterial({ map: tex, color: 0xffffff, emissive: 0x062a40, specular: 0xbfefff, shininess: 80, transparent: true, opacity: 0.86, depthWrite: false });
    // Bordes de arriba/abajo (fondo y frente del campo) que se desvanecen: sin línea recta sobre la arena.
    const ca = document.createElement('canvas'); ca.width = 4; ca.height = 128; const ax = ca.getContext('2d');
    const ga = ax.createLinearGradient(0, 0, 0, 128); ga.addColorStop(0, '#000'); ga.addColorStop(0.16, '#fff'); ga.addColorStop(0.84, '#fff'); ga.addColorStop(1, '#000');
    ax.fillStyle = ga; ax.fillRect(0, 0, 4, 128);
    const alfa = new THREE.CanvasTexture(ca); this.aguaAlfa = alfa;
    mat.alphaMap = alfa;
    const geo = new THREE.PlaneGeometry(1, 7.4, 24, 24);
    const agua = new THREE.Mesh(geo, mat); agua.rotation.x = -Math.PI / 2; agua.renderOrder = 2;
    const espuma = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 7.4), new THREE.MeshBasicMaterial({ color: 0xffffff, alphaMap: alfa, transparent: true, opacity: 0.8, depthWrite: false }));
    espuma.rotation.x = -Math.PI / 2; espuma.renderOrder = 3;
    this.world.add(agua, espuma); this.aguaMesh = agua; this.espuma = espuma;
    this._actualizarAgua(0);
  }
  _actualizarAgua(dt) {
    const m = this.marea; if (!m) return;
    const f = 0.5 + 0.5 * Math.cos((this.time / m.periodo) * Math.PI * 2);
    const antes = this.mareaX;
    this.mareaX = m.min + (m.max - m.min) * f;
    if (dt && Math.round(antes * 2) !== Math.round(this.mareaX * 2) && this.mareaX < antes && !this._avisoMarea) { this._avisoMarea = true; this.hud.banner && this.hud.banner('¡SUBE LA MAREA!', 'aviso', 2); this.sfx('ev_marea_sube', 8, { volume: 0.8 }); }
    if (this.mareaX > antes && this._avisoMarea) { this._avisoMarea = false; if (dt) this.sfx('ev_marea_baja', 8, { volume: 0.8 }); }
    const x0 = this.mareaX - 0.5, x1 = 10.8, w = x1 - x0;
    const y = 0.05 + Math.sin(this.time * 1.4) * 0.015;
    this.aguaMesh.scale.x = w; this.aguaMesh.position.set((x0 + x1) / 2, y, 2);
    this.aguaTex.repeat.x = w / 2.5; this.aguaTex.offset.set(-x0 / 2.5 + this.time * 0.03, this.time * 0.015);
    this.espuma.position.set(x0 + Math.sin(this.time * 2) * 0.04, y + 0.005, 2);
    this.espuma.material.opacity = 0.55 + Math.sin(this.time * 3) * 0.25;
  }
  // ---------------- Jefes Zombot (último nivel de cada mundo) ----------------
  _spawnJefe() {
    if (this.state !== 'playing') return;
    const mundo = this.nivel.mundo || 1;
    const nombres = ['Zombot Acorazado', 'Zombot Demoledor', 'Zombot Sepulturero', 'Zombot Escorpión', 'Zombot Omega', 'Zombot Kraken', 'Zombot Glaciar', 'Zombot Dragón de Hierro', 'Zombot Rockstar'];
    const model = buildModelOpt('zombot', { mundo });
    // Encuadre (sólo visual): el modelo va JEFE_DX a la izquierda de su posición lógica, mira a los soldados girado
    // hacia la cámara y se escala según su altura para que entre entero en pantalla (cúpula y sombrero incluidos).
    const alto = new THREE.Box3().setFromObject(model.root).getSize(new THREE.Vector3()).y || 3;
    model.root.position.set(10.4 + JEFE_DX, 0, 2); model.root.rotation.y = Math.PI + 0.5; model.root.scale.setScalar(Math.min(0.76, 3.0 / alto));
    this.world.add(model.root); model.play('walk');
    const max = 5000 + mundo * 1000;
    this.jefe = { nombre: nombres[mundo - 1] || 'Zombot', mundo, hp: max, max, model, mats: collectMaterials(model.root), x: 10.4, ataqueT: 5, flash: 0, segs: [], muerto: false };
    for (let r = 0; r < GRID.rows; r++) {
      const z = this._spawnZombie('zombot_seg', r, 9.05);
      z.jefeSeg = true; z.model.root.visible = false; z.shadow.visible = false; z.brillante = false;
      this.jefe.segs.push(z);
    }
    this.hud.banner(`¡CUIDADO! ¡${this.jefe.nombre.toUpperCase()}!`, 'masiva', 3);
    this.sfx('oleada'); this._musica(); this.vfx.shake = Math.max(this.vfx.shake, 0.3);
    const bar = document.createElement('div'); bar.id = 'jefe-barra';
    // estilo en ui/hud.css; va dentro del HUD (escalado), debajo de las pantallas de pausa/fin
    bar.innerHTML = `<div class="jb-nombre cartoon">${this.jefe.nombre}</div><div class="jb-fondo"><div class="jb-vida"></div></div>`;
    const hudRoot = this.hud.root || document.body;
    hudRoot.insertBefore(bar, hudRoot.querySelector('#pantallas')); this.jefeBarra = bar;
  }
  _danarJefe(dmg, r) {
    const j = this.jefe; if (!j || j.muerto) return;
    j.hp -= dmg; j.flash = 1;
    if (j.hp <= 0) this._jefeDerrotado();
  }
  _updateJefe(dt) {
    const j = this.jefe;
    j.model.update(dt, this.time);
    if (j.x > 9.25) { j.pasoT = (j.pasoT ?? 0) - dt; if (j.pasoT <= 0) { j.pasoT = 0.48; this.sfx('jefe_paso', j.x, { pitch: 1.1 - j.mundo * 0.03 }); } j.x = Math.max(9.25, j.x - dt * 0.6); j.model.root.position.x = j.x + JEFE_DX; if (j.x <= 9.25) j.model.play('idle'); }
    if (j.flash > 0) { j.flash = Math.max(0, j.flash - dt * 6); setFlash(j.mats, j.flash * 0.18); }
    if (this.jefeBarra) this.jefeBarra.querySelector('.jb-vida').style.width = `${Math.max(0, (j.hp / j.max) * 100)}%`;
    if (j.muerto) {
      j.finT += dt;
      if (Math.random() < 0.3 && j.finT < 2.2) this.vfx.explosion(_v.set(R(9.2, 10.4) + JEFE_DX, R(0.5, 2.5), R(1, 3)), R(0.5, 1));
      j.model.root.position.y = -Math.max(0, j.finT - 1.5) * 1.5; j.model.root.rotation.z = Math.min(0.5, j.finT * 0.2);
      if (j.finT > 3) { this.world.remove(j.model.root); this.jefe = null; }
      return;
    }
    if (this.state !== 'playing' || j.x > 9.3) return;
    j.ataqueT -= dt; if (j.ataqueT > 0) return;
    j.ataqueT = R(8, 11) * (j.hp < j.max * 0.4 ? 0.75 : 1);
    const ops = ['invocar', 'misil', 'tema'];
    this._ataqueJefe(ops[Math.floor(Math.random() * ops.length)]);
  }
  _ataqueJefe(tipo) {
    const j = this.jefe; const mundo = j.mundo;
    if (tipo === 'invocar') {
      j.model.play('summon');
      const pool = (this.nivel.pool || ['recluta']).filter((id) => !ZOMBIS[id].grande && ZOMBIS[id].velocidad > 0);
      const n = 1 + (j.hp < j.max * 0.5 ? 1 : 0);
      // Aviso: anillos verdes en las casillas donde van a caer, antes de que lleguen.
      const destinos = [];
      for (let i = 0; i < n; i++) destinos.push({ r: Math.floor(Math.random() * GRID.rows), x1: R(7.2, 8.3) });
      for (const d of destinos) for (let k = 0; k < 3; k++) this.later(k * 0.22, () => this.vfx.ring(_v.set(d.x1, 0.05, d.r), 0.7, 0x7dff5a));
      destinos.forEach((d, i) => this.later(0.6 + i * 0.3, () => {
        if (!this.jefe || this.jefe.muerto) return;
        const id = pool[Math.floor(Math.random() * pool.length)] || 'recluta';
        const z = this._spawnZombie(id, d.r, 9.2); this.sfx('jefe_lanza', 9.4, { pitch: 0.9 + Math.random() * 0.2 });
        if (!z.volando) z.arco = { x0: 9.6 + JEFE_DX, x1: d.x1, t: 0, dur: 0.9, h: 1.2 };
        this.vfx.dust(_v.set(d.x1, 0, d.r), 8, 0.8);
      }));
      this.sfx('jefe_carga', 9.5);
      return;
    }
    if (tipo === 'misil') {
      const objetivos = this.soldiers.filter((s) => !s.sumergido);
      if (!objetivos.length) return this._ataqueJefe('invocar');
      const s = objetivos[Math.floor(Math.random() * objetivos.length)];
      const c = s.c, r = s.r;
      j.model.play('shoot');
      for (let k = 0; k < 4; k++) this.later(k * 0.3, () => this.vfx.ring(_v.set(c, 0.05, r), 0.6, 0xff3020));
      this.sfx('cohete', 9.5, { pitch: 0.6 }); this.sfx('jefe_alarma', c, { volume: 0.8 });
      this.later(1.3, () => {
        this.vfx.explosion(_v.set(c, 0.3, r), 1.1); this.vfx.shake = Math.max(this.vfx.shake, 0.15); this.sfx('explosion', c);
        for (const o of [...this.soldiers]) if (Math.abs(o.c - c) <= 1 && o.r === r) { if (o.blindaje) this._danarBlindaje(o, 400); else o.hp -= 400; o.flash = 1; if (o.hp <= 0) this._removeSoldier(o); }
      });
      return;
    }
    // ataque temático del mundo
    const r = Math.floor(Math.random() * GRID.rows);
    const enFila = () => this.soldiers.filter((s) => s.r === r);
    j.model.play('shoot');
    for (let k = 0; k < 4; k++) this.later(k * 0.25, () => this.vfx.ring(_v.set(8.5, 0.05, r), 0.8, 0xffd040));
    this.sfx('jefe_carga', 9.5, { pitch: 1.35, volume: 0.7 });
    this.later(1.1, () => {
      if (!this.jefe || this.jefe.muerto) return;
      const desde = new THREE.Vector3(9.4, 1.6, 2), hasta = new THREE.Vector3(-1, 0.5, r);
      if (mundo === 7) { this._haz(desde, hasta, 0xbfeaff, 0.12); for (const s of enFila()) this._congelarSoldado(s, 10); }
      else if (mundo === 8) {
        const ops = this.soldiers.filter((s) => s.id !== 'pollo' && !s.def.agua);
        for (let i = 0; i < 1 && ops.length; i++) { const s = ops.splice(Math.floor(Math.random() * ops.length), 1)[0]; const { c: cc, r: rr } = s; this._rayo(desde, new THREE.Vector3(s.x, 0.6, s.r)); this._removeSoldier(s, true); this._placeSoldier('pollo', cc, rr); this.later(0.3, () => this.sfx('ev_gallina', cc)); }
      } else if (mundo === 9) { for (const s of this.soldiers) if (Math.abs(s.r - r) <= 1) { s.aturdidoT = 3; setTint(s.mats, 0xffe070, 0.35); } for (let k = 0; k < 5; k++) this.vfx.ring(_v.set(9 - k * 2, 0.6, r), 1.5, 0xff4060); }
      else if (mundo === 3 && this.tumbas.length) { for (const t of this.tumbas.slice(0, 2)) { const n = this._spawnZombie('recluta', t.r, t.x - 0.1); n.surgir = 0.9; n.model.root.position.y = -0.9; this.vfx.dust(_v.set(t.x, 0, t.r), 12, 1.1); } }
      else {
        const col = [0xff6a20, 0xff8040, 0x9fff70, 0xffb040, 0xff3060, 0x60c0ff, 0xbfeaff, 0xff6a20, 0xff4060][mundo - 1];
        this._haz(desde, hasta, col, 0.14);
        for (const s of enFila()) { if (s.blindaje) this._danarBlindaje(s, 200); else s.hp -= 200; s.flash = 1; this.vfx.fire(_v.set(s.x, 0.5, s.r)); if (s.hp <= 0) this._removeSoldier(s); }
      }
      // sonido del ataque temático: hielo, hechizo, acorde o tumbas; si no, el rayo (con tono propio de cada mundo)
      const son = { 7: 'ev_rafaga', 8: 'ev_hechizo', 9: 'ev_acorde' }[mundo] || (mundo === 3 && this.tumbas.length ? 'ev_tumba' : 'jefe_rayo');
      this.vfx.shake = Math.max(this.vfx.shake, 0.12); this.sfx(son, 6, { pitch: son === 'jefe_rayo' ? [1, 0.85, 1, 1.15, 1.3, 0.9][mundo - 1] || 1 : 1 });
    });
  }
  _jefeDerrotado() {
    const j = this.jefe; j.muerto = true; j.finT = 0; j.model.play('die');
    for (const z of j.segs) { z.jefeFin = true; this.world.remove(z.model.root, z.shadow); }
    this.hud.banner(`¡${j.nombre.toUpperCase()} DESTRUIDO!`, 'aviso', 3);
    this.vfx.shake = Math.max(this.vfx.shake, 0.5); this.sfx('jefe_derrota', 9.5);
    for (let i = 0; i < 3; i++) this.later(0.3 + i * 0.3, () => this._spawnPickup('pop', new THREE.Vector3(8.6, 1.2, 1 + i), null, 'adrenalina'));
    if (this.jefeBarra) { this.jefeBarra.remove(); this.jefeBarra = null; }
    // vuelve la música del mundo (si el jefe muere en plena masiva, sigue la de oleada)
    if (this.state === 'playing') this._musica(this._enMasiva ? 'oleada' : 'batalla', { quantize: true, resume: true });
  }

  // ---------------- Música ----------------
  // Pista según el mundo y el momento: 'batalla_N' / 'oleada_N', 'jefe' mientras vive el Zombot;
  // en el Mundo 9 manda el género de turno (rock, balada, metal), que es el que cambia a los zombis.
  pistaMusica(tipo = 'batalla') {
    if (this.musicaOn) return this.musica || 'rock';
    if (this.jefe && !this.jefe.muerto) return 'jefe';
    return `${tipo}_${this.nivel.mundo || 1}`;
  }
  // opts: { quantize, resume } → el cambio cae en un compás y la pista retoma donde había quedado (ver engine.music)
  _musica(tipo, opts) { this.audio.music(this.pistaMusica(tipo), opts); }
  _cambiarMusica(nombre) {
    const pistas = ['rock', 'balada', 'metal'];
    this.musicaIdx = nombre ? pistas.indexOf(nombre) : (this.musicaIdx + 1) % 3;
    // 25,6 s = 16 compases a 150 BPM (8 a 75): coincide con el fin de frase de los tres géneros
    this.musica = pistas[this.musicaIdx]; this.musicaT = 25.6;
    const info = { rock: ['♪ ¡ROCK! ♪ — los zombis aceleran', 0xff4060], balada: ['♪ BALADA ♪ — los zombis bailan lento', 0x60a0ff], metal: ['♪ ¡METAL! ♪ — los zombis muerden más fuerte', 0xb040ff] }[this.musica];
    this.hud.banner(info[0], 'aviso abajo', 2.2); // abajo: cada ~25 s, no debe tapar la fila de arriba
    this.stage.rim.color.set(info[1]);
    this.sfx('primera_oleada', 4, { pitch: this.musica === 'balada' ? 0.7 : this.musica === 'metal' ? 0.8 : 1.2, volume: 0.6 });
    this._musica(undefined, { quantize: true, resume: true });
  }

  // ---------------- Viento helado (Mundo 7) ----------------
  _hayCalor(s) { return this.soldiers.some((o) => o.def.calor && !o.congeladoT && Math.abs(o.c - s.c) <= o.def.calor && Math.abs(o.r - s.r) <= o.def.calor); }
  _rafagaHelada(fila) {
    const filas = fila !== undefined ? [fila] : [Math.floor(Math.random() * 5)];
    if (fila === undefined && this.nivel.idx >= 5 && Math.random() < 0.5) filas.push((filas[0] + 1 + Math.floor(Math.random() * 4)) % 5);
    if (!this._avisoViento) { this._avisoViento = true; this.hud.banner('¡VIENTO HELADO!', 'aviso', 2); }
    this.sfx('ev_rafaga', 8);
    for (const r of filas) {
      for (let k = 0; k < 14; k++) this.later(k * 0.07, () => { const x = 10 - k * 0.8; for (let j = 0; j < 3; j++) this.vfx.trail(_v.set(x + R(-0.3, 0.3), R(0.2, 1.2), r + R(-0.4, 0.4)), 0xf4fbff, R(0.12, 0.22)); });
      this.later(1.1, () => {
        for (const s of this.soldiers) {
          if (s.r !== r || s.congeladoT > 0 || s.def.calor || this._hayCalor(s)) continue;
          s.frio = (s.frio || 0) + 1;
          setTint(s.mats, 0x9fdcff, 0.2 * s.frio);
          if (s.frio >= 3) this._congelarSoldado(s, 15);
        }
      });
    }
  }
  _congelarSoldado(s, t) {
    if (s.congeladoT > 0 || s.def.calor) return;
    s.frio = 0; s.congeladoT = t;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.25, 0.85), new THREE.MeshPhongMaterial({ color: 0xbfeaff, emissive: 0x2a5a80, specular: 0xffffff, shininess: 100, transparent: true, opacity: 0.55, depthWrite: false }));
    m.position.set(s.x, 0.62 + s.model.root.position.y, s.r); m.rotation.y = R(-0.2, 0.2); m.renderOrder = 4; this.world.add(m); s.hielo = m;
    setTint(s.mats, 0x9fdcff, 0.6); s.model.play('idle');
    this.vfx.ice(_v.set(s.x, 0.5, s.r), 0.6); this.sfx('ev_hielo_bloque', s.x);
  }
  _descongelar(s) {
    s.congeladoT = 0; setTint(s.mats, 0xffffff, 0);
    if (s.hielo) { this.world.remove(s.hielo); s.hielo.geometry.dispose(); s.hielo.material.dispose(); s.hielo = null; }
    this.vfx.ice(_v.set(s.x, 0.5, s.r), 0.5); this.vfx.dust(_v.set(s.x, 0.3, s.r), 8, 0.8); this.sfx('ev_deshielo', s.x);
  }
  _esAgua(x) { return !!this.marea && x > this.mareaX - 0.5; }
  /** Mueve un soldado a otra columna de su fila (empujado / arrastrado). */
  _moverSoldier(s, nc) {
    this.grid[s.r][s.c] = null; s.c = nc; s.x = nc; this.grid[s.r][nc] = s;
    s.model.root.position.x = s.x; s.shadow.position.x = s.x; s.popT = 0;
    if (s.balsa) s.balsa.model.root.position.x = s.x;
    if (s.blindaje) s.blindaje.model.root.position.x = s.x;
    this.vfx.dust(_v.set(s.x, 0, s.r), 8, 1);
  }

  _puedeColocar(id, c, r) {
    const def = SOLDADOS[id], s = this.grid[r][c], tumba = this._tumbaEn(c, r);
    if (def.tipo === 'zapador') return !!tumba && !s;
    if (def.tipo === 'blindaje') return !!s && !s.blindaje && s.bloquea;
    if (tumba) return false;
    if (this.marea) {
      const agua = this._esAgua(c);
      if (def.agua === 'solo') return agua && !s;
      if (agua && !def.agua && !(def.apilable && s && s.id === id)) return !!s && s.id === 'balsa';
    } else if (def.agua === 'solo') return false;
    if (def.apilable && s && s.id === id) return (s.stack || 1) < def.apilable;
    return !s;
  }

  // ---------------- Soldados ----------------
  _placeSoldier(id, c, r) {
    const def = SOLDADOS[id];
    let existente = this.grid[r][c], balsa = null;
    if (def.tipo === 'blindaje' && existente) return this._ponerBlindaje(existente, def);
    if (existente && existente.id === 'balsa') { balsa = existente; this.grid[r][c] = null; this.soldiers.splice(this.soldiers.indexOf(balsa), 1); existente = null; }
    if (def.apilable && existente && existente.id === id) {
      existente.stack = (existente.stack || 1) + 1;
      existente.model.setStack && existente.model.setStack(existente.stack);
      existente.popT = 0; this.vfx.dust(_v.set(c, 0, r), 8, 1); this.sfx('colocar', c, { pitch: 1.2 });
      return existente;
    }
    const model = buildModelOpt(id);
    model.root.position.set(c, 0, r);
    model.root.rotation.y = SOLDIER_YAW;
    const shadow = blobShadow(0.75); shadow.position.set(c, 0.025, r);
    this.world.add(model.root, shadow);
    model.root.updateMatrixWorld(true);
    model.play('place');
    const s = { id, def, model, shadow, mats: collectMaterials(model.root), c, r, x: c, hp: def.vida, flash: 0, alive: true, t: 0,
      timer: 0.5, burst: 0, burstT: 0, bite: 0, beh: COMPORTAMIENTOS[def.tipo], bloquea: !NO_BLOQUEA.has(def.tipo) };
    this.grid[r][c] = s; this.soldiers.push(s);
    if (balsa) { s.balsa = balsa; s.hp += balsa.hp * 0.5; }
    s.beh.alColocar && s.beh.alColocar(this, s);
    this.vfx.dust(_v.set(c, 0, r), 10, 1.2);
    this.sfx('colocar', c);
    // pop de escala
    s.popT = 0;
    return s;
  }

  _ponerBlindaje(s, def) {
    const model = buildModelOpt('blindaje');
    model.root.position.set(s.c, 0, s.r); model.root.rotation.y = SOLDIER_YAW;
    this.world.add(model.root); model.play('place');
    s.blindaje = { hp: def.vida, max: def.vida, model, mats: collectMaterials(model.root), etapa: 0 };
    this.vfx.dust(_v.set(s.c, 0, s.r), 10, 1.2); this.sfx('impacto_metal', s.c, { pitch: 0.7 });
  }
  _danarBlindaje(s, dmg) {
    const b = s.blindaje; b.hp -= dmg;
    const k = b.hp / b.max, et = k < 0.34 ? 2 : k < 0.67 ? 1 : 0;
    if (et !== b.etapa) { b.etapa = et; b.model.setDamageStage && b.model.setDamageStage(et); }
    setFlash(b.mats, 0.5); setTimeout(() => setFlash(b.mats, 0), 60);
    if (b.hp <= 0) { this.world.remove(b.model.root); disposeMats(b.model.root); s.blindaje = null; this.vfx.dust(_v.set(s.c, 0.3, s.r), 12, 1.2); this.sfx('casco_cae', s.c); }
  }

  _activarSuper(s, propagar = true) {
    const sp = SUPERS[s.def.tipo];
    if (!sp) return;
    if (propagar) {
      const e = this.energia.find((e) => e.c === s.c && e.r === s.r);
      if (e) for (const o of this.energia) if (o !== e && o.color === e.color) { const t = this.grid[o.r][o.c]; if (t && SUPERS[t.def.tipo] && !(t.superT > 0)) this.later(0.25, () => { this._haz(new THREE.Vector3(s.x, 0.3, s.r), new THREE.Vector3(t.x, 0.3, t.r), e.mesh.material.color.getHex(), 0.04); this._activarSuper(t, false); this.sfx('ev_energia', t.x); }); }
    }
    s.superT = sp.dur; s.superSp = sp;
    sp.inicio(this, s);
    this.vfx.sparkle(_v.set(s.x, 0.6, s.r), 0x7dff5a, 16);
    this.vfx.ring(_v.set(s.x, 0, s.r), 1.2, 0x7dff5a);
    this.sfx('racion_recoge', s.x, { pitch: 0.7 });
    this.sfx('colocar', s.x, { pitch: 1.3 });
    s.popT = 0;
  }

  _removeSoldier(s, shovel = false) {
    if (!s.alive) return;
    s.alive = false;
    this.grid[s.r][s.c] = null;
    this.soldiers.splice(this.soldiers.indexOf(s), 1);
    this.vfx.dust(_v.set(s.x, 0, s.r), shovel ? 8 : 14, 1.3);
    if (!shovel) this.vfx.sparkle(_v.set(s.x, 0.5, s.r), 0xffffff, 8);
    this.world.remove(s.model.root, s.shadow); disposeMats(s.model.root);
    if (s.blindaje) { this.world.remove(s.blindaje.model.root); s.blindaje = null; }
    if (s.balsa) { this.world.remove(s.balsa.model.root, s.balsa.shadow); disposeMats(s.balsa.model.root); s.balsa = null; }
    if (s.hielo) { this.world.remove(s.hielo); s.hielo = null; this.vfx.ice(_v.set(s.x, 0.5, s.r), 0.6); }
  }

  _laneHasTarget(r, x, aa = false, alcance = 99) {
    for (const z of this.zombies) if (z.r === r && !z.dying && (!z.volando || (aa && !z.bajoTierra)) && z.x > x - 0.3 && z.x < Math.min(ENTRADA_X - 0.35, x + alcance)) return true;
    return false;
  }
  _laneHasTargetBehind(r, x) {
    for (const z of this.zombies) if (z.r === r && !z.dying && !z.volando && z.x < x - 0.2 && z.x > -1) return true;
    return false;
  }
  _firstZombieAhead(r, x) {
    let best = null;
    for (const z of this.zombies) if (z.r === r && !z.dying && !z.volando && z.x > x - 0.3 && z.x < ENTRADA_X - 0.35 && (!best || z.x < best.x)) best = z;
    return best;
  }

  _updateSoldier(s, dt) {
    s.t += dt;
    s.model.update(dt, this.time);
    if (s.blindaje) s.blindaje.model.update(dt, this.time);
    // Etapas de daño visibles (muros, escudos...): según la vida restante; sólo empeoran (curar no "desrompe" el modelo).
    if (s.model.setDamageStage) {
      if (s.hpMax === undefined) s.hpMax = Math.max(s.hp, s.def.vida || 1);
      const k = s.hp / s.hpMax, et = k < 0.34 ? 2 : k < 0.67 ? 1 : 0;
      if (et > (s.etapa || 0)) { s.etapa = et; s.model.setDamageStage(et); }
    }
    // Los de vida útil limitada (cadete) se quedan dormidos un par de segundos antes de retirarse.
    if (s.def.vidaUtil && s.t > s.def.vidaUtil - 2.5 && s.t <= s.def.vidaUtil) { if (!s.durmiendo) { s.durmiendo = true; s.model.play('sleep'); } return; }
    if (s.def.vidaUtil && s.t > s.def.vidaUtil) { this.vfx.sparkle(_v.set(s.x, 0.5, s.r), 0xffffff, 6); this._removeSoldier(s, true); return; }
    if (s.popT !== undefined) {
      s.popT += dt; const k = Math.min(1, s.popT / 0.35);
      const sq = Math.sin(k * Math.PI) * 0.18 * (1 - k);
      s.model.root.scale.set(1 + sq, 1 - sq * 1.2 + (1 - Math.min(1, k * 3)) * -0.6 + 0, 1 + sq);
      if (k >= 1) { s.model.root.scale.set(1, 1, 1); delete s.popT; }
    }
    if (s.flash > 0) { s.flash = Math.max(0, s.flash - dt * 5); setFlash(s.mats, s.flash * 0.55); }
    if (s.aturdidoT > 0) {
      s.aturdidoT -= dt; if (Math.random() < 0.15) this.vfx.sparkle(_v.set(s.x, 1.1, s.r), 0xffe070, 1);
      if (s.aturdidoT <= 0) setTint(s.mats, 0xffffff, 0);
      return;
    }
    if (s.congeladoT > 0) {
      s.congeladoT -= dt * (this._hayCalor(s) ? 25 : 1);
      if (s.hielo) s.hielo.position.x = s.x;
      if (s.congeladoT <= 0) this._descongelar(s);
      return;
    }
    if (s.frio > 0 && this._hayCalor(s)) { s.frio = 0; setTint(s.mats, 0xffffff, 0); this.vfx.sparkle(_v.set(s.x, 0.6, s.r), 0xffa040, 4); }
    if (this.marea) {
      const agua = this._esAgua(s.x);
      if (s.balsa) s.balsa.model.update(dt, this.time);
      s.inactivo = agua ? (!s.balsa && !s.def.agua) : s.def.agua === 'solo';
      const antes = s.sumergido; s.sumergido = s.inactivo && agua;
      if (s.sumergido !== antes) { if (this.state === 'playing') this.sfx('chapuzon', s.x, { volume: 0.7, pitch: s.sumergido ? 0.85 : 1.1 }); this.vfx.ring(_v.set(s.x, 0.06, s.r), 0.7, 0xffffff); this.vfx.ice && this.vfx.dust(_v.set(s.x, 0.1, s.r), 6, 0.8); }
      const bob = agua ? Math.sin(this.time * 2.2 + s.c * 1.7 + s.r) * 0.035 : 0;
      const y = s.sumergido ? -0.5 : (s.balsa ? 0.1 : 0) + bob;
      s.model.root.position.y += (y - s.model.root.position.y) * Math.min(1, dt * 5);
      s.shadow.visible = !agua;
      if (s.balsa) { s.balsa.model.root.position.y = s.model.root.position.y - 0.1; s.balsa.shadow.visible = !agua; }
      if (s.inactivo) return;
    }
    if (s.superT > 0) {
      s.superT -= dt;
      setTint(s.mats, 0x8dff6a, 0.35 + Math.sin(this.time * 18) * 0.15);
      if (s.superSp.tick) s.superSp.tick(this, s, dt);
      if (Math.random() < 0.3) this.vfx.sparkle(_v.set(s.x + R(-0.3, 0.3), R(0.2, 0.9), s.r), 0x9dff7a, 1);
      if (s.superT <= 0) setTint(s.mats, 0xffffff, 0);
      if (s.def.tipo === 'tirador' || s.def.tipo === 'cuerpo') return;
    }
    s.beh.actualizar(this, s, dt);
  }

  _fire(s, opt = {}) {
    const d = s.def.disparo;
    s.model.root.updateMatrixWorld(true);
    s.model.muzzle.getWorldPosition(_v);
    const start = _v.clone();
    if (d.tipo === 'bala') {
      const bala = (fila, zDest, dir, x0, y0, extra = {}) => {
        const m = buildBullet(); m.position.set(x0, y0, start.z); this.world.add(m);
        if (d.perfora) m.scale.set(1.6, 0.8, 0.8);
        if (dir < 0) m.rotation.y = Math.PI;
        this.projectiles.push({ kind: 'bala', mesh: m, r: fila, x: x0, y: y0, z: start.z, zDest, dir, x0, vy: 0, speed: d.velocidad || 8, dmg: d.danio, life: 0,
          aa: !!d.antiaereo, perfora: !!d.perfora, hits: d.perfora ? new Set() : null, alcance: d.alcance, empuje: d.empuje || 0, fuego: !!d.fuego, ralentiza: d.ralentiza || 0, congela: d.congela || 0, aturde: d.aturde || 0, ...extra });
        if (d.aleatorio) {
          const pr = this.projectiles[this.projectiles.length - 1], k = Math.floor(Math.random() * 3);
          if (k === 0) { pr.fuego = true; pr.dmg *= 2; } else if (k === 1) pr.ralentiza = 4; else pr.empuje = 0.8;
          const col = [0xff6a20, 0x80dcff, 0xb070ff][k];
          m.traverse((o) => o.material && o.material.color && o.material.color.set(col).multiplyScalar(2));
        }
        if (d.color) m.traverse((o) => o.material && o.material.color && o.material.color.set(d.color).multiplyScalar(1.6));
        if (d.fuego) m.traverse((o) => o.material && o.material.color && o.material.color.setRGB(3, 1.2, 0.3));
      };
      if (!opt.soloAtras) {
        const pila = s.stack || 1;
        for (let k = 0; k < pila; k++) for (const dr of d.filas || [0]) {
          const fila = s.r + dr; if (fila < 0 || fila >= GRID.rows) continue;
          if (k === 0) bala(fila, start.z + dr, 1, start.x, start.y);
          else this.later(k * 0.07, () => s.alive && bala(fila, start.z + dr, 1, start.x, start.y + k * 0.12));
        }
      }
      if (d.atras && (opt.soloAtras || this._laneHasTargetBehind(s.r, s.x))) for (let k = 0; k < d.atras; k++) this.later(k * 0.15, () => s.alive && bala(s.r, s.r, -1, s.x - 0.35, start.y));
      this.vfx.muzzle(start, 1, s.id === 'ametrallador' ? 0.85 : 1);
      s.model.root.updateMatrixWorld(true);
      if (Math.random() < 0.8) this.vfx.casing(start.clone().add(_v2.set(-0.2, 0, 0)));
      this.sfxSoldado(s, 'pistola', { volume: 0.8, pitch: R(0.95, 1.05) });
    } else if (d.tipo === 'cohete_hielo') {
      const m = buildIceRocket(); m.position.copy(start); this.world.add(m);
      this.projectiles.push({ kind: 'hielo', mesh: m, r: s.r, x: start.x, y: start.y, z: start.z, vy: 0, speed: 6, dmg: d.danio, def: d, life: 0 });
      this.vfx.muzzle(start, 1, 1.2);
      this.vfx.frostPuff(start);
      this.sfxSoldado(s, 'hielo', { volume: 0.8 });
    } else if (d.tipo === 'bumeran') {
      const m = buildBoomerang(); m.position.copy(start); this.world.add(m);
      this.projectiles.push({ kind: 'bumeran', mesh: m, r: s.r, x: start.x, y: start.y, z: start.z, home: start.x, dir: 1, speed: 4.5, dmg: d.danio, max: d.objetivos, hits: new Set(), owner: s, life: 0 });
      this.sfxSoldado(s, 'pala', { pitch: 1.6, volume: 0.5 });
    } else if (d.tipo === 'obus') {
      const tgt = opt.target || this._firstZombieAhead(s.r, s.x);
      if (!tgt) return;
      const pegote = d.variante === 'pegote' && (opt.forcePegote || Math.random() < d.probPegote);
      const m = pegote ? buildGlob() : buildShell(); m.position.copy(start); this.world.add(m);
      if (d.variante === 'pegote' && !pegote) m.scale.setScalar(0.7);
      const dist = Math.max(1, tgt.x - start.x);
      this.projectiles.push({ kind: 'obus', mesh: m, r: tgt.r, tz: tgt.r, sx: start.x, sy: start.y, sz: start.z, target: tgt, tx: tgt.x, k: 0, dur: 0.7 + dist * 0.09, height: 2.2 + dist * 0.18, dmg: pegote ? d.danioPegote : d.danio, stun: pegote ? d.aturde : 0, small: d.variante === 'pegote', splash: d.salpicadura || 0, big: !!d.salpicadura, charco: d.charco || 0, empuje: d.empuje || 0, ralentiza: d.ralentiza || 0, fuego: !!d.fuego, life: 0 });
      if (d.variante === 'brea') m.traverse((o) => o.material && o.material.color && o.material.color.set(0x2a2018));
      if (d.salpicadura) m.scale.setScalar(1.6);
      this.vfx.muzzle(start, 0.3, 1.4);
      this.vfx.dust(_v2.set(s.x + 0.2, 0, s.r), 5, 0.8);
      this.sfxSoldado(s, 'mortero_salida');
      if (this.audio.sonidoSoldado?.(s.id)?.silbido !== false) this.later(0.25, () => this.sfx('mortero_silbido', s.x, { volume: 0.4 }));
    }
  }

  // ---------------- Proyectiles ----------------
  _hitTestLane(r, x, aa = false) {
    let best = null;
    for (const z of this.zombies) {
      if (z.r !== r || z.dying || z.x > ENTRADA_X - 0.2 || (z.volando && (!aa || z.bajoTierra))) continue;
      if (Math.abs(z.x - x) < 0.28 && (!best || z.x < best.x)) best = z;
    }
    return best;
  }

  _updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i]; p.life += dt;
      let dead = false;
      if (p.kind === 'bala' || p.kind === 'hielo') {
        const dir = p.dir || 1;
        p.x += p.speed * dt * dir;
        if (p.alcance && Math.abs(p.x - p.x0) > p.alcance + 0.4) { this.world.remove(p.mesh); this.projectiles.splice(i, 1); continue; }
        if (p.kind === 'bala' && !p.fuego && dir > 0) for (const f of this._fogatas) if (f.r === p.r && Math.abs(f.x - p.x) < 0.25) {
          p.fuego = true; p.dmg *= 2; p.mesh.scale.multiplyScalar(1.5); p.mesh.traverse((o) => o.material && o.material.color && o.material.color.setRGB(3, 1.2, 0.3));
          this.vfx.fire(_v.set(p.x, p.y, p.z));
        }
        if (p.fuego && Math.random() < 0.7) this.vfx.fire(_v.set(p.x - 0.1 * dir, p.y, p.z));
        const tb = this.tumbas.find((t) => t.r === p.r && Math.abs(t.x - p.x) < 0.25 && (dir > 0 ? p.x0 < t.x : p.x0 > t.x));
        if (tb && !p.perfora) { this._danarTumba(tb, p.dmg); this.vfx.impact(_v.set(p.x, p.y, p.z), 0x8a7a6a, true); this.world.remove(p.mesh); this.projectiles.splice(i, 1); continue; }
        if (p.x < -1.5) { this.world.remove(p.mesh); this.projectiles.splice(i, 1); continue; }
        if (p.zDest !== undefined && p.z !== p.zDest) { const dz = p.zDest - p.z; p.z += Math.sign(dz) * Math.min(Math.abs(dz), dt * 3.5); }
        p.mesh.position.set(p.x, p.y, p.z);
        if (p.perfora) {
          for (const z of this.zombies) {
            if (z.dying || z.r !== p.r || p.hits.has(z) || (z.volando && (!p.aa || z.bajoTierra)) || z.x > ENTRADA_X - 0.2 || Math.abs(z.x - p.x) > 0.3) continue;
            p.hits.add(z); this._damageZombie(z, p.dmg, 'bala'); this.vfx.impact(_v.set(z.x - 0.1, z.volando ? 1.6 : p.y, z.r), 0x9bd25a, z.armor > 0);
          }
          if (p.x > 11.5) { this.world.remove(p.mesh); this.projectiles.splice(i, 1); }
          continue;
        }
        if (p.kind === 'hielo') {
          p.mesh.userData.flame.scale.set(1, R(0.7, 1.3), 1);
          if (Math.random() < 0.7) this.vfx.trail(_v.set(p.x - 0.25, p.y, p.z), 0xe6f8ff, 0.1);
        }
        const z = this._hitTestLane(p.r, p.x, p.aa);
        if (z) {
          dead = true;
          const hp = _v.set(z.x - 0.15, p.y, p.z);
          if (p.kind === 'hielo') {
            this._damageZombie(z, p.dmg, 'hielo');
            this.vfx.ice(hp, p.def.radio);
            this.sfx('congelar', z.x);
            for (const o of this.zombies) {
              if (o.dying) continue;
              const dx = o.x - z.x, dz = o.r - z.r;
              if (dx * dx + dz * dz <= p.def.radio * p.def.radio) { o.slowT = p.def.ralentizar; if (o !== z) this._damageZombie(o, p.def.salpicadura, 'hielo'); }
            }
          } else {
            const metal = z.armor > 0 && z.def.armaduraTipo === 'metal';
            this._damageZombie(z, p.dmg, p.fuego ? 'fuego' : 'bala');
            if (p.empuje && !z.def.grande && !z.dying) { z.empuje = p.empuje; z.eating = null; }
            if (p.ralentiza && !z.dying) z.slowT = Math.max(z.slowT, p.ralentiza);
            if (p.aturde && !z.dying) { this._stunZombie(z, p.aturde); this.vfx.sparkle(hp, 0xffe040, 5); }
            if (p.congela && !z.dying) { z.frio = (z.frio || 0) + 1; if (z.frio >= p.congela) { z.frio = 0; this._freezeZombie(z, 3); this.vfx.ice(hp, 0.4); this.sfx('congelar', z.x); } }
            this.vfx.impact(hp, 0x9bd25a, metal);
            if (p.fuego) { this.vfx.explosion(hp, 0.25); z.slowT = 0; z.frozenT = 0; }
          }
        } else if (p.x > 11.5) dead = true;
      } else if (p.kind === 'obus') {
        if (p.target && !p.target.dying) p.tx = p.target.x;
        p.k += dt / p.dur;
        const k = Math.min(1, p.k);
        const x = p.sx + (p.tx - p.sx) * k;
        const y = p.sy + (0.55 - p.sy) * k + Math.sin(k * Math.PI) * p.height;
        p.mesh.position.set(x, y, p.sz + (p.tz - p.sz) * k);
        const dy = Math.cos(k * Math.PI) * p.height * Math.PI + (0.55 - p.sy);
        p.mesh.rotation.z = Math.atan2(dy, (p.tx - p.sx) || 1);
        if (Math.random() < 0.5) this.vfx.trail(p.mesh.position, 0xd0d0d0, 0.08);
        if (k >= 1) {
          dead = true;
          const tz = p.target && !p.target.dying && Math.abs(p.target.x - x) < 0.6 ? p.target : this._hitTestLane(p.r, x);
          if (tz) { this._damageZombie(tz, p.dmg, 'obus'); if (p.stun) this._stunZombie(tz, p.stun); if (p.empuje && !tz.def.grande) tz.empuje = p.empuje; }
          if (p.charco) this._crearCharco(x, p.tz, p.charco);
          if (p.splash) for (const o of [...this.zombies]) if (o !== tz && !o.dying && !o.volando && Math.abs(o.r - p.sz) <= 1 && Math.abs(o.x - x) < 1.1) { this._damageZombie(o, p.splash, p.fuego ? 'fuego' : 'obus'); if (p.ralentiza) o.slowT = Math.max(o.slowT, p.ralentiza); }
          if (tz && p.ralentiza) tz.slowT = Math.max(tz.slowT, p.ralentiza);
          if (p.ralentiza) this.vfx.ice(_v.set(x, 0.3, p.tz), 0.9);
          if (p.fuego) for (let q = 0; q < 6; q++) this.vfx.fire(_v.set(x + R(-0.4, 0.4), 0.3, p.tz + R(-0.3, 0.3)));
          p.sz = p.tz;
          if (p.stun) { this.vfx.impact(_v.set(x, 0.8, p.sz), 0xffd040, false); this.vfx.impact(_v.set(x, 0.8, p.sz), 0xffe880, false); this.sfx('impacto', x, { pitch: 0.7 }); }
          else { this.vfx.explosion(_v.set(x, 0.35, p.sz), p.small ? 0.35 : p.big ? 1.0 : 0.55); this.sfx('explosion', x, { volume: p.small ? 0.35 : p.big ? 0.9 : 0.55 }); }
        }
      }
      else if (p.kind === 'libre') {
        p.x += p.vx * dt; p.z += p.vz * dt; p.mesh.position.set(p.x, p.y, p.z);
        const z = this.zombies.find((z) => !z.dying && !z.volando && Math.abs(z.x - p.x) < 0.3 && Math.abs(z.r - p.z) < 0.35 && z.x < ENTRADA_X - 0.2);
        if (z) { this._damageZombie(z, p.dmg, 'bala'); this.vfx.impact(_v.set(p.x, p.y, p.z), 0xffe070, z.armor > 0); dead = true; }
        else if (p.x < -1.5 || p.x > 11 || p.z < -0.8 || p.z > 4.8) dead = true;
      }
      else if (p.kind === 'plasma') {
        const z = p.target;
        if (!z || z.dying) dead = true;
        else {
          _v.set(z.x, 0.7, z.r); const d = _v.clone().sub(p.mesh.position); const L = d.length();
          p.mesh.position.addScaledVector(d.normalize(), Math.min(L, dt * 7)); p.mesh.scale.setScalar(1 + Math.sin(p.life * 30) * 0.15);
          if (Math.random() < 0.6) this.vfx.sparkle(p.mesh.position, 0xb08dff, 1);
          if (L < 0.2) { dead = true; this._damageZombie(z, p.dmg, 'plasma'); this._stunZombie(z, p.aturde); this.vfx.explosion(_v, 0.6); this.vfx.ring(_v.set(z.x, 0, z.r), 1, 0xb08dff); this.sfx('explosion', z.x, { pitch: 1.6 }); }
        }
      }
      else if (p.kind === 'bumeran') {
        p.x += p.speed * p.dir * dt;
        p.mesh.position.set(p.x, p.y + Math.sin(p.life * 3) * 0.05, p.z);
        p.mesh.rotation.y += dt * 22;
        for (const z of this.zombies) {
          if (z.dying || z.bajoTierra || z.r !== p.r || z.x > ENTRADA_X - 0.2 || p.hits.has(z) || p.hits.size >= p.max) continue;
          if (Math.abs(z.x - p.x) < 0.3) { p.hits.add(z); this._damageZombie(z, p.dmg, 'bala'); this.vfx.impact(_v.set(z.x - 0.1, p.y, p.z), 0x9bd25a, z.armor > 0); }
        }
        if (p.dir > 0 && p.x > ENTRADA_X + 0.2) { p.dir = -1; p.hits = new Set(); }
        if (p.dir < 0 && p.x <= p.home) dead = true;
      }
      if (dead) { this.world.remove(p.mesh); this.projectiles.splice(i, 1); }
    }
  }

  // ---------------- Zombis ----------------
  _spawnZombie(id, r = Math.floor(Math.random() * GRID.rows), x = ENTRADA_X + R(0, 0.6)) {
    const def = ZOMBIS[id];
    const model = buildModelOpt(id);
    model.root.position.set(x, 0, r);
    model.root.rotation.y = ZOMBIE_YAW;
    model.play('walk');
    const shadow = blobShadow(0.8);
    this.world.add(model.root, shadow);
    const z = { id, def, model, shadow, mats: collectMaterials(model.root), r, x, dir: -1, hp: def.vida, armor: def.armadura, armorStage: 0,
      slowT: 0, flash: 0, dying: false, eating: null, biteT: 0, armLost: false, groanT: R(3, 12), speedJitter: R(0.9, 1.1) * this.kVel, dieT: 0 };
    z.comp = ZCOMP[def.tipo] || null;
    z.comp && z.comp.alAparecer && z.comp.alAparecer(this, z);
    if (this.brillantesPendientes > 0 && this.wave.idx > 0 && Math.random() < 0.18) { this.brillantesPendientes--; z.brillante = true; }
    this.zombies.push(z);
    return z;
  }

  _damageZombie(z, dmg, src) {
    if (z.dying) return;
    dmg /= this.kVida; // dificultad: equivale a escalar la vida y la armadura sin tocar los umbrales de daño
    if (z.jefeSeg) { this._danarJefe(dmg, z.r); return; }
    z.flash = 1;
    z.model.play('hurt');
    if (z.comp && z.comp.esquivar && z.comp.esquivar(this, z, src)) return;
    if (z.burbuja > 0) { z.burbuja -= dmg; this.vfx.sparkle(_v.set(z.x, 0.8, z.r), 0x7ff0ff, 3); if (z.burbuja <= 0) { z.burbuja = 0; z.burbujaMesh && z.model.root.remove(z.burbujaMesh); this.sfx('z_burbuja_pop', z.x); } return; }
    const saltaEscudo = z.def.armaduraTipo === 'escudo' && (src === 'obus' || src === 'explosion');
    if (z.armor > 0 && !saltaEscudo) {
      if (z.def.armaduraTipo === 'hielo' && (src === 'fuego' || src === 'golpe')) { dmg *= 3; this.vfx.ice(_v.set(z.x, 0.6, z.r), 0.3); }
      z.armor -= dmg;
      if (z.def.armaduraTipo === 'metal') this.sfx('impacto_metal', z.x, { volume: 0.5, pitch: R(0.9, 1.15) });
      const k = z.armor / z.def.armadura;
      const stage = k <= 0 ? 3 : k < 0.34 ? 2 : k < 0.67 ? 1 : 0;
      if (stage !== z.armorStage && stage < 3) { z.armorStage = stage; z.model.setArmorStage && z.model.setArmorStage(stage); }
      if (z.armor <= 0) {
        const spill = -z.armor; z.armor = 0; z.armorStage = 3;
        this._detach(z, 'armor', new THREE.Vector3(R(0.5, 1.5), R(2.5, 3.5), R(-0.3, 0.6)));
        if (z.def.armaduraTipo !== 'globo') this.sfx('casco_cae', z.x);
        z.comp && z.comp.alPerderArmadura && z.comp.alPerderArmadura(this, z);
        if (spill > 0) { z.hp -= spill; }
      }
    } else {
      z.hp -= dmg;
      if (src !== 'hielo' || dmg > 10) this.sfx('impacto', z.x, { volume: 0.4, pitch: R(0.9, 1.2) });
    }
    if (!z.armLost && z.hp < z.def.vida * 0.5) {
      z.armLost = true;
      this._detach(z, 'arm', new THREE.Vector3(R(0.3, 1.2), R(1.5, 2.5), R(0, 0.8)));
      this.sfx('brazo_cae', z.x, { volume: 0.7 });
    }
    if (z.hp <= 0) this._killZombie(z);
  }

  _freezeZombie(z, t) { if (z.dying) return; z.frozenT = Math.max(z.frozenT || 0, t); z.flash = 1; }
  _stunZombie(z, t) { if (z.dying) return; z.stunT = Math.max(z.stunT || 0, t); }
  /** Explosión de área: radioX en casillas, radioFilas filas arriba/abajo. */
  _explosion(x, r, dmg, radioX, radioFilas, escala = 1) {
    for (const z of [...this.zombies]) {
      if (z.dying || Math.abs(z.r - r) > radioFilas || Math.abs(z.x - x) > radioX) continue;
      const total = z.hp + (z.def.armaduraTipo === 'escudo' ? 0 : z.armor);
      if (dmg >= total) { this._carbonize(z); continue; }
      this._damageZombie(z, dmg, 'explosion');
    }
    for (let dr = -radioFilas; dr <= radioFilas; dr++) if (r + dr >= 0 && r + dr < GRID.rows) this.vfx.explosion(_v.set(x, 0.3, r + dr), dr === 0 ? escala : escala * 0.7);
    this.vfx.shake = Math.max(this.vfx.shake, 0.25 * escala);
    this.sfx('explosion', x, { volume: 1 });
  }
  /** Muerte por explosión: queda chamuscado y se deshace en ceniza. */
  _carbonize(z) {
    if (z.dying) return;
    if (z.jefeSeg) { this._danarJefe(1800 / this.kVida, z.r); return; }
    z.dying = true; z.eating = null; z.carbon = true; z.dieT = 0; z.dieDur = 1.2;
    setTint(z.mats, 0x2a2420, 1);
    this.lastDeath = { x: z.x, r: z.r };
    this._soltarAdrenalina(z);
  }

  /** Rayo eléctrico en zigzag entre dos puntos (efecto breve). */
  _rayo(a, b) {
    const pts = [a.clone()];
    for (let i = 1; i < 7; i++) { const k = i / 7; pts.push(new THREE.Vector3(a.x + (b.x - a.x) * k + R(-0.1, 0.1), a.y + (b.y - a.y) * k + R(-0.18, 0.18), a.z + (b.z - a.z) * k + R(-0.1, 0.1))); }
    pts.push(b.clone());
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: new THREE.Color(0xbfe8ff).multiplyScalar(4), toneMapped: false, transparent: true }));
    this.world.add(line);
    this.vfx.sparkle(b, 0xbfe8ff, 6);
    let t = 0; const fade = () => { t += 1; line.material.opacity = 1 - t / 8; if (t < 8) requestAnimationFrame(fade); else { this.world.remove(line); geo.dispose(); line.material.dispose(); } };
    requestAnimationFrame(fade);
  }
  /** Haz recto (láser / rayo solar) que se desvanece. */
  _haz(a, b, color, grosor = 0.05) {
    const len = a.distanceTo(b);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(grosor, grosor, len, 8, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.8), toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    this.world.add(m);
    let t = 0; const fade = () => { t++; m.material.opacity = 1 - t / 10; m.scale.x = m.scale.z = 1 + t * 0.15; if (t < 10) requestAnimationFrame(fade); else { this.world.remove(m); m.geometry.dispose(); m.material.dispose(); } };
    requestAnimationFrame(fade);
  }
  /** Bala que viaja en 2D (vx, vz) — para el Comando Estrella. */
  _balaLibre(s, dx, dz, dmg) {
    s.model.muzzle.getWorldPosition(_v);
    const m = buildBullet(); m.position.copy(_v); m.rotation.y = -Math.atan2(dz, dx); this.world.add(m);
    m.traverse((o) => o.material && o.material.color && o.material.color.setRGB(3, 2.6, 0.6));
    this.projectiles.push({ kind: 'libre', mesh: m, x: _v.x, y: _v.y, z: s.r, vx: dx * 6, vz: dz * 6, dmg, life: 0 });
  }
  _bolaPlasma(s, desde, z) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xb08dff).multiplyScalar(3), toneMapped: false }));
    m.position.copy(desde); this.world.add(m);
    this.projectiles.push({ kind: 'plasma', mesh: m, target: z, dmg: s.def.plasma.danio, aturde: s.def.plasma.aturde, life: 0 });
    this.sfxSoldado(s, 'hielo', { pitch: 0.5, volume: 0.9 });
  }
  _crearCharco(x, r, dur) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({ color: 0x1a1410, transparent: true, opacity: 0.85, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.03, r); m.scale.set(1.3, 0.9, 1); m.renderOrder = 2;
    const brillo = new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), new THREE.MeshBasicMaterial({ color: 0x5a4a3a, transparent: true, opacity: 0.8, depthWrite: false }));
    brillo.position.set(0.1, 0.1, 0.001); m.add(brillo);
    this.world.add(m);
    this.charcos.push({ x, r, t: dur, m });
  }

  /** El perro se traga al zombi entero. */
  _tragar(z, s) {
    if (z.dying) return;
    if (z.jefeSeg) { this._danarJefe(900 / this.kVida, z.r); return; }
    z.dying = true; z.eating = null; z.tragado = s; z.dieT = 0; z.dieDur = 0.35;
    this.vfx.dust(_v.set(z.x, 0.4, z.r), 8, 0.8);
    this._soltarAdrenalina(z);
  }

  _detach(z, part, vel) {
    const obj = z.model.detach && z.model.detach(part);
    if (!obj) return;
    this.world.attach(obj);
    obj.traverse((o) => { if (o.isMesh && !o.userData.isOutlineMesh) o.castShadow = true; });
    this.vfx.debris(obj, vel, { floor: 0.06 });
  }

  _killZombie(z, flatten = false) {
    if (z.dying) return;
    if (z.jefeSeg && !z.jefeFin) return;
    z.dying = true; z.eating = null;
    setTint(z.mats, 0xffffff, 0);
    if (flatten) {
      z.flatten = true; z.dieT = 0; z.dieDur = 1.0;
      this.vfx.dust(_v.set(z.x, 0, z.r), 10, 1);
    } else {
      this._detach(z, 'head', new THREE.Vector3(R(0.6, 1.4), R(2.5, 3.5), R(0, 0.7)));
      z.dieDur = (z.model.play('die') || 1.2) + 0.9; z.dieT = 0;
      const sm = this._sonZombi(z.id, 'muerte'); this.sfx(sm.nombre, z.x, { volume: 0.7, pitch: R(0.9, 1.1) * sm.pitch });
    }
    this.lastDeath = { x: z.x, r: z.r };
    this._soltarAdrenalina(z);
  }

  _soltarAdrenalina(z) {
    if (z.botin > 0) { const n = Math.ceil(z.botin / 25); z.botin = 0; for (let i = 0; i < n; i++) this.later(i * 0.1, () => this._spawnPickup('pop', new THREE.Vector3(Math.min(8.5, z.x), 0.6, z.r))); }
    if (!z.brillante) return;
    z.brillante = false;
    this._spawnPickup('pop', new THREE.Vector3(Math.min(8.5, z.x), 0.6, z.r), null, 'adrenalina');
    for (let i = 1; i < (z.yeti || 1); i++) this.later(0.2 * i, () => this._spawnPickup('pop', new THREE.Vector3(Math.min(8.5, z.x), 0.6, z.r), null, 'adrenalina'));
  }

  _updateZombie(z, dt) {
    if (z.jefeFin) return false;
    const slow = (z.slowT > 0 ? 0.5 : 1) * (z.enCharco ? 0.4 : 1) * (this.musica === 'rock' ? 1.3 : this.musica === 'balada' ? 0.7 : 1);
    if (z.slowT > 0) { z.slowT -= dt; setTint(z.mats, 0x7fd0ff, z.dying ? 0 : 0.7); if (z.slowT <= 0) setTint(z.mats, 0xffffff, 0); }
    if (z.flash > 0) { z.flash = Math.max(0, z.flash - dt * 6); setFlash(z.mats, z.flash * 0.5); }
    if (z.dying) {
      z.dieT += dt;
      if (z.voladoT !== undefined) {
        z.voladoT += dt; z.x += dt * (3 + z.voladoT * 6);
        z.model.root.position.set(z.x, (z.altura || 1) + z.voladoT * 2.5, z.r); z.model.root.rotation.z += dt * 8;
        if (z.voladoT > 1.5) z.model.root.visible = false;
        z.shadow.visible = false;
      } else if (z.tragado) {
        const k = Math.min(1, z.dieT / z.dieDur);
        z.x += (z.tragado.x + 0.3 - z.x) * Math.min(1, dt * 12);
        z.model.root.position.x = z.x; z.model.root.scale.setScalar(Math.max(0.01, 1 - k));
      } else if (z.carbon) {
        if (z.dieT > 0.6 && !z.dust) { z.dust = true; this.vfx.dust(_v.set(z.x, 0.3, z.r), 14, 1); z.model.root.visible = false; }
      } else if (z.flatten) {
        const k = Math.min(1, z.dieT / 0.12);
        z.model.root.scale.set(1 + k * 0.5, Math.max(0.08, 1 - k * 0.92), 1 + k * 0.3);
      } else z.model.update(dt, this.time);
 if (z.dieT > z.dieDur - 0.5 && z.voladoT === undefined) z.model.root.position.y = -((z.dieT - (z.dieDur - 0.5)) / 0.5) * 0.4;
      z.shadow.position.set(z.x, 0.025, z.r);
      if (z.dieT >= z.dieDur) { this.world.remove(z.model.root, z.shadow); disposeMats(z.model.root); return false; }
      return true;
    }
    if (z.frozenT > 0 || z.stunT > 0) {
      if (z.frozenT > 0) { z.frozenT -= dt; setTint(z.mats, 0x9fe8ff, 0.9); if (z.frozenT <= 0) { z.slowT = Math.max(z.slowT, 4); this.vfx.ice(_v.set(z.x, 0.6, z.r), 0.4); } }
      if (z.stunT > 0) { z.stunT -= dt; setTint(z.mats, 0xffe060, 0.55); if (z.stunT <= 0 && !(z.slowT > 0)) setTint(z.mats, 0xffffff, 0); }
      z.model.root.position.x = z.x; z.shadow.position.set(z.x, 0.025, z.r);
      return true;
    }
    if (z.brillante && !(z.slowT > 0)) setTint(z.mats, 0x6dff4a, 0.35 + Math.sin(this.time * 6) * 0.2);
    z.model.update(dt * slow, this.time);
    if (z.arco) {
      const a = z.arco; a.t += dt / a.dur; const k = Math.min(1, a.t);
      z.x = a.x0 + (a.x1 - a.x0) * k; z.model.root.position.set(z.x, Math.sin(k * Math.PI) * a.h, z.r);
      z.model.root.rotation.z = a.giro ? k * Math.PI * 2 : 0;
      z.shadow.position.set(z.x, 0.025, z.r);
      if (k >= 1) { z.arco = null; z.model.root.position.y = 0; z.model.root.rotation.z = 0; this.vfx.dust(_v.set(z.x, 0, z.r), 8, 0.9); }
      return true;
    }
    if (z.empuje > 0) { const d = Math.min(z.empuje, dt * 4); z.empuje -= d; z.x = Math.min(ENTRADA_X, z.x - z.dir * d); }
    if (z.cambiando) {
      z.cambioT += dt / 0.8; const k = Math.min(1, z.cambioT);
      z.model.root.position.z = z.zDesde + (z.r - z.zDesde) * k; z.shadow.position.z = z.model.root.position.z;
      if (k >= 1) { z.cambiando = false; z.model.root.position.z = z.r; }
    }
    z.enCharco = this.charcos.some((c) => c.r === z.r && Math.abs(c.x - z.x) < 0.5) && !z.volando && z.def.velocidad > 0;
    if (z.surgir > 0) { z.surgir -= dt; z.model.root.position.y = -Math.max(0, z.surgir); z.model.root.position.x = z.x; z.shadow.position.set(z.x, 0.025, z.r); return true; }
    const comp = z.comp;
    comp && comp.actualizar && comp.actualizar(this, z, dt);
    if (comp && comp.mover && comp.mover(this, z, dt * slow)) {
      z.model.root.position.x = z.x; z.shadow.position.set(z.x, 0.025, z.r);
      if (z.x < LIMITE_DERROTA && this.state === 'playing') this._lose(z);
      return true;
    }
    // ¿hay un soldado delante?
    let target = null;
    if (!z.volando) for (const s of this.soldiers) if (s.bloquea && !s.sumergido && s.r === z.r && (z.dir < 0 ? s.x < z.x && z.x - s.x < 0.48 : s.x > z.x && s.x - z.x < 0.48)) { target = s; break; }
    if (target && comp && comp.alEncontrar && comp.alEncontrar(this, z, target)) target = null;
    if (target) {
      if (z.eating !== target) { z.eating = target; z.model.play('eat'); z.biteT = 0.2; }
      const mord = z.def.mordisco * this.kMordida * slow * (this.musica === 'metal' ? 1.6 : 1) * dt * (comp && comp.mordisco ? comp.mordisco(z) : 1);
      if (target.blindaje) this._danarBlindaje(target, mord); else target.hp -= mord;
      z.biteT -= dt * slow;
      if (z.biteT <= 0) {
        z.biteT = 0.5;
        target.flash = 0.8; target.model.play('hurt');
        target.beh.alMorder && target.beh.alMorder(this, target, z);
        const sb = this._sonZombi(z.id, 'mordisco'); this.sfx(sb.nombre, z.x, { volume: 0.6, pitch: R(0.9, 1.1) * sb.pitch });
        this.vfx.eatBits(_v.set(target.x + 0.25, 0.55, target.r));
      }
      if (target.hp <= 0) { target.beh.alMorir && target.beh.alMorir(this, target, z); this._removeSoldier(target); z.eating = null; z.model.play('walk'); }
    } else {
      if (z.eating) { z.eating = null; z.model.play('walk'); }
      z.x += z.dir * z.def.velocidad * z.speedJitter * slow * dt * (comp && comp.velocidad ? comp.velocidad(z) : 1);
    }
    if (z.dir > 0 && z.x > 10.3) { this.world.remove(z.model.root, z.shadow); disposeMats(z.model.root); return false; }
    z.model.root.position.x = z.x;
    if (this.marea) {
      z.enAgua = this._esAgua(z.x);
      if (!z.volando && !z.arco) {
        const yy = z.enAgua ? -0.3 : 0; z.model.root.position.y += (yy - z.model.root.position.y) * Math.min(1, dt * 4);
        if (z.enAgua && Math.random() < dt * 1.2) this.vfx.ring(_v.set(z.x - 0.15, 0.07, z.r), 0.45, 0xffffff);
      }
      z.shadow.visible = !z.enAgua;
    }
    z.shadow.position.set(z.x, 0.025, z.cambiando ? z.model.root.position.z : z.r);
    z.groanT -= dt;
    if (z.groanT <= 0) { z.groanT = R(7, 16); const sv = this._sonZombi(z.id, 'voz'); this.sfx(sv.nombre, z.x, { volume: 0.35, pitch: R(0.85, 1.15) * sv.pitch }); }
    // defensa final
    if (z.x < LIMITE_TANQUE && (!z.volando || z.bajo)) {
      const tk = this.tanks[z.r];
      if (tk && tk.state === 'idle') { tk.state = 'drive'; tk.model.play('drive'); this.sfx('minitanque', tk.x); }
    }
    if (z.x < LIMITE_DERROTA && this.state === 'playing') this._lose(z);
    return true;
  }

  // ---------------- Mini-tanques ----------------
  _spawnTank(r) {
    const model = buildModelOpt('minitanque');
    model.root.position.set(-0.95, 0, r);
    model.play('idle');
    const shadow = blobShadow(0.8);
    shadow.position.set(-0.95, 0.025, r);
    this.world.add(model.root, shadow);
    this.tanks[r] = { r, x: -0.95, model, shadow, state: 'idle', v: 0 };
  }
  _updateTanks(dt) {
    for (const tk of this.tanks) {
      if (!tk) continue;
      tk.model.update(dt, this.time);
      if (tk.state !== 'drive') continue;
      tk.v = Math.min(4.2, tk.v + dt * 9);
      tk.x += tk.v * dt;
      tk.model.root.position.x = tk.x; tk.shadow.position.x = tk.x;
      if (Math.random() < 0.6) this.vfx.dust(_v.set(tk.x - 0.35, 0, tk.r), 1, 0.7);
      for (const z of this.zombies) if (!z.dying && (!z.volando || z.bajo) && z.r === tk.r && Math.abs(z.x - tk.x) < 0.45) { this._killZombie(z, true); this.vfx.shake = Math.max(this.vfx.shake, 0.06); }
      if (tk.x > 11.5) { this.world.remove(tk.model.root, tk.shadow); this.tanks[tk.r] = null; }
    }
  }

  // ---------------- Raciones ----------------
  _spawnPickup(mode, pos, owner, kind = 'racion', valor = ECONOMIA.valorRacion) {
    const model = kind === 'adrenalina' ? buildSyringe() : buildModelOpt('racion');
    const p = { model, kind, state: mode, t: 0, life: kind === 'adrenalina' ? 14 : ECONOMIA.vidaRacionSuelo, value: valor };
    if (valor < ECONOMIA.valorRacion) model.root.scale.setScalar(0.72);
    if (mode === 'fall') {
      const x = R(0.5, 7.5), z = R(0.2, 4.2);
      model.root.position.set(x, 7, z); p.groundY = 0.32; model.play('fall');
      p.shadow = blobShadow(0.5); p.shadow.position.set(x, 0.025, z); this.world.add(p.shadow);
    } else {
      p.from = pos.clone();
      const tx = pos.x + R(-0.25, 0.45), tz = pos.z + R(0.15, 0.4);
      p.to = new THREE.Vector3(tx, 0.32, tz);
      model.root.position.copy(pos); model.play('idle');
      this.sfx('racion_aparece', pos.x);
      p.shadow = blobShadow(0.5); p.shadow.position.set(tx, 0.025, tz); this.world.add(p.shadow);
    }
    this.world.add(model.root);
    this.pickups.push(p);
  }
  _collect(p) {
    p.state = 'collect'; p.t = 0;
    p.model.play('collect');
    p.from = p.model.root.position.clone();
    if (p.shadow) { this.world.remove(p.shadow); p.shadow = null; }
    this.sfx('racion_recoge', p.from.x);
    this.vfx.sparkle(p.from, 0xffe070, 12);
  }
  _updatePickups(dt) {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i]; p.t += dt;
      const root = p.model.root;
      p.model.update(dt, this.time);
      if (p.state === 'fall') {
        root.position.y -= dt * 1.15;
        if (root.position.y <= p.groundY) { root.position.y = p.groundY; p.state = 'ground'; p.t = 0; p.model.play('idle'); this.vfx.dust(root.position, 4, 0.6); }
      } else if (p.state === 'pop') {
        const k = Math.min(1, p.t / 0.75);
        root.position.lerpVectors(p.from, p.to, k);
        root.position.y = THREE.MathUtils.lerp(p.from.y, p.to.y, k) + Math.sin(k * Math.PI) * 0.9;
        if (k >= 1) { p.state = 'ground'; p.t = 0; }
      } else if (p.state === 'ground') {
        p.life -= dt;
        root.visible = p.life > 2.5 || Math.floor(p.life * 8) % 2 === 0;
        if (p.life <= 0) { this.world.remove(root); if (p.shadow) this.world.remove(p.shadow); this.pickups.splice(i, 1); continue; }
      } else if (p.state === 'robada') {
        const z = p.ladron;
        if (!z || z.dying) { p.state = 'ground'; p.life = 6; continue; }
        _v.set(z.x, 1.3, z.r); root.position.lerp(_v, Math.min(1, dt * 4)); root.scale.multiplyScalar(1 - dt * 1.5);
        if (root.position.distanceTo(_v) < 0.15) { z.botin = (z.botin || 0) + p.value; this.world.remove(root); if (p.shadow) this.world.remove(p.shadow); this.pickups.splice(i, 1); this.sfx('racion_aparece', z.x, { pitch: 0.6 }); }
      } else if (p.state === 'collect') {
        root.visible = true;
        const k = Math.min(1, p.t / 0.55);
        const target = p.kind === 'adrenalina' ? this.hud.adrenalineTargetWorld(this.camera, 4) : this.hud.rationTargetWorld(this.camera, 4);
        const e = ease(k);
        root.position.lerpVectors(p.from, target, e);
        root.position.y += Math.sin(k * Math.PI) * 0.6;
        root.scale.setScalar((p.value < ECONOMIA.valorRacion ? 0.72 : 1) * (1 - e * 0.55));
        if (k >= 1) {
          if (p.kind === 'adrenalina') this.adrenalina = Math.min(3, this.adrenalina + 1);
          else { this.raciones += p.value; this.hud.pulseRations(); }
          this.world.remove(root); this.pickups.splice(i, 1);
        }
      }
    }
  }

  // ---------------- Oleadas ----------------
  _updateWaves(dt) {
    const w = this.wave;
    if (w.spawnedAll) {
      // pendientes = zombis de la última oleada que todavía no salieron (salen escalonados):
      // sin esto, matar al primero antes de que aparezca el segundo daba la victoria antes de tiempo.
      if (w.pendientes === 0 && this.zombies.length === 0 && this.state === 'playing') this._win();
      return;
    }
    w.timer -= dt;
    // acelera la siguiente oleada si el campo quedó limpio, pero sin robarle al jugador el tiempo de armarse:
    // en las primeras 3 oleadas no se adelanta nada, y después como mucho se recorta la espera a 8 s.
    const vivos = this.zombies.filter((z) => !z.dying).length;
    if (w.idx >= 3 && vivos === 0 && w.timer > 8 && !w.announcing) w.timer = 8;
    if (w.timer <= 0 && !w.announcing) {
      const def = this.nivel.oleadas[w.idx];
      const masiva = !Array.isArray(def) && def.masiva;
      const tormenta = !Array.isArray(def) && def.tormenta;
      const lista = Array.isArray(def) ? def : def.zombis;
      const ultima = w.idx === w.total - 1;
      // agenda un spawn de la oleada y lo cuenta como pendiente hasta que se ejecuta
      const luego = (t, fn) => { w.pendientes++; this.later(t, () => { w.pendientes--; fn(); }); };
      const lanzar = () => {
        w.announcing = false;
        const nMasiva = this._masivaN || 0; // si arranca otra masiva antes de la vuelta, no se baja a batalla
        if (tormenta) {
          this.hud.banner('¡TORMENTA DE ARENA!', 'aviso abajo', 2); this.sfx('ev_tormenta', 8);
          for (let i = 0; i < 40; i++) this.later(i * 0.05, () => this.vfx.dust(_v.set(R(3, 10), R(0, 1.5), R(-0.5, 4.5)), 2, 1.6));
          lista.forEach((id, i) => luego(0.6 + i * 0.3, () => { const z = this._spawnZombie(id); if (!z.volando && !z.def.grande && z.def.velocidad > 0) z.arco = { x0: z.x, x1: R(4.5, 7), t: 0, dur: 1.1, h: 0.5, giro: true }; }));
        } else lista.forEach((id, i) => luego(i * (masiva ? 0.55 : 1.4), () => this._spawnZombie(id, undefined, ENTRADA_X + R(0, masiva ? 1.2 : 0.4))));
        if (masiva) this.tumbas.forEach((t, i) => luego(1 + i * 0.4, () => {
          if (!this.tumbas.includes(t)) return;
          const n = this._spawnZombie(Math.random() < 0.6 ? 'recluta' : 'casco', t.r, t.x - 0.1);
          n.surgir = 0.9; n.model.root.position.y = -0.9; this.vfx.dust(_v.set(t.x, 0, t.r), 12, 1.1); this.sfx('ev_tumba', t.x, { pitch: 0.9 + Math.random() * 0.2 });
        }));
        w.idx++;
        if (this.nivel.jefe && !this.jefe && w.idx === Math.ceil(w.total / 2)) this.later(3, () => this._spawnJefe());
        this.hud.setProgress(w.idx / w.total);
        if (w.idx >= w.total) w.spawnedAll = true;
        w.timer = this.nivel.intervalo + (masiva ? 8 : 0);
        if (masiva) this.later(lista.length * 0.55 + 6, () => {
          if (this.state !== 'playing' || (this._masivaN || 0) !== nMasiva) return;
          this._enMasiva = false; this._musica('batalla', { quantize: true, resume: true });
        });
      };
      if (w.idx === 0) { this.hud.banner('¡Ahí vienen los zombis!', 'aviso', 2.2); this.sfx('primera_oleada'); lanzar(); }
      else if (masiva) {
        w.announcing = true;
        this.hud.banner(ultima ? '¡ÚLTIMA OLEADA!' : '¡OLEADA MASIVA!', 'masiva', 3);
        this._masivaN = (this._masivaN || 0) + 1; this._enMasiva = true;
        this.sfx('oleada'); this._musica('oleada');
        this.later(3.2, lanzar);
      } else lanzar();
    }
  }

  // ---------------- Fin de partida ----------------
  _win() {
    this.state = 'won';
    this.selected = null; this._setGhost(null);
    this.audio.music(null); this.sfx('victoria', 4, { fin: true });
    this.hud.showEnd(true);
  }
  _lose(z) {
    this.state = 'lost';
    this.selected = null; this._setGhost(null);
    this.audio.music(null);
    this.later(0.4, () => this.sfx('derrota', 4, { fin: true }));
    this.camRig.focus(new THREE.Vector3(-1.6, 0.6, z.r), 1.6);
    this.later(1.2, () => this.hud.showEnd(false));
  }

  // ---------------- Bucle ----------------
  update(rawDt) {
    if (this.paused) return;
    const total = rawDt * this.speed;
    const n = Math.max(1, Math.ceil(total / (1 / 40)));
    for (let i = 0; i < n; i++) this._step(total / n);
    this.hud.update({ raciones: this.raciones, cooldowns: this.cooldowns, selected: this.selected, adrenalina: this.adrenalina });
  }

  _step(dt) {
    this.time += dt;
    for (let i = this.timers.length - 1; i >= 0; i--) { const t = this.timers[i]; t.t -= dt; if (t.t <= 0) { this.timers.splice(i, 1); t.fn(); } }
    if (this.state === 'playing') {
      for (const id in this.cooldowns) this.cooldowns[id] = Math.max(0, this.cooldowns[id] - dt);
      this.skyTimer -= dt;
      if (this.skyTimer <= 0) { this.skyTimer = R(ECONOMIA.caidaCielo.intervaloMin, ECONOMIA.caidaCielo.intervaloMax) * this.ritmoRaciones; this._spawnPickup('fall'); }
      this._updateWaves(dt);
    }
    this._fogatas = this.soldiers.filter((s) => s.def.tipo === 'fogata');
    if (this.marea) this._actualizarAgua(dt);
    if (this.jefe) this._updateJefe(dt);
    if (this.musicaOn && this.state === 'playing' && this.wave.idx > 0) { this.musicaT -= dt; if (this.musicaT <= 0) this._cambiarMusica(); }
    if (this.musicaOn && this.musica) { const k = 0.5 + 0.5 * Math.sin(this.time * (this.musica === 'balada' ? 2 : this.musica === 'metal' ? 14 : 8)); this.stage.rim.intensity = 0.8 + k * 1.4; }
    if (this.viento && this.state === 'playing' && this.wave.idx > 0) { this.vientoT -= dt; if (this.vientoT <= 0) { this.vientoT = R(16, 24); this._rafagaHelada(); } }
    for (const e of this.energia) e.mesh.material.opacity = 0.6 + Math.sin(this.time * 4 + e.c) * 0.25;
    for (let i = this.charcos.length - 1; i >= 0; i--) { const c = this.charcos[i]; c.t -= dt; if (c.t < 1) c.m.material.opacity = 0.85 * Math.max(0, c.t); if (c.t <= 0) { this.world.remove(c.m); c.m.geometry.dispose(); this.charcos.splice(i, 1); } }
    for (const t of this.tumbas) { t.model.update && t.model.update(dt, this.time); if (t.flash > 0) { t.flash = Math.max(0, t.flash - dt * 6); setFlash(t.mats, t.flash * 0.5); } }
    for (const s of [...this.soldiers]) this._updateSoldier(s, dt);
    this.zombies = this.zombies.filter((z) => this._updateZombie(z, dt));
    this._updateProjectiles(dt);
    this._updatePickups(dt);
    this._updateTanks(dt);
    this.vfx.update(dt);
    // cursor y fantasma
    const show = this.state === 'playing' && this.selected && this.hover;
    this.cursor.visible = !!show;
    if (show) {
      const { c, r } = this.hover;
      const ocupado = !!this.grid[r][c];
      const valido = this.selected === 'apuntar' ? true : this.selected === 'pala' || this.selected === 'adrenalina' ? ocupado : this._puedeColocar(this.selected, c, r);
      this.cursor.position.set(c, 0.035, r);
      this.cursor.material.color.set(valido ? (this.selected === 'pala' ? 0xff8a60 : this.selected === 'adrenalina' ? 0x7dff5a : 0xffffff) : 0xff4040);
      this.cursor.material.opacity = 0.65 + Math.sin(this.time * 8) * 0.25;
      if (this.ghost) { this.ghost.root.visible = valido; this.ghost.root.position.set(c, 0, r); this.ghost.update(dt, this.time); }
    } else if (this.ghost) this.ghost.root.visible = false;
    // flash de soldado señalado con la pala
    for (const s of this.soldiers) if (this.selected === 'pala' && this.hover && s.c === this.hover.c && s.r === this.hover.r) setFlash(s.mats, 0.25 + Math.sin(this.time * 10) * 0.1);
  }

  begin() { this.state = 'playing'; }

  dispose() {
    if (this.jefeBarra) { this.jefeBarra.remove(); this.jefeBarra = null; }
    this.scene.remove(this.world);
    this.world.traverse((o) => { if (o.isMesh && o.material && o.material.userData && o.material.userData.flash) o.material.dispose(); });
  }
}

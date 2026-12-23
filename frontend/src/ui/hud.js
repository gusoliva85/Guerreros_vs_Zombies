// Interfaz en DOM sobre el canvas: banco de tarjetas, raciones, pala, progreso, banners y pantallas.
import * as THREE from 'three';
import './hud.css';
import { SOLDADOS, ZOMBIS, MUNDOS, DIFICULTAD, ORDEN_DIFICULTAD } from '../game/config.js';

const PALA_SVG = `<svg viewBox="0 0 64 64"><g stroke="#1a1220" stroke-width="3.5" stroke-linejoin="round">
<rect x="29" y="6" width="7" height="32" rx="3" fill="#8a5a2a"/><rect x="22" y="3" width="21" height="8" rx="4" fill="#5d3a1a"/>
<path d="M18 36 h28 l-2 14 q-12 12 -24 0 z" fill="#9aa8b0"/><path d="M22 39 h20 l-1.5 9 q-8.5 7 -17 0 z" fill="#c8d4da" stroke="none"/>
<rect x="27" y="33" width="11" height="6" rx="2" fill="#5d6b2f"/></g></svg>`;
const JERINGA_SVG = `<svg viewBox="0 0 64 64"><g stroke="#1a1220" stroke-width="3.5" stroke-linejoin="round" transform="rotate(35 32 32)">
<rect x="27" y="4" width="10" height="5" rx="2" fill="#e8452c"/><rect x="30.5" y="9" width="3" height="8" fill="#cfd6da"/><rect x="22" y="16" width="20" height="5" rx="2" fill="#3a4419"/>
<rect x="25" y="21" width="14" height="28" rx="3" fill="#dff6ff"/><rect x="27.5" y="27" width="9" height="20" rx="2" fill="#6dff4a" stroke="none"/>
<path d="M27 49 h10 l-5 6 z" fill="#3a4419"/><line x1="32" y1="55" x2="32" y2="62" stroke-width="2.5"/></g></svg>`;
const BANDERA_SVG = `<svg viewBox="0 0 26 34"><g stroke="#1a1220" stroke-width="2.5" stroke-linejoin="round"><rect x="3" y="2" width="3" height="30" rx="1.5" fill="#6a4a2a"/><path d="M6 4 h16 l-4 6 l4 6 h-16 z" fill="#e8452c"/></g></svg>`;

export class HUD {
  constructor(root) {
    this.root = root;
    root.innerHTML = `
      <div id="banco"><div id="raciones" class="caja interactivo"><div class="icono"></div><div class="valor">50</div></div>
        <div id="tarjetas" class="caja interactivo"></div><div id="pala" class="caja interactivo" title="Pala: retirar soldado">${PALA_SVG}</div>
        <div id="adrenalina" class="caja interactivo" title="Inyección de Adrenalina: activa la súper habilidad de un soldado">${JERINGA_SVG}<div class="cuenta cartoon">0</div></div></div>
      <div id="tooltip"></div>
      <div id="esquina"><button class="btn-redondo" id="btn-vel" title="Velocidad">x1</button><button class="btn-redondo" id="btn-pausa" title="Pausa (Esc)">II</button></div>
      <div id="progreso"><div class="barra"><div class="lleno"></div></div><div class="cabeza"></div><div class="titulo cartoon"></div></div>
      <div id="banners"></div>
      <div id="pantallas"></div>`;
    this.el = (s) => root.querySelector(s);
    this.cards = {};
    this.prevReady = {};
    this._racionesShown = -1;
    this.onSelect = () => {};
    this.el('#pala').addEventListener('pointerdown', (e) => { e.stopPropagation(); this.onSelect('pala'); });
    this.el('#raciones').addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el('#adrenalina').addEventListener('pointerdown', (e) => { e.stopPropagation(); this.onSelect('adrenalina'); });
  }

  setThumbs(thumbs) {
    this.thumbs = thumbs;
    this.el('#raciones .icono').style.backgroundImage = `url(${thumbs.racion})`;
    this.el('#progreso .cabeza').style.backgroundImage = `url(${thumbs.cabeza})`;
  }

  _cardHtml(id, extra = '') {
    const d = SOLDADOS[id];
    return `<div class="tarjeta ${extra}" data-id="${id}"><div class="retrato" style="background-image:url(${this.thumbs[id]})"></div><div class="coste">${d.coste}</div><div class="recarga"></div></div>`;
  }
  _tip(el, id) {
    const d = SOLDADOS[id], tip = this.el('#tooltip');
    const mostrar = () => {
      tip.innerHTML = `<div class="rol">${d.rol} · ${d.coste} raciones</div><h3>${d.nombre}</h3><p>${d.desc}</p>`;
      // El HUD está escalado con CSS zoom: pasar de píxeles de pantalla a píxeles del HUD.
      const k = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1;
      const r = el.getBoundingClientRect(), W = window.innerWidth / k, H = window.innerHeight / k;
      const tw = tip.offsetWidth || 300, th = tip.offsetHeight || 140;
      let top = r.bottom / k + 12; if (top + th > H - 8) top = Math.max(8, r.top / k - th - 12);
      tip.style.left = Math.min(W - tw - 10, Math.max(10, r.left / k - 90)) + 'px'; tip.style.top = top + 'px'; tip.classList.add('on');
    };
    el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') mostrar(); });
    el.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') tip.classList.remove('on'); });
    el.addEventListener('pointerdown', (e) => {
      clearTimeout(this._tipT);
      // En táctil no hay "pasar el mouse": en la selección de tropas, tocar una tarjeta muestra su descripción un rato.
      if (e.pointerType === 'touch' && el.closest('#seleccion')) { mostrar(); this._tipFijo = performance.now(); this._tipT = setTimeout(() => tip.classList.remove('on'), 3200); }
      else tip.classList.remove('on');
    });
  }

  /** Mapa del mundo: nodos de nivel en un camino. onPick(idx) */
  showMapa(mundo, prog, { onPick, onBack, onPrev, onNext }) {
    const n = mundo.niveles.length;
    const pts = mundo.niveles.map((_, i) => { const k = i / (n - 1); return [6 + k * 88, 50 + Math.sin(k * Math.PI * 2.2) * 30]; });
    const sig = prog.siguiente(mundo.id);
    const nodos = mundo.niveles.map((lv, i) => {
      const id = `${mundo.id}-${i + 1}`, hecho = prog.completado(id), actual = i === sig, bloq = i > sig;
      const medalla = prog.medalla && prog.medalla(id) ? ' medalla' : '';
      const premio = lv.recompensa && this.thumbs[lv.recompensa] ? `<div class="premio" style="background-image:url(${this.thumbs[lv.recompensa]})"></div>` : '';
      return `<div class="nodo ${hecho ? 'hecho' : ''}${medalla} ${actual ? 'actual' : ''} ${bloq ? 'bloqueado' : ''}" data-i="${i}" style="left:${pts[i][0]}%;top:${pts[i][1]}%" title="Día ${i + 1}${lv.recompensa ? ' — recompensa: ' + SOLDADOS[lv.recompensa].nombre : ''}">${premio}<span class="num cartoon">${i + 1}</span></div>`;
    }).join('');
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0] * 11 + ' ' + p[1] * 4.4).join(' ');
    const s = this._screen('mapa', `
      <button class="btn-grande sec btn-volver" id="volver">◀ Menú</button>
      ${onPrev ? '<button class="btn-grande sec mundo-flecha izq" id="prev">◀</button>' : ''}${onNext ? '<button class="btn-grande sec mundo-flecha der" id="next">▶</button>' : ''}
      <div class="mapa-titulo cartoon">Mundo ${mundo.id}: ${mundo.nombre}</div><div class="mapa-sub">${mundo.subtitulo}${prog.dificultad ? ` · <span class="mapa-dif">${DIFICULTAD[prog.dificultad].icono} ${DIFICULTAD[prog.dificultad].nombre}</span>` : ''}</div>
      <div class="mapa-camino"><svg class="ruta" viewBox="0 0 1100 440" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="#1a1220" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${d}" fill="none" stroke="#e9d9a6" stroke-width="12" stroke-dasharray="2 26" stroke-linecap="round"/></svg>${nodos}</div>`, '');
    s.querySelectorAll('.nodo').forEach((el) => el.addEventListener('click', () => { const i = +el.dataset.i; if (i <= sig) { this.closeScreen('mapa'); onPick(i); } }));
    s.querySelector('#volver').addEventListener('click', () => { this.closeScreen('mapa'); onBack(); });
    if (onPrev) s.querySelector('#prev').addEventListener('click', () => { this.closeScreen('mapa'); onPrev(); });
    if (onNext) s.querySelector('#next').addEventListener('click', () => { this.closeScreen('mapa'); onNext(); });
  }

  /** Selección de tropas antes del nivel. onConfirm(listaIds) */
  showSeleccion({ disponibles, espacios, zombis, nombre, onConfirm, onBack }) {
    const elegidos = [];
    const s = this._screen('seleccion', `
      <button class="btn-grande sec btn-volver" id="volver">◀ Mapa</button>
      <div class="mapa-titulo cartoon" style="margin-bottom:14px">${nombre}</div>
      <div class="sel-cont"><div class="sel-panel"><h3>Elegí tus tropas (${espacios} lugares)</h3><div class="sel-slots"></div><div class="sel-grid-wrap"><div class="sel-grid"></div><div class="sel-mas">▼ hay más soldados ▼</div></div>
        <div class="sel-pie"><div class="sel-info"></div><button class="btn-grande" id="ir" disabled>¡AL FRENTE!</button></div></div>
      <div class="sel-panel sel-zombis"><h3>Enemigos detectados</h3><div class="lista">${zombis.map((z) => `<div class="zcard"><div style="background-image:url(${this.thumbs['z_' + z]})"></div>${ZOMBIS[z].nombre}</div>`).join('')}</div></div></div>`);
    const slots = s.querySelector('.sel-slots'), grid = s.querySelector('.sel-grid'), ir = s.querySelector('#ir');
    const wrap = s.querySelector('.sel-grid-wrap'), info = s.querySelector('.sel-info');
    const max = Math.min(espacios, disponibles.length);
    const ayuda = () => {
      const tactil = document.documentElement.classList.contains('movil');
      const n = elegidos.length;
      info.innerHTML = n === 0 ? `<span class="ayuda">${tactil ? 'Tocá un soldado para sumarlo a tu mazo.' : 'Pasá el mouse por un soldado para ver quién es; clic para sumarlo a tu mazo.'}</span>`
        : n < max ? `<span class="ayuda">Llevás ${n} de ${max}. Podés salir así, pero con más lugares llenos es más fácil.</span>`
        : `<span class="ayuda">¡Mazo completo! ${tactil ? 'Tocá' : 'Clic en'} un elegido para sacarlo.</span>`;
    };
    const describir = (id) => {
      const d = SOLDADOS[id]; info.innerHTML = `<div class="txt"><b>${d.nombre}</b> <span class="rol">${d.rol} · ${d.coste} raciones</span><br>${d.desc}</div>`;
      // la caja tiene tamaño fijo (si creciera, movería la pantalla bajo el mouse): si el texto no entra, se achica la letra
      const t = info.firstChild;
      for (let k = 0.95; k >= 0.7 && info.scrollHeight > info.clientHeight + 1; k -= 0.05) t.style.fontSize = `${k}em`;
    };
    // PC: ficha grande flotante al lado del soldado (position fixed, no ocupa lugar en el panel: nada se mueve bajo el mouse).
    // Táctil: la descripción va en la barra de abajo al tocar (describir).
    const ficha = document.createElement('div'); ficha.className = 'sel-ficha'; s.appendChild(ficha);
    const verFicha = (el) => {
      const d = SOLDADOS[el.dataset.id];
      ficha.innerHTML = `<div class="sf-cab"><div class="sf-retrato" style="background-image:url(${this.thumbs[el.dataset.id]})"></div>`
        + `<div><h3>${d.nombre}</h3><div class="rol">${d.rol}</div><div class="sf-coste">${d.coste} raciones</div></div></div><p>${d.desc}</p>`;
      // el HUD está escalado con CSS zoom: pasar de píxeles de pantalla a píxeles del HUD
      const k = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1;
      const r = el.getBoundingClientRect(), W = window.innerWidth / k, H = window.innerHeight / k;
      const fw = ficha.offsetWidth || 380, fh = ficha.offsetHeight || 200;
      let left = r.right / k + 14; if (left + fw > W - 8) left = r.left / k - fw - 14; // a la derecha; si no entra, a la izquierda
      const top = Math.min(H - fh - 8, Math.max(8, r.top / k - 10));
      ficha.style.left = Math.max(8, left) + 'px'; ficha.style.top = top + 'px'; ficha.classList.add('on');
    };
    const ocultarFicha = () => ficha.classList.remove('on');
    const conInfo = (el) => {
      el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') verFicha(el); });
      el.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') ocultarFicha(); });
    };
    // la grilla usa el ancho disponible (más columnas = menos filas que deslizar)
    const columnas = () => {
      const k = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1;
      const zw = s.querySelector('.sel-zombis').offsetWidth || 260;
      const libre = (window.innerWidth / k) * 0.96 - zw - 22 - 70;
      const cols = Math.max(5, Math.min(12, Math.floor((libre + 10) / 98), Math.max(espacios, Math.ceil(disponibles.length / 2))));
      grid.style.setProperty('--cols', cols);
    };
    const hayMas = () => wrap.classList.toggle('hay-mas', grid.scrollTop + grid.clientHeight < grid.scrollHeight - 6);
    grid.addEventListener('scroll', hayMas, { passive: true });
    const alCambiar = () => { if (!s.isConnected) return window.removeEventListener('resize', alCambiar); columnas(); hayMas(); };
    window.addEventListener('resize', alCambiar);
    const render = () => {
      ocultarFicha();
      slots.innerHTML = elegidos.map((id) => this._cardHtml(id)).join('') + '<div class="sel-slot"></div>'.repeat(Math.max(0, espacios - elegidos.length));
      grid.innerHTML = disponibles.map((id) => this._cardHtml(id, elegidos.includes(id) ? 'usada' : '')).join('');
      slots.querySelectorAll('.tarjeta').forEach((el) => { conInfo(el); el.addEventListener('click', () => { elegidos.splice(elegidos.indexOf(el.dataset.id), 1); this.onSfx && this.onSfx('tarjeta'); render(); ayuda(); }); });
      grid.querySelectorAll('.tarjeta').forEach((el) => { conInfo(el); el.addEventListener('click', () => {
        const id = el.dataset.id;
        if (elegidos.length < espacios && !elegidos.includes(id)) { elegidos.push(id); this.onSfx && this.onSfx('tarjeta'); render(); }
        if (document.documentElement.classList.contains('movil')) describir(id); // en táctil, tocar muestra quién es (abajo)
      }); });
      // se puede salir con menos soldados que lugares (al menos uno)
      ir.disabled = elegidos.length === 0;
      ir.textContent = elegidos.length && elegidos.length < max ? `¡AL FRENTE! (${elegidos.length}/${max})` : '¡AL FRENTE!';
      hayMas();
    };
    this.el('#tooltip').classList.remove('on');
    columnas(); render(); ayuda();
    requestAnimationFrame(hayMas);
    ir.addEventListener('click', () => { this.closeScreen('seleccion'); onConfirm([...elegidos]); });
    s.querySelector('#volver').addEventListener('click', () => { this.closeScreen('seleccion'); onBack(); });
  }

  /** Elegir la dificultad de la campaña (queda fija). onPick(id) · onBack opcional. */
  showDificultad({ onPick, onBack, titulo = 'ELEGÍ LA DIFICULTAD' }) {
    const s = this._screen('dificultad', `<div class="panel dif-panel"><h2 class="cartoon">${titulo}</h2>
      <p class="dif-sub">Queda fija para toda la campaña. Si un nivel se pone imposible, el cabo te va a ofrecer bajar un cambio.</p>
      <div class="dif-ops">${ORDEN_DIFICULTAD.map((k) => `<button class="dif-op dif-${k}" data-d="${k}"><span class="dif-ico">${DIFICULTAD[k].icono}</span>
        <span class="dif-nom cartoon">${DIFICULTAD[k].nombre}</span><span class="dif-desc">${DIFICULTAD[k].desc}</span></button>`).join('')}</div>
      ${onBack ? '<button class="btn-grande sec" id="dif-volver">Volver</button>' : ''}</div>`);
    s.querySelectorAll('.dif-op').forEach((b) => b.addEventListener('click', () => { this.onSfx && this.onSfx('boton'); this.closeScreen('dificultad'); onPick(b.dataset.d); }));
    if (onBack) s.querySelector('#dif-volver').addEventListener('click', () => { this.closeScreen('dificultad'); onBack(); });
  }

  /** Confirmación simple (sí / no). */
  confirmar({ titulo, texto, si = 'SÍ', no = 'NO', onSi, onNo }) {
    const s = this._screen('confirmar', `<div class="panel"><h2 class="cartoon">${titulo}</h2><p style="max-width:460px;margin:8px auto 18px">${texto}</p>
      <button class="btn-grande" id="cf-si">${si}</button><button class="btn-grande sec" id="cf-no">${no}</button></div>`);
    s.querySelector('#cf-si').addEventListener('click', () => { this.closeScreen('confirmar'); onSi && onSi(); });
    s.querySelector('#cf-no').addEventListener('click', () => { this.closeScreen('confirmar'); onNo && onNo(); });
  }

  showRecompensa(id, onOk) {
    const d = SOLDADOS[id];
    const s = this._screen('premio', `<div class="rayos"></div><div class="panel"><div class="premio-grande" style="background-image:url(${this.thumbs[id]})"></div>
      <h2 class="cartoon" style="color:#ffd34d">¡NUEVO RECLUTA!</h2><h3 style="font-family:var(--f-titulo);font-weight:400;font-size:34px;margin:0">${d.nombre}</h3>
      <div style="font-weight:800;color:#8a6a20;text-transform:uppercase;letter-spacing:.08em">${d.rol} · ${d.coste} raciones</div><p style="max-width:420px;margin:10px auto 18px">${d.desc}</p>
      <button class="btn-grande" id="ok">¡A SUS ÓRDENES!</button></div>`);
    s.querySelector('#ok').addEventListener('click', () => { this.closeScreen('premio'); onOk(); });
  }

  buildCards(ids) {
    const cont = this.el('#tarjetas'); cont.innerHTML = ''; this.cards = {};
    const tip = this.el('#tooltip');
    for (const id of ids) {
      const d = SOLDADOS[id];
      const c = document.createElement('div');
      c.className = 'tarjeta'; c.dataset.id = id;
      c.innerHTML = `<div class="retrato" style="background-image:url(${this.thumbs[id]})"></div><div class="coste">${d.coste}</div><div class="recarga"></div>`;
      c.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.onSelect(id); });
      this._tip(c, id);
      cont.appendChild(c);
      this.cards[id] = { el: c, cd: c.querySelector('.recarga'), def: d };
    }
  }

  showBank(v) { this.el('#banco').classList.toggle('visible', v); this.el('#esquina').classList.toggle('visible', v); this.el('#progreso').classList.toggle('visible', v); }

  update({ raciones, cooldowns, selected, adrenalina = 0 }) {
    if (adrenalina !== this._adr) {
      const a = this.el('#adrenalina'); a.querySelector('.cuenta').textContent = adrenalina;
      a.classList.toggle('vacia', adrenalina === 0);
      if (adrenalina > (this._adr ?? 0)) { a.classList.remove('pulso'); void a.offsetWidth; a.classList.add('pulso'); }
      this._adr = adrenalina;
    }
    this.el('#adrenalina').classList.toggle('sel', selected === 'adrenalina');
    if (raciones !== this._racionesShown) { this._racionesShown = raciones; this.el('#raciones .valor').textContent = raciones; }
    for (const id in this.cards) {
      const c = this.cards[id];
      const cd = cooldowns[id] || 0;
      const k = cd > 0 ? cd / c.def.recarga : 0;
      c.cd.style.transform = `scaleY(${k})`;
      const ready = cd <= 0;
      if (ready && this.prevReady[id] === false) { c.el.classList.remove('lista-anim'); void c.el.offsetWidth; c.el.classList.add('lista-anim'); }
      this.prevReady[id] = ready;
      c.el.classList.toggle('caro', raciones < c.def.coste);
      c.el.classList.toggle('sel', selected === id);
    }
    this.el('#pala').classList.toggle('sel', selected === 'pala');
  }

  pulseRations() { const r = this.el('#raciones'); r.classList.add('pulso'); clearTimeout(this._pt); this._pt = setTimeout(() => r.classList.remove('pulso'), 160); }
  flashRations() { const r = this.el('#raciones'); r.classList.remove('falta'); void r.offsetWidth; r.classList.add('falta'); clearTimeout(this._ft); this._ft = setTimeout(() => r.classList.remove('falta'), 400); }

  /** Punto 3D (a `dist` de la cámara) bajo el icono de raciones, para que la comida vuele hacia él. */
  rationTargetWorld(camera, dist = 4) {
    const r = this.el('#raciones .icono').getBoundingClientRect();
    const x = ((r.left + r.width / 2) / window.innerWidth) * 2 - 1;
    const y = -((r.top + r.height / 2) / window.innerHeight) * 2 + 1;
    const v = new THREE.Vector3(x, y, 0.5).unproject(camera).sub(camera.position).normalize();
    return camera.position.clone().addScaledVector(v, dist);
  }

  adrenalineTargetWorld(camera, dist = 4) {
    const r = this.el('#adrenalina').getBoundingClientRect();
    const v = new THREE.Vector3(((r.left + r.width / 2) / window.innerWidth) * 2 - 1, -((r.top + r.height / 2) / window.innerHeight) * 2 + 1, 0.5).unproject(camera).sub(camera.position).normalize();
    return camera.position.clone().addScaledVector(v, dist);
  }

  setProgress(k, flags = this._flags || []) {
    this.el('#progreso .lleno').style.width = (k * 100).toFixed(1) + '%';
    this.el('#progreso .cabeza').style.right = (k * 100).toFixed(1) + '%';
  }
  setFlags(fracs, titulo) {
    this._flags = fracs;
    const p = this.el('#progreso');
    p.querySelectorAll('.bandera').forEach((b) => b.remove());
    for (const f of fracs) { const b = document.createElement('div'); b.className = 'bandera'; b.innerHTML = BANDERA_SVG; b.style.left = (100 - f * 100) + '%'; p.appendChild(b); }
    this.el('#progreso .titulo').textContent = titulo;
  }

  banner(text, kind = '', dur = 1.6) {
    return new Promise((res) => {
      const b = document.createElement('div');
      b.className = `banner cartoon ${kind}`; b.textContent = text;
      this.el('#banners').appendChild(b);
      setTimeout(() => { b.classList.add('fuera'); setTimeout(() => { b.remove(); res(); }, 350); }, dur * 1000);
    });
  }

  _screen(id, html, cls = 'velo') {
    const s = document.createElement('div'); s.id = id; s.className = `pantalla ${cls}`; s.innerHTML = html;
    this.el('#pantallas').appendChild(s);
    return s;
  }
  // cierra la pantalla abierta con ese id (las que ya se están yendo quedan unos ms en el DOM con el mismo id:
  // no hay que confundirlas, si no un toque rápido deja una pantalla vieja abierta encima)
  closeScreen(id) { for (const s of this.root.querySelectorAll(`#${id}:not(.oculta)`)) { s.classList.add('oculta'); setTimeout(() => s.remove(), 500); } }

  showMenu(onPlay, onOpciones) {
    const s = this._screen('menu', `
      <div class="logo cartoon"><span class="l1">GUERREROS</span><br><span class="vs">vs</span><br><span class="l2">ZOMBIS</span><span class="sub">DEFENDÉ LA TRINCHERA</span></div>
      <button class="btn-grande" id="jugar">¡A LA BATALLA!</button>
      ${onOpciones ? '<button class="btn-grande sec" id="opciones">⚙ Opciones</button>' : ''}
      <div class="creditos">Clic en las tarjetas para elegir soldado · Clic en las raciones para recogerlas · Esc para pausa</div>`, '');
    s.querySelector('#jugar').addEventListener('click', () => { this.closeScreen('menu'); onPlay(); });
    if (onOpciones) s.querySelector('#opciones').addEventListener('click', () => { this.onSfx && this.onSfx('boton'); onOpciones(); });
  }

  showPause({ onResume, onRestart, onMenu, onOpciones }) {
    const s = this._screen('pausa', `<div class="panel"><h2 class="cartoon">PAUSA</h2><p>Los zombis esperan... masticando aire.</p>
      <div><button class="btn-grande" id="seguir">SEGUIR</button></div>
      <button class="btn-grande sec" id="reiniciar">Reiniciar</button><button class="btn-grande sec" id="opc">⚙ Opciones</button><button class="btn-grande sec" id="salir">Menú</button></div>`);
    s.querySelector('#seguir').addEventListener('click', onResume);
    s.querySelector('#reiniciar').addEventListener('click', onRestart);
    s.querySelector('#opc').addEventListener('click', () => { this.onSfx && this.onSfx('boton'); onOpciones(); });
    s.querySelector('#salir').addEventListener('click', onMenu);
  }

  /**
   * Opciones: calidad gráfica (se aplica al recargar), volumen de música/efectos y silencio (en vivo), tutorial.
   * calidad: { elegida, actual, forzada, degradada }  audio: { music, sfx, mute }
   */
  showOpciones({ calidad, audio, onCalidad, onAudio, onTutorial, dificultad = null, onNuevaCampana = null, enPartida = false, onBack }) {
    if (this.root.querySelector('#opciones-p:not(.oculta)')) return;
    const NOMBRES = { auto: 'Auto', alta: 'Alta (PC)', celular: 'Celular', minima: 'Mínima' };
    const inicial = calidad.forzada || calidad.elegida, alArrancar = calidad.forzada || (calidad.arranque ?? calidad.elegida);
    const bloq = calidad.forzada ? ' disabled' : '';
    const nota = () => {
      if (calidad.forzada) return `🔒 Forzado por el enlace (?calidad=): <b>${NOMBRES[calidad.forzada]}</b>. Sacalo de la dirección para elegir.`;
      if (calidad.degradada) return `⚠ Tu equipo se trabó: ahora corre en <b>Mínima</b> por seguridad.`;
      return `Ahora: <b>${NOMBRES[calidad.actual]}</b>${alArrancar === 'auto' ? ' (automática)' : ''}`;
    };
    const s = this._screen('opciones-p', `<div class="panel opciones"><h2 class="cartoon">OPCIONES</h2>
      <div class="op-cols">
        <div class="op-sec"><h3>Gráficos</h3>
          <div class="op-seg" role="radiogroup">${Object.keys(NOMBRES).map((k) => `<button data-v="${k}" role="radio" aria-checked="${k === inicial}" class="${k === inicial ? 'on' : ''}"${bloq}>${NOMBRES[k]}</button>`).join('')}</div>
          <div class="op-nota">${nota()}</div>
          <div class="op-reinicio" ${inicial === alArrancar ? 'hidden' : ''}><span>Se aplica al reiniciar.${enPartida ? '<br><small>(perdés esta partida)</small>' : ''}</span><button class="btn-chico" id="recargar">↻ Reiniciar ahora</button></div>
          <h3 class="op-h-tuto">Tutorial</h3>${onTutorial ? '<button class="btn-chico" id="tuto">🎖 Ver el tutorial</button>' : '<div class="op-nota">Se puede repetir desde el menú o en el Día 1 del Mundo 1.</div>'}
        </div>
        <div class="op-sec"><h3>Sonido</h3>
          <label>Música <input type="range" min="0" max="1" step="0.05" value="${audio.music}" id="op-vm"><span class="op-val" id="op-vm-v"></span></label>
          <label>Efectos <input type="range" min="0" max="1" step="0.05" value="${audio.sfx}" id="op-vs"><span class="op-val" id="op-vs-v"></span></label>
          <label class="op-mute"><span>Silenciar todo</span><button class="op-switch ${audio.mute ? 'on' : ''}" id="op-mute" role="switch" aria-checked="${!!audio.mute}"><i></i></button></label>
          <h3 class="op-h-tuto">Dificultad</h3><div class="op-nota">${dificultad ? `${DIFICULTAD[dificultad].icono} <b>${DIFICULTAD[dificultad].nombre}</b> — fija para esta campaña.` : 'Se elige al empezar la campaña.'}</div>
          ${onNuevaCampana ? '<button class="btn-chico op-nueva" id="op-nueva">↺ Campaña nueva</button>' : ''}
        </div>
      </div>
      <button class="btn-grande" id="op-listo">LISTO</button></div>`);
    const $ = (q) => s.querySelector(q);
    const pct = () => { $('#op-vm-v').textContent = Math.round($('#op-vm').value * 100) + '%'; $('#op-vs-v').textContent = Math.round($('#op-vs').value * 100) + '%'; };
    const mute = () => $('#op-mute').classList.contains('on');
    const enviar = () => { pct(); s.querySelector('.op-cols').classList.toggle('mudo', mute()); onAudio({ music: +$('#op-vm').value, sfx: +$('#op-vs').value, mute: mute() }); };
    pct(); s.querySelector('.op-cols').classList.toggle('mudo', !!audio.mute);
    $('#op-vm').addEventListener('input', enviar); $('#op-vs').addEventListener('input', enviar);
    $('#op-mute').addEventListener('click', () => { const b = $('#op-mute'); b.classList.toggle('on'); b.setAttribute('aria-checked', mute()); enviar(); this.onSfx && this.onSfx('boton'); });
    s.querySelectorAll('.op-seg button').forEach((b) => b.addEventListener('click', () => {
      if (calidad.forzada) return;
      s.querySelectorAll('.op-seg button').forEach((x) => x.classList.toggle('on', x === b));
      calidad.elegida = b.dataset.v; onCalidad(b.dataset.v);
      $('.op-reinicio').hidden = b.dataset.v === alArrancar;
      this.onSfx && this.onSfx('tarjeta');
    }));
    $('#recargar').addEventListener('click', () => location.reload());
    if (onNuevaCampana) $('#op-nueva').addEventListener('click', () => { this.onSfx && this.onSfx('boton'); this.closeScreen('opciones-p'); onNuevaCampana(); });
    if (onTutorial) $('#tuto').addEventListener('click', () => { this.closeScreen('opciones-p'); onTutorial(); });
    $('#op-listo').addEventListener('click', () => { this.onSfx && this.onSfx('boton'); this.closeScreen('opciones-p'); onBack && onBack(); });
  }

  /** Aviso corto abajo al centro (no bloquea). */
  aviso(html, dur = 5) {
    const a = document.createElement('div'); a.className = 'aviso-chico'; a.innerHTML = html;
    this.el('#banners').appendChild(a);
    setTimeout(() => { a.classList.add('fuera'); setTimeout(() => a.remove(), 450); }, dur * 1000);
  }

  showEnd(win) {
    // tras 2 derrotas seguidas en Normal/Difícil: main.js decide si ofrece bajar la dificultad
    const bajar = !win && this.alPerder ? this.alPerder() : null;
    const s = this._screen('fin', win
      ? `<div class="panel"><div class="medalla">★</div><h2 class="cartoon">¡VICTORIA!</h2><p>La trinchera resiste. El Cabo Cucharón invita la cena.</p>
         <button class="btn-grande" id="otra">CONTINUAR</button><button class="btn-grande sec" id="menu-b">Menú</button></div>`
      : `<div class="panel"><h2 class="cartoon" style="color:#ff6a4a">¡SE COMIERON<br>TUS RACIONES!</h2><p>Los zombis entraron al búnker... y vaciaron la despensa.</p>
         ${bajar ? `<div class="bajar-cambio"><p>Dos veces seguidas, soldado... ¿<b>bajamos un cambio</b>? Nadie se entera, palabra de cabo.</p>
         <button class="btn-chico" id="bajar">${DIFICULTAD[bajar].icono} Seguir en ${DIFICULTAD[bajar].nombre}</button></div>` : ''}
         <button class="btn-grande" id="otra">REINTENTAR</button><button class="btn-grande sec" id="menu-b">Menú</button></div>`);
    s.querySelector('#otra').addEventListener('click', () => this.onEnd && this.onEnd('retry'));
    if (bajar) s.querySelector('#bajar').addEventListener('click', () => this.onEnd && this.onEnd('bajar', bajar));
    s.querySelector('#menu-b').addEventListener('click', () => this.onEnd && this.onEnd('menu'));
  }
}

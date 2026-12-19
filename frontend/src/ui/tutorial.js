// Tutorial del primer nivel: el Sargento Ráfaga explica lo básico con globitos de diálogo.
// No bloquea el juego: el globo deja pasar los toques (salvo sus botones) y los pasos de acción
// avanzan solos cuando el jugador hace lo pedido. Mientras dura, la primera oleada espera.

const PASOS = [
  { txt: '¡Recluta! Soy el <b>Sargento Ráfaga</b>. Te explico rápido, que los zombis no esperan... bueno, sí esperan, pero babean.' },
  { txt: 'Estas son las <b>raciones</b>: la plata de la trinchera. Sin raciones no hay soldados. Ni milanesas.', foco: '#raciones' },
  { txt: 'Las raciones las hace el <b>Cocinero</b>. Tocá su tarjeta y después una casilla del pasto, bien atrás.', foco: '.tarjeta[data-id="cocinero"]', carta: 'cocinero',
    listo: (g) => g.soldiers.some((s) => s.id === 'cocinero'), accion: 'Elegí la tarjeta y tocá el pasto' },
  { txt: '¡Eso! Cuando cocine, <b>tocá las raciones</b> que aparecen para juntarlas. También caen del cielo, gentileza de la casa.',
    listo: (g, t) => g.raciones > t.racionesAntes, accion: 'Tocá una ración', paciencia: 18 },
  { txt: 'Ahora un <b>Soldado Gatillo</b>: tocá su tarjeta y ponelo en cualquier fila. Dispara hacia la derecha sin hacer preguntas.', foco: '.tarjeta[data-id="pistolero"]', carta: 'pistolero',
    listo: (g) => g.soldiers.some((s) => s.id === 'pistolero'), accion: 'Ponelo en una fila' },
  { txt: 'Los zombis vienen <b>por la derecha</b>. Si uno llega al borde izquierdo, se come todas las raciones. Y eso no se perdona.', suelta: true, lado: true },
  { txt: 'Más adelante: los <b>sacos de arena</b> los frenan mientras tus tiradores trabajan, y al final de cada mundo viene un <b>jefe</b> enorme. Traé pañuelos.', fin: true },
];

export class Tutorial {
  /** root: contenedor del HUD (escalado); retrato: URL de la cara del sargento; onFin(completo) al terminar o saltar. */
  constructor(root, retrato, onFin) {
    this.root = root; this.onFin = onFin;
    const el = document.createElement('div'); el.id = 'tutorial';
    el.innerHTML = `<div class="tu-globo"><div class="tu-cara" style="background-image:url(${retrato})"></div>
      <div class="tu-cuerpo"><div class="tu-nombre">Sgto. Ráfaga <span class="tu-num"></span></div><div class="tu-txt"></div>
      <div class="tu-pie"><span class="tu-accion"></span><button class="tu-saltar">Saltar tutorial</button><button class="tu-sig">Siguiente ▶</button></div></div></div>
      <div class="tu-flecha">▼</div><div class="tu-lado cartoon">¡POR ACÁ<br>VIENEN! ▶</div>`;
    root.insertBefore(el, root.querySelector('#pantallas'));
    this.el = el; this.globo = el.querySelector('.tu-globo'); this.flecha = el.querySelector('.tu-flecha');
    el.querySelector('.tu-sig').addEventListener('click', (e) => { e.stopPropagation(); this._siguiente(); });
    el.querySelector('.tu-saltar').addEventListener('click', (e) => { e.stopPropagation(); this.terminar(false); });
    for (const b of el.querySelectorAll('button')) b.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.i = -1; this.activo = true;
  }

  start(game) { this.game = game; this._ir(0); }

  _ir(i) {
    this._quitarFoco();
    // los pasos de una tarjeta que no está en el mazo se saltean
    while (i < PASOS.length && PASOS[i].carta && !this.game.cooldowns.hasOwnProperty(PASOS[i].carta)) i++;
    if (i >= PASOS.length) return this.terminar(true);
    this.i = i; this.t = 0;
    const p = PASOS[i];
    this.racionesAntes = this.game.raciones;
    this.el.querySelector('.tu-txt').innerHTML = p.txt;
    this.el.querySelector('.tu-num').textContent = `${i + 1}/${PASOS.length}`;
    this.el.querySelector('.tu-accion').textContent = p.accion ? '👉 ' + p.accion : '';
    const sig = this.el.querySelector('.tu-sig');
    sig.textContent = p.fin ? '¡A la orden!' : 'Siguiente ▶';
    sig.hidden = !!p.listo;
    this.el.querySelector('.tu-saltar').hidden = !!p.fin;
    this.el.classList.toggle('con-lado', !!p.lado);
    if (p.suelta) this.soltar = true;
    this.globo.classList.remove('entra'); void this.globo.offsetWidth; this.globo.classList.add('entra');
    if (p.foco) { this.focoEl = this.root.querySelector(p.foco); if (this.focoEl) this.focoEl.classList.add('tuto-foco'); }
    this._posFlecha(); this._posGlobo();
  }
  _siguiente() { if (this.activo) { this.game.hud.onSfx && this.game.hud.onSfx('boton'); this._ir(this.i + 1); } }
  /** En el celular el globo va arriba, entre el banco de tarjetas y los botones, para no tapar el pasto. */
  _posGlobo() {
    const g = this.globo;
    if (!document.documentElement.classList.contains('movil')) return;
    const k = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1;
    const banco = this.root.querySelector('#banco').getBoundingClientRect(), esq = this.root.querySelector('#esquina').getBoundingClientRect();
    const izq = banco.right / k + 12, ancho = esq.left / k - 12 - izq;
    const arriba = ancho >= 560;
    g.classList.toggle('arriba', arriba);
    g.style.left = arriba ? izq + 'px' : ''; g.style.width = arriba ? Math.min(760, ancho) + 'px' : '';
  }
  _quitarFoco() { if (this.focoEl) this.focoEl.classList.remove('tuto-foco'); this.focoEl = null; }
  _posFlecha() {
    const f = this.flecha;
    if (!this.focoEl) { f.style.display = 'none'; return; }
    const k = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1;
    const r = this.focoEl.getBoundingClientRect();
    f.style.display = 'block';
    f.style.left = (r.left + r.width / 2) / k + 'px';
    f.style.top = r.bottom / k + 4 + 'px';
  }

  /** Llamar en cada cuadro con el juego en curso. */
  update(dt) {
    const g = this.game; if (!this.activo || !g) return;
    if (g.state !== 'playing') { if (g.state === 'won' || g.state === 'lost') this.terminar(true); return; }
    this.el.classList.toggle('pausado', !!g.paused);
    if (g.paused) return;
    // la primera oleada espera a que el recluta entienda lo básico
    if (!this.soltar && g.wave.idx === 0) g.wave.timer = Math.max(g.wave.timer, 6);
    const p = PASOS[this.i]; this.t += dt;
    if (p.listo && p.listo(g, this)) this._ir(this.i + 1);
    else if (p.listo && this.t > (p.paciencia || 30)) this.el.querySelector('.tu-sig').hidden = false;
    this._posFlecha(); this._posGlobo();
  }

  terminar(completo) {
    if (!this.activo) return;
    this.activo = false; this._quitarFoco();
    this.el.classList.add('fuera');
    setTimeout(() => this.el.remove(), 400);
    this.onFin && this.onFin(completo);
  }
}

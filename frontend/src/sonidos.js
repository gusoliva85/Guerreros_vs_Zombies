// Página de prueba de sonidos (solo desarrollo: /sonidos.html, no está en las entradas de la compilación).
// Lee los registros en vivo, así los efectos y pistas nuevas aparecen solas.
// El orden de imports ya no importa: sfx_armas.js y music.js toman gunshot/snareHit de sfx_base.js (sin ciclo).
import { SFX, SONIDO_SOLDADO } from './audio/sfx.js';
import { SFX_ARMAS } from './audio/sfx_armas.js';
import { SFX_MUNDO } from './audio/sfx_mundo.js';
import { audio, MUSIC_TRACKS } from './audio/audio.js';
import { SOLDADOS } from './game/config.js';

const $ = (id) => document.getElementById(id);
const estado = (t) => { $('estado').textContent = t; };

function boton(padre, html, clase, alClic) {
  const b = document.createElement('button');
  b.innerHTML = html; b.className = clase;
  b.addEventListener('click', () => { audio.unlock(); alClic(b); });
  padre.appendChild(b);
  return b;
}

// Toca un efecto (una vez o en ráfaga) con el paneo elegido
function tocar(nombre, { pitch = 1, volume = 1 } = {}) {
  const pan = +$('vpan').value;
  const veces = $('rafaga').checked ? 4 : 1;
  for (let i = 0; i < veces; i++) setTimeout(() => audio.sfx(nombre, { pan, pitch: pitch * (0.95 + Math.random() * 0.1), volume }), i * 160);
  estado(`▶ ${nombre}${pitch !== 1 ? ` · tono ${pitch}` : ''}${volume !== 1 ? ` · vol ${volume}` : ''}`);
}

// ---------------- Armas por soldado ----------------
const soldados = $('soldados');
const conSonido = Object.keys(SOLDADOS).filter((id) => SONIDO_SOLDADO[id]);
const sinSonido = Object.keys(SONIDO_SOLDADO).filter((id) => !SOLDADOS[id]); // por si hay ids viejos
for (const id of [...conSonido, ...sinSonido]) {
  const e = SONIDO_SOLDADO[id];
  const nombre = SOLDADOS[id]?.nombre || id;
  const extra = [e.sfx, e.pitch && e.pitch !== 1 ? `tono ${e.pitch}` : '', e.volume != null ? `vol ${e.volume}` : ''].filter(Boolean).join(' · ');
  boton(soldados, `${nombre}<small>${extra}</small>`, 'sold', () => tocar(e.sfx, { pitch: e.pitch ?? 1, volume: e.volume ?? 0.8 }));
}

// ---------------- Todos los efectos, agrupados por archivo ----------------
const grupos = [
  ['Base (sfx.js)', '', (n) => !(n in SFX_ARMAS) && !(n in SFX_MUNDO)],
  ['Armas (sfx_armas.js)', 'armas', (n) => n in SFX_ARMAS],
  ['Mundo, zombis y jefes (sfx_mundo.js)', 'mundo', (n) => n in SFX_MUNDO],
];
for (const [titulo, clase, filtro] of grupos) {
  const nombres = Object.keys(SFX).filter(filtro);
  const h = document.createElement('h3'); h.textContent = `${titulo} · ${nombres.length}`;
  const g = document.createElement('div'); g.className = 'grilla';
  $('efectos').append(h, g);
  if (!nombres.length) { g.textContent = '(todavía ninguno)'; continue; }
  for (const n of nombres) boton(g, n, clase, () => tocar(n));
}

// ---------------- Música ----------------
let activo = null;
for (const t of MUSIC_TRACKS) {
  boton($('musica'), `♪ ${t}`, 'mus', (b) => {
    audio.music(t); activo?.classList.remove('activo'); b.classList.add('activo'); activo = b; estado(`♪ ${t}`);
  });
}
boton($('musica'), '■ Parar música', 'parar', () => { audio.music(null); activo?.classList.remove('activo'); activo = null; estado('música detenida'); });

// ---------------- Volúmenes ----------------
const volumenes = () => audio.setVolumes({ sfx: +$('vs').value, music: +$('vm').value });
$('vs').addEventListener('input', volumenes);
$('vm').addEventListener('input', volumenes);
volumenes();

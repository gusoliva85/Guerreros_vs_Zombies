// Genera el ícono de la app (PWA) a partir de los modelos 3D del juego: la cara del Zombi Recluta.
// Renderiza el personaje en alta resolución (fondo transparente) con el código del juego y compone el ícono en un canvas:
// fondo radial naranja con rayos, contorno oscuro limpio (dilatación por distancia euclídea) y halo verde suave.
// Uso (con el juego servido en http://localhost:5310, o pasando --url):
//   node tools/icono.mjs [zombi] [modelo]   → el diseño (por defecto con 'recluta') en --out (por defecto tools/iconos/)
//   node tools/icono.mjs crudo [modelo]     → sólo el render crudo (para medir el encuadre de la cabeza)
//   --instalar   copia el resultado a frontend/public/icons/ (192, 512, maskable, monocromo, apple, favicons)
//   --out=<dir>  carpeta de salida y vistas previas
//   El ícono instalado en la app sale de: node tools/icono.mjs zombi --instalar
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => { const [k, v = true] = a.slice(2).split('='); return [k, v]; }));
const pos = args.filter((a) => !a.startsWith('--'));
const url = opt.url || 'http://localhost:5310/';
const outDir = resolve(opt.out || join(raiz, 'tools', 'iconos'));
const iconsDir = join(raiz, 'frontend', 'public', 'icons');

// Por modelo: giro (los zombis miran hacia +x en el juego, por eso -π/2), piezas a ocultar y la caja de la cabeza
// (coronilla a mentón, oreja a oreja) medida sobre el render crudo, en fracciones del lado.
const CABEZAS = {
  recluta: {
    yaw: -Math.PI / 2 - 0.35, action: 'idle',
    // la mancha gris de la nariz, los pelos oscuros y las tiritas en cruz de la coronilla (la "antena")
    ocultar: [{ geo: 'SphereGeometry', color: '757e7d' }, { geo: 'BufferGeometry', color: '2a332f' }, { color: 'e8c08e' }],
    cabeza: { x0: 0.281, x1: 0.633, y0: 0.098, y1: 0.491 },
  },
};
// Encuadre del diseño (fracciones del lado del ícono): alto de la cabeza y su centro.
const DISENOS = {
  zombi: { modelo: 'recluta', contorno: 0.0234, tinta: 0.012, brillo: 1.15, any: { alto: 0.62, cx: 0.5, cy: 0.45 }, mask: { alto: 0.56, cx: 0.5, cy: 0.47, zona: 0.61 } },
};

const diseno = pos[0] || 'zombi';
const b = await chromium.launch({ args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errores = [];
p.on('pageerror', (e) => errores.push(e.message));
await p.goto(url); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });

/** Render crudo del personaje entero a 2048 px (PNG con transparencia); la cabeza mide ≈800 px.
 *  'ocultar': piezas que ensucian el ícono, por tipo de geometría y color del material (no se tocan los modelos). */
async function renderCrudo(id) {
  const c = CABEZAS[id];
  return p.evaluate(async ({ id, c }) => {
    const { makeThumbs } = await import('/src/ui/thumbs.js');
    const ocultar = c.ocultar || [];
    const preparar = (root) => root.traverse((o) => {
      if (!o.isMesh || o.userData.isOutlineMesh || !o.material || !o.material.color) return;
      const hex = o.material.color.getHexString();
      if (ocultar.some((q) => q.color === hex && (!q.geo || q.geo === o.geometry.type))) o.visible = false; // su contorno es hijo: se va con ella
    });
    return makeThumbs([{ key: 'k', id, yaw: c.yaw, fit: 'body', action: c.action, preparar }], 'image/png', 1, 2048).k;
  }, { id, c });
}

const guardar = (ruta, dataUrl) => { mkdirSync(dirname(ruta), { recursive: true }); writeFileSync(ruta, Buffer.from(dataUrl.split(',')[1], 'base64')); };

if (diseno === 'crudo') {
  const id = pos[1] || 'recluta';
  guardar(join(outDir, 'crudo_' + id + '.png'), await renderCrudo(id));
  console.log('crudo → ' + join(outDir, 'crudo_' + id + '.png'));
  await b.close(); process.exit(0);
}
if (!DISENOS[diseno]) { console.error('Diseño desconocido: ' + diseno + ' (hay: ' + Object.keys(DISENOS).join(', ') + ')'); await b.close(); process.exit(1); }
const id = pos[1] || DISENOS[diseno].modelo;
if (!CABEZAS[id]) { console.error('Sin encuadre medido para el modelo: ' + id); await b.close(); process.exit(1); }

const { imgs, medidas } = await p.evaluate(componer, { cfg: DISENOS[diseno], cab: CABEZAS[id], img: await renderCrudo(id) });
const nombre = diseno + (pos[1] ? '_' + id : '');
for (const [k, v] of Object.entries(imgs)) guardar(join(outDir, nombre, k + '.png'), v);
console.log(diseno + ' → ' + join(outDir, nombre));
console.log('medidas: ' + JSON.stringify(medidas));
if (opt.instalar) {
  for (const k of ['icon-192', 'icon-512', 'maskable-512', 'monochrome-512', 'apple-touch-icon', 'favicon-32', 'favicon-48']) guardar(join(iconsDir, k + '.png'), imgs[k]);
  console.log('instalado → ' + iconsDir);
}
await b.close();
if (errores.length) { console.error('Errores en la página:\n' + errores.join('\n')); process.exitCode = 1; }

// ---------------------------------------------------------------------------------------------
// Composición (corre dentro de la página). Devuelve dataURLs de todas las variantes y algunas medidas.
async function componer({ cfg, cab, img: src }) {
  const cargar = (s) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = s; });
  const lienzo = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const OSCURO = '#1a1a1a';
  const HALO = 'rgba(214,255,106,0.5)';
  const BASE = 1024; // se compone a 1024 y se reduce
  const BRILLO = cfg.brillo || 1;
  // El render ya trae su propia línea de tinta en el borde (≈ tinta·S); el trazo agregado la completa hasta 'contorno'·S.
  const GROSOR = cfg.contorno - cfg.tinta;
  const img = await cargar(src);
  const N = img.width;
  const H = cab.cabeza, hAlto = (H.y1 - H.y0) * N, hcx = (H.x0 + H.x1) / 2 * N, hcy = (H.y0 + H.y1) / 2 * N;

  // Transformación del render crudo para que la cabeza mida alto·S y quede centrada en (cx, cy)·S.
  const ubicar = (S, e, escala = 1) => { const k = (e.alto * S * escala) / hAlto; return { k, ox: e.cx * S - hcx * k, oy: e.cy * S - hcy * k }; };
  // ¿Un punto del ícono cae en la zona de la cabeza? (elipse de la caja, un poco holgada, y por encima del mentón)
  const enCabeza = (x, y, t, margen = 0) => {
    const u = (x - t.ox) / t.k, v = (y - t.oy) / t.k;
    const rx = (H.x1 - H.x0) / 2 * N * 1.1 + margen / t.k, ry = (H.y1 - H.y0) / 2 * N * 1.06 + margen / t.k;
    return v <= H.y1 * N + margen / t.k && ((u - hcx) / rx) ** 2 + ((v - hcy) / ry) ** 2 <= 1;
  };

  // brillo: separa la piel menta del naranja del fondo (también en 48 px)
  function capa(S, t, brillo = BRILLO) { const c = lienzo(S); const g = c.getContext('2d'); if (brillo !== 1) g.filter = `brightness(${brillo})`; g.drawImage(img, t.ox, t.oy, N * t.k, N * t.k); return c; }

  // Distancia euclídea exacta (Felzenszwalb) a los píxeles visibles del personaje: da un contorno de grosor parejo y sin escalones.
  function distancia(alfa, S) {
    const INF = 1e12, f = new Float64Array(S * S);
    for (let i = 0; i < S * S; i++) f[i] = alfa[i] > 24 ? 0 : INF; // también el borde translúcido de la piel
    const d1 = (g, n, out) => {
      const v = new Int32Array(n), z = new Float64Array(n + 1); let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
      for (let q = 1; q < n; q++) {
        let s; do { const r = v[k]; s = ((g[q] + q * q) - (g[r] + r * r)) / (2 * q - 2 * r); if (s <= z[k]) k--; else break; } while (k >= 0);
        k++; v[k] = q; z[k] = s; z[k + 1] = INF;
      }
      k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; out[q] = (q - v[k]) ** 2 + g[v[k]]; }
    };
    const g = new Float64Array(S), o = new Float64Array(S);
    for (let x = 0; x < S; x++) { for (let y = 0; y < S; y++) g[y] = f[y * S + x]; d1(g, S, o); for (let y = 0; y < S; y++) f[y * S + x] = o[y]; }
    for (let y = 0; y < S; y++) { for (let x = 0; x < S; x++) g[x] = f[y * S + x]; d1(g, S, o); for (let x = 0; x < S; x++) f[y * S + x] = Math.sqrt(o[x]); }
    return f;
  }
  function alfaDe(c) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const a = new Uint8Array(c.width * c.height); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3]; return a; }
  // Silueta del contorno: todo lo que está a menos de T del personaje, con borde suavizado de 1 px.
  function contorno(pj, S, T) {
    const dist = distancia(alfaDe(pj), S);
    const c = lienzo(S); const g = c.getContext('2d'); const im = g.createImageData(S, S);
    const [r, gg, bb] = [0x1a, 0x1a, 0x1a];
    for (let i = 0; i < S * S; i++) { const a = Math.max(0, Math.min(1, T + 0.5 - dist[i])); im.data[i * 4] = r; im.data[i * 4 + 1] = gg; im.data[i * 4 + 2] = bb; im.data[i * 4 + 3] = a * 255; }
    g.putImageData(im, 0, 0); return c;
  }
  function fondo(g, S) {
    const gr = g.createRadialGradient(S * 0.5, S * 0.42, 0, S * 0.5, S * 0.42, S * 0.78);
    gr.addColorStop(0, '#ffd36b'); gr.addColorStop(0.45, '#f08a24'); gr.addColorStop(0.8, '#a3401a'); gr.addColorStop(1, '#4a1a0c');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.save(); g.translate(S * 0.5, S * 0.42); g.globalAlpha = 0.1; g.fillStyle = '#fff'; // 24 rayos de historieta
    for (let i = 0; i < 24; i++) { const a0 = (i / 24) * Math.PI * 2, a1 = a0 + Math.PI / 24; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a0) * S * 1.5, Math.sin(a0) * S * 1.5); g.lineTo(Math.cos(a1) * S * 1.5, Math.sin(a1) * S * 1.5); g.closePath(); g.fill(); }
    g.restore();
  }
  // Ícono a color: fondo, halo (borroso, 2× el grosor), contorno y personaje.
  function dibujar(S, t) {
    const T = GROSOR * S;
    const pj = capa(S, t), borde = contorno(pj, S, T);
    const c = lienzo(S); const g = c.getContext('2d');
    fondo(g, S);
    // halo: anillo lima un 80 % más ancho que el contorno, apenas difuminado, para que se vea entre el trazo y el naranja
    const halo = contorno(pj, S, T * 1.8); const hg = halo.getContext('2d');
    hg.globalCompositeOperation = 'source-in'; hg.fillStyle = '#d6ff6a'; hg.fillRect(0, 0, S, S);
    g.save(); g.globalAlpha = 0.5; g.filter = `blur(${0.3 * T}px)`; g.drawImage(halo, 0, 0); g.restore();
    g.drawImage(borde, 0, 0); g.drawImage(pj, 0, 0);
    return { c, borde };
  }
  // Mayor distancia al centro de un píxel de la cabeza (con su contorno), en fracción del lado.
  function radioCabeza(borde, S, t) {
    const a = alfaDe(borde); let m = 0;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (a[y * S + x] > 10 && enCabeza(x, y, t, GROSOR * S + 2)) m = Math.max(m, Math.hypot(x + 0.5 - S / 2, y + 0.5 - S / 2));
    return m / S;
  }

  // ---- any (también apple y favicons) ----
  const tAny = ubicar(BASE, cfg.any);
  const any = dibujar(BASE, tAny).c;
  // ---- maskable: si la cabeza no entra en el círculo de la zona segura, se achica hasta que entre ----
  let esc = 1, tMask, mask, rMask;
  for (let i = 0; i < 12; i++) {
    tMask = ubicar(BASE, cfg.mask, esc); const r = dibujar(BASE, tMask); mask = r.c; rMask = radioCabeza(r.borde, BASE, tMask);
    if (rMask <= cfg.mask.zona / 2 - 0.01) break;
    esc *= (cfg.mask.zona / 2 - 0.012) / rMask; // ≈ 1 % de holgura con el círculo seguro
  }
  // ---- monocromo (íconos temáticos de Android): sólo la cabeza (sin torso, que la empastaba), centrada; silueta blanca dura; en ella (y un poco alrededor, para que el trazo
  // del mentón separe la cabeza del cuello) se calan las zonas oscuras (lum < 0.22: boca, cejas, trazos). Los ojos se calan
  // enteros (blanco del ojo + su trazo) dejando la pupila maciza, así se leen como ojos y no como una mancha blanca.
  const mono = (() => {
    const S = BASE, tMono = ubicar(S, { ...cfg.mask, cy: 0.5 }, esc * 1.08), pj = capa(S, tMono, 1), d = pj.getContext('2d').getImageData(0, 0, S, S).data;
    const MARGEN = 0.02 * S;
    const lumDe = (q) => (0.2126 * d[q] + 0.7152 * d[q + 1] + 0.0722 * d[q + 2]) / 255;
    const oscuro = new Uint8Array(S * S), blanco = new Uint8Array(S * S), boca = new Uint8Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x, q = i * 4; if (d[q + 3] <= 127 || !enCabeza(x, y, tMono, MARGEN)) continue;
      if (lumDe(q) < 0.22) { oscuro[i] = 1; if (d[q] > 2 * d[q + 1] + 12) boca[i] = 255; } // interior de la boca: rojo oscuro
      else if (d[q] > 165 && d[q] >= d[q + 1] - 2 && d[q + 2] < d[q]) blanco[i] = 1; // blanco cálido (ojos/dientes); la piel es verdosa (g > r)
    }
    // las manchas blancas son ojos salvo las pegadas a la boca (dientes) o las migas
    const distBoca = distancia(boca, S);
    const comps = (m, min) => { const o = new Uint8Array(S * S), visto = new Uint8Array(S * S);
      for (let i0 = 0; i0 < S * S; i0++) { if (!m[i0] || visto[i0]) continue; const pila = [i0], c = []; visto[i0] = 1;
        while (pila.length) { const i = pila.pop(); c.push(i); const x = i % S;
          for (const j of [i - 1, i + 1, i - S, i + S]) if (j >= 0 && j < S * S && Math.abs((j % S) - x) <= 1 && m[j] && !visto[j]) { visto[j] = 1; pila.push(j); } }
        if (c.length >= min && c.every((i) => distBoca[i] > 0.012 * S)) for (const i of c) o[i] = 1; }
      return o; };
    const esclera = comps(blanco, 0.0003 * S * S);
    // cierre morfológico (radio ≈ pupila) con la distancia euclídea: el ojo entero, pupila incluida
    const R = 0.03 * S;
    const dil = distancia(esclera.map((v) => v * 255), S);
    const afuera = new Uint8Array(S * S); for (let i = 0; i < S * S; i++) afuera[i] = dil[i] > R ? 255 : 0;
    const ero = distancia(afuera, S);
    const ojo = new Uint8Array(S * S); for (let i = 0; i < S * S; i++) ojo[i] = ero[i] > R ? 1 : 0;
    // ojo calado: esclera y trazos oscuros calados; la pupila (oscura dentro del ojo cerrado) queda maciza
    const hueco = new Uint8Array(S * S);
    for (let i = 0; i < S * S; i++) hueco[i] = esclera[i] || (oscuro[i] && !ojo[i]) ? 1 : 0;
    // apertura morfológica (radio 2 px a 1024 ≈ 1 px a 512): saca puntitos sueltos
    const morf = (m, r, erosion) => { const o = new Uint8Array(S * S);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let v = erosion ? 1 : 0;
        for (let dy = -r; dy <= r && (erosion ? v : !v); dy++) for (let dx = -r; dx <= r; dx++) { if (dx * dx + dy * dy > r * r) continue;
          const xx = x + dx, yy = y + dy, w = xx >= 0 && yy >= 0 && xx < S && yy < S ? m[yy * S + xx] : 0;
          if (erosion && !w) { v = 0; break; } if (!erosion && w) { v = 1; break; } }
        o[y * S + x] = v; }
      return o; };
    const h2 = morf(morf(hueco, 2, true), 2, false);
    const c = lienzo(S); const g = c.getContext('2d'); const im = g.createImageData(S, S);
    for (let i = 0; i < S * S; i++) { const on = d[i * 4 + 3] > 127 && !h2[i] && enCabeza(i % S, (i / S) | 0, tMono); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 255; im.data[i * 4 + 3] = on ? 255 : 0; }
    g.putImageData(im, 0, 0); return c;
  })();

  const redondear = (s, radio) => { const c = lienzo(s.width); const g = c.getContext('2d'); const S = s.width;
    g.beginPath(); g.roundRect(0, 0, S, S, S * radio); g.clip(); g.drawImage(s, 0, 0); return c; };
  const reducir = (s, n) => { // reducción en pasos (mejor calidad que de una)
    let cur = s;
    while (cur.width / 2 >= n) { const c = lienzo(cur.width / 2); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, c.width, c.height); cur = c; }
    if (cur.width === n) return cur;
    const c = lienzo(n); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, n, n); return c;
  };
  const circulo = (s, f = 1) => { const c = lienzo(s.width); const g = c.getContext('2d'); const S = s.width;
    g.beginPath(); g.arc(S / 2, S / 2, S / 2 * f, 0, Math.PI * 2); g.clip(); g.drawImage(s, 0, 0); return c; };
  const sobre = (s, color) => { const c = lienzo(s.width); const g = c.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); g.drawImage(s, 0, 0); return c; };
  // vista previa: 48 px reales y ampliados ×4 sin suavizar (ícono / adaptable circular / monocromo) sobre fondo de launcher
  const vista = (i48, c48, m48) => {
    const c = lienzo(900, 300); const g = c.getContext('2d');
    g.fillStyle = '#2b3a46'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(i48, 24, 30); g.drawImage(c48, 24, 100); g.drawImage(m48, 24, 170);
    g.imageSmoothingEnabled = false; g.drawImage(i48, 110, 30, 192, 192); g.drawImage(c48, 330, 30, 192, 192); g.drawImage(m48, 550, 30, 192, 192);
    g.fillStyle = '#fff'; g.font = '15px sans-serif'; g.fillText('48 px', 26, 245); g.fillText('48 px ampliado ×4: ícono / adaptable circular (máscara 0.667) / monocromo', 110, 260);
    return c;
  };

  const circ = circulo(mask, 1); // círculo que llena el lado: lo que muestra el launcher con máscara circular
  const circVisible = (() => { // máscara al 66.7 % (lo mínimo que se garantiza visible), ampliada al lado
    const S = BASE, f = 0.667, c = lienzo(S); const g = c.getContext('2d');
    g.beginPath(); g.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); g.clip(); g.drawImage(mask, S * (1 - 1 / f) / 2, S * (1 - 1 / f) / 2, S / f, S / f); return c; })();
  // monocromo final a 512: alfa binario (0/255) y sin agujeritos sueltos (< 16 px) que no sean de la cara
  const binarizar = (s) => {
    const S = s.width, g = s.getContext('2d'), im = g.getImageData(0, 0, S, S), d = im.data;
    const vacio = new Uint8Array(S * S); for (let i = 0; i < S * S; i++) vacio[i] = d[i * 4 + 3] < 128 ? 1 : 0;
    const visto = new Uint8Array(S * S);
    for (let i0 = 0; i0 < S * S; i0++) {
      if (!vacio[i0] || visto[i0]) continue;
      const pila = [i0], comp = []; let borde = false; visto[i0] = 1;
      while (pila.length) { const i = pila.pop(); comp.push(i); const x = i % S, y = (i / S) | 0; if (x === 0 || y === 0 || x === S - 1 || y === S - 1) borde = true;
        for (const j of [i - 1, i + 1, i - S, i + S]) if (j >= 0 && j < S * S && Math.abs((j % S) - x) <= 1 && vacio[j] && !visto[j]) { visto[j] = 1; pila.push(j); } }
      if (!borde && comp.length < 16) for (const i of comp) vacio[i] = 0;
    }
    // y sin islas blancas sueltas (< 40 px): migas del recorte
    const visto2 = new Uint8Array(S * S);
    for (let i0 = 0; i0 < S * S; i0++) {
      if (vacio[i0] || visto2[i0]) continue;
      const pila = [i0], comp = []; visto2[i0] = 1;
      while (pila.length) { const i = pila.pop(); comp.push(i); const x = i % S;
        for (const j of [i - 1, i + 1, i - S, i + S]) if (j >= 0 && j < S * S && Math.abs((j % S) - x) <= 1 && !vacio[j] && !visto2[j]) { visto2[j] = 1; pila.push(j); } }
      if (comp.length < 40) for (const i of comp) vacio[i] = 1;
    }
    for (let i = 0; i < S * S; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255; d[i * 4 + 3] = vacio[i] ? 0 : 255; }
    g.putImageData(im, 0, 0); return s;
  };
  const mono512 = binarizar(reducir(mono, 512));
  const url = (c) => c.toDataURL('image/png');
  const any512 = reducir(redondear(any, 0.2), 512);
  const i48 = reducir(redondear(any, 0.2), 48), c48 = reducir(circVisible, 48), m48 = reducir(mono512, 48);
  return {
    medidas: { radioCabezaMaskable: +rMask.toFixed(4), zonaSegura: cfg.mask.zona / 2, escalaMaskable: +esc.toFixed(3),
      altoCabezaMaskable: +(cfg.mask.alto * esc).toFixed(3) },
    imgs: {
      'icon-512': url(any512), 'icon-192': url(reducir(redondear(any, 0.2), 192)),
      'maskable-512': url(reducir(mask, 512)), 'monochrome-512': url(mono512),
      'apple-touch-icon': url(reducir(any, 180)), 'favicon-32': url(reducir(redondear(any, 0.2), 32)), 'favicon-48': url(i48),
      'preview-48': url(i48), 'preview-circular-512': url(reducir(circVisible, 512)), 'preview-circular-48': url(c48),
      'preview-circular-completo-512': url(reducir(circ, 512)), 'preview-monocromo-48': url(m48),
      'preview-launcher': url(vista(i48, c48, m48)),
    },
  };
}

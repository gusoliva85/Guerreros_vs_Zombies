// Service worker de Guerreros vs Zombis: hace la app instalable y permite jugar sin conexión
// después de la primera carga. Sólo se registra en producción (ver el final de src/main.js).
//  - Páginas (navegación): primero la red, para que los deploys nuevos se vean enseguida; sin red (o si tarda más
//    de 4 s, p. ej. al abrir la app instalada con mala señal), la copia guardada.
//  - /assets/* (Vite, con hash en el nombre): primero la caché (nunca cambian).
//  - Retratos, íconos, manifiesto: la copia guardada al instante y se actualiza por detrás.
//  - /api/* nunca se guarda.
// Para descartar todo lo guardado (p. ej. si cambia la estrategia), subir VERSION.
const VERSION = 'v2';
const CACHE = 'gvz-' + VERSION;
const BASICOS = ['/', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/maskable-512.png', '/icons/apple-touch-icon.png', '/icons/favicon-32.png'];

const mismoOrigen = (url) => url.origin === self.location.origin;
const esApi = (url) => url.pathname.startsWith('/api/') || url.pathname === '/api';
const guardable = (res) => res && res.ok && res.type === 'basic';
// el servidor responde con 'Vary: Origin' y los módulos se piden con Origin: sin esto no coincidirían
const BUSCAR = { ignoreVary: true };

// Al instalar: la página y lo que ella carga de entrada (scripts, estilos), así ya se puede abrir sin red.
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(BASICOS.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    try {
      const html = await (await c.match('/', BUSCAR)).text();
      const refs = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
      await Promise.all(refs.map((u) => c.add(u).catch(() => {})));
    } catch { /* se completa al usar la app */ }
    try { // retratos de las tarjetas (≈2 MB), para que el menú y la tropa se vean bien sin conexión
      const res = await fetch('/retratos/index.json', { cache: 'no-cache' });
      if (guardable(res)) {
        await c.put('/retratos/index.json', res.clone());
        const archivos = Object.values((await res.json()).archivos || {});
        await Promise.all(archivos.map((f) => c.add('/retratos/' + f).catch(() => {})));
      }
    } catch { /* se guardan al verlos */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('gvz-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

// La página avisa lo que ya cargó antes de que este SW la controlara (primera visita): se guarda también.
self.addEventListener('message', (e) => {
  const d = e.data;
  if (!d || d.tipo !== 'precargar' || !Array.isArray(d.urls)) return;
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    for (const u of d.urls) {
      let url; try { url = new URL(u, self.location.origin); } catch { continue; }
      if (!mismoOrigen(url) || esApi(url) || url.pathname.endsWith('/sw.js')) continue;
      if (await c.match(url.href, BUSCAR)) continue;
      try { const res = await fetch(url.href); if (guardable(res)) await c.put(url.href, res); } catch { /* sin red */ }
    }
  })());
});

async function redPrimero(req, clave, e, espera = 0) {
  const c = await caches.open(CACHE);
  const copia = async () => (await c.match(clave || req, BUSCAR)) || (req.mode === 'navigate' ? await c.match('/', BUSCAR) : null);
  const red = fetch(req).then((res) => { if (guardable(res)) return c.put(clave || req, res.clone()).then(() => res, () => res); return res; });
  if (e) e.waitUntil(red.catch(() => {})); // aunque se use la copia, la respuesta nueva queda guardada para la próxima
  let reloj;
  const tarde = espera ? new Promise((r) => { reloj = setTimeout(() => r('tarde'), espera); }) : null;
  try {
    const res = await (tarde ? Promise.race([red, tarde]) : red);
    if (res !== 'tarde') return res;
    const guardada = await copia();
    return guardada || await red;
  } catch (err) {
    const guardada = await copia();
    if (guardada) return guardada;
    throw err;
  } finally { clearTimeout(reloj); }
}

async function cachePrimero(req) {
  const c = await caches.open(CACHE);
  const guardada = await c.match(req, BUSCAR);
  if (guardada) return guardada;
  const res = await fetch(req);
  if (guardable(res)) c.put(req, res.clone());
  return res;
}

async function guardadaYActualizar(req, e) {
  const c = await caches.open(CACHE);
  const guardada = await c.match(req, BUSCAR);
  const red = fetch(req).then((res) => { if (guardable(res)) return c.put(req, res.clone()).then(() => res); return res; });
  if (guardada) { e.waitUntil(red.catch(() => {})); return guardada; }
  return red;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!mismoOrigen(url) || esApi(url)) return;
  if (req.mode === 'navigate') {
    // la portada se guarda siempre bajo '/', con o sin parámetros
    e.respondWith(redPrimero(req, url.pathname === '/' || url.pathname === '/index.html' ? '/' : undefined, e, 4000));
    return;
  }
  if (url.pathname.startsWith('/assets/')) { e.respondWith(cachePrimero(req)); return; }
  if (url.pathname === '/retratos/index.json') { e.respondWith(redPrimero(req, url.pathname)); return; }
  if (url.pathname.startsWith('/retratos/') || url.pathname.startsWith('/icons/') || url.pathname === '/manifest.webmanifest') {
    e.respondWith(guardadaYActualizar(req, e));
  }
});

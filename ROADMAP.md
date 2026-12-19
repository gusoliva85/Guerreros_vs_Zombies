# GUERREROS vs ZOMBIS — Roadmap

Tower defense por carriles (5 filas × 9 columnas), 3D en Three.js con estilo caricatura HD
(toon shading, contornos, bloom, squash & stretch). Ambientación: guerra moderna/futurista con humor.
Todo el contenido (nombres, personajes, arte, sonido) es original.

**Puertos:** backend `4310` · frontend `5310` · Arranque: `iniciar.bat` (Windows) / `iniciar.sh` (Linux)

Leyenda: `[ ]` pendiente · `[~]` en curso · `[x]` hecho

---

## 📍 Estado actual (16/12/2026) — los 9 mundos jugables y con arte HD completo

| Mundo | Mecánica propia | Jugabilidad | Arte HD soldados | Arte HD zombis | Escenario |
|---|---|---|---|---|---|
| 1 · Trinchera | — (básico) | ✅ | ✅ | ✅ | ✅ |
| 2 · Ciudad en Ruinas | saltos, globos, escudos | ✅ | ✅ | ✅ | ✅ |
| 3 · Frente Nocturno | noche, tumbas de guerra | ✅ | ✅ | ✅ | ✅ |
| 4 · Desierto Táctico | tormentas de arena | ✅ | ✅ | ✅ | ✅ |
| 5 · Base Futurista | casillas de energía | ✅ | ✅ | ✅ | ✅ |
| 6 · Puerto Naval | marea, balsas, agua | ✅ | ✅ | ✅ | ✅ |
| 7 · Frente Ártico | viento helado, congelamiento | ✅ | ✅ | ✅ | ✅ |
| 8 · Castillo Medieval-Militar | hechizos (gallinas), tumbas | ✅ | ✅ | ✅ | ✅ |
| 9 · Rock & Roll | música: rock / balada / metal | ✅ | ✅ | ✅ | ✅ |

✅ hecho · 🔄 en curso · ⬜ pendiente — Ya no queda ningún modelo provisional (cápsulas de colores).

**Celular:** ✅ interfaz escalada, controles táctiles, aviso de girar, calidad adaptada. Publicado en Vercel (carpeta `frontend`). **19/12:** modo celular propio para que no se caiga WebGL: render directo sin posprocesado (sin bloom ni búferes HDR), sin mapa de sombras, texturas a la mitad, resolución 1×; si la GPU igual corta, recarga sola en calidad mínima (misma nitidez, escenario más liviano: menos pasto/flores/piedras, sin contornos chicos, menos personajes en el menú); tras 3 min estables vuelve a probar la calidad normal y sólo queda fija en mínima si se cae de nuevo. Forzar calidad: `?calidad=alta|celular|minima`.
**Prueba integral (16/12):** en cada mundo se colocan todos sus soldados y aparecen todos sus zombis a la vez → sin errores.
**VFX AAA:** ✅ terminado (partículas instanciadas, humo cel-shaded, explosiones, hielo, marcas en el suelo).
**Jefes Zombot:** ✅ jugables (uno por mundo, en el nivel 10).
**Próximos pasos:** arte de soldados M5–M9 y zombis M5–M9 por lotes → arte final de los Zombots → pulido (balance, rendimiento, tutorial).

---

## Fase 0 — Cimientos
- [x] Estructura del proyecto (frontend Vite + Three.js, backend Express, herramientas)
- [x] Roadmap
- [x] `iniciar.bat` / `iniciar.sh`: cierran puertos previos → backend → frontend → navegador
- [x] Backend: API de progreso (`/api/progreso`), salud (`/api/salud`), persistencia en JSON
- [x] Herramienta de capturas automáticas (Playwright) + visor de modelos `viewer.html`

## Fase 1 — Núcleo jugable (vertical slice)  ← **PRUEBA DEL USUARIO**
- [x] Motor: renderer, cámara 3/4, luces, sombras suaves, postprocesado (bloom + contornos)
- [x] Librería de materiales toon (rampa de sombreado, flash de impacto, texturas procedurales)
- [x] Grilla 5×9, colocación con fantasma de previsualización y resaltado de casilla
- [x] Economía: **Raciones** (equivalente a soles) — caen en paracaídas + las produce el Cocinero
- [x] Barra de tarjetas con coste, recarga (cooldown) y pala para retirar
- [~] Soldados v1: Cocinero, Pistolero, Ametrallador, Mortero, Bazuca Criogénica
- [~] Zombis v1: Recluta, Casco, Blindado, Abanderado
- [x] Proyectiles: bala, ráfaga, obús parabólico, cohete de hielo (ralentiza)
- [x] Defensa final por carril: **Mini-tanque de emergencia** (equivalente a cortacésped)
- [x] Oleadas con barra de progreso, “¡OLEADA MASIVA!”, victoria / derrota

## Fase 2 — Arte AAA por elemento (subagentes en paralelo)
- [~] Subagente A: modelos y animaciones de soldados
- [~] Subagente B: modelos y animaciones de zombis (incluye estados de daño: pierde casco, brazo, cabeza)
- [x] Subagente C: escenario (campo de batalla, búnker, trincheras, sacos, alambre, cielo, decorado)
- [x] VFX v1 (partículas GPU, escombros con física, ondas) — revisión AAA en Fase 3
- [x] (VFX AAA) (fogonazos, casquillos, explosiones, hielo, polvo, partículas de comida)
- [x] HUD, menús, banners, pausa, velocidad x2 (núcleo)
- [~] Subagente E: audio procedural (sfx + música)

## Fase 3 — Bucle de revisión visual AAA
- [ ] Por cada elemento: captura → revisor exigente independiente → comparación a ciegas
      contra el estándar de un tower defense móvil AAA de referencia → correcciones → repetir
- [ ] El ciclo termina sólo cuando el revisor queda conforme con cada elemento

## Fase 4 — Roster completo y progresión (diseño en docs/DISENO_ROSTER.md)
- [x] Diseño del roster: ~90 soldados y ~45 zombis cubriendo todas las mecánicas del género
- [x] Motor data-driven de comportamientos (generador, tirador, lanzador, muro, mina, explosivo, trampa, cuerpo a cuerpo)
- [x] Estados de zombi: congelado, aturdido, ralentizado, carbonizado
- [x] Inyección de Adrenalina: zombis brillantes la sueltan; súper habilidad por tipo de soldado
- [x] Campaña: mapa del Mundo 1 (10 niveles), oleadas generadas, recompensa por nivel, guardado
- [x] Selección de tropas antes del nivel (6 lugares) con enemigos detectados
- [x] Arte HD de los 5 soldados originales y los 4 zombis originales; escenario Trinchera
- [x] Lote S1 (Mundo 1): cocinero_doble, doble_gatillo, bumeran, pegamento, granada_hielo, sacos, dinamitero, mina, boxeador — lógica ✔, arte HD ✔
- [x] Mundo 2 (Ciudad en Ruinas): 10 niveles, zombis saltador/periódico/escudo/granadero/sargento/diablillo/globo — lógica ✔, arte HD de zombis ✔, arte de soldados en curso
- [x] Lote S2: francotirador, tirador_triple, muro_alto, abrojos, aplastador, bombardeo, ventilador, cañón — lógica ✔, arte HD ✔
- [x] Mundo 3 (Frente Nocturno): noche sin raciones del cielo, tumbas de guerra (bloquean, absorben balas, invocan zombis), luciérnagas
- [~] Lote S3: pinche, cadete, lanzallamas, espalda, escuadra (apilable), artillería, blindaje (sobre otro soldado), zapador, perro, fogata — lógica ✔, arte pendiente
- [x] Zombis Mundo 3: excavador (túnel + ataca por detrás), paracaidista — lógica ✔, arte pendiente
- [x] VFX AAA: partículas instanciadas, humo con contorno, explosiones, hielo, marcas de suelo
- [ ] Escenario propio Mundo 2 (ciudad) y Mundo 3 (noche)
- [x] Mundo 4 (Desierto Táctico): tormentas de arena (zombis deslizándose), coloso/rapel/apisonadora/ladrón; 10 soldados (repostero, escopetero, electricista, brea, búnker tirador, antidisturbios, señuelo, aturdidor, picante, trampolín) — lógica ✔, arte pendiente
- [x] Mundo 5 (Base Futurista): casillas de energía (la adrenalina activa en cadena los soldados del mismo color), robot/generador de escudos/dron/jetpack/mecha; 10 soldados (intendente, bengalero, comando estrella, lupa, sónico, ventisca, bomba fétida, láser, plasma, escudo de energía) — lógica ✔, arte pendiente
- [x] Mundo 6 (Puerto Naval): marea que sube y baja (inunda columnas; los soldados sin balsa quedan sumergidos), flotador/buzo/surfista/ballenero/submarino; 10 soldados (balsa, red de pesca, arponera, lanza-anclas, bombero, torpedero, farero, mina naval, salvavidas, cocinero pescador) — lógica ✔, arte pendiente
- [x] Mundo 7 (Frente Ártico): viento helado (3 ráfagas congelan a un soldado en un bloque de hielo; el calor lo evita y descongela), nieve; esquiador/cubito/criogénico/trineo/yeti; 10 soldados (estufa, sopa caliente, bolas de nieve, carámbano, lanza-ají, cañón de nieve, rompehielos, avalancha, iglú, quitanieves) — lógica ✔, arte pendiente
- [x] Mundo 8 (Castillo Medieval-Militar): tumbas de armaduras; caballero/hechicero (convierte soldados en gallinas)/bufón (esquiva balas)/ariete/arquero; 10 soldados (ballestero, catapulta, caldero de aceite, trompetista real, médica, piquero, caballero, trampilla, alquimista, banquete real) — lógica ✔, arte pendiente
- [x] Mundo 9 (Rock & Roll): la música cambia cada 22 s (rock: zombis más rápidos · balada: más lentos · metal: muerden más fuerte); punk/glam/breakdancer/groupie/estrella de rock (aturde a tus soldados); 10 soldados (guitarrista, baterista, DJ, amplificador, bajista, valla, pirotecnia, soprano, cañón de confeti, roadie) — lógica ✔, arte pendiente
- [x] Jefes Zombot: aparece a mitad del último nivel de cada mundo; ocupa las 5 filas, barra de vida, ataques (invoca zombis, misil a un soldado, ataque temático por mundo: rayo de fuego, congelar fila, convertir en gallinas, aturdir…); modelo mecha con colores por mundo (arte final pendiente)
- [ ] Arte HD de soldados/zombis de los Mundos 3–7 (hoy usan modelos provisionales)
- [ ] Escenario propio por mundo (hoy todos usan el campo de la Trinchera)

## Fase 4b — Contenido ampliado (versión original del roadmap)
- [x] Más soldados: Muro de Sacos, Dinamitero, Mina Topo, Lanzallamas, Francotirador, Cabo Espalda-con-Espalda
- [x] Más zombis: Paracaidista, Lector de Partes de Guerra (periódico), Zombi Dron, Zombi Excavador
- [ ] Zombi Tanque → pasa a los jefes Zombot (Fase 4)
- [x] Mundos: Trinchera, Desierto Táctico, Base Futurista
- [x] Mapa de niveles, desbloqueo de soldados, guardado de progreso en backend

## Fase 5 — Pulido final
- [x] Selección de tropas: tarjetas a todo color (sin el velo de recarga) y descripción visible por delante
- [x] **Celular (12/12/2026):** interfaz escalada a la pantalla, aviso "¡Girá el celular!" en vertical, pantalla completa + horizontal al primer toque, descripción de soldados al tocar en la selección, raciones más fáciles de tocar, cámara que se abre en pantallas angostas, calidad gráfica reducida en táctiles (resolución, sombras, MSAA). Publicable en Vercel (carpeta `frontend`, el progreso queda guardado en cada dispositivo)
- [x] **Rendimiento (16/12/2026):** optimizador automático de modelos (`models/optimizar.js`): cada personaje se sondea (acciones, daño, desprendimientos) y sus piezas se juntan en pocas mallas con esqueleto; colores lisos horneados en vértices; partes que se caen y etapas de daño con su propio esqueleto. Detalle de geometría por calidad (`core/three-lod.js`). Retratos pre-generados en `public/retratos/` (`node tools/retratos.mjs`, con el juego servido) en vez de renderizarlos al cargar — era lo que dejaba el celular colgado. Modelos del nivel preparados antes de empezar (y guardados en el navegador), música programada con más margen. Escena de prueba (38 soldados + 25 zombis): 17.229 → ~2.400 draw calls, 105 → ~43 ms de render
- [x] Raciones un 20% más rápidas (cocineros y cielo): `ECONOMIA.ritmoRaciones = 0.8`
- [ ] Opciones de gráficos/audio en el menú
- [ ] Balance de dificultad, tutoriales con humor, pantalla de carga
- [ ] Pasada final de revisión AAA completa

---
## Herramientas de QA
- `tools/captura.mjs` — captura de cualquier vista del visor/juego
- `tools/prueba.mjs` — escena de combate forzada con capturas
- `tools/bot.mjs` — bot que juega el nivel completo (valida flujo/balance). Resultado actual: gana ~50% jugando al azar

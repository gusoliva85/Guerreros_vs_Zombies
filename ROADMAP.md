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

**Celular:** ✅ interfaz escalada, controles táctiles, aviso de girar, calidad adaptada. Publicado en Vercel (carpeta `frontend`). **19/12:** modo celular propio para que no se caiga WebGL: render directo sin posprocesado (sin bloom ni búferes HDR), sin mapa de sombras, texturas a la mitad, resolución 1×; si la GPU igual corta, recarga sola en calidad mínima (misma nitidez, escenario más liviano: menos pasto/flores/piedras, sin contornos chicos, menos personajes en el menú); tras 3 min estables vuelve a probar la calidad normal y sólo queda fija en mínima si se cae de nuevo. Forzar calidad: `?calidad=alta|celular|minima`. **20/12:** arreglo de "se queda en la pantalla de carga": la recarga automática tras cada caída de la GPU hacía que Chrome bloqueara WebGL para el sitio y el juego quedaba trabado en 20% sin aviso (en la app instalada, sin forma de recargar). Ahora la pantalla de carga muestra un panel con Reintentar/Reparar ante cualquier error o 60 s sin avance; si WebGL está bloqueado lo explica y reintenta solo cada 5 s; como mucho una recarga automática por caída cada 2 min; el service worker (v2) abre la copia guardada si la red tarda más de 4 s.
**Prueba integral (16/12):** en cada mundo se colocan todos sus soldados y aparecen todos sus zombis a la vez → sin errores.
**VFX AAA:** ✅ terminado (partículas instanciadas, humo cel-shaded, explosiones, hielo, marcas en el suelo).
**Jefes Zombot:** ✅ jugables (uno por mundo, en el nivel 10). ✅ Arte final: un mecha distinto por mundo, revisado por 2 revisores independientes + juez. Ronda 2 verificada y **ronda 3 aplicada y aprobada por el juez (23/12)**: orbe de carga antes de cada disparo, el cuerpo se ilumina del color del jefe al invocar (+ onda), ojos del piloto sin quemar la cara, Acorazado con placas óxido (no se confunde con los tanques aliados), Demoledor con cuchara de excavadora, lápida R.I.P. legible y rim verde del Sepulturero, latigazo amplio del Escorpión, Omega sin aro sobre los ojos, Glaciar yeti (pelaje, cara verde), Dragón más oscuro con remaches dorados, ruedas rosas y rasgueo del Rockstar. Los 9 quedan a ≥38 px del borde derecho en 1600 px (medido proyectando los vértices).
**PWA (19/12):** ✅ instalable en Android/iPhone (manifiesto, service worker con modo sin conexión, íconos con la cara del Zombi Recluta, `tools/icono.mjs`).
**Hecho (19/12):**
- [x] Zombots ronda 2 (juez): carita del piloto legible, carga de disparo en todos, tentáculos tipo tubo, toberas y anclajes del Omega, capa y lápida del Sepulturero, Glaciar tipo yeti con cuello de piel y carga de escarcha, retroceso del arpón del Kraken, Rockstar sobre road case con ruedas, Demoledor con brazo de excavadora.
- [x] Ícono PWA final (juez): cara del recluta sobre atardecer naranja, maskable y monocromo para Android.
- [x] Ametrallador rediseñado ("Sgto. Ráfaga": gorro de lana, antiparras, bigotazo, caja de munición) y trébol en el casco del Pistolero; retratos regenerados.
- [x] Opciones (calidad gráfica guardada, música/efectos/silencio, ver tutorial), tutorial con humor en el Día 1, pantalla de carga con consejos.
- [x] Balance (bots `tools/bot_balance.mjs` y `tools/bot_duelo.mjs`): tiradores +20-25 % de daño, primera oleada a los 25 s, rampa más suave, mundos avanzados ×(1−0.02·(mundo−1)), jefes ×0.9, 2-5 sin globo, jetpack más lento. El 1-9 pasó de perderse a ganarse.
- [x] Bugs: el Mundo 7 tiraba error de tinte (materiales clonados), y el mini-tanque no arrancaba contra el jetpack.

**Hecho (20/12):**
- [x] Celular nítido: suavizado de bordes, resolución dinámica (1.5×→2× si va fluido, baja sola si no; `?pr=` la fija), texturas 3/4, filtrado anisotrópico. Tras una caída en mínima → modo "segura" (1×, sin suavizado), sin bucles de caídas.
- [x] Auditoría QA completa (PC + celular) y sus 19 arreglos: botones ≥44 px y textos ≥12 px en el celular, mapa sin nodos encimados y con el escenario de cada mundo, selección de tropas con descripción y aviso de "hay más", se puede arrancar con menos soldados, tutorial después del cartel, carteles de evento más chicos, barra del jefe con estilo, sonido `cohete`.
- [x] Jefes: Dragón y Demoledor ya no se salen de pantalla, Acorazado se despega del pasto, Escorpión con latigazo de cola al disparar.
- [x] Balance ronda 2: el bot gana todos los jefes al menos una vez (21/45, antes 3/45) gastando tanques; 9-9 ganable; groupies 0.38; jefes con menos vida e invocaciones; oleadas que salían vacías arregladas; el campo limpio ya no adelanta la oleada en las 3 primeras y nunca a menos de 8 s.
- [x] La vista previa de enemigos muestra los zombis reales de las oleadas.

**Pendiente:**
- Probar los jefes con jugador real (el bot no masifica ametralladoras; un humano debería ganar con más margen).
- Jetpack: se dejó en 0.45 (a 0.5 ya rompía 5-2 y 5-5).
- Probar el reajuste de dificultad del 23/12 con jugador real: Normal "exigente pero justo" (sin raciones de sobra), y los puntos duros 2-9, 3-5, Mundo 3 de noche y Mundo 9.

**Hecho (23/12):**
- [x] **Selector de dificultad** Fácil 🌱 / Normal 🎖 / Difícil 💀 (`DIFICULTAD` en `game/config.js`). Decisiones del usuario:
  - Se elige al empezar la campaña y queda **fija**; la única excepción: tras **2 derrotas seguidas** en un nivel (en Normal o Difícil) la pantalla de derrota ofrece con humor "¿bajamos un cambio?" (sólo hacia abajo, sin obligar).
  - Ganar en Difícil deja una **medalla 🏅** en el nodo del mapa (sólo estética). Los jefes Zombot se escalan igual que el resto.
  - **Reajuste del 23/12 (con el usuario):** el primer Normal (zombis ×0.85, cielo cada 7-10 s, 30 s de espera) era demasiado fácil (terminaba niveles con 6000 raciones); el juego base sin descuentos (×1, cielo cada 11-15 s, 20 s) hacía perder al bot casi todo. Quedó el **punto medio**:
    | Perilla | Fácil | Normal | Difícil |
    |---|---|---|---|
    | Vida de zombis y jefes | ×0.8 | ×0.92 | ×1.1 |
    | Zombis por oleada | ×0.8 | ×0.92 | ×1.1 |
    | Velocidad de zombis | ×0.9 | ×0.97 | ×1.08 |
    | Mordida (daño a soldados) | ×0.8 | ×1 | ×1.2 |
    | Espera de la 1.ª oleada (Día 1 de cada mundo: +10 s) | 35 s | 25 s | 20 s |
    | Raciones iniciales | 65 | 50 | 50 |
    | Ritmo de raciones | +10 % | base | base |
    Base para todos: cocinero cada 21.6 s (`ECONOMIA.ritmoRaciones = 0.9`); cielo: 1.ª ración a los 6.3 s y después cada 9.9-12.6 s. Tumbas: su vida también se escala con la dificultad.
    Bot "bueno" (14 niveles): Fácil 14/14; Normal ~6 de 10 (muchas veces salvándose con los tanques); Difícil 2/14. Más duros en Normal para el bot: 2-9, 3-5, Mundo 9 → **a probar por el usuario**.
  - Opciones muestra la dificultad (fija) y ofrece "Campaña nueva" (con confirmación; conserva el sonido). Las partidas guardadas de antes eligen dificultad la próxima vez que entran al mapa.
  - `tools/bot_balance.mjs --dif facil|normal|dificil`.
- [x] **Bug (reportado por el usuario): victoria antes de la última oleada.** Al terminar el cartel "¡ÚLTIMA OLEADA!" la oleada se marcaba como "toda salida" en el mismo instante en que se agendaba; si el campo estaba limpio, se ganaba sin que saliera ni un zombi. Ahora se cuentan los zombis agendados (`wave.pendientes`) y la victoria espera a que salgan y mueran todos (incluidos los de las tumbas). Ojo: los resultados viejos del bot pueden tener "victorias" de este tipo; la última oleada ahora se pelea siempre.
- [x] **Bug (reportado por el usuario): selección de tropas en PC.** Al pasar el mouse por un soldado, la descripción agrandaba la caja de abajo, el panel crecía, la pantalla (centrada) se corría y la tarjeta se escapaba del mouse en un bucle. La caja de descripción ahora tiene tamaño fijo (y achica la letra si un texto largo no entra); medido en 1280×720 a 1920×1080 y celular: nada se mueve ni se corta. Después, a pedido del usuario (la letra quedaba chica): en PC, al pasar el mouse aparece una **ficha grande flotante** al lado del soldado (retrato, nombre, rol, costo, descripción) que no ocupa lugar en el panel; en el celular sigue la descripción abajo al tocar.
- [x] Cartel "♪ BALADA ♪" (y la tormenta de arena): los carteles que se repiten durante el nivel van debajo del tablero, sin tapar zombis.
- [x] **Mundo 3 (Frente Nocturno):** el bot lo perdía desde el nivel 6 en Normal (noche sin raciones del cielo + tumbas que absorben balas). Ahora tiene 8 lugares (la noche pide dos cocineros y las tumbas un zapador), 5 tumbas en 3-8 y 3-9 (eran 7), dificultad 1.3/1.38/1.3 en 8-10 y la vida de las tumbas se escala con la dificultad. `tools/bot_balance.mjs` acepta `AJUSTE='js'` para probar cambios sin tocar config.js.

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
- [x] Soldados v1: Cocinero, Pistolero, Ametrallador, Mortero, Bazuca Criogénica
- [x] Zombis v1: Recluta, Casco, Blindado, Abanderado
- [x] Proyectiles: bala, ráfaga, obús parabólico, cohete de hielo (ralentiza)
- [x] Defensa final por carril: **Mini-tanque de emergencia** (equivalente a cortacésped)
- [x] Oleadas con barra de progreso, “¡OLEADA MASIVA!”, victoria / derrota

## Fase 2 — Arte AAA por elemento (subagentes en paralelo)
- [x] Subagente A: modelos y animaciones de soldados
- [x] Subagente B: modelos y animaciones de zombis (incluye estados de daño: pierde casco, brazo, cabeza)
- [x] Subagente C: escenario (campo de batalla, búnker, trincheras, sacos, alambre, cielo, decorado)
- [x] VFX v1 (partículas GPU, escombros con física, ondas) — revisión AAA en Fase 3
- [x] (VFX AAA) (fogonazos, casquillos, explosiones, hielo, polvo, partículas de comida)
- [x] HUD, menús, banners, pausa, velocidad x2 (núcleo)
- [x] Subagente E: audio procedural (sfx + música) — **ronda 2 (23/12):** 3 agentes en paralelo (armas por soldado `sfx_armas.js`; voces de zombis, jefes y eventos de mundo `sfx_mundo.js`; música por mundo `batalla_N`/`oleada_N`, `jefe`, y rock/balada/metal reales en el Mundo 9), 2 revisores independientes (técnico y de diseño) y juez (`veredicto.md`); correcciones en dos paquetes (motor: voces que se detienen de verdad, presupuesto de nodos, modo liviano en celular, silencio al terminar, audio fuera del bundle principal; contenido: sonidos más baratos y menos chillones, sonidos que faltaban, Mundo 9 en la misma tonalidad con cambios a tempo). Página de prueba de oído: `/sonidos.html` (sólo en desarrollo).
  - Pendiente (diferido por el juez): melodía propia por mundo y sección de respiro; efectos musicales (guitarra, tambores) a tempo y en el acorde de la música; pares amigo/enemigo que suenan parecido (guitarrista vs estrella de rock, coloso vs cañón); detalles de sonido (lupa, escopeta, pimentero, bajista, doble gatillo, generador, groupie, ladrón); fundido de igual potencia; banco de pruebas offline configurable; variante liviana de la música de oleada para celular; reemplazar el "trombón triste" de la derrota.
  - Metas de rendimiento que quedaron cortas (menores): en modo liviano el pico de fuentes vivas es 206 (meta 120), casi todo música con 0,4 s de anticipación; el Mundo 9 renderiza ~10 % más lento que antes con los mismos eventos (contenido nuevo). En todos los mundos el reloj de audio mejoró (0,6–0,7 → 0,9–1,0).
  - **A probar de oído por el usuario** (nadie lo escuchó todavía; todo se validó con mediciones).

## Fase 3 — Bucle de revisión visual AAA
- [~] Por cada elemento: captura → revisor exigente independiente → comparación a ciegas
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
- [x] Mundo 2 (Ciudad en Ruinas): 10 niveles, zombis saltador/periódico/escudo/granadero/sargento/diablillo/globo — lógica ✔, arte HD de zombis ✔, arte HD de soldados ✔
- [x] Lote S2: francotirador, tirador_triple, muro_alto, abrojos, aplastador, bombardeo, ventilador, cañón — lógica ✔, arte HD ✔
- [x] Mundo 3 (Frente Nocturno): noche sin raciones del cielo, tumbas de guerra (bloquean, absorben balas, invocan zombis), luciérnagas
- [x] Lote S3: pinche, cadete, lanzallamas, espalda, escuadra (apilable), artillería, blindaje (sobre otro soldado), zapador, perro, fogata — lógica ✔, arte HD ✔
- [x] Zombis Mundo 3: excavador (túnel + ataca por detrás), paracaidista — lógica ✔, arte HD ✔
- [x] VFX AAA: partículas instanciadas, humo con contorno, explosiones, hielo, marcas de suelo
- [x] Escenario propio Mundo 2 (ciudad) y Mundo 3 (noche)
- [x] Mundo 4 (Desierto Táctico): tormentas de arena (zombis deslizándose), coloso/rapel/apisonadora/ladrón; 10 soldados (repostero, escopetero, electricista, brea, búnker tirador, antidisturbios, señuelo, aturdidor, picante, trampolín) — lógica ✔, arte HD ✔
- [x] Mundo 5 (Base Futurista): casillas de energía (la adrenalina activa en cadena los soldados del mismo color), robot/generador de escudos/dron/jetpack/mecha; 10 soldados (intendente, bengalero, comando estrella, lupa, sónico, ventisca, bomba fétida, láser, plasma, escudo de energía) — lógica ✔, arte HD ✔
- [x] Mundo 6 (Puerto Naval): marea que sube y baja (inunda columnas; los soldados sin balsa quedan sumergidos), flotador/buzo/surfista/ballenero/submarino; 10 soldados (balsa, red de pesca, arponera, lanza-anclas, bombero, torpedero, farero, mina naval, salvavidas, cocinero pescador) — lógica ✔, arte HD ✔
- [x] Mundo 7 (Frente Ártico): viento helado (3 ráfagas congelan a un soldado en un bloque de hielo; el calor lo evita y descongela), nieve; esquiador/cubito/criogénico/trineo/yeti; 10 soldados (estufa, sopa caliente, bolas de nieve, carámbano, lanza-ají, cañón de nieve, rompehielos, avalancha, iglú, quitanieves) — lógica ✔, arte HD ✔
- [x] Mundo 8 (Castillo Medieval-Militar): tumbas de armaduras; caballero/hechicero (convierte soldados en gallinas)/bufón (esquiva balas)/ariete/arquero; 10 soldados (ballestero, catapulta, caldero de aceite, trompetista real, médica, piquero, caballero, trampilla, alquimista, banquete real) — lógica ✔, arte HD ✔
- [x] Mundo 9 (Rock & Roll): la música cambia cada 22 s (rock: zombis más rápidos · balada: más lentos · metal: muerden más fuerte); punk/glam/breakdancer/groupie/estrella de rock (aturde a tus soldados); 10 soldados (guitarrista, baterista, DJ, amplificador, bajista, valla, pirotecnia, soprano, cañón de confeti, roadie) — lógica ✔, arte HD ✔
- [x] Jefes Zombot: aparece a mitad del último nivel de cada mundo; ocupa las 5 filas, barra de vida, ataques (invoca zombis, misil a un soldado, ataque temático por mundo: rayo de fuego, congelar fila, convertir en gallinas, aturdir…); arte final: 9 mechas distintos (orugas, piernas, 6 patas, propulsores, tentáculos) en `models/zombies/_zombot_kit.js` + `_zb_a/b/c.js` — revisado (ronda 1); encuadre corregido (el jefe caminaba de espaldas y quedaba medio fuera de pantalla), aviso con anillos donde caen los zombis invocados
- [x] Arte HD de soldados y zombis de todos los mundos (ya no queda ningún modelo provisional)
- [x] Escenario propio para cada uno de los 9 mundos

## Fase 4b — Contenido ampliado (versión original del roadmap)
- [x] Más soldados: Muro de Sacos, Dinamitero, Mina Topo, Lanzallamas, Francotirador, Cabo Espalda-con-Espalda
- [x] Más zombis: Paracaidista, Lector de Partes de Guerra (periódico), Zombi Dron, Zombi Excavador
- [x] Zombi Tanque → pasó a los jefes Zombot (Fase 4)
- [x] Mundos: Trinchera, Desierto Táctico, Base Futurista
- [x] Mapa de niveles, desbloqueo de soldados, guardado de progreso en backend

## Fase 5 — Pulido final
- [x] Selección de tropas: tarjetas a todo color (sin el velo de recarga) y descripción visible por delante
- [x] **Celular (12/12/2026):** interfaz escalada a la pantalla, aviso "¡Girá el celular!" en vertical, pantalla completa + horizontal al primer toque, descripción de soldados al tocar en la selección, raciones más fáciles de tocar, cámara que se abre en pantallas angostas, calidad gráfica reducida en táctiles (resolución, sombras, MSAA). Publicable en Vercel (carpeta `frontend`, el progreso queda guardado en cada dispositivo)
- [x] **Rendimiento (16/12/2026):** optimizador automático de modelos (`models/optimizar.js`): cada personaje se sondea (acciones, daño, desprendimientos) y sus piezas se juntan en pocas mallas con esqueleto; colores lisos horneados en vértices; partes que se caen y etapas de daño con su propio esqueleto. Detalle de geometría por calidad (`core/three-lod.js`). Retratos pre-generados en `public/retratos/` (`node tools/retratos.mjs`, con el juego servido) en vez de renderizarlos al cargar — era lo que dejaba el celular colgado. Modelos del nivel preparados antes de empezar (y guardados en el navegador), música programada con más margen. Escena de prueba (38 soldados + 25 zombis): 17.229 → ~2.400 draw calls, 105 → ~43 ms de render
- [x] Raciones un 20% más rápidas (cocineros y cielo): `ECONOMIA.ritmoRaciones = 0.8`
- [x] **PWA instalable** (manifiesto, service worker, ícono para Android hecho con la cara de un personaje del juego) — ícono final del juez ✔ (19/12)
- [x] Opciones de gráficos/audio en el menú (19/12)
- [x] Balance de dificultad (bots, 2 rondas), tutorial con humor del Día 1, pantalla de carga con consejos (19-20/12)
- [x] Selector de dificultad Fácil / Normal / Difícil (23/12, ver arriba)
- [ ] Pasada final de revisión AAA completa

---
## Herramientas de QA
- `tools/captura.mjs` — captura de cualquier vista del visor/juego
- `tools/prueba.mjs` — escena de combate forzada con capturas
- `tools/bot.mjs` — bot que juega el nivel completo jugando al azar (valida el flujo)
- `tools/bot_balance.mjs` — bot con estrategia que recorre niveles y reporta victorias/derrotas (balance)
- `tools/bot_duelo.mjs` — duelos aislados soldado contra zombi
- `tools/jefes.mjs` — capturas de los jefes Zombot en partida
- `tools/retratos.mjs` — genera los retratos de `public/retratos/`
- `tools/icono.mjs` — genera los íconos de la PWA

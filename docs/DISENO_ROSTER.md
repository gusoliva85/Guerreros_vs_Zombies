# Diseño del roster — Guerreros vs Zombis

Objetivo: cubrir **todas las mecánicas** del género tower defense de carriles (incluidas todas las que existen
en el referente del género) con personajes **originales**: cada soldado tiene nombre, diseño, humor y animaciones
propias. Cuando dos mecánicas del referente son casi idénticas (mismo efecto con números distintos), se fusionan
en un soldado o se convierten en su **mejora** (ver §4), para que cada tarjeta sea una decisión estratégica distinta.

Columnas: **ID** · **Nombre** · **Mecánica** · **Coste** · **Recarga** (R: rápida 7.5 s, M: media 20 s, L: lenta 30 s, MX: muy lenta 50 s) · **Mundo de desbloqueo**.

## 1. Soldados

### 1.1 Economía (generadores de raciones)
| ID | Nombre | Mecánica | Coste | Rec. | Mundo |
|---|---|---|---|---|---|
| cocinero | Cabo Cucharón | +25 cada 24 s | 50 | R | 1 |
| cocinero_doble | Hermanos Sartén | +50 cada 24 s (dos cocineros gemelos) | 125 | R | 1 |
| pinche | Pinche Novato | Barato: +15 al principio, crece y pasa a +25 y luego +50 | 25 | R | 2 |
| cantinera | Sargento Cantimplora | +75 cada 30 s pero 1.5 casillas de vida baja | 75 | R | 3 |
| repostero | Repostero Explosivo | Los zombis que lo muerden sueltan raciones | 50 | R | 4 |
| intendente | Intendente Medallas | Potencia a los generadores adyacentes (+50 %) | 150 | M | 5 |
| camion_comida | Camión de Comida | Instantáneo: +75 al colocarlo y se va | 25 | L | 6 |
| criollo_nocturno | Vigía Nocturno | Genera "energía de sombra" que potencia soldados nocturnos | 100 | R | 7 |

### 1.2 Tiradores en línea recta
| ID | Nombre | Mecánica | Coste | Rec. | Mundo |
|---|---|---|---|---|---|
| pistolero | Soldado Gatillo | 1 bala 20 dmg / 1.4 s | 100 | R | 1 |
| doble_gatillo | Doble Gatillo | 2 balas por disparo (dos pistolas) | 200 | R | 1 |
| ametrallador | Sargento Ráfaga | Ráfaga de 4 balas | 250 | R | 2 |
| tirador_triple | Tiradora Tridente | Dispara en su fila y las dos adyacentes | 325 | R | 2 |
| espalda | Cabo Espalda-con-Espalda | 1 adelante + 2 atrás (contra zombis que aparecen detrás) | 125 | R | 3 |
| escuadra | Escuadra Apilable | Se apila hasta 5 soldados en la misma casilla, cada uno dispara | 125 | R | 3 |
| escopetero | Escopetero Rústico | Disparo con empuje hacia atrás | 175 | R | 4 |
| bengalero | Bengalero | Balas incendiarias (daño en área pequeña, derrite hielo) | 175 | R | 5 |
| quimico | Químico Verde | Balas tóxicas: daño continuo | 150 | R | 6 |
| laser | Técnico Láser | Rayo que atraviesa toda la fila | 200 | R | 7 |
| francotirador | Francotiradora Ojo-Fino | Bala perforante de largo alcance; derriba voladores | 150 | R | 2 |
| electricista | Electricista Chispa | Rayo encadenado a 3 zombis; derriba voladores | 125 | R | 4 |
| cadete | Cadete Gratis | Gratis, alcance de 3 casillas, se retira tras un tiempo | 0 | R | 3 |
| lanzallamas | Lanzallamas Toasty | Llama perforante de 4 casillas | 150 | R | 3 |
| estrella | Comando Estrella | Disparo en 5 direcciones | 125 | R | 5 |
| bumeran | Bumeranero | Bumerán que golpea a 3 y vuelve (daña al volver) | 175 | R | 1 |
| diagonal | Rotor Diagonal | Dispara en 4 diagonales | 150 | R | 6 |
| teledirigido | Operador de Misiles | Misiles que buscan al zombi más peligroso; derriba voladores | 250 | R | 6 |
| cañonero | Cañonero Manual | Haces clic para disparar un cañonazo enorme; recarga larga | 400 | M | 2 |
| artillero_remoto | Artillería por Radio | Clic en cualquier casilla para bombardearla | 500 | M | 8 |
| plasma | Cargador de Plasma | Carga y dispara una bola de plasma que aturde | 350 | R | 8 |
| lupa | Señalero Espejo | Concentra la luz: rayo potente que cuesta 25 raciones por disparo | 50 | R | 5 |
| aguijon | Torreta Alternante | Dispara si está en las columnas de atrás; se vuelve muro en las de delante | 125 | R | 7 |
| sanguijuela | Hostigador | Gana daño con cada disparo seguido al mismo zombi | 175 | R | 9 |

### 1.3 Lanzadores (parábola, ignoran escudos frontales)
| ID | Nombre | Mecánica | Coste | Rec. | Mundo |
|---|---|---|---|---|---|
| mortero | Coronel Parábola | Obús 40 dmg | 100 | R | 1 |
| pegamento | Lanzador de Pegamento | Alterna granos de metralla y pegotes que aturden | 100 | R | 1 |
| artilleria | Artillería Pesada | Proyectil enorme con salpicadura | 300 | R | 3 |
| artilleria_hielo | Artillería Glacial | Salpicadura + congela | 500 | R | 6 |
| lanza_picante | Artillero Picante | Salpicadura de fuego, quita congelación a los aliados | 250 | R | 6 |
| savia | Lanzador de Brea | Charcos pegajosos que ralentizan | 100 | R | 4 |
| granadero | Granadera Racimo | Granada que se divide en submuniciones | 175 | R | 7 |
| mortero_nocturno | Mortero Nocturno | Más daño en mundos nocturnos | 150 | R | 7 |

### 1.4 Hielo y control
| ID | Nombre | Mecánica | Coste | Rec. | Mundo |
|---|---|---|---|---|---|
| bazuca | Cabo Escarcha | Cohete de hielo que estalla y ralentiza | 175 | R | 1 |
| granada_hielo | Granada Polar | Instantánea: congela al zombi de la casilla | 0 | M | 1 |
| ventisca | Ventilador de Ventisca | Instantáneo: empuja la fila hacia atrás y congela | 175 | M | 5 |
| congelador | Congelador Total | Instantáneo: congela todo el campo | 125 | L | 6 |
| aturdidor | Granada Aturdidora | Aturde a los zombis que lo pisan | 100 | M | 4 |
| relojero | Relojero Temporal | Instantáneo: retrasa a todos los zombis unos segundos atrás | 150 | L | 9 |
| ralentizador | Campo de Gravedad | Ralentiza a todos los zombis del campo un tiempo | 100 | M | 8 |

### 1.5 Defensa (muros)
| ID | Nombre | Mecánica | Coste | Rec. | Mundo |
|---|---|---|---|---|---|
| sacos | Muro de Sacos | 4000 de vida | 50 | L | 1 |
| muro_alto | Muro de Hormigón | 8000; bloquea saltadores y paracaidistas | 125 | L | 2 |
| escudo_energia | Escudo Holográfico | Se regenera; resiste explosiones | 75 | L | 8 |
| busnker_tirador | Búnker con Tirador | Muro que también dispara | 125 | L | 4 |
| alambrada | Alambrada Eléctrica | Muro que daña a quien la muerde | 125 | L | 6 |
| antidisturbios | Antidisturbios | Muro que empuja a los zombis al recibir golpes | 100 | L | 4 |
| señuelo | Señuelo Inflable | Atrae zombis de las filas vecinas | 150 | L | 4 |
| blindaje | Blindaje Portátil | Se coloca ENCIMA de otro soldado y lo protege | 125 | L | 3 |
| bomba_fetida | Bomba Fétida | Al morderla, el zombi cambia de fila | 50 | R | 5 |
| muro_explosivo | Muro Explosivo | Explota al ser destruido | 125 | L | 7 |

### 1.6 Instantáneos y trampas
| ID | Nombre | Mecánica | Coste | Rec. | Mundo |
|---|---|---|---|---|---|
| dinamitero | Dinamitero Chispas | Explosión 3×3 | 150 | L | 1 |
| bombardeo | Bombardeo de Línea | Fuego en toda la fila | 125 | L | 2 |
| aplastador | Luchador Aplastador | Salta y aplasta al zombi de delante | 50 | L | 2 |
| atomica | Bomba "Mini-Nuke" | Destruye todo en gran radio; deja cráter | 125 | MX | 7 |
| mina | Mina Topo | Tarda en armarse, explota al ser pisada | 25 | M | 1 |
| abrojos | Cama de Abrojos | Daña a los que pasan; revienta vehículos | 100 | R | 2 |
| pinchos_acero | Pinchos de Acero | Abrojos reforzados (mejora: se colocan sobre abrojos) | 125 | R | 4 |
| trampolin | Trampolín | Lanza al primer zombi a la entrada | 50 | M | 3 |
| picante | Ración Picante | El zombi que la come queda aturdido por gases | 50 | M | 4 |
| ventilador | Ventilador Industrial | Expulsa a todos los voladores | 100 | M | 3 |
| zapador | Zapador | Elimina obstáculos (escombros, tumbas, trincheras) | 75 | R | 3 |
| hipnotizador | Hipnotizador Espiral | El zombi que lo muerde pasa a tu bando | 75 | L | 7 |
| iman | Imán Gigante | Arranca cascos, escudos y armas metálicas | 100 | M | 7 |
| buzo | Buzo Táctico | (Agua) Arrastra al zombi al fondo | 25 | L | 6 |
| tunel | Raíz de Escape | Teletransporta al zombi a otra fila | 50 | M | 8 |
| camuflado | Comando Camuflado | Oculto bajo tierra, ataca al zombi que pasa por encima | 50 | R | 9 |

### 1.7 Cuerpo a cuerpo
| ID | Nombre | Mecánica | Coste | Rec. | Mundo |
|---|---|---|---|---|---|
| boxeador | Boxeador Puñetazo | Golpes rápidos delante y detrás | 150 | R | 1 |
| perro | Perro de Guerra Mordiscón | Se traga un zombi entero y luego mastica | 150 | R | 3 |
| sonico | Altavoz Sónico | Onda 3×3 alrededor | 150 | R | 5 |
| latigo | Látigo Wasabi | Latigazo rápido a corta distancia | 125 | R | 6 |
| bestia | Mascota Kiwi | Crece al recibir mejoras | 175 | R | 8 |
| cabezazo | Cabezazo | Golpe de cabeza aéreo a un zombi lejano | 150 | R | 9 |

### 1.8 Apoyo y especiales
| ID | Nombre | Mecánica | Coste | Rec. | Mundo |
|---|---|---|---|---|---|
| fogata | Fogata de Campaña | Las balas que la atraviesan se vuelven incendiarias | 175 | R | 3 |
| balsa | Balsa Hinchable | Permite colocar soldados en carriles de agua | 25 | R | 6 |
| clon | Doble de Riesgo | Copia de cualquier otra tarjeta | = | = | 8 |
| maceta | Plataforma de Despliegue | Permite colocar en tejados / superficies especiales | 25 | R | 9 |

> **Total: ~90 soldados.** Las variantes del referente que sólo cambian números (versiones "primigenias",
> "lunares", etc.) se convierten en **mejoras de rango** de estos soldados (§4) en vez de tarjetas duplicadas.

## 2. Zombis (nacidos de la guerra)
| ID | Nombre | Mecánica | Mundo |
|---|---|---|---|
| recluta | Zombi Recluta | Básico | 1 |
| casco | Zombi con Casco | Armadura media | 1 |
| blindado | Zombi Blindado | Armadura pesada (lata de munición) | 1 |
| abanderado | Zombi Abanderado | Anuncia oleada masiva, rápido | 1 |
| pertiga | Zombi Saltador | Salta al primer soldado | 2 |
| periodico | Zombi del Parte de Guerra | Al romperle el periódico se enfurece y corre | 2 |
| antidisturbios_z | Zombi con Escudo | Escudo frontal (los lanzadores lo ignoran) | 2 |
| quarterback | Zombi Granadero Blindado | Rápido y muy blindado | 3 |
| sargento_z | Zombi Sargento Instructor | Invoca reclutas a su alrededor | 3 |
| diablillo | Zombi Mascota (Diablillo) | Pequeño y rapidísimo | 3 |
| coloso | Zombi Coloso | Gigante, aplasta, lanza diablillos al perder vida | 4 |
| rapel | Zombi Rapel | Baja de un helicóptero y se lleva un soldado | 4 |
| apisonadora | Zombi Apisonadora | Aplasta soldados, deja asfalto; los abrojos lo revientan | 4 |
| zapador_z | Zombi Zapador | Excava y aparece en la columna izquierda | 5 |
| globo | Zombi en Globo Sonda | Vuela por encima de todo | 3 |
| jetpack | Zombi Jetpack | Vuela rápido salteando soldados | 8 |
| paracaidista | Zombi Paracaidista | Cae del cielo en medio del campo | 5 |
| ladron | Zombi Ladrón de Raciones | Roba las raciones del suelo | 5 |
| antorcha | Zombi Incendiario | Quema al soldado de delante | 5 |
| sarcofago | Zombi Momia Blindada | Armadura de sarcófago (tanque de chatarra) | 5 |
| caravana | Caravana de Escudos | Fila de zombis con placas | 5 |
| levantatumbas | Zombi Excavatumbas | Crea escombros/obstáculos en el campo | 5 |
| pianista | Zombi Músico de Banda | Hace cambiar de fila a todos | 6 |
| gallinas | Zombi Criador de Palomas | Suelta palomas zombi rápidas | 6 |
| dinamitero_z | Zombi Minero | Corre a la izquierda y camina hacia atrás | 6 |
| surfista | Zombi Lancha | Avanza por el agua y salta | 6 |
| pulpo | Zombi Buzo | Inmoviliza a un soldado | 6 |
| gaviota | Zombi Gaviota Dron | Vuela y se lleva soldados | 6 |
| bloque_hielo | Zombi Empujahielo | Empuja bloques de hielo que protegen | 6 |
| yeti | Zombi Yeti del Frente Ártico | Raro, suelta recompensas | 6 |
| cazador | Zombi Cazador Ártico | Lanza bolas de nieve que congelan soldados | 6 |
| comadreja | Zombi con Comadrejas | Suelta varias criaturas al morir | 6 |
| bufon | Zombi Malabarista | Devuelve proyectiles | 7 |
| caballero | Zombi Caballero | Armadura de placas | 7 |
| mago | Zombi Hechicero | Convierte soldados en ovejas | 7 |
| rey | Zombi General | Convierte a otros en caballeros | 7 |
| robocono | Zombi Robot | Armadura robótica pesada | 8 |
| escudo_energia_z | Zombi Generador de Escudo | Proyecta escudos de energía | 8 |
| bot_insecto | Zombi Dron Insecto | Volador futurista | 8 |
| mecha | Zombi Mecha Granadero | Empuja soldados hacia atrás | 8 |
| disco | Zombi Disco-Jetpack | Transporta jetpacks | 8 |
| punk / roquero | Zombi Roquero | Patea soldados hacia atrás; potencia a otros con música | 9 |
| arcade | Zombi Recreativa | Empuja una máquina que lanza zombis | 9 |
| boss | **Zombot** de cada mundo | Jefe final de mundo con fases | todos |

Zombis "brillantes" (aura verde) sueltan una **Inyección de Adrenalina** al morir.

## 3. Sistemas
- **Inyección de Adrenalina** (equivalente al "plant food"): se arrastra sobre un soldado y activa su **súper habilidad** única (cada soldado tiene una).
- **Selección de tropas** antes de cada nivel: elegís N soldados (6 al inicio, hasta 8 con mejoras). Te muestra qué zombis vienen.
- **Progresión**: mapa de campaña por mundos; cada nivel ganado desbloquea un soldado o una mejora. Guardado en el backend.
- **Rangos (mejoras)**: cada soldado sube de rango con medallas (más vida / daño / variantes cosméticas). Aquí viven las variantes "primigenias".
- **Mundos** (mecánica propia cada uno):
  1. **Trinchera** (día) — básico.
  2. **Ciudad en Ruinas** — escombros que bloquean.
  3. **Frente Nocturno** — sin raciones del cielo; tumbas/escombros; soldados nocturnos baratos.
  4. **Desierto Táctico** — tormentas de arena, tesoros.
  5. **Base Futurista** — casillas de energía que potencian.
  6. **Puerto Naval** — carriles de agua (balsas), marea.
  7. **Frente Ártico** — viento helado congela soldados; fogatas.
  8. **Castillo Medieval-Militar** — reproducción por zombis caballeros/hechiceros.
  9. **Era Rock & Roll (Base de la Banda)** — la música altera a los zombis.
- **Mini-tanque** por carril; en el agua, **lancha** de emergencia.

## 4. Orden de implementación (lotes)
1. Motor data-driven de comportamientos (disparo, lanzamiento, instantáneo, muro, generador, cuerpo a cuerpo, apoyo, apilado, sobre-otro) + estados de zombi (volar, saltar, escudo, excavar, invocar, robar, etc.).
2. Lote S1 — Mundo 1 completo: cocinero_doble, doble_gatillo, bumeran, pegamento, granada_hielo, sacos, dinamitero, mina, boxeador.
3. Selección de tropas, mapa de campaña, desbloqueos y guardado.
4. Lote Z1 — zombis del mundo 2–3; Lote S2 — soldados del mundo 2–3.
5. Siguientes mundos en orden, cada uno: mecánica del mundo + soldados + zombis + jefe.

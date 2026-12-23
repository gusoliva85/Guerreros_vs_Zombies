// Datos de juego: soldados, zombis y niveles. Tiempos en segundos, distancias en casillas.

export const ECONOMIA = {
  racionesIniciales: 50,
  valorRacion: 25,
  caidaCielo: { primera: 7, intervaloMin: 11, intervaloMax: 14 }, // × ritmoRaciones (0.9) → 1.ª a los 6.3 s, después cada 9.9-12.6 s
  vidaRacionSuelo: 10, // segundos antes de desaparecer
  // Multiplicador de los tiempos de raciones (cocineros y caída del cielo): 0.9 → cocinero cada 21.6 s.
  // Historia: 0.8 en diciembre (demasiadas raciones: el usuario terminaba niveles con 6000); 1 el 23/12 (el bot perdía
  // casi todo Normal); 0.9 = punto medio acordado con el usuario.
  ritmoRaciones: 0.9,
};

// Dificultad de la campaña (se elige al empezarla y queda fija). Multiplicadores sobre el juego base de este archivo:
// vida (de zombis y jefes: divide el daño recibido) · velocidad (de zombis) · zombis (presupuesto de cada oleada)
// primera (segundos extra antes de la 1.ª oleada) · raciones (iniciales) · ritmo (raciones más seguido: cocineros y cielo)
// mordida (daño de la mordida de los zombis).
// 23/12 (con el usuario): el Normal anterior (zombis ×0.85, cielo cada 7-10 s, 30 s de espera) era demasiado fácil y el
// juego base sin descuentos (×1, cielo cada 11-15 s, 20 s) demasiado duro: Normal quedó en el medio.
// 1.ª oleada: Fácil 35 s · Normal 25 s · Difícil 20 s (el Día 1 de cada mundo, +10 s).
export const DIFICULTAD = {
  facil: { nombre: 'Fácil', icono: '🌱', desc: 'Para conocer el frente con calma: zombis más blandos y lentos, más raciones.', vida: 0.8, velocidad: 0.9, zombis: 0.8, mordida: 0.8, primera: 10, raciones: 1.25, ritmo: 1.1 },
  normal: { nombre: 'Normal', icono: '🎖', desc: 'La experiencia pensada: exigente pero justa.', vida: 0.92, velocidad: 0.97, zombis: 0.92, mordida: 1, primera: 0, raciones: 1, ritmo: 1 },
  dificil: { nombre: 'Difícil', icono: '💀', desc: 'Zombis más duros, rápidos, numerosos y con mordida más fuerte. Ganar da medalla dorada.', vida: 1.1, velocidad: 1.08, zombis: 1.1, mordida: 1.2, primera: -5, raciones: 1, ritmo: 1 },
};
export const ORDEN_DIFICULTAD = ['facil', 'normal', 'dificil'];

// tipo → lógica en comportamientos.js. recarga: R 7.5 · M 20 · L 30 · MX 50
export const SOLDADOS = {
  cocinero: {
    tipo: 'generador', nombre: 'Cabo Cucharón', rol: 'Cocinero de campaña',
    desc: 'Prepara raciones de combate para pagar más tropas. Nadie sabe qué lleva la hamburguesa.',
    coste: 50, recarga: 7.5, vida: 300,
    produce: { primera: 7, intervalo: 24, valor: 25 },
  },
  cocinero_doble: {
    tipo: 'generador', nombre: 'Hermanos Sartén', rol: 'Cocina doble',
    desc: 'Dos cocineros gemelos, el doble de raciones. Discuten todo el día sobre la sal.',
    coste: 125, recarga: 7.5, vida: 300,
    produce: { primera: 7, intervalo: 24, valor: 50 },
  },
  pistolero: {
    tipo: 'tirador', nombre: 'Soldado Gatillo', rol: 'Tirador',
    desc: 'Un disparo cada vez. Su casco le queda grande, su valor también.',
    coste: 100, recarga: 7.5, vida: 300,
    disparo: { tipo: 'bala', intervalo: 1.4, danio: 25, rafaga: 1 },
  },
  doble_gatillo: {
    tipo: 'tirador', nombre: 'Doble Gatillo', rol: 'Pistolero doble',
    desc: 'Una pistola en cada mano y ninguna duda en la cabeza. Dos balas por disparo.',
    coste: 200, recarga: 7.5, vida: 300,
    disparo: { tipo: 'bala', intervalo: 1.4, danio: 25, rafaga: 2, separacion: 0.16 },
  },
  ametrallador: {
    tipo: 'tirador', nombre: 'Sargento Ráfaga', rol: 'Ametrallador',
    desc: 'Cuatro balas por ráfaga. Dice que es "para estar seguro".',
    coste: 250, recarga: 7.5, vida: 300,
    disparo: { tipo: 'bala', intervalo: 1.4, danio: 20, rafaga: 4, separacion: 0.09 },
  },
  bumeran: {
    tipo: 'tirador', nombre: 'Bumeranero', rol: 'Lanzador de bumerán',
    desc: 'Su bumerán atraviesa hasta 3 zombis y vuelve golpeándolos otra vez. Siempre lo atrapa... casi.',
    coste: 175, recarga: 7.5, vida: 300,
    disparo: { tipo: 'bumeran', intervalo: 2.0, danio: 24, objetivos: 3, rafaga: 1 },
  },
  mortero: {
    tipo: 'lanzador', nombre: 'Coronel Parábola', rol: 'Artillero',
    desc: 'Lanza obuses por encima de todo. Aprendió balística antes que a caminar.',
    coste: 100, recarga: 7.5, vida: 300,
    disparo: { tipo: 'obus', intervalo: 2.9, danio: 50, rafaga: 1 },
  },
  pegamento: {
    tipo: 'lanzador', nombre: 'Lanzador de Pegamento', rol: 'Artillero pegajoso',
    desc: 'Lanza metralla y, de vez en cuando, un pegote que deja al zombi pegado al suelo.',
    coste: 100, recarga: 7.5, vida: 300,
    disparo: { tipo: 'obus', variante: 'pegote', intervalo: 2.9, danio: 25, danioPegote: 50, probPegote: 0.25, aturde: 4, rafaga: 1 },
  },
  bazuca: {
    tipo: 'tirador', nombre: 'Cabo Escarcha', rol: 'Criogénico',
    desc: 'Su cohete estalla en hielo: daña y ralentiza a los zombis cercanos.',
    coste: 175, recarga: 7.5, vida: 300,
    disparo: { tipo: 'cohete_hielo', intervalo: 1.4, danio: 24, salpicadura: 10, radio: 0.75, ralentizar: 10, rafaga: 1 },
  },
  granada_hielo: {
    tipo: 'trampa_hielo', nombre: 'Granada Polar', rol: 'Trampa de hielo',
    desc: 'Gratis. El primer zombi que la pisa queda congelado como un helado de cuartel.',
    coste: 0, recarga: 20, vida: 300, congela: 10,
  },
  sacos: {
    tipo: 'muro', nombre: 'Muro de Sacos', rol: 'Defensa',
    desc: 'Sacos terreros con un soldado escondido detrás. Aguanta mordiscos durante muchísimo tiempo.',
    coste: 50, recarga: 30, vida: 4000,
  },
  dinamitero: {
    tipo: 'explosivo', nombre: 'Dinamitero Chispas', rol: 'Explosivo instantáneo',
    desc: 'Enciende la mecha, grita "¡CUERPO A TIERRA!" y vuela todo lo que haya en 3×3.',
    coste: 150, recarga: 30, vida: 300,
    explosivo: { mecha: 1.0, danio: 1800, radioX: 1.5, radioFilas: 1 },
  },
  mina: {
    tipo: 'mina', nombre: 'Mina Topo', rol: 'Trampa explosiva',
    desc: 'Barata pero lenta: tarda en enterrarse. Una vez armada, el primer zombi que la pisa sale volando.',
    coste: 25, recarga: 20, vida: 300,
    mina: { armado: 14, danio: 1800 },
  },
  boxeador: {
    tipo: 'cuerpo', nombre: 'Boxeador Puñetazo', rol: 'Cuerpo a cuerpo',
    desc: 'Golpes rapidísimos a los zombis que tiene delante y detrás. Nunca perdió un asalto.',
    coste: 150, recarga: 7.5, vida: 300,
    cuerpo: { intervalo: 0.3, danio: 13, adelante: 1.3, atras: 1.2 },
  },
  francotirador: {
    tipo: 'tirador', nombre: 'Francotiradora Ojo-Fino', rol: 'Francotiradora antiaérea',
    desc: 'Su bala atraviesa a todos los zombis de la fila y revienta globos. Nunca falla (dice ella).',
    coste: 150, recarga: 7.5, vida: 300,
    disparo: { tipo: 'bala', intervalo: 1.9, danio: 30, rafaga: 1, perfora: true, antiaereo: true, velocidad: 14 },
  },
  tirador_triple: {
    tipo: 'tirador', nombre: 'Tiradora Tridente', rol: 'Fuego en tres filas',
    desc: 'Tres cañones, tres filas, cero excusas.',
    coste: 325, recarga: 7.5, vida: 300,
    disparo: { tipo: 'bala', intervalo: 1.4, danio: 20, rafaga: 1, filas: [-1, 0, 1] },
  },
  muro_alto: {
    tipo: 'muro', nombre: 'Muro de Hormigón', rol: 'Defensa pesada',
    desc: 'El doble de resistente que los sacos, y tan alto que ningún zombi puede saltarlo.',
    coste: 125, recarga: 30, vida: 8000, bloqueaSaltos: true,
  },
  abrojos: {
    tipo: 'abrojos', nombre: 'Cama de Abrojos', rol: 'Trampa de daño',
    desc: 'Pinchos de acero en el suelo: los zombis la pisan sin poder comerla y se lastiman los pies.',
    coste: 100, recarga: 7.5, vida: 300, abrojos: { danio: 20, intervalo: 1 },
  },
  aplastador: {
    tipo: 'aplastador', nombre: 'Luchador Aplastador', rol: 'Aplastamiento',
    desc: 'Pesa como un tanque. Salta sobre el primer zombi que se acerca y lo deja como una estampilla.',
    coste: 50, recarga: 30, vida: 300, aplasta: { danio: 1800, alcance: 1.3 },
  },
  bombardeo: {
    tipo: 'explosivo', nombre: 'Bombardeo de Línea', rol: 'Ataque aéreo de fila',
    desc: 'Pide por radio un bombardeo que incendia TODA la fila. El radio es de juguete, el bombardeo no.',
    coste: 125, recarga: 30, vida: 300,
    explosivo: { mecha: 1.0, danio: 1800, radioX: 6, radioFilas: 0, linea: true },
  },
  ventilador: {
    tipo: 'ventilador', nombre: 'Ventilador Industrial', rol: 'Antiaéreo instantáneo',
    desc: 'Un ventilador de hangar que se lleva volando a todos los zombis en el aire.',
    coste: 100, recarga: 20, vida: 300,
  },
  canon: {
    tipo: 'canon', nombre: 'Cañonero Manual', rol: 'Artillería a demanda',
    desc: 'Tocalo cuando esté cargado y elegí dónde cae el cañonazo: arrasa 3×3.',
    coste: 400, recarga: 20, vida: 300, canon: { carga: 10, danio: 300, radioX: 1.4, radioFilas: 1 },
  },
  // ---------- Mundo 3: Frente Nocturno ----------
  pinche: {
    tipo: 'generador', nombre: 'Pinche Novato', rol: 'Ayudante de cocina',
    desc: 'Barato y pequeño: primero da raciones chiquitas; al minuto crece y cocina como un cabo.',
    coste: 25, recarga: 7.5, vida: 300, produce: { primera: 7, intervalo: 24, valor: 15, crece: { t: 60, valor: 25 } },
  },
  cadete: {
    tipo: 'tirador', nombre: 'Cadete Gratis', rol: 'Tirador de corto alcance',
    desc: 'Gratis y valiente, pero su pistola de juguete llega a 3 casillas. Se retira a dormir al rato.',
    coste: 0, recarga: 7.5, vida: 300, vidaUtil: 70,
    disparo: { tipo: 'bala', intervalo: 1.4, danio: 20, rafaga: 1, alcance: 3 },
  },
  lanzallamas: {
    tipo: 'llama', nombre: 'Lanzallamas Toasty', rol: 'Llama perforante',
    desc: 'Chamusca a TODOS los zombis en 4 casillas. Cocina mejor que el Cabo Cucharón.',
    coste: 150, recarga: 7.5, vida: 300, llama: { intervalo: 1.6, danio: 20, alcance: 4.3 },
  },
  espalda: {
    tipo: 'tirador', nombre: 'Cabo Espalda-con-Espalda', rol: 'Tirador bidireccional',
    desc: 'Dispara hacia adelante y dos veces hacia atrás. Nadie lo sorprende por la espalda.',
    coste: 125, recarga: 7.5, vida: 300,
    disparo: { tipo: 'bala', intervalo: 1.4, danio: 20, rafaga: 1, atras: 2 },
  },
  escuadra: {
    tipo: 'tirador', nombre: 'Escuadra Apilable', rol: 'Tiradores apilables',
    desc: 'Poné más en la misma casilla: hasta 5 soldados, uno encima del otro, disparando juntos.',
    coste: 125, recarga: 7.5, vida: 300, apilable: 5,
    disparo: { tipo: 'bala', intervalo: 1.4, danio: 20, rafaga: 1 },
  },
  artilleria: {
    tipo: 'lanzador', nombre: 'Artillería Pesada', rol: 'Obús con salpicadura',
    desc: 'Un obús descomunal que daña a todos los zombis cercanos al impacto.',
    coste: 300, recarga: 7.5, vida: 300,
    disparo: { tipo: 'obus', intervalo: 2.9, danio: 80, salpicadura: 26, rafaga: 1 },
  },
  blindaje: {
    tipo: 'blindaje', nombre: 'Blindaje Portátil', rol: 'Protección',
    desc: 'Se coloca SOBRE otro soldado: una coraza de acero que se come los mordiscos primero.',
    coste: 125, recarga: 30, vida: 4000,
  },
  zapador: {
    tipo: 'zapador', nombre: 'Zapador', rol: 'Retira obstáculos',
    desc: 'Se coloca sobre una tumba de guerra y la desarma con la pala. Trabajo sucio, pero alguien tiene que hacerlo.',
    coste: 75, recarga: 7.5, vida: 300,
  },
  perro: {
    tipo: 'perro', nombre: 'Perro de Guerra Mordiscón', rol: 'Devorador',
    desc: 'Se traga un zombi entero de un bocado... y tarda 40 segundos en masticarlo.',
    coste: 150, recarga: 7.5, vida: 300, perro: { alcance: 1.6, masticar: 40 },
  },
  fogata: {
    tipo: 'fogata', nombre: 'Fogata de Campaña', rol: 'Apoyo incendiario',
    desc: 'Las balas que la atraviesan salen en llamas y hacen el doble de daño. Y calienta las manos.',
    coste: 175, recarga: 7.5, vida: 300,
  },
  // ---------- Mundo 4: Desierto Táctico ----------
  repostero: {
    tipo: 'repostero', nombre: 'Repostero Explosivo', rol: 'Generador por mordiscos',
    desc: 'Cada vez que un zombi lo muerde, salen volando raciones de su delantal. Le duele, pero cocina.',
    coste: 50, recarga: 7.5, vida: 600,
  },
  escopetero: {
    tipo: 'tirador', nombre: 'Escopetero Rústico', rol: 'Disparo con empuje',
    desc: 'Su escopeta de dos caños empuja a los zombis hacia atrás. Y le despeina el bigote.',
    coste: 175, recarga: 7.5, vida: 300,
    disparo: { tipo: 'bala', intervalo: 1.6, danio: 30, rafaga: 1, empuje: 0.5 },
  },
  electricista: {
    tipo: 'electricista', nombre: 'Electricista Chispa', rol: 'Rayo encadenado',
    desc: 'Lanza un rayo que salta entre 3 zombis. Alcanza a los voladores. Nunca leyó el manual.',
    coste: 125, recarga: 7.5, vida: 300, rayo: { intervalo: 1.6, danio: 20, saltos: 3, alcance: 9 },
  },
  brea: {
    tipo: 'lanzador', nombre: 'Lanzador de Brea', rol: 'Charcos que ralentizan',
    desc: 'Lanza pegotes de brea caliente que dejan un charco: los zombis que lo pisan van en cámara lenta.',
    coste: 100, recarga: 7.5, vida: 300,
    disparo: { tipo: 'obus', variante: 'brea', intervalo: 2.9, danio: 20, charco: 8, rafaga: 1 },
  },
  bunker_tirador: {
    tipo: 'tirador', nombre: 'Búnker con Tirador', rol: 'Muro que dispara',
    desc: 'Un búnker de hormigón con un tirador adentro: aguanta como un muro y dispara como un pistolero.',
    coste: 125, recarga: 30, vida: 4000,
    disparo: { tipo: 'bala', intervalo: 1.4, danio: 20, rafaga: 1 },
  },
  antidisturbios: {
    tipo: 'muro', nombre: 'Antidisturbios', rol: 'Muro que empuja',
    desc: 'Cada mordisco que recibe lo devuelve con un empujón de escudo que manda al zombi hacia atrás.',
    coste: 100, recarga: 30, vida: 3000, empujaAlMorder: 0.6,
  },
  senuelo: {
    tipo: 'senuelo', nombre: 'Señuelo de Cartón', rol: 'Atrae zombis',
    desc: 'Un soldado de cartón sacando músculo y un megáfono que grita «¡ACÁ!». Los zombis de las filas vecinas cambian de fila para morderlo.',
    coste: 150, recarga: 30, vida: 3000, atrae: 2.6,
  },
  aturdidor: {
    tipo: 'aturdidor', nombre: 'Granada Aturdidora', rol: 'Trampa aturdidora',
    desc: 'Los zombis que la pisan quedan mareados 3 segundos. Se recarga sola.',
    coste: 100, recarga: 20, vida: 300, aturde: { t: 3, recarga: 6 },
  },
  picante: {
    tipo: 'picante', nombre: 'Cabo Ají Picante', rol: 'Trampa de gases',
    desc: 'Un ají kamikaze extra picante. El zombi que se lo come queda aturdido y suelta gases que dañan a los de atrás.',
    coste: 50, recarga: 20, vida: 300, gas: { aturde: 6, danio: 40 },
  },
  trampolin: {
    tipo: 'trampolin', nombre: 'Trampolín', rol: 'Devuelve al inicio',
    desc: 'El primer zombi que lo pisa sale disparado hasta el final del campo. Un solo uso, mucha diversión.',
    coste: 50, recarga: 20, vida: 300,
  },
  // ---------- Mundo 5: Base Futurista ----------
  intendente: {
    tipo: 'intendente', nombre: 'Intendente Medallas', rol: 'Potenciador de cocinas',
    desc: 'Supervisa las cocinas vecinas (alrededor suyo): producen un 50 % más. Grita mucho, ayuda más.',
    coste: 150, recarga: 20, vida: 300,
  },
  bengalero: {
    tipo: 'tirador', nombre: 'Bengalero', rol: 'Balas incendiarias',
    desc: 'Dispara bengalas que queman al zombi y salpican fuego a los de al lado. Derrite el hielo.',
    coste: 175, recarga: 7.5, vida: 300,
    disparo: { tipo: 'bala', intervalo: 1.4, danio: 20, rafaga: 1, fuego: true },
  },
  estrella: {
    tipo: 'estrella', nombre: 'Comando Estrella', rol: 'Disparo en 5 direcciones',
    desc: 'Dispara a la vez hacia arriba, abajo, atrás y en dos diagonales hacia adelante.',
    coste: 125, recarga: 7.5, vida: 300, disparo: { intervalo: 1.5, danio: 20 },
  },
  lupa: {
    tipo: 'lupa', nombre: 'Señalero Espejo', rol: 'Rayo solar concentrado',
    desc: 'Concentra la luz con un espejo: un rayo tremendo... que cuesta 25 raciones por disparo.',
    coste: 50, recarga: 7.5, vida: 300, rayoSolar: { intervalo: 2, danio: 150, costo: 25 },
  },
  sonico: {
    tipo: 'sonico', nombre: 'Altavoz Sónico', rol: 'Onda 3×3',
    desc: 'Un altavoz de concierto que suelta ondas de choque a todos los zombis que lo rodean.',
    coste: 150, recarga: 7.5, vida: 300, onda: { intervalo: 1.5, danio: 40, radio: 1.4 },
  },
  ventisca: {
    tipo: 'ventisca', nombre: 'Ventilador de Ventisca', rol: 'Empuje helado instantáneo',
    desc: 'Sopla una ventisca por toda la fila: empuja a los zombis 2 casillas atrás y los congela.',
    coste: 175, recarga: 20, vida: 300, ventisca: { empuje: 2, congela: 5 },
  },
  bomba_fetida: {
    tipo: 'bomba_fetida', nombre: 'Bomba Fétida', rol: 'Desvía zombis',
    desc: 'Huele tan mal que el zombi que la muerde cambia de fila asqueado.',
    coste: 50, recarga: 7.5, vida: 400,
  },
  laser: {
    tipo: 'laser', nombre: 'Técnico Láser', rol: 'Rayo que atraviesa la fila',
    desc: 'Un cañón láser que atraviesa TODA la fila de una vez. Pium.',
    coste: 200, recarga: 7.5, vida: 300, laser: { intervalo: 2, danio: 40 },
  },
  plasma: {
    tipo: 'plasma', nombre: 'Cargador de Plasma', rol: 'Bola de plasma aturdidora',
    desc: 'Carga una esfera de plasma 4 segundos y la dispara: daño enorme y aturde.',
    coste: 350, recarga: 7.5, vida: 300, plasma: { carga: 4, danio: 250, aturde: 3 },
  },
  escudo_energia: {
    tipo: 'muro', nombre: 'Escudo Holográfico', rol: 'Muro regenerativo',
    desc: 'Un muro de energía que se regenera cuando dejan de morderlo.',
    coste: 75, recarga: 30, vida: 2500, regenera: 80,
  },
  // ---------- Mundo 6: Puerto Naval ----------
  balsa: {
    tipo: 'balsa', nombre: 'Balsa de Desembarco', rol: 'Plataforma en el agua', agua: 'solo',
    desc: 'Una balsa inflable: ponela en el agua y encima podés plantar cualquier soldado. Flota de milagro.',
    coste: 25, recarga: 7.5, vida: 300,
  },
  red_pesca: {
    tipo: 'red', nombre: 'Red de Pesca Táctica', rol: 'Trampa acuática', agua: 'solo',
    desc: 'Se esconde bajo el agua y arrastra al fondo al primer zombi que pasa. Glu, glu.',
    coste: 25, recarga: 20, vida: 300,
  },
  arponero: {
    tipo: 'tirador', nombre: 'Arponera Marina', rol: 'Arpón perforante',
    desc: 'Su arpón atraviesa a todos los zombis de la fila. Pescó una ballena una vez (dice).',
    coste: 150, recarga: 7.5, vida: 300,
    disparo: { tipo: 'bala', intervalo: 1.7, danio: 35, rafaga: 1, perfora: true, velocidad: 11 },
  },
  ancla: {
    tipo: 'lanzador', nombre: 'Lanza-Anclas', rol: 'Obús que empuja',
    desc: 'Revolea anclas por encima de las defensas: golpean fuerte y mandan al zombi una casilla atrás.',
    coste: 150, recarga: 7.5, vida: 300,
    disparo: { tipo: 'obus', intervalo: 3, danio: 50, rafaga: 1, empuje: 1 },
  },
  manguera: {
    tipo: 'tirador', nombre: 'Bombero de Cubierta', rol: 'Chorro de corto alcance',
    desc: 'Una manguera a presión que empuja a los zombis de cerca. Lava la cubierta de paso.',
    coste: 125, recarga: 7.5, vida: 300,
    disparo: { tipo: 'bala', intervalo: 0.55, danio: 15, rafaga: 1, alcance: 3, empuje: 0.12 },
  },
  torpedero: {
    tipo: 'torpedo', nombre: 'Torpedero Kamikaze', rol: 'Torpedo instantáneo',
    desc: 'Lanza un torpedo por la fila que hunde al primer zombi que encuentra (aunque esté buceando).',
    coste: 125, recarga: 20, vida: 300, torpedo: { danio: 1800, velocidad: 7 },
  },
  faro: {
    tipo: 'faro', nombre: 'Farero Encandilador', rol: 'Aturde en área',
    desc: 'Gira su faro cada tantos segundos y deja encandilados a todos los zombis cercanos.',
    coste: 125, recarga: 7.5, vida: 300, faro: { intervalo: 7, radio: 2.2, aturde: 2 },
  },
  mina_naval: {
    tipo: 'mina', nombre: 'Mina Naval', rol: 'Trampa flotante', agua: 'solo',
    desc: 'Una mina con pinchos que flota en el agua. Se arma enseguida. No la toques.',
    coste: 75, recarga: 20, vida: 300, mina: { armado: 2, danio: 1800 },
  },
  salvavidas: {
    tipo: 'muro', nombre: 'Muro de Salvavidas', rol: 'Muro flotante', agua: 'tambien',
    desc: 'Una pila de salvavidas atados: aguanta mordiscos en tierra y en el agua.',
    coste: 75, recarga: 30, vida: 2000,
  },
  pescador: {
    tipo: 'generador', nombre: 'Cocinero Pescador', rol: 'Cocina en el agua', agua: 'tambien',
    desc: 'Pesca y cocina sin moverse de su bote. Raciones de pescado frito, crujientes.',
    coste: 75, recarga: 7.5, vida: 300,
    produce: { primera: 6, intervalo: 24, valor: 25 },
  },
  // ---------- Mundo 7: Frente Ártico ----------
  estufa: {
    tipo: 'calor', nombre: 'Estufa de Campaña', rol: 'Calor (anti-congelamiento)', calor: 1,
    desc: 'Una estufa a leña con patas. Los soldados a su alrededor no se congelan y se descongelan al toque.',
    coste: 75, recarga: 7.5, vida: 300,
  },
  sopa: {
    tipo: 'generador', nombre: 'Sargenta Sopa Caliente', rol: 'Cocina + calor', calor: 1,
    desc: 'Cocina guiso hirviendo: da raciones y su olla mantiene calentitos a los vecinos.',
    coste: 100, recarga: 7.5, vida: 300,
    produce: { primera: 7, intervalo: 24, valor: 25 },
  },
  bola_nieve: {
    tipo: 'tirador', nombre: 'Tirador de Bolas de Nieve', rol: 'Tirador que ralentiza',
    desc: 'Dispara bolas de nieve compacta: los zombis quedan entumecidos y lentos.',
    coste: 150, recarga: 7.5, vida: 300,
    disparo: { tipo: 'bala', intervalo: 1.4, danio: 20, rafaga: 1, ralentiza: 3, color: 0xe8f6ff },
  },
  carambano: {
    tipo: 'tirador', nombre: 'Francotirador Carámbano', rol: 'Congela al acumular',
    desc: 'Dispara carámbanos: cada tres impactos, el zombi queda congelado como paleta.',
    coste: 175, recarga: 7.5, vida: 300,
    disparo: { tipo: 'bala', intervalo: 1.5, danio: 20, rafaga: 1, congela: 3, color: 0x9fe4ff },
  },
  pimentero: {
    tipo: 'lanzador', nombre: 'Lanza-Ají Picante', rol: 'Obús de fuego + calor', calor: 1,
    desc: 'Revolea ajíes en llamas que salpican fuego. De paso calienta a los compañeros de al lado.',
    coste: 200, recarga: 7.5, vida: 300,
    disparo: { tipo: 'obus', intervalo: 2.9, danio: 40, salpicadura: 13, rafaga: 1, fuego: true },
  },
  canon_nieve: {
    tipo: 'lanzador', nombre: 'Cañón de Nieve', rol: 'Obús que ralentiza en área',
    desc: 'Dispara montañas de nieve que entierran y ralentizan a todos los zombis cercanos.',
    coste: 175, recarga: 7.5, vida: 300,
    disparo: { tipo: 'obus', intervalo: 2.9, danio: 30, salpicadura: 10, rafaga: 1, ralentiza: 4 },
  },
  rompehielos: {
    tipo: 'cuerpo', nombre: 'Rompehielos con Pico', rol: 'Cuerpo a cuerpo (rompe hielo)',
    desc: 'Pica todo lo que tiene delante. El hielo y los bloques congelados se rompen al triple.',
    coste: 125, recarga: 7.5, vida: 400,
    cuerpo: { intervalo: 0.5, danio: 30, adelante: 1.3, atras: 0 },
  },
  avalancha: {
    tipo: 'avalancha', nombre: 'Bola de Avalancha', rol: 'Instantáneo rodante',
    desc: 'Una bola de nieve gigante que rueda por toda la fila y aplasta a todo lo que encuentra.',
    coste: 150, recarga: 30, vida: 300, avalancha: { danio: 450, velocidad: 4 },
  },
  iglu: {
    tipo: 'muro', nombre: 'Iglú Blindado', rol: 'Muro muy resistente',
    desc: 'Un iglú de hielo reforzado. Los zombis se cansan de morderlo (y se les congelan los dientes).',
    coste: 125, recarga: 30, vida: 4000,
  },
  quitanieves: {
    tipo: 'quitanieves', nombre: 'Quitanieves Kamikaze', rol: 'Empuje instantáneo',
    desc: 'Una máquina quitanieves que barre la fila y devuelve a los zombis al fondo del campo.',
    coste: 125, recarga: 30, vida: 300,
  },
  // ---------- Mundo 8: Castillo Medieval-Militar ----------
  ballestero: {
    tipo: 'tirador', nombre: 'Ballestero de Guardia', rol: 'Tirador pesado',
    desc: 'Una ballesta antigua con mira láser moderna. Lento para recargar, pero cada virote duele.',
    coste: 150, recarga: 7.5, vida: 300,
    disparo: { tipo: 'bala', intervalo: 2, danio: 45, rafaga: 1, velocidad: 12, color: 0xc89050 },
  },
  catapulta: {
    tipo: 'lanzador', nombre: 'Catapulta de Asedio', rol: 'Obús pesado con salpicadura',
    desc: 'Lanza piedras enormes por encima de las murallas. Le cuesta apuntar, pero cuando acierta...',
    coste: 250, recarga: 7.5, vida: 300,
    disparo: { tipo: 'obus', intervalo: 3.5, danio: 75, salpicadura: 25, rafaga: 1 },
  },
  aceite: {
    tipo: 'llama', nombre: 'Caldero de Aceite Hirviendo', rol: 'Fuego de corto alcance',
    desc: 'Vuelca aceite hirviendo sobre los zombis que se acercan demasiado. Viejo truco de castillo.',
    coste: 125, recarga: 7.5, vida: 300, llama: { intervalo: 1.8, danio: 45, alcance: 1.7 },
  },
  corneta: {
    tipo: 'corneta', nombre: 'Trompetista Real', rol: 'Apoyo: acelera vecinos',
    desc: 'Toca la carga sin parar: los soldados que lo rodean disparan un 50% más rápido.',
    coste: 125, recarga: 7.5, vida: 300, corneta: { radio: 1, extra: 0.5 },
  },
  medico: {
    tipo: 'medico', nombre: 'Médica de Campaña', rol: 'Apoyo: cura vecinos',
    desc: 'Venda, sutura y da caramelos. Cura poco a poco a los soldados que la rodean.',
    coste: 100, recarga: 7.5, vida: 300, medico: { radio: 1, cura: 25 },
  },
  piquero: {
    tipo: 'cuerpo', nombre: 'Piquero de la Guardia', rol: 'Cuerpo a cuerpo de largo alcance',
    desc: 'Su pica de tres metros llega a los zombis que están a dos casillas. Mantener distancia es su lema.',
    coste: 150, recarga: 7.5, vida: 300,
    cuerpo: { intervalo: 0.8, danio: 30, adelante: 2.3, atras: 0 },
  },
  caballero: {
    tipo: 'cuerpo', nombre: 'Caballero Acorazado', rol: 'Cuerpo a cuerpo resistente',
    desc: 'Armadura completa y espada bastarda. Aguanta mordiscos mientras reparte mandobles.',
    coste: 175, recarga: 7.5, vida: 900,
    cuerpo: { intervalo: 0.45, danio: 22, adelante: 1.3, atras: 0.6 },
  },
  trampilla: {
    tipo: 'trampilla', nombre: 'Trampilla de Mazmorra', rol: 'Trampa recargable',
    desc: 'Se abre bajo los pies del zombi y lo manda a la mazmorra. Tarda 20 segundos en volver a cerrarse.',
    coste: 175, recarga: 20, vida: 300, trampilla: { recarga: 20 },
  },
  alquimista: {
    tipo: 'tirador', nombre: 'Alquimista Loco', rol: 'Pociones aleatorias',
    desc: 'Lanza frascos al azar: a veces queman, a veces congelan, a veces empujan. Ni él sabe cuál.',
    coste: 175, recarga: 7.5, vida: 300,
    disparo: { tipo: 'bala', intervalo: 1.5, danio: 25, rafaga: 1, aleatorio: true },
  },
  banquete: {
    tipo: 'generador', nombre: 'Banquete Real', rol: 'Generador lento y generoso',
    desc: 'Un cocinero real que prepara un festín enorme cada tanto. Tarda, pero llena la despensa.',
    coste: 150, recarga: 7.5, vida: 300,
    produce: { primera: 15, intervalo: 40, valor: 75 },
  },
  // ---------- Mundo 9: Rock & Roll ----------
  guitarrista: {
    tipo: 'tirador', nombre: 'Guitarrista de Choque', rol: 'Notas perforantes',
    desc: 'Cada acorde lanza una nota musical que atraviesa a todos los zombis de la fila. Solo sabe tres acordes.',
    coste: 175, recarga: 7.5, vida: 300,
    disparo: { tipo: 'bala', intervalo: 1.5, danio: 25, rafaga: 1, perfora: true, velocidad: 9, color: 0xff60c0 },
  },
  baterista: {
    tipo: 'sonico', nombre: 'Baterista Demoledor', rol: 'Ondas en área',
    desc: 'Golpea los parches tan fuerte que las ondas dañan a todos los zombis que lo rodean.',
    coste: 150, recarga: 7.5, vida: 300, onda: { intervalo: 1.2, danio: 30, radio: 1.4 },
  },
  dj: {
    tipo: 'generador', nombre: 'DJ de Trinchera', rol: 'Generador musical', musical: true,
    desc: 'Pincha discos y cocina a la vez. Cuando suena rock, produce el doble.',
    coste: 50, recarga: 7.5, vida: 300,
    produce: { primera: 7, intervalo: 24, valor: 25 },
  },
  amplificador: {
    tipo: 'amplificador', nombre: 'Amplificador de 1000 W', rol: 'Empuje periódico',
    desc: 'Cada tanto suelta un acople ensordecedor que empuja hacia atrás a los zombis cercanos de su fila.',
    coste: 125, recarga: 7.5, vida: 500, amplificador: { intervalo: 3, alcance: 2.5, empuje: 0.8 },
  },
  bajista: {
    tipo: 'lanzador', nombre: 'Bajista Lanza-Discos', rol: 'Obús de vinilos',
    desc: 'Revolea discos de vinilo por encima de las defensas. Coleccionista, pero no sentimental.',
    coste: 150, recarga: 7.5, vida: 300,
    disparo: { tipo: 'obus', intervalo: 2.6, danio: 40, rafaga: 1, empuje: 0.3 },
  },
  valla: {
    tipo: 'muro', nombre: 'Valla de Seguridad', rol: 'Muro',
    desc: 'La valla del escenario. Los fans no pasaron nunca; los zombis tampoco deberían.',
    coste: 75, recarga: 30, vida: 3000,
  },
  pirotecnia: {
    tipo: 'explosivo', nombre: 'Pirotecnia de Escenario', rol: 'Explosión de fila',
    desc: 'El gran final del show: llamaradas por toda la fila. El público (zombi) queda carbonizado.',
    coste: 150, recarga: 30, vida: 300,
    explosivo: { mecha: 0.8, danio: 1800, radioX: 6, radioFilas: 0, linea: true },
  },
  opera: {
    tipo: 'opera', nombre: 'Soprano de Guerra', rol: 'Daño a toda la pantalla',
    desc: 'Su do de pecho daña a TODOS los zombis del campo. Rompe vidrios, cascos y tímpanos.',
    coste: 225, recarga: 7.5, vida: 300, opera: { intervalo: 5, danio: 15 },
  },
  confeti: {
    tipo: 'tirador', nombre: 'Cañón de Confeti', rol: 'Disparo aturdidor',
    desc: 'Confeti a presión: el zombi queda un instante aturdido, sin entender nada.',
    coste: 125, recarga: 7.5, vida: 300,
    disparo: { tipo: 'bala', intervalo: 1.4, danio: 15, rafaga: 1, aturde: 0.7, color: 0xffe040 },
  },
  roadie: {
    tipo: 'cuerpo', nombre: 'Roadie Multiusos', rol: 'Cuerpo a cuerpo bidireccional',
    desc: 'Carga equipos de 200 kilos y reparte llaves inglesas hacia adelante y hacia atrás.',
    coste: 150, recarga: 7.5, vida: 500,
    cuerpo: { intervalo: 0.35, danio: 18, adelante: 1.3, atras: 1.3 },
  },
  pollo: {
    tipo: 'pollo', nombre: 'Gallina Hechizada', rol: 'Soldado hechizado', oculto: true,
    desc: 'Un soldado convertido en gallina por un hechicero. No hace nada. Cacarea.',
    coste: 0, recarga: 0, vida: 60,
  },
};

// velocidad en casillas/segundo. armadura = vida extra que absorbe el daño primero.
export const ZOMBIS = {
  recluta:    { nombre: 'Zombi Recluta', vida: 270, armadura: 0, armaduraTipo: null, velocidad: 0.21, mordisco: 100 },
  casco:      { nombre: 'Zombi con Casco', vida: 270, armadura: 370, armaduraTipo: 'metal', velocidad: 0.21, mordisco: 100 },
  blindado:   { nombre: 'Zombi Blindado', vida: 270, armadura: 1100, armaduraTipo: 'metal', velocidad: 0.21, mordisco: 100 },
  abanderado: { nombre: 'Zombi Abanderado', vida: 270, armadura: 0, armaduraTipo: null, velocidad: 0.28, mordisco: 100 },
  saltador:   { tipo: 'saltador', nombre: 'Zombi Saltador', vida: 340, armadura: 0, armaduraTipo: null, velocidad: 0.21, mordisco: 100,
    desc: 'Corre con una pértiga hecha con un mástil de antena y salta por encima del primer soldado.' },
  periodico:  { tipo: 'periodico', nombre: 'Zombi del Parte de Guerra', vida: 270, armadura: 150, armaduraTipo: 'papel', velocidad: 0.21, mordisco: 100,
    desc: 'Lee el parte de guerra. Si se lo rompés, se enfurece y corre.' },
  escudo:     { nombre: 'Zombi Antidisturbios', vida: 270, armadura: 1100, armaduraTipo: 'escudo', velocidad: 0.21, mordisco: 100,
    desc: 'Escudo frontal: los obuses y las explosiones lo ignoran.' },
  granadero:  { nombre: 'Zombi Granadero', vida: 270, armadura: 1400, armaduraTipo: 'metal', velocidad: 0.42, mordisco: 100,
    desc: 'Blindado de pies a cabeza y rápido. Un problema serio.' },
  sargento:   { tipo: 'sargento', nombre: 'Zombi Sargento Instructor', vida: 500, armadura: 0, armaduraTipo: null, velocidad: 0.21, mordisco: 100,
    desc: 'Toca el silbato y hace salir reclutas del suelo a su alrededor.' },
  diablillo:  { nombre: 'Zombi Diablillo', vida: 120, armadura: 0, armaduraTipo: null, velocidad: 0.5, mordisco: 100,
    desc: 'Pequeño, rapidísimo y muy molesto.' },
  globo:      { tipo: 'globo', nombre: 'Zombi en Globo Sonda', vida: 270, armadura: 20, armaduraTipo: 'globo', velocidad: 0.25, mordisco: 100,
    desc: 'Vuela colgado de un globo meteorológico. Sólo lo alcanzan tiradores antiaéreos o el ventilador.' },
  excavador:  { tipo: 'excavador', nombre: 'Zombi Zapador Enemigo', vida: 270, armadura: 100, armaduraTipo: 'metal', velocidad: 0.21, mordisco: 100,
    desc: 'Cava un túnel hasta tu primera columna y ataca por la espalda.' },
  paracaidista: { tipo: 'paracaidista', nombre: 'Zombi Paracaidista', vida: 270, armadura: 0, armaduraTipo: null, velocidad: 0.21, mordisco: 100,
    desc: 'Cae del cielo nocturno en medio de tus líneas.' },
  coloso:     { tipo: 'coloso', nombre: 'Zombi Coloso', vida: 3000, armadura: 0, armaduraTipo: null, velocidad: 0.15, mordisco: 0, grande: true,
    desc: 'Gigante. Aplasta soldados de un golpe y, herido, lanza un diablillo a tus líneas.' },
  rapel:      { tipo: 'rapel', nombre: 'Zombi Rapel', vida: 450, armadura: 0, armaduraTipo: null, velocidad: 0, mordisco: 0,
    desc: 'Baja colgado de una cuerda desde un helicóptero y se lleva a uno de tus soldados.' },
  apisonadora: { tipo: 'apisonadora', nombre: 'Zombi Apisonadora', vida: 1350, armadura: 0, armaduraTipo: null, velocidad: 0.17, mordisco: 0, grande: true, vehiculo: true,
    desc: 'Aplasta todo a su paso. Los abrojos le revientan las ruedas.' },
  ladron:     { tipo: 'ladron', nombre: 'Zombi Ladrón de Raciones', vida: 300, armadura: 0, armaduraTipo: null, velocidad: 0.25, mordisco: 100,
    desc: 'Atrae con su imán las raciones cercanas. Si lo derribás, las suelta.' },
  robot:      { nombre: 'Zombi Robot', vida: 270, armadura: 1600, armaduraTipo: 'metal', velocidad: 0.18, mordisco: 100,
    desc: 'Un zombi metido en un exoesqueleto de chatarra. Muy, muy resistente.' },
  generador:  { tipo: 'generador_escudo', nombre: 'Zombi Generador de Escudo', vida: 500, armadura: 0, armaduraTipo: null, velocidad: 0.2, mordisco: 100,
    desc: 'Proyecta burbujas de energía que protegen a los zombis cercanos.' },
  dron:       { tipo: 'dron', nombre: 'Zombi Dron', vida: 200, armadura: 0, armaduraTipo: null, velocidad: 0.4, mordisco: 0,
    desc: 'Un dron volador que se posa sobre un soldado y lo electrocuta. Sólo lo alcanzan los antiaéreos.' },
  jetpack:    { tipo: 'jetpack', nombre: 'Zombi Jetpack', vida: 270, armadura: 0, armaduraTipo: null, velocidad: 0.45, mordisco: 0,
    desc: 'Vuela bajo y rapidísimo por encima de tus soldados.' },
  mecha:      { tipo: 'mecha', nombre: 'Zombi Mecha Granadero', vida: 270, armadura: 1400, armaduraTipo: 'metal', velocidad: 0.3, mordisco: 100,
    desc: 'Empuja a tus soldados hacia atrás antes de morderlos.' },
  flotador:   { nombre: 'Zombi con Flotador', vida: 270, armadura: 0, armaduraTipo: null, velocidad: 0.22, mordisco: 100,
    desc: 'Nunca aprendió a nadar, así que trajo un patito inflable.' },
  buzo:       { tipo: 'buzo', nombre: 'Zombi Buzo Táctico', vida: 270, armadura: 0, armaduraTipo: null, velocidad: 0.22, mordisco: 100,
    desc: 'Avanza sumergido en el agua: las balas no lo tocan hasta que sale a morder.' },
  surfista:   { tipo: 'surfista', nombre: 'Zombi Surfista de Asalto', vida: 270, armadura: 300, armaduraTipo: 'tabla', velocidad: 0.22, mordisco: 100,
    desc: 'En el agua surfea rapidísimo. Si le rompés la tabla, se le acaba la onda.' },
  ballenero:  { tipo: 'arpon', nombre: 'Zombi Ballenero', vida: 400, armadura: 0, armaduraTipo: null, velocidad: 0.2, mordisco: 100,
    desc: 'Engancha a tus soldados con su arpón y los arrastra hacia él... a veces al agua.' },
  submarino:  { nombre: 'Zombi Submarino', vida: 270, armadura: 2200, armaduraTipo: 'metal', velocidad: 0.15, mordisco: 150, grande: true,
    desc: 'Se metió entero en un submarino oxidado y ahora camina con él puesto.' },
  esquiador:  { tipo: 'esquiador', nombre: 'Zombi Esquiador Alpino', vida: 270, armadura: 0, armaduraTipo: null, velocidad: 0.22, mordisco: 100,
    desc: 'Baja esquiando a toda velocidad hasta que se estrola contra el primer soldado.' },
  cubito:     { nombre: 'Zombi Cubito', vida: 270, armadura: 900, armaduraTipo: 'hielo', velocidad: 0.2, mordisco: 100,
    desc: 'Quedó encerrado en un bloque de hielo. El fuego y los picos lo derriten al triple.' },
  crio:       { tipo: 'crio', nombre: 'Zombi Criogénico', vida: 400, armadura: 0, armaduraTipo: null, velocidad: 0.2, mordisco: 100,
    desc: 'Con su tanque de nitrógeno congela al primer soldado que encuentra.' },
  trineo:     { tipo: 'trineo', nombre: 'Trineo de Asalto', vida: 700, armadura: 0, armaduraTipo: null, velocidad: 0.55, mordisco: 0,
    desc: 'Un trineo lleno de zombis que baja a toda velocidad y los descarga en el frente.' },
  yeti:       { tipo: 'yeti', nombre: 'Zombi Yeti Desertor', vida: 1400, armadura: 0, armaduraTipo: null, velocidad: 0.2, mordisco: 120,
    desc: 'Un yeti enorme que se unió a los zombis. Si lo vencés, suelta dos inyecciones de adrenalina.' },
  caballero_z: { nombre: 'Zombi Caballero', vida: 270, armadura: 1400, armaduraTipo: 'metal', velocidad: 0.18, mordisco: 100,
    desc: 'Encontró una armadura en el museo del castillo. Le queda grande pero hace ruido.' },
  hechicero:  { tipo: 'hechicero', nombre: 'Zombi Hechicero de Guerra', vida: 400, armadura: 0, armaduraTipo: null, velocidad: 0.18, mordisco: 100,
    desc: 'Agita su varita y convierte a tus soldados en gallinas. Nadie sabe de dónde sacó la varita.' },
  bufon:      { tipo: 'bufon', nombre: 'Zombi Bufón', vida: 350, armadura: 0, armaduraTipo: null, velocidad: 0.24, mordisco: 100,
    desc: 'Hace piruetas y esquiva una de cada tres balas. Muy molesto.' },
  ariete:     { tipo: 'ariete', nombre: 'Zombis del Ariete', vida: 1500, armadura: 0, armaduraTipo: null, velocidad: 0.17, mordisco: 100, grande: true,
    desc: 'Cuatro zombis cargando un tronco: el primer soldado que encuentran sale despedido.' },
  arquero:    { tipo: 'arquero', nombre: 'Zombi Arquero', vida: 300, armadura: 0, armaduraTipo: null, velocidad: 0.22, mordisco: 100,
    desc: 'Se planta lejos y dispara flechas a tu soldado más adelantado.' },
  zombot_seg: { tipo: 'segjefe', nombre: 'Zombot', vida: 1e9, armadura: 0, armaduraTipo: null, velocidad: 0, mordisco: 0, grande: true, oculto: true },
  punk:       { tipo: 'punk', nombre: 'Zombi Punk', vida: 300, armadura: 0, armaduraTipo: null, velocidad: 0.26, mordisco: 100,
    desc: 'Cuando suena rock hace pogo y empuja a tus soldados una casilla hacia atrás.' },
  glam:       { nombre: 'Zombi Glam', vida: 270, armadura: 500, armaduraTipo: 'metal', velocidad: 0.21, mordisco: 100,
    desc: 'Tanta laca en el pelo que funciona como casco de acero.' },
  breakdance: { tipo: 'breakdance', nombre: 'Zombi Breakdancer', vida: 300, armadura: 0, armaduraTipo: null, velocidad: 0.24, mordisco: 100,
    desc: 'Gira sobre la cabeza y se desliza por encima de tu primer soldado.' },
  groupie:    { nombre: 'Zombi Groupie', vida: 150, armadura: 0, armaduraTipo: null, velocidad: 0.38, mordisco: 80,
    desc: 'Corre desesperada a pedir un autógrafo. Frágil pero muy rápida.' },
  estrella_rock: { tipo: 'estrella_rock', nombre: 'Zombi Estrella de Rock', vida: 2500, armadura: 0, armaduraTipo: null, velocidad: 0.16, mordisco: 120, grande: true,
    desc: 'Un acorde de su guitarra eléctrica deja aturdidos a todos los soldados de su fila.' },
};

// ---------------- Campaña ----------------
// Cada nivel: pool de zombis, nº de oleadas, oleadas masivas (banderas), dificultad y recompensa.
// Las oleadas se generan de forma determinista (semilla = id del nivel).
export const COSTE_ZOMBI = { recluta: 1, casco: 2, blindado: 4, abanderado: 1, saltador: 2, periodico: 2, escudo: 3, granadero: 5, sargento: 4, diablillo: 1, globo: 2, excavador: 3, paracaidista: 2, coloso: 9, rapel: 3, apisonadora: 6, ladron: 2, robot: 6, generador: 4, dron: 3, jetpack: 3, mecha: 6, flotador: 1, buzo: 3, surfista: 3, ballenero: 4, submarino: 8, esquiador: 2, cubito: 4, crio: 4, trineo: 6, yeti: 7, caballero_z: 5, hechicero: 5, bufon: 3, ariete: 7, arquero: 4, punk: 3, glam: 3, breakdance: 3, groupie: 1, estrella_rock: 8 };

export const MUNDOS = [
  {
    id: 1, nombre: 'Trinchera', subtitulo: 'Frente occidental — de día', espacios: 6,
    niveles: [
      { pool: ['recluta'], oleadas: 6, banderas: 1, dificultad: 0.55, recompensa: 'mina', iniciales: ['cocinero', 'pistolero'] },
      { pool: ['recluta', 'casco'], oleadas: 8, banderas: 1, dificultad: 0.7, recompensa: 'sacos' },
      { pool: ['recluta', 'casco'], oleadas: 9, banderas: 1, dificultad: 0.8, recompensa: 'mortero' },
      { pool: ['recluta', 'casco'], oleadas: 10, banderas: 2, dificultad: 0.9, recompensa: 'bazuca' },
      { pool: ['recluta', 'casco', 'blindado'], oleadas: 10, banderas: 2, dificultad: 1.0, recompensa: 'dinamitero' },
      { pool: ['recluta', 'casco', 'blindado'], oleadas: 11, banderas: 2, dificultad: 1.1, recompensa: 'doble_gatillo' },
      { pool: ['recluta', 'casco', 'blindado'], oleadas: 12, banderas: 2, dificultad: 1.2, recompensa: 'pegamento' },
      { pool: ['recluta', 'casco', 'blindado'], oleadas: 12, banderas: 2, dificultad: 1.3, recompensa: 'bumeran' },
      { pool: ['recluta', 'casco', 'blindado'], oleadas: 14, banderas: 3, dificultad: 1.45, recompensa: 'ametrallador' },
      { pool: ['recluta', 'casco', 'blindado'], oleadas: 15, banderas: 3, dificultad: 1.6, recompensa: 'cocinero_doble' },
    ],
  },
  {
    id: 2, nombre: 'Ciudad en Ruinas', subtitulo: 'Frente urbano — el periódico llega tarde', espacios: 7,
    niveles: [
      { pool: ['recluta', 'casco', 'saltador'], oleadas: 9, banderas: 1, dificultad: 1.0, recompensa: 'muro_alto' },
      { pool: ['recluta', 'casco', 'periodico'], oleadas: 10, banderas: 2, dificultad: 1.05, recompensa: 'boxeador' },
      { pool: ['recluta', 'casco', 'saltador', 'periodico'], oleadas: 10, banderas: 2, dificultad: 1.1, recompensa: 'abrojos' },
      { pool: ['recluta', 'casco', 'escudo'], oleadas: 11, banderas: 2, dificultad: 1.15, recompensa: 'aplastador' },
      { pool: ['recluta', 'casco', 'escudo', 'periodico'], oleadas: 11, banderas: 2, dificultad: 1.2, recompensa: 'francotirador' },
      { pool: ['recluta', 'diablillo', 'periodico', 'globo'], oleadas: 12, banderas: 2, dificultad: 1.25, recompensa: 'ventilador' },
      { pool: ['recluta', 'casco', 'sargento', 'escudo'], oleadas: 12, banderas: 2, dificultad: 1.3, recompensa: 'bombardeo' },
      { pool: ['recluta', 'casco', 'blindado', 'granadero', 'saltador'], oleadas: 13, banderas: 3, dificultad: 1.4, recompensa: 'granada_hielo' },
      { pool: ['casco', 'blindado', 'granadero', 'sargento', 'globo', 'diablillo'], oleadas: 14, banderas: 3, dificultad: 1.5, recompensa: 'tirador_triple' },
      { pool: ['casco', 'blindado', 'granadero', 'escudo', 'periodico', 'saltador', 'sargento', 'globo'], oleadas: 16, banderas: 3, dificultad: 1.5, recompensa: 'canon' },
    ],
  },
  {
    id: 3, nombre: 'Frente Nocturno', subtitulo: 'Noche cerrada — no caen raciones del cielo', espacios: 8, // 8: la noche pide dos cocineros y las tumbas un zapador
    ambiente: 'noche', sinCielo: true, raciones: 150,
    niveles: [
      { pool: ['recluta', 'casco'], oleadas: 9, banderas: 1, dificultad: 1.0, tumbas: 4, recompensa: 'pinche' },
      { pool: ['recluta', 'casco', 'periodico'], oleadas: 10, banderas: 2, dificultad: 1.05, tumbas: 5, recompensa: 'cadete' },
      { pool: ['recluta', 'casco', 'paracaidista'], oleadas: 10, banderas: 2, dificultad: 1.1, tumbas: 5, recompensa: 'zapador' },
      { pool: ['recluta', 'casco', 'blindado', 'paracaidista'], oleadas: 11, banderas: 2, dificultad: 1.15, tumbas: 6, recompensa: 'lanzallamas' },
      { pool: ['recluta', 'casco', 'excavador'], oleadas: 11, banderas: 2, dificultad: 1.2, tumbas: 5, recompensa: 'espalda' },
      { pool: ['recluta', 'casco', 'blindado', 'excavador', 'saltador'], oleadas: 12, banderas: 2, dificultad: 1.25, tumbas: 6, recompensa: 'escuadra' },
      { pool: ['recluta', 'casco', 'escudo', 'paracaidista', 'sargento'], oleadas: 12, banderas: 2, dificultad: 1.3, tumbas: 6, recompensa: 'perro' },
      { pool: ['casco', 'blindado', 'granadero', 'excavador', 'periodico'], oleadas: 13, banderas: 3, dificultad: 1.3, tumbas: 5, recompensa: 'fogata' },
      { pool: ['casco', 'blindado', 'granadero', 'paracaidista', 'globo', 'diablillo'], oleadas: 14, banderas: 3, dificultad: 1.38, tumbas: 5, recompensa: 'blindaje' },
      { pool: ['casco', 'blindado', 'granadero', 'escudo', 'excavador', 'paracaidista', 'sargento', 'saltador'], oleadas: 16, banderas: 3, dificultad: 1.3, tumbas: 5, recompensa: 'artilleria' },
    ],
  },
  {
    id: 4, nombre: 'Desierto Táctico', subtitulo: 'Tormentas de arena — el viento trae zombis', espacios: 8,
    ambiente: 'desierto', tormentas: true,
    niveles: [
      { pool: ['recluta', 'casco', 'ladron'], oleadas: 10, banderas: 2, dificultad: 1.1, recompensa: 'repostero' },
      { pool: ['recluta', 'casco', 'blindado', 'ladron'], oleadas: 10, banderas: 2, dificultad: 1.15, recompensa: 'escopetero' },
      { pool: ['recluta', 'casco', 'rapel'], oleadas: 11, banderas: 2, dificultad: 1.2, recompensa: 'trampolin' },
      { pool: ['recluta', 'casco', 'apisonadora'], oleadas: 11, banderas: 2, dificultad: 1.25, recompensa: 'electricista' },
      { pool: ['recluta', 'casco', 'blindado', 'globo', 'rapel'], oleadas: 12, banderas: 2, dificultad: 1.3, recompensa: 'brea' },
      { pool: ['recluta', 'casco', 'coloso'], oleadas: 12, banderas: 2, dificultad: 1.35, recompensa: 'antidisturbios' },
      { pool: ['casco', 'blindado', 'apisonadora', 'ladron', 'periodico'], oleadas: 13, banderas: 3, dificultad: 1.4, recompensa: 'senuelo' },
      { pool: ['casco', 'blindado', 'coloso', 'rapel', 'diablillo'], oleadas: 13, banderas: 3, dificultad: 1.5, recompensa: 'aturdidor' },
      { pool: ['casco', 'blindado', 'granadero', 'apisonadora', 'globo', 'ladron'], oleadas: 14, banderas: 3, dificultad: 1.6, recompensa: 'picante' },
      { pool: ['blindado', 'granadero', 'coloso', 'apisonadora', 'rapel', 'escudo', 'sargento'], oleadas: 16, banderas: 3, dificultad: 1.6, recompensa: 'bunker_tirador' },
    ],
  },
  {
    id: 5, nombre: 'Base Futurista', subtitulo: 'Casillas de energía — la adrenalina se comparte', espacios: 8,
    ambiente: 'futuro', energia: true,
    niveles: [
      { pool: ['recluta', 'casco', 'robot'], oleadas: 10, banderas: 2, dificultad: 1.2, recompensa: 'laser' },
      { pool: ['recluta', 'casco', 'jetpack'], oleadas: 11, banderas: 2, dificultad: 1.25, recompensa: 'intendente' },
      { pool: ['recluta', 'casco', 'robot', 'dron'], oleadas: 11, banderas: 2, dificultad: 1.3, recompensa: 'bengalero' },
      { pool: ['recluta', 'casco', 'generador', 'blindado'], oleadas: 12, banderas: 2, dificultad: 1.35, recompensa: 'estrella' },
      { pool: ['recluta', 'robot', 'mecha', 'jetpack'], oleadas: 12, banderas: 2, dificultad: 1.4, recompensa: 'sonico' },
      { pool: ['casco', 'robot', 'dron', 'generador'], oleadas: 13, banderas: 3, dificultad: 1.45, recompensa: 'lupa' },
      { pool: ['casco', 'blindado', 'mecha', 'jetpack', 'globo'], oleadas: 13, banderas: 3, dificultad: 1.5, recompensa: 'bomba_fetida' },
      { pool: ['casco', 'robot', 'mecha', 'generador', 'dron'], oleadas: 14, banderas: 3, dificultad: 1.6, recompensa: 'ventisca' },
      { pool: ['blindado', 'robot', 'mecha', 'jetpack', 'coloso', 'generador'], oleadas: 15, banderas: 3, dificultad: 1.7, recompensa: 'escudo_energia' },
      { pool: ['robot', 'mecha', 'jetpack', 'dron', 'generador', 'coloso', 'granadero'], oleadas: 17, banderas: 4, dificultad: 1.85, recompensa: 'plasma' },
    ],
  },
  {
    id: 6, nombre: 'Puerto Naval', subtitulo: 'Marea — los carriles se inundan', espacios: 8,
    ambiente: 'playa', marea: true,
    niveles: [
      { pool: ['recluta', 'flotador', 'casco'], oleadas: 10, banderas: 2, dificultad: 1.25, recompensa: 'balsa', mareaMin: 6 },
      { pool: ['recluta', 'flotador', 'casco', 'buzo'], oleadas: 11, banderas: 2, dificultad: 1.3, recompensa: 'red_pesca', mareaMin: 6 },
      { pool: ['flotador', 'casco', 'surfista'], oleadas: 11, banderas: 2, dificultad: 1.35, recompensa: 'arponero', mareaMin: 5 },
      { pool: ['flotador', 'casco', 'buzo', 'ballenero'], oleadas: 12, banderas: 2, dificultad: 1.4, recompensa: 'pescador', mareaMin: 5 },
      { pool: ['flotador', 'blindado', 'surfista', 'buzo'], oleadas: 12, banderas: 2, dificultad: 1.45, recompensa: 'ancla', mareaMin: 5 },
      { pool: ['casco', 'ballenero', 'submarino', 'flotador'], oleadas: 13, banderas: 3, dificultad: 1.5, recompensa: 'manguera', mareaMin: 4 },
      { pool: ['casco', 'blindado', 'buzo', 'surfista', 'globo'], oleadas: 13, banderas: 3, dificultad: 1.55, recompensa: 'mina_naval', mareaMin: 4 },
      { pool: ['flotador', 'surfista', 'ballenero', 'submarino', 'escudo'], oleadas: 14, banderas: 3, dificultad: 1.6, recompensa: 'torpedero', mareaMin: 4 },
      { pool: ['blindado', 'buzo', 'ballenero', 'submarino', 'coloso'], oleadas: 15, banderas: 3, dificultad: 1.7, recompensa: 'salvavidas', mareaMin: 3 },
      { pool: ['casco', 'blindado', 'buzo', 'surfista', 'ballenero', 'submarino', 'coloso'], oleadas: 17, banderas: 4, dificultad: 1.85, recompensa: 'faro', mareaMin: 3 },
    ],
  },
  {
    id: 7, nombre: 'Frente Ártico', subtitulo: 'Viento helado — tus soldados se congelan', espacios: 8,
    ambiente: 'artico', viento: true,
    niveles: [
      { pool: ['recluta', 'casco', 'esquiador'], oleadas: 10, banderas: 2, dificultad: 1.3, recompensa: 'estufa' },
      { pool: ['recluta', 'casco', 'cubito'], oleadas: 11, banderas: 2, dificultad: 1.35, recompensa: 'bola_nieve' },
      { pool: ['recluta', 'esquiador', 'cubito', 'blindado'], oleadas: 11, banderas: 2, dificultad: 1.4, recompensa: 'rompehielos' },
      { pool: ['casco', 'crio', 'esquiador'], oleadas: 12, banderas: 2, dificultad: 1.45, recompensa: 'sopa' },
      { pool: ['casco', 'cubito', 'crio', 'trineo'], oleadas: 12, banderas: 3, dificultad: 1.5, recompensa: 'carambano' },
      { pool: ['blindado', 'esquiador', 'trineo', 'globo'], oleadas: 13, banderas: 3, dificultad: 1.55, recompensa: 'avalancha' },
      { pool: ['casco', 'cubito', 'crio', 'yeti'], oleadas: 13, banderas: 3, dificultad: 1.6, recompensa: 'pimentero' },
      { pool: ['blindado', 'trineo', 'yeti', 'escudo', 'esquiador'], oleadas: 14, banderas: 3, dificultad: 1.7, recompensa: 'iglu' },
      { pool: ['cubito', 'crio', 'trineo', 'yeti', 'coloso'], oleadas: 15, banderas: 3, dificultad: 1.8, recompensa: 'canon_nieve' },
      { pool: ['blindado', 'cubito', 'crio', 'trineo', 'yeti', 'coloso', 'granadero'], oleadas: 17, banderas: 4, dificultad: 1.95, recompensa: 'quitanieves' },
    ],
  },
  {
    id: 8, nombre: 'Castillo Medieval-Militar', subtitulo: 'Hechiceros, arietes y armaduras que vuelven a la vida', espacios: 8,
    ambiente: 'castillo',
    niveles: [
      { pool: ['recluta', 'casco', 'caballero_z'], oleadas: 10, banderas: 2, dificultad: 1.35, recompensa: 'ballestero', tumbas: 2 },
      { pool: ['recluta', 'casco', 'bufon'], oleadas: 11, banderas: 2, dificultad: 1.4, recompensa: 'banquete', tumbas: 3 },
      { pool: ['casco', 'caballero_z', 'arquero'], oleadas: 11, banderas: 2, dificultad: 1.45, recompensa: 'piquero', tumbas: 3 },
      { pool: ['recluta', 'casco', 'hechicero', 'bufon'], oleadas: 12, banderas: 2, dificultad: 1.5, recompensa: 'medico', tumbas: 3 },
      { pool: ['caballero_z', 'arquero', 'ariete'], oleadas: 12, banderas: 3, dificultad: 1.55, recompensa: 'aceite', tumbas: 4 },
      { pool: ['casco', 'hechicero', 'ariete', 'bufon'], oleadas: 13, banderas: 3, dificultad: 1.6, recompensa: 'corneta', tumbas: 4 },
      { pool: ['caballero_z', 'arquero', 'hechicero', 'globo'], oleadas: 13, banderas: 3, dificultad: 1.65, recompensa: 'catapulta', tumbas: 4 },
      { pool: ['caballero_z', 'ariete', 'bufon', 'escudo', 'saltador'], oleadas: 14, banderas: 3, dificultad: 1.75, recompensa: 'trampilla', tumbas: 5 },
      { pool: ['caballero_z', 'hechicero', 'arquero', 'ariete', 'coloso'], oleadas: 15, banderas: 3, dificultad: 1.85, recompensa: 'alquimista', tumbas: 5 },
      { pool: ['caballero_z', 'hechicero', 'bufon', 'arquero', 'ariete', 'coloso', 'granadero'], oleadas: 17, banderas: 4, dificultad: 1.6, recompensa: 'caballero', tumbas: 4 },
    ],
  },
  {
    id: 9, nombre: 'Rock & Roll', subtitulo: 'La música cambia a los zombis: rock, balada, metal', espacios: 8,
    ambiente: 'rock', musica: true,
    niveles: [
      { pool: ['recluta', 'casco', 'groupie'], oleadas: 10, banderas: 2, dificultad: 1.4, recompensa: 'guitarrista' },
      { pool: ['recluta', 'casco', 'punk'], oleadas: 11, banderas: 2, dificultad: 1.45, recompensa: 'dj' },
      { pool: ['casco', 'glam', 'groupie', 'punk'], oleadas: 11, banderas: 2, dificultad: 1.5, recompensa: 'baterista' },
      { pool: ['recluta', 'glam', 'breakdance'], oleadas: 12, banderas: 2, dificultad: 1.55, recompensa: 'confeti' },
      { pool: ['punk', 'breakdance', 'groupie', 'blindado'], oleadas: 12, banderas: 3, dificultad: 1.6, recompensa: 'valla' },
      { pool: ['glam', 'punk', 'estrella_rock'], oleadas: 13, banderas: 3, dificultad: 1.65, recompensa: 'bajista' },
      { pool: ['groupie', 'breakdance', 'estrella_rock', 'globo'], oleadas: 13, banderas: 3, dificultad: 1.7, recompensa: 'amplificador' },
      { pool: ['glam', 'punk', 'breakdance', 'estrella_rock', 'escudo'], oleadas: 14, banderas: 3, dificultad: 1.8, recompensa: 'pirotecnia' },
      { pool: ['blindado', 'punk', 'estrella_rock', 'coloso', 'groupie'], oleadas: 15, banderas: 3, dificultad: 1.9, recompensa: 'roadie' },
      { pool: ['glam', 'punk', 'breakdance', 'groupie', 'estrella_rock', 'coloso', 'granadero'], oleadas: 18, banderas: 4, dificultad: 2.1, recompensa: 'opera' },
    ],
  },
];

// Ritmo de las oleadas. curva > 1 = las primeras oleadas son más suaves (la última queda igual).
// primeraOleada / intervaloMin: segundos para armarse antes de la 1.ª oleada y mínimo entre oleadas (desde el Día 2).
// porMundo: cada mundo después del 1 baja un 2 % la dificultad base (Mundo 9 = ×0.84); jefe: los niveles con Zombot
// llevan menos zombis (×0.6): el Zombot invoca los suyos, dispara misiles y la pelea dura 15-18 oleadas.
export const RAMPA = { curva: 1.3, primeraOleada: 25, intervaloMin: 18, porMundo: 0.02, jefe: 0.6 };

function rng(seed) { let s = seed * 2654435761 % 4294967296; return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296); }

/** Construye la definición jugable de un nivel (oleadas generadas). */
export function construirNivel(mundoId, idx, dif = 'normal') {
  const D = DIFICULTAD[dif] || DIFICULTAD.normal;
  const mundo = MUNDOS.find((m) => m.id === mundoId);
  const d = mundo.niveles[idx];
  const rnd = rng(mundoId * 100 + idx + 7);
  const jefe = idx === mundo.niveles.length - 1;
  const dificultad = d.dificultad * (1 - RAMPA.porMundo * (mundoId - 1)) * (jefe ? RAMPA.jefe : 1) * D.zombis;
  const oleadas = [];
  const posBandera = new Set();
  for (let b = 1; b <= d.banderas; b++) posBandera.add(Math.round((d.oleadas * b) / d.banderas) - 1);
  for (let i = 0; i < d.oleadas; i++) {
    const k = i / Math.max(1, d.oleadas - 1);
    const masiva = posBandera.has(i);
    let presupuesto = Math.max(1, Math.round((1 + Math.pow(k, RAMPA.curva) * 4.5) * dificultad * (masiva ? 2.2 : 1)));
    const lista = masiva ? ['abanderado'] : [];
    const tormenta = !!mundo.tormentas && !masiva && i > 1 && rnd() < 0.3;
    // los zombis caros aparecen sólo pasada la primera parte del nivel
    const disponibles = d.pool.filter((id) => id !== 'abanderado' && (COSTE_ZOMBI[id] <= 1 + k * 9 || id === 'recluta'));
    let guard = 0;
    while (presupuesto > 0 && guard++ < 50) {
      let ops = disponibles.filter((id) => COSTE_ZOMBI[id] <= presupuesto);
      // si el pool sólo tiene zombis caros, la oleada no queda vacía (una oleada vacía adelanta la siguiente
      // y el jugador pierde ~14 s para armarse): entra un recluta.
      if (!ops.length && !lista.some((id) => id !== 'abanderado')) ops = ['recluta'];
      if (!ops.length) break;
      const id = ops[Math.floor(rnd() * ops.length)];
      lista.push(id); presupuesto -= COSTE_ZOMBI[id];
    }
    oleadas.push(masiva ? { masiva: true, zombis: lista } : tormenta ? { tormenta: true, zombis: lista } : lista);
  }
  const tumbas = [];
  for (let i = 0; i < (d.tumbas || 0); i++) {
    for (let k = 0; k < 20; k++) {
      const c = 4 + Math.floor(rnd() * 5), r = Math.floor(rnd() * 5);
      if (!tumbas.some(([a, b]) => a === c && b === r)) { tumbas.push([c, r]); break; }
    }
  }
  const energia = [];
  if (mundo.energia) {
    const colores = ['cian', 'magenta', 'ambar'];
    for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) for (let t = 0; t < 20; t++) {
      const c = Math.floor(rnd() * 7), r = Math.floor(rnd() * 5);
      if (!energia.some((e) => e.c === c && e.r === r)) { energia.push({ c, r, color: colores[k] }); break; }
    }
  }
  return {
    viento: !!mundo.viento, musica: !!mundo.musica, jefe,
    marea: mundo.marea ? { min: d.mareaMin || 5, max: 7.5, periodo: 60 } : null,
    energia, tumbas, ambiente: mundo.ambiente || 'dia', sinCielo: !!mundo.sinCielo, racionesIniciales: Math.round(((mundo.raciones ?? ECONOMIA.racionesIniciales) * D.raciones) / 5) * 5,
    dificultad: D === DIFICULTAD[dif] ? dif : 'normal', kVida: D.vida, kVel: D.velocidad, kRitmo: D.ritmo, kMordida: D.mordida || 1,
    id: `${mundoId}-${idx + 1}`, mundo: mundoId, idx, nombre: `${mundo.nombre} — Día ${idx + 1}`,
    espacios: mundo.espacios, recompensa: d.recompensa,
    primeraOleada: RAMPA.primeraOleada + (idx === 0 ? 10 : 0) + D.primera, intervalo: idx === 0 ? 26 : Math.max(RAMPA.intervaloMin, 25 - idx),
    oleadas, pool: d.pool,
  };
}

// Compatibilidad: nivel suelto de prueba
export const NIVELES = [Object.assign(construirNivel(1, 3), { soldados: ['cocinero', 'pistolero', 'ametrallador', 'mortero', 'bazuca', 'sacos', 'dinamitero', 'mina'] })];

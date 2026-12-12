# Contrato de modelos 3D — Guerreros vs Zombis

Todos los modelos son **procedurales** (geometría Three.js construida en código, sin archivos externos),
con estética **caricatura HD**: formas redondeadas y exageradas, proporciones chibi (cabeza grande),
siluetas legibles, colores saturados pero armónicos, contorno negro, sombreado toon de `src/core/toon.js`.
Todo el contenido debe ser **original** (no copiar personajes, nombres ni diseños de ningún juego existente).

## Módulo
```js
export function build(opts = {}) { return instancia; }
```

## Instancia
| Campo | Tipo | Descripción |
|---|---|---|
| `root` | `THREE.Group` | Origen en los **pies**, centro de la casilla. El modelo **mira hacia +X**. El motor controla `root.position`, `root.rotation` y `root.scale`: **no los toques**; anima hijos (p. ej. un grupo `body`). |
| `update(dt, t)` | función | Avanza la animación actual. `dt` ya viene escalado (zombi ralentizado ⇒ dt menor). |
| `play(action)` | función → número | Cambia/lanza animación. Devuelve la duración (s) de las acciones de un solo disparo, 0 para bucles. |
| `muzzle` | `THREE.Object3D` | (Soldados que disparan / cocinero) punto hijo desde donde sale el proyectil o la comida. |
| `setArmorStage(n)` | función | (Zombis con armadura) 0 intacta, 1 dañada, 2 muy dañada. |
| `detach(part)` | función → Object3D\|null | (Zombis) `'armor'`, `'arm'`, `'head'`: devuelve la pieza (aún en la jerarquía); el motor la pasa a la escena con física. Llamadas posteriores para la misma parte ⇒ `null`. Tras `detach('arm')` el modelo sigue animándose sin esa parte. |

### Acciones
- **Soldados:** `idle` (bucle por defecto, respiración/balanceo con personalidad), `shoot` (retroceso exagerado, ~0.25–0.4 s),
  `produce` (sólo cocinero, ~0.8 s; el motor hace aparecer la comida en `muzzle` al terminar), `hurt` (sacudida corta; se repite mientras lo muerden), `place` (aparición con squash & stretch ~0.4 s).
- **Zombis:** `walk` (bucle, andar torpe y gracioso), `eat` (bucle, morder lo que tiene delante en +X), `die` (desplome cómico, ~1–1.4 s, acaba en el suelo),
  `hurt` (respingo corto), `idle` (balanceo de pie, para menús).

## Escala y orientación
- Casilla = 1×1 unidades. Soldados ≈ 0.75–0.95 de alto y ≤ 0.8 de ancho. Zombis ≈ 1.05–1.25 de alto.
- El motor gira soldados `rotation.y = -0.5` y zombis `π + 0.5` para que se vean en 3/4 desde la cámara (cámara frontal-elevada en +Z).
  Diseña pensando en esa vista: la cara y el arma deben leerse bien en 3/4.

## Reglas técnicas
- Usa **sólo** `toon()`, `glow()`, `outline()`, `shadows()`, `roundedBox()`, `capsule()`, `cartoonEyes()`, `camoTexture()`, `paintedTexture()` de `src/core/toon.js`.
- **Materiales por instancia** (créalos dentro de `build`, no a nivel de módulo): el motor hace flash blanco/tinte azul por instancia con `collectMaterials`.
- Geometrías sí pueden cachearse a nivel de módulo.
- Llama `outline(root)` y `shadows(root)` al final. Marca `mesh.userData.noOutline = true` en piezas diminutas.
- Máx. ~80 mallas por personaje, segmentos de esfera ≤ 24, texturas ≤ 512 px.
- Sin dependencias nuevas. Sin `Math.random()` que cambie la forma entre instancias salvo variaciones sutiles deliberadas.

## Revisión visual
Servidor de desarrollo en `http://localhost:5310` (ya levantado). Capturas:
```
cd tools && node captura.mjs "/viewer.html?model=pistolero&t=1.3" ../docs/capturas/x.png
cd tools && node captura.mjs "/viewer.html?model=recluta&action=eat&t=0.7" ../docs/capturas/x.png
cd tools && node captura.mjs "/viewer.html?lineup=soldiers&t=1" ../docs/capturas/x.png
cd tools && node captura.mjs "/viewer.html?scene=field&t=2" ../docs/capturas/x.png
cd tools && node captura.mjs "/viewer.html?model=casco&cam=game&t=1" ../docs/capturas/x.png
```
`cam=close` (por defecto) = retrato; `cam=game` = cámara real del juego. `ground=0` quita el escenario. `t` avanza la animación de forma determinista.

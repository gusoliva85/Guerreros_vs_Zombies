// Encuadres de cámara oficiales. Grilla: columnas x=0..8, filas z=0..4 (fila 0 al fondo), casilla = 1×1.
export const GRID = { cols: 9, rows: 5 };
export const GAME_CAMERA = { pos: [3.6, 10.2, 11.8], target: [3.6, 0, 2.35], fov: 30 };
export const MENU_CAMERA = { pos: [9.5, 3.2, 9.5], target: [5.5, 0.6, 2], fov: 34 };
// Orientación de los personajes respecto de la cámara (mira a +X girado hacia el jugador).
export const SOLDIER_YAW = -0.5;
export const ZOMBIE_YAW = Math.PI + 0.5;
export function applyCamera(cam, c) { cam.position.set(...c.pos); cam.fov = c.fov; cam.lookAt(...c.target); cam.updateProjectionMatrix(); }

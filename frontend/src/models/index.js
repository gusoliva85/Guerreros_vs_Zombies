import { placeholder } from './_placeholder.js';
import { construirOptimizado, liberarFusionadas } from './optimizar.js';
import { CALIDAD } from '../core/movil.js';
// Registro automático de modelos: cada archivo de soldiers/, zombies/ y environment/ que exporte build()
// queda disponible por su nombre (los que empiezan con "_" son módulos compartidos).
const mods = import.meta.glob(['./soldiers/*.js', './zombies/*.js', './environment/*.js', '!./**/_*.js'], { eager: true });
export const MODELS = {};
export const SOLDIER_IDS = [];
export const ZOMBIE_IDS = [];
for (const [path, mod] of Object.entries(mods)) {
  const id = path.split('/').pop().replace('.js', '');
  if (typeof mod.build !== 'function') continue;
  MODELS[id] = mod.build;
  if (path.startsWith('./soldiers/')) SOLDIER_IDS.push(id);
  else if (path.startsWith('./zombies/')) ZOMBIE_IDS.push(id);
}
export function buildModel(id, opts) {
  const b = MODELS[id];
  if (!b) { console.warn(`Modelo no encontrado: ${id} (uso provisional)`); return placeholder({ zombie: false }); }
  return b(opts);
}

/** Igual que buildModel pero con las piezas quietas fusionadas (muchos menos draw calls). Para el juego. */
export function buildModelOpt(id, opts) {
  const b = MODELS[id];
  if (!b) return buildModel(id, opts);
  const m = construirOptimizado(() => b(opts), id + (opts ? JSON.stringify(opts) : ''));
  // En celulares los personajes no proyectan sombra real (ya tienen la sombra redonda debajo).
  if (!CALIDAD.sombrasPj) m.root.traverse((o) => { o.castShadow = false; });
  return m;
}

/**
 * Prepara de antemano los modelos de un nivel: sondea cada tipo (o lo lee de la caché) y compila sus
 * shaders, así la primera aparición de cada uno no traba el juego. Cede el hilo entre tipo y tipo.
 * `alAvanzar(k)` recibe el avance 0..1.
 */
export async function precalentar(ids, stage, alAvanzar = () => {}) {
  const lista = [...new Set(ids)].filter((id) => MODELS[id]);
  const modelos = [];
  for (let i = 0; i < lista.length; i++) {
    try { modelos.push(buildModelOpt(lista[i])); } catch (e) { console.warn('precalentar:', lista[i], e); }
    alAvanzar((i + 1) / lista.length);
    await new Promise((r) => setTimeout(r, 0));
  }
  if (stage) {
    // Fuera de cuadro, sólo para que el renderer compile los programas que van a usar.
    const tmp = [];
    for (const m of modelos) { m.root.position.set(0, -200, 0); stage.scene.add(m.root); tmp.push(m.root); }
    try {
      if (stage.renderer.compileAsync) await stage.renderer.compileAsync(stage.scene, stage.camera);
      else stage.renderer.compile(stage.scene, stage.camera);
    } catch (e) { console.warn('precalentar: compilar', e); }
    for (const r of tmp) { stage.scene.remove(r); liberarFusionadas(r); }
  }
}

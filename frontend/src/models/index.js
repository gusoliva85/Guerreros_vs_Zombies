import { placeholder } from './_placeholder.js';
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

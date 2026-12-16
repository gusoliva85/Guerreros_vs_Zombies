// Progreso de campaña: soldados desbloqueados y niveles completados. Backend + copia local.
import { MUNDOS } from './config.js';

const LOCAL = 'gvz_progreso';
const INICIAL = { desbloqueados: [...MUNDOS[0].niveles[0].iniciales], completados: {}, ajustes: { musica: 0.5, efectos: 0.8 } };

export const progreso = {
  datos: structuredClone(INICIAL),
  async cargar() {
    let d = null;
    try { d = await fetch('/api/progreso', { signal: AbortSignal.timeout ? AbortSignal.timeout(3000) : undefined }).then((r) => (r.ok ? r.json() : null)); } catch { /* sin backend */ }
    if (!d || !d.desbloqueados) { try { d = { ...d, ...JSON.parse(localStorage.getItem(LOCAL) || 'null') }; } catch { /* nada */ } }
    this.datos = { ...structuredClone(INICIAL), ...(d || {}) };
    if (!Array.isArray(this.datos.desbloqueados) || !this.datos.desbloqueados.length) this.datos.desbloqueados = [...INICIAL.desbloqueados];
    if (location.search.includes('todo')) this.desbloquearTodo();
    return this.datos;
  },
  async guardar() {
    localStorage.setItem(LOCAL, JSON.stringify(this.datos));
    try { await fetch('/api/progreso', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(this.datos) }); } catch { /* offline */ }
  },
  completado(id) { return !!this.datos.completados[id]; },
  /** Índice del primer nivel no completado del mundo (los posteriores están bloqueados). */
  siguiente(mundo) { const n = MUNDOS.find((m) => m.id === mundo).niveles.length; for (let i = 0; i < n; i++) if (!this.completado(`${mundo}-${i + 1}`)) return i; return n; },
  /** Marca el nivel como ganado; devuelve el soldado nuevo (o null si ya lo tenía). */
  ganar(nivel) {
    const nuevo = nivel.recompensa && !this.datos.desbloqueados.includes(nivel.recompensa) ? nivel.recompensa : null;
    if (nuevo) this.datos.desbloqueados.push(nuevo);
    this.datos.completados[nivel.id] = true;
    this.guardar();
    return nuevo;
  },
  desbloquearTodo() { for (const m of MUNDOS) m.niveles.forEach((n, i) => { if (n.recompensa && !this.datos.desbloqueados.includes(n.recompensa)) this.datos.desbloqueados.push(n.recompensa); }); },
};

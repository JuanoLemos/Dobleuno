/** Nombres de unidades del catálogo, para lo que ya está guardado. */
import { api } from './api.js';
import { unidadVisible, type CodexUnit } from './codex-units.js';

export const unitsApi = {
  /**
   * Las unidades con el nombre en el idioma elegido.
   *
   * Una batalla guarda el nombre que tenía la unidad al agregarla. Acá se
   * cambia por el del catálogo; lo que el catálogo no tenga queda como está.
   */
  async conNombreVisible<T extends { ref: string; name: string }>(unidades: T[]): Promise<T[]> {
    const ids = [...new Set(unidades.map((u) => u.ref))].slice(0, 100);
    if (ids.length === 0) return unidades;
    try {
      const res = await api<{ units: CodexUnit[] }>('/api/units', {
        query: { ids: ids.join(','), limit: 100 },
      });
      const nombres = new Map(res.units.map((u) => [u.id, unidadVisible(u).name]));
      return unidades.map((u) => ({ ...u, name: nombres.get(u.ref) ?? u.name }));
    } catch {
      return unidades;
    }
  },
};

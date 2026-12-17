/**
 * Export de listas a formatos portables.
 * - JSON: nuestro schema completo (round-trip)
 * - text: lista legible, una unidad por línea
 */

import {
  categoriaDe,
  CATEGORIAS_DE_LISTA,
  puntosDeLista,
  puntosDeUnidad,
  type List,
} from '@dobleuno/shared';
import { etiqueta } from './etiquetas.js';

export type ExportFormat = 'json' | 'text';

export function exportList(list: List, format: ExportFormat): string {
  switch (format) {
    case 'json':
      return JSON.stringify(list, null, 2);
    case 'text':
      return exportAsText(list);
  }
}

function exportAsText(list: List): string {
  const lines: string[] = [];
  lines.push(`# ${list.name}`);
  lines.push(`# ${etiqueta(list.faction)} · ${list.totalPoints} / ${list.pointsLimit ?? list.totalPoints} pts`);
  lines.push('');
  for (const cat of CATEGORIAS_DE_LISTA) {
    const units = list.units.filter((u) => categoriaDe(u.category) === cat);
    if (units.length === 0) continue;
    lines.push(`## ${etiqueta(cat)} (${puntosDeLista(units)} pts)`);
    for (const u of units) {
      const modelos = u.models && u.models > 1 ? `${u.models} ` : '';
      lines.push(`- ${modelos}${u.name}, ${puntosDeUnidad(u)} pts`);
      const extras = [...u.options, ...(u.items ?? [])].map((x) => x.name).concat(u.magicItems);
      if (extras.length > 0) lines.push(`  ${extras.join(', ')}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

/** Dispara la descarga de un archivo en el browser. */
export function downloadList(list: List, format: ExportFormat): void {
  const content = exportList(list, format);
  const blob = new Blob([content], {
    type: format === 'json' ? 'application/json' : 'text/plain;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${list.name.replace(/\s+/g, '-').toLowerCase()}.${format}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

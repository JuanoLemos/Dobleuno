/** El reglamento como libro: capítulos, figuras y por dónde se iba leyendo. */
import type { ParteDelLibro } from '@dobleuno/shared';

import { tx } from './idioma.js';

export function nombreDeParte(id: ParteDelLibro['id']): string {
  return {
    conceptos: tx('Conceptos básicos', 'The basics'),
    turno: tx('El turno', 'The turn'),
    magia: tx('Magia', 'Magic'),
    tropas: tx('Tropas y equipo', 'Troops and equipment'),
    partida: tx('Preparar la partida', 'Setting up a game'),
    otros: tx('Otros capítulos', 'Other chapters'),
  }[id];
}

export interface Marcador {
  capitulo: string;
  regla: string;
  name: string;
  nameEs: string | null;
}

const CLAVE = 'dobleuno-libro';

export function leerMarcador(): Marcador | null {
  try {
    const m = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as Partial<Marcador> | null;
    return m?.capitulo && m.regla && m.name ? { nameEs: null, ...m } as Marcador : null;
  } catch {
    return null;
  }
}

export function guardarMarcador(m: Marcador): void {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(m));
  } catch {
    // Sin espacio o en modo privado: se lee igual, sin recordar dónde quedó.
  }
}

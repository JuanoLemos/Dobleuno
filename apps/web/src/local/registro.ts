/**
 * Registro de lo que hace el oráculo, paso por paso, con tiempos y tokens.
 *
 * Es un canal sin estado: el oráculo y el cliente de DeepSeek anuncian cada
 * paso, y quien escucha decide qué hacer. La pantalla de debug lo guarda
 * (lib/debug.ts) y el eval de respuestas lo junta para medir. Sin nadie
 * escuchando, anunciar no cuesta nada.
 */

export type Etapa =
  | 'consulta'
  | 'reglamento'
  | 'busqueda'
  | 'selector'
  | 'contexto'
  | 'respuesta'
  | 'llm'
  | 'fin'
  | 'error';

export interface Evento {
  /** Agrupa los eventos de una misma pregunta. */
  consulta: string;
  etapa: Etapa;
  /** Momento del evento, en ms desde epoch. */
  t: number;
  /** Cuánto tardó el paso, si es un paso con duración. */
  ms?: number;
  texto?: string;
  datos?: Record<string, unknown>;
}

type Oyente = (e: Evento) => void;
const oyentes = new Set<Oyente>();

/** La consulta en curso: el cliente de DeepSeek no la conoce y la toma de acá. */
let actual = 'suelta';

export function escuchar(oyente: Oyente): () => void {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

export function anunciar(e: Omit<Evento, 't' | 'consulta'> & { consulta?: string }): void {
  if (oyentes.size === 0) return;
  const evento: Evento = { ...e, consulta: e.consulta ?? actual, t: Date.now() };
  for (const o of oyentes) {
    try {
      o(evento);
    } catch {
      // Un oyente roto no puede tirar abajo la consulta.
    }
  }
}

export function empezarConsulta(texto: string): string {
  actual = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  anunciar({ etapa: 'consulta', texto });
  return actual;
}

/** Corre `fn` y anuncia cuánto tardó, con lo que devuelva `datos`. */
export async function medir<T>(
  etapa: Etapa,
  fn: () => Promise<T> | T,
  datos?: (r: T) => Record<string, unknown>,
): Promise<T> {
  const t0 = performance.now();
  const r = await fn();
  anunciar({ etapa, ms: Math.round(performance.now() - t0), datos: datos?.(r) });
  return r;
}

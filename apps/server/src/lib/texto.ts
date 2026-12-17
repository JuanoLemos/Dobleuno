/** Normalización de texto e idioma, compartida por el Codex y el oráculo. */
import { z } from 'zod';

/** Idioma en el que la app pide el contenido. La app arranca en español. */
export const IdiomaSchema = z.enum(['es', 'en']).default('es');
export type Idioma = z.infer<typeof IdiomaSchema>;

/**
 * En minúsculas y sin acentos. "Mágico" y "magico" tienen que encontrar lo
 * mismo: en el celular casi nadie escribe los acentos.
 */
export function sinAcentos(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

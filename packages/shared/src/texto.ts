/** Normalización de texto e idioma, compartida por el servidor y el modo local. */

/** Idioma en el que la app pide el contenido. La app arranca en español. */
export type Idioma = 'es' | 'en';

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

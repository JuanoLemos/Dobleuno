/**
 * Capítulos que no son reglas de la batalla: cómo organizar partidas, campañas
 * y eventos, y escenarios armados. En la búsqueda van después de las reglas.
 */
export const CAPITULOS_DE_GUIA: readonly string[] = [
  'overview-of-the-game',
  'warhammer-battles',
  'campaign-battles',
  'narrative-battles',
  'matched-play',
  'battle-march',
];

export function esGuia(ruleType: string): boolean {
  return CAPITULOS_DE_GUIA.includes(ruleType);
}

/** Una regla así de corta suele decir "ver tal otra": se muestra también esa. */
export const LARGO_DE_REGLA_CORTA = 200;

/** Cuántas reglas se le pueden mandar juntas al oráculo. */
export const MAX_REGLAS_CONSULTA = 6;

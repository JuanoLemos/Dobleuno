/**
 * Viñetas de reglas: un grabado chico arriba de la regla que dice de qué se trata
 * (doc/marca/prompts-nano-banana.md, «Viñetas de reglas»).
 *
 * Son WebP de un solo canal: la tinta es opaca y el papel transparente. Se pintan
 * como máscara con el color del texto, así sirven igual en el tema claro y el oscuro.
 * Viven en public/reglas/<slug>.webp; esta lista dice cuáles hay.
 */
export const VINETAS: ReadonlySet<string> = new Set([
  'close-order',
  'skirmishers',
  'large-target',
  'terror',
  'stubborn',
  'first-charge',
  'furious-charge',
  'poisoned-attacks',
  'flammable',
  'hand-weapon',
]);

export function vinetaDe(slug: string): string | null {
  return VINETAS.has(slug) ? `/reglas/${slug}.webp` : null;
}

/** Nombres legibles a partir de los slugs del sitio. */

/** Los slugs del sitio vienen en kebab: 'the-combat-phase' → 'The Combat Phase'. */
export function titulo(slug: string): string {
  return slug
    .split('-')
    .map((p) => (p.length > 2 ? p[0]!.toUpperCase() + p.slice(1) : p))
    .join(' ');
}

/**
 * Etiqueta de una lista de items.
 *
 * Los slugs del sitio son 'empire-of-man-magic-items-type' y
 * 'forest-spites-type'. Pasados por `titulo()` quedan "Empire Of Man Magic
 * Items Type", que es ruido: el sufijo se repite en todas y no distingue nada.
 * Lo que importa es de quién es la lista.
 */
export function tituloDeLista(slug: string): string {
  return titulo(slug.replace(/-magic-items-type$/, '').replace(/-type$/, ''));
}

/**
 * Lo que una unidad necesita para ser navegable: sus reglas con link, y la
 * lista de composición de su ejército.
 *
 * El corpus guarda las reglas de una unidad como texto ("Close Order, Fear,
 * Regeneration (5+)"). El link se arma por nombre contra `special_rules`, acá y
 * no en el cliente, porque hace falta la lista completa de reglas para resolver
 * un nombre y el celular no tiene por qué bajarla.
 */

export interface ReglaDelIndice {
  slug: string;
  name: string;
  ruleType: string;
  associations: string[];
}

export interface ReglaDeUnidad {
  /** Tal como figura en la unidad, con su parámetro: 'Regeneration (5+)'. */
  nombre: string;
  /** null = el corpus no tiene esa entrada; se muestra como texto. */
  slug: string | null;
}

/**
 * Nombres que el sitio enlaza a otra ficha que la homónima.
 *
 * "Skirmishers" como regla especial dice, entera, que la unidad puede adoptar
 * esa formación. Lo que hace falta leer es la formación, y ahí es adonde manda
 * el original. Son los únicos tres casos del corpus (188 de 3754 menciones).
 */
const DESTINO_DEL_SITIO: Record<string, string> = {
  skirmishers: 'skirmish-formation',
  'open order': 'open-order-formation',
  detachment: 'detachment-special-rules',
};

export type IndiceDeReglas = Map<string, ReglaDelIndice[]>;

/** 'Regeneration (5+)' y 'Regeneration (X+)' son la misma regla. */
function clave(nombre: string): string {
  return nombre
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function indexarReglas(reglas: ReglaDelIndice[]): IndiceDeReglas {
  const indice: IndiceDeReglas = new Map();
  for (const r of reglas) {
    const k = clave(r.name);
    if (!k) continue;
    const previas = indice.get(k);
    if (previas) previas.push(r);
    else indice.set(k, [r]);
  }
  return indice;
}

/**
 * Separa por comas, salvo las que están adentro de un paréntesis:
 * "Hatred (Orcs, Goblins), Fear" son dos reglas.
 */
export function separarReglas(texto: string): string[] {
  return texto
    .split(/,(?![^(]*\))|\n/)
    .map((r) => r.trim())
    .filter(Boolean);
}

/**
 * Varias reglas comparten nombre (una general y la versión de un ejército).
 * Gana la del ejército de la unidad, y después la de la sección de reglas
 * especiales, que es de la que habla una ficha de unidad.
 */
function elegir(candidatas: ReglaDelIndice[], asociaciones: string[]): ReglaDelIndice | undefined {
  const puntaje = (r: ReglaDelIndice): number =>
    (r.associations.some((a) => asociaciones.includes(a)) ? 2 : 0) +
    (r.ruleType === 'special-rules' ? 1 : 0);
  return [...candidatas].sort(
    (a, b) => puntaje(b) - puntaje(a) || a.slug.length - b.slug.length || a.slug.localeCompare(b.slug),
  )[0];
}

export function enlazarReglas(
  texto: string,
  asociaciones: string[],
  indice: IndiceDeReglas,
  slugs: ReadonlySet<string>,
): ReglaDeUnidad[] {
  return separarReglas(texto).map((nombre) => {
    const k = clave(nombre);
    const fijo = DESTINO_DEL_SITIO[k];
    if (fijo && slugs.has(fijo)) return { nombre, slug: fijo };
    return { nombre, slug: elegir(indice.get(k) ?? [], asociaciones)?.slug ?? null };
  });
}

/** El slug de la regla con la composición del ejército, si el corpus la trae. */
export function composicionDe(asociaciones: string[], slugs: ReadonlySet<string>): string | null {
  for (const a of asociaciones) {
    for (const s of [`${a}-army-list`, `${a}-legacy-army-list`]) if (slugs.has(s)) return s;
  }
  return null;
}

/** Asociaciones que son publicaciones y no ejércitos: no sirven como filtro. */
export function esEjercito(asociacion: string): boolean {
  return !/^(forces-of-fantasy|ravening-hordes|arcane-journal-|battle-march-|regiments?-of-renown)/.test(
    asociacion,
  );
}

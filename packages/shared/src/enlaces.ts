/**
 * Palabras enlazadas: dentro del texto de una regla, los nombres de las reglas
 * a las que enlaza el reglamento original (`links`).
 *
 * Sólo se buscan esas reglas, no todo el reglamento, para no inventar enlaces.
 * Si dos tramos se pisan ("Infantería" dentro de "Infantería Monstruosa"),
 * gana el más largo. Si el mismo tramo nombra a dos o más reglas (hay 91
 * nombres repetidos, como "Mercenarios"), el enlace lleva todas y quien lo
 * toca elige.
 */

export interface Destino {
  slug: string;
  /** En el idioma que se está mostrando. */
  nombre: string;
  /** Capítulo, para distinguir dos reglas con el mismo nombre. */
  capitulo?: string;
}

export type Tramo = string | { texto: string; destinos: Destino[] };

export interface Patron {
  plegado: string;
  destino: Destino;
}

/** Minúsculas y sin tildes, sin cambiar el largo: las posiciones sirven para el original. */
export function plegar(s: string): string {
  let r = '';
  for (const c of s) r += (c.normalize('NFD')[0] ?? c).toLowerCase();
  return r;
}

const CONECTORES = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'y', 'o', 'a', 'en', 'con', 'por', 'of', 'the', 'and', 'to', 'in']);

function plural(palabra: string): string {
  if (palabra.length < 3 || CONECTORES.has(palabra) || /s$/.test(palabra) || /\W/.test(palabra)) return palabra;
  return /[aeiou]$/.test(palabra) ? `${palabra}s` : `${palabra}es`;
}

function singular(palabra: string): string {
  if (palabra.length < 5 || CONECTORES.has(palabra) || /\W/.test(palabra)) return palabra;
  if (/[^aeiou]es$/.test(palabra) && !/(?:ces|ses)$/.test(palabra)) return palabra.slice(0, -2);
  return palabra.endsWith('s') ? palabra.slice(0, -1) : palabra;
}

/** Las formas en que un nombre aparece en el texto: entero, sin "(X)", en plural y en singular. */
export function variantes(nombre: string): string[] {
  const base = plegar(nombre).trim();
  const sinParentesis = base.replace(/\s*\([^)]*\)\s*$/, '').trim();
  const formas = new Set([base, sinParentesis]);
  for (const f of [base, sinParentesis]) {
    formas.add(f.split(' ').map(plural).join(' '));
    formas.add(f.split(' ').map(singular).join(' '));
    // En inglés, sólo la última palabra va en plural ("Killing Blows").
    const partes = f.split(' ');
    const ultima = partes.pop() ?? '';
    if (ultima.length >= 3 && !ultima.endsWith('s')) formas.add([...partes, `${ultima}s`].join(' '));
  }
  return [...formas].filter((f) => f.length >= 3);
}

export function patrones(destinos: Destino[]): Patron[] {
  return destinos.flatMap((destino) => variantes(destino.nombre).map((plegado) => ({ plegado, destino })));
}

const LETRA = /[\p{L}\p{N}]/u;

export function enlazar(texto: string, lista: Patron[]): Tramo[] {
  if (lista.length === 0 || !texto) return [texto];
  const t = plegar(texto);
  // Tramo "inicio:fin" → reglas que nombra.
  const tramos = new Map<string, Map<string, Destino>>();
  for (const p of lista) {
    let i = t.indexOf(p.plegado);
    while (i !== -1) {
      const fin = i + p.plegado.length;
      if (!LETRA.test(t[i - 1] ?? ' ') && !LETRA.test(t[fin] ?? ' ')) {
        const clave = `${i}:${fin}`;
        const m = tramos.get(clave) ?? new Map<string, Destino>();
        m.set(p.destino.slug, p.destino);
        tramos.set(clave, m);
      }
      i = t.indexOf(p.plegado, i + 1);
    }
  }
  // El más largo primero; uno que se pise con uno ya tomado queda afuera.
  const elegidos: Array<{ a: number; b: number; destinos: Destino[] }> = [];
  [...tramos]
    .map(([k, m]) => {
      const [a, b] = k.split(':').map(Number) as [number, number];
      return { a, b, destinos: [...m.values()] };
    })
    .sort((x, y) => y.b - y.a - (x.b - x.a) || x.a - y.a)
    .forEach((c) => {
      if (!elegidos.some((e) => c.a < e.b && e.a < c.b)) elegidos.push(c);
    });
  elegidos.sort((x, y) => x.a - y.a);
  const salida: Tramo[] = [];
  let desde = 0;
  for (const e of elegidos) {
    if (e.a > desde) salida.push(texto.slice(desde, e.a));
    salida.push({ texto: texto.slice(e.a, e.b), destinos: e.destinos });
    desde = e.b;
  }
  if (desde < texto.length) salida.push(texto.slice(desde));
  return salida;
}

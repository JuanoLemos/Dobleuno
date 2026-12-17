/**
 * El reglamento como libro: en qué orden se lee.
 *
 * Adentro de cada capítulo manda el orden impreso (`bookOrder`). Entre capítulos
 * se agrupa por tema, porque el libro reparte la magia en tres lugares y deja las
 * formaciones lejos de las reglas especiales.
 */
export interface ParteDelLibro {
  id: 'conceptos' | 'turno' | 'magia' | 'tropas' | 'partida' | 'otros';
  capitulos: string[];
}

export const PARTES_DEL_LIBRO: readonly ParteDelLibro[] = [
  {
    id: 'conceptos',
    capitulos: [
      'overview-of-the-game',
      'general-principles',
      'model-profiles',
      'forming-units',
      'removing-casualties',
      'model-and-unit-facing',
      'troop-types-at-a-glance',
    ],
  },
  {
    id: 'turno',
    capitulos: [
      'the-turn-sequence',
      'the-strategy-phase',
      'the-movement-phase',
      'movement-in-detail',
      'the-shooting-phase',
      'the-combat-phase',
      'the-psychology-of-war',
    ],
  },
  { id: 'magia', capitulos: ['magic', 'the-lores-of-magic', 'spells', 'magic-items'] },
  {
    id: 'tropas',
    capitulos: [
      'troop-types-in-detail',
      'unusual-formations',
      'command-groups',
      'characters',
      'weapons-of-war',
      'war-machines',
      'special-rules',
    ],
  },
  {
    id: 'partida',
    capitulos: [
      'warhammer-armies',
      'battlefield-terrain',
      'warhammer-battles',
      'campaign-battles',
      'narrative-battles',
      'matched-play',
      'battle-march',
    ],
  },
];

/** Las partes con los capítulos que hay. Uno nuevo en el origen va al final. */
export function armarLibro(existentes: string[]): ParteDelLibro[] {
  const ubicados = new Set(PARTES_DEL_LIBRO.flatMap((p) => p.capitulos));
  return [
    ...PARTES_DEL_LIBRO.map((p) => ({
      ...p,
      capitulos: p.capitulos.filter((c) => existentes.includes(c)),
    })),
    { id: 'otros' as const, capitulos: existentes.filter((c) => !ubicados.has(c)) },
  ].filter((p) => p.capitulos.length > 0);
}

/** Asociaciones que son publicaciones y no ejércitos. */
export function esEjercito(asociacion: string): boolean {
  return !/^(rulebook|matched-play-guide|forces-of-fantasy|ravening-hordes|arcane-journal-|battle-march-|regiments?-of-renown)/.test(
    asociacion,
  );
}

/** Las reglas que comparten varios ejércitos. */
export const VARIOS_EJERCITOS = 'varios';

interface ReglaDelLibro {
  associations: string[];
  bookOrder?: number | null;
  name: string;
}

export interface GrupoDelCapitulo<T> {
  /** null = las del reglamento, para todos. */
  ejercito: string | null;
  reglas: T[];
}

/**
 * Separa las reglas generales de las de cada ejército.
 *
 * El origen numera cada publicación desde 10, así que por `bookOrder` solo se
 * mezclan: "Furia Ancestral" de los enanos caía entre las reglas generales.
 */
export function agruparCapitulo<T extends ReglaDelLibro>(reglas: T[]): GrupoDelCapitulo<T>[] {
  const grupos = new Map<string | null, T[]>();
  for (const r of reglas) {
    const ejercitos = r.associations.filter(esEjercito);
    const clave =
      r.associations.includes('rulebook') || ejercitos.length === 0
        ? null
        : ejercitos.length > 1
          ? VARIOS_EJERCITOS
          : (ejercitos[0] ?? null);
    grupos.set(clave, [...(grupos.get(clave) ?? []), r]);
  }
  const publicacion = (r: T): string => r.associations.find((a) => !esEjercito(a)) ?? '';
  return [...grupos]
    .map(([ejercito, suyas]) => ({
      ejercito,
      reglas: suyas.sort(
        (a, b) =>
          // Adentro del reglamento el orden ya es único; en un ejército, por libro.
          (ejercito === null ? 0 : publicacion(a).localeCompare(publicacion(b))) ||
          (a.bookOrder ?? Infinity) - (b.bookOrder ?? Infinity) ||
          a.name.localeCompare(b.name),
      ),
    }))
    .sort((a, b) => rango(a.ejercito) - rango(b.ejercito));
}

function rango(ejercito: string | null): number {
  return ejercito === null ? 0 : ejercito === VARIOS_EJERCITOS ? 1 : 2;
}

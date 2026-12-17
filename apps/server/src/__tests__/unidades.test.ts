import { describe, expect, it } from 'vitest';

import {
  composicionDe,
  enlazarReglas,
  esEjercito,
  indexarReglas,
  separarReglas,
  type ReglaDelIndice,
} from '../lib/unidades.js';

const regla = (
  slug: string,
  name: string,
  ruleType = 'special-rules',
  associations: string[] = [],
): ReglaDelIndice => ({ slug, name, ruleType, associations });

/** Enlaza contra un corpus armado con estas reglas. */
const enlazar = (texto: string, asociaciones: string[], reglas: ReglaDelIndice[]) =>
  enlazarReglas(
    texto,
    asociaciones,
    indexarReglas(reglas),
    new Set(reglas.map((r) => r.slug)),
  );

describe('separarReglas', () => {
  it('no corta en las comas de adentro de un paréntesis', () => {
    expect(separarReglas('Hatred (Orcs, Goblins), Fear\nFly (9)')).toEqual([
      'Hatred (Orcs, Goblins)',
      'Fear',
      'Fly (9)',
    ]);
  });

  it('sin reglas devuelve una lista vacía', () => {
    expect(separarReglas('')).toEqual([]);
  });
});

describe('enlazarReglas', () => {
  it('enlaza ignorando el parámetro, pero lo conserva en el nombre', () => {
    expect(
      enlazar('Regeneration (5+)', [], [regla('regeneration', 'Regeneration (X+)')]),
    ).toEqual([{ nombre: 'Regeneration (5+)', slug: 'regeneration' }]);
  });

  it('deja sin link lo que el corpus no tiene', () => {
    expect(enlazar('Daemons of Khorne', [], [])).toEqual([
      { nombre: 'Daemons of Khorne', slug: null },
    ]);
  });

  it('con el mismo nombre prefiere la del ejército, y después la regla especial', () => {
    const reglas = [
      regla('warband', 'Warband', 'characters'),
      regla('warband-general', 'Warband'),
      regla('warband-beastmen', 'Warband', 'characters', ['beastmen-brayherds']),
    ];
    expect(enlazar('Warband', ['beastmen-brayherds'], reglas)[0]?.slug).toBe('warband-beastmen');
    expect(enlazar('Warband', ['skaven'], reglas)[0]?.slug).toBe('warband-general');
  });

  it('manda Skirmishers a la formación, si está en el corpus', () => {
    const corta = regla('skirmishers', 'Skirmishers');
    const formacion = regla('skirmish-formation', 'Skirmish Formation', 'unusual-formations');
    expect(enlazar('Skirmishers', [], [corta, formacion])[0]?.slug).toBe('skirmish-formation');
    expect(enlazar('Skirmishers', [], [corta])[0]?.slug).toBe('skirmishers');
  });
});

describe('composicionDe', () => {
  const slugs = new Set(['empire-of-man-army-list', 'skaven-legacy-army-list']);

  it('encuentra la lista del ejército, también las legacy', () => {
    expect(composicionDe(['forces-of-fantasy', 'empire-of-man'], slugs)).toBe(
      'empire-of-man-army-list',
    );
    expect(composicionDe(['skaven'], slugs)).toBe('skaven-legacy-army-list');
  });

  it('null si no hay', () => {
    expect(composicionDe(['realms-of-men'], slugs)).toBeNull();
  });
});

describe('esEjercito', () => {
  it('descarta las publicaciones', () => {
    expect(['forces-of-fantasy', 'arcane-journal-empire-of-man', 'skaven'].filter(esEjercito)).toEqual([
      'skaven',
    ]);
  });
});

import { describe, expect, it } from 'vitest';
import { agruparCapitulo, armarLibro, esEjercito, VARIOS_EJERCITOS } from '@dobleuno/shared';

const regla = (name: string, associations: string[], bookOrder: number | null) => ({
  name,
  associations,
  bookOrder,
});

describe('armarLibro', () => {
  it('muestra sólo los capítulos que hay, y al final los que no conoce', () => {
    const partes = armarLibro(['magic', 'capitulo-nuevo', 'the-lores-of-magic']);
    expect(partes.map((p) => p.id)).toEqual(['magia', 'otros']);
    expect(partes[0]?.capitulos).toEqual(['magic', 'the-lores-of-magic']);
    expect(partes[1]?.capitulos).toEqual(['capitulo-nuevo']);
  });
});

describe('agruparCapitulo', () => {
  it('pone primero las del reglamento y separa las de cada ejército', () => {
    const grupos = agruparCapitulo([
      regla('Ancestral Fury', ['arcane-journal-dwarfen-mountain-holds', 'dwarfen-mountain-holds'], 10),
      regla('Fly', ['rulebook'], 20),
      regla('Ambushers', ['rulebook'], 10),
      regla('Arcane Shield', ['lizardmen'], 10),
      regla('Flail', ['ravening-hordes', 'dark-elves', 'warriors-of-chaos'], 5),
      regla('Grudge', ['forces-of-fantasy', 'dwarfen-mountain-holds'], 10),
    ]);
    expect(grupos.map((g) => g.ejercito)).toEqual([
      null,
      VARIOS_EJERCITOS,
      'dwarfen-mountain-holds',
      'lizardmen',
    ]);
    expect(grupos[0]?.reglas.map((r) => r.name)).toEqual(['Ambushers', 'Fly']);
    // Dos libros del mismo ejército: uno entero y después el otro.
    expect(grupos[2]?.reglas.map((r) => r.name)).toEqual(['Ancestral Fury', 'Grudge']);
  });
});

describe('esEjercito', () => {
  it('distingue un ejército de una publicación', () => {
    const asociaciones = ['rulebook', 'forces-of-fantasy', 'arcane-journal-empire-of-man', 'skaven'];
    expect(asociaciones.filter(esEjercito)).toEqual(['skaven']);
  });
});

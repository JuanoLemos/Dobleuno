/** Palabras enlazadas: nombres, plurales, el tramo más largo y los nombres repetidos. */
import { describe, expect, it } from 'vitest';
import { enlazar, patrones, type Tramo } from '@dobleuno/shared/enlaces';

const enlazados = (t: Tramo[]) =>
  t.filter((x): x is Exclude<Tramo, string> => typeof x !== 'string').map((x) => [x.texto, x.destinos.map((d) => d.slug)]);

describe('enlazar', () => {
  it('encuentra el nombre sin tildes ni mayúsculas, en singular o plural, y conserva el texto original', () => {
    const p = patrones([
      { slug: 'regeneration', nombre: 'Regeneración (X+)' },
      { slug: 'monsters', nombre: 'Monstruos' },
    ]);
    const t = enlazar('Un monstruo con regeneración.', p);
    expect(enlazados(t)).toEqual([
      ['monstruo', ['monsters']],
      ['regeneración', ['regeneration']],
    ]);
    expect(t.map((x) => (typeof x === 'string' ? x : x.texto)).join('')).toBe('Un monstruo con regeneración.');
  });

  it('gana el tramo más largo y no enlaza pedazos de palabras', () => {
    const p = patrones([
      { slug: 'infantry', nombre: 'Infantería' },
      { slug: 'monstrous-infantry', nombre: 'Infantería Monstruosa' },
    ]);
    expect(enlazados(enlazar('La infantería monstruosa y la infantería.', p))).toEqual([
      ['infantería monstruosa', ['monstrous-infantry']],
      ['infantería', ['infantry']],
    ]);
    expect(enlazados(enlazar('Infanterías', patrones([{ slug: 'x', nombre: 'Infant' }])))).toEqual([]);
  });

  it('un nombre que comparten dos reglas lleva las dos', () => {
    const p = patrones([
      { slug: 'mercenaries', nombre: 'Mercenarios' },
      { slug: 'mercenaries-warhammer-armies', nombre: 'Mercenarios' },
    ]);
    expect(enlazados(enlazar('Puede llevar mercenarios.', p))).toEqual([
      ['mercenarios', ['mercenaries', 'mercenaries-warhammer-armies']],
    ]);
  });
});

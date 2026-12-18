/** El buscador del reglamento: palabras, errores de tipeo y orden. */
import { describe, expect, it } from 'vitest';
import { buscar, distancia, indexar, type FichaBuscable } from '@dobleuno/shared/buscador';

const ficha = (slug: string, nombreEs: string, texto = ''): FichaBuscable => ({
  tipo: 'regla',
  slug,
  nombre: slug,
  nombreEs,
  texto: `${nombreEs} ${texto}`.toLowerCase(),
  capitulo: 'special-rules',
});

const ix = indexar([
  ficha('skirmishers', 'Hostigadores', 'una unidad de hostigadores'),
  ficha('skirmishers-and-charge', 'Hostigadores y Carga', 'cuando una unidad de hostigadores carga'),
  ficha('killing-blow', 'Golpe Letal', 'un 6 natural para herir'),
  ficha('fear', 'Miedo', 'chequeo de liderazgo'),
  ficha('terror', 'Terror', 'causa miedo y terror'),
]);

const slugs = (q: string) => buscar(ix, q).map((r) => r.slug);

describe('buscador del reglamento', () => {
  it('encuentra aunque falte o sobre una letra, y pone primero el nombre más parecido', () => {
    expect(slugs('hostigdores')[0]).toBe('skirmishers');
    expect(slugs('golpe letla')[0]).toBe('killing-blow');
    expect(slugs('GOLPÉ')[0]).toBe('killing-blow');
  });

  it('una palabra a medias encuentra la entera', () => {
    expect(slugs('hostig')).toContain('skirmishers-and-charge');
  });

  it('pide todas las palabras, y si ninguna ficha las tiene, muestra las que tienen más', () => {
    expect(slugs('miedo terror')).toEqual(['terror']);
    expect(slugs('miedo dragon')).toEqual(['fear', 'terror']);
  });

  it('sin palabras útiles no devuelve nada', () => {
    expect(buscar(ix, 'de la')).toEqual([]);
  });

  it('cuenta trasposiciones como un solo error', () => {
    expect(distancia('letla', 'letal', 1)).toBe(1);
    expect(distancia('miedo', 'terror', 2)).toBe(3);
  });
});

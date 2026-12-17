import { describe, expect, it } from 'vitest';

import { conservaNumeros, pasarAlGlosario, quedoEnIngles, terminoFijo } from '../glosario.js';

describe('terminoFijo', () => {
  it('ignora mayúsculas y conserva el parámetro', () => {
    expect(terminoFijo('Killing Blow')).toBe('Golpe Letal');
    expect(terminoFijo('killing blow')).toBe('Golpe Letal');
    expect(terminoFijo('Impact Hits (D3)')).toBe('Impactos por Carga (D3)');
    expect(terminoFijo('Una regla inventada')).toBeUndefined();
  });
});

describe('pasarAlGlosario', () => {
  const glosario = new Map([
    ['Old World', 'Viejo Mundo'],
    ['Warhammer: The Old World', 'Warhammer: The Old World'],
    ['Killing Blow', 'Golpe Letal'],
    ['Lance', 'Lanza de Caballería'],
  ]);

  it('traduce lo que quedó en inglés, sin romper los nombres más largos', () => {
    const en = 'In Warhammer: The Old World, Killing Blow…';
    expect(pasarAlGlosario('En Warhammer: The Old World, Killing Blow…', en, glosario)).toBe(
      'En Warhammer: The Old World, Golpe Letal…',
    );
  });

  it('no toca lo que el original no dice, ni lo que también es castellano', () => {
    expect(pasarAlGlosario('Killing Blow', 'Another text', glosario)).toBe('Killing Blow');
    expect(pasarAlGlosario('Lance un dado', 'Lance: roll a dice', glosario)).toBe('Lance un dado');
  });

  it('pasa las siglas de los perfiles', () => {
    expect(pasarAlGlosario('AP -1, WS 4', '', new Map())).toBe('PA -1, HA 4');
  });
});

describe('controles de una traducción', () => {
  it('detecta un texto que sigue en inglés', () => {
    expect(quedoEnIngles('the unit and the model with the banner '.repeat(6))).toBe(true);
    expect(quedoEnIngles('la unidad "The Old World" '.repeat(6))).toBe(false);
  });

  it('detecta un número cambiado', () => {
    expect(conservaNumeros('+1 to hit on a 6', 'con un 6, +1 para impactar')).toBe(true);
    expect(conservaNumeros('+1 to hit', '+2 para impactar')).toBe(false);
  });
});

/** El texto plano de una ficha, vuelto a armar en bloques. */
import { describe, expect, it } from 'vitest';

import { armarBloques, partirEncabezado, partirImportante } from '../lib/formato.js';

describe('armarBloques', () => {
  it('separa el perfil de un arma de sus notas', () => {
    expect(
      armarBloques(
        'Hacha de Dargo (Perfil) · Alcance Combate, Fuerza *, PA -3 · Odio (elfos, enanos), Matamonstruos\nNotas: pesa.',
        ['w', 'p'],
      ),
    ).toEqual([
      {
        tipo: 'perfil',
        nombre: 'Hacha de Dargo',
        valores: [['Alcance', 'Combate'], ['Fuerza', '*'], ['PA', '-3']],
        reglas: ['Odio (elfos, enanos)', 'Matamonstruos'],
      },
      { tipo: 'parrafo', texto: 'Notas: pesa.' },
    ]);
  });

  it('arma la tabla, con el nombre y la celda vacía en su lugar', () => {
    expect(
      armarBloques('Armaduras (Tabla) · Tipo\nValor\nLigera\n6+\nNinguna', [
        'e:t0.0.0h', 't0.0.1h', 't0.1.0', 't0.1.1', 't0.2.1',
      ]),
    ).toEqual([
      { tipo: 'titulo', texto: 'Armaduras' },
      { tipo: 'tabla', encabezado: ['Tipo', 'Valor'], filas: [['Ligera', '6+'], ['', 'Ninguna']] },
    ]);
  });

  it('junta las viñetas seguidas y aparta la nota con asterisco', () => {
    expect(armarBloques('Hace:\nuno\ndos\n*Extremadamente común', ['p', 'l', 'l', 'p'])).toEqual([
      { tipo: 'parrafo', texto: 'Hace:' },
      { tipo: 'lista', numerada: false, items: ['uno', 'dos'] },
      { tipo: 'nota', texto: '*Extremadamente común' },
    ]);
  });

  it('si el formato no coincide con las líneas, muestra párrafos', () => {
    expect(armarBloques('a\nb', ['h'])).toEqual([
      { tipo: 'parrafo', texto: 'a' },
      { tipo: 'parrafo', texto: 'b' },
    ]);
  });
});

describe('lo que se resalta', () => {
  const resaltado = (t: string) => partirImportante(t).filter((_, i) => i % 2 === 1);

  it('límites, excepciones y números, sin perder texto', () => {
    const t = 'No puede marchar a 8" o menos, salvo que saque 4+ en 1D6. Una vez por partida.';
    expect(resaltado(t)).toEqual(['No puede', '8"', 'salvo que', '4+', '1D6', 'Una vez por partida']);
    expect(partirImportante(t).join('')).toBe(t);
  });

  it('también en inglés, y sólo palabras enteras', () => {
    expect(resaltado('It cannot move unless it passes. Mustard.')).toEqual(['cannot', 'unless']);
  });

  it('separa el encabezado de la frase', () => {
    expect(partirEncabezado('Notas: pesa.')).toEqual(['Notas:', ' pesa.']);
    expect(partirEncabezado('No hace nada. Salvo esto: algo.')).toEqual(['', 'No hace nada. Salvo esto: algo.']);
  });
});

describe('cursivas del reglamento', () => {
  it('separa aclaraciones, ejemplos y ambientación', async () => {
    const { clasificarCursiva } = await import('../lib/formato.js');
    expect(clasificarCursiva('Tené en cuenta que este modificador no es acumulativo.')).toBe('aclaracion');
    expect(clasificarCursiva('Notas: el portador es Impetuoso.')).toBe('aclaracion');
    expect(clasificarCursiva('Note that this modifier is not cumulative.')).toBe('aclaracion');
    expect(clasificarCursiva('Por ejemplo, Jonathan decide su lista.')).toBe('ejemplo');
    expect(clasificarCursiva('El Hechicero Skaven apunta con una garra carnosa.')).toBe('ambientacion');
  });

  it('una aclaración con asterisco no queda como nota del libro', () => {
    expect(armarBloques('*Tené en cuenta que se tira todo.', ['i'])).toEqual([
      { tipo: 'aclaracion', texto: 'Tené en cuenta que se tira todo.' },
    ]);
  });
});

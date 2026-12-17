/** Tests de las erratas, las preguntas frecuentes y los hechizos. */
import { describe, expect, it } from 'vitest';

import { fichasPorAclaracion, procesar } from '../aclaraciones.js';
import { parseSpell, slugDeHechizo } from '../parse-tow.js';

const texto = (value: string) => ({ nodeType: 'text', value, marks: [], data: {} });
const parrafo = (t: string) => ({ nodeType: 'paragraph', content: [texto(t)], data: {} });
const doc = (...content: unknown[]) => ({ nodeType: 'document', content, data: {} });

describe('fichasPorAclaracion', () => {
  it('junta todas las fichas que enlazan una aclaración, sin repetir', () => {
    const cita = { fields: { faq: [{ sys: { id: 'a' } }, { sys: { id: 'a' } }] } };
    const mapa = fichasPorAclaracion([
      { kind: 'rule', slug: 'turn', crossReference: cita },
      { kind: 'unit', slug: 'halberdiers', crossReference: [cita] },
      { kind: 'item', slug: 'sin-nada' },
    ]);
    expect(mapa.get('a')).toEqual(['rule-turn', 'unit-halberdiers']);
  });
});

describe('procesar', () => {
  it('arma la aclaración con sus fichas y descarta las vacías', () => {
    const r = procesar(
      'faq',
      [
        { sys: { id: 'a' }, fields: { question: '¿Sí?', body: doc(parrafo('No.')), source: 'FAQ' } },
        { sys: { id: 'b' }, fields: { question: '¿Y esto?', body: doc() } },
      ],
      new Map([['a', ['rule-turn']]]),
    );
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ id: 'faq-a', title: '¿Sí?', text: 'No.', refs: ['rule-turn'] });
  });
});

describe('hechizos', () => {
  it('no pisan la ficha de la regla que se llama igual', () => {
    expect(slugDeHechizo('soul-eater')).toBe('soul-eater-spell');
    expect(slugDeHechizo('fireball')).toBe('fireball');
  });

  it('pasan la tabla a líneas "Campo: valor"', () => {
    const celda = (t: string) => ({ nodeType: 'table-cell', content: [parrafo(t)] });
    const fila = (...c: string[]) => ({ nodeType: 'table-row', content: c.map(celda) });
    const r = parseSpell({
      kind: 'spell',
      slug: 'fireball',
      url: 'https://example.com/spell/fireball',
      fetchedAt: '2026-12-16T00:00:00Z',
      entry: {
        fields: {
          name: 'Fireball',
          body: doc(
            { nodeType: 'table', content: [fila('Casting Value', '8+'), fila('Range', '24"')] },
            parrafo('Hits.'),
          ),
        },
      },
    } as unknown as Parameters<typeof parseSpell>[0]);
    expect(r.ruleType).toBe('spells');
    expect(r.text).toContain('Casting Value: 8+\nRange: 24"\nHits.');
  });
});

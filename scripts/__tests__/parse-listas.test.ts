/**
 * Tests del lector de listas de composición. Las líneas son inventadas con la
 * forma de las reales: el texto del reglamento no entra al repositorio.
 */
import { describe, it, expect } from 'vitest';
import { parseListaDeEjercito } from '../parse-listas.js';

const t = (value: string) => ({ nodeType: 'text', value });
const u = (slug: string, nombre = slug) => enlace(slug, nombre, 'armyListEntry');
const r = (slug: string, nombre = slug) => enlace(slug, nombre, 'rule');
function enlace(slug: string, nombre: string, tipo: string) {
  return {
    nodeType: 'entry-hyperlink',
    content: [t(nombre)],
    data: { target: { sys: { contentType: { sys: { id: tipo } } }, fields: { slug } } },
  };
}
const p = (...content: unknown[]) => ({ nodeType: 'paragraph', content });
const li = (...content: unknown[]) => ({ nodeType: 'list-item', content });
const ul = (...content: unknown[]) => ({ nodeType: 'unordered-list', content });
const h = (texto: string) => ({ nodeType: 'heading-3', content: [t(texto)] });

function leer(...items: unknown[]) {
  const lista = parseListaDeEjercito('x-army-list', 'X', 'x', {
    nodeType: 'document',
    content: [h('Special'), p(t("Up to 50% of your army's points value may be spent on:")), ul(...items)],
  });
  return lista!.categorias[0]!;
}

describe('parseListaDeEjercito', () => {
  it('lee el porcentaje y el límite por cada 1.000 puntos', () => {
    const c = leer(li(p(t('0-2 '), u('ogros'), t(' or '), u('trolls'), t(' per 1,000 points'))));
    expect(c).toMatchObject({ id: 'special', limite: 'max', porcentaje: 50 });
    expect(c.entradas[0]).toMatchObject({ unidades: ['ogros', 'trolls'], max: 2, porMil: true });
  });

  it('separa la condición del General de lo que habilita', () => {
    const c = leer(li(p(t('If your General is a '), u('rey'), t(', 0-1 unit of '), u('guardia'), t(' may be taken'))));
    expect(c.entradas[0]).toMatchObject({ siGeneral: ['rey'], unidades: ['guardia'], max: 1 });
  });

  it('"por cada X elegido" no ofrece X', () => {
    const c = leer(li(p(t('0-1 unit of '), u('monjes'), t(' per '), u('sacerdote'), t(' taken'))));
    expect(c.entradas[0]).toMatchObject({ unidades: ['monjes'], porCada: ['sacerdote'], max: 1 });
  });

  it('junta las máquinas de guerra que vienen en una lista de abajo', () => {
    const c = leer(
      li(p(t('0-3 war machines chosen from the following list per 1,000 points:')), ul(li(p(u('canon'))), li(p(u('mortero'))))),
    );
    expect(c.entradas).toHaveLength(1);
    expect(c.entradas[0]).toMatchObject({ unidades: ['canon', 'mortero'], max: 3, porMil: true });
  });

  it('lee el General nombrado por una regla', () => {
    const c = leer(
      li(p(t('If your General is a:')), ul(li(p(r('demonio-rojo'), t(', '), u('mastines'), t(' may be taken'))))),
    );
    expect(c.entradas[0]).toMatchObject({ siGeneralTieneRegla: 'demonio-rojo', unidades: ['mastines'] });
  });

  it('una condición que no enlaza a nadie queda para revisar', () => {
    const c = leer(li(p(t('0-1 '), u('garrapatos'), t(' per Goblin Shaman taken'))));
    expect(c.entradas[0]).toMatchObject({ unidades: ['garrapatos'], max: 1, aRevisar: true });
    expect(c.entradas[0]!.porCada).toBeUndefined();
  });
});

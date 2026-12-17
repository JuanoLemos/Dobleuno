/** Reglas para armar una lista (packages/shared/src/composicion.ts). */
import { describe, expect, it } from 'vitest';
import {
  leerOpciones,
  partesDeUnidad,
  permite,
  puntosDeUnidad,
  validarLista,
  type CodigoDeProblema,
  type DatosDeUnidad,
  type EntradaDeLista,
  type ListaDeEjercito,
  type ListUnit,
  type UnitCategory,
} from '@dobleuno/shared';

let n = 0;
function unidad(slug: string, category: UnitCategory, points: number, extra: Partial<ListUnit> = {}): ListUnit {
  return { id: `u${n++}`, ref: `unit-${slug}`, name: slug, category, points, models: 10, options: [], magicItems: [], ...extra };
}
function datos(slug: string, extra: Partial<DatosDeUnidad> = {}): [string, DatosDeUnidad] {
  return [
    slug,
    { slug, unitCategory: 'Infantry', troopTypes: ['Regular Infantry'], profile: [{ Ld: '7' }], specialRules: '', options: '', unitSize: '10+', cost: 5, costOverride: '', ...extra },
  ];
}
const personaje = { unitCategory: 'Character', unitSize: '1', cost: 100 };
const CATALOGO = new Map([
  datos('general', { ...personaje, profile: [{ Ld: '9' }] }),
  datos('capitan', { ...personaje, profile: [{ Ld: '8' }] }),
  datos('solitario', { ...personaje, profile: [{ Ld: '10' }], specialRules: 'Loner, Fly (9)' }),
  datos('heroe', { ...personaje, unitCategory: 'Named Character' }),
  datos('lanceros'),
  datos('guardia'),
  datos('canon', { troopTypes: ['War Machine'], unitSize: '1' }),
]);
const entrada = (unidades: string[], extra: Partial<EntradaDeLista> = {}): EntradaDeLista => ({ texto: '', unidades, ...extra });
const EJERCITO: ListaDeEjercito = {
  slug: 'x-army-list',
  nombre: 'X',
  ejercito: 'x',
  categorias: [
    { id: 'characters', limite: 'max', porcentaje: 50, entradas: [entrada(['general', 'capitan', 'solitario'])] },
    { id: 'core', limite: 'min', porcentaje: 25, entradas: [entrada(['lanceros'])] },
    {
      id: 'special',
      limite: 'max',
      porcentaje: 50,
      entradas: [entrada(['canon'], { max: 1, porMil: true }), entrada(['guardia'], { max: 1, siGeneral: ['general'] })],
    },
  ],
};

const General = () => unidad('general', 'characters', 100, { models: 1 });
const basicas = () => [1, 2, 3].map(() => unidad('lanceros', 'core', 200));
function problemas(units: ListUnit[], pointsLimit = 2000): CodigoDeProblema[] {
  return validarLista({ units, pointsLimit }, EJERCITO, CATALOGO).problemas.map((p) => p.codigo);
}

describe('validarLista', () => {
  it('acepta una lista que cumple', () => {
    expect(problemas([General(), ...basicas()])).toEqual([]);
  });

  it('los porcentajes son sobre los puntos acordados, no sobre lo gastado', () => {
    const r = validarLista({ units: [General(), ...basicas()], pointsLimit: 4000 }, EJERCITO, CATALOGO);
    expect(r.problemas).toEqual([expect.objectContaining({ codigo: 'categoria-min', hay: 600, corresponde: 1000 })]);
  });

  it('avisa si se pasa del total', () => {
    expect(problemas([General(), ...basicas()], 600)).toContain('sobre-total');
  });

  it('pide un General y tres unidades que cuenten', () => {
    const r = problemas([unidad('lanceros', 'core', 600), unidad('canon', 'special', 100), unidad('canon', 'special', 100)]);
    expect(r).toEqual(expect.arrayContaining(['sin-general', 'tres-unidades']));
  });

  it('el General es el de más Liderazgo, sin contar a los solitarios', () => {
    const g = General();
    const c = unidad('capitan', 'characters', 50, { models: 1 });
    const s = unidad('solitario', 'characters', 50);
    const r = validarLista({ units: [c, s, g, ...basicas()], pointsLimit: 2000 }, EJERCITO, CATALOGO);
    expect(r.general).toBe(g.id);
    expect(problemas([{ ...c, general: true }, g, ...basicas()])).toEqual(['general-liderazgo']);
  });

  it('cuenta el límite por cada 1.000 puntos completos', () => {
    const dos = [1, 2].map(() => unidad('canon', 'special', 100, { models: 1 }));
    expect(problemas([General(), ...basicas(), ...dos], 2000)).toEqual([]);
    expect(problemas([General(), ...basicas(), ...dos], 1999)).toEqual(['entrada-max']);
  });

  it('una unidad atada al General no entra con otro', () => {
    const guardia = unidad('guardia', 'special', 100);
    expect(problemas([General(), ...basicas(), guardia])).toEqual([]);
    expect(problemas([unidad('capitan', 'characters', 50, { models: 1 }), ...basicas(), guardia])).toEqual(['condicion']);
  });

  it('un personaje con nombre entra una sola vez', () => {
    const heroe = () => unidad('heroe', 'characters', 50, { models: 1 });
    expect(problemas([General(), heroe(), ...basicas()])).toEqual([]);
    expect(problemas([General(), heroe(), heroe(), ...basicas()])).toEqual(['nombrado-repetido']);
  });
});

describe('puntos y tamaño', () => {
  it('lo que se paga por miniatura se multiplica', () => {
    const u = unidad('lanceros', 'core', 50, {
      options: [
        { name: 'escudos', points: 1, perModel: true },
        { name: 'músico', points: 5 },
      ],
      items: [{ slug: 'x', name: 'x', points: 25, line: 3 }],
    });
    expect(puntosDeUnidad(u)).toBe(50 + 10 + 5 + 25);
  });

  it.each([
    ['10+', 10, null],
    ['5-20', 5, 20],
    ['1', 1, 1],
  ])('lee el tamaño %s', (unitSize, min, max) => {
    expect(partesDeUnidad({ unitSize, cost: 5, costOverride: '' })).toEqual([{ nombre: '', costo: 5, min, max }]);
  });

  it('separa las unidades de dos partes', () => {
    const partes = partesDeUnidad({ unitSize: '3+/1+', cost: null, costOverride: '5 points per Keeper, 60 points per Beast' });
    expect(partes).toMatchObject([
      { nombre: 'Keeper', costo: 5, min: 3 },
      { nombre: 'Beast', costo: 60, min: 1 },
    ]);
  });
});

describe('leerOpciones', () => {
  const opciones = leerOpciones(
    [
      'The entire unit must take one of the following:',
      '  Spears (+1 point per model)',
      '  Halberds (Free)',
      '0-1 unit per 1,000 points may:',
      '  Have a special rule (+2 points per model)',
      'A Captain may purchase magic items up to a total of 50 points',
      'Purchase a magic standard worth up to 25 points',
    ].join('\n'),
  );

  it('lee costo, grupo y si hay que elegir una', () => {
    expect(opciones[1]).toMatchObject({ texto: 'Spears', costo: 1, porModelo: true, grupo: 0, excluyente: true, obligatoria: true });
    expect(opciones[2]).toMatchObject({ texto: 'Halberds', costo: 0 });
    expect(opciones[4]).toMatchObject({ excluyente: false, limite: { max: 1, porMil: true } });
  });

  it('distingue los permisos para comprar objetos', () => {
    expect(opciones[5]!.objetos).toEqual({ que: 'magic items', puntos: 50, cantidad: null });
    expect(opciones[6]!.objetos).toEqual({ que: 'magic standard', puntos: 25, cantidad: 1 });
    const estandarte = { type: 'Magic Standard', itemTypes: ['magic-standards-type'] };
    expect(permite(opciones[5]!.objetos!, estandarte)).toBe(false);
    expect(permite(opciones[6]!.objetos!, estandarte)).toBe(true);
  });
});

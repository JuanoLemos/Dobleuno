/**
 * Modo local (la app instalada): la API contestada sin servidor.
 * El archivo del teléfono se reemplaza por memoria; el reglamento, por uno mínimo.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const disco = new Map<string, string>();
const listo = <T,>(v: T): Promise<T> => Promise.resolve(v);
vi.mock('../local/archivos.js', () => ({
  leer: (n: string) => listo(disco.get(n) ?? null),
  escribir: (n: string, t: string) => listo(void disco.set(n, t)),
  borrar: (n: string) => listo(void disco.delete(n)),
  listar: (p = '') => listo([...disco.keys()].filter((k) => k.startsWith(p))),
  escribirBinario: (n: string, b64: string, mime: string) => listo(void disco.set(n, `data:${mime};base64,${b64}`)),
  leerBinario: (n: string) => listo(disco.get(n)?.split(',')[1] ?? null),
  urlDe: (n: string) => listo(disco.get(n) ?? null),
  blobABase64: () => listo('AAAA'),
}));

import { ApiError } from '../lib/api.js';
import { lexemas } from '../local/busqueda.js';
import { cronicas, fotos } from '../local/cronicas.js';
import { buscarLexico } from '../local/oraculo.js';
import { batallas, listas } from '../local/propios.js';
import { indexar, usarReglamento, type Paquete } from '../local/reglamento.js';
import { armarRespaldo, restaurar, resumen } from '../local/respaldo.js';
import { pedirLocal } from '../local/rutas.js';

const regla = (slug: string, name: string, nameEs: string, description: string, links: string[] = []) => ({
  id: `rule-${slug}`,
  slug,
  name,
  description,
  nameEs,
  descriptionEs: description,
  ruleType: 'special-rules',
  associations: [],
  related: [],
  links,
  sectionOrder: null,
  bookOrder: null,
  figures: [],
  format: [],
  sourcePage: '',
  sourceUrl: '',
  searchText: `${name} ${nameEs} ${description}`.toLowerCase(),
});

const PAQUETE: Paquete = {
  version: 1,
  generado: '2026-12-18',
  units: [],
  specialRules: [
    regla('killing-blow', 'Killing Blow', 'Golpe Letal', 'Un 6 para herir mata sin salvación por armadura.'),
    regla('armour-bane', 'Armour Bane', 'Perforante', 'Empeora la salvación. Ver Golpe Letal.', ['killing-blow']),
  ],
  magicItems: [],
  rulings: [],
  armyLists: [],
  chunks: [
    { id: 'chunk-rule-killing-blow', source: 'rule', ref: 'rule-killing-blow', title: 'Killing Blow', titleEs: 'Golpe Letal', text: 'Si sacás un 6 para herir, la miniatura muere sin tirada de salvación por armadura.', textEn: null, faction: null },
    { id: 'chunk-rule-armour-bane', source: 'rule', ref: 'rule-armour-bane', title: 'Armour Bane', titleEs: 'Perforante', text: 'Empeora la tirada de salvación por armadura.', textEn: null, faction: null },
  ],
};

beforeEach(() => {
  disco.clear();
  for (const c of [listas, batallas, cronicas, fotos]) c.olvidar();
  usarReglamento(PAQUETE);
});

describe('Codex local', () => {
  it('busca y ordena como el servidor: el nombre exacto primero', async () => {
    const r = await pedirLocal<{ total: number; rules: Array<{ slug: string }> }>('/api/rules?q=golpe letal');
    expect(r.total).toBe(2);
    expect(r.rules[0]?.slug).toBe('killing-blow');
  });

  it('una regla corta trae entera la que la desarrolla', async () => {
    const r = await pedirLocal<{ explainedBy: Array<{ slug: string }> }>('/api/rules/armour-bane');
    expect(r.explainedBy.map((e) => e.slug)).toEqual(['killing-blow']);
  });

  it('lo que no existe es un 404, como en el servidor', async () => {
    await expect(pedirLocal('/api/rules/no-existe')).rejects.toMatchObject({ status: 404 });
    await expect(pedirLocal('/api/mesas')).rejects.toBeInstanceOf(ApiError);
  });
});

describe('Listas, batallas y crónicas locales', () => {
  async function unaLista() {
    const { list } = await pedirLocal<{ list: { id: string } }>('/api/lists', {
      method: 'POST',
      body: {
        name: 'Imperio 2000',
        faction: 'ejercito-de-prueba',
        totalPoints: 120,
        units: [{ id: 'u1', ref: 'unit-x', name: 'Lanceros', category: 'core', points: 120, models: 20, options: [], magicItems: [] }],
      },
    });
    return list.id;
  }

  it('crea, cambia y borra una lista, y la guarda en el archivo', async () => {
    const id = await unaLista();
    await pedirLocal(`/api/lists/${id}`, { method: 'PATCH', body: { name: 'Imperio 2500' } });
    const { lists } = await pedirLocal<{ lists: Array<{ name: string }> }>('/api/lists');
    expect(lists.map((l) => l.name)).toEqual(['Imperio 2500']);
    expect(disco.get('listas.json')).toContain('Imperio 2500');
    await pedirLocal(`/api/lists/${id}`, { method: 'DELETE' });
    expect((await pedirLocal<{ count: number }>('/api/lists')).count).toBe(0);
  });

  it('una batalla toma las unidades de la lista; la crónica pide que esté terminada', async () => {
    const listaId = await unaLista();
    const { battle } = await pedirLocal<{ battle: { id: string; data: { units: Array<{ modelsStart: number }> } } }>(
      '/api/battles',
      { method: 'POST', body: { name: 'Choque', playerListId: listaId } },
    );
    expect(battle.data.units[0]?.modelsStart).toBe(20);

    await expect(
      pedirLocal('/api/cronicas', { method: 'POST', body: { battleId: battle.id } }),
    ).rejects.toMatchObject({ status: 400 });

    await pedirLocal(`/api/battles/${battle.id}`, { method: 'PATCH', body: { status: 'finished' } });
    const cronica = await pedirLocal<{ id: string }>('/api/cronicas', { method: 'POST', body: { battleId: battle.id } });

    // Sin clave de DeepSeek se avisa, no se inventa un relato.
    await expect(
      pedirLocal(`/api/cronicas/${cronica.id}/generar`, { method: 'POST', body: {} }),
    ).rejects.toMatchObject({ status: 503 });

    // Borrar la batalla borra su crónica, como el ON DELETE CASCADE.
    await pedirLocal(`/api/battles/${battle.id}`, { method: 'DELETE' });
    expect((await pedirLocal<{ count: number }>('/api/cronicas')).count).toBe(0);
  });

  it('la pantalla no puede modificar lo guardado por la espalda', async () => {
    const id = await unaLista();
    const una = await pedirLocal<{ name: string }>(`/api/lists/${id}`);
    una.name = 'otra cosa';
    expect((await pedirLocal<{ name: string }>(`/api/lists/${id}`)).name).toBe('Imperio 2000');
  });
});

describe('Respaldo', () => {
  it('lo que se guarda vuelve entero después de perderlo', async () => {
    await pedirLocal('/api/lists', { method: 'POST', body: { name: 'A', faction: 'x', units: [] } });
    await pedirLocal('/api/lists', { method: 'POST', body: { name: 'B', faction: 'x', units: [] } });
    const r = await armarRespaldo();
    expect(resumen(r).listas).toBe(2);

    disco.clear();
    listas.olvidar();
    expect((await pedirLocal<{ count: number }>('/api/lists')).count).toBe(0);

    await restaurar(r);
    expect((await pedirLocal<{ count: number }>('/api/lists')).count).toBe(2);
  });
});

describe('Búsqueda del oráculo', () => {
  // Lo que devuelve to_tsvector en Postgres 16 para los mismos textos.
  it('saca palabras vacías y reduce a la raíz, como Postgres', () => {
    expect(new Set(lexemas('¿Cómo funcionan las cargas? 2D6 close-order Golpe Letal', 'es'))).toEqual(
      new Set(['2d6', 'carg', 'clos', 'close-ord', 'com', 'funcion', 'golp', 'letal', 'order']),
    );
    expect(new Set(lexemas("Close-order units can't flee 2D6", 'en'))).toEqual(
      new Set(['2d6', 'close', 'close-ord', 'flee', 'order', 'unit']),
    );
  });

  it('la ficha que la pregunta nombra va primero', () => {
    const rg = indexar(PAQUETE);
    const r = buscarLexico(rg, '¿qué hace Golpe Letal con la armadura?', { limit: 8, lang: 'es' });
    expect(r[0]).toMatchObject({ chunk: { id: 'chunk-rule-killing-blow' }, nombrado: true });
  });
});

/**
 * El índice del buscador del reglamento (`GET /api/buscar`), armado una vez por
 * proceso: el reglamento cambia sólo al recargar la KB, y ahí se reinicia el server.
 */
import { buscar, fichasBuscables, indexar, type Encontrada, type Indice } from '@dobleuno/shared/buscador';

import { db } from '../db/client.js';
import { magicItems, specialRules, units } from '../db/schema/kb.js';

let indice: Promise<Indice> | null = null;

async function armar(): Promise<Indice> {
  const campos = { slug: specialRules.slug, name: specialRules.name, nameEs: specialRules.nameEs, searchText: specialRules.searchText };
  const [reglas, objetos, unidades] = await Promise.all([
    db.select({ ...campos, ruleType: specialRules.ruleType }).from(specialRules),
    db
      .select({ slug: magicItems.slug, name: magicItems.name, nameEs: magicItems.nameEs, searchText: magicItems.searchText })
      .from(magicItems),
    db.select({ slug: units.slug, name: units.name, es: units.es, searchText: units.searchText }).from(units),
  ]);
  return indexar(fichasBuscables({ reglas, objetos, unidades }));
}

export async function buscarEnReglamento(q: string, limite?: number): Promise<Encontrada[]> {
  indice ??= armar().catch((err: unknown) => {
    indice = null;
    throw err;
  });
  return buscar(await indice, q, limite);
}

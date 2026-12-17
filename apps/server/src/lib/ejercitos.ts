/**
 * Un ejército listo para armar: su lista de composición, sus unidades y los
 * objetos que puede comprar.
 */
import { arrayContains, eq, inArray, or } from 'drizzle-orm';
import {
  ejercitoDe,
  FAMILIAS_COMUNES,
  slugDe,
  validarLista,
  type List,
  type ListaDeEjercito,
  type ObjetoDeEjercito,
  type ResultadoDeLista,
} from '@dobleuno/shared';

import { db } from '../db/client.js';
import { armyLists, magicItems, units } from '../db/schema/kb.js';

type FilaUnidad = typeof units.$inferSelect;

export interface Ejercito {
  lista: ListaDeEjercito;
  unidades: FilaUnidad[];
  objetos: ObjetoDeEjercito[];
}

export async function listarEjercitos(): Promise<Array<{ army: string; name: string }>> {
  return db
    .select({ army: armyLists.army, name: armyLists.name })
    .from(armyLists)
    .orderBy(armyLists.army);
}

/**
 * Las unidades son las que nombra la lista, más los personajes con nombre del
 * ejército: la lista no los menciona, pero cuentan como personajes. Las que
 * sólo existen en un Ejército de Infamia quedan afuera.
 */
export async function cargarEjercito(faccion: string): Promise<Ejercito | null> {
  const army = ejercitoDe(faccion);
  const [fila] = await db.select().from(armyLists).where(eq(armyLists.army, army)).limit(1);
  if (!fila) return null;

  const slugs = [...new Set(fila.data.categorias.flatMap((c) => c.entradas.flatMap((e) => e.unidades)))];
  const [delEjercito, objetos] = await Promise.all([
    db
      .select()
      .from(units)
      .where(
        or(
          slugs.length > 0 ? inArray(units.slug, slugs) : undefined,
          arrayContains(units.associations, [army]),
        ),
      ),
    db
      .select()
      .from(magicItems)
      .where(
        or(
          arrayContains(magicItems.associations, [army]),
          ...FAMILIAS_COMUNES.map((f) => arrayContains(magicItems.itemTypes, [f])),
        ),
      ),
  ]);
  const enLista = new Set(slugs);

  return {
    lista: fila.data,
    unidades: delEjercito.filter((u) => enLista.has(u.slug) || u.unitCategory === 'Named Character'),
    objetos: objetos.map((o) => ({
      slug: o.slug,
      name: o.name,
      nameEs: o.nameEs,
      type: o.type,
      cost: o.cost,
      itemTypes: o.itemTypes,
      // Lo dice el propio texto del objeto, con un asterisco al pie.
      comun: /extremely common/i.test(o.description),
    })),
  };
}

/** Juzga una lista guardada. null = ese ejército no está en el corpus. */
export async function juzgarLista(list: List): Promise<ResultadoDeLista | null> {
  const ejercito = await cargarEjercito(list.faction);
  if (!ejercito) return null;
  const datos = new Map(ejercito.unidades.map((u) => [u.slug, u]));

  // Una unidad que ya no ofrece el ejército igual tiene que poder juzgarse.
  const faltan = list.units.map(slugDe).filter((s) => !datos.has(s));
  if (faltan.length > 0) {
    for (const u of await db.select().from(units).where(inArray(units.slug, faltan))) datos.set(u.slug, u);
  }
  return validarLista(list, ejercito.lista, datos, new Map(ejercito.objetos.map((o) => [o.slug, o])));
}

/**
 * El reglamento del modo local: un JSON de sólo lectura que viaja con la app
 * (lo arma `npm run exportar:local -w @dobleuno/server`) y se tiene en memoria.
 * Son unos 13 MB: buscar en arrays alcanza, no hace falta una base.
 */
import type { Figura, ListaDeEjercito } from '@dobleuno/shared';
import type { Fragmento } from '@dobleuno/shared/oraculo';

export interface FilaRegla {
  id: string;
  slug: string;
  name: string;
  description: string;
  nameEs: string | null;
  descriptionEs: string | null;
  ruleType: string;
  associations: string[];
  related: string[];
  links: string[];
  sectionOrder: number | null;
  bookOrder: number | null;
  figures: Figura[];
  format: string[];
  sourcePage: string;
  sourceUrl: string;
  searchText: string | null;
}

export interface FilaObjeto {
  id: string;
  slug: string;
  name: string;
  type: string;
  cost: number;
  description: string;
  nameEs: string | null;
  descriptionEs: string | null;
  format: string[];
  itemTypes: string[];
  associations: string[];
  sourcePage: string;
  sourceUrl: string;
  searchText: string | null;
}

export interface FilaUnidad {
  id: string;
  slug: string;
  name: string;
  nameSingular: string;
  army: string;
  associations: string[];
  unitCategory: string;
  troopTypes: string[];
  profile: Array<Record<string, string>>;
  baseSize: string;
  unitSize: string;
  cost: number | null;
  costOverride: string;
  armourValue: string;
  equipment: string;
  specialRules: string;
  options: string;
  es: { name: string } & Record<string, unknown> | null;
  sourcePage: string;
  sourceUrl: string;
  searchText: string | null;
}

export interface FilaAclaracion {
  id: string;
  kind: 'faq' | 'errata';
  title: string;
  body: string;
  titleEs: string | null;
  bodyEs: string | null;
  document: string;
  section: string;
  sortOrder: number;
  refs: string[];
  searchText: string | null;
}

export interface FilaEjercito {
  army: string;
  slug: string;
  name: string;
  data: ListaDeEjercito;
}

export interface Paquete {
  version: number;
  generado: string;
  units: FilaUnidad[];
  specialRules: FilaRegla[];
  magicItems: FilaObjeto[];
  rulings: FilaAclaracion[];
  armyLists: FilaEjercito[];
  chunks: Fragmento[];
}

export interface Reglamento extends Paquete {
  reglaPorSlug: Map<string, FilaRegla>;
  reglaPorId: Map<string, FilaRegla>;
  objetoPorSlug: Map<string, FilaObjeto>;
  objetoPorId: Map<string, FilaObjeto>;
  unidadPorSlug: Map<string, FilaUnidad>;
  unidadPorId: Map<string, FilaUnidad>;
  /** Las aclaraciones que nombran cada ficha (por id de la ficha). */
  aclaracionesDe: Map<string, FilaAclaracion[]>;
  fragmentoPorId: Map<string, Fragmento>;
}

/** Arma los índices. Aparte de la carga para poder probarlo con el archivo del disco. */
export function indexar(p: Paquete): Reglamento {
  const aclaracionesDe = new Map<string, FilaAclaracion[]>();
  for (const a of p.rulings) {
    for (const ref of a.refs) {
      const lista = aclaracionesDe.get(ref);
      if (lista) lista.push(a);
      else aclaracionesDe.set(ref, [a]);
    }
  }
  return {
    ...p,
    reglaPorSlug: new Map(p.specialRules.map((r) => [r.slug, r])),
    reglaPorId: new Map(p.specialRules.map((r) => [r.id, r])),
    objetoPorSlug: new Map(p.magicItems.map((r) => [r.slug, r])),
    objetoPorId: new Map(p.magicItems.map((r) => [r.id, r])),
    unidadPorSlug: new Map(p.units.map((r) => [r.slug, r])),
    unidadPorId: new Map(p.units.map((r) => [r.id, r])),
    aclaracionesDe,
    fragmentoPorId: new Map(p.chunks.map((c) => [c.id, c])),
  };
}

let carga: Promise<Reglamento> | null = null;

/** El reglamento, cargado una sola vez. */
export function reglamento(): Promise<Reglamento> {
  carga ??= fetch('/datos/reglamento.json')
    .then((r) => {
      if (!r.ok) throw new Error(`No se encontró el reglamento empaquetado (HTTP ${r.status})`);
      return r.json() as Promise<Paquete>;
    })
    .then(indexar)
    .catch((err: unknown) => {
      carga = null; // que el próximo intento vuelva a probar
      throw err;
    });
  return carga;
}

/** Para los tests: usar un paquete ya leído. */
export function usarReglamento(p: Paquete): void {
  carga = Promise.resolve(indexar(p));
}

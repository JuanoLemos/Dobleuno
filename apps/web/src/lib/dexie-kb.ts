/**
 * Dexie — cache local del Codex (offline-first).
 *
 * Réplica de las tablas de Postgres, para que el Codex se pueda leer al lado
 * de la mesa sin señal. Se llena a medida que el usuario navega: cada lista y
 * cada detalle que vuelve del server se guarda acá.
 *
 * ── v3 (Ola 11) ──────────────────────────────────────────────────────────
 *
 * La v2 modelaba el corpus viejo: `faction` con dos valores, `category` con
 * cinco, `rarity` con cuatro, stats numéricos. El corpus real tiene 31
 * ejércitos, 31 secciones de reglamento y statlines con "-", "(+1)" y "2D6".
 * No hay migración posible de un shape al otro, así que el `upgrade()` borra
 * las tres tablas: lo que había era del pipeline roto y no vale nada.
 */
import Dexie, { type Table } from 'dexie';
import type { Figura, KBFAQ } from '@dobleuno/shared';

import type { Aclaracion } from './aclaraciones-api.js';

/** Campos comunes a todo lo cacheado. */
interface Cacheado {
  cachedAt: number;
  rulings?: Aclaracion[];
}

export interface CachedRule extends Cacheado {
  id: string;
  slug: string;
  name: string;
  description: string;
  /** null = todavía no se tradujo. */
  nameEs: string | null;
  descriptionEs: string | null;
  ruleType: string;
  associations: string[];
  related: string[];
  relatedRules?: Array<{ slug: string; name: string; nameEs: string | null }>;
  explainedBy?: Array<{
    slug: string;
    name: string;
    nameEs: string | null;
    description: string;
    descriptionEs: string | null;
    ruleType: string;
    figures?: Figura[];
  format?: string[];
  }>;
  bookOrder?: number | null;
  figures?: Figura[];
  format?: string[];
  sourcePage: string;
  sourceUrl: string;
}

export interface CachedMagicItem extends Cacheado {
  id: string;
  slug: string;
  name: string;
  type: string;
  cost: number;
  description: string;
  nameEs: string | null;
  descriptionEs: string | null;
  itemTypes: string[];
  associations: string[];
  format?: string[];
  sourcePage: string;
  sourceUrl: string;
}

export interface CachedUnit extends Cacheado {
  id: string;
  slug: string;
  name: string;
  nameSingular: string;
  army: string;
  /** Publicaciones y ejércitos a los que pertenece. */
  associations: string[];
  unitCategory: string;
  troopTypes: string[];
  /** Statlines como strings: el sitio usa "-", "(+1)", "2D6". */
  profile: Array<Record<string, string>>;
  baseSize: string;
  unitSize: string;
  cost: number | null;
  costOverride: string;
  armourValue: string;
  equipment: string;
  specialRules: string;
  /** Las reglas de `specialRules`, separadas y con el slug de su ficha. */
  rules: Array<{ nombre: string; slug: string | null }>;
  /** Slug de la regla con la composición del ejército. */
  armyList: string | null;
  options: string;
  /** La unidad en castellano. null si no se tradujo. */
  es?: {
    name: string;
    nameSingular: string;
    profileNames: string[];
    rules: Record<string, string>;
    equipment: string;
    options: string;
    baseSize: string;
    unitSize: string;
    costOverride: string;
  } | null;
  sourcePage: string;
  sourceUrl: string;
}

export interface SyncMeta {
  key: string;
  value: unknown;
  updatedAt: number;
}

export interface DobleunoDB extends Dexie {
  units: Table<CachedUnit, string>;
  rules: Table<CachedRule, string>;
  items: Table<CachedMagicItem, string>;
  faqs: Table<KBFAQ, string>;
  syncMeta: Table<SyncMeta, string>;
}

export const db = new Dexie('DobleunoDB') as DobleunoDB;

db.version(2).stores({
  units: 'id, faction, category, name, cachedAt',
  rules: 'id, name, category, cachedAt',
  items: 'id, name, rarity, cachedAt',
  faqs: 'id, *tags',
  syncMeta: 'key, updatedAt',
});

db.version(3)
  .stores({
    units: 'id, slug, name, army, unitCategory, cachedAt',
    rules: 'id, slug, name, ruleType, cachedAt',
    items: 'id, slug, name, type, cachedAt',
    faqs: 'id, *tags',
    syncMeta: 'key, updatedAt',
  })
  .upgrade(async (tx) => {
    // Lo cacheado en v2 son las 39 entradas basura del mirror roto. Se tiran.
    await Promise.all([
      tx.table('units').clear(),
      tx.table('rules').clear(),
      tx.table('items').clear(),
    ]);
  });

// Lo cacheado antes de la v4 no trae el castellano de las unidades, y reglas e
// items tienen la traducción anterior. Se vacía y se vuelve a llenar al navegar.
db.version(4).upgrade(async (tx) => {
  await Promise.all([
    tx.table('units').clear(),
    tx.table('rules').clear(),
    tx.table('items').clear(),
  ]);
});

/**
 * TTL de la cache: 7 días.
 *
 * Eran 24 h cuando la cache era un espejo de una búsqueda. Ahora es el corpus
 * para leer sin señal, y el corpus cambia cuando GW publica una errata: que se
 * vacíe cada día deja al usuario sin reglas justo donde no hay wifi.
 */
export const KB_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function estaFresco(cachedAt: number): boolean {
  return Date.now() - cachedAt < KB_CACHE_TTL_MS;
}

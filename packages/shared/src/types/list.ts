import type { IdDeCategoria } from './ejercito.js';

/** Slug del ejército ('empire-of-man'). Las listas viejas dicen 'empire' o 'bretonnia'. */
export type FactionId = string;

/** 'lord' y 'hero' sólo aparecen en listas viejas. Ver `categoriaDe`. */
export type UnitCategory = IdDeCategoria | 'lord' | 'hero';

export interface MagicItem {
  id: string;
  name: string;
  rarity: 'common' | 'uncommon' | 'rare' | 'very-rare';
  points: number;
  description: string;
  factionRestriction?: FactionId[];
  characterRestriction?: ('lord' | 'hero')[];
}

export interface UnitOption {
  id?: string;
  name: string;
  points: number;
  description?: string;
  /** Línea del texto de opciones: es la misma en los dos idiomas. */
  line?: number;
  /** El costo se paga por cada miniatura. */
  perModel?: boolean;
}

export interface ListItem {
  slug: string;
  name: string;
  points: number;
  /** Línea de opciones que permite comprarlo. */
  line: number;
}

export interface ListUnit {
  id: string;
  ref: string; // ref to KB unit
  name: string;
  category: UnitCategory;
  /** Puntos de las miniaturas, sin opciones ni objetos. */
  points: number;
  models?: number;
  /** Miniaturas de cada parte, en las unidades que tienen más de una. */
  partes?: number[];
  /** El General, cuando hay más de un personaje posible. */
  general?: boolean;
  items?: ListItem[];
  commandGroup?: {
    champion?: boolean;
    standard?: boolean;
    musician?: boolean;
  };
  options: UnitOption[];
  magicItems: string[]; // magicItem ids
  notes?: string;
}

export interface List {
  id: string;
  userId: string;
  name: string;
  faction: FactionId;
  /** Puntos acordados para la partida: de ahí salen los porcentajes. */
  pointsLimit?: number;
  totalPoints: number;
  units: ListUnit[];
  createdAt: string;
  updatedAt: string;
}

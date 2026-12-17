/**
 * Cliente del Codex — unidades.
 *
 * Mismo contrato que reglas e items (codex-api.ts): server primero, y lo que
 * ya se vio queda en IndexedDB para leerlo sin señal.
 *
 * No se comparte con `units-api.ts`: aquel adapta las filas al armador de
 * listas y en el camino pierde los perfiles extra, el equipo y las opciones,
 * que son justo lo que una ficha muestra.
 */
import { api, ApiError } from './api.js';
import {
  coincide,
  LIMITE_POR_PAGINA,
  motivoDeFallback,
  type Faceta,
  type Pagina,
} from './codex-api.js';
import { db, estaFresco, type CachedUnit } from './dexie-kb.js';
import { lang, localeActual } from './idioma.js';
import { log } from './logger-client.js';

export type CodexUnit = Omit<CachedUnit, 'cachedAt'>;

export interface ConsultaUnidades {
  q?: string;
  ejercito?: string;
  tipo?: string;
  page?: number;
}

export interface FacetasDeUnidades {
  total: number;
  ejercitos: Faceta[];
  tipos: Faceta[];
}

/** Las publicaciones no son ejércitos. Mismo criterio que el server. */
const PUBLICACION =
  /^(forces-of-fantasy|ravening-hordes|arcane-journal-|battle-march-|regiments?-of-renown)/;

export function ejercitosDeUnidad(u: Pick<CodexUnit, 'associations'>): string[] {
  return u.associations.filter((a) => !PUBLICACION.test(a));
}

/**
 * El costo, y a qué se aplica. null = el sitio no lo declara.
 *
 * `costOverride` gana: es el texto que el sitio muestra en lugar del número
 * ("+16 points" en una montura, que se suma al personaje).
 */
export function costoDeUnidad(
  u: Pick<CodexUnit, 'cost' | 'costOverride' | 'unitSize'>,
): { valor: string; porModelo: boolean } | null {
  if (u.costOverride) {
    return { valor: u.costOverride.replace(/\b(?:points?|puntos?)\b/i, 'pts'), porModelo: false };
  }
  if (u.cost === null) return null;
  return { valor: `${u.cost} pts`, porModelo: Number.parseInt(u.unitSize, 10) > 1 };
}

/**
 * La unidad como se muestra en el idioma elegido.
 *
 * El español viene aparte (`es`) porque el inglés es la clave de todo lo demás:
 * los slugs de las reglas, los filtros y el list builder. Las opciones y el
 * equipo se reemplazan enteros; los perfiles y las reglas, sólo el nombre.
 */
export function unidadVisible<T extends CodexUnit>(u: T): T {
  const es = lang() === 'es' ? u.es : null;
  if (!es) return u;
  return {
    ...u,
    name: es.name,
    nameSingular: es.nameSingular,
    profile: u.profile.map((p, i) => ({ ...p, Name: es.profileNames[i] ?? p.Name ?? '' })),
    rules: u.rules?.map((r) => ({ ...r, nombre: es.rules[r.nombre] ?? r.nombre })),
    equipment: es.equipment,
    options: es.options,
    baseSize: es.baseSize,
    unitSize: es.unitSize,
    costOverride: es.costOverride,
  };
}

interface RespuestaUnidades {
  total: number;
  page: number;
  limit: number;
  units: CodexUnit[];
}

export async function listarUnidades(consulta: ConsultaUnidades = {}): Promise<Pagina<CodexUnit>> {
  const page = consulta.page ?? 1;
  const limit = LIMITE_POR_PAGINA;
  try {
    const res = await api<RespuestaUnidades>('/api/units', {
      query: {
        q: consulta.q,
        association: consulta.ejercito,
        category: consulta.tipo,
        page,
        limit,
        lang: lang(),
      },
    });
    void guardar(res.units);
    return { total: res.total, page, limit, entradas: res.units, fromCache: false };
  } catch (err) {
    const motivo = motivoDeFallback(err);
    if (!motivo) throw err;
    log.warn('Codex: unidades desde cache', { motivo, error: (err as Error).message });
    const q = consulta.q?.trim();
    const filtradas = (await locales())
      .filter((u) => !consulta.ejercito || u.associations.includes(consulta.ejercito))
      .filter((u) => !consulta.tipo || u.unitCategory === consulta.tipo)
      .filter(
        (u) =>
          !q ||
          coincide([u.name, u.es?.name, u.specialRules, ...Object.values(u.es?.rules ?? {})], q),
      )
      .sort((a, b) =>
        unidadVisible(a).name.localeCompare(unidadVisible(b).name, localeActual()),
      );
    return {
      total: filtradas.length,
      page,
      limit,
      entradas: filtradas.slice((page - 1) * limit, page * limit),
      fromCache: true,
      motivo,
    };
  }
}

export async function obtenerUnidad(slug: string): Promise<CodexUnit | null> {
  try {
    const unidad = await api<CodexUnit>(`/api/units/${encodeURIComponent(slug)}`);
    void guardar([unidad]);
    return unidad;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    if (!motivoDeFallback(err)) throw err;
    return (await locales()).find((u) => u.slug === slug) ?? null;
  }
}

export async function facetasDeUnidades(): Promise<FacetasDeUnidades> {
  try {
    const res = await api<{
      total: number;
      armies: Array<{ value: string; count: number }>;
      categories: Array<{ value: string; count: number }>;
    }>('/api/units/facets');
    const aFaceta = (f: { value: string; count: number }): Faceta => ({
      valor: f.value,
      count: f.count,
    });
    return {
      total: res.total,
      ejercitos: res.armies.map(aFaceta),
      tipos: res.categories.map(aFaceta),
    };
  } catch {
    const todas = await locales();
    return {
      total: todas.length,
      ejercitos: contar(todas.flatMap(ejercitosDeUnidad)),
      tipos: contar(todas.map((u) => u.unitCategory).filter(Boolean)),
    };
  }
}

function contar(valores: string[]): Faceta[] {
  const cuenta = new Map<string, number>();
  for (const v of valores) cuenta.set(v, (cuenta.get(v) ?? 0) + 1);
  return [...cuenta]
    .map(([valor, count]) => ({ valor, count }))
    .sort((a, b) => a.valor.localeCompare(b.valor));
}

async function locales(): Promise<CachedUnit[]> {
  try {
    return (await db.units.toArray()).filter((u) => estaFresco(u.cachedAt));
  } catch {
    return [];
  }
}

async function guardar(unidades: CodexUnit[]): Promise<void> {
  try {
    const cachedAt = Date.now();
    await db.units.bulkPut(unidades.map((u) => ({ ...u, cachedAt })));
  } catch (err) {
    log.warn('No se pudo cachear unidades', { error: (err as Error).message });
  }
}

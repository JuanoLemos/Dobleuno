/**
 * Cliente del Codex — reglas especiales e items mágicos.
 *
 * Patrón de cronicas-api.ts, más una capa de cache en Dexie: todo lo que
 * vuelve del server se guarda, y si no hay red se responde desde ahí. El
 * Codex se usa al lado de la mesa, donde la señal es lo primero que falta.
 *
 * El corpus NO se bundlea con la app: son 3 MB de texto derivado de material
 * de Games Workshop, y doc/Sources.md dice que no se redistribuye. Va del
 * server a IndexedDB, que es del usuario.
 */
import type { Figura } from '@dobleuno/shared';

import { api, ApiError } from './api.js';
import { db, estaFresco } from './dexie-kb.js';
import { lang, localeActual } from './idioma.js';
import { log } from './logger-client.js';
import type { Aclaracion } from './aclaraciones-api.js';
import type { ReglaGuardada } from './reglas-guardadas.js';

// ─── Tipos (el shape que devuelve la API) ────────────────────────────────

export interface CodexRule {
  id: string;
  slug: string;
  name: string;
  description: string;
  nameEs: string | null;
  descriptionEs: string | null;
  ruleType: string;
  associations: string[];
  related: string[];
  /** Las de `related` que tienen ficha, con su nombre. Sólo en el detalle. */
  relatedRules?: Array<{ slug: string; name: string; nameEs: string | null }>;
  /** Si la regla es corta, las que nombra y la desarrollan, con su texto. */
  explainedBy?: ReglaCitada[];
  /** Las reglas a las que enlaza el texto, con su nombre. En el capítulo del libro y en el detalle. */
  enlaces?: Array<{ slug: string; name: string; nameEs: string | null; ruleType: string }>;
  /** Erratas y preguntas oficiales. En el detalle y en el capítulo del libro. */
  rulings?: Aclaracion[];
  /** Lugar en el capítulo. Falta en lo que se guardó antes de la ola 16. */
  bookOrder?: number | null;
  figures?: Figura[];
  /** Qué es cada línea del texto. Falta en lo guardado antes de la ola 20. */
  format?: string[];
  sourcePage: string;
  sourceUrl: string;
}

export interface ReglaCitada {
  slug: string;
  name: string;
  nameEs: string | null;
  description: string;
  descriptionEs: string | null;
  ruleType: string;
  figures?: Figura[];
  /** Qué es cada línea del texto. Falta en lo guardado antes de la ola 20. */
  format?: string[];
}

export interface CodexItem {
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
  rulings?: Aclaracion[];
  sourcePage: string;
  sourceUrl: string;
}

export interface Pagina<T> {
  total: number;
  page: number;
  limit: number;
  entradas: T[];
  /** true si esto salió de IndexedDB y no del server. */
  fromCache: boolean;
  /**
   * Por qué se cayó a la cache. Importa para el mensaje: "sin conexión" cuando
   * el usuario no tiene red, y "el server no tiene el corpus" cuando responde
   * 503. Decirle "sin conexión" a alguien que tiene wifi lo manda a revisar el
   * router en vez de la base.
   */
  motivo?: MotivoDeCache;
}

/**
 * Por qué se está sirviendo desde la cache. Son tres cosas distintas y el
 * usuario puede hacer algo distinto con cada una.
 */
export type MotivoDeCache = 'sin-red' | 'server-caido' | 'server-sin-datos';

export interface Faceta {
  valor: string;
  count: number;
}

export interface ConsultaCodex {
  q?: string;
  /** Sección del reglamento (reglas) o tipo (items). */
  filtro?: string;
  /** Solo items: lista donde está disponible ('empire-of-man-magic-items-type', …). */
  familia?: string;
  page?: number;
  limit?: number;
}

export const LIMITE_POR_PAGINA = 30;

// ─── Helpers ──────────────────────────────────────────────────────────────

/** El texto a mostrar, en el idioma elegido. Sin traducción, queda el inglés. */
export function textoVisible(e: {
  description: string;
  descriptionEs: string | null;
}): string {
  return lang() === 'es' ? (e.descriptionEs ?? e.description) : e.description;
}

export function nombreVisible(e: { name: string; nameEs: string | null }): string {
  // El asterisco del final remite a una nota que la ficha ya explica.
  return (lang() === 'es' ? (e.nameEs ?? e.name) : e.name).replace(/\s*\*+$/, '');
}

/** El original en inglés, si lo que se está mostrando es una traducción. */
export function textoOriginal(e: {
  description: string;
  descriptionEs: string | null;
}): string | null {
  return lang() === 'es' && e.descriptionEs ? e.description : null;
}

/**
 * ¿Hay que caer a la cache local?
 *
 * Un 503 es el server sin base; los errores de red no llegan como ApiError. En
 * los dos casos la respuesta correcta es ir a la cache, pero el motivo que se
 * le muestra al usuario es distinto.
 */
export function motivoDeFallback(err: unknown): MotivoDeCache | null {
  // Un ApiError significa que el server contestó: solo el 503 justifica la
  // cache. Lo demás (400, 500) es un problema que hay que mostrar, no esconder.
  if (err instanceof ApiError) return err.status === 503 ? 'server-sin-datos' : null;

  // Un fetch que ni llegó a contestar puede ser el usuario sin señal o el
  // server caído. `navigator.onLine` los distingue, y no da lo mismo: a quien
  // tiene wifi, un "sin conexión" lo manda a revisar el router.
  const online = typeof navigator === 'undefined' || navigator.onLine;
  return online ? 'server-caido' : 'sin-red';
}

function ahora(): number {
  return Date.now();
}

/** En minúsculas y sin acentos, igual que busca el server. */
export function sinAcentos(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * ¿Está la búsqueda en alguno de los textos?
 *
 * Se busca en los dos idiomas sin importar cuál esté elegido: en la mesa la
 * misma regla se nombra de las dos maneras.
 */
export function coincide(textos: Array<string | null | undefined>, q: string): boolean {
  return sinAcentos(textos.filter(Boolean).join(' ')).includes(sinAcentos(q.trim()));
}

function porNombre(
  a: { name: string; nameEs: string | null },
  b: { name: string; nameEs: string | null },
): number {
  return nombreVisible(a).localeCompare(nombreVisible(b), localeActual());
}

// ─── Reglas ───────────────────────────────────────────────────────────────

interface RespuestaReglas {
  total: number;
  page: number;
  limit: number;
  rules: CodexRule[];
}

export async function listarReglas(consulta: ConsultaCodex = {}): Promise<Pagina<CodexRule>> {
  const page = consulta.page ?? 1;
  const limit = consulta.limit ?? LIMITE_POR_PAGINA;

  try {
    const res = await api<RespuestaReglas>('/api/rules', {
      query: { q: consulta.q, section: consulta.filtro, page, limit, lang: lang() },
    });
    void guardarReglas(res.rules);
    return { total: res.total, page, limit, entradas: res.rules, fromCache: false };
  } catch (err) {
    const motivo = motivoDeFallback(err);
    if (!motivo) throw err;
    log.warn('Codex: reglas desde cache', { motivo, error: (err as Error).message });
    return { ...(await buscarReglasLocal(consulta, page, limit)), motivo };
  }
}

export async function obtenerRegla(slug: string): Promise<CodexRule | null> {
  try {
    const regla = await api<CodexRule>(`/api/rules/${encodeURIComponent(slug)}`);
    void guardarReglas([regla]);
    return regla;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    if (!motivoDeFallback(err)) throw err;
    const local = await db.rules.where('slug').equals(slug).first();
    return local && estaFresco(local.cachedAt) ? local : null;
  }
}

/** Las favoritas. La que no esté guardada ni se pueda traer aparece sólo con su nombre. */
export async function traerFavoritas(favoritas: ReglaGuardada[]): Promise<CodexRule[]> {
  return Promise.all(
    favoritas.map(async (f) => {
      const regla = await obtenerRegla(f.slug).catch(() => null);
      return (
        regla ?? {
          ...f,
          id: `rule-${f.slug}`,
          description: '',
          descriptionEs: null,
          ruleType: '',
          associations: [],
          related: [],
          sourcePage: '',
          sourceUrl: '',
        }
      );
    }),
  );
}

/** Un capítulo entero. Sin señal, lo que haya guardado de él. */
export async function leerCapitulo(
  capitulo: string,
): Promise<{ reglas: CodexRule[]; motivo?: MotivoDeCache }> {
  try {
    const res = await api<{ rules: CodexRule[] }>(`/api/book/${encodeURIComponent(capitulo)}`);
    void guardarReglas(res.rules);
    return { reglas: res.rules };
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return { reglas: [] };
    const motivo = motivoDeFallback(err);
    if (!motivo) throw err;
    const todas = await db.rules.toArray();
    return {
      reglas: todas.filter((r) => r.ruleType === capitulo && estaFresco(r.cachedAt)),
      motivo,
    };
  }
}

export async function listarSecciones(): Promise<Faceta[]> {
  return (await listarCapitulos()).capitulos;
}

/** Las secciones, y si salieron de lo guardado: ahí pueden faltar. */
export async function listarCapitulos(): Promise<{ capitulos: Faceta[]; motivo?: MotivoDeCache }> {
  try {
    const res = await api<{ sections: Array<{ section: string; count: number }> }>(
      '/api/rules/sections',
    );
    return { capitulos: res.sections.map((s) => ({ valor: s.section, count: s.count })) };
  } catch (err) {
    // Sin red, las secciones salen de lo que haya cacheado.
    const todas = await db.rules.toArray();
    const cuenta = new Map<string, number>();
    for (const r of todas) {
      if (r.ruleType) cuenta.set(r.ruleType, (cuenta.get(r.ruleType) ?? 0) + 1);
    }
    return {
      capitulos: [...cuenta]
        .map(([valor, count]) => ({ valor, count }))
        .sort((a, b) => a.valor.localeCompare(b.valor)),
      motivo: motivoDeFallback(err) ?? 'server-caido',
    };
  }
}

async function guardarReglas(reglas: CodexRule[]): Promise<void> {
  try {
    const t = ahora();
    await db.rules.bulkPut(reglas.map((r) => ({ ...r, cachedAt: t })));
  } catch (err) {
    log.warn('No se pudo cachear reglas', { error: (err as Error).message });
  }
}

async function buscarReglasLocal(
  consulta: ConsultaCodex,
  page: number,
  limit: number,
): Promise<Pagina<CodexRule>> {
  const todas = (await db.rules.toArray()).filter((r) => estaFresco(r.cachedAt));
  const filtradas = todas
    .filter((r) => !consulta.filtro || r.ruleType === consulta.filtro)
    .filter((r) => !consulta.q || coincide([r.name, r.nameEs, r.description, r.descriptionEs], consulta.q))
    .sort(porNombre);

  return {
    total: filtradas.length,
    page,
    limit,
    entradas: filtradas.slice((page - 1) * limit, page * limit),
    fromCache: true,
  };
}

// ─── Items ────────────────────────────────────────────────────────────────

interface RespuestaItems {
  total: number;
  page: number;
  limit: number;
  items: CodexItem[];
}

export async function listarItems(consulta: ConsultaCodex = {}): Promise<Pagina<CodexItem>> {
  const page = consulta.page ?? 1;
  const limit = consulta.limit ?? LIMITE_POR_PAGINA;

  try {
    const res = await api<RespuestaItems>('/api/items', {
      query: {
        q: consulta.q,
        type: consulta.filtro,
        family: consulta.familia,
        page,
        limit,
        lang: lang(),
      },
    });
    void guardarItems(res.items);
    return { total: res.total, page, limit, entradas: res.items, fromCache: false };
  } catch (err) {
    const motivo = motivoDeFallback(err);
    if (!motivo) throw err;
    log.warn('Codex: items desde cache', { motivo, error: (err as Error).message });
    return { ...(await buscarItemsLocal(consulta, page, limit)), motivo };
  }
}

export async function obtenerItem(slug: string): Promise<CodexItem | null> {
  try {
    const item = await api<CodexItem>(`/api/items/${encodeURIComponent(slug)}`);
    void guardarItems([item]);
    return item;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    if (!motivoDeFallback(err)) throw err;
    const local = await db.items.where('slug').equals(slug).first();
    return local && estaFresco(local.cachedAt) ? local : null;
  }
}

export async function listarTiposDeItem(): Promise<Faceta[]> {
  try {
    const res = await api<{ types: Array<{ type: string; count: number }> }>('/api/items/types');
    return res.types.map((t) => ({ valor: t.type, count: t.count }));
  } catch {
    const todos = await db.items.toArray();
    const cuenta = new Map<string, number>();
    for (const i of todos) {
      if (i.type) cuenta.set(i.type, (cuenta.get(i.type) ?? 0) + 1);
    }
    return [...cuenta].map(([valor, count]) => ({ valor, count })).sort((a, b) => a.valor.localeCompare(b.valor));
  }
}

async function guardarItems(items: CodexItem[]): Promise<void> {
  try {
    const t = ahora();
    await db.items.bulkPut(items.map((i) => ({ ...i, cachedAt: t })));
  } catch (err) {
    log.warn('No se pudo cachear items', { error: (err as Error).message });
  }
}

async function buscarItemsLocal(
  consulta: ConsultaCodex,
  page: number,
  limit: number,
): Promise<Pagina<CodexItem>> {
  const todos = (await db.items.toArray()).filter((i) => estaFresco(i.cachedAt));
  const filtrados = todos
    .filter((i) => !consulta.filtro || i.type === consulta.filtro)
    .filter((i) => !consulta.familia || i.itemTypes.includes(consulta.familia))
    .filter((i) => !consulta.q || coincide([i.name, i.nameEs, i.description, i.descriptionEs], consulta.q))
    .sort(porNombre);

  return {
    total: filtrados.length,
    page,
    limit,
    entradas: filtrados.slice((page - 1) * limit, page * limit),
    fromCache: true,
  };
}

// ─── Stats ────────────────────────────────────────────────────────────────

export interface CodexStats {
  units: number;
  rules: number;
  items: number;
  rulesTranslated: number;
  itemsTranslated: number;
  unitsTranslated: number;
}

export async function statsDelCodex(): Promise<CodexStats | null> {
  try {
    return await api<CodexStats>('/api/kb/stats');
  } catch {
    return null;
  }
}

/** Cuánto hay guardado para leer sin señal. */
export async function statsLocales(): Promise<{ rules: number; items: number }> {
  const [rules, items] = await Promise.all([db.rules.count(), db.items.count()]);
  return { rules, items };
}

// ─── Buscador del reglamento ─────────────────────────────────────────────

export interface Encontrada {
  tipo: 'regla' | 'objeto' | 'unidad';
  slug: string;
  nombre: string;
  nombreEs: string | null;
  capitulo?: string;
}

/** Reglas, objetos y unidades por palabras, aunque estén mal escritas. */
export async function buscarEnReglamento(q: string, signal?: AbortSignal): Promise<Encontrada[]> {
  const res = await api<{ results: Encontrada[] }>(`/api/buscar?q=${encodeURIComponent(q)}&limit=30`, { signal });
  return res.results;
}

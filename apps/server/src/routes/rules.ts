/**
 * API del Codex — reglas especiales, items mágicos y unidades.
 *
 * El corpus completo de tow.whfb.app vive en Postgres desde la Ola 11: 1796
 * reglas, 751 items, 577 unidades. A ese tamaño la lista entera no viaja en
 * una respuesta, así que todo lista con paginado y filtro server-side.
 *
 * ── Rutas ────────────────────────────────────────────────────────────────
 *   GET /api/rules            ?q= &section= &page= &limit=
 *   GET /api/rules/sections   facetas con conteo, para la navegación
 *   GET /api/rules/:slug
 *   GET /api/book/:chapter    un capítulo entero, en el orden del libro
 *   GET /api/items            ?q= &type= &family= &page= &limit=
 *   GET /api/items/types
 *   GET /api/items/:slug
 *   GET /api/units            ?q= &army= &association= &category= &page= &limit=
 *   GET /api/units/facets     ejércitos y tipos de tropa, con conteo
 *   GET /api/units/:id
 *   GET /api/armies           ejércitos con lista de composición
 *   GET /api/armies/:army     lista, unidades y objetos, para armar
 *   GET /api/rulings          ?q= &kind=faq|errata &page= &limit=
 *   GET /api/kb/search        búsqueda combinada
 *   GET /api/kb/stats
 *
 * ── Por qué cambiaron los paths ──────────────────────────────────────────
 *
 * El router se monta en `/api` (app.ts), pero declaraba `/search` y `/stats`.
 * O sea que los endpoints reales eran `/api/search` y `/api/stats`, mientras
 * el cliente llamaba a `/api/rules/search` y `/api/kb/stats`: 404 desde la Ola
 * 2, sin un solo test que tocara estas rutas. Ahora los prefijos están
 * escritos completos acá, que es donde se leen.
 */

import { Router, type Response } from 'express';
import { and, arrayContains, arrayOverlaps, asc, eq, getTableColumns, inArray, like, or, sql, type SQL } from 'drizzle-orm';
import { z } from 'zod';

import type { AnyPgColumn } from 'drizzle-orm/pg-core';

import { CAPITULOS_DE_GUIA, esEjercito, LARGO_DE_REGLA_CORTA } from '@dobleuno/shared';

import { db, isDbHealthy } from '../db/client.js';
import { units, specialRules, magicItems, rulings } from '../db/schema/kb.js';
import { buscarEnReglamento } from '../lib/buscador.js';
import { cargarEjercito, listarEjercitos } from '../lib/ejercitos.js';
import { log } from '../lib/logger.js';
import { IdiomaSchema, sinAcentos, type Idioma } from '../lib/texto.js';
import { composicionDe, enlazarReglas, indexarReglas } from '../lib/unidades.js';

export const rulesRouter: Router = Router();

/** Sin base no hay Codex: 503 explícito en vez de una lista vacía. */
async function exigirDb(res: Response): Promise<boolean> {
  if (await isDbHealthy()) return true;
  res.status(503).json({
    error: 'Database not available',
    hint: 'Levantar Postgres con `npm run db:up` y migrar con `npm run db:migrate`',
  });
  return false;
}

const PaginaSchema = z.object({
  q: z.string().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(30),
  /** Por cuál de los dos nombres se ordena. La búsqueda mira siempre ambos. */
  lang: IdiomaSchema,
});

const ReglasSchema = PaginaSchema.extend({
  /** Sección del reglamento, tal como la publica el sitio. */
  section: z.string().max(60).optional(),
});

const ItemsSchema = PaginaSchema.extend({
  type: z.string().max(60).optional(),
  /**
   * Lista de items en la que la entrada está disponible
   * ('empire-of-man-magic-items-type', 'forest-spites-type', …). Es distinta
   * de `type` ('Ability', 'Arcane Item', …): el tipo dice qué es el item, la
   * lista dice en qué ejército se puede usar.
   */
  family: z.string().max(60).optional(),
});

const UnidadesSchema = PaginaSchema.extend({
  /** Publicación principal de la unidad. Es el filtro del armador de listas. */
  army: z.string().max(60).optional(),
  /**
   * Ejército al que pertenece, venga del libro base o de un Arcane Journal.
   * Con `army` las del Arcane Journal quedan afuera: su publicación principal
   * es 'arcane-journal-…'.
   */
  association: z.string().max(60).optional(),
  category: z.string().max(60).optional(),
  /** Ids sueltos, separados por coma: los de una lista o una batalla guardada. */
  ids: z
    .string()
    .max(6000)
    .transform((v) => v.split(',').filter(Boolean).slice(0, 100))
    .optional(),
});

/**
 * Filtro de texto libre.
 *
 * `search_text` es nombre y cuerpo en los dos idiomas, en minúsculas y sin
 * acentos, escrito por el seed. Se busca
 * ahí y no en `name` para que "flanco" encuentre la regla que lo menciona, no
 * solo la que se llama así. LIKE alcanza a esta escala; si deja de alcanzar,
 * el índice GIN ya está previsto en el schema.
 */
function filtroTexto(columna: AnyPgColumn, q?: string): SQL | undefined {
  const termino = q?.trim();
  return termino ? like(columna, `%${sinAcentos(termino)}%`) : undefined;
}

/**
 * Orden por relevancia cuando hay término de búsqueda.
 *
 * `search_text` incluye el cuerpo, así que "great weapon" matchea también a
 * "Braystaff", que la menciona. Ordenado alfabéticamente, Braystaff quedaba
 * arriba de Great Weapon: en un reglamento que se consulta en la mesa, eso es
 * lo contrario de lo que se necesita.
 *
 * El orden es: nombre exacto, nombre que empieza con el término, nombre que lo
 * contiene, y el resto (matchea solo por el cuerpo). Dentro de cada grupo,
 * alfabético.
 */
function ordenar(nombres: Nombres, lang: Idioma, q?: string): SQL[] {
  const termino = q && sinAcentos(q.trim());
  const visible = lang === 'es' ? sql`coalesce(${nombres.es}, ${nombres.en})` : sql`${nombres.en}`;
  // El id desempata: dos fichas con el mismo nombre en español ("Hacha del
  // Verdugo") salían en cualquier orden, y el modo local tiene que dar lo mismo.
  const alfabetico = [asc(plano(visible)), asc(nombres.id)];
  if (!termino) return alfabetico;
  // El nombre cuenta en cualquiera de los dos idiomas: quien juega con el
  // reglamento en inglés busca "Killing Blow" aunque lea la app en español.
  const grupo = (columna: SQL): SQL => sql`case
      when ${plano(columna)} = ${termino} then 0
      when ${plano(columna)} like ${termino + '%'} then 1
      when ${plano(columna)} like ${'%' + termino + '%'} then 2
      else 3
    end`;
  return [
    sql`least(${grupo(sql`${nombres.en}`)}, ${grupo(sql`coalesce(${nombres.es}, '')`)})`,
    ...alfabetico,
  ];
}

/**
 * En las reglas, además, lo que se juega va antes que los escenarios y los
 * consejos para organizar partidas. Salvo que se busque uno por su nombre.
 */
function ordenarReglas(lang: Idioma, q?: string): SQL[] {
  const orden = ordenar(NOMBRES.reglas, lang, q);
  const termino = q && sinAcentos(q.trim());
  if (!termino) return orden;
  const guia = sql`case
      when ${plano(sql`${NOMBRES.reglas.en}`)} = ${termino} then 0
      when ${plano(sql`coalesce(${NOMBRES.reglas.es}, '')`)} = ${termino} then 0
      when ${inArray(specialRules.ruleType, [...CAPITULOS_DE_GUIA])} then 2
      else 1
    end`;
  return [guia, ...orden];
}

interface Nombres {
  id: AnyPgColumn;
  en: AnyPgColumn;
  /** null en la fila = sin traducir. */
  es: SQL;
}

const NOMBRES = {
  reglas: { id: specialRules.id, en: specialRules.name, es: sql`${specialRules.nameEs}` },
  items: { id: magicItems.id, en: magicItems.name, es: sql`${magicItems.nameEs}` },
  unidades: { id: units.id, en: units.name, es: sql`${units.es}->>'name'` },
} satisfies Record<string, Nombres>;

/** `sinAcentos`, del lado de Postgres y sólo para lo que tiene un nombre. */
function plano(columna: SQL): SQL {
  return sql`translate(lower(${columna}), 'áàâäéèêëíìîïóòôöúùûüñç', 'aaaaeeeeiiiioooouuuunc')`;
}

/** Las erratas y preguntas oficiales que hablan de una ficha. */
async function aclaracionesDe(id: string) {
  const { searchText: _, refs: __, ...columnas } = getTableColumns(rulings);
  return db
    .select(columnas)
    .from(rulings)
    .where(arrayContains(rulings.refs, [id]))
    .orderBy(asc(rulings.kind), asc(rulings.document), asc(rulings.sortOrder));
}

function combinar(condiciones: Array<SQL | undefined>): SQL | undefined {
  const activas = condiciones.filter((c): c is SQL => c !== undefined);
  if (activas.length === 0) return undefined;
  return activas.length === 1 ? activas[0] : and(...activas);
}

// ─── Reglas ───────────────────────────────────────────────────────────────

// Va antes de /rules/:slug, o "sections" se lee como un slug.
rulesRouter.get('/rules/sections', async (_req, res) => {
  if (!(await exigirDb(res))) return;
  try {
    const filas = await db
      .select({ section: specialRules.ruleType, count: sql<number>`count(*)::int` })
      .from(specialRules)
      .groupBy(specialRules.ruleType)
      .orderBy(asc(specialRules.ruleType));
    res.json({ sections: filas.filter((f) => f.section) });
  } catch (err) {
    log.error('Rule sections failed', { error: (err as Error).message });
    res.status(500).json({ error: 'Failed to list sections' });
  }
});

rulesRouter.get('/rules', async (req, res) => {
  const parsed = ReglasSchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: 'Bad request', details: parsed.error.flatten() });
    return;
  }
  if (!(await exigirDb(res))) return;

  const { q, section, page, limit, lang } = parsed.data;
  const where = combinar([
    filtroTexto(specialRules.searchText, q),
    section ? eq(specialRules.ruleType, section) : undefined,
  ]);

  try {
    const [total] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(specialRules)
      .where(where);
    const filas = await db
      .select()
      .from(specialRules)
      .where(where)
      .orderBy(...ordenarReglas(lang, q))
      .limit(limit)
      .offset((page - 1) * limit);
    res.json({ total: total?.n ?? 0, page, limit, rules: filas });
  } catch (err) {
    log.error('Rules list failed', { error: (err as Error).message });
    res.status(500).json({ error: 'Failed to list rules' });
  }
});

/** Cuántas reglas se muestran enteras dentro de una corta. */
const MAX_DESARROLLADAS = 3;

rulesRouter.get('/rules/:slug', async (req, res) => {
  if (!(await exigirDb(res))) return;
  try {
    const filas = await db
      .select()
      .from(specialRules)
      .where(or(eq(specialRules.slug, req.params.slug), eq(specialRules.id, req.params.slug)))
      .limit(1);
    const regla = filas[0];
    if (!regla) {
      res.status(404).json({ error: 'Rule not found' });
      return;
    }
    // Con el slug solo, el cliente mostraba "Close Order" en una ficha en español.
    const corta = regla.description.length < LARGO_DE_REGLA_CORTA;
    const desarrollan = corta ? regla.links.slice(0, MAX_DESARROLLADAS) : [];
    const citadas = [...new Set([...regla.links, ...regla.related])];
    const fichas = new Map(
      citadas.length > 0
        ? (
            await db
              .select({
                slug: specialRules.slug,
                name: specialRules.name,
                nameEs: specialRules.nameEs,
                description: specialRules.description,
                descriptionEs: specialRules.descriptionEs,
                ruleType: specialRules.ruleType,
                figures: specialRules.figures,
                format: specialRules.format,
                links: specialRules.links,
                related: specialRules.related,
              })
              .from(specialRules)
              .where(inArray(specialRules.slug, citadas))
          ).map((f) => [f.slug, f] as const)
        : [],
    );
    const enteras = desarrollan.map((s) => fichas.get(s)).filter((f) => f !== undefined);

    // Lo que sigue de las que se muestran enteras: de "Formación en Orden
    // Cerrado" se sale a "Orden de Combate", que es donde está el bono.
    const siguientes = [
      ...new Set(
        enteras.flatMap((f) => [...f.related, ...f.links]).filter((s) => !fichas.has(s) && s !== regla.slug),
      ),
    ];
    const encontradas =
      siguientes.length > 0
        ? await db
            .select({
              slug: specialRules.slug,
              name: specialRules.name,
              nameEs: specialRules.nameEs,
            })
            .from(specialRules)
            .where(inArray(specialRules.slug, siguientes))
        : [];
    // En el orden en que las nombran, no en el que las devuelve la base.
    const deSeguido = siguientes
      .map((s) => encontradas.find((f) => f.slug === s))
      .filter((f) => f !== undefined);
    res.json({
      ...regla,
      rulings: await aclaracionesDe(regla.id),
      // Para las palabras enlazadas: las reglas que enlaza el texto, con su nombre.
      enlaces: regla.links
        .filter((s) => s !== regla.slug)
        .map((s) => fichas.get(s))
        .filter((f) => f !== undefined)
        .map(({ slug, name, nameEs, ruleType }) => ({ slug, name, nameEs, ruleType })),
      relatedRules: [
        ...citadas
          .filter((s) => !desarrollan.includes(s))
          .map((s) => fichas.get(s))
          .filter((f) => f !== undefined)
          .map(({ slug, name, nameEs }) => ({ slug, name, nameEs })),
        ...deSeguido,
      ],
      explainedBy: enteras.map(({ slug, name, nameEs, description, descriptionEs, ruleType, figures, format }) => ({
        slug,
        name,
        nameEs,
        description,
        descriptionEs,
        ruleType,
        figures,
        format,
      })),
    });
  } catch (err) {
    log.error('Rule fetch failed', { error: (err as Error).message });
    res.status(500).json({ error: 'Failed to fetch rule' });
  }
});

// ─── Libro ────────────────────────────────────────────────────────────────

/** Sin paginar: se lee de corrido, y el más largo son 644 reglas cortas. */
rulesRouter.get('/book/:chapter', async (req, res) => {
  if (!(await exigirDb(res))) return;
  try {
    const { searchText: _, ...columnas } = getTableColumns(specialRules);
    const filas = await db
      .select(columnas)
      .from(specialRules)
      .where(eq(specialRules.ruleType, req.params.chapter))
      .orderBy(asc(specialRules.bookOrder), asc(specialRules.name));
    if (filas.length === 0) {
      res.status(404).json({ error: 'Chapter not found' });
      return;
    }
    // Las erratas y preguntas de todo el capítulo, en una sola consulta.
    const { searchText: __, ...colAclaracion } = getTableColumns(rulings);
    const aclaraciones = await db
      .select(colAclaracion)
      .from(rulings)
      .where(arrayOverlaps(rulings.refs, filas.map((f) => f.id)))
      .orderBy(asc(rulings.kind), asc(rulings.document), asc(rulings.sortOrder));
    // Las reglas a las que enlaza cada una, con su nombre: para las palabras enlazadas.
    const enlazadas = [...new Set(filas.flatMap((f) => f.links))];
    const destinos = enlazadas.length
      ? await db
          .select({
            slug: specialRules.slug,
            name: specialRules.name,
            nameEs: specialRules.nameEs,
            ruleType: specialRules.ruleType,
          })
          .from(specialRules)
          .where(inArray(specialRules.slug, enlazadas))
      : [];
    const destinoPorSlug = new Map(destinos.map((d) => [d.slug, d]));
    res.json({
      chapter: req.params.chapter,
      rules: filas.map((f) => ({
        ...f,
        enlaces: f.links.flatMap((s) => {
          const d = destinoPorSlug.get(s);
          return d && s !== f.slug ? [d] : [];
        }),
        rulings: aclaraciones.filter((a) => a.refs.includes(f.id)).map(({ refs: _r, ...a }) => a),
      })),
    });
  } catch (err) {
    log.error('Chapter fetch failed', { error: (err as Error).message });
    res.status(500).json({ error: 'Failed to fetch chapter' });
  }
});

// ─── Items mágicos ────────────────────────────────────────────────────────

rulesRouter.get('/items/types', async (_req, res) => {
  if (!(await exigirDb(res))) return;
  try {
    const filas = await db
      .select({ type: magicItems.type, count: sql<number>`count(*)::int` })
      .from(magicItems)
      .groupBy(magicItems.type)
      .orderBy(asc(magicItems.type));
    res.json({ types: filas.filter((f) => f.type) });
  } catch (err) {
    log.error('Item types failed', { error: (err as Error).message });
    res.status(500).json({ error: 'Failed to list types' });
  }
});

rulesRouter.get('/items', async (req, res) => {
  const parsed = ItemsSchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: 'Bad request', details: parsed.error.flatten() });
    return;
  }
  if (!(await exigirDb(res))) return;

  const { q, type, family, page, limit, lang } = parsed.data;
  const where = combinar([
    filtroTexto(magicItems.searchText, q),
    type ? eq(magicItems.type, type) : undefined,
    family ? arrayContains(magicItems.itemTypes, [family]) : undefined,
  ]);

  try {
    const [total] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(magicItems)
      .where(where);
    const filas = await db
      .select()
      .from(magicItems)
      .where(where)
      .orderBy(...ordenar(NOMBRES.items, lang, q))
      .limit(limit)
      .offset((page - 1) * limit);
    res.json({ total: total?.n ?? 0, page, limit, items: filas });
  } catch (err) {
    log.error('Items list failed', { error: (err as Error).message });
    res.status(500).json({ error: 'Failed to list items' });
  }
});

rulesRouter.get('/items/:slug', async (req, res) => {
  if (!(await exigirDb(res))) return;
  try {
    const filas = await db
      .select()
      .from(magicItems)
      .where(or(eq(magicItems.slug, req.params.slug), eq(magicItems.id, req.params.slug)))
      .limit(1);
    const item = filas[0];
    if (!item) {
      res.status(404).json({ error: 'Item not found' });
      return;
    }
    res.json({ ...item, rulings: await aclaracionesDe(item.id) });
  } catch (err) {
    log.error('Item fetch failed', { error: (err as Error).message });
    res.status(500).json({ error: 'Failed to fetch item' });
  }
});

// ─── Unidades ─────────────────────────────────────────────────────────────

type FilaUnidad = typeof units.$inferSelect;

/** Agrega las reglas con su link y la lista de composición del ejército. */
async function conEnlaces(filas: FilaUnidad[]) {
  if (filas.length === 0) return [];
  const reglas = await db
    .select({
      slug: specialRules.slug,
      name: specialRules.name,
      ruleType: specialRules.ruleType,
      associations: specialRules.associations,
    })
    .from(specialRules);
  const indice = indexarReglas(reglas);
  const slugs = new Set(reglas.map((r) => r.slug));
  return filas.map((u) => ({
    ...u,
    rules: enlazarReglas(u.specialRules, u.associations, indice, slugs),
    armyList: composicionDe(u.associations, slugs),
  }));
}

// Va antes de /units/:id, o "facets" se lee como un id.
rulesRouter.get('/armies', async (_req, res) => {
  if (!(await exigirDb(res))) return;
  try {
    res.json({ armies: await listarEjercitos() });
  } catch (err) {
    log.error('Armies list failed', { error: (err as Error).message });
    res.status(500).json({ error: 'Failed to list armies' });
  }
});

rulesRouter.get('/armies/:army', async (req, res) => {
  if (!(await exigirDb(res))) return;
  try {
    const ejercito = await cargarEjercito(req.params.army);
    if (!ejercito) {
      res.status(404).json({ error: 'Army not found' });
      return;
    }
    res.json({
      army: ejercito.lista.ejercito,
      list: ejercito.lista,
      units: await conEnlaces(ejercito.unidades),
      items: ejercito.objetos,
    });
  } catch (err) {
    log.error('Army fetch failed', { error: (err as Error).message });
    res.status(500).json({ error: 'Failed to fetch army' });
  }
});

rulesRouter.get('/units/facets', async (_req, res) => {
  if (!(await exigirDb(res))) return;
  try {
    const filas = await db
      .select({ associations: units.associations, category: units.unitCategory })
      .from(units);
    const ejercitos = new Map<string, number>();
    const tipos = new Map<string, number>();
    for (const f of filas) {
      for (const a of f.associations.filter(esEjercito)) {
        ejercitos.set(a, (ejercitos.get(a) ?? 0) + 1);
      }
      if (f.category) tipos.set(f.category, (tipos.get(f.category) ?? 0) + 1);
    }
    const lista = (m: Map<string, number>) =>
      [...m]
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => a.value.localeCompare(b.value));
    res.json({ total: filas.length, armies: lista(ejercitos), categories: lista(tipos) });
  } catch (err) {
    log.error('Unit facets failed', { error: (err as Error).message });
    res.status(500).json({ error: 'Failed to list unit facets' });
  }
});

rulesRouter.get('/units', async (req, res) => {
  const parsed = UnidadesSchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: 'Bad request', details: parsed.error.flatten() });
    return;
  }
  if (!(await exigirDb(res))) return;

  const { q, army, association, category, page, limit, lang, ids } = parsed.data;
  const where = combinar([
    filtroTexto(units.searchText, q),
    army ? eq(units.army, army) : undefined,
    association ? arrayContains(units.associations, [association]) : undefined,
    ids ? inArray(units.id, ids) : undefined,
    category ? eq(units.unitCategory, category) : undefined,
  ]);

  try {
    const [total] = await db.select({ n: sql<number>`count(*)::int` }).from(units).where(where);
    const filas = await db
      .select()
      .from(units)
      .where(where)
      .orderBy(...ordenar(NOMBRES.unidades, lang, q))
      .limit(limit)
      .offset((page - 1) * limit);
    res.json({ total: total?.n ?? 0, page, limit, count: filas.length, units: await conEnlaces(filas) });
  } catch (err) {
    log.error('Units list failed', { error: (err as Error).message });
    res.status(500).json({ error: 'Failed to list units' });
  }
});

rulesRouter.get('/units/:id', async (req, res) => {
  if (!(await exigirDb(res))) return;
  try {
    const filas = await db
      .select()
      .from(units)
      .where(or(eq(units.id, req.params.id), eq(units.slug, req.params.id)))
      .limit(1);
    const unidad = filas[0];
    if (!unidad) {
      res.status(404).json({ error: 'Unit not found' });
      return;
    }
    res.json({ ...(await conEnlaces([unidad]))[0], rulings: await aclaracionesDe(unidad.id) });
  } catch (err) {
    log.error('Unit fetch failed', { error: (err as Error).message });
    res.status(500).json({ error: 'Failed to fetch unit' });
  }
});

// ─── Erratas y preguntas frecuentes ──────────────────────────────────────

const AclaracionesSchema = PaginaSchema.extend({ kind: z.enum(['faq', 'errata']).optional() });

rulesRouter.get('/rulings', async (req, res) => {
  const parsed = AclaracionesSchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: 'Bad request', details: parsed.error.flatten() });
    return;
  }
  if (!(await exigirDb(res))) return;

  const { q, kind, page, limit } = parsed.data;
  // Palabra por palabra: en una pregunta, los términos casi nunca van pegados.
  const where = combinar([
    ...(q ?? '').split(/\s+/).map((p) => filtroTexto(rulings.searchText, p)),
    kind ? eq(rulings.kind, kind) : undefined,
  ]);
  try {
    const [total] = await db.select({ n: sql<number>`count(*)::int` }).from(rulings).where(where);
    const { searchText: _, ...columnas } = getTableColumns(rulings);
    const filas = await db
      .select(columnas)
      .from(rulings)
      .where(where)
      .orderBy(asc(rulings.document), asc(rulings.sortOrder), asc(rulings.id))
      .limit(limit)
      .offset((page - 1) * limit);
    res.json({ total: total?.n ?? 0, page, limit, rulings: filas });
  } catch (err) {
    log.error('Rulings list failed', { error: (err as Error).message });
    res.status(500).json({ error: 'Failed to list rulings' });
  }
});

// ─── Búsqueda combinada ───────────────────────────────────────────────────

const BusquedaSchema = z.object({
  q: z.string().max(120).optional(),
  army: z.string().max(60).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  lang: IdiomaSchema,
});

/**
 * GET /api/kb/search?q=great+weapon
 * Una pasada por las tres tablas: devuelve pocos resultados de cada tipo, para
 * un resumen. Las listas completas son /api/rules, /api/items y /api/units.
 */
rulesRouter.get('/kb/search', async (req, res) => {
  const parsed = BusquedaSchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: 'Bad request', details: parsed.error.flatten() });
    return;
  }
  if (!(await exigirDb(res))) return;

  const { q, army, limit, lang } = parsed.data;

  try {
    const [unidades, reglas, items] = await Promise.all([
      db
        .select()
        .from(units)
        .where(combinar([filtroTexto(units.searchText, q), army ? eq(units.army, army) : undefined]))
        .orderBy(...ordenar(NOMBRES.unidades, lang, q))
        .limit(limit),
      db
        .select()
        .from(specialRules)
        .where(filtroTexto(specialRules.searchText, q))
        .orderBy(...ordenarReglas(lang, q))
        .limit(limit),
      db
        .select()
        .from(magicItems)
        .where(filtroTexto(magicItems.searchText, q))
        .orderBy(...ordenar(NOMBRES.items, lang, q))
        .limit(limit),
    ]);

    res.json({
      query: { q, army, limit },
      counts: {
        units: unidades.length,
        rules: reglas.length,
        items: items.length,
        total: unidades.length + reglas.length + items.length,
      },
      results: { units: unidades, rules: reglas, items },
    });
  } catch (err) {
    log.error('Search failed', { error: (err as Error).message });
    res.status(500).json({ error: 'Search failed' });
  }
});

// ─── Buscador del reglamento ──────────────────────────────────────────────

const BuscarSchema = z.object({
  q: z.string().trim().min(1).max(120),
  limit: z.coerce.number().int().min(1).max(50).default(30),
});

/** Reglas, objetos y unidades por palabras, aunque estén mal escritas. */
rulesRouter.get('/buscar', async (req, res) => {
  const parsed = BuscarSchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: 'Bad request', details: parsed.error.flatten() });
  if (!(await exigirDb(res))) return;
  try {
    return res.json({ results: await buscarEnReglamento(parsed.data.q, parsed.data.limit) });
  } catch (err) {
    log.error('GET /buscar failed', { error: err instanceof Error ? err.message : String(err) });
    return res.status(500).json({ error: 'Search failed' });
  }
});

// ─── Stats ────────────────────────────────────────────────────────────────

rulesRouter.get('/kb/stats', async (_req, res) => {
  if (!(await exigirDb(res))) return;
  try {
    const [[unidades], [reglas], [items], [reglasEs], [itemsEs], [unidadesEs]] = await Promise.all([
      db.select({ n: sql<number>`count(*)::int` }).from(units),
      db.select({ n: sql<number>`count(*)::int` }).from(specialRules),
      db.select({ n: sql<number>`count(*)::int` }).from(magicItems),
      db
        .select({ n: sql<number>`count(*)::int` })
        .from(specialRules)
        .where(sql`${specialRules.descriptionEs} is not null`),
      db
        .select({ n: sql<number>`count(*)::int` })
        .from(magicItems)
        .where(sql`${magicItems.descriptionEs} is not null`),
      db
        .select({ n: sql<number>`count(*)::int` })
        .from(units)
        .where(sql`${units.es} is not null`),
    ]);
    res.json({
      units: unidades?.n ?? 0,
      rules: reglas?.n ?? 0,
      items: items?.n ?? 0,
      /** Cuántas reglas tienen traducción: distingue "vacío" de "en inglés". */
      rulesTranslated: reglasEs?.n ?? 0,
      itemsTranslated: itemsEs?.n ?? 0,
      unitsTranslated: unidadesEs?.n ?? 0,
    });
  } catch (err) {
    log.error('KB stats failed', { error: (err as Error).message });
    res.status(500).json({ error: 'Failed to get KB stats' });
  }
});

/**
 * RAG pipeline (Retrieval-Augmented Generation).
 *
 * Flujo:
 *   1. Embed la pregunta del usuario (embeddings provider swappable).
 *   2. Juntar el contexto: las reglas que mandó el jugador, las que el LLM elige de la lista de nombres
 *      (selector-reglas.ts) y lo que encuentra la búsqueda full-text.
 *      Se suman las erratas y preguntas oficiales que hablen de eso.
 *   3. Construir prompt con esos chunks como "contexto citado".
 *   4. Mandar a DeepSeek con system prompt v0.1.
 *   5. Validar que las citas en la respuesta correspondan a chunks reales.
 *
 * El paso 2 depende de pgvector. Si la extension no está instalada, el
 * retrieval devuelve vacío y el oráculo contesta que no tiene información
 * suficiente — preferimos eso a responder con contexto irrelevante.
 */

import { sql, type SQL } from 'drizzle-orm';
import { db, isDbHealthy, toRows } from '../db/client.js';
import { type KBChunk } from '../db/schema/kb.js';
import { getEmbeddingProvider, cosineSimilarity, EMBEDDING_DIMS } from './embeddings.js';
import { callLLM } from './llm-helper.js';
import { MAX_REGLAS, seleccionarReglas } from './selector-reglas.js';
import { DOBLEUNO_SYSTEM_PROMPT } from '../prompts/system.js';
import { log } from './logger.js';
import type { Idioma } from './texto.js';
import { LARGO_DE_REGLA_CORTA, type Citation, type TurnoPrevio } from '@dobleuno/shared';

export interface AskInput {
  question: string;
  faction?: string;
  limit?: number; // default LIMITE_CONTEXTO
  /** Idioma de la respuesta y de las citas. Default: español. */
  lang?: Idioma;
  /** Slugs de las reglas que eligió el jugador. Van primero en el contexto. */
  rules?: string[];
  /** Lo que ya se preguntó y contestó en esta consulta, de lo más viejo a lo más nuevo. */
  history?: TurnoPrevio[];
}

export interface AskOutput {
  answer: string;
  citations: Citation[];
  chunksUsed: number;
  provider: string;
  /** De dónde salió el contexto. 'none' = no se recuperó ningún chunk. */
  fallback: OrigenDelContexto;
}

/**
 * Cuántos chunks lee el LLM.
 *
 * Eran 5. Con el selector pasan a 8 para que entren sus 5 reglas y queden 3
 * lugares para lo léxico: el selector sólo conoce reglas, así que sin esa
 * reserva una pregunta por un item o una unidad perdería su propia ficha.
 */
export const LIMITE_CONTEXTO = 8;

/**
 * De dónde salieron los chunks que el LLM terminó leyendo.
 *
 * Viaja hasta la respuesta de `/api/ask` y hay que mantenerlo honesto: cuando
 * el retrieval pasó a ser léxico, este campo siguió diciendo 'pgvector' y la
 * API afirmaba durante días una cosa por otra. Nada fallaba — el valor es
 * informativo — pero es exactamente el tipo de dato que después se usa para
 * diagnosticar, y mentía.
 */
export type OrigenDelContexto = 'elegidas' | 'seleccion' | 'lexico' | 'pgvector' | 'none';

/**
 * ¿Este provider produce vectores con significado, o es el stub de dev?
 *
 * El `deterministic` hashea cada palabra a uno de 384 buckets. Sirve para que
 * los tests corran sin API key y para que el seed llene la columna, pero sus
 * vectores no se parecen entre sí por parecerse los textos. Consultarlo es
 * pedirle una opinión a un generador de números.
 *
 * Se pregunta por el nombre y no por una propiedad del provider porque la
 * lista es corta y explícita: cualquier provider nuevo es semántico salvo que
 * se agregue acá.
 */
function esSemantico(provider: { name: string }): boolean {
  return provider.name !== 'deterministic';
}

/**
 * Ejecuta el pipeline RAG completo.
 * Devuelve respuesta + citations validadas.
 */
export async function ask(input: AskInput): Promise<AskOutput> {
  const limit = input.limit ?? LIMITE_CONTEXTO;
  const lang = input.lang ?? 'es';
  const provider = getEmbeddingProvider();

  const previas = input.history ?? [];
  // "¿Y si además va montado?" no dice nada sola: se busca con lo ya preguntado.
  const buscada = [...previas.map((t) => t.question), input.question].join('\n');

  // 1. Embed la pregunta
  const questionVec = await provider.embed(buscada);

  // 2. Buscar chunks relevantes
  const recuperado = await retrieveChunks({
    questionVec,
    pregunta: buscada,
    faction: input.faction,
    limit,
    expectedDims: provider.dims,
    providerSemantico: esSemantico(provider),
    seleccionar: true,
    lang,
    reglas: input.rules,
  });
  const { via } = recuperado;
  const [aclaraciones, citadas] = await Promise.all([
    buscarAclaraciones(buscada, recuperado.chunks, lang),
    buscarCitadas(previas),
  ]);
  const unicos = new Map(
    [...recuperado.chunks, ...citadas, ...aclaraciones].map((c) => [`${c.id}|${c.ref}`, c] as const),
  );
  const chunks = [...unicos.values()].map((c) => enIdioma(c, lang));

  if (chunks.length === 0) {
    // Sin contexto → respuesta honesta
    return {
      answer: SIN_CONTEXTO[lang],
      citations: [],
      chunksUsed: 0,
      provider: provider.name,
      fallback: via,
    };
  }

  // 3. Construir prompt con contexto
  const userPrompt = buildUserPrompt(input.question, chunks, lang, recuperado.elegidas, previas);

  // 4. Llamar al LLM
  const respuesta = conCorchetes(await callLLM({
    system: DOBLEUNO_SYSTEM_PROMPT,
    user: userPrompt,
    temperature: 0.3,
    // Los tokens de razonamiento salen de acá: ver MAX_TOKENS_DEFAULT.
    // Con 2000, una pregunta que cruza varias reglas volvía vacía; con 4000, cortada.
    // Más no: a esta altura el límite pasa a ser el timeout.
    maxTokens: 8000,
    exigirCompleta: true,
  }));
  const llmResponse = citarLasFuentes(respuesta, chunks);

  // 5. Extraer y validar citations
  const citations = extractCitations(llmResponse, chunks);

  return {
    answer: llmResponse,
    citations,
    chunksUsed: chunks.length,
    provider: provider.name,
    fallback: via,
  };
}

const SIN_CONTEXTO: Record<Idioma, string> = {
  es: 'No tengo información suficiente en la base de conocimiento para responder esa pregunta. Probá reformularla o consultar el reglamento oficial.',
  en: "I don't have enough information in the knowledge base to answer that question. Try rephrasing it or check the official rulebook.",
};

/** El chunk con el título y el cuerpo del idioma pedido, si los tiene. */
function enIdioma(c: KBChunk, lang: Idioma): KBChunk {
  return lang === 'es' ? { ...c, title: c.titleEs ?? c.title } : { ...c, text: c.textEn ?? c.text };
}

// ─── Retrieval ────────────────────────────────────────────────────────────

export interface RetrieveInput {
  questionVec: number[];
  /** La pregunta en texto: la búsqueda léxica la necesita, el vector no. */
  pregunta?: string;
  faction?: string;
  limit: number;
  expectedDims: number;
  /**
   * ¿El provider de embeddings entiende de significado?
   *
   * Con el `deterministic` esto es false y el vector ni se consulta. Ver el
   * comentario de `retrieveChunks`.
   */
  providerSemantico?: boolean;
  /** Pedirle al LLM que elija reglas por nombre. Cuesta ~1 s y una llamada. */
  seleccionar?: boolean;
  lang?: Idioma;
  /** Slugs de las reglas que eligió el jugador. */
  reglas?: string[];
}

/**
 * Búsqueda léxica sobre `kb_chunks.tsv` (ver `extra_busqueda_lexica.sql`).
 *
 * ── Por qué OR entre lexemas y no `websearch_to_tsquery` ─────────────────
 *
 * `websearch_to_tsquery` y `plainto_tsquery` unen los términos con AND, así
 * que "¿cómo funciona Killing Blow?" exige que el chunk contenga también
 * "cómo" y "funciona". Ninguna ficha del reglamento dice eso: la consulta
 * devolvía CERO filas. Medido sobre el set de eval: con AND las preguntas en
 * prosa daban 1/5; con OR, 3/5 — y las de nombre exacto siguen en 6/6, porque
 * `ts_rank_cd` premia al documento que matchea más términos, y el título pesa
 * 'A'.
 *
 * Los lexemas salen de pasar la pregunta por el MISMO `to_tsvector('spanish')`
 * que generó la columna. Así no hay que construir la tsquery a mano —comillas,
 * acentos, signos de pregunta— y consulta y documento quedan stemmeados igual.
 *
 * ── `nombrado` ───────────────────────────────────────────────────────────
 *
 * Si la pregunta escribe el título completo de una ficha, esa ficha va primero,
 * y los títulos largos antes que los cortos. `ts_rank_cd` solo no alcanza:
 * "¿qué hace el Talisman of Protection?" traía batallas que repiten las mismas
 * palabras sueltas. Del título se usa lo anterior a " — ", porque las unidades
 * son "Grail Knights — Profile". Vale en cualquiera de los dos idiomas.
 *
 * ── En inglés ────────────────────────────────────────────────────────────
 *
 * `tsv` indexa el español. Con la app en inglés se arma el vector del texto en
 * inglés en el momento: son 3700 filas y corre en paralelo con la selección de
 * reglas, que tarda más.
 */
async function buscarLexico(
  pregunta: string,
  input: RetrieveInput,
): Promise<Array<{ chunk: KBChunk; nombrado: boolean }>> {
  const factionFilter = input.faction ? sql`AND faction = ${input.faction}` : sql``;
  const enIngles = input.lang === 'en';
  const config = enIngles ? sql`'english'` : sql`'spanish'`;
  const documento = enIngles
    ? sql`(setweight(to_tsvector('english', title), 'A') ||
           setweight(to_tsvector('english', coalesce(text_en, text)), 'B'))`
    : sql`tsv`;
  const rows = toRows(
    await db.execute(sql`
      WITH q AS (
        SELECT array_to_string(
                 tsvector_to_array(to_tsvector(${config}, ${pregunta})), ' | '
               )::tsquery AS tsq,
               ' ' || ${soloPalabras(sql`${pregunta}::text`)} || ' ' AS texto
      )
      SELECT id, source, ref, title, title_es, text, text_en, faction, embedding, created_at,
             ts_rank_cd(d.doc, q.tsq) AS score,
             greatest(
               CASE WHEN position(' ' || n.en || ' ' in q.texto) > 0 THEN length(n.en) ELSE 0 END,
               CASE WHEN position(' ' || n.es || ' ' in q.texto) > 0 THEN length(n.es) ELSE 0 END
             ) AS nombrado
      FROM kb_chunks, q, LATERAL (
        SELECT trim(${nombreEnTitulo(sql`title`)}) AS en,
               trim(${nombreEnTitulo(sql`coalesce(title_es, title)`)}) AS es
      ) n, LATERAL (SELECT ${documento} AS doc) d
      WHERE d.doc @@ q.tsq AND source <> 'faq'
      ${factionFilter}
      ORDER BY nombrado DESC, score DESC
      LIMIT ${input.limit}
    `),
  );
  return rows.map((r) => ({ chunk: rowToChunk(r), nombrado: Number(r.nombrado ?? 0) > 0 }));
}

/** El nombre como lo escribiría un jugador: sin "— Perfil" ni el "(X)" de las reglas con valor. */
function nombreEnTitulo(titulo: SQL): SQL {
  return soloPalabras(sql`regexp_replace(split_part(${titulo}, ' — ', 1), '\\(X[^)]*\\)', '', 'g')`);
}

/** En minúsculas, sin acentos y con un solo espacio entre palabras. */
function soloPalabras(texto: SQL): SQL {
  return sql`regexp_replace(translate(lower(${texto}), 'áéíóúüñ', 'aeiouun'), '[^a-z0-9]+', ' ', 'g')`;
}

/** Trae chunks por id, en el orden pedido: es el orden de relevancia. */
async function buscarPorId(ids: string[]): Promise<KBChunk[]> {
  if (ids.length === 0) return [];
  const lista = sql.join(
    ids.map((id) => sql`${id}`),
    sql`, `,
  );
  const rows = toRows(
    await db.execute(sql`
      SELECT id, source, ref, title, title_es, text, text_en, faction, embedding, created_at
      FROM kb_chunks
      WHERE id IN (${lista})
    `),
  );
  const porId = new Map(rows.map((r) => [String(r.id), rowToChunk(r)]));
  return ids.map((id) => porId.get(id)).filter((c): c is KBChunk => c !== undefined);
}

/**
 * Los chunks de las reglas que eligió el LLM. [] si falla.
 *
 * No aplica el filtro de facción: las reglas especiales no tienen, y valen para
 * todos los ejércitos.
 */
async function buscarSeleccion(pregunta: string, limit: number): Promise<KBChunk[]> {
  const ids = await seleccionarReglas(pregunta);
  // Deja al menos un tercio del contexto para lo léxico.
  const lugares = Math.min(MAX_REGLAS, limit - Math.floor(limit / 3));
  try {
    return await buscarPorId(ids.slice(0, lugares));
  } catch (err) {
    log.error('no se pudieron traer las reglas elegidas', { error: (err as Error).message });
    return [];
  }
}

/** Cuántas de las que nombra una regla corta se suman para entenderla. */
const MAX_DESARROLLO = 2;

/**
 * Las reglas que eligió el jugador, y después las que las desarrollan.
 *
 * "Orden Cerrado" es una línea que manda a "Formación en Orden Cerrado": con
 * esa línea sola el oráculo no puede explicar nada.
 */
async function buscarElegidas(slugs: string[]): Promise<{ elegidas: KBChunk[]; desarrollo: KBChunk[] }> {
  if (slugs.length === 0) return { elegidas: [], desarrollo: [] };
  const lista = sql.join(
    slugs.map((s) => sql`${s}`),
    sql`, `,
  );
  const cortas = toRows(
    await db.execute(sql`
      SELECT links FROM special_rules
      WHERE slug IN (${lista}) AND length(description) < ${LARGO_DE_REGLA_CORTA}
    `),
  );
  const nombradas = cortas.flatMap((f) =>
    Array.isArray(f.links) ? f.links.slice(0, MAX_DESARROLLO).map(String) : [],
  );
  const chunkDe = (slug: string): string => `chunk-rule-${slug}`;
  const unicas = [...new Set(slugs)];
  const extra = [...new Set(nombradas)].filter((s) => !unicas.includes(s));
  const [elegidas, desarrollo] = await Promise.all([
    buscarPorId(unicas.map(chunkDe)),
    buscarPorId(extra.map(chunkDe)),
  ]);
  return { elegidas, desarrollo };
}

/** Las fichas que citaron las respuestas anteriores: la repregunta suele ser sobre ellas. */
async function buscarCitadas(previas: TurnoPrevio[]): Promise<KBChunk[]> {
  const refs = [...new Set(previas.flatMap((t) => t.refs))].slice(-MAX_CITADAS);
  if (refs.length === 0) return [];
  try {
    // Las unidades tienen dos fragmentos; las demás fichas, uno.
    return await buscarPorId(refs.flatMap((r) => [`chunk-${r}`, `chunk-${r}-perfil`, `chunk-${r}-reglas`]));
  } catch (err) {
    log.error('no se pudieron traer las fichas citadas', { error: (err as Error).message });
    return [];
  }
}

const MAX_CITADAS = 8;

/** Cuántas erratas y preguntas oficiales se suman al contexto, además del límite. */
const MAX_ACLARACIONES = 5;

/** Qué parte de la pregunta, pesada por rareza, tiene que aparecer en la aclaración. */
const MIN_PUNTAJE = 0.3;

/**
 * Las erratas y preguntas frecuentes que vienen al caso.
 *
 * Van aparte de lo demás para no sacarle lugar a las reglas. Una que se refiere
 * a una ficha ya elegida pesa más que una que sólo comparte palabras.
 */
export async function buscarAclaraciones(
  pregunta: string,
  chunks: KBChunk[],
  lang: Idioma = 'es',
): Promise<KBChunk[]> {
  if (!(await isDbHealthy())) return [];
  const refs = sql.join(
    ['', ...chunks.map((c) => c.ref)].map((r) => sql`${r}`),
    sql`, `,
  );
  // `tsv` indexa el español: en inglés el vector se arma acá, sobre unas 600 filas.
  const config = lang === 'en' ? sql`'english'` : sql`'spanish'`;
  const documento =
    lang === 'en'
      ? sql`to_tsvector('english', c.title || ' ' || coalesce(c.text_en, c.text))`
      : sql`c.tsv`;
  const titulo = lang === 'en' ? sql`c.title` : sql`coalesce(c.title_es, c.title)`;
  try {
    const filas = toRows(
      await db.execute(sql`
        WITH palabras AS (
          SELECT unnest(tsvector_to_array(to_tsvector(${config}, ${pregunta}))) AS palabra
        ), faq AS (
          SELECT c.id, ${documento} AS tsv, to_tsvector(${config}, ${titulo}) AS titulo,
                 r.refs && ARRAY[${refs}]::text[] AS de_ficha_elegida
          FROM kb_chunks c JOIN rulings r ON r.id = c.ref
          WHERE c.source = 'faq'
        ), pesos AS (
          -- Una palabra que está en todas ("unidad", "puede") no distingue nada.
          SELECT p.palabra, ln((SELECT count(*) FROM faq)::numeric / count(*)) AS peso
          FROM palabras p JOIN faq ON faq.tsv @@ quote_literal(p.palabra)::tsquery
          GROUP BY p.palabra
        ), puntajes AS (
          SELECT faq.id,
                 sum(pesos.peso * CASE WHEN faq.titulo @@ quote_literal(pesos.palabra)::tsquery
                                       THEN 1 ELSE 0.4 END)
                   / greatest((SELECT sum(peso) FROM pesos), 1)
                   + CASE WHEN faq.de_ficha_elegida THEN 0.2 ELSE 0 END AS score
          FROM faq JOIN pesos ON faq.tsv @@ quote_literal(pesos.palabra)::tsquery
          GROUP BY faq.id, faq.de_ficha_elegida
        )
        SELECT c.id, c.source, c.ref, c.title, c.title_es, c.text, c.text_en, c.faction,
               c.embedding, c.created_at, p.score
        FROM puntajes p JOIN kb_chunks c ON c.id = p.id
        WHERE p.score >= ${MIN_PUNTAJE}
        ORDER BY p.score DESC, c.id
        LIMIT ${MAX_ACLARACIONES}
      `),
    );
    return filas.map(rowToChunk);
  } catch (err) {
    log.error('no se pudieron traer las aclaraciones', { error: (err as Error).message });
    return [];
  }
}

/** Cuántas reglas enlazadas se suman al contexto, además del límite. */
const MAX_ENLAZADAS = 4;

/**
 * Las reglas a las que mandan las elegidas, hasta dos enlaces de distancia.
 *
 * El reglamento reparte la respuesta: un general en dragón cuenta como su
 * montura, la montura es un behemot, y el behemot tiene "Pesado", que es la que
 * prohíbe unirse a unidades. La pregunta sólo se parece a la primera.
 *
 * Van antes las que nombran más reglas; a igual cantidad, en orden de aparición.
 */
async function buscarEnlazadas(desde: KBChunk[]): Promise<KBChunk[]> {
  const slugDe = (c: KBChunk): string => c.id.replace(/^chunk-rule-/, '');
  const vistas = new Set(desde.filter((c) => c.source === 'rule').map(slugDe));
  const menciones = new Map<string, number>();
  let nivel = [...vistas];
  try {
    for (let salto = 0; salto < 2 && nivel.length > 0; salto++) {
      const lista = sql.join(
        nivel.map((s) => sql`${s}`),
        sql`, `,
      );
      const filas = toRows(
        await db.execute(sql`SELECT slug, links FROM special_rules WHERE slug IN (${lista})`),
      );
      const porSlug = new Map(filas.map((f) => [String(f.slug), f.links]));
      const siguiente = new Set<string>();
      for (const slug of nivel) {
        const links = porSlug.get(slug);
        for (const l of Array.isArray(links) ? links.map(String) : []) {
          if (vistas.has(l)) continue;
          menciones.set(l, (menciones.get(l) ?? 0) + 1);
          siguiente.add(l);
        }
      }
      for (const s of siguiente) vistas.add(s);
      nivel = [...siguiente];
    }
    const orden = [...menciones].sort((a, b) => b[1] - a[1]).slice(0, MAX_ENLAZADAS);
    return await buscarPorId(orden.map(([s]) => `chunk-rule-${s}`));
  } catch (err) {
    log.error('no se pudieron traer las reglas enlazadas', { error: (err as Error).message });
    return [];
  }
}

async function buscarPorVector(input: RetrieveInput): Promise<KBChunk[]> {
  const vecLiteral = `[${input.questionVec.join(',')}]`;
  const factionFilter = input.faction ? sql`AND faction = ${input.faction}` : sql``;
  const rows = toRows(
    await db.execute(sql`
      SELECT id, source, ref, title, title_es, text, text_en, faction, embedding, created_at,
             embedding_vec <=> ${vecLiteral}::vector AS distance
      FROM kb_chunks
      WHERE embedding_vec IS NOT NULL AND source <> 'faq'
      ${factionFilter}
      ORDER BY embedding_vec <=> ${vecLiteral}::vector
      LIMIT ${input.limit}
    `),
  );
  return rows.map(rowToChunk);
}

/**
 * Recupera los chunks que el oráculo le va a pasar al LLM.
 *
 * ── Por qué lo léxico va primero, y por qué el vector puede no correr ────
 *
 * Esto era sólo búsqueda por vectores, y el provider que corre en producción
 * es el "determinístico": un hash de cada palabra a uno de 384 buckets. No es
 * un embedding — no tiene ninguna noción de significado, y con miles de
 * palabras distintas en 384 buckets las colisiones lo vuelven ruido estable.
 *
 * Medido con `src/eval-retrieval.ts` sobre 15 preguntas reales: **recall@5 =
 * 0/15**. Ni siquiera escribiendo el nombre exacto de la regla. Y nada
 * fallaba: `ask()` devolvía 200, con citas válidas a los chunks equivocados y
 * una respuesta cortés diciendo que no tenía información suficiente.
 *
 * Con lo léxico primero: 9/15, y 6/6 cuando la pregunta es el nombre.
 *
 * El vector sólo entra si el provider es semántico de verdad. Sumar ruido a un
 * resultado bueno lo empeora, y el `deterministic` es un stub de desarrollo
 * que nunca debió manejar el retrieval de producción.
 *
 * ── Y por qué lo léxico ya no va solo ────────────────────────────────────
 *
 * Las preguntas que describen el efecto sin nombrar la regla daban 0/4, y era
 * el techo de buscar palabras. Se probaron embeddings locales de 384 dims y no
 * alcanzaron (1/4). Lo que sí: que el LLM elija las reglas por nombre. Van
 * primero, y lo léxico completa. Si el LLM falla, queda lo léxico solo.
 */
export interface Recuperacion {
  chunks: KBChunk[];
  /** Qué camino los trajo. Se reporta tal cual en `/api/ask`. */
  via: OrigenDelContexto;
  /** Cuántos de los primeros chunks eligió el jugador. */
  elegidas?: number;
}

/** Lugares para lo que no eligió el jugador, cuando eligió. */
const RESERVA_CON_ELEGIDAS = 3;

export async function retrieveChunks(input: RetrieveInput): Promise<Recuperacion> {
  if (!(await isDbHealthy())) return { chunks: [], via: 'none' };

  if (input.reglas?.length) {
    const { elegidas, desarrollo } = await buscarElegidas(input.reglas);
    if (elegidas.length > 0) return completarElegidas(input, elegidas, desarrollo);
  }

  if (input.pregunta) {
    // En paralelo: la selección tarda ~1 s y lo léxico, milisegundos.
    const [encontrados, elegidos] = await Promise.all([
      buscarLexico(input.pregunta, input).catch((err: unknown) => {
        log.error('búsqueda léxica falló', { error: (err as Error).message });
        return [];
      }),
      input.seleccionar ? buscarSeleccion(input.pregunta, input.limit) : [],
    ]);

    const lexicos = encontrados.map((e) => e.chunk);

    if (elegidos.length > 0) {
      // Lo que la pregunta nombra, después lo que el LLM dedujo, después el resto.
      const nombrados = encontrados
        .filter((e) => e.nombrado)
        .slice(0, Math.max(1, Math.floor(input.limit / 3)))
        .map((e) => e.chunk);
      const porId = new Map(
        [...nombrados, ...elegidos, ...lexicos].map((c) => [c.id, c] as const),
      );
      const chunks = [...porId.values()].slice(0, input.limit);
      const enlazadas = (await buscarEnlazadas(elegidos)).filter(
        (e) => !chunks.some((c) => c.id === e.id),
      );
      return { chunks: [...chunks, ...enlazadas], via: 'seleccion' };
    }
    if (lexicos.length > 0) return { chunks: lexicos, via: 'lexico' };
  }

  // Sin provider semántico no hay segunda chance. Devolver ruido es peor que
  // devolver nada: con 0 chunks `ask()` admite que no sabe, y con 5 chunks
  // irrelevantes contesta convencido.
  if (!input.providerSemantico) return { chunks: [], via: 'none' };

  try {
    const porVector = await buscarPorVector(input);
    return { chunks: porVector, via: porVector.length > 0 ? 'pgvector' : 'none' };
  } catch (err) {
    log.error('pgvector search failed', { error: (err as Error).message });
    return { chunks: [], via: 'none' };
  }
}

/**
 * Lo elegido va entero y primero. Se completa sólo con lo que la pregunta nombra
 * o lo que el LLM deduce: con "¿cómo se combinan?", buscar palabras sueltas trae
 * cualquier cosa.
 */
async function completarElegidas(
  input: RetrieveInput,
  elegidas: KBChunk[],
  desarrollo: KBChunk[],
): Promise<Recuperacion> {
  const pregunta = input.pregunta ?? '';
  const conNombres = `${pregunta} (${elegidas.map((c) => c.title).join(', ')})`;
  const [encontrados, deducidas] = await Promise.all([
    buscarLexico(pregunta, input).catch((err: unknown) => {
      log.error('búsqueda léxica falló', { error: (err as Error).message });
      return [];
    }),
    input.seleccionar ? buscarSeleccion(conNombres, input.limit) : [],
  ]);
  const nombrados = encontrados.filter((e) => e.nombrado).map((e) => e.chunk);
  const porId = new Map(
    [...elegidas, ...desarrollo, ...nombrados, ...deducidas].map((c) => [c.id, c] as const),
  );
  const tope = Math.max(input.limit, elegidas.length + desarrollo.length + RESERVA_CON_ELEGIDAS);
  return { chunks: [...porId.values()].slice(0, tope), via: 'elegidas', elegidas: elegidas.length };
}

function rowToChunk(row: Record<string, unknown>): KBChunk {
  return {
    id: String(row.id),
    source: row.source as KBChunk['source'],
    ref: String(row.ref),
    title: String(row.title),
    titleEs: typeof row.title_es === 'string' ? row.title_es : null,
    text: String(row.text),
    textEn: typeof row.text_en === 'string' ? row.text_en : null,
    faction: typeof row.faction === 'string' ? row.faction : null,
    embedding: String(row.embedding),
    createdAt: row.created_at as Date,
  };
}

// ─── Prompt building ──────────────────────────────────────────────────────

const IDIOMA_DE_LA_RESPUESTA: Record<Idioma, string> = {
  es:
    'Respondé en español rioplatense, sin palabras en inglés: usá los nombres de reglas, unidades y objetos ' +
    'tal como figuran en español en el contexto, y las siglas HA, HP, F, R, H y L. Si la pregunta nombra algo en ' +
    'inglés, contestá con su nombre en español.',
  en:
    'Answer entirely in English, even though these instructions are in Spanish. Use the official English names ' +
    'and end with "*Source: …*" instead of "*Fuente: …*".',
};

function buildUserPrompt(
  question: string,
  chunks: KBChunk[],
  lang: Idioma,
  elegidas = 0,
  previas: TurnoPrevio[] = [],
): string {
  const context = chunks
    .map(
      (c, i) =>
        `[${i + 1}] Fuente: ${c.source} | ${c.title}\n${c.text}`,
    )
    .join('\n\n---\n\n');

  const eligio =
    elegidas > 0
      ? `\nEl usuario eligió estas reglas para la consulta: ${chunks
          .slice(0, elegidas)
          .map((c, i) => `[${i + 1}] ${c.title}`)
          .join(', ')}. La respuesta tiene que tratar sobre ellas.\n`
      : '';

  // Los números de cita de antes apuntan a otros fragmentos: van sin ellos.
  const conversacion =
    previas.length > 0
      ? `\nEsta pregunta sigue una consulta. Lo anterior:\n\n${previas
          .map((t) => `Pregunta: ${t.question}\nRespuesta: ${t.answer.replace(/\s*\[cita:\d+\]/g, '')}`)
          .join('\n\n')}\n\nLa situación es la misma, con lo que agrega la pregunta nueva. Si eso cambia lo que habías contestado, decilo.\n`
      : '';

  return `Contexto de la base de conocimiento de TOW:

${context}

---
${conversacion}
Pregunta del usuario: ${question}
${eligio}
Citá con el formato [cita:N], donde N es el número del fragmento, en cualquier idioma. En la línea de la fuente también va el [cita:N] de cada ficha, y sólo podés nombrar fichas del contexto. Si el contexto no alcanza, decilo.
Que ninguna regla del contexto hable de algo no prueba que esté prohibido ni permitido. Si los fragmentos no resuelven la duda, el veredicto es que el reglamento cargado no la aclara; después podés decir qué es lo más probable, avisando que es una deducción.
Los fragmentos de fuente "faq" son erratas y respuestas oficiales, posteriores al reglamento: si uno resuelve la duda, manda sobre el texto de la regla y sobre cualquier deducción; empezá por lo que dice, citalo y decí que es una aclaración oficial. Si no viene al caso, no lo menciones.
Si lo que cuenta el jugador encaja en más de una regla del contexto y el resultado cambia, no elijas una: decí en una línea qué distingue cada caso y qué pasa en cada uno.

${IDIOMA_DE_LA_RESPUESTA[lang]}`;
}

/** El modelo a veces cita sin corchetes ("cita:4 — cita:6") o junta dos en uno. */
function conCorchetes(texto: string): string {
  return texto.replace(/\[?\bcita:\s*(\d+)\]?/g, '[cita:$1]');
}

/**
 * Le pone el número a lo que la línea de la fuente nombra sin citar.
 *
 * "*Fuente: Reglamento · Golpe Letal*" es una cita para quien la lee, pero sin
 * [cita:N] no llegaba a la lista de abajo.
 */
export function citarLasFuentes(texto: string, chunks: KBChunk[]): string {
  const porLargo = chunks
    .map((c, i) => ({ n: i + 1, titulo: c.title.split(' — ')[0] ?? c.title }))
    .filter((c) => c.titulo.length > 2 && !texto.includes(`[cita:${c.n}]`))
    .sort((a, b) => b.titulo.length - a.titulo.length);
  return texto.replace(/^\W*(?:Fuente|Source)s?:.*$/gim, (linea) => {
    // Cada tramo entre separadores nombra una ficha: si ya tiene número, no se toca.
    const usadas = new Set<string>();
    return linea
      .split(/( · | \/ |; |, | — )/)
      .map((tramo) => {
        if (tramo.includes('[cita:')) return tramo;
        const limpio = tramo.replace(/^\W*(?:Fuente|Source)s?:\s*/i, '').replace(/[*.\s]+$/, '');
        const ficha = porLargo.find((c) => c.titulo.toLowerCase() === limpio.trim().toLowerCase());
        if (!ficha || usadas.has(ficha.titulo)) return tramo;
        usadas.add(ficha.titulo);
        return tramo.replace(limpio, `${limpio} [cita:${ficha.n}]`);
      })
      .join('');
  });
}

/**
 * Extrae citas del formato [cita:N] del texto del LLM y las mapea a los chunks reales.
 * Valida que cada N esté en rango y que el chunk referenciado exista.
 */
export function extractCitations(text: string, chunks: KBChunk[]): Citation[] {
  const regex = /\[cita:(\d+)\]/g;
  const citations: Citation[] = [];
  const seen = new Set<number>();

  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const n = Number.parseInt(match[1] ?? '', 10);
    if (Number.isNaN(n) || n < 1 || n > chunks.length) continue;
    if (seen.has(n)) continue;
    seen.add(n);
    const chunk = chunks[n - 1];
    if (!chunk) continue;
    citations.push({
      n,
      ref: chunk.ref,
      title: chunk.title,
      text: chunk.text,
      source: chunk.source,
    });
  }

  return citations;
}

/**
 * Helper para tests: re-rankea un set de chunks usando cosine similarity
 * contra un vector de query. Útil para tests deterministas del retrieval.
 */
export function rerankByCosine(
  queryVec: number[],
  chunks: KBChunk[],
): Array<KBChunk & { score: number }> {
  return chunks
    .map((c) => {
      const vec = JSON.parse(c.embedding) as number[];
      const score = cosineSimilarity(queryVec, vec);
      return { ...c, score };
    })
    .sort((a, b) => b.score - a.score);
}

// Re-export para no romper imports existentes
export { EMBEDDING_DIMS };
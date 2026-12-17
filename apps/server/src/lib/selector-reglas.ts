/**
 * Selector de reglas — traduce la pregunta de un jugador a nombres del reglamento.
 *
 * ── Por qué existe ───────────────────────────────────────────────────────
 *
 * La búsqueda léxica encuentra lo que se nombra. "Saqué un 6 para herir y
 * muere sin salvación" no nombra nada, y quien pregunta eso es justamente el
 * que más necesita el oráculo. Antes de buscar, se le pasa al LLM la pregunta
 * con la lista de nombres de reglas del corpus, y elige cuáles hay que leer.
 *
 * Medido el 2026-12-16 sobre 24 preguntas que describen un efecto: lo léxico
 * encontraba 1, el mejor modelo local de 384 dims 5, y esto 20-21.
 *
 * ── Qué puede salir mal, y qué pasa entonces ─────────────────────────────
 *
 * Elige sobre una lista cerrada: un nombre que no está en el corpus se
 * descarta, así que no puede inventar una fuente. Y nunca tira: sin key, con
 * timeout o con una respuesta rota devuelve [], y el oráculo sigue con la
 * búsqueda léxica sola, que es lo que hacía antes.
 */
import { sql } from 'drizzle-orm';

import { db, toRows } from '../db/client.js';
import { callLLM } from './llm-helper.js';
import { log } from './logger.js';

/** Cuántas reglas se le piden al LLM como máximo. */
export const MAX_REGLAS = 6;

/** Corto a propósito: es un paso previo, la respuesta todavía no empezó. */
const TIMEOUT_MS = 8_000;

/** La lista cambia sólo al re-sembrar; esto evita reiniciar el server. */
const CACHE_MS = 10 * 60_000;

interface Indice {
  nombres: string[];
  idPorNombre: Map<string, string>;
  venceEn: number;
}

let indice: Indice | null = null;

function normalizar(nombre: string): string {
  return nombre
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

async function cargarIndice(): Promise<Indice> {
  if (indice && indice.venceEn > Date.now()) return indice;
  // El ORDER BY no es estético: la lista va en el prompt, y el proveedor sólo
  // reusa su caché si el texto es idéntico entre una pregunta y la siguiente.
  const filas = toRows(
    await db.execute(sql`SELECT id, title FROM kb_chunks WHERE source = 'rule' ORDER BY title, id`),
  );
  const nuevo: Indice = { nombres: [], idPorNombre: new Map(), venceEn: Date.now() + CACHE_MS };
  for (const f of filas) {
    const nombre = String(f.title);
    nuevo.nombres.push(nombre);
    nuevo.idPorNombre.set(normalizar(nombre), String(f.id));
  }
  // Una base sin sembrar no se cachea: si no, seguiría "vacía" después del seed.
  if (nuevo.nombres.length > 0) indice = nuevo;
  return nuevo;
}

const INSTRUCCIONES =
  'Sos un índice del reglamento de Warhammer: The Old World. Un jugador hace una consulta en ' +
  'castellano, muchas veces describiendo una situación sin nombrar la regla. Identificá qué ' +
  'reglas hay que leer para contestarla. Si lo que cuenta puede corresponder a más de una regla ' +
  'parecida, incluí cada una: por ejemplo, "seguir" a un enemigo es "Follow Up" si cedió terreno y ' +
  '"Pursuit" si retrocedió en buen orden o huyó, y "girar" a una unidad es "Turn" (90° o 180°) o "Wheel". Respondé sólo JSON: {"reglas":["..."]} con hasta ' +
  `${MAX_REGLAS} nombres oficiales en inglés, del más al menos probable. Usá únicamente nombres ` +
  'de esta lista, copiados tal cual. Si ninguna regla de la lista viene al caso, devolvé una ' +
  'lista vacía.\n';

/** Saca los nombres del JSON del LLM. Cualquier otra forma es una lista vacía. */
export function leerNombres(respuesta: string): string[] {
  try {
    const json = JSON.parse(respuesta) as { reglas?: unknown } | null;
    const reglas = json?.reglas;
    return Array.isArray(reglas) ? reglas.filter((r): r is string => typeof r === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Ids de los chunks de las reglas que vienen al caso, de más a menos probable.
 * Devuelve [] ante cualquier problema: nunca tira.
 */
export async function seleccionarReglas(pregunta: string): Promise<string[]> {
  // Sin key, callLLM devuelve el mock de respuestas, que acá no significa nada.
  if (!process.env.DEEPSEEK_API_KEY) return [];

  try {
    const { nombres, idPorNombre } = await cargarIndice();
    if (nombres.length === 0) return [];

    const respuesta = await callLLM({
      system: INSTRUCCIONES + nombres.join('\n'),
      user: pregunta,
      temperature: 0,
      maxTokens: 300,
      json: true,
      razonar: false,
      timeoutMs: TIMEOUT_MS,
      maxRetries: 0,
    });

    const ids = leerNombres(respuesta)
      .map((n) => idPorNombre.get(normalizar(n)))
      .filter((id): id is string => id !== undefined);
    return [...new Set(ids)].slice(0, MAX_REGLAS);
  } catch (err) {
    log.warn('selección de reglas falló, sigue la búsqueda léxica sola', {
      error: (err as Error).message,
    });
    return [];
  }
}

/** Reset del índice cacheado (tests). */
export function resetSelector(): void {
  indice = null;
}

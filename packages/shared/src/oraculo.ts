/**
 * El oráculo sin base de datos: lo que arma el pedido a DeepSeek y lee su
 * respuesta. Lo usan el servidor (lib/rag.ts, lib/selector-reglas.ts) y el
 * modo local del teléfono, así los dos preguntan y citan igual.
 */
import type { Idioma } from './texto.js';
import type { Citation, TurnoPrevio } from './types/rule.js';

/** Un fragmento del reglamento, tal como lo lee el LLM. */
export interface Fragmento {
  id: string;
  source: Citation['source'];
  ref: string;
  /** Nombre oficial en inglés. */
  title: string;
  titleEs: string | null;
  /** El cuerpo en español si está traducido. */
  text: string;
  /** El cuerpo en inglés. null = es `text`. */
  textEn: string | null;
  faction: string | null;
}

/**
 * Cuántos chunks lee el LLM.
 *
 * Eran 5. Con el selector pasan a 8 para que entren sus 5 reglas y queden 3
 * lugares para lo léxico: el selector sólo conoce reglas, así que sin esa
 * reserva una pregunta por un item o una unidad perdería su propia ficha.
 */
export const LIMITE_CONTEXTO = 8;

/** Cuántas reglas se le piden al LLM como máximo. */
export const MAX_REGLAS = 6;

export const SIN_CONTEXTO: Record<Idioma, string> = {
  es: 'No tengo información suficiente en la base de conocimiento para responder esa pregunta. Probá reformularla o consultar el reglamento oficial.',
  en: "I don't have enough information in the knowledge base to answer that question. Try rephrasing it or check the official rulebook.",
};

export /** El chunk con el título y el cuerpo del idioma pedido, si los tiene. */
function enIdioma<T extends Fragmento>(c: T, lang: Idioma): T {
  return lang === 'es' ? { ...c, title: c.titleEs ?? c.title } : { ...c, text: c.textEn ?? c.text };
}

const IDIOMA_DE_LA_RESPUESTA: Record<Idioma, string> = {
  es:
    'Respondé en español rioplatense, sin palabras en inglés: usá los nombres de reglas, unidades y objetos ' +
    'tal como figuran en español en el contexto, y las siglas HA, HP, F, R, H y L. Si la pregunta nombra algo en ' +
    'inglés, contestá con su nombre en español.',
  en:
    'Answer entirely in English, even though these instructions are in Spanish. Use the official English names ' +
    'and end with "*Source: …*" instead of "*Fuente: …*".',
};

export function buildUserPrompt(
  question: string,
  chunks: Fragmento[],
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

Antes de la respuesta, escribí entre <analisis> y </analisis>, en 2 a 5 líneas cortas: los datos de la situación, qué fichas aplican y en qué orden, y la cuenta si hay números. El jugador no ve el análisis. Después escribí la respuesta, que arranca con el veredicto que sale del análisis y no lo cambia más adelante.

${IDIOMA_DE_LA_RESPUESTA[lang]}`;
}

/**
 * Separa el análisis previo de la respuesta que ve el jugador.
 *
 * Sin razonamiento, el modelo escribía el veredicto antes de pensar y se
 * corregía a mitad de camino ("Sí, lo podés intentar… no, pará"). Ahora piensa
 * unas líneas entre <analisis> y </analisis> antes de contestar, y eso se
 * saca acá: cuesta unos 100 tokens contra los ~700 de razonar.
 *
 * Si el modelo abre la etiqueta y no la cierra, no hay forma segura de saber
 * dónde empieza la respuesta: se devuelve todo tal cual, antes que perderla.
 */
export function separarAnalisis(texto: string): { analisis: string; respuesta: string } {
  const m = /<analisis>([\s\S]*?)<\/analisis>/i.exec(texto);
  if (!m) return { analisis: '', respuesta: texto.replace(/<\/?analisis>/gi, '').trim() };
  return { analisis: (m[1] ?? '').trim(), respuesta: (texto.slice(0, m.index) + texto.slice(m.index + m[0].length)).trim() };
}

export /** El modelo a veces cita sin corchetes ("cita:4 — cita:6") o junta dos en uno. */
function conCorchetes(texto: string): string {
  return texto.replace(/\[?\bcita:\s*(\d+)\]?/g, '[cita:$1]');
}

/**
 * Le pone el número a lo que la línea de la fuente nombra sin citar.
 *
 * "*Fuente: Reglamento · Golpe Letal*" es una cita para quien la lee, pero sin
 * [cita:N] no llegaba a la lista de abajo.
 */
export function citarLasFuentes(texto: string, chunks: Fragmento[]): string {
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
export function extractCitations(text: string, chunks: Fragmento[]): Citation[] {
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

export const INSTRUCCIONES_SELECTOR =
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

/** Para comparar el nombre que devuelve el LLM con el del corpus. */
export function normalizarNombre(nombre: string): string {
  return nombre
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

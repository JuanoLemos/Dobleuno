/**
 * Tests del oráculo — pipeline RAG de Ola 5 con los dos bordes externos mockeados.
 *
 * Por qué mockear:
 *   - DeepSeek: el CI define `DEEPSEEK_API_KEY: sk-test-mock`, así que cualquier
 *     llamada real vuelve 401 (ver .github/workflows/ci.yml). Mockeamos `openai`,
 *     que es el borde de verdad, para que llm-helper se ejercite igual.
 *   - Postgres: mockeamos `db.execute` para fijar qué chunks "recupera" el
 *     retrieval, sin depender de una DB levantada ni del seed.
 *
 * Lo que SÍ corre de verdad: retrieval → armado del prompt → llm-helper →
 * extracción y validación de citas.
 */
import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest';

import type * as dbClient from '../db/client.js';

const { createCompletion, dbExecute, dbAclaraciones, dbHealthy } = vi.hoisted(() => ({
  createCompletion: vi.fn(),
  dbExecute: vi.fn(),
  dbAclaraciones: vi.fn(),
  dbHealthy: vi.fn(),
}));

vi.mock('openai', () => ({
  default: class MockOpenAI {
    chat = { completions: { create: createCompletion } };
  },
}));

vi.mock('../db/client.js', async (original) => ({
  // `toRows` se usa tal cual: es una función pura que normaliza la forma del
  // QueryResult, y mockearla sería mockear justamente lo que se quiere probar.
  ...(await original<typeof dbClient>()),
  // Las erratas y preguntas van por su propia consulta: aparte, para que estos
  // tests sigan contando sólo las del retrieval.
  db: {
    execute: (consulta: { queryChunks?: unknown[] }): unknown =>
      JSON.stringify(consulta.queryChunks ?? '').includes('JOIN rulings')
        ? (dbAclaraciones(consulta) as unknown)
        : (dbExecute(consulta) as unknown),
  },
  isDbHealthy: dbHealthy,
  pool: { query: vi.fn() },
}));

// El selector tiene sus propios tests. Acá va apagado —como si el LLM no hubiera
// elegido nada— para que estos cuenten sólo la llamada que escribe la respuesta.
vi.mock('../lib/selector-reglas.js', () => ({
  MAX_REGLAS: 5,
  seleccionarReglas: vi.fn().mockResolvedValue([]),
}));

const { ask } = await import('../lib/rag.js');
const { DEEPSEEK_DEFAULT_MODEL } = await import('../prompts/llm-client.js');
const { resetLLMClient } = await import('../lib/llm-helper.js');
const { DOBLEUNO_SYSTEM_PROMPT } = await import('../prompts/system.js');

// ─── Helpers ──────────────────────────────────────────────────────────────

/** Una fila tal como la devuelve Postgres: snake_case, embedding como texto. */
function chunkRow(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'chunk-greatswords-stats',
    source: 'unit',
    ref: 'greatswords',
    title: 'Greatswords — Stats',
    text: 'Greatswords (empire, infantry). M4 WS4 BS3 S3 T3 W1 I3 A1 Ld8 Sv5.',
    faction: 'empire',
    embedding: JSON.stringify(new Array(384).fill(0.1)),
    created_at: new Date('2026-07-09T00:00:00.000Z'),
    ...over,
  };
}

/**
 * La forma real del retorno de drizzle/node-postgres: un QueryResult, no un
 * array. Verificado contra drizzle 0.36.4.
 */
function queryResult(rows: Array<Record<string, unknown>>): unknown {
  return { rows, rowCount: rows.length, command: 'SELECT', fields: [] };
}

function llmAnswers(content: string | null): void {
  createCompletion.mockResolvedValue({ choices: [{ message: { content } }] });
}

const prevKey = process.env.DEEPSEEK_API_KEY;

beforeEach(() => {
  vi.clearAllMocks();
  resetLLMClient();
  // Con la key seteada, llm-helper toma el camino del cliente real — que acá es
  // el mock de `openai`. Sin key tomaría su propio mock interno y el test no
  // estaría probando el wrapper.
  process.env.DEEPSEEK_API_KEY = 'sk-test-mock';
  dbHealthy.mockResolvedValue(true);
  dbExecute.mockResolvedValue(queryResult([chunkRow()]));
  dbAclaraciones.mockResolvedValue(queryResult([]));
  llmAnswers('Respuesta por defecto.');
});

afterAll(() => {
  if (prevKey === undefined) delete process.env.DEEPSEEK_API_KEY;
  else process.env.DEEPSEEK_API_KEY = prevKey;
});

// ─── Prompt ───────────────────────────────────────────────────────────────

describe('Oráculo — armado del prompt', () => {
  it('manda el system prompt de Dobleuno y los chunks numerados', async () => {
    dbExecute.mockResolvedValue(
      queryResult([
        chunkRow(),
        chunkRow({
          id: 'chunk-rule-killing-blow',
          source: 'rule',
          ref: 'rule-killing-blow',
          title: 'Killing Blow',
          faction: null,
        }),
      ]),
    );
    llmAnswers('Listo. [cita:1]');

    await ask({ question: '¿Cuándo aplica Killing Blow?' });

    expect(createCompletion).toHaveBeenCalledTimes(1);
    const body = createCompletion.mock.calls[0]?.[0] as {
      model: string;
      temperature: number;
      max_tokens: number;
      messages: Array<{ role: string; content: string }>;
    };
    // El modelo sale de DEEPSEEK_MODEL, y el .env del autor puede pisarlo. Se
    // afirma contra el default del código, no contra el ambiente: si no, el
    // test verde depende de la máquina donde corre.
    expect(body.model).toBe(process.env.DEEPSEEK_MODEL ?? DEEPSEEK_DEFAULT_MODEL);
    expect(body.temperature).toBe(0.3);
    // 8000, no 600: los modelos de razonamiento de DeepSeek descuentan los
    // tokens de pensar del mismo presupuesto, y en una consulta de reglas eso
    // son 850-1200 antes de escribir una palabra de la respuesta. Medido
    // contra la API: con 600, `content` vuelve vacío. Con 2000 pasaba
    // lo mismo en una duda que cruza varias reglas, y con 4000 se cortaba.
    expect(body.max_tokens).toBe(8000);
    expect(body.messages[0]?.role).toBe('system');
    expect(body.messages[0]?.content).toBe(DOBLEUNO_SYSTEM_PROMPT);
    expect(body.messages[1]?.content).toContain('[1] Fuente: unit');
    expect(body.messages[1]?.content).toContain('[2] Fuente: rule');
    expect(body.messages[1]?.content).toContain('¿Cuándo aplica Killing Blow?');
  });
});

// ─── Citas ────────────────────────────────────────────────────────────────

describe('Oráculo — validación de citas', () => {
  it('mapea [cita:N] al chunk que corresponde', async () => {
    dbExecute.mockResolvedValue(
      queryResult([
        chunkRow(),
        chunkRow({
          source: 'rule',
          ref: 'rule-killing-blow',
          title: 'Killing Blow',
          text: 'En un 6 natural para herir, la wound se convierte en casualty.',
        }),
      ]),
    );
    llmAnswers('Killing Blow convierte la wound en casualty [cita:2].');

    const res = await ask({ question: '¿Cuándo aplica Killing Blow?' });

    expect(res.chunksUsed).toBe(2);
    expect(res.citations).toHaveLength(1);
    expect(res.citations[0]).toMatchObject({
      ref: 'rule-killing-blow',
      title: 'Killing Blow',
      source: 'rule',
    });
  });

  it('descarta citas fuera de rango en vez de inventar la fuente', async () => {
    dbExecute.mockResolvedValue(queryResult([chunkRow(), chunkRow({ ref: 'otro' })]));
    llmAnswers('Me mandé una cita que no existe [cita:7].');

    const res = await ask({ question: '¿Qué pasa con las citas inventadas?' });

    expect(res.citations).toEqual([]);
    expect(res.answer).toContain('[cita:7]');
  });

  it('reconoce las citas sin corchetes o juntas en uno', async () => {
    dbExecute.mockResolvedValue(queryResult([chunkRow(), chunkRow({ ref: 'otro' })]));
    llmAnswers('*cita:1 — cita:2* y [cita:1, cita:2]');

    const res = await ask({ question: '¿Y si el modelo se olvida los corchetes?' });

    expect(res.citations.map((c) => c.n)).toEqual([1, 2]);
    expect(res.answer).toBe('*[cita:1] — [cita:2]* y [cita:1], [cita:2]');
  });

  it('no muestra una respuesta cortada a la mitad', async () => {
    createCompletion.mockResolvedValue({
      choices: [{ finish_reason: 'length', message: { content: 'Sí, salvo que' } }],
    });
    await expect(ask({ question: '¿Y si se corta?' })).rejects.toThrow(/se cortó/);
  });

  it('suma las reglas enlazadas, hasta dos enlaces de distancia', async () => {
    const { seleccionarReglas } = await import('../lib/selector-reglas.js');
    vi.mocked(seleccionarReglas).mockResolvedValueOnce(['chunk-rule-montado']);
    const regla = (slug: string) =>
      chunkRow({ id: `chunk-rule-${slug}`, source: 'rule', ref: `rule-${slug}`, title: slug });
    dbExecute
      .mockResolvedValueOnce(queryResult([])) // léxico
      .mockResolvedValueOnce(queryResult([regla('montado')]))
      .mockResolvedValueOnce(queryResult([{ slug: 'montado', links: ['behemot'] }]))
      .mockResolvedValueOnce(queryResult([{ slug: 'behemot', links: ['pesado', 'montado'] }]))
      .mockResolvedValueOnce(queryResult([regla('behemot'), regla('pesado')]));
    llmAnswers('No puede [cita:3].');

    const res = await ask({ question: '¿Mi general en dragón se une a la infantería?' });

    expect(res.chunksUsed).toBe(3);
    expect(res.citations[0]?.ref).toBe('rule-pesado');
  });

  it('suma las aclaraciones oficiales al final y las deja citar', async () => {
    dbAclaraciones.mockResolvedValue(
      queryResult([chunkRow({ id: 'chunk-faq-a', source: 'faq', ref: 'faq-a', title: '¿Y los hechizos?' })]),
    );
    llmAnswers('No, es oficial [cita:2].');

    const res = await ask({ question: '¿Golpe Letal vale para hechizos?' });

    expect(res.chunksUsed).toBe(2);
    expect(res.citations[0]).toMatchObject({ ref: 'faq-a', source: 'faq' });
  });

  it('si fallan las aclaraciones, contesta igual', async () => {
    dbAclaraciones.mockRejectedValue(new Error('relation "rulings" does not exist'));
    expect((await ask({ question: '¿Golpe Letal?' })).chunksUsed).toBe(1);
  });

  it('deduplica la misma cita repetida', async () => {
    llmAnswers('Primero [cita:1], y de nuevo [cita:1].');

    const res = await ask({ question: '¿Cuántas citas quedan?' });

    expect(res.citations).toHaveLength(1);
  });

  it('manda el texto entero de la cita', async () => {
    dbExecute.mockResolvedValue(queryResult([chunkRow({ text: 'x'.repeat(500) })]));
    llmAnswers('Largo [cita:1].');

    const res = await ask({ question: '¿Se corta el texto de la cita?' });

    expect(res.citations[0]?.text).toHaveLength(500);
  });

  it('numera lo que la línea de la fuente nombra sin citar', async () => {
    dbExecute.mockResolvedValue(
      queryResult([
        chunkRow({ id: 'a', ref: 'rule-a', title: 'Golpe Letal' }),
        chunkRow({ id: 'b', ref: 'rule-b', title: 'Infantería' }),
      ]),
    );
    llmAnswers('No, Golpe Letal no sirve.\n\n*Fuente: Reglamento TOW · Golpe Letal · Infantería [cita:2]*');

    const res = await ask({ question: '¿Y contra un monstruo?' });

    expect(res.answer).toContain('No, Golpe Letal no sirve.');
    expect(res.answer).toContain('Golpe Letal [cita:1] · Infantería [cita:2]*');
    expect(res.citations.map((c) => c.ref)).toEqual(['rule-a', 'rule-b']);
  });

  it('al seguir una consulta, busca y responde con lo anterior', async () => {
    await ask({
      question: '¿Y si va montado?',
      history: [{ question: '¿Mi general huye?', answer: 'No huye [cita:3].', refs: ['rule-fear'] }],
    });

    const prompt = (createCompletion.mock.calls[0]?.[0] as { messages: Array<{ content: string }> })
      .messages[1]?.content;
    expect(prompt).toContain('Pregunta: ¿Mi general huye?\nRespuesta: No huye.');
    const consultas = dbExecute.mock.calls.map((c) => JSON.stringify((c[0] as { queryChunks: unknown }).queryChunks));
    expect(consultas[0]).toContain('¿Mi general huye?');
    expect(consultas.some((c) => c.includes('chunk-rule-fear'))).toBe(true);
  });
});

// ─── Caminos que no llegan al LLM ─────────────────────────────────────────

describe('Oráculo — cuando no hay contexto', () => {
  it('sin chunks responde honesto y no llama al LLM', async () => {
    dbExecute.mockResolvedValue(queryResult([]));

    const res = await ask({ question: '¿Algo que no está en la KB?' });

    expect(res.answer).toContain('No tengo información suficiente');
    expect(res.citations).toEqual([]);
    expect(res.chunksUsed).toBe(0);
    expect(res.fallback).toBe('none');
    expect(createCompletion).not.toHaveBeenCalled();
  });

  it('con la DB caída no consulta ni llama al LLM', async () => {
    dbHealthy.mockResolvedValue(false);

    const res = await ask({ question: '¿Y si se cayó Postgres?' });

    expect(res.chunksUsed).toBe(0);
    expect(dbExecute).not.toHaveBeenCalled();
    expect(createCompletion).not.toHaveBeenCalled();
  });

  it('si falla la query del retrieval no hay segundo intento', async () => {
    // Antes existía un fallback a ILIKE sobre el texto del chunk, y se borró
    // con este criterio: mejor no responder que responder con contexto traído
    // por un match textual arbitrario. El criterio sigue en pie.
    //
    // Lo que hay ahora NO es ese fallback: es búsqueda full-text indexada y
    // rankeada (`ts_rank_cd`, título con peso 'A'), y es el camino principal,
    // no un plan B. Entró porque el camino que reemplaza medía recall@5 = 0/15
    // — ver src/eval-retrieval.ts. Y cuando no encuentra nada devuelve nada,
    // que es exactamente lo que aquella decisión protegía.
    dbExecute.mockRejectedValue(new Error('type "vector" does not exist'));

    const res = await ask({ question: '¿Y si la query del retrieval revienta?' });

    expect(dbExecute).toHaveBeenCalledTimes(1);
    expect(res.answer).toContain('No tengo información suficiente');
    expect(res.fallback).toBe('none');
    expect(createCompletion).not.toHaveBeenCalled();
  });
});

describe('Oráculo — origen del contexto', () => {
  it('reporta el camino que de verdad trajo los chunks', async () => {
    // Este test decía 'pgvector' y pasaba aunque el retrieval fuera léxico:
    // el campo estaba hardcodeado en el return de `ask()`, así que afirmaba
    // pgvector pasara lo que pasara. Ahora sale de `retrieveChunks`, que es
    // el único que sabe qué camino corrió.
    llmAnswers('Con contexto. [cita:1]');

    const res = await ask({ question: '¿De dónde salió el contexto?' });

    expect(res.fallback).toBe('lexico');
    expect(res.provider).toBe('deterministic');
    expect(dbExecute).toHaveBeenCalledTimes(1);
  });
});

// ─── Errores del LLM ──────────────────────────────────────────────────────

describe('Oráculo — errores del LLM', () => {
  it('propaga el fallo del LLM para que la ruta devuelva 500', async () => {
    createCompletion.mockRejectedValue(
      new Error('401 Authentication Fails, Your api key: ****mock is invalid'),
    );

    await expect(ask({ question: '¿Qué pasa si la key es inválida?' })).rejects.toThrow(
      /LLM call failed/,
    );
  });

  it('una respuesta vacía del LLM falla en vez de devolver una respuesta en blanco', async () => {
    llmAnswers(null);

    // Este test afirmaba lo contrario: que `answer` quedara en ''. Eso era
    // codificar un fallo silencioso — el usuario recibía HTTP 200 con una
    // respuesta vacía y cero citas, indistinguible de "el oráculo no sabe".
    //
    // Pasa de verdad: con un modelo de razonamiento y el presupuesto viejo de
    // 600 tokens, el razonamiento se comía todo y `content` llegaba vacío con
    // finish_reason "length". Ahora se propaga y la ruta devuelve 500.
    await expect(ask({ question: '¿Y si el LLM no devuelve nada?' })).rejects.toThrow(
      /respuesta vacía/,
    );
  });
});

describe('Oráculo — de dónde salen los chunks', () => {
  /** El SQL que se le mandó a Postgres en la llamada n. */
  function sqlDeLaLlamada(n: number): string {
    const arg = dbExecute.mock.calls[n]?.[0] as { queryChunks?: unknown[] } | undefined;
    return JSON.stringify(arg?.queryChunks ?? arg ?? '');
  }

  it('busca por texto, no por vector, con el provider determinístico', async () => {
    // El provider `deterministic` hashea cada palabra a uno de 384 buckets: no
    // es un embedding, es ruido estable. Medido con src/eval-retrieval.ts
    // sobre 15 preguntas reales, la búsqueda por vector daba recall@5 = 0/15
    // — ni siquiera escribiendo el nombre exacto de la regla.
    //
    // Y nada fallaba: 200, citas válidas a los chunks equivocados, y una
    // respuesta cortés diciendo que no había información suficiente. Los 180
    // tests de este repo pasaban con el oráculo devolviendo cualquier cosa.
    //
    // Si alguien saca `providerSemantico`, esto vuelve al ruido en silencio.
    dbExecute.mockResolvedValue(queryResult([chunkRow()]));
    await ask({ question: '¿cómo funciona Killing Blow?' });

    const sql = sqlDeLaLlamada(0);
    expect(sql).toContain('ts_rank_cd');
    expect(sql).not.toContain('embedding_vec <=>');
  });

  it('no cae al vector cuando lo léxico no encuentra nada', async () => {
    // Devolver ruido es peor que devolver nada: con 0 chunks `ask()` admite
    // que no sabe, y con 5 chunks irrelevantes contesta convencido.
    dbExecute.mockResolvedValue(queryResult([]));
    const salida = await ask({ question: 'algo que no existe en el corpus' });

    expect(dbExecute).toHaveBeenCalledTimes(1);
    expect(salida.chunksUsed).toBe(0);
    expect(salida.fallback).toBe('none');
  });

  it('le pasa la pregunta al retrieval, no sólo el vector', async () => {
    // La búsqueda léxica necesita el texto. Si `ask()` deja de pasarlo, el
    // retrieval se queda sin su única señal buena y devuelve vacío siempre.
    dbExecute.mockResolvedValue(queryResult([chunkRow()]));
    await ask({ question: 'Stubborn' });
    expect(sqlDeLaLlamada(0)).toContain('Stubborn');
  });
});

describe('Oráculo — reglas elegidas por el jugador', () => {
  const regla = (slug: string, title: string) =>
    chunkRow({ id: `chunk-rule-${slug}`, source: 'rule', ref: `rule-${slug}`, title, text: `Texto de ${title}.`, faction: null });

  function consultas(): string[] {
    return dbExecute.mock.calls.map((c) =>
      JSON.stringify((c[0] as { queryChunks?: unknown[] }).queryChunks ?? ''),
    );
  }

  beforeEach(() => {
    dbExecute.mockImplementation((consulta: { queryChunks?: unknown[] }) => {
      const texto = JSON.stringify(consulta.queryChunks ?? '');
      if (texto.includes('FROM special_rules')) {
        return Promise.resolve(queryResult([{ links: ['close-order-formation'] }]));
      }
      if (texto.includes('ts_rank_cd')) {
        // Una coincidencia de palabras sueltas, que no se nombró.
        return Promise.resolve(queryResult([chunkRow({ nombrado: 0 })]));
      }
      return Promise.resolve(
        queryResult([
          regla('fear', 'Fear'),
          regla('close-order', 'Close Order'),
          regla('close-order-formation', 'Close Order Formation'),
        ]),
      );
    });
    createCompletion.mockResolvedValue({ choices: [{ message: { content: 'Se suman. [cita:1]' } }] });
  });

  it('van primero, en el orden elegido, con la que las desarrolla y sin ruido', async () => {
    const salida = await ask({ question: '¿cómo se combinan?', rules: ['close-order', 'fear'], lang: 'en' });

    const cuerpo = createCompletion.mock.calls.at(-1)?.[0] as { messages: Array<{ content: string }> };
    const prompt = cuerpo.messages[1]?.content ?? '';
    expect(prompt).toMatch(/\[1\][^\n]*Close Order\n[\s\S]*\[2\][^\n]*Fear\n[\s\S]*\[3\][^\n]*Close Order Formation/);
    expect(prompt).toContain('eligió estas reglas para la consulta: [1] Close Order, [2] Fear.');
    expect(prompt).not.toContain('Greatswords');
    expect(salida.fallback).toBe('elegidas');
    expect(salida.citations[0]?.ref).toBe('rule-close-order');
    expect(consultas().some((c) => c.includes('FROM special_rules'))).toBe(true);
  });

  it('sin reglas elegidas no las busca ni las nombra', async () => {
    await ask({ question: '¿cómo se combinan?' });
    expect(consultas().some((c) => c.includes('FROM special_rules'))).toBe(false);
  });
});

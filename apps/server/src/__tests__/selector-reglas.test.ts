/**
 * Tests del selector de reglas y de cómo se mezcla con la búsqueda léxica.
 *
 * Se mockean los dos bordes: `openai` y `db.execute`. Lo que importa cuidar acá
 * es que el selector no pueda empeorar el oráculo: ni inventar fuentes, ni
 * tirarlo abajo si el LLM falla, ni dejar sin lugar a un item o una unidad.
 */
import { beforeEach, afterAll, describe, expect, it, vi } from 'vitest';

import type * as dbClient from '../db/client.js';

const { createCompletion, dbExecute } = vi.hoisted(() => ({
  createCompletion: vi.fn(),
  dbExecute: vi.fn(),
}));

vi.mock('openai', () => ({
  default: class MockOpenAI {
    chat = { completions: { create: createCompletion } };
  },
}));

vi.mock('../db/client.js', async (original) => ({
  ...(await original<typeof dbClient>()),
  db: { execute: dbExecute },
  isDbHealthy: vi.fn().mockResolvedValue(true),
  pool: { query: vi.fn() },
}));

const { seleccionarReglas, resetSelector, leerNombres } = await import(
  '../lib/selector-reglas.js'
);
const { retrieveChunks, LIMITE_CONTEXTO } = await import('../lib/rag.js');
const { resetLLMClient } = await import('../lib/llm-helper.js');

const fila = (id: string, title: string): Record<string, unknown> => ({
  id,
  source: 'rule',
  ref: id,
  title,
  text: title,
  faction: null,
  embedding: '[]',
  created_at: new Date(),
});

const REGLAS = ['Fear', 'Terror', 'Fire & Flee', 'Frenzy', 'Stubborn', 'Veteran'].map((t) =>
  fila(`chunk-rule-${t.toLowerCase().replace(/[^a-z]+/g, '-')}`, t),
);
const LEXICOS = Array.from({ length: 8 }, (_, i) => fila(`chunk-item-${i}`, `Item ${i}`));

let lexicos: Array<Record<string, unknown>>;

function elige(...nombres: string[]): void {
  createCompletion.mockResolvedValue({
    choices: [{ message: { content: JSON.stringify({ reglas: nombres }) } }],
  });
}

const prevKey = process.env.DEEPSEEK_API_KEY;

beforeEach(() => {
  vi.clearAllMocks();
  resetSelector();
  resetLLMClient();
  process.env.DEEPSEEK_API_KEY = 'sk-test-mock';
  lexicos = LEXICOS;
  dbExecute.mockImplementation((consulta: unknown) => {
    const texto = JSON.stringify(consulta);
    if (texto.includes('ts_rank_cd')) return Promise.resolve({ rows: lexicos });
    if (texto.includes("source = 'rule'")) return Promise.resolve({ rows: REGLAS });
    // Por id: en orden inverso, porque un IN (...) no garantiza ninguno.
    return Promise.resolve({
      rows: REGLAS.filter((r) => texto.includes(`"${String(r.id)}"`)).reverse(),
    });
  });
});

afterAll(() => {
  if (prevKey === undefined) delete process.env.DEEPSEEK_API_KEY;
  else process.env.DEEPSEEK_API_KEY = prevKey;
});

const recuperar = (limit = LIMITE_CONTEXTO) =>
  retrieveChunks({
    questionVec: [],
    pregunta: 'el bicho me asusta',
    limit,
    expectedDims: 384,
    seleccionar: true,
  });

describe('seleccionarReglas', () => {
  it('devuelve ids en el orden del LLM, tolera formato y descarta lo inventado', async () => {
    elige('Terror', 'Regla Que No Existe', 'fire and flee', 'FIRE & FLEE', 'Terror', 'Fear');
    expect(await seleccionarReglas('x')).toEqual([
      'chunk-rule-terror',
      'chunk-rule-fire-flee',
      'chunk-rule-fear',
    ]);
  });

  it('manda la lista de nombres, pide JSON y apaga el razonamiento', async () => {
    elige('Fear');
    await seleccionarReglas('el bicho me asusta');
    const [body, opciones] = createCompletion.mock.calls[0] as [
      Record<string, unknown> & { messages: Array<{ content: string }> },
      Record<string, unknown>,
    ];
    expect(body.messages[0]?.content).toContain('Fire & Flee');
    expect(body.messages[1]?.content).toBe('el bicho me asusta');
    expect(body.response_format).toEqual({ type: 'json_object' });
    expect(body.thinking).toEqual({ type: 'disabled' });
    expect(opciones).toEqual({ timeout: 8000, maxRetries: 0 });
  });

  it('sin key no llama a nadie', async () => {
    delete process.env.DEEPSEEK_API_KEY;
    expect(await seleccionarReglas('x')).toEqual([]);
    expect(createCompletion).not.toHaveBeenCalled();
  });

  it.each(['no es json', 'null', '{"reglas":"Fear"}', '{}', '{"reglas":[1,null]}'])(
    'una respuesta con otra forma es una lista vacía: %s',
    (respuesta) => {
      expect(leerNombres(respuesta)).toEqual([]);
    },
  );
});

describe('retrieveChunks con selección', () => {
  it('pone primero lo elegido, en orden, y completa con lo léxico', async () => {
    elige('Terror', 'Fear');
    const { chunks, via } = await recuperar();
    expect(via).toBe('seleccion');
    expect(chunks).toHaveLength(LIMITE_CONTEXTO);
    expect(chunks.slice(0, 3).map((c) => c.id)).toEqual([
      'chunk-rule-terror',
      'chunk-rule-fear',
      'chunk-item-0',
    ]);
  });

  it('le reserva lugar a lo léxico aunque el LLM llene su cupo', async () => {
    elige('Fear', 'Terror', 'Fire & Flee', 'Frenzy', 'Stubborn', 'Veteran');
    for (const limite of [LIMITE_CONTEXTO, 5, 3]) {
      const { chunks } = await recuperar(limite);
      expect(chunks).toHaveLength(limite);
      expect(chunks.some((c) => c.id.startsWith('chunk-item'))).toBe(true);
    }
  });

  it('lo que la pregunta nombra va antes que lo que eligió el LLM', async () => {
    lexicos = LEXICOS.map((f, i) => ({ ...f, nombrado: i === 0 ? 10 : 0 }));
    elige('Fear', 'Terror');
    const { chunks } = await recuperar();
    expect(chunks.slice(0, 4).map((c) => c.id)).toEqual([
      'chunk-item-0',
      'chunk-rule-fear',
      'chunk-rule-terror',
      'chunk-item-1',
    ]);
  });

  it('no repite un chunk que vino por los dos caminos', async () => {
    lexicos = REGLAS.slice(0, 2);
    elige('Fear');
    const { chunks } = await recuperar();
    expect(chunks.map((c) => c.id)).toEqual(['chunk-rule-fear', 'chunk-rule-terror']);
  });

  it('si el LLM falla, responde con lo léxico y lo dice', async () => {
    createCompletion.mockRejectedValue(new Error('timeout'));
    const { chunks, via } = await recuperar();
    expect(via).toBe('lexico');
    expect(chunks[0]?.id).toBe('chunk-item-0');
  });
});

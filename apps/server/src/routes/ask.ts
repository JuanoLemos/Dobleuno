/**
 * Server: endpoint /api/ask — Rules oracle RAG.
 * Ola 5.
 *
 * POST /api/ask
 * Body: { question: string, faction?: 'empire-of-man'|…, limit?: number, lang?: 'es'|'en',
 *         rules?: string[],    // slugs de las reglas que eligió el jugador
 *         history?: TurnoPrevio[] }  // las preguntas anteriores de la misma consulta
 * Respuesta: { answer: string, citations: Citation[], chunksUsed, provider, fallback }
 */
import { Router } from 'express';
import {
  ejercitoDe,
  LARGO_DE_PREGUNTA,
  MAX_REGLAS_CONSULTA,
  MAX_TURNOS_PREVIOS,
} from '@dobleuno/shared';
import { z } from 'zod';
import { ask, type AskInput } from '../lib/rag.js';
import { log } from '../lib/logger.js';
import { IdiomaSchema } from '../lib/texto.js';

export const askRouter: Router = Router();

const AskSchema = z.object({
  question: z.string().min(3).max(LARGO_DE_PREGUNTA),
  faction: z.string().regex(/^[a-z][a-z-]{1,59}$/).transform(ejercitoDe).optional(),
  limit: z.number().int().min(1).max(10).optional(),
  lang: IdiomaSchema,
  rules: z
    .array(z.string().regex(/^[a-z0-9][a-z0-9-]{0,119}$/))
    .max(MAX_REGLAS_CONSULTA)
    .optional(),
  history: z
    .array(
      z.object({
        question: z.string().max(LARGO_DE_PREGUNTA),
        answer: z.string().max(12_000),
        refs: z.array(z.string().max(160)).max(30),
      }),
    )
    .max(MAX_TURNOS_PREVIOS)
    .optional(),
});

/**
 * Presupuesto de la request, por encima del timeout del cliente de DeepSeek.
 *
 * El cliente ya corta a los 45s con 2 reintentos, así que esto es la red de
 * contención: cubre el caso en que el que se cuelga es otro tramo (retrieval,
 * embeddings) y evita que la conexión del usuario quede abierta sin respuesta.
 * Es lo que pasó al verificar el oráculo en la Ola 11: el proveedor aceptaba y
 * no generaba, y del lado del usuario eso se veía como una página que gira.
 */
const PRESUPUESTO_MS = 100_000;

class TiempoAgotado extends Error {}

function presupuesto(): Promise<never> {
  return new Promise((_, rechazar) =>
    setTimeout(() => rechazar(new TiempoAgotado()), PRESUPUESTO_MS).unref(),
  );
}

askRouter.post('/', async (req, res) => {
  const parsed = AskSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Bad request', details: parsed.error.flatten() });
    return;
  }

  try {
    const input: AskInput = parsed.data;
    const result = await Promise.race([ask(input), presupuesto()]);
    res.json(result);
  } catch (err) {
    if (err instanceof TiempoAgotado) {
      log.warn('Ask excedió el presupuesto', { ms: PRESUPUESTO_MS });
      res.status(504).json({
        error: 'El oráculo tardó demasiado',
        detail:
          'El proveedor no respondió a tiempo. No es un problema de tu pregunta: probá de nuevo en un rato.',
      });
      return;
    }
    log.error('Ask pipeline failed', { error: (err as Error).message });
    // DeepSeek contesta 402 cuando la cuenta no tiene saldo. Reintentar no sirve.
    if (/\b402\b/.test((err as Error).message)) {
      res.status(503).json({ error: 'Oracle has no credit' });
      return;
    }
    res.status(500).json({ error: 'Failed to process question', detail: (err as Error).message });
  }
});
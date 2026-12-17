/**
 * Cliente: API para el oracle RAG /api/ask.
 * Ola 5.
 */
import { api } from './api.js';
import { lang } from './idioma.js';
import type { Citation, TurnoPrevio } from '@dobleuno/shared';

export interface AskResponse {
  answer: string;
  citations: Citation[];
  chunksUsed: number;
  provider: string;
  fallback: 'elegidas' | 'seleccion' | 'lexico' | 'pgvector' | 'none';
}

export const askApi = {
  async question(input: {
    question: string;
    faction?: string;
    limit?: number;
    /** Slugs de las reglas elegidas. */
    rules?: string[];
    /** Lo ya preguntado en esta consulta. */
    history?: TurnoPrevio[];
  }): Promise<AskResponse> {
    return api('/api/ask', { method: 'POST', body: { ...input, lang: lang() } });
  },
};
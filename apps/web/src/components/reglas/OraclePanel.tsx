/**
 * Cliente: OraclePanel — muestra pregunta + respuesta + citas.
 * Es el componente "inteligente" que une AskBox + resultado + CitationList.
 * Ola 5.
 */
import { useState } from 'react';
import { AskBox } from './AskBox.js';
import { CitationList } from './CitationList.js';
import { TextoDeRespuesta } from './TextoDeRespuesta.js';
import { Card } from '../ui/Card.js';
import type { AskResponse } from '../../lib/ask-api.js';
import { tx } from '../../lib/idioma.js';

interface OraclePanelProps {
  faction?: string;
}

export function OraclePanel({ faction }: OraclePanelProps) {
  const [result, setResult] = useState<AskResponse | null>(null);
  const [lastQuestion, setLastQuestion] = useState<string>('');

  return (
    <div className="space-y-3">
      <AskBox
        faction={faction}
        placeholder={tx('Ej: ¿cuándo se aplica Golpe Letal?', 'E.g. when does Killing Blow apply?')}
        onResult={(res, q) => {
          setResult(res);
          setLastQuestion(q);
        }}
      />

      {result && (
        <Card>
          {lastQuestion && (
            <p className="mb-2 text-xs uppercase tracking-wide text-parchment-300">
              {tx('Pregunta:', 'Question:')} <span className="text-parchment-50">{lastQuestion}</span>
            </p>
          )}
          <p className="whitespace-pre-wrap text-sm text-parchment-50">
            <TextoDeRespuesta texto={result.answer} citas={result.citations} />
          </p>
          <p className="mt-2 text-[10px] uppercase tracking-wide text-parchment-300/60">
            {result.chunksUsed}{' '}
            {result.chunksUsed === 1
              ? tx('ficha consultada', 'entry consulted')
              : tx('fichas consultadas', 'entries consulted')}
          </p>
          {/*
            Si el LLM no pudo elegir las reglas, la búsqueda es por palabras: sólo
            encuentra lo que la pregunta nombra. Conviene que el usuario lo sepa,
            en vez de concluir que la regla no está en el Codex.
          */}
          {result.provider === 'deterministic' && !['seleccion', 'elegidas'].includes(result.fallback) && (
            <p className="mt-2 rounded-lg border border-bronze-500/30 bg-bronze-500/5 p-2 text-[11px] text-bronze-200">
              {tx('Esta vez el oráculo buscó sólo por palabras, así que puede no encontrar la regla aunque esté en el Codex. Probá nombrándola, o buscala a mano en Reglas.', 'This time the oracle only searched by words, so it may miss the rule even if it is in the Codex. Try naming it, or look it up in Rules.')}
            </p>
          )}
        </Card>
      )}

      {result && result.citations.length > 0 && <CitationList citations={result.citations} />}
    </div>
  );
}
/**
 * Cliente: OraclePanel — muestra pregunta + respuesta + citas.
 * Es el componente "inteligente" que une AskBox + resultado + CitationList.
 * Ola 5.
 */
import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { AskBox } from './AskBox.js';
import { CitationList } from './CitationList.js';
import { Card } from '../ui/Card.js';
import type { AskResponse } from '../../lib/ask-api.js';

interface OraclePanelProps {
  faction?: 'empire' | 'bretonnia';
}

export function OraclePanel({ faction }: OraclePanelProps) {
  const [result, setResult] = useState<AskResponse | null>(null);
  const [lastQuestion, setLastQuestion] = useState<string>('');

  return (
    <div className="space-y-3">
      <AskBox
        faction={faction}
        placeholder="Ej: ¿Cuándo aplica Killing Blow?"
        header={
          <div className="mb-2 flex items-center gap-2">
            <Sparkles size={14} className="text-bronze-400" />
            <h3 className="font-serif text-sm uppercase tracking-widest text-bronze-400">
              Oracle — Preguntá a las reglas
            </h3>
          </div>
        }
        onResult={(res, q) => {
          setResult(res);
          setLastQuestion(q);
        }}
      />

      {result && (
        <Card>
          {lastQuestion && (
            <p className="mb-2 text-xs uppercase tracking-wide text-parchment-300">
              Pregunta: <span className="text-parchment-50">{lastQuestion}</span>
            </p>
          )}
          <p className="whitespace-pre-wrap text-sm text-parchment-50">{result.answer}</p>
          <p className="mt-2 text-[10px] uppercase tracking-wide text-parchment-300/60">
            {result.chunksUsed} chunks · {result.provider} · {result.fallback}
          </p>
          {/*
            Si el LLM no pudo elegir las reglas, la búsqueda es por palabras: sólo
            encuentra lo que la pregunta nombra. Conviene que el usuario lo sepa,
            en vez de concluir que la regla no está en el Codex.
          */}
          {result.provider === 'deterministic' && result.fallback !== 'seleccion' && (
            <p className="mt-2 rounded-lg border border-bronze-500/30 bg-bronze-500/5 p-2 text-[11px] text-bronze-200">
              Esta vez el oráculo buscó sólo por palabras, así que puede no
              encontrar la regla aunque esté en el Codex. Probá nombrándola, o
              buscala a mano en Reglas.
            </p>
          )}
        </Card>
      )}

      {result && result.citations.length > 0 && <CitationList citations={result.citations} />}
    </div>
  );
}
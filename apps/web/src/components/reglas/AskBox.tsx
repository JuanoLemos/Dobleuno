/**
 * Cliente: AskBox — input + submit para el oracle RAG.
 * Ola 5.
 */
import { useRef, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { LARGO_DE_PREGUNTA, type TurnoPrevio } from '@dobleuno/shared';
import { Card } from '../ui/Card.js';
import { Button } from '../ui/Button.js';
import { askApi, type AskResponse } from '../../lib/ask-api.js';
import { mensajeDeError } from '../../lib/errores.js';
import { nombreVisible } from '../../lib/codex-api.js';
import { tx } from '../../lib/idioma.js';
import { useReglasGuardadas } from '../../lib/reglas-guardadas.js';
import { BolaDeCristal } from '../BolaDeCristal.js';
import { BotonDeVoz } from './BotonDeVoz.js';

interface AskBoxProps {
  faction?: string;
  placeholder?: string;
  /** Lo ya preguntado, si se está siguiendo una consulta. */
  previas?: TurnoPrevio[];
  onResult?: (result: AskResponse, question: string) => void;
}

/** Pedidos para no tener que escribir en el celular. */
function pedidos(cuantas: number): string[] {
  return cuantas === 1
    ? [
        tx('Explicámela con un ejemplo', 'Explain it with an example'),
        tx('¿Cuándo no se aplica?', 'When does it not apply?'),
      ]
    : [
        tx('¿Cómo se combinan?', 'How do they work together?'),
        tx('¿Cuál se resuelve primero?', 'Which one is resolved first?'),
      ];
}

export function AskBox({ faction, placeholder, previas = [], onResult }: AskBoxProps) {
  const { consulta, alternarConsulta } = useReglasGuardadas();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Lo que ya estaba escrito al empezar a dictar: lo dicho se suma después.
  const antesDeDictar = useRef<string | null>(null);

  function oir(texto: string): void {
    const base = antesDeDictar.current ?? '';
    setQuestion(`${base}${base ? ' ' : ''}${texto}`.slice(0, LARGO_DE_PREGUNTA));
  }

  async function submit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    const q = question.trim();
    if (!q || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await askApi.question({
        question: q,
        faction,
        ...(consulta.length > 0 ? { rules: consulta.map((r) => r.slug) } : {}),
        ...(previas.length > 0 ? { history: previas } : {}),
      });
      setQuestion('');
      onResult?.(res, q);
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <form onSubmit={submit} className="space-y-2">
        {consulta.length > 0 && (
          <div>
            <p className="text-sm text-parchment-300">
              {tx('La pregunta es sobre:', 'The question is about:')}
            </p>
            <ul className="flex flex-wrap gap-x-2">
              {consulta.map((r) => (
                <li key={r.slug}>
                  <button
                    type="button"
                    className="flex min-h-11 items-center gap-1.5 text-left text-sm text-parchment-50"
                    onClick={() => alternarConsulta(r)}
                    aria-label={tx(`Sacar ${nombreVisible(r)}`, `Remove ${nombreVisible(r)}`)}
                  >
                    <span className="flex items-center gap-1.5 rounded border border-forge-3 px-2 py-1">
                      {nombreVisible(r)}
                      <X size={14} aria-hidden />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          maxLength={LARGO_DE_PREGUNTA}
          placeholder={
            previas.length > 0
              ? tx('Agregá un dato o repreguntá…', 'Add a detail or ask a follow-up…')
              : consulta.length > 0
              ? tx('¿Qué querés saber?', 'What do you want to know?')
              : (placeholder ?? tx('Preguntá algo sobre las reglas…', 'Ask something about the rules…'))
          }
          rows={2}
          className="w-full rounded-xl border border-forge-3 bg-forge-1 px-3 py-2 text-sm text-parchment-50 placeholder:text-parchment-300/50 focus:border-bronze-400 focus:outline-none"
          aria-label={tx('Pregunta al oráculo', 'Question for the oracle')}
        />
        {consulta.length > 0 && (
          <div className="flex flex-wrap gap-x-4">
            {pedidos(consulta.length).map((p) => (
              <button
                key={p}
                type="button"
                className="min-h-11 text-sm text-bronze-400 underline underline-offset-4"
                onClick={() => setQuestion(p)}
              >
                {p}
              </button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="basis-full text-[10px] text-parchment-300/70">
            {tx('Las respuestas citan las fichas del Codex.', 'Answers cite the Codex entries.')}
          </p>
          <span className="ml-auto flex flex-wrap items-center justify-end gap-1">
          <BotonDeVoz
            alOir={oir}
            alEmpezar={() => (antesDeDictar.current = question.trim())}
            desactivado={loading}
          />
          <Button
            type="submit"
            size="sm"
            variant="primary"
            disabled={!question.trim() || loading}
            loading={loading}
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <BolaDeCristal size={18} />}
            {tx('Preguntar', 'Ask')}
          </Button>
          </span>
        </div>
        {error && <p className="text-xs text-blood-400">Error: {error}</p>}
      </form>
    </Card>
  );
}
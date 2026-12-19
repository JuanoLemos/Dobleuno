/**
 * /debug — el registro del oráculo: cada pregunta con sus pasos, tiempos y
 * tokens. Funciona igual en la PC (npm run dev:local) y en el teléfono.
 */
import { useState } from 'react';

import { CodexLayout } from '../components/codex/CodexLayout.js';
import { InterruptoresDebug } from '../components/debug/InterruptoresDebug.js';
import { LineaDeTiempo } from '../components/debug/LineaDeTiempo.js';
import { agrupar, comoTexto, useDebug } from '../lib/debug.js';
import { tx } from '../lib/idioma.js';

export function Debug() {
  const { eventos, limpiar, activo } = useDebug();
  const [aviso, setAviso] = useState<string | null>(null);
  const consultas = agrupar(eventos);

  async function copiar(): Promise<void> {
    try {
      await navigator.clipboard.writeText(comoTexto(eventos));
      setAviso(tx('Registro copiado.', 'Log copied.'));
    } catch {
      setAviso(tx('No se pudo copiar.', 'Could not copy.'));
    }
  }

  return (
    <CodexLayout titulo="Debug" descripcion={tx('Registro del oráculo.', 'Oracle log.')}>
      <section className="codex-narrow py-6 md:py-12">
        <h1 className="mb-4 font-serif text-4xl leading-tight">Debug</h1>
        <InterruptoresDebug />

        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" className="codex-boton" data-principal disabled={eventos.length === 0} onClick={() => void copiar()}>
            {tx('Copiar registro', 'Copy log')}
          </button>
          <button
            type="button"
            className="codex-boton"
            data-peligro
            disabled={eventos.length === 0}
            onClick={() => {
              limpiar();
              setAviso(null);
            }}
          >
            {tx('Borrar registro', 'Clear log')}
          </button>
        </div>
        {aviso && (
          <p role="status" className="codex-accent mt-3 text-sm">
            {aviso}
          </p>
        )}

        {consultas.length === 0 ? (
          <p className="codex-muted mt-8">
            {activo
              ? tx('Todavía no hay nada: hacele una pregunta al oráculo.', 'Nothing yet: ask the oracle something.')
              : tx('Prendé el registro y hacele una pregunta al oráculo.', 'Turn the log on and ask the oracle something.')}
          </p>
        ) : (
          <div className="mt-8 space-y-3">
            {consultas.map((c, i) => (
              <details key={c.id} className="debug-consulta" open={i === 0} data-error={c.error || undefined}>
                <summary>
                  <span className="min-w-0 flex-1">{c.pregunta || c.id}</span>
                  <span className="debug-ms">{c.ms !== undefined ? `${(c.ms / 1000).toFixed(1)} s` : '…'}</span>
                </summary>
                <p className="codex-muted text-xs">{new Date(c.inicio).toLocaleString('es-AR')}</p>
                <LineaDeTiempo consulta={c} />
              </details>
            ))}
          </div>
        )}
      </section>
    </CodexLayout>
  );
}

/** Prender el modo debug y elegir si la respuesta razona. Va en Configuración y en /debug. */
import { useDebug } from '../../lib/debug.js';
import { tx } from '../../lib/idioma.js';

export function InterruptoresDebug() {
  const { activo, razonar, setActivo, setRazonar } = useDebug();
  return (
    <div className="flex flex-col gap-3">
      <label className="debug-interruptor">
        <input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} />
        <span>
          {tx('Registrar lo que hace el oráculo', 'Log what the oracle does')}
          <small className="codex-muted block">
            {tx('Tiempos, tokens y fichas de cada pregunta, y los errores de la app.', 'Times, tokens and entries of each question, and app errors.')}
          </small>
        </span>
      </label>
      <label className="debug-interruptor">
        <input type="checkbox" checked={razonar} onChange={(e) => setRazonar(e.target.checked)} />
        <span>
          {tx('Respuesta con razonamiento', 'Answer with reasoning')}
          <small className="codex-muted block">
            {tx('Más lento: en las pruebas, 6 s contra 3 s. Sirve para comparar.', 'Slower: 6 s vs 3 s in tests. Useful to compare.')}
          </small>
        </span>
      </label>
    </div>
  );
}

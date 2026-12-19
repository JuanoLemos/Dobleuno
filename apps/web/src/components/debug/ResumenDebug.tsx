/** Con el modo debug prendido, la línea de tiempo de la última pregunta, debajo de la respuesta. */
import { Link } from 'react-router-dom';

import { LineaDeTiempo } from './LineaDeTiempo.js';
import { agrupar, useDebug } from '../../lib/debug.js';
import { tx } from '../../lib/idioma.js';

export function ResumenDebug() {
  const { activo, eventos } = useDebug();
  if (!activo) return null;
  const ultima = agrupar(eventos).find((c) => c.id !== 'app');
  if (!ultima) return null;
  return (
    <details className="debug-consulta" data-error={ultima.error || undefined}>
      <summary>
        <span className="min-w-0 flex-1">{tx('Debug de la última pregunta', 'Debug of the last question')}</span>
        <span className="debug-ms">{ultima.ms !== undefined ? `${(ultima.ms / 1000).toFixed(1)} s` : '…'}</span>
      </summary>
      <LineaDeTiempo consulta={ultima} />
      <Link to="/debug" className="codex-accent text-sm underline">
        {tx('Ver todo el registro', 'See the whole log')}
      </Link>
    </details>
  );
}

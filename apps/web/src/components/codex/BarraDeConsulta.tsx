/** Las reglas elegidas hasta ahora, siempre a mano mientras se sigue buscando. */
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';

import { tx } from '../../lib/idioma.js';
import { useReglasGuardadas } from '../../lib/reglas-guardadas.js';

export function BarraDeConsulta() {
  const { consulta, vaciarConsulta } = useReglasGuardadas();
  const n = consulta.length;
  if (n === 0) return null;

  return (
    <div className="codex-barra-total codex-no-print" role="status">
      <span className="flex-1 text-sm">
        {n === 1 ? tx('1 regla elegida', '1 rule chosen') : tx(`${n} reglas elegidas`, `${n} rules chosen`)}
      </span>
      <button
        type="button"
        className="codex-boton"
        onClick={vaciarConsulta}
        aria-label={tx('Vaciar la consulta', 'Clear the chosen rules')}
      >
        <X size={18} aria-hidden />
      </button>
      <Link to="/oraculo" className="codex-boton" data-principal>
        {tx('Preguntar', 'Ask')}
      </Link>
    </div>
  );
}

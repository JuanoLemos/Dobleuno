/** La ruta de una ficha: sección, capítulo y nombre. */
import { Link } from 'react-router-dom';

import { tx } from '../../lib/idioma.js';

export interface Miga {
  label: string;
  to: string;
}

export function Migas({ ruta, actual }: { ruta: Miga[]; actual: string }) {
  return (
    <nav className="codex-migas codex-no-print" aria-label={tx('Dónde estás', 'Where you are')}>
      <ol>
        {ruta.map((m) => (
          <li key={m.to}>
            <Link to={m.to}>{m.label}</Link>
          </li>
        ))}
        <li aria-current="page">{actual}</li>
      </ol>
    </nav>
  );
}

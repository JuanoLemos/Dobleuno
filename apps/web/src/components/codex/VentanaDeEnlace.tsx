/**
 * Lo que abre una palabra enlazada: la regla, en una ventana sobre lo que se
 * está leyendo. Un solo nivel: adentro no hay enlaces, y al cerrar se vuelve
 * al mismo lugar. Si la palabra nombra a dos o más reglas, primero se elige.
 */
import { useState } from 'react';
import type { Destino } from '@dobleuno/shared/enlaces';

import { FichaEnVentana } from './FichaEnVentana.js';
import { Ventana } from './Ventana.js';
import { etiqueta } from '../../lib/etiquetas.js';
import { tx } from '../../lib/idioma.js';

export function VentanaDeEnlace({ destinos, onClose }: { destinos: Destino[]; onClose: () => void }) {
  const [elegido, setElegido] = useState<Destino | null>(destinos.length === 1 ? (destinos[0] ?? null) : null);
  if (elegido) return <FichaEnVentana ficha={{ tipo: 'regla', slug: elegido.slug, nombre: elegido.nombre }} onClose={onClose} />;
  return (
    <Ventana titulo={tx('¿Cuál de estas reglas?', 'Which of these rules?')} onClose={onClose}>
      <p className="codex-muted text-sm">
        {tx('Esa palabra nombra a más de una regla del reglamento.', 'That word names more than one rule in the rulebook.')}
      </p>
      <ul className="codex-indice mt-2">
        {destinos.map((d) => (
          <li key={d.slug}>
            <button type="button" onClick={() => setElegido(d)}>
              {d.nombre}
              {d.capitulo && <span className="codex-muted">{etiqueta(d.capitulo)}</span>}
            </button>
          </li>
        ))}
      </ul>
    </Ventana>
  );
}

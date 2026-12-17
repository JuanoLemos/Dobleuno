import type { Ejercito } from '../../lib/ejercitos.js';
import { tx } from '../../lib/idioma.js';

/** Aviso de una condición que no se pudo leer: la controla el jugador. */
export function ARevisar({ ejercito }: { ejercito: Ejercito }) {
  return (
    <p className="codex-limite">
      {tx(
        'Tiene una condición que la app no controla: miralá en la ',
        'It has a condition the app does not check: see the ',
      )}
      <a href={`/reglas/${ejercito.list.slug}`} target="_blank" rel="noopener">
        {tx('composición del ejército', 'army composition')}
      </a>
      .
    </p>
  );
}

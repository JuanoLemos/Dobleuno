/** Mostrar u ocultar la ambientación del reglamento, para leer sólo las reglas. */
import { Feather } from 'lucide-react';

import { useAmbientacion } from '../../lib/ambientacion.js';
import { tx } from '../../lib/idioma.js';

export function BotonAmbientacion() {
  const { visible, alternar } = useAmbientacion();
  return (
    <button
      type="button"
      className="codex-icono codex-ambientacion-boton"
      aria-pressed={!visible}
      aria-label={visible ? tx('Ocultar la ambientación', 'Hide the flavour text') : tx('Mostrar la ambientación', 'Show the flavour text')}
      title={visible ? tx('Ocultar la ambientación', 'Hide the flavour text') : tx('Mostrar la ambientación', 'Show the flavour text')}
      onClick={alternar}
    >
      <Feather size={20} />
    </button>
  );
}

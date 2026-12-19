/** El ojo: muestra u oculta las palabras que llevan a otra regla. */
import { Eye, EyeOff } from 'lucide-react';

import { useEnlacesVisibles } from '../../lib/enlaces-visibles.js';
import { tx } from '../../lib/idioma.js';

export function BotonEnlaces() {
  const { visibles, alternar } = useEnlacesVisibles();
  const texto = visibles ? tx('Ocultar los enlaces', 'Hide the links') : tx('Ver los enlaces', 'Show the links');
  return (
    <button type="button" className="codex-icono" aria-pressed={visibles} aria-label={texto} title={texto} onClick={alternar}>
      {visibles ? <Eye size={20} /> : <EyeOff size={20} />}
    </button>
  );
}

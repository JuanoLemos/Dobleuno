/** Marca lo que no es regla de la batalla: cómo organizar partidas, campañas y escenarios. */
import { tx } from '../../lib/idioma.js';

export function EtiquetaGuia() {
  return (
    <span
      className="codex-guia"
      title={tx('Guía: cómo organizar partidas, no reglas de la batalla', 'Guide: how to organise games, not battle rules')}
    >
      {tx('Guía', 'Guide')}
    </span>
  );
}

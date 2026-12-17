/** CodexUnitCard — una unidad en la lista. Toda la tarjeta es el área de toque. */
import { Link } from 'react-router-dom';

import {
  costoDeUnidad,
  ejercitosDeUnidad,
  unidadVisible,
  type CodexUnit,
} from '../../lib/codex-units.js';
import { etiqueta } from '../../lib/etiquetas.js';
import { tx } from '../../lib/idioma.js';

interface CodexUnitCardProps {
  unidad: CodexUnit;
  /** Con la lista ya filtrada por ejército, repetirlo en cada fila es ruido. */
  conEjercito: boolean;
}

export function CodexUnitCard({ unidad: original, conEjercito }: CodexUnitCardProps) {
  const unidad = unidadVisible(original);
  const ejercito = conEjercito ? ejercitosDeUnidad(unidad)[0] : undefined;
  const tipo = unidad.troopTypes[0] || unidad.unitCategory;
  const costo = costoDeUnidad(unidad);
  // Algunos tamaños son una frase ("10+ (5+ if a detachment)"): van en la ficha.
  const tamano = /^\d+(\+|-\d+)$/.test(unidad.unitSize) ? unidad.unitSize : null;

  return (
    <Link to={`/unidades/${unidad.slug}`} className="codex-block">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-serif text-lg leading-snug">{unidad.name}</h3>
        {costo && <span className="shrink-0 text-sm tabular-nums codex-accent">{costo.valor}</span>}
      </div>
      <p className="mt-0.5 flex flex-wrap justify-between gap-x-3 text-sm codex-muted">
        <span>{[ejercito, tipo].flatMap((v) => (v ? [etiqueta(v)] : [])).join(', ')}</span>
        {tamano && <span>{tamano} {tx('miniaturas', 'models')}</span>}
      </p>
    </Link>
  );
}

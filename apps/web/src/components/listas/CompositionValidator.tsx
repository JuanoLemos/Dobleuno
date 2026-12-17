/** Cómo viene la lista: puntos por categoría y lo que falta corregir. */
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { slugDe, type List, type ResultadoDeLista } from '@dobleuno/shared';

import { ARevisar } from './ARevisar.js';
import { nombreDeUnidad, type Ejercito } from '../../lib/ejercitos.js';
import { etiqueta } from '../../lib/etiquetas.js';
import { tx } from '../../lib/idioma.js';
import { textoDeProblema } from '../../lib/problemas-de-lista.js';

interface CompositionValidatorProps {
  resultado: ResultadoDeLista;
  list: List;
  ejercito: Ejercito;
}

export function CompositionValidator({ resultado, list, ejercito }: CompositionValidatorProps) {
  const { problemas, categorias, aRevisar, valida } = resultado;
  const enLista = new Set(list.units.map(slugDe));
  const revisar = [...new Set(aRevisar.flatMap((e) => e.unidades))].filter((s) => enLista.has(s));

  return (
    <section className="codex-seccion">
      <h2>{tx('Composición', 'Composition')}</h2>
      <dl className="codex-datos">
        {categorias.map((c) => {
          const mal = c.limite === 'max' ? c.puntos > c.tope : c.puntos < c.tope;
          return (
            <div key={c.id}>
              <dt>{etiqueta(c.id)}</dt>
              <dd className={mal ? 'codex-mal' : undefined}>
                {c.puntos}{' '}
                <span className={mal ? undefined : 'codex-muted'}>
                  {c.limite === 'max'
                    ? tx(`de hasta ${c.tope}`, `of up to ${c.tope}`)
                    : tx(`de ${c.tope} o más`, `of ${c.tope} or more`)}
                </span>
              </dd>
            </div>
          );
        })}
      </dl>
      {valida ? (
        <p className="codex-accent mt-4 flex items-center gap-2">
          <CheckCircle2 size={18} className="shrink-0" />
          {tx('La lista cumple las reglas de composición.', 'The list follows the composition rules.')}
        </p>
      ) : (
        <ul className="mt-4 space-y-2">
          {problemas.map((p, i) => (
            <li key={i} className="flex items-start gap-2 leading-snug">
              <AlertCircle size={18} className="codex-mal mt-0.5 shrink-0" />
              <span>{textoDeProblema(p, list, ejercito)}</span>
            </li>
          ))}
        </ul>
      )}
      {aRevisar.length > 0 && (
        <div className="mt-3">
          {revisar.length > 0 && <p>{revisar.map((s) => nombreDeUnidad(ejercito, s)).join(', ')}</p>}
          <ARevisar ejercito={ejercito} />
        </div>
      )}
    </section>
  );
}

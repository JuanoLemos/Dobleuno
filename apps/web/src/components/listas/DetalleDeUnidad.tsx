/** Lo que se consulta de una unidad: perfil, reglas (en ventana) y equipo. */
import { useState } from 'react';

import { FichaEnVentana, type FichaPedida } from '../codex/FichaEnVentana.js';
import { PerfilUnidad } from '../codex/PerfilUnidad.js';
import { unidadVisible, type CodexUnit } from '../../lib/codex-units.js';
import { etiqueta } from '../../lib/etiquetas.js';
import { tx } from '../../lib/idioma.js';

export function DetalleDeUnidad({ unidad }: { unidad: CodexUnit }) {
  const [ficha, setFicha] = useState<FichaPedida | null>(null);
  const u = unidadVisible(unidad);
  const datos: Array<[string, string]> = [
    [tx('Tropa', 'Troop type'), u.troopTypes.map(etiqueta).join(', ')],
    [tx('Tamaño de unidad', 'Unit size'), u.unitSize],
    [tx('Armadura', 'Armour'), u.armourValue],
    [tx('Peana', 'Base'), u.baseSize],
  ];

  return (
    <>
      <PerfilUnidad perfiles={u.profile} />
      {u.rules && u.rules.length > 0 && (
        <section className="codex-seccion">
          <h3>{tx('Reglas especiales', 'Special rules')}</h3>
          <ul className="codex-reglas">
            {u.rules.map(({ slug, nombre }, i) => (
              <li key={`${nombre}-${i}`}>
                {slug ? (
                  <button type="button" onClick={() => setFicha({ tipo: 'regla', slug, nombre })}>
                    {nombre}
                  </button>
                ) : (
                  <span>{nombre}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {u.equipment && (
        <section className="codex-seccion">
          <h3>{tx('Equipo', 'Equipment')}</h3>
          <p className="whitespace-pre-line leading-relaxed">{u.equipment}</p>
        </section>
      )}
      <dl className="codex-datos mt-4 text-sm">
        {datos
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
      </dl>
      {ficha && <FichaEnVentana ficha={ficha} onClose={() => setFicha(null)} />}
    </>
  );
}

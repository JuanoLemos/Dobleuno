/**
 * /unidades/:slug — la ficha de una unidad.
 *
 * El orden es el de la mesa, no el del libro: perfil y reglas primero, que es
 * lo que se consulta con la partida andando. Equipo, opciones y base, que se
 * miran al armar la lista, van después.
 */
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { CodexLayout } from '../components/codex/CodexLayout.js';
import { Aclaraciones } from '../components/codex/Aclaraciones.js';
import { Migas } from '../components/codex/Migas.js';
import { OpcionesUnidad } from '../components/codex/OpcionesUnidad.js';
import { PerfilUnidad } from '../components/codex/PerfilUnidad.js';
import {
  costoDeUnidad,
  ejercitosDeUnidad,
  obtenerUnidad,
  unidadVisible,
  type CodexUnit,
} from '../lib/codex-units.js';
import { mensajeDeError } from '../lib/errores.js';
import { etiqueta } from '../lib/etiquetas.js';
import { tx } from '../lib/idioma.js';
import { Espera } from '../components/ui/Espera.js';

export function CodexUnidad() {
  const { slug = '' } = useParams();
  const [original, setOriginal] = useState<CodexUnit | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    setError(null);
    window.scrollTo(0, 0);
    void obtenerUnidad(slug)
      .then((u) => {
        if (!cancelado) setOriginal(u);
      })
      .catch((err: unknown) => {
        if (!cancelado) setError(mensajeDeError(err));
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });
    return () => {
      cancelado = true;
    };
  }, [slug]);

  if (cargando) {
    return (
      <CodexLayout titulo={tx('Unidad', 'Unit')} descripcion={tx('Una unidad de Warhammer: The Old World.', 'A unit from Warhammer: The Old World.')}>
        <div className="codex-narrow">
          <p className="py-6 text-sm codex-muted"><Espera /></p>
        </div>
      </CodexLayout>
    );
  }

  if (error || !original) {
    return (
      <CodexLayout titulo={tx('Unidad no disponible', 'Unit not available')} descripcion={tx('Esa unidad no se pudo mostrar.', 'That unit could not be shown.')}>
        <div className="codex-narrow">
          <h1 className="pt-6 font-serif text-3xl">
            {error ? tx('No se pudo traer la unidad.', 'Could not load the unit.') : tx('Esa unidad no está disponible.', 'That unit is not available.')}
          </h1>
          <p className="mt-2 text-sm codex-muted">
            {error ?? tx('No está en el Codex, o no la abriste antes y ahora no hay conexión.', 'It is not in the Codex, or you have not opened it before and there is no connection now.')}
          </p>
          <Link to="/unidades" className="codex-cta-ghost mt-6 inline-block">
            {tx('Ver todas las unidades', 'See all units')}
          </Link>
        </div>
      </CodexLayout>
    );
  }

  const unidad = unidadVisible(original);
  const costo = costoDeUnidad(unidad);
  const ejercitos = ejercitosDeUnidad(unidad);
  const desde = { to: `/unidades/${unidad.slug}`, label: unidad.name };
  const tropa = unidad.troopTypes.map(etiqueta).join(', ') || etiqueta(unidad.unitCategory);

  const datos: Array<[string, string]> = [
    [tx('Tamaño de unidad', 'Unit size'), unidad.unitSize],
    [tx('Peana', 'Base'), unidad.baseSize],
    [tx('Armadura', 'Armour'), unidad.armourValue],
  ];

  return (
    <CodexLayout titulo={unidad.name} descripcion={`${unidad.name}: ${tx('perfil, equipo y reglas', 'profile, equipment and rules')}.`}>
      <article className="codex-narrow md:py-12">
        <Migas
          ruta={[
            { label: tx('Unidades', 'Units'), to: '/unidades' },
            ...(ejercitos[0]
              ? [{ label: etiqueta(ejercitos[0]), to: `/unidades?ejercito=${ejercitos[0]}` }]
              : []),
          ]}
          actual={unidad.name}
        />

        <header className="mb-4">
          <h1 className="font-serif text-3xl leading-tight md:text-5xl">{unidad.name}</h1>
          <p className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4">
            <span className="text-sm codex-muted">{tropa || tx('Sin tipo de tropa declarado', 'No troop type listed')}</span>
            {costo ? (
              <span className="codex-accent">
                {costo.valor}
                {costo.porModelo && tx(' por miniatura', ' per model')}
              </span>
            ) : (
              <span className="text-sm codex-muted">{tx('Sin costo publicado', 'No published cost')}</span>
            )}
          </p>
        </header>

        <PerfilUnidad perfiles={unidad.profile} />

        {unidad.rules && unidad.rules.length > 0 && (
          <section className="codex-seccion">
            <h2>{tx('Reglas especiales', 'Special rules')}</h2>
            <ul className="codex-reglas">
              {unidad.rules.map((r, i) => (
                <li key={`${r.nombre}-${i}`}>
                  {r.slug ? (
                    <Link to={`/reglas/${r.slug}`} state={{ desde }}>
                      {r.nombre}
                    </Link>
                  ) : (
                    <span>{r.nombre}</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {unidad.equipment && (
          <section className="codex-seccion">
            <h2>{tx('Equipo', 'Equipment')}</h2>
            <p className="whitespace-pre-line leading-relaxed">{unidad.equipment}</p>
          </section>
        )}

        {unidad.options && (
          <section className="codex-seccion">
            <h2>{tx('Opciones', 'Options')}</h2>
            <OpcionesUnidad opciones={unidad.options} />
          </section>
        )}

        <Aclaraciones aclaraciones={unidad.rulings} />

        <section className="codex-seccion">
          <h2>{tx('Datos', 'Details')}</h2>
          <dl className="codex-datos">
            {datos
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
          </dl>
          {unidad.armyList && (
            <Link
              to={`/reglas/${unidad.armyList}`}
              state={{ desde }}
              className="codex-cta-ghost codex-no-print mt-4"
            >
              {tx('Composición del ejército', 'Army composition')}
            </Link>
          )}
        </section>

        <p className="mt-8 text-xs codex-muted">
          {tx('Fuente:', 'Source:')}{' '}
          <a href={unidad.sourceUrl} rel="noopener noreferrer" target="_blank">
            tow.whfb.app
          </a>
          {unidad.sourcePage && `, ${tx('pág.', 'p.')} ${unidad.sourcePage}`}
        </p>
      </article>
    </CodexLayout>
  );
}

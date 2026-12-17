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
import { titulo } from '../lib/codex-titulos.js';
import { OpcionesUnidad } from '../components/codex/OpcionesUnidad.js';
import { PerfilUnidad } from '../components/codex/PerfilUnidad.js';
import {
  costoDeUnidad,
  ejercitosDeUnidad,
  obtenerUnidad,
  type CodexUnit,
} from '../lib/codex-units.js';

export function CodexUnidad() {
  const { slug = '' } = useParams();
  const [unidad, setUnidad] = useState<CodexUnit | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    setError(null);
    window.scrollTo(0, 0);
    void obtenerUnidad(slug)
      .then((u) => {
        if (!cancelado) setUnidad(u);
      })
      .catch((err: Error) => {
        if (!cancelado) setError(err.message);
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
      <CodexLayout titulo="Unidad" descripcion="Una unidad de Warhammer: The Old World.">
        <div className="codex-narrow">
          <p className="py-6 text-sm codex-muted">Cargando…</p>
        </div>
      </CodexLayout>
    );
  }

  if (error || !unidad) {
    return (
      <CodexLayout titulo="Unidad no disponible" descripcion="Esa unidad no se pudo mostrar.">
        <div className="codex-narrow">
          <h1 className="pt-6 font-serif text-3xl">
            {error ? 'No se pudo traer la unidad.' : 'Esa unidad no está disponible.'}
          </h1>
          <p className="mt-2 text-sm codex-muted">
            {error ?? 'No está en el Codex, o no la abriste antes y ahora no hay conexión.'}
          </p>
          <Link to="/unidades" className="codex-cta-ghost mt-6 inline-block">
            Ver todas las unidades
          </Link>
        </div>
      </CodexLayout>
    );
  }

  const costo = costoDeUnidad(unidad);
  const ejercitos = ejercitosDeUnidad(unidad);
  const desde = { to: `/unidades/${unidad.slug}`, label: unidad.name };
  const tropa = unidad.troopTypes.join(', ') || unidad.unitCategory;

  const datos: Array<[string, string]> = [
    ['Tamaño de unidad', unidad.unitSize],
    ['Base', unidad.baseSize],
    ['Armadura', unidad.armourValue],
  ];

  return (
    <CodexLayout titulo={unidad.name} descripcion={`${unidad.name}: perfil, equipo y reglas.`}>
      <article className="codex-narrow md:py-12">
        <Link
          to={ejercitos[0] ? `/unidades?ejercito=${ejercitos[0]}` : '/unidades'}
          className="codex-volver codex-no-print"
        >
          ← {ejercitos[0] ? titulo(ejercitos[0]) : 'Todas las unidades'}
        </Link>

        <header className="mb-4">
          <h1 className="font-serif text-3xl leading-tight md:text-5xl">{unidad.name}</h1>
          <p className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4">
            <span className="text-sm codex-muted">{tropa || 'Sin tipo de tropa declarado'}</span>
            {costo ? (
              <span className="codex-accent">
                {costo.valor}
                {costo.porModelo && ' por modelo'}
              </span>
            ) : (
              <span className="text-sm codex-muted">Sin costo publicado</span>
            )}
          </p>
        </header>

        <PerfilUnidad perfiles={unidad.profile} />

        {unidad.rules && unidad.rules.length > 0 && (
          <section className="codex-seccion">
            <h2>Reglas especiales</h2>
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
            <h2>Equipo</h2>
            <p className="whitespace-pre-line leading-relaxed">{unidad.equipment}</p>
          </section>
        )}

        {unidad.options && (
          <section className="codex-seccion">
            <h2>Opciones</h2>
            <OpcionesUnidad opciones={unidad.options} />
          </section>
        )}

        <section className="codex-seccion">
          <h2>Datos</h2>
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
              Composición del ejército
            </Link>
          )}
        </section>

        <p className="mt-8 text-xs codex-muted">
          Fuente:{' '}
          <a href={unidad.sourceUrl} rel="noopener noreferrer" target="_blank">
            tow.whfb.app
          </a>
          {unidad.sourcePage && `, pág. ${unidad.sourcePage}`}
        </p>
      </article>
    </CodexLayout>
  );
}

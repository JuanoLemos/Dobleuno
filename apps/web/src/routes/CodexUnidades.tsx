/**
 * /unidades — índice de unidades.
 *
 * Pensado para el pulgar: buscador y dos selectores nativos arriba, y la lista
 * enseguida. Son 18 ejércitos; como enlaces en fila, que es como filtran reglas
 * e items, ocuparían una pantalla entera de celular antes del primer resultado.
 */
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { AvisoDeCache } from '../components/codex/AvisoDeCache.js';
import { CodexLayout } from '../components/codex/CodexLayout.js';
import { CodexSearchBox } from '../components/codex/CodexSearchBox.js';
import { CodexUnitCard } from '../components/codex/CodexUnitCard.js';
import { Paginador } from '../components/codex/Paginador.js';
import { SelectorFaceta } from '../components/codex/SelectorFaceta.js';
import { LIMITE_POR_PAGINA, type MotivoDeCache } from '../lib/codex-api.js';
import {
  facetasDeUnidades,
  listarUnidades,
  type CodexUnit,
  type FacetasDeUnidades,
} from '../lib/codex-units.js';
import { useDebounce } from '../lib/use-debounce.js';
import { mensajeDeError } from '../lib/errores.js';
import { tx } from '../lib/idioma.js';
import { Espera } from '../components/ui/Espera.js';

export function CodexUnidades() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const ejercito = params.get('ejercito') ?? '';
  const tipo = params.get('tipo') ?? '';
  const page = Number.parseInt(params.get('page') ?? '1', 10) || 1;

  const [unidades, setUnidades] = useState<CodexUnit[]>([]);
  const [total, setTotal] = useState(0);
  const [facetas, setFacetas] = useState<FacetasDeUnidades>({ total: 0, ejercitos: [], tipos: [] });
  const [cargando, setCargando] = useState(true);
  const [motivoCache, setMotivoCache] = useState<MotivoDeCache | undefined>();
  const [error, setError] = useState<string | null>(null);

  const qDebounced = useDebounce(q, 250);
  const hayFiltro = Boolean(q || ejercito || tipo);

  useEffect(() => {
    void facetasDeUnidades().then(setFacetas);
  }, []);

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    setError(null);
    void listarUnidades({
      q: qDebounced || undefined,
      ejercito: ejercito || undefined,
      tipo: tipo || undefined,
      page,
    })
      .then((pagina) => {
        if (cancelado) return;
        setUnidades(pagina.entradas);
        setTotal(pagina.total);
        setMotivoCache(pagina.motivo);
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
  }, [qDebounced, ejercito, tipo, page]);

  function actualizar(cambios: Record<string, string>): void {
    const siguiente = new URLSearchParams(params);
    for (const [k, v] of Object.entries(cambios)) {
      if (v) siguiente.set(k, v);
      else siguiente.delete(k);
    }
    if (!('page' in cambios)) siguiente.delete('page');
    setParams(siguiente, { replace: true });
  }

  return (
    <CodexLayout
      titulo={tx('Unidades', 'Units')}
      descripcion={tx('Las unidades de Warhammer: The Old World, con su perfil, equipo y reglas.', 'The units of Warhammer: The Old World, with their profile, equipment and rules.')}
    >
      <section className="codex-wide pt-6 md:pt-12">
        <h1 className="mb-4 font-serif text-3xl leading-tight md:text-5xl">{tx('Unidades', 'Units')}</h1>

        <div className="codex-filtros">
          <CodexSearchBox
            value={q}
            onChange={(v) => actualizar({ q: v })}
            placeholder={tx('Buscar por nombre o regla', 'Search by name or rule')}
            label={tx('Buscar unidades', 'Search units')}
          />
          <SelectorFaceta
            label={tx('Ejército', 'Army')}
            todos={tx('Todos los ejércitos', 'All armies')}
            facetas={facetas.ejercitos}
            value={ejercito}
            onChange={(v) => actualizar({ ejercito: v })}
          />
          <SelectorFaceta
            label={tx('Tipo de tropa', 'Troop type')}
            todos={tx('Todos los tipos', 'All types')}
            facetas={facetas.tipos}
            value={tipo}
            onChange={(v) => actualizar({ tipo: v })}
          />
        </div>
        <hr className="codex-divider-accent my-4" />

        <AvisoDeCache motivo={motivoCache} enCache={unidades.length} />

        {error && (
          <div className="codex-block">
            <p className="font-serif text-xl codex-accent">{tx('No se pudieron traer las unidades.', 'Could not load the units.')}</p>
            <p className="mt-1 text-sm codex-muted">{error}</p>
          </div>
        )}

        {!error && cargando && unidades.length === 0 && (
          <p className="text-sm codex-muted"><Espera /></p>
        )}

        {!error && !cargando && unidades.length === 0 && (
          <div className="codex-block">
            <p className="font-serif text-xl codex-accent">
              {hayFiltro ? tx('Ninguna unidad coincide.', 'No unit matches.') : tx('Todavía no hay unidades para mostrar.', 'There are no units to show yet.')}
            </p>
            {hayFiltro ? (
              <button
                type="button"
                className="codex-cta-ghost mt-3"
                onClick={() => actualizar({ q: '', ejercito: '', tipo: '' })}
              >
                {tx('Quitar filtros', 'Clear filters')}
              </button>
            ) : (
              <p className="mt-1 text-sm codex-muted">
                {tx('Entrá una vez con conexión: lo que abras queda guardado para leerlo sin señal.', 'Visit once with a connection: whatever you open is saved to read offline.')}
              </p>
            )}
          </div>
        )}

        {!error && unidades.length > 0 && (
          <>
            <p className="mb-3 text-sm codex-muted" aria-live="polite">
              {total} {total === 1 ? tx('unidad', 'unit') : tx('unidades', 'units')}
            </p>
            <div className="grid gap-x-8 gap-y-2 md:grid-cols-2">
              {unidades.map((u) => (
                <CodexUnitCard key={u.id} unidad={u} conEjercito={!ejercito} />
              ))}
            </div>
            <Paginador
              page={page}
              limit={LIMITE_POR_PAGINA}
              total={total}
              onChange={(p) => actualizar({ page: String(p) })}
            />
          </>
        )}
      </section>
    </CodexLayout>
  );
}

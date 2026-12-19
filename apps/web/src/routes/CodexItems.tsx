/**
 * /items — índice del Codex de items mágicos.
 *
 * Misma mecánica que /reglas (query string como estado, paginado server-side),
 * con la faceta en `type` en vez de la sección del reglamento.
 */
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { CodexLayout } from '../components/codex/CodexLayout.js';
import { CodexSearchBox } from '../components/codex/CodexSearchBox.js';
import { CodexItemCard } from '../components/codex/CodexItemCard.js';
import { Paginador } from '../components/codex/Paginador.js';
import { SelectorFaceta } from '../components/codex/SelectorFaceta.js';
import { AvisoDeCache } from '../components/codex/AvisoDeCache.js';
import { useDebounce } from '../lib/use-debounce.js';
import {
  listarItems,
  listarTiposDeItem,
  LIMITE_POR_PAGINA,
  type MotivoDeCache,
  type CodexItem,
  type Faceta,
} from '../lib/codex-api.js';
import { mensajeDeError } from '../lib/errores.js';
import { etiqueta } from '../lib/etiquetas.js';
import { tx } from '../lib/idioma.js';
import { Espera } from '../components/ui/Espera.js';

export function CodexItems() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const cat = params.get('cat');
  const fam = params.get('fam');
  const page = Number.parseInt(params.get('page') ?? '1', 10) || 1;

  const [items, setItems] = useState<CodexItem[]>([]);
  const [total, setTotal] = useState(0);
  const [tipos, setTipos] = useState<Faceta[]>([]);
  const [cargando, setCargando] = useState(true);
  const [motivoCache, setMotivoCache] = useState<MotivoDeCache | undefined>();
  const [error, setError] = useState<string | null>(null);

  const qDebounced = useDebounce(q, 250);

  useEffect(() => {
    void listarTiposDeItem().then(setTipos);
  }, []);

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    setError(null);
    void listarItems({
      q: qDebounced || undefined,
      filtro: cat ?? undefined,
      familia: fam ?? undefined,
      page,
    })
      .then((pagina) => {
        if (cancelado) return;
        setItems(pagina.entradas);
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
  }, [qDebounced, cat, fam, page]);

  function actualizar(cambios: Record<string, string | null>): void {
    const siguiente = new URLSearchParams(params);
    for (const [k, v] of Object.entries(cambios)) {
      if (v === null || v === '') siguiente.delete(k);
      else siguiente.set(k, v);
    }
    if (!('page' in cambios)) siguiente.delete('page');
    setParams(siguiente, { replace: true });
  }

  const totalTipos = tipos.reduce((n, t) => n + t.count, 0);

  return (
    <CodexLayout
      titulo={tx('Objetos mágicos', 'Magic items')}
      descripcion={tx('Los objetos mágicos de Warhammer: The Old World, con su costo en puntos.', 'The magic items of Warhammer: The Old World, with their points cost.')}
    >
      <section className="codex-wide pt-6 md:pt-12">
        <h1 className="mb-4 font-serif text-3xl leading-tight md:text-5xl">
          {totalTipos > 0
            ? `${totalTipos} ${tx('objetos mágicos', 'magic items')}`
            : tx('Objetos mágicos', 'Magic items')}
        </h1>
        <div className="codex-filtros codex-no-print">
          <CodexSearchBox
            value={q}
            onChange={(v) => actualizar({ q: v })}
            placeholder={tx('Buscar objeto (espada, talismán…)', 'Search items (sword, talisman…)')}
            label={tx('Buscar objetos mágicos', 'Search magic items')}
          />
          <SelectorFaceta
            label={tx('Tipo de objeto', 'Item type')}
            todos={tx('Todos los tipos', 'All types')}
            facetas={tipos}
            value={cat ?? ''}
            onChange={(v) => actualizar({ cat: v })}
          />
        </div>
        {/* Se llega desde la ficha de un item. Sin selector propio, tiene que
            verse que está puesto y poder sacarse. */}
        {fam && (
          <p className="mt-2 flex items-center justify-between gap-3 text-sm">
            <span>{etiqueta(fam)}</span>
            <button
              type="button"
              className="min-h-11 shrink-0 codex-accent"
              onClick={() => actualizar({ fam: null })}
            >
              {tx('Quitar filtro', 'Clear filter')}
            </button>
          </p>
        )}
        <hr className="codex-divider-accent my-4" />

        <AvisoDeCache motivo={motivoCache} enCache={items.length} />

        {error && (
          <div className="codex-block">
            <p className="font-serif text-xl codex-accent">{tx('No se pudieron traer los objetos.', 'Could not load the items.')}</p>
            <p className="mt-1 text-sm codex-muted">{error}</p>
          </div>
        )}

        {!error && cargando && items.length === 0 && <p className="text-sm codex-muted"><Espera /></p>}

        {!error && !cargando && items.length === 0 && (
          <div className="codex-block">
            <p className="font-serif text-xl codex-accent">
              {q || cat || fam
                ? tx('Nada coincide con esa búsqueda.', 'Nothing matches that search.')
                : motivoCache
                  ? tx('Todavía no hay objetos en este dispositivo.', 'There are no items on this device yet.')
                  : tx('No hay objetos cargados todavía.', 'No items have been loaded yet.')}
            </p>
            <p className="mt-1 text-sm codex-muted">
              {q || cat || fam ? (
                tx('Probá con otro término o sacá el filtro.', 'Try another term or clear the filter.')
              ) : motivoCache === 'sin-red' ? (
                tx('Volvé a entrar con conexión una vez y el Codex queda disponible sin señal.', 'Come back once with a connection and the Codex stays available offline.')
              ) : motivoCache === 'server-caido' ? (
                tx('El servidor no responde. Probá de nuevo en un rato.', 'The server is not responding. Try again in a while.')
              ) : (
                <>
                  {tx('Corré', 'Run')} <code className="font-mono">npm run rules:sync</code> {tx('y después', 'and then')}{' '}
                  <code className="font-mono">npm run kb:seed -w @dobleuno/server</code>.
                </>
              )}
            </p>
          </div>
        )}

        {items.length > 0 && (
          <>
            <p className="mb-3 text-sm codex-muted" aria-live="polite">
              {total} {total === 1 ? tx('objeto', 'item') : tx('objetos', 'items')}
            </p>
            <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
              {items.map((i) => (
                <CodexItemCard key={i.id} item={i} />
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

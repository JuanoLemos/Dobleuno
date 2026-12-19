/**
 * /reglas — índice del Codex de reglas especiales.
 *
 * El estado vive en la query string (`?q=`, `?cat=`, `?page=`), no en useState:
 * así una búsqueda se puede compartir y el botón atrás del browser hace lo que
 * el usuario espera. La home del portal linkeaba a `/reglas?cat=<tag>` desde la
 * Ola 6 y esa página nunca leyó los search params; ahora sí funciona.
 */
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Star } from 'lucide-react';

import { CodexLayout } from '../components/codex/CodexLayout.js';
import { CodexSearchBox } from '../components/codex/CodexSearchBox.js';
import { CodexRuleCard } from '../components/codex/CodexRuleCard.js';
import { Paginador } from '../components/codex/Paginador.js';
import { SelectorFaceta } from '../components/codex/SelectorFaceta.js';
import { AvisoDeCache } from '../components/codex/AvisoDeCache.js';
import { OraclePanel } from '../components/reglas/OraclePanel.js';
import { useDebounce } from '../lib/use-debounce.js';
import {
  listarReglas,
  listarSecciones,
  LIMITE_POR_PAGINA,
  type MotivoDeCache,
  type CodexRule,
  type Faceta,
} from '../lib/codex-api.js';
import { mensajeDeError } from '../lib/errores.js';
import { tx } from '../lib/idioma.js';
import { useReglasGuardadas } from '../lib/reglas-guardadas.js';
import { BolaDeCristal } from '../components/BolaDeCristal.js';
import { Espera } from '../components/ui/Espera.js';

export function CodexReglas() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const cat = params.get('cat');
  const favoritas = useReglasGuardadas((s) => s.favoritas.length);
  const page = Number.parseInt(params.get('page') ?? '1', 10) || 1;

  const [reglas, setReglas] = useState<CodexRule[]>([]);
  const [total, setTotal] = useState(0);
  const [secciones, setSecciones] = useState<Faceta[]>([]);
  const [cargando, setCargando] = useState(true);
  const [motivoCache, setMotivoCache] = useState<MotivoDeCache | undefined>();
  const [error, setError] = useState<string | null>(null);

  // Se debouncea el texto, no la sección ni la página: tipear dispara un
  // request por tecla, hacer click en una sección no.
  const qDebounced = useDebounce(q, 250);

  useEffect(() => {
    void listarSecciones().then(setSecciones);
  }, []);

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    setError(null);
    void listarReglas({ q: qDebounced || undefined, filtro: cat ?? undefined, page })
      .then((pagina) => {
        if (cancelado) return;
        setReglas(pagina.entradas);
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
  }, [qDebounced, cat, page]);

  /** Cambiar filtro o búsqueda vuelve a la página 1: si no, queda vacía. */
  function actualizar(cambios: Record<string, string | null>): void {
    const siguiente = new URLSearchParams(params);
    for (const [k, v] of Object.entries(cambios)) {
      if (v === null || v === '') siguiente.delete(k);
      else siguiente.set(k, v);
    }
    if (!('page' in cambios)) siguiente.delete('page');
    setParams(siguiente, { replace: true });
  }

  const totalSecciones = secciones.reduce((n, s) => n + s.count, 0);

  return (
    <CodexLayout
      titulo={tx('Reglas especiales', 'Special rules')}
      descripcion={tx('Las reglas especiales de Warhammer: The Old World, buscables y listas para imprimir.', 'The special rules of Warhammer: The Old World, searchable and ready to print.')}
    >
      <section className="codex-hero">
        <div className="codex-hero-overlay" />
        <div className="codex-wide relative z-10 py-6 md:pb-10 md:pt-16">
          <h1 className="mb-4 font-serif text-3xl leading-tight md:text-5xl">
            {totalSecciones > 0
              ? tx(`${totalSecciones} reglas de The Old World`, `${totalSecciones} rules of The Old World`)
              : tx('Reglas de The Old World', 'Rules of The Old World')}
          </h1>
          <div className="codex-filtros codex-no-print">
            <CodexSearchBox
              value={q}
              onChange={(v) => actualizar({ q: v })}
              placeholder={tx('Buscar regla (carga, furia…)', 'Search rules (charge, frenzy…)')}
              label={tx('Buscar reglas', 'Search rules')}
            />
            <SelectorFaceta
              label={tx('Sección del reglamento', 'Rulebook section')}
              todos={tx('Todas las secciones', 'All sections')}
              facetas={secciones}
              value={cat ?? ''}
              onChange={(v) => actualizar({ cat: v })}
            />
            <Link to="/favoritos" className="codex-boton">
              <Star size={18} aria-hidden />
              {tx('Favoritos', 'Favourites')}
              {favoritas > 0 && ` (${favoritas})`}
            </Link>
          </div>
        </div>
      </section>

      <section className="codex-wide pt-2 md:pt-6">
        <details className="codex-no-print mb-4">
          <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-sm codex-accent">
            <BolaDeCristal size={18} />
            {tx('Preguntarle al oráculo', 'Ask the oracle')}
          </summary>
          <div className="mt-3">
            <OraclePanel />
          </div>
        </details>

        <AvisoDeCache motivo={motivoCache} enCache={reglas.length} />

        {error && (
          <div className="codex-block">
            <p className="font-serif text-xl codex-accent">{tx('No se pudieron traer las reglas.', 'Could not load the rules.')}</p>
            <p className="mt-1 text-sm codex-muted">{error}</p>
          </div>
        )}

        {!error && cargando && reglas.length === 0 && (
          <p className="text-sm codex-muted"><Espera /></p>
        )}

        {!error && !cargando && reglas.length === 0 && (
          <div className="codex-block">
            <p className="font-serif text-xl codex-accent">
              {q || cat
                ? tx('Nada coincide con esa búsqueda.', 'Nothing matches that search.')
                : motivoCache
                  ? tx('Todavía no hay reglas en este dispositivo.', 'There are no rules on this device yet.')
                  : tx('No hay reglas cargadas todavía.', 'No rules have been loaded yet.')}
            </p>
            <p className="mt-1 text-sm codex-muted">
              {q || cat ? (
                tx('Probá con otro término o sacá el filtro de sección.', 'Try another term or clear the section filter.')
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

        {reglas.length > 0 && (
          <>
            <p className="mb-3 text-sm codex-muted" aria-live="polite">
              {total} {total === 1 ? tx('regla', 'rule') : tx('reglas', 'rules')}
            </p>
            <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
              {reglas.map((r) => (
                <CodexRuleCard key={r.id} rule={r} />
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

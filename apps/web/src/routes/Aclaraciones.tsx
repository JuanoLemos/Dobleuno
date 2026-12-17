/**
 * /aclaraciones — todas las erratas y preguntas oficiales, con buscador.
 *
 * La búsqueda vive en la query string, igual que en /reglas.
 */
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { FichaDeAclaracion } from '../components/codex/Aclaraciones.js';
import { CodexLayout } from '../components/codex/CodexLayout.js';
import { CodexSearchBox } from '../components/codex/CodexSearchBox.js';
import { Paginador } from '../components/codex/Paginador.js';
import { listarAclaraciones, type Aclaracion } from '../lib/aclaraciones-api.js';
import { LIMITE_POR_PAGINA } from '../lib/codex-api.js';
import { mensajeDeError } from '../lib/errores.js';
import { tx } from '../lib/idioma.js';
import { useDebounce } from '../lib/use-debounce.js';

export function Aclaraciones() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const tipo = params.get('tipo') === 'errata' ? 'errata' : 'faq';
  const page = Number.parseInt(params.get('page') ?? '1', 10) || 1;
  const buscado = useDebounce(q, 250);
  const [lista, setLista] = useState<Aclaracion[]>([]);
  const [total, setTotal] = useState(0);
  const [aviso, setAviso] = useState<string | null>(tx('Cargando…', 'Loading…'));

  useEffect(() => {
    let cancelado = false;
    void listarAclaraciones({ q: buscado || undefined, kind: tipo, page, limit: LIMITE_POR_PAGINA })
      .then((r) => {
        if (cancelado) return;
        setLista(r.rulings);
        setTotal(r.total);
        setAviso(r.total === 0 ? tx('Nada coincide con esa búsqueda.', 'Nothing matches that search.') : null);
      })
      .catch((err: unknown) => {
        if (cancelado) return;
        setLista([]);
        setTotal(0);
        setAviso(mensajeDeError(err));
      });
    return () => {
      cancelado = true;
    };
  }, [buscado, tipo, page]);

  function actualizar(cambios: Record<string, string>): void {
    const siguiente = new URLSearchParams(params);
    if (!('page' in cambios)) siguiente.delete('page');
    for (const [k, v] of Object.entries(cambios)) {
      if (v) siguiente.set(k, v);
      else siguiente.delete(k);
    }
    setParams(siguiente, { replace: true });
  }

  const tipos = [
    { valor: 'faq', label: tx('Preguntas', 'Questions') },
    { valor: 'errata', label: tx('Erratas', 'Errata') },
  ];

  return (
    <CodexLayout
      titulo={tx('Erratas y preguntas oficiales', 'Official errata and FAQ')}
      descripcion={tx('Correcciones y aclaraciones oficiales de The Old World.', 'Official corrections and clarifications for The Old World.')}
    >
      <div className="codex-narrow py-6">
        <h1 className="mb-2 font-serif text-3xl leading-tight md:text-5xl">
          {tx('Erratas y preguntas oficiales', 'Official errata and FAQ')}
        </h1>
        <p className="mb-4 text-sm codex-muted">
          {tipo === 'faq'
            ? tx('Lo que Games Workshop aclaró después de publicar el reglamento.', 'What Games Workshop clarified after publishing the rulebook.')
            : tx('Corrigen el libro impreso. Casi todas ya están aplicadas en los textos de la app.', 'They correct the printed book. Almost all are already applied in the app.')}
        </p>
        <div className="codex-filtros codex-no-print mb-4">
          <CodexSearchBox
            value={q}
            onChange={(v) => actualizar({ q: v })}
            placeholder={tx('Buscar (carga, dragón…)', 'Search (charge, dragon…)')}
            label={tx('Buscar aclaraciones', 'Search clarifications')}
          />
          <div className="flex gap-2">
            {tipos.map((t) => (
              <button
                key={t.valor}
                type="button"
                className="codex-boton"
                aria-pressed={tipo === t.valor}
                onClick={() => actualizar({ tipo: t.valor })}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        {aviso ? (
          <p className="codex-muted">{aviso}</p>
        ) : (
          <p className="text-sm codex-muted" aria-live="polite">
            {total}{' '}
            {tipo === 'faq'
              ? total === 1 ? tx('pregunta', 'question') : tx('preguntas', 'questions')
              : total === 1 ? tx('errata', 'correction') : tx('erratas', 'corrections')}
          </p>
        )}
        {lista.map((a) => (
          <FichaDeAclaracion key={a.id} aclaracion={a} />
        ))}
        <Paginador
          page={page}
          limit={LIMITE_POR_PAGINA}
          total={total}
          onChange={(p) => actualizar({ page: String(p) })}
        />
      </div>
    </CodexLayout>
  );
}

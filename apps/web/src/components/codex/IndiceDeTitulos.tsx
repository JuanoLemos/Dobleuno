/**
 * El botón de tres líneas del reglamento: abre la lista de títulos para saltar
 * directo a uno. En el índice lista los capítulos; en un capítulo, sus reglas.
 * Los grupos largos (las reglas de cada ejército) van plegados, y con muchos
 * títulos aparece un filtro.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Search } from 'lucide-react';

import { EtiquetaGuia } from './EtiquetaGuia.js';
import { Ventana } from './Ventana.js';
import { sinAcentos } from '@dobleuno/shared/texto';
import { tx } from '../../lib/idioma.js';

export interface Titulo {
  id: string;
  nombre: string;
  /** Algo chico a la derecha: cuántas reglas, la página. */
  dato?: string | number;
  /** Capítulo de guía, no de reglas de la batalla. */
  guia?: boolean;
}

export interface GrupoDeTitulos {
  id: string;
  /** Sin nombre, los títulos van sueltos. */
  nombre?: string;
  titulos: Titulo[];
  /** Abierto de entrada (las partes del libro, que son pocas). */
  abierto?: boolean;
}

/** Con más títulos que esto, aparece el filtro. */
const CON_FILTRO = 20;

export function IndiceDeTitulos({
  titulo,
  grupos,
  actual,
  onElegir,
}: {
  titulo: string;
  grupos: GrupoDeTitulos[];
  /** El título que se está leyendo: va marcado y la lista abre en él. */
  actual?: string;
  onElegir: (id: string) => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const [filtro, setFiltro] = useState('');
  const marcado = useRef<HTMLButtonElement>(null);

  // Al abrir, la lista arranca en lo que se está leyendo, como el salto de una conversación.
  useEffect(() => {
    if (abierto) marcado.current?.scrollIntoView({ block: 'center' });
  }, [abierto]);
  const total = grupos.reduce((n, g) => n + g.titulos.length, 0);

  const visibles = useMemo(() => {
    const f = sinAcentos(filtro.trim().toLowerCase());
    if (!f) return grupos;
    return grupos
      .map((g) => ({ ...g, titulos: g.titulos.filter((t) => sinAcentos(t.nombre.toLowerCase()).includes(f)) }))
      .filter((g) => g.titulos.length > 0);
  }, [grupos, filtro]);

  if (total === 0) return null;

  const elegir = (id: string) => {
    setAbierto(false);
    setFiltro('');
    onElegir(id);
  };

  const lista = (ts: Titulo[]) => (
    <ul className="codex-indice">
      {ts.map((t) => (
        <li key={t.id}>
          <button
            type="button"
            ref={t.id === actual ? marcado : undefined}
            aria-current={t.id === actual ? 'true' : undefined}
            onClick={() => elegir(t.id)}
          >
            <span className="flex min-w-0 items-center gap-2">
              {t.nombre}
              {t.guia && <EtiquetaGuia />}
            </span>
            {t.dato !== undefined && <span className="codex-muted">{t.dato}</span>}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <button
        type="button"
        className="codex-icono"
        aria-haspopup="dialog"
        aria-expanded={abierto}
        aria-label={tx('Ir a un título', 'Go to a heading')}
        onClick={() => setAbierto(true)}
      >
        <Menu size={22} />
      </button>
      {abierto && (
        <Ventana titulo={titulo} onClose={() => setAbierto(false)} media>
          {total > CON_FILTRO && (
            <label className="codex-search mb-3">
              <Search size={16} className="shrink-0" style={{ color: 'var(--codex-muted)' }} />
              <input
                type="search"
                value={filtro}
                onChange={(e) => setFiltro(e.target.value)}
                placeholder={tx('Filtrar títulos', 'Filter headings')}
                aria-label={tx('Filtrar títulos', 'Filter headings')}
              />
            </label>
          )}
          {visibles.length === 0 && <p className="codex-muted">{tx('Ningún título coincide.', 'No heading matches.')}</p>}
          {visibles.map((g) =>
            g.nombre === undefined ? (
              <div key={g.id}>{lista(g.titulos)}</div>
            ) : (
              // Con filtro, los grupos que quedan se muestran abiertos.
              <details key={g.id} className="codex-grupo" open={
                  g.abierto || filtro.trim() !== '' || visibles.length === 1 || g.titulos.some((t) => t.id === actual)
                }>
                <summary>
                  {g.nombre}
                  <span className="codex-muted">{g.titulos.length}</span>
                </summary>
                {lista(g.titulos)}
              </details>
            ),
          )}
        </Ventana>
      )}
    </>
  );
}

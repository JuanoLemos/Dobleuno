/**
 * El buscador fijo del reglamento, debajo de la ruta: busca por palabras en
 * reglas, objetos y unidades, aunque estén mal escritas. Los resultados se abren
 * flotando debajo, con el resto de la pantalla desenfocado.
 */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { esGuia } from '@dobleuno/shared';

import { buscarEnReglamento, type Encontrada } from '../../lib/codex-api.js';
import { mensajeDeError } from '../../lib/errores.js';
import { etiqueta } from '../../lib/etiquetas.js';
import { tx } from '../../lib/idioma.js';

const ESPERA_MS = 200;

function nombreDe(r: Encontrada): string {
  return tx(r.nombreEs ?? r.nombre, r.nombre);
}

function queEs(r: Encontrada): string {
  if (r.tipo === 'objeto') return tx('Objeto mágico', 'Magic item');
  if (r.tipo === 'unidad') return tx('Unidad', 'Unit');
  if (!r.capitulo) return tx('Regla', 'Rule');
  return esGuia(r.capitulo) ? `${tx('Guía', 'Guide')} · ${etiqueta(r.capitulo)}` : etiqueta(r.capitulo);
}

/** Lleva a la regla dentro del libro; a los objetos y unidades, a su ficha. */
function destino(r: Encontrada): string {
  if (r.tipo === 'objeto') return `/items/${r.slug}`;
  if (r.tipo === 'unidad') return `/unidades/${r.slug}`;
  return r.capitulo ? `/libro/${r.capitulo}#${r.slug}` : `/reglas/${r.slug}`;
}

export function BuscadorDelLibro() {
  const navigate = useNavigate();
  const [texto, setTexto] = useState('');
  const [abierto, setAbierto] = useState(false);
  const [resultados, setResultados] = useState<Encontrada[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const campo = useRef<HTMLInputElement>(null);

  const consulta = texto.trim();

  useEffect(() => {
    if (consulta.length < 2) {
      setResultados(null);
      setError(null);
      return;
    }
    const corte = new AbortController();
    const espera = setTimeout(() => {
      buscarEnReglamento(consulta, corte.signal)
        .then((r) => {
          setResultados(r);
          setError(null);
        })
        .catch((err: unknown) => {
          if (!corte.signal.aborted) setError(mensajeDeError(err));
        });
    }, ESPERA_MS);
    return () => {
      clearTimeout(espera);
      corte.abort();
    };
  }, [consulta]);

  const cerrar = () => {
    setAbierto(false);
    campo.current?.blur();
  };

  const elegir = (r: Encontrada) => {
    cerrar();
    const a = destino(r);
    void navigate(a);
    // Si ya estaba en ese capítulo, el hash solo no mueve: se lleva a mano.
    if (r.tipo === 'regla') {
      requestAnimationFrame(() => {
        const el = document.getElementById(r.slug);
        el?.closest('details')?.setAttribute('open', '');
        el?.scrollIntoView();
      });
    }
  };

  const mostrar = abierto && consulta.length >= 2;

  return (
    <div className="codex-buscador-libro">
      <form
        role="search"
        className="codex-search"
        onSubmit={(e) => {
          e.preventDefault();
          if (resultados?.[0]) elegir(resultados[0]);
        }}
      >
        <Search size={16} className="shrink-0" style={{ color: 'var(--codex-muted)' }} aria-hidden />
        <input
          ref={campo}
          type="search"
          enterKeyHint="search"
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setAbierto(true);
          }}
          onFocus={() => setAbierto(true)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') cerrar();
          }}
          placeholder={tx('Buscar en el reglamento', 'Search the rulebook')}
          aria-label={tx('Buscar en el reglamento', 'Search the rulebook')}
          aria-expanded={mostrar}
          aria-controls="resultados-del-libro"
        />
        {texto && (
          <button
            type="button"
            className="shrink-0"
            onClick={() => {
              setTexto('');
              campo.current?.focus();
            }}
            aria-label={tx('Borrar la búsqueda', 'Clear the search')}
          >
            <X size={16} />
          </button>
        )}
      </form>

      {mostrar && (
        <>
          <div className="codex-resultados-fondo" onClick={cerrar} aria-hidden />
          <div id="resultados-del-libro" className="codex-resultados" role="region" aria-label={tx('Resultados', 'Results')}>
            {error && <p className="codex-mal p-3">{error}</p>}
            {!error && resultados === null && <p className="codex-muted p-3">{tx('Buscando…', 'Searching…')}</p>}
            {!error && resultados?.length === 0 && (
              <p className="codex-muted p-3">{tx('Nada coincide. Probá con otra palabra.', 'Nothing matches. Try another word.')}</p>
            )}
            {resultados && resultados.length > 0 && (
              <ul className="codex-indice">
                {resultados.map((r) => (
                  <li key={`${r.tipo}:${r.slug}`}>
                    <button type="button" onClick={() => elegir(r)}>
                      <span className="min-w-0 truncate">{nombreDe(r)}</span>
                      <span className="codex-muted max-w-[45%] shrink-0 truncate text-xs">{queEs(r)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}

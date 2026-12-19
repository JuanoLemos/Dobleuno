/**
 * FichaCodex — el detalle de una regla o de un item.
 *
 * Reglas e items comparten exactamente la misma ficha: encabezado con tags,
 * cuerpo, original en inglés, fuente e impresión. Lo único que cambia es qué
 * tags van arriba, así que eso entra por props en vez de duplicar la página.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { patrones, type Destino } from '@dobleuno/shared/enlaces';
import { Link } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { Migas, type Miga } from './Migas.js';
import { BotonEnlaces } from './BotonEnlaces.js';
import { TextoDeRegla } from './TextoDeRegla.js';
import { VentanaDeEnlace } from './VentanaDeEnlace.js';
import type { CodexRule } from '../../lib/codex-api.js';
import { useEnlacesVisibles } from '../../lib/enlaces-visibles.js';
import { lang, tx } from '../../lib/idioma.js';

interface FichaCodexProps {
  /** De dónde se llegó, si fue desde otra ficha o un capítulo. */
  volver?: { to: string; label: string };
  ruta: Miga[];
  nombre: string;
  tags?: ReactNode;
  cuerpo: string;
  /** Qué es cada línea del cuerpo. */
  formato?: string[];
  /** El original en inglés, si la ficha se está mostrando traducida. */
  original: { nombre: string; texto: string } | null;
  /** `page` es el número de página del reglamento impreso, no una URL. */
  fuente: { page: string; url: string };
  /** Las reglas que enlaza el texto: con esto aparece el ojo de las palabras enlazadas. */
  enlaces?: CodexRule['enlaces'];
  /** El grabado de la regla (lib/vinetas.ts), si tiene. */
  vineta?: string | null;
  children?: ReactNode;
}

export function FichaCodex({
  volver,
  ruta,
  nombre,
  tags,
  cuerpo,
  formato,
  original,
  fuente,
  enlaces,
  vineta,
  children,
}: FichaCodexProps) {
  const visibles = useEnlacesVisibles((s) => s.visibles);
  const [enlace, setEnlace] = useState<Destino[] | null>(null);
  const es = lang() === 'es';
  const lista = useMemo(
    () =>
      visibles && enlaces
        ? patrones(enlaces.map((d) => ({ slug: d.slug, nombre: (es && d.nameEs) || d.name, capitulo: d.ruleType })))
        : [],
    [visibles, es, enlaces],
  );
  return (
    <article className="codex-narrow md:py-12">
      {volver && (
        <Link to={volver.to} className="codex-volver codex-no-print">
          ← {volver.label}
        </Link>
      )}
      <div className="codex-ficha-migas">
        <Migas ruta={ruta} actual={nombre} />
        {enlaces && enlaces.length > 0 && <BotonEnlaces />}
      </div>

      <header className="mb-6">
        {vineta && (
          <div
            className="codex-vineta"
            aria-hidden="true"
            style={{ maskImage: `url(${vineta})`, WebkitMaskImage: `url(${vineta})` }}
          />
        )}
        <h1 className="font-serif text-3xl leading-tight md:text-5xl">{nombre}</h1>
        {tags && <p className="mt-2 flex flex-wrap items-center gap-3">{tags}</p>}
        <hr className="codex-divider-accent mt-4" />
      </header>

      <div className="mb-6">
        <TextoDeRegla texto={cuerpo} formato={formato} enlaces={{ patrones: lista, onEnlace: setEnlace }} />
      </div>

      {children}
      {enlace && <VentanaDeEnlace destinos={enlace} onClose={() => setEnlace(null)} />}

      {original && (
        <details className="codex-no-print mb-8">
          <summary className="cursor-pointer text-sm codex-muted">
            {tx('Ver el original en inglés', 'See the English original')}
          </summary>
          <p
            className="mt-3 whitespace-pre-line border-l-2 pl-4 text-sm italic leading-relaxed codex-muted"
            style={{ borderColor: 'var(--codex-line)' }}
          >
            <strong className="mb-2 block">{original.nombre}</strong>
            {original.texto}
          </p>
        </details>
      )}

      <footer className="codex-no-print flex flex-wrap items-center justify-between gap-3 pt-4 text-xs codex-muted">
        <p>
          <span className="codex-label">{tx('Fuente', 'Source')}</span> ·{' '}
          {fuente.url ? (
            <a href={fuente.url} rel="noopener noreferrer" target="_blank">
              tow.whfb.app
            </a>
          ) : (
            'tow.whfb.app'
          )}
          {fuente.page && (
            <span className="font-mono">
              {' '}
              · {tx('pág.', 'p.')} {fuente.page}
            </span>
          )}
        </p>
        <button type="button" className="codex-cta-ghost" onClick={() => window.print()}>
          <Printer size={12} className="mr-1 inline" />
          {tx('Imprimir', 'Print')}
        </button>
      </footer>

      {/* Encabezado que solo existe en papel: la hoja sale de contexto. */}
      <div className="codex-print-only mb-4 border-b-2 border-black pb-2">
        <p className="font-serif text-2xl">dobleUno · {nombre}</p>
        <p className="text-xs">
          {tx('Fuente', 'Source')}: tow.whfb.app
          {fuente.page && ` · ${tx('pág.', 'p.')} ${fuente.page}`}
        </p>
      </div>
    </article>
  );
}

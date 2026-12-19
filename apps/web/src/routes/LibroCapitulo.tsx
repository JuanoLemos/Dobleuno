/**
 * /libro/:capitulo — un capítulo entero, en el orden del libro.
 *
 * Las reglas generales van primero y abiertas. Las de cada ejército van después,
 * plegadas: en "Reglas especiales" son 560 de 644, y casi nadie las lee todas.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { agruparCapitulo, armarLibro, esGuia, VARIOS_EJERCITOS } from '@dobleuno/shared';

import { CodexLayout } from '../components/codex/CodexLayout.js';
import { TextoDeRegla } from '../components/codex/TextoDeRegla.js';
import { Figuras } from '../components/codex/Figuras.js';
import { AvisoDeCache } from '../components/codex/AvisoDeCache.js';
import { ErratasDeRegla, PreguntasDeRegla } from '../components/codex/AclaracionesDeRegla.js';
import { BarraDelLibro } from '../components/codex/BarraDelLibro.js';
import { VentanaDeEnlace } from '../components/codex/VentanaDeEnlace.js';
import { useEnlacesVisibles } from '../lib/enlaces-visibles.js';
import { patrones, type Destino } from '@dobleuno/shared/enlaces';
import { EtiquetaGuia } from '../components/codex/EtiquetaGuia.js';
import { IndiceDeTitulos, type GrupoDeTitulos } from '../components/codex/IndiceDeTitulos.js';
import {
  leerCapitulo,
  listarSecciones,
  nombreVisible,
  textoVisible,
  type CodexRule,
  type MotivoDeCache,
} from '../lib/codex-api.js';
import { mensajeDeError } from '../lib/errores.js';
import { etiqueta } from '../lib/etiquetas.js';
import { lang, localeActual, tx } from '../lib/idioma.js';
import { guardarMarcador } from '../lib/libro.js';

function nombreDeGrupo(ejercito: string | null): string {
  if (ejercito === null) return tx('Para todos los ejércitos', 'For every army');
  return ejercito === VARIOS_EJERCITOS ? tx('De varios ejércitos', 'Shared by several armies') : etiqueta(ejercito);
}

export function LibroCapitulo() {
  const { capitulo = '' } = useParams();
  const { hash } = useLocation();
  const [reglas, setReglas] = useState<CodexRule[] | null>(null);
  const [motivo, setMotivo] = useState<MotivoDeCache | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [capitulos, setCapitulos] = useState<string[]>([]);
  const hoja = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  /** La regla que está arriba de la pantalla: cierra la ruta del encabezado. */
  const [leyendo, setLeyendo] = useState<CodexRule | null>(null);
  // La palabra enlazada que se tocó: abre una sola ventana sobre el capítulo.
  const [enlace, setEnlace] = useState<Destino[] | null>(null);

  useEffect(() => {
    void listarSecciones().then((s) =>
      setCapitulos(armarLibro(s.map((f) => f.valor)).flatMap((p) => p.capitulos)),
    );
  }, []);

  useEffect(() => {
    let cancelado = false;
    setReglas(null);
    setError(null);
    setLeyendo(null);
    void leerCapitulo(capitulo)
      .then((r) => {
        if (cancelado) return;
        setReglas(r.reglas);
        setMotivo(r.motivo);
      })
      .catch((err: unknown) => {
        if (!cancelado) setError(mensajeDeError(err));
      });
    return () => {
      cancelado = true;
    };
  }, [capitulo]);

  const grupos = useMemo(() => {
    const g = agruparCapitulo(reglas ?? []);
    // Los ejércitos, por el nombre que se lee. El reglamento y lo compartido, arriba.
    const fijos = g.filter((x) => x.ejercito === null || x.ejercito === VARIOS_EJERCITOS);
    const propios = g.filter((x) => !fijos.includes(x));
    return [
      ...fijos,
      ...propios.sort((a, b) =>
        nombreDeGrupo(a.ejercito).localeCompare(nombreDeGrupo(b.ejercito), localeActual()),
      ),
    ];
  }, [reglas]);

  // Ir a la regla del enlace. Si está en un grupo plegado, hay que abrirlo antes.
  useEffect(() => {
    if (!reglas) return;
    const destino = hash && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!destino) {
      window.scrollTo(0, 0);
      return;
    }
    destino.closest('details')?.setAttribute('open', '');
    destino.scrollIntoView();
  }, [reglas, hash]);

  // Recordar la regla que está en la parte de arriba de la pantalla.
  useEffect(() => {
    if (!reglas || !hoja.current) return;
    const porSlug = new Map(reglas.map((r) => [r.slug, r]));
    const observador = new IntersectionObserver(
      (entradas) => {
        const r = porSlug.get(entradas.find((e) => e.isIntersecting)?.target.id ?? '');
        if (!r) return;
        setLeyendo(r);
        guardarMarcador({ capitulo, regla: r.slug, name: r.name, nameEs: r.nameEs });
      },
      // Debajo del encabezado fijo (ruta y buscador, unos 150 px).
      { rootMargin: '-170px 0px -70% 0px' },
    );
    for (const el of hoja.current.querySelectorAll('article')) observador.observe(el);
    return () => observador.disconnect();
  }, [reglas, capitulo, grupos]);

  const titulo = etiqueta(capitulo);

  const titulos: GrupoDeTitulos[] = grupos.map((g) => ({
    id: g.ejercito ?? 'todos',
    nombre: g.ejercito === null || grupos.length === 1 ? undefined : nombreDeGrupo(g.ejercito),
    titulos: g.reglas.map((r) => ({ id: r.slug, nombre: nombreVisible(r), dato: r.sourcePage ? `${tx('pág.', 'p.')} ${r.sourcePage}` : undefined })),
  }));

  // Ir a un título: si está en un grupo plegado, abrirlo. Se mueve acá y no por
  // el hash, para que elegir dos veces el mismo también lleve.
  const irA = (slug: string) => {
    void navigate(`#${slug}`, { replace: true });
    requestAnimationFrame(() => {
      const destino = document.getElementById(slug);
      destino?.closest('details')?.setAttribute('open', '');
      destino?.scrollIntoView();
    });
  };
  const i = capitulos.indexOf(capitulo);
  const anterior = capitulos[i - 1];
  const siguiente = i >= 0 ? capitulos[i + 1] : undefined;

  return (
    <CodexLayout
      barra={
        <BarraDelLibro
          ruta={[
            { label: tx('Reglamento', 'Rulebook'), to: '/libro' },
            ...(leyendo ? [{ label: titulo, to: `/libro/${capitulo}` }] : []),
          ]}
          actual={leyendo ? nombreVisible(leyendo) : titulo}
          indice={<IndiceDeTitulos titulo={titulo} grupos={titulos} actual={leyendo?.slug} onElegir={irA} />}
        />
      }
      titulo={titulo}
      descripcion={tx(`${titulo}: capítulo del reglamento de The Old World.`, `${titulo}: a chapter of The Old World rulebook.`)}
    >
      <div className="codex-narrow codex-libro" ref={hoja}>
        <h1 className="mt-6 font-serif text-3xl leading-tight md:text-5xl">{titulo}</h1>
        {esGuia(capitulo) && (
          <p className="mt-2 flex items-center gap-2 text-sm codex-muted">
            <EtiquetaGuia />
            {tx('Cómo organizar partidas: no son reglas de la batalla.', 'How to organise games: not battle rules.')}
          </p>
        )}
        <hr className="codex-divider-accent my-4" />

        {error && <p>{error}</p>}
        {!error && !reglas && <p className="codex-muted">{tx('Cargando…', 'Loading…')}</p>}
        <AvisoDeCache motivo={motivo} enCache={reglas?.length ?? 0} />
        {reglas?.length === 0 && (
          <p>
            {motivo
              ? tx('Este capítulo no está guardado en el dispositivo.', 'This chapter is not saved on this device.')
              : tx('Ese capítulo no está en el reglamento.', 'That chapter is not in the rulebook.')}
          </p>
        )}

        {grupos.map((g) => {
          const contenido = g.reglas.map((r) => (
            <UnaRegla key={r.slug} regla={r} capitulo={capitulo} titulo={titulo} onEnlace={setEnlace} />
          ));
          // Un capítulo de un solo grupo no necesita decir de quién es.
          if (g.ejercito === null || grupos.length === 1) return <div key="todos">{contenido}</div>;
          return (
            <details key={g.ejercito} className="codex-grupo">
              <summary>
                {nombreDeGrupo(g.ejercito)}
                <span className="codex-muted">{g.reglas.length}</span>
              </summary>
              {contenido}
            </details>
          );
        })}

        {enlace && <VentanaDeEnlace destinos={enlace} onClose={() => setEnlace(null)} />}

        {reglas && (anterior || siguiente) && (
          <nav className="codex-pasar codex-no-print" aria-label={tx('Capítulos', 'Chapters')}>
            {anterior && (
              <Link to={`/libro/${anterior}`}>
                <span className="codex-muted">{tx('Anterior', 'Previous')}</span>
                {etiqueta(anterior)}
              </Link>
            )}
            {siguiente && (
              <Link to={`/libro/${siguiente}`} className="ml-auto text-right">
                <span className="codex-muted">{tx('Siguiente', 'Next')}</span>
                {etiqueta(siguiente)}
              </Link>
            )}
          </nav>
        )}
      </div>
    </CodexLayout>
  );
}

function UnaRegla({
  regla: r,
  capitulo,
  titulo,
  onEnlace,
}: {
  regla: CodexRule;
  capitulo: string;
  titulo: string;
  onEnlace: (destinos: Destino[]) => void;
}) {
  const visibles = useEnlacesVisibles((s) => s.visibles);
  const es = lang() === 'es';
  const lista = useMemo(
    () =>
      visibles
        ? patrones(
            (r.enlaces ?? []).map((d) => ({ slug: d.slug, nombre: (es && d.nameEs) || d.name, capitulo: d.ruleType })),
          )
        : [],
    [visibles, es, r.enlaces],
  );
  return (
    <article id={r.slug}>
      <h2>
        <Link
          to={`/reglas/${r.slug}`}
          state={{ desde: { to: `/libro/${capitulo}#${r.slug}`, label: titulo } }}
        >
          {nombreVisible(r)}
        </Link>
        {r.sourcePage && (
          <span className="codex-muted">
            {tx('pág.', 'p.')} {r.sourcePage}
          </span>
        )}
      </h2>
      <ErratasDeRegla aclaraciones={r.rulings} />
      <TextoDeRegla texto={textoVisible(r)} formato={r.format} enlaces={{ patrones: lista, onEnlace }} />
      <Figuras figuras={r.figures} />
      <PreguntasDeRegla aclaraciones={r.rulings} />
    </article>
  );
}

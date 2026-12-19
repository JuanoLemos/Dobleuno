/** /libro — el índice del reglamento, para leerlo de corrido. */
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { armarLibro, esGuia } from '@dobleuno/shared';

import { CodexLayout } from '../components/codex/CodexLayout.js';
import { AvisoDeCache } from '../components/codex/AvisoDeCache.js';
import { BarraDelLibro } from '../components/codex/BarraDelLibro.js';
import { EtiquetaGuia } from '../components/codex/EtiquetaGuia.js';
import { IndiceDeTitulos } from '../components/codex/IndiceDeTitulos.js';
import { listarCapitulos, nombreVisible, type Faceta, type MotivoDeCache } from '../lib/codex-api.js';
import { etiqueta } from '../lib/etiquetas.js';
import { tx } from '../lib/idioma.js';
import { leerMarcador, nombreDeParte } from '../lib/libro.js';
import { Espera } from '../components/ui/Espera.js';

export function Libro() {
  const [secciones, setSecciones] = useState<Faceta[] | null>(null);
  const [motivo, setMotivo] = useState<MotivoDeCache | undefined>();
  const marcador = leerMarcador();
  const navigate = useNavigate();

  useEffect(() => {
    void listarCapitulos().then((r) => {
      setSecciones(r.capitulos);
      setMotivo(r.motivo);
    });
  }, []);

  const cuantas = new Map(secciones?.map((s) => [s.valor, s.count]));
  const partes = armarLibro([...cuantas.keys()]);

  return (
    <CodexLayout
      barra={
        <BarraDelLibro
          ruta={[{ label: tx('Inicio', 'Home'), to: '/' }]}
          actual={tx('Reglamento', 'Rulebook')}
          indice={
            <IndiceDeTitulos
              titulo={tx('Capítulos', 'Chapters')}
              grupos={partes.map((p) => ({
                id: p.id,
                nombre: nombreDeParte(p.id),
                abierto: true,
                titulos: p.capitulos.map((c) => ({ id: c, nombre: etiqueta(c), dato: cuantas.get(c), guia: esGuia(c) })),
              }))}
              onElegir={(c) => navigate(`/libro/${c}`)}
            />
          }
        />
      }
      titulo={tx('Reglamento', 'Rulebook')}
      descripcion={tx('El reglamento de The Old World, capítulo por capítulo.', 'The Old World rulebook, chapter by chapter.')}
    >
      <div className="codex-narrow py-6">
        <h1 className="font-serif text-3xl md:text-5xl">{tx('Reglamento', 'Rulebook')}</h1>
        <p className="mt-2 codex-muted">
          {tx('Para leer de corrido. Si buscás una regla puntual, ', 'To read from start to finish. For a specific rule, ')}
          <Link to="/reglas">{tx('usá el buscador', 'use the search')}</Link>.
        </p>

        {marcador && (
          <Link to={`/libro/${marcador.capitulo}#${marcador.regla}`} className="codex-seguir">
            <span className="codex-muted">{tx('Seguir leyendo', 'Keep reading')}</span>
            <strong>{nombreVisible(marcador)}</strong>
            <span className="codex-muted">{etiqueta(marcador.capitulo)}</span>
          </Link>
        )}

        <AvisoDeCache motivo={motivo} enCache={secciones?.length ?? 0} />
        {!secciones && <p className="mt-6 codex-muted"><Espera /></p>}
        {secciones?.length === 0 && (
          <p className="mt-6">
            {tx('El reglamento no está disponible ahora. Probá de nuevo con conexión.', 'The rulebook is not available right now. Try again with a connection.')}
          </p>
        )}

        {partes.map((p) => (
          <section key={p.id} className="codex-seccion mt-8">
            <h2>{nombreDeParte(p.id)}</h2>
            <ul className="codex-indice">
              {p.capitulos.map((c) => (
                <li key={c}>
                  <Link to={`/libro/${c}`}>
                    <span className="flex items-center gap-2">
                      {etiqueta(c)}
                      {esGuia(c) && <EtiquetaGuia />}
                    </span>
                    <span className="codex-muted">{cuantas.get(c)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </CodexLayout>
  );
}

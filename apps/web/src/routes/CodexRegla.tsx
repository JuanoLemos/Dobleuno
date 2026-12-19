/**
 * /reglas/:slug — una regla especial.
 *
 * Además del texto muestra las reglas relacionadas que el sitio declara
 * (`related`): en el reglamento, "Impact Hits" manda a "Thunderstomp" y a
 * "Stomp Attacks", y saltar entre ellas es la mitad de consultar una regla.
 */
import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';

import { CodexLayout } from '../components/codex/CodexLayout.js';
import { Aclaraciones } from '../components/codex/Aclaraciones.js';
import { AccionesDeRegla } from '../components/codex/AccionesDeRegla.js';
import { TextoDeRegla } from '../components/codex/TextoDeRegla.js';
import { Figuras } from '../components/codex/Figuras.js';
import { FichaCodex } from '../components/codex/FichaCodex.js';
import {
  obtenerRegla,
  nombreVisible,
  textoOriginal,
  textoVisible,
  type CodexRule,
} from '../lib/codex-api.js';
import { etiqueta } from '../lib/etiquetas.js';
import { tx } from '../lib/idioma.js';
import { Espera } from '../components/ui/Espera.js';
import { vinetaDe } from '../lib/vinetas.js';

/** La meta description: una línea, sin saltos, cortada en seco. */
function resumen(texto: string): string {
  return `${texto.replace(/\s+/g, ' ').slice(0, 150)}…`;
}

export function CodexRegla() {
  const { slug = '' } = useParams();
  // Quien llega desde la ficha de una unidad quiere volver a esa unidad.
  const desde = (useLocation().state as { desde?: { to: string; label: string } } | null)?.desde;
  const [regla, setRegla] = useState<CodexRule | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    void obtenerRegla(slug)
      .then((r) => {
        if (!cancelado) setRegla(r);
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
      <CodexLayout titulo={tx('Regla', 'Rule')} descripcion={tx('Una regla especial de Warhammer: The Old World.', 'A special rule from Warhammer: The Old World.')}>
        <div className="codex-narrow py-12 text-sm codex-muted"><Espera /></div>
      </CodexLayout>
    );
  }

  if (!regla) {
    return (
      <CodexLayout titulo={tx('Regla no encontrada', 'Rule not found')} descripcion={tx('Esa regla no está en el Codex.', 'That rule is not in the Codex.')}>
        <div className="codex-narrow py-12">
          <h1 className="font-serif text-3xl">{tx('Esa regla no está en el Codex.', 'That rule is not in the Codex.')}</h1>
          <p className="mt-2 text-sm codex-muted">
            {tx('Puede que haya cambiado de dirección en el sitio de origen.', 'Its address may have changed on the source site.')}
          </p>
          <Link to="/reglas" className="codex-cta-ghost mt-6 inline-block">
            {tx('Ver todas las reglas', 'See all rules')}
          </Link>
        </div>
      </CodexLayout>
    );
  }

  const nombre = nombreVisible(regla);
  const relacionadas = regla.relatedRules ?? [];

  return (
    <CodexLayout titulo={nombre} descripcion={resumen(textoVisible(regla))}>
      <FichaCodex
        volver={desde}
        ruta={[
          { label: tx('Reglamento', 'Rulebook'), to: '/libro' },
          ...(regla.ruleType ? [{ label: etiqueta(regla.ruleType), to: `/libro/${regla.ruleType}` }] : []),
        ]}
        nombre={nombre}
        cuerpo={textoVisible(regla)}
        formato={regla.format}
        original={textoOriginal(regla) ? { nombre: regla.name, texto: regla.description } : null}
        fuente={{ page: regla.sourcePage, url: regla.sourceUrl }}
        enlaces={regla.enlaces}
        vineta={vinetaDe(regla.slug)}
      >
        <Figuras figuras={regla.figures} />
        <AccionesDeRegla regla={regla} conTexto />
        {(regla.explainedBy ?? []).map((r) => (
          <section key={r.slug} className="codex-seccion mb-6">
            <h2>
              <Link to={`/reglas/${r.slug}`}>{nombreVisible(r)}</Link>
            </h2>
            <TextoDeRegla texto={textoVisible(r)} formato={r.format} />
            <Figuras figuras={r.figures} />
          </section>
        ))}
        <Aclaraciones aclaraciones={regla.rulings} />
        {regla.ruleType && (
          <p className="codex-no-print my-6">
            <Link to={`/libro/${regla.ruleType}#${regla.slug}`}>
              {tx('Leerla en su capítulo', 'Read it in its chapter')}
            </Link>
          </p>
        )}
        {relacionadas.length > 0 && (
          <section className="codex-no-print mb-8">
            <p className="codex-label mb-2">{tx('Reglas relacionadas', 'Related rules')}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {relacionadas.map((r) => (
                <Link key={r.slug} to={`/reglas/${r.slug}`}>
                  {nombreVisible(r)}
                </Link>
              ))}
            </div>
          </section>
        )}
      </FichaCodex>
    </CodexLayout>
  );
}

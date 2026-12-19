/** /favoritos — las reglas marcadas con la estrella, por capítulo. */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { CodexLayout } from '../components/codex/CodexLayout.js';
import { CodexRuleCard } from '../components/codex/CodexRuleCard.js';
import { nombreVisible, traerFavoritas, type CodexRule } from '../lib/codex-api.js';
import { etiqueta } from '../lib/etiquetas.js';
import { localeActual, tx } from '../lib/idioma.js';
import { useReglasGuardadas } from '../lib/reglas-guardadas.js';
import { Espera } from '../components/ui/Espera.js';

export function Favoritos() {
  const favoritas = useReglasGuardadas((s) => s.favoritas);
  const [reglas, setReglas] = useState<CodexRule[] | null>(null);

  useEffect(() => {
    let cancelado = false;
    void traerFavoritas(favoritas).then((todas) => {
      if (!cancelado) setReglas(todas);
    });
    return () => {
      cancelado = true;
    };
  }, [favoritas]);

  const porCapitulo = new Map<string, CodexRule[]>();
  for (const r of reglas ?? []) {
    const capitulo = r.ruleType ? etiqueta(r.ruleType) : tx('Otras', 'Other');
    porCapitulo.set(capitulo, [...(porCapitulo.get(capitulo) ?? []), r]);
  }
  const orden = (a: string, b: string): number => a.localeCompare(b, localeActual());

  return (
    <CodexLayout
      titulo={tx('Favoritos', 'Favourites')}
      descripcion={tx('Las reglas que guardaste para tener a mano.', 'The rules you saved to keep at hand.')}
    >
      <section className="codex-wide pt-6 md:pt-12">
        <h1 className="font-serif text-3xl leading-tight md:text-5xl">{tx('Favoritos', 'Favourites')}</h1>

        {favoritas.length === 0 ? (
          <div className="mt-4">
            <p>
              {tx(
                'Todavía no guardaste ninguna regla. Tocá la estrella de una regla para tenerla acá, también sin señal.',
                'You have not saved any rules yet. Tap the star on a rule to keep it here, offline too.',
              )}
            </p>
            <Link to="/reglas" className="codex-boton mt-4">
              {tx('Buscar una regla', 'Look up a rule')}
            </Link>
          </div>
        ) : reglas === null ? (
          <p className="mt-4 codex-muted"><Espera /></p>
        ) : (
          [...porCapitulo]
            .sort(([a], [b]) => orden(a, b))
            .map(([capitulo, suyas]) => (
              <section key={capitulo} className="codex-seccion">
                <h2>{capitulo}</h2>
                <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
                  {suyas
                    .sort((a, b) => orden(nombreVisible(a), nombreVisible(b)))
                    .map((r) => (
                      <CodexRuleCard key={r.slug} rule={r} />
                    ))}
                </div>
              </section>
            ))
        )}
      </section>
    </CodexLayout>
  );
}

/**
 * /sobre — qué es el Codex, cómo se arma y bajo qué términos.
 *
 * Port de portal/src/pages/sobre.astro, con el pipeline actualizado (el texto
 * viejo describía el mirror de HTML que nunca funcionó) y con el disclaimer de
 * Games Workshop que doc/legal/ANALISIS-LICENCIAS-COMPLIANCE.md venía pidiendo
 * desde la Ola 6 y no estaba en ninguna pantalla.
 */
import { useEffect, useState } from 'react';

import { CodexLayout } from '../components/codex/CodexLayout.js';
import { Sigil } from '../components/Sigil.js';
import { statsDelCodex, type CodexStats } from '../lib/codex-api.js';
import { tx } from '../lib/idioma.js';

/**
 * Qué está en español y qué no, con los números de la base.
 *
 * Dice los números en vez de un adjetivo: el estado del corpus nunca es "todo
 * traducido" o "nada traducido", y callarse se lee como lo primero.
 */
function EstadoDeTraduccion({ stats }: { stats: CodexStats }) {
  const total = stats.rules + stats.items + stats.units;
  const traducidas = stats.rulesTranslated + stats.itemsTranslated + stats.unitsTranslated;

  if (traducidas === 0) {
    return (
      <p className="mt-4 text-sm codex-muted">
        {tx(
          'Por ahora el contenido está sólo en inglés.',
          'For now the content is only available in English.',
        )}
      </p>
    );
  }

  return (
    <p className="mt-4 text-sm codex-muted">
      {tx(
        `Hay ${traducidas} de ${total} fichas en español. La traducción es automática y no está revisada a mano: ante una duda de interpretación, manda el original en inglés, que está al pie de cada regla y de cada objeto.`,
        `You are reading the original English text. ${traducidas} of ${total} entries are also available in Spanish, machine translated.`,
      )}
    </p>
  );
}

export function Sobre() {
  const [stats, setStats] = useState<CodexStats | null>(null);

  useEffect(() => {
    void statsDelCodex().then(setStats);
  }, []);

  const origen = (
    <a href="https://tow.whfb.app" rel="noopener noreferrer" target="_blank">
      tow.whfb.app
    </a>
  );
  const repositorio = (
    <a href="https://github.com/JuanoLemos/Dobleuno" rel="noopener noreferrer" target="_blank">
      GitHub
    </a>
  );

  return (
    <CodexLayout
      titulo={tx('Sobre', 'About')}
      descripcion={tx(
        'Qué es el Codex de dobleUno, cómo se arma y bajo qué términos.',
        'What the dobleUno Codex is, how it is built and under what terms.',
      )}
    >
      <section className="codex-narrow py-6 md:py-12">
        <h1 className="mb-4 font-serif text-4xl leading-tight md:text-5xl">
          {tx('Qué es esto', 'What this is')}
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed">
          {tx(
            'El Codex es el reglamento de Warhammer: The Old World, para buscar y recorrer desde dobleUno. Encontrás una regla, la leés y la tenés a mano al lado de la mesa, aunque no haya señal.',
            'The Codex is the Warhammer: The Old World rulebook, ready to search and browse from dobleUno. Find a rule, read it and keep it at hand next to the table, even offline.',
          )}
        </p>
        <hr className="codex-divider-accent mt-6" />

        {stats && (
          <dl className="mt-8 grid grid-cols-3 gap-2 text-center sm:gap-4">
            {[
              { nombre: tx('Reglas', 'Rules'), n: stats.rules },
              { nombre: tx('Objetos', 'Items'), n: stats.items },
              { nombre: tx('Unidades', 'Units'), n: stats.units },
            ].map(({ nombre, n }) => (
              <div
                key={nombre}
                className="border p-2 sm:p-4"
                style={{ borderColor: 'var(--codex-border)' }}
              >
                <dt className="codex-label">{nombre}</dt>
                <dd className="font-mono text-2xl codex-accent">{n}</dd>
              </div>
            ))}
          </dl>
        )}

        {stats && <EstadoDeTraduccion stats={stats} />}

        <h2 className="mb-3 mt-10 font-serif text-2xl">{tx('Cómo se arma', 'How it is built')}</h2>
        <ol className="list-decimal space-y-2 pl-6">
          <li>
            {tx(
              <>
                Un programa lee {origen}, un sitio de la comunidad que reproduce las publicaciones
                oficiales. Respeta las reglas que el sitio fija para los robots y espera entre página
                y página.
              </>,
              <>
                A program reads {origen}, a community site that reproduces the official publications.
                It follows the rules the site sets for robots and waits between pages.
              </>,
            )}
          </li>
          <li>
            {tx(
              'Otro ordena lo que bajó y controla que no falte nada antes de seguir.',
              'Another one organises what was downloaded and checks nothing is missing before going on.',
            )}
          </li>
          <li>
            {tx(
              'Reglas, objetos y unidades se traducen al español, con un glosario único para que cada regla se llame igual en todas las fichas.',
              'Rules, items and units are translated into Spanish, with a single glossary so that each rule has the same name everywhere.',
            )}
          </li>
          <li>
            {tx(
              'Lo que vas abriendo queda guardado en tu dispositivo para leerlo sin conexión.',
              'Whatever you open is saved on your device to read offline.',
            )}
          </li>
        </ol>

        <h2 className="mb-3 mt-8 font-serif text-2xl">{tx('Qué no es', 'What it is not')}</h2>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            {tx(
              'No es oficial: no tiene relación con Games Workshop ni su respaldo.',
              'It is not official: it is not affiliated with or endorsed by Games Workshop.',
            )}
          </li>
          <li>
            {tx(
              'No reemplaza al reglamento. Verificá siempre contra la publicación oficial y sus erratas, sobre todo en un torneo.',
              'It does not replace the rulebook. Always check the official publication and its errata, especially at a tournament.',
            )}
          </li>
          <li>
            {tx(
              <>No es perfecto. Si ves un error, avisá en {repositorio}.</>,
              <>It is not perfect. If you see a mistake, report it on {repositorio}.</>,
            )}
          </li>
        </ul>

        <h2 className="mb-3 mt-8 font-serif text-2xl">
          {tx('Licencia y atribución', 'Licence and attribution')}
        </h2>
        <p>
          {tx(
            <>
              El código de dobleUno se distribuye bajo{' '}
              <strong className="codex-accent">CC BY 4.0</strong>.
            </>,
            <>
              dobleUno&apos;s code is distributed under{' '}
              <strong className="codex-accent">CC BY 4.0</strong>.
            </>,
          )}
        </p>
        <p className="mt-2">
          {tx(
            'Esa licencia no alcanza al contenido de las reglas, que viene de tow.whfb.app y reproduce publicaciones de Games Workshop. Se usa sin fines comerciales, y todos los derechos son de Games Workshop Limited.',
            'That licence does not cover the rules content, which comes from tow.whfb.app and reproduces Games Workshop publications. It is used non-commercially, and all rights belong to Games Workshop Limited.',
          )}
        </p>

        <div className="mt-12 text-center">
          <Sigil size="full" className="inline-block" />
        </div>
      </section>
    </CodexLayout>
  );
}

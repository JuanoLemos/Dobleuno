/**
 * Aclaraciones — las erratas y preguntas oficiales que hablan de una ficha.
 *
 * Casi todas las erratas ya están aplicadas en el texto de arriba: acá se ve qué
 * cambió, para quien tiene el libro impreso. Las preguntas no están en ningún
 * otro lado.
 */
import { tx } from '../../lib/idioma.js';
import { aclaracionVisible, type Aclaracion } from '../../lib/aclaraciones-api.js';

export function Aclaraciones({ aclaraciones }: { aclaraciones?: Aclaracion[] }) {
  if (!aclaraciones?.length) return null;
  const erratas = aclaraciones.filter((a) => a.kind === 'errata');
  const preguntas = aclaraciones.filter((a) => a.kind === 'faq');
  return (
    <>
      {preguntas.length > 0 && (
        <section className="codex-seccion mb-6">
          <h2>{tx('Preguntas oficiales', 'Official questions')}</h2>
          {preguntas.map((a) => (
            <FichaDeAclaracion key={a.id} aclaracion={a} />
          ))}
        </section>
      )}
      {erratas.length > 0 && (
        <section className="codex-seccion mb-6">
          <h2>{tx('Erratas', 'Errata')}</h2>
          <p className="mt-1 text-sm codex-muted">
            {tx('Corrigen el libro impreso. Casi todas ya están aplicadas en los textos de la app.', 'They correct the printed book. Almost all are already applied in the app.')}
          </p>
          {erratas.map((a) => (
            <FichaDeAclaracion key={a.id} aclaracion={a} />
          ))}
        </section>
      )}
    </>
  );
}

export function FichaDeAclaracion({ aclaracion }: { aclaracion: Aclaracion }) {
  const { titulo, texto } = aclaracionVisible(aclaracion);
  return (
    <article className="codex-aclaracion">
      <h3>{titulo}</h3>
      <p className="whitespace-pre-line leading-relaxed">{texto}</p>
    </article>
  );
}

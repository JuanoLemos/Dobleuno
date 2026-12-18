/**
 * Las erratas y preguntas oficiales de una regla, dentro del libro.
 *
 * El texto de la app ya trae aplicadas las erratas: acá se avisa que la regla
 * fue corregida y se puede ver qué cambió respecto del libro impreso. Las
 * preguntas oficiales quedan plegadas debajo del texto.
 */
import { aclaracionVisible, type Aclaracion } from '../../lib/aclaraciones-api.js';
import { tx } from '../../lib/idioma.js';

/** "Official … FAQ & Errata - Version 1.5.3" → "v1.5.3". */
function version(documento: string): string {
  const v = /version\s*([\d.]+)/i.exec(documento)?.[1];
  return v ? `v${v}` : documento;
}

export function ErratasDeRegla({ aclaraciones }: { aclaraciones?: Aclaracion[] }) {
  const erratas = aclaraciones?.filter((a) => a.kind === 'errata') ?? [];
  if (erratas.length === 0) return null;
  return (
    <details className="codex-oficial codex-oficial-errata">
      <summary>
        <span className="codex-sello">{tx('Errata', 'Errata')}</span>
        <span>{tx('Corregida · ver qué cambió', 'Corrected · see what changed')}</span>
      </summary>
      <p className="codex-muted text-sm">
        {tx(
          'El texto de abajo ya tiene aplicada la corrección oficial. Esto es lo que cambió respecto del libro impreso:',
          'The text below already has the official correction. This is what changed from the printed book:',
        )}
      </p>
      {erratas.map((a) => {
        const { titulo, texto } = aclaracionVisible(a);
        return (
          <div key={a.id} className="codex-oficial-item">
            <b>
              {titulo} <span className="codex-muted">· {version(a.document)}</span>
            </b>
            <p className="whitespace-pre-line">{texto}</p>
          </div>
        );
      })}
    </details>
  );
}

export function PreguntasDeRegla({ aclaraciones }: { aclaraciones?: Aclaracion[] }) {
  const preguntas = aclaraciones?.filter((a) => a.kind === 'faq') ?? [];
  if (preguntas.length === 0) return null;
  return (
    <details className="codex-oficial">
      <summary>
        <span className="codex-sello">FAQ</span>
        <span>
          {preguntas.length === 1
            ? tx('1 pregunta oficial', '1 official question')
            : tx(`${preguntas.length} preguntas oficiales`, `${preguntas.length} official questions`)}
        </span>
      </summary>
      {preguntas.map((a) => {
        const { titulo, texto } = aclaracionVisible(a);
        return (
          <div key={a.id} className="codex-oficial-item">
            <b>{titulo}</b>
            <p className="whitespace-pre-line">{texto}</p>
            <small className="codex-muted">{version(a.document)}</small>
          </div>
        );
      })}
    </details>
  );
}

/** El texto de una ficha, con su estructura: ver lib/formato.ts. */
import { Fragment } from 'react';
import { Link } from 'react-router-dom';

import { armarBloques, partirEncabezado, partirImportante, type Bloque } from '../../lib/formato.js';
import { tx } from '../../lib/idioma.js';

export function TextoDeRegla({ texto, formato }: { texto: string; formato?: string[] }) {
  return (
    <div className="codex-texto">
      {armarBloques(texto, formato).map((b, i) => (
        <UnBloque key={i} bloque={b} />
      ))}
    </div>
  );
}

function UnBloque({ bloque: b }: { bloque: Bloque }) {
  switch (b.tipo) {
    case 'titulo':
      return <h3>{b.texto}</h3>;
    case 'ambientacion':
      return <p className="codex-ambientacion">{b.texto}</p>;
    case 'aclaracion':
      return (
        <aside className="codex-nota-regla">
          <b>{tx('Nota', 'Note')}</b>
          <p>
            <Prosa texto={b.texto.replace(/^notas?:\s*/i, '')} />
          </p>
        </aside>
      );
    case 'ejemplo':
      return (
        <aside className="codex-ejemplo">
          <p>
            <Prosa texto={b.texto} />
          </p>
        </aside>
      );
    case 'nota':
      return <Nota texto={b.texto} />;
    case 'lista': {
      const Lista = b.numerada ? 'ol' : 'ul';
      return (
        <Lista>
          {b.items.map((t, i) => (
            <li key={i}>
              <Prosa texto={t} />
            </li>
          ))}
        </Lista>
      );
    }
    case 'tabla':
      return (
        <div className="codex-tabla">
          <table>
            {b.encabezado.length > 0 && (
              <thead>
                <tr>
                  {b.encabezado.map((c, i) => (
                    <th key={i} scope="col">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {b.filas.map((f, i) => (
                <tr key={i}>
                  {f.map((c, j) => (
                    <td key={j}>{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'perfil':
      return (
        <section className="codex-arma">
          <h3>{b.nombre}</h3>
          <dl>
            {b.valores.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                {/* El libro pone un asterisco cuando el valor sale de las notas. */}
                <dd>{v === '*' ? <small>{tx('ver abajo', 'see below')}</small> : v}</dd>
              </div>
            ))}
          </dl>
          {b.reglas.length > 0 && (
            <ul>
              {b.reglas.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          )}
        </section>
      );
    default:
      return (
        <p>
          <Prosa texto={b.texto} />
        </p>
      );
  }
}

function Prosa({ texto }: { texto: string }) {
  const [encabezado, resto] = partirEncabezado(texto);
  return (
    <>
      {encabezado && <b>{encabezado}</b>}
      {partirImportante(resto).map((t, i) =>
        i % 2 === 1 ? <strong key={i}>{t}</strong> : <Fragment key={i}>{t}</Fragment>,
      )}
    </>
  );
}

/** Los asteriscos propios del reglamento, con lo que quieren decir. */
function Nota({ texto }: { texto: string }) {
  if (/^\*\s*(?:extremadamente común|muy común|extremely common|very common)/i.test(texto)) {
    return (
      <p className="codex-nota">
        <b>{texto.replace(/^\*\s*/, '')}.</b>{' '}
        {tx(
          'Se puede comprar junto con otros objetos de su categoría, y repetir cuantas veces quieras en el ejército.',
          'It can be bought alongside other items of its category, and repeated any number of times in the army.',
        )}{' '}
        <Link to="/reglas/extremely-common-magic-items">{tx('Ver la regla', 'See the rule')}</Link>
      </p>
    );
  }
  if (/^\*\s*(?:regla de duplicación|rule of duplication|duplication rule)/i.test(texto)) {
    return (
      <p className="codex-nota">
        <b>{texto.replace(/^\*\s*/, '')}.</b>{' '}
        {tx(
          'Esta runa se puede repetir en el mismo objeto, y sus efectos se suman.',
          'This rune can be repeated on the same item, and its effects add up.',
        )}{' '}
        <Link to="/reglas/rules-of-the-runes">{tx('Ver la regla', 'See the rule')}</Link>
      </p>
    );
  }
  return <p className="codex-nota">{texto}</p>;
}

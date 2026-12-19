/**
 * /items/:slug — un item mágico.
 *
 * Los `itemTypes` son las listas de ejército donde el item está disponible
 * ('empire-of-man-magic-items-type', …). Van como tags porque son ellas las que
 * deciden si entra o no en una lista, más que el `type`.
 */
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { CodexLayout } from '../components/codex/CodexLayout.js';
import { Aclaraciones } from '../components/codex/Aclaraciones.js';
import { FichaCodex } from '../components/codex/FichaCodex.js';
import {
  obtenerItem,
  nombreVisible,
  textoOriginal,
  textoVisible,
  type CodexItem as Item,
} from '../lib/codex-api.js';
import { etiqueta } from '../lib/etiquetas.js';
import { tx } from '../lib/idioma.js';
import { Espera } from '../components/ui/Espera.js';

/** La meta description: una línea, sin saltos, cortada en seco. */
function resumen(texto: string): string {
  return `${texto.replace(/\s+/g, ' ').slice(0, 150)}…`;
}

export function CodexItem() {
  const { slug = '' } = useParams();
  const [item, setItem] = useState<Item | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    void obtenerItem(slug)
      .then((i) => {
        if (!cancelado) setItem(i);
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
      <CodexLayout titulo={tx('Objeto mágico', 'Magic item')} descripcion={tx('Un objeto mágico de Warhammer: The Old World.', 'A magic item from Warhammer: The Old World.')}>
        <div className="codex-narrow py-12 text-sm codex-muted"><Espera /></div>
      </CodexLayout>
    );
  }

  if (!item) {
    return (
      <CodexLayout titulo={tx('Objeto no encontrado', 'Item not found')} descripcion={tx('Ese objeto no está en el Codex.', 'That item is not in the Codex.')}>
        <div className="codex-narrow py-12">
          <h1 className="font-serif text-3xl">{tx('Ese objeto no está en el Codex.', 'That item is not in the Codex.')}</h1>
          <Link to="/items" className="codex-cta-ghost mt-6 inline-block">
            {tx('Ver todos los objetos', 'See all items')}
          </Link>
        </div>
      </CodexLayout>
    );
  }

  const nombre = nombreVisible(item);

  return (
    <CodexLayout titulo={nombre} descripcion={resumen(textoVisible(item))}>
      <FichaCodex
        ruta={[
          { label: tx('Objetos', 'Items'), to: '/items' },
          ...(item.type
            ? [{ label: etiqueta(item.type), to: `/items?cat=${encodeURIComponent(item.type)}` }]
            : []),
        ]}
        nombre={nombre}
        tags={
          item.cost > 0 && (
            <span className="codex-accent">
              {item.cost} {tx('puntos', 'points')}
            </span>
          )
        }
        cuerpo={textoVisible(item)}
        formato={item.format}
        original={textoOriginal(item) ? { nombre: item.name, texto: item.description } : null}
        fuente={{ page: item.sourcePage, url: item.sourceUrl }}
      >
        <Aclaraciones aclaraciones={item.rulings} />
        {item.itemTypes.length > 0 && (
          <section className="codex-no-print mb-8">
            <p className="codex-label mb-2">{tx('Disponible en las listas de', 'Available to the lists of')}</p>
            <div className="flex flex-wrap gap-2">
              {item.itemTypes.map((t) => (
                <Link key={t} to={`/items?fam=${encodeURIComponent(t)}`} className="codex-tag">
                  {etiqueta(t)}
                </Link>
              ))}
            </div>
          </section>
        )}
      </FichaCodex>
    </CodexLayout>
  );
}

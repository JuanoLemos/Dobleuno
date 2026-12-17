/**
 * FichaEnVentana — una regla o un objeto, sin salir de donde se está.
 *
 * El enlace a la ficha completa abre otra pestaña: salir de una lista a medio
 * armar perdería lo que no se guardó.
 */
import { useEffect, useState } from 'react';

import { Aclaraciones } from './Aclaraciones.js';
import { Ventana } from './Ventana.js';
import {
  nombreVisible,
  obtenerItem,
  obtenerRegla,
  textoVisible,
  type CodexItem,
  type CodexRule,
} from '../../lib/codex-api.js';
import { mensajeDeError } from '../../lib/errores.js';
import { tx } from '../../lib/idioma.js';

export interface FichaPedida {
  tipo: 'regla' | 'objeto';
  slug: string;
  nombre: string;
}

export function FichaEnVentana({ ficha, onClose }: { ficha: FichaPedida; onClose: () => void }) {
  const [dato, setDato] = useState<CodexRule | CodexItem | null>(null);
  const [aviso, setAviso] = useState<string | null>(tx('Cargando…', 'Loading…'));

  useEffect(() => {
    let cancelado = false;
    void (ficha.tipo === 'regla' ? obtenerRegla(ficha.slug) : obtenerItem(ficha.slug))
      .then((d) => {
        if (cancelado) return;
        setDato(d);
        setAviso(
          d ? null : tx('No está en el reglamento cargado.', 'It is not in the loaded rulebook.'),
        );
      })
      .catch((err: unknown) => {
        if (!cancelado) setAviso(mensajeDeError(err));
      });
    return () => {
      cancelado = true;
    };
  }, [ficha.tipo, ficha.slug]);

  const desarrollan = (dato && 'explainedBy' in dato && dato.explainedBy) || [];

  return (
    <Ventana titulo={dato ? nombreVisible(dato) : ficha.nombre} onClose={onClose}>
      {aviso && <p className="codex-muted">{aviso}</p>}
      {dato && <p className="whitespace-pre-line leading-relaxed">{textoVisible(dato)}</p>}
      {desarrollan.map((r) => (
        <section key={r.slug} className="codex-seccion">
          <h3 className="text-xl">{nombreVisible(r)}</h3>
          <p className="mt-2 whitespace-pre-line leading-relaxed">{textoVisible(r)}</p>
        </section>
      ))}
      <Aclaraciones aclaraciones={dato?.rulings} />
      {dato && (
        <a
          href={`/${ficha.tipo === 'regla' ? 'reglas' : 'items'}/${ficha.slug}`}
          target="_blank"
          rel="noopener"
          className="codex-volver mt-4"
        >
          {tx('Abrir la ficha completa', 'Open the full entry')}
        </a>
      )}
    </Ventana>
  );
}

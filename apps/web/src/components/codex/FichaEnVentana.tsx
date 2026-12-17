/**
 * FichaEnVentana — una regla o un objeto, sin salir de donde se está.
 *
 * El enlace a la ficha completa abre otra pestaña: salir de una lista a medio
 * armar perdería lo que no se guardó.
 */
import { useEffect, useState } from 'react';

import { Aclaraciones } from './Aclaraciones.js';
import { TextoDeRegla } from './TextoDeRegla.js';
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
  /** El texto a mostrar si la ficha no se puede traer. */
  respaldo?: string;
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
          d || ficha.respaldo ? null : tx('No está en el reglamento cargado.', 'It is not in the loaded rulebook.'),
        );
      })
      .catch((err: unknown) => {
        if (!cancelado) setAviso(ficha.respaldo ? null : mensajeDeError(err));
      });
    return () => {
      cancelado = true;
    };
  }, [ficha.tipo, ficha.slug, ficha.respaldo]);

  const desarrollan = (dato && 'explainedBy' in dato && dato.explainedBy) || [];

  return (
    <Ventana titulo={dato ? nombreVisible(dato) : ficha.nombre} onClose={onClose}>
      {aviso && <p className="codex-muted">{aviso}</p>}
      {!aviso && (
        <TextoDeRegla texto={dato ? textoVisible(dato) : (ficha.respaldo ?? '')} formato={dato?.format} />
      )}
      {desarrollan.map((r) => (
        <section key={r.slug} className="codex-seccion">
          <h3 className="text-xl">{nombreVisible(r)}</h3>
          <TextoDeRegla texto={textoVisible(r)} formato={r.format} />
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

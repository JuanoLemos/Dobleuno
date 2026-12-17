/**
 * El texto del oráculo: negrita, cursiva y citas.
 *
 * El modelo cita por el número de fragmento que leyó ("[cita:5]"), y la lista de
 * abajo numera sólo las citadas. Acá se pasa de uno al otro; un número que no
 * está en la lista se saca, porque señalaría otra ficha.
 */
import { Fragment, type ReactNode } from 'react';
import type { Citation } from '@dobleuno/shared';

const PARTES = /\*\*(.+?)\*\*|\*([^*\n]+)\*|[ \t]*\[(?:cita:)?(\d+)\]/g;

function partir(texto: string, citas: Citation[]): ReactNode[] {
  const salida: ReactNode[] = [];
  let desde = 0;
  for (const m of texto.matchAll(PARTES)) {
    salida.push(texto.slice(desde, m.index));
    desde = m.index + m[0].length;
    if (m[1] !== undefined) salida.push(<strong>{partir(m[1], citas)}</strong>);
    else if (m[2] !== undefined) salida.push(<em>{partir(m[2], citas)}</em>);
    else {
      const i = citas.findIndex((c) => c.n === Number(m[3]));
      if (i >= 0) salida.push(<sup className="text-bronze-200"> [{i + 1}]</sup>);
    }
  }
  salida.push(texto.slice(desde));
  return salida.map((parte, i) => <Fragment key={i}>{parte}</Fragment>);
}

export function TextoDeRespuesta({ texto, citas }: { texto: string; citas: Citation[] }) {
  return <>{partir(texto, citas)}</>;
}

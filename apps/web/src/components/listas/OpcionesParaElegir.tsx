/**
 * OpcionesParaElegir — las mejoras de una unidad, para marcar.
 *
 * Los objetos mágicos no son una opción con precio sino un permiso para gastar
 * puntos: se eligen de una lista y se ve cuánto queda.
 */
import { useState } from 'react';
import { X } from 'lucide-react';
import { leerOpciones, permite, type ListUnit, type OpcionDeUnidad } from '@dobleuno/shared';

import { FichaEnVentana, type FichaPedida } from '../codex/FichaEnVentana.js';
import { nombreVisible } from '../../lib/codex-api.js';
import type { CodexUnit } from '../../lib/codex-units.js';
import { alternarOpcion, textoDeOpcion, type Ejercito } from '../../lib/ejercitos.js';
import { etiqueta } from '../../lib/etiquetas.js';
import { localeActual, tx } from '../../lib/idioma.js';

interface Props {
  unidad: ListUnit;
  datos: CodexUnit;
  ejercito: Ejercito;
  onUpdate: (u: ListUnit) => void;
}

function costo(o: OpcionDeUnidad): string {
  if (!o.costo) return tx('Sin costo', 'Free');
  return `+${o.costo} pts${o.porModelo ? tx(' c/u', ' each') : ''}`;
}

export function OpcionesParaElegir(props: Props) {
  const { unidad, datos, onUpdate } = props;
  const opciones = leerOpciones(datos.options);
  if (opciones.length === 0) return null;

  return (
    <section>
      <h3>{tx('Opciones', 'Options')}</h3>
      <ul className="codex-elegir">
        {opciones.map((o) => {
          const sangria = { paddingLeft: `${o.nivel * 0.75}rem` };
          if (o.objetos) {
            return (
              <li key={o.linea} style={sangria}>
                <Objetos opcion={o} {...props} />
              </li>
            );
          }
          if (o.costo === null) {
            return (
              <li key={o.linea} style={sangria} data-grupo>
                {textoDeOpcion(datos, o)}
              </li>
            );
          }
          return (
            <li key={o.linea} style={sangria}>
              <label>
                <input
                  type="checkbox"
                  checked={unidad.options.some((x) => x.line === o.linea)}
                  onChange={() => onUpdate(alternarOpcion(unidad, datos, o))}
                />
                <span>{textoDeOpcion(datos, o)}</span>
                <span className="codex-opcion-costo">{costo(o)}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Objetos({ opcion, unidad, datos, ejercito, onUpdate }: Props & { opcion: OpcionDeUnidad }) {
  const [ficha, setFicha] = useState<FichaPedida | null>(null);
  const permiso = opcion.objetos!;
  const todos = unidad.items ?? [];
  const suyos = todos.filter((i) => i.line === opcion.linea);
  const gasto = suyos.reduce((s, i) => s + i.points, 0);
  const queda = permiso.puntos === null ? Infinity : permiso.puntos - gasto;
  const lleno = permiso.cantidad !== null && suyos.length >= permiso.cantidad;

  const porTipo = new Map<string, typeof ejercito.items>();
  for (const o of ejercito.items) {
    if (permite(permiso, o)) porTipo.set(o.type, [...(porTipo.get(o.type) ?? []), o]);
  }
  const texto = textoDeOpcion(datos, opcion);

  function agregar(slug: string): void {
    const o = ejercito.objetos.get(slug);
    if (!o) return;
    const item = { slug, name: nombreVisible(o), points: o.cost, line: opcion.linea };
    onUpdate({ ...unidad, items: [...todos, item] });
  }

  return (
    <div className="py-2">
      <p>{texto}</p>
      {suyos.map((i, n) => (
        <p key={`${i.slug}-${n}`} className="codex-objeto">
          <button
            type="button"
            onClick={() => setFicha({ tipo: 'objeto', slug: i.slug, nombre: i.name })}
          >
            {i.name}
          </button>
          <span className="codex-accent">{i.points} pts</span>
          <button
            type="button"
            onClick={() => onUpdate({ ...unidad, items: todos.filter((x) => x !== i) })}
            aria-label={`${tx('Quitar', 'Remove')} ${i.name}`}
          >
            <X size={18} />
          </button>
        </p>
      ))}
      {!lleno && porTipo.size > 0 && (
        <select
          className="codex-select mt-1"
          value=""
          aria-label={texto}
          onChange={(ev) => agregar(ev.target.value)}
        >
          <option value="">
            {permiso.puntos === null
              ? tx('Elegir…', 'Choose…')
              : tx(`Elegir… quedan ${queda} pts`, `Choose… ${queda} pts left`)}
          </option>
          {[...porTipo].map(([tipo, lista]) => (
            <optgroup key={tipo} label={etiqueta(tipo)}>
              {[...lista]
                .sort((a, b) => nombreVisible(a).localeCompare(nombreVisible(b), localeActual()))
                .map((o) => (
                  <option key={o.slug} value={o.slug} disabled={o.cost > queda}>
                    {nombreVisible(o)} ({o.cost})
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      )}
      {ficha && <FichaEnVentana ficha={ficha} onClose={() => setFicha(null)} />}
    </div>
  );
}

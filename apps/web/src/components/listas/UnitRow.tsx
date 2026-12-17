/**
 * UnitRow — una unidad de la lista. Cerrada muestra lo que se lee de un
 * vistazo; tocándola se agranda con opciones, perfil, reglas y equipo.
 */
import { useState } from 'react';
import { ChevronDown, Copy, Crown, Minus, Plus, Trash2 } from 'lucide-react';
import { partesDeUnidad, puntosDeUnidad, type ListUnit } from '@dobleuno/shared';

import { DetalleDeUnidad } from './DetalleDeUnidad.js';
import { OpcionesParaElegir } from './OpcionesParaElegir.js';
import type { CodexUnit } from '../../lib/codex-units.js';
import { conCantidad, esNombrado, type Ejercito } from '../../lib/ejercitos.js';
import { tx } from '../../lib/idioma.js';

interface UnitRowProps {
  unit: ListUnit;
  datos: CodexUnit | undefined;
  ejercito: Ejercito;
  esGeneral: boolean;
  puedeSerGeneral: boolean;
  conProblema: boolean;
  onUpdate: (u: ListUnit) => void;
  onRemove: () => void;
  onDuplicate: () => void;
  onGeneral: () => void;
}

export function UnitRow(props: UnitRowProps) {
  const { unit, datos, ejercito, esGeneral, onUpdate } = props;
  const [abierta, setAbierta] = useState(false);
  const partes = datos ? partesDeUnidad(datos) : [{ nombre: '', costo: 0, min: 1, max: null }];
  const elegido = [...unit.options, ...(unit.items ?? [])].map((x) => x.name).concat(unit.magicItems);

  return (
    <article className="codex-unidad" data-problema={props.conProblema || undefined}>
      <button
        type="button"
        className="codex-unidad-cabeza"
        aria-expanded={abierta}
        onClick={() => setAbierta(!abierta)}
      >
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-lg leading-snug">{unit.name}</span>
          {esGeneral && (
            <span className="codex-accent flex items-center gap-1 text-sm">
              <Crown size={14} /> General
            </span>
          )}
          {elegido.length > 0 && (
            <span className="codex-muted block text-sm">{elegido.join(', ')}</span>
          )}
        </span>
        <span className="codex-accent whitespace-nowrap">{puntosDeUnidad(unit)} pts</span>
        <ChevronDown
          size={20}
          className={`codex-muted shrink-0 transition-transform ${abierta ? 'rotate-180' : ''}`}
        />
      </button>

      {partes.map((p, i) =>
        p.max === p.min ? null : (
          <Cantidad
            key={i}
            nombre={p.nombre || tx('Miniaturas', 'Models')}
            valor={unit.partes?.[i] ?? unit.models ?? p.min}
            min={p.min}
            max={p.max}
            onChange={(n) => onUpdate(conCantidad(unit, datos, i, n))}
          />
        ),
      )}

      {abierta && (
        <div className="codex-unidad-cuerpo">
          {datos ? (
            <>
              <OpcionesParaElegir {...{ unidad: unit, datos, ejercito, onUpdate }} />
              <div className="codex-seccion">
                <DetalleDeUnidad unidad={datos} />
              </div>
            </>
          ) : (
            <p className="codex-muted text-sm">
              {tx(
                'Esta unidad no está en el reglamento cargado.',
                'This unit is not in the loaded rulebook.',
              )}
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            {props.puedeSerGeneral && !esGeneral && (
              <button type="button" className="codex-boton" onClick={props.onGeneral}>
                <Crown size={16} /> {tx('Hacer General', 'Make General')}
              </button>
            )}
            {!(datos && esNombrado(datos)) && (
              <button type="button" className="codex-boton" onClick={props.onDuplicate}>
                <Copy size={16} /> {tx('Duplicar', 'Duplicate')}
              </button>
            )}
            <button type="button" className="codex-boton" data-peligro onClick={props.onRemove}>
              <Trash2 size={16} /> {tx('Quitar', 'Remove')}
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

interface CantidadProps {
  nombre: string;
  valor: number;
  min: number;
  max: number | null;
  onChange: (n: number) => void;
}

function Cantidad({ nombre, valor, min, max, onChange }: CantidadProps) {
  return (
    <div className="codex-cantidad">
      <span className="codex-muted text-sm">
        {nombre}{' '}
        <span className="whitespace-nowrap">({max === null ? `${min}+` : `${min}-${max}`})</span>
      </span>
      <button
        type="button"
        disabled={valor <= min}
        onClick={() => onChange(valor - 1)}
        aria-label={tx(`Sacar de ${nombre}`, `Remove from ${nombre}`)}
      >
        <Minus size={18} />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max ?? undefined}
        value={valor}
        aria-label={nombre}
        onFocus={(ev) => ev.target.select()}
        onChange={(ev) => onChange(Number(ev.target.value))}
      />
      <button
        type="button"
        disabled={max !== null && valor >= max}
        onClick={() => onChange(valor + 1)}
        aria-label={tx(`Sumar a ${nombre}`, `Add to ${nombre}`)}
      >
        <Plus size={18} />
      </button>
    </div>
  );
}

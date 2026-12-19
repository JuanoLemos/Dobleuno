/**
 * ArmyEditor — armar una lista: nombre, ejército, puntos acordados, unidades
 * por categoría y lo que falta para que cumpla las reglas de composición.
 */
import { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import {
  generalDe,
  puntosDeLista,
  PUNTOS_POR_DEFECTO,
  slugDe,
  validarLista,
  type IdDeCategoria,
  type List,
  type ListUnit,
} from '@dobleuno/shared';

import { CompositionValidator } from './CompositionValidator.js';
import { ListSummary } from './ListSummary.js';
import { UnitPickerModal } from './UnitPickerModal.js';
import { UnitRow } from './UnitRow.js';
import { ejercitosApi, nuevaUnidad, ponerAlDia, type Ejercito } from '../../lib/ejercitos.js';
import { listsApi } from '../../lib/lists-api.js';
import { useUIStore } from '../../lib/store.js';
import { mensajeDeError } from '../../lib/errores.js';
import { etiqueta } from '../../lib/etiquetas.js';
import { localeActual, tx } from '../../lib/idioma.js';
import { Espera } from '../ui/Espera.js';

interface ArmyEditorProps {
  initialList: List;
  onSaved?: (id: string) => void;
}

const copiaDe = (u: ListUnit): ListUnit => ({
  ...u,
  id: `${u.ref}-${Math.random().toString(36).slice(2, 9)}`,
  general: false,
});

export function ArmyEditor({ initialList, onSaved }: ArmyEditorProps) {
  const [list, setList] = useState<List>(initialList);
  const [ejercito, setEjercito] = useState<Ejercito | null>(null);
  const [ejercitos, setEjercitos] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [eligiendo, setEligiendo] = useState<IdDeCategoria | null>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const showToast = useUIStore((s) => s.showToast);

  useEffect(() => {
    void ejercitosApi
      .list()
      .then(setEjercitos)
      .catch(() => setEjercitos([]));
  }, []);

  useEffect(() => {
    let cancelado = false;
    setError(null);
    void ejercitosApi
      .get(list.faction)
      .then((e) => {
        if (cancelado) return;
        setEjercito(e);
        setList((l) => ponerAlDia(l, e));
      })
      .catch((err: unknown) => {
        if (!cancelado) setError(mensajeDeError(err));
      });
    return () => {
      cancelado = true;
    };
  }, [list.faction]);

  const resultado = useMemo(
    () =>
      ejercito ? validarLista(list, ejercito.list, ejercito.datos, ejercito.objetos) : null,
    [list, ejercito],
  );
  const posibles = ejercito ? generalDe(list.units, ejercito.datos).masLiderazgo : [];
  const conProblema = new Set(resultado?.problemas.flatMap((p) => p.unidades));

  function cambiar(f: (l: List) => Partial<List>): void {
    setList((l) => {
      const nueva = { ...l, ...f(l) };
      return { ...nueva, totalPoints: puntosDeLista(nueva.units) };
    });
    setDirty(true);
  }
  const cambiarUnidades = (f: (units: ListUnit[]) => ListUnit[]): void =>
    cambiar((l) => ({ units: f(l.units) }));

  async function save(): Promise<void> {
    setSaving(true);
    try {
      let creada: string | null = null;
      if (list.id !== 'new') {
        await listsApi.update(list.id, list);
      } else {
        // El id lo pone el server: con el provisorio se pisarían todas las nuevas.
        const { id: _provisorio, ...nueva } = list;
        creada = (await listsApi.create(nueva)).list.id;
      }
      setDirty(false);
      const faltan = resultado?.problemas.length ?? 0;
      showToast(
        faltan === 0
          ? tx('Lista guardada', 'List saved')
          : tx(`Lista guardada. Por corregir: ${faltan}`, `List saved. Left to fix: ${faltan}`),
        'success',
      );
      if (creada) onSaved?.(creada);
    } catch (err) {
      showToast(mensajeDeError(err), 'error');
    } finally {
      setSaving(false);
    }
  }

  const paraElegir = [...new Set([...ejercitos, list.faction])].sort((a, b) =>
    etiqueta(a).localeCompare(etiqueta(b), localeActual()),
  );

  return (
    <div className="pb-24">
      <div className="codex-lista-datos">
        <label>
          <span>{tx('Nombre', 'Name')}</span>
          <input
            type="text"
            maxLength={100}
            value={list.name}
            onChange={(ev) => cambiar(() => ({ name: ev.target.value }))}
          />
        </label>
        <label>
          <span>{tx('Ejército', 'Army')}</span>
          <select
            value={list.faction}
            disabled={list.units.length > 0}
            onChange={(ev) => {
              setEjercito(null);
              cambiar(() => ({ faction: ev.target.value }));
            }}
          >
            {paraElegir.map((a) => (
              <option key={a} value={a}>
                {etiqueta(a)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>{tx('Puntos de la partida', 'Game points')}</span>
          <input
            type="number"
            inputMode="numeric"
            step={50}
            min={100}
            max={20000}
            defaultValue={list.pointsLimit ?? PUNTOS_POR_DEFECTO}
            onBlur={(ev) => {
              const escrito = Math.round(Number(ev.target.value)) || PUNTOS_POR_DEFECTO;
              const pointsLimit = Math.max(100, Math.min(20000, escrito));
              ev.target.value = String(pointsLimit);
              if (pointsLimit !== list.pointsLimit) cambiar(() => ({ pointsLimit }));
            }}
          />
        </label>
      </div>

      {error && (
        <p className="codex-mal mt-4">
          {tx('No se pudo traer el ejército', 'Could not load the army')}: {error}
        </p>
      )}
      {!ejercito && !error && <p className="codex-muted mt-4"><Espera /></p>}

      {ejercito &&
        resultado?.categorias.map((c) => (
          <section key={c.id} className="codex-seccion">
            <header className="flex items-center justify-between gap-3">
              <h2>{etiqueta(c.id)}</h2>
              <button
                type="button"
                className="codex-boton"
                onClick={() => setEligiendo(c.id)}
                aria-label={`${tx('Sumar a', 'Add to')} ${etiqueta(c.id)}`}
              >
                <Plus size={18} /> {tx('Sumar', 'Add')}
              </button>
            </header>
            {list.units
              .filter((u) => u.category === c.id)
              .map((u) => (
                <UnitRow
                  key={u.id}
                  unit={u}
                  datos={ejercito.datos.get(slugDe(u))}
                  ejercito={ejercito}
                  esGeneral={resultado.general === u.id}
                  puedeSerGeneral={posibles.includes(u.id)}
                  conProblema={conProblema.has(u.id)}
                  onUpdate={(n) => cambiarUnidades((us) => us.map((x) => (x.id === n.id ? n : x)))}
                  onRemove={() => cambiarUnidades((us) => us.filter((x) => x.id !== u.id))}
                  onDuplicate={() =>
                    cambiarUnidades((us) =>
                      us.flatMap((x) => (x.id === u.id ? [x, copiaDe(x)] : [x])),
                    )
                  }
                  onGeneral={() =>
                    cambiarUnidades((us) => us.map((x) => ({ ...x, general: x.id === u.id })))
                  }
                />
              ))}
          </section>
        ))}

      {ejercito && resultado && <CompositionValidator {...{ resultado, list, ejercito }} />}

      <ListSummary
        list={list}
        canSave={dirty && list.name.trim() !== ''}
        saving={saving}
        onSave={() => void save()}
      />

      {eligiendo && ejercito && (
        <UnitPickerModal
          ejercito={ejercito}
          units={list.units}
          categoria={eligiendo}
          onClose={() => setEligiendo(null)}
          onSelect={(o, categoria) => {
            const nueva = nuevaUnidad(o.unidad, categoria);
            cambiarUnidades((us) => [...us, nueva]);
          }}
        />
      )}
    </div>
  );
}

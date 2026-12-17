/**
 * UnitPickerModal — elegir qué sumar, agrupado como la lista del ejército:
 * personajes, básicas, especiales, singulares y mercenarios.
 *
 * Tocar una unidad la agranda con todo lo que hay que saber; se suma con el
 * botón, así se puede mirar sin agregar.
 */
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Plus, Search } from 'lucide-react';
import { slugDe, type IdDeCategoria, type ListUnit } from '@dobleuno/shared';

import { ARevisar } from './ARevisar.js';
import { DetalleDeUnidad } from './DetalleDeUnidad.js';
import { OpcionesUnidad } from '../codex/OpcionesUnidad.js';
import { Ventana } from '../codex/Ventana.js';
import { coincide } from '../../lib/codex-api.js';
import { costoDeUnidad, unidadVisible } from '../../lib/codex-units.js';
import {
  describirEntrada,
  esNombrado,
  ofertasDe,
  type Ejercito,
  type Oferta,
} from '../../lib/ejercitos.js';
import { etiqueta } from '../../lib/etiquetas.js';
import { tx } from '../../lib/idioma.js';

interface UnitPickerModalProps {
  ejercito: Ejercito;
  units: ListUnit[];
  /** Dónde arrancar. */
  categoria: IdDeCategoria;
  onSelect: (oferta: Oferta, categoria: IdDeCategoria) => void;
  onClose: () => void;
}

export function UnitPickerModal(props: UnitPickerModalProps) {
  const { ejercito, units, categoria, onSelect, onClose } = props;
  const [filtro, setFiltro] = useState('');
  const cuerpo = useRef<HTMLDivElement>(null);
  const grupos = ejercito.list.categorias
    .map((c) => ({
      id: c.id,
      ofertas: ofertasDe(ejercito, c.id).filter(
        (o) => !filtro || coincide([o.unidad.name, o.unidad.es?.name], filtro),
      ),
    }))
    .filter((g) => g.ofertas.length > 0);

  function irA(id: string): void {
    cuerpo.current?.querySelector(`#grupo-${id}`)?.scrollIntoView?.({ block: 'start' });
  }
  useEffect(() => irA(categoria), [categoria]);

  return (
    <Ventana titulo={tx('Sumar unidad', 'Add a unit')} onClose={onClose} completa>
      <div ref={cuerpo}>
        <div className="codex-elegir-barra">
          <label className="codex-search !max-w-none">
            <Search size={18} className="codex-muted shrink-0" />
            <input
              type="search"
              value={filtro}
              onChange={(ev) => setFiltro(ev.target.value)}
              placeholder={tx('Buscar unidad', 'Search units')}
              aria-label={tx('Buscar unidad', 'Search units')}
            />
          </label>
          <nav className="codex-saltos" aria-label={tx('Categorías', 'Categories')}>
            {grupos.map((g) => (
              <button key={g.id} type="button" onClick={() => irA(g.id)}>
                {etiqueta(g.id)}
              </button>
            ))}
          </nav>
        </div>
        {grupos.length === 0 && (
          <p className="codex-muted py-6">
            {tx('Ninguna unidad se llama así.', 'No unit has that name.')}
          </p>
        )}
        {grupos.map((g) => (
          <section key={g.id} id={`grupo-${g.id}`} className="codex-grupo">
            <h3>{etiqueta(g.id)}</h3>
            {g.ofertas.map((o) => (
              <Tarjeta
                key={o.unidad.slug}
                oferta={o}
                ejercito={ejercito}
                enLista={units.filter((u) => slugDe(u) === o.unidad.slug).length}
                onAdd={() => onSelect(o, g.id)}
              />
            ))}
          </section>
        ))}
      </div>
    </Ventana>
  );
}

interface TarjetaProps {
  oferta: Oferta;
  ejercito: Ejercito;
  enLista: number;
  onAdd: () => void;
}

function Tarjeta({ oferta, ejercito, enLista, onAdd }: TarjetaProps) {
  const [abierta, setAbierta] = useState(false);
  const u = unidadVisible(oferta.unidad);
  const costo = costoDeUnidad(u);
  const limites = oferta.entradas.flatMap((e) => describirEntrada(ejercito, e) ?? []);
  if (esNombrado(u)) limites.push(tx('Puede estar una sola vez.', 'Can only be taken once.'));

  return (
    <article className="codex-unidad">
      <div className="flex">
        <button
          type="button"
          className="codex-unidad-cabeza"
          aria-expanded={abierta}
          onClick={() => setAbierta(!abierta)}
        >
          <span className="min-w-0 flex-1">
            <span className="block font-serif text-lg leading-snug">{u.name}</span>
            <span className="codex-muted flex flex-wrap gap-x-3 text-sm">
              {costo && (
                <span>
                  {costo.valor}
                  {costo.porModelo && tx(' por miniatura', ' per model')}
                </span>
              )}
              {enLista > 0 && (
                <span className="codex-accent">
                  {tx(`${enLista} en la lista`, `${enLista} in the list`)}
                </span>
              )}
            </span>
          </span>
          <ChevronDown
            size={20}
            className={`codex-muted shrink-0 transition-transform ${abierta ? 'rotate-180' : ''}`}
          />
        </button>
        <button
          type="button"
          className="codex-sumar"
          onClick={onAdd}
          aria-label={`${tx('Sumar', 'Add')} ${u.name}`}
        >
          <Plus size={22} />
        </button>
      </div>
      {abierta && (
        <div className="codex-unidad-cuerpo">
          {limites.map((t) => (
            <p key={t} className="codex-limite">
              {t}
            </p>
          ))}
          {oferta.entradas.some((e) => e.aRevisar) && <ARevisar ejercito={ejercito} />}
          <DetalleDeUnidad unidad={oferta.unidad} />
          {u.options && (
            <section className="codex-seccion">
              <h3>{tx('Opciones', 'Options')}</h3>
              <OpcionesUnidad opciones={u.options} />
            </section>
          )}
        </div>
      )}
    </article>
  );
}

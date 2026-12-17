/** Cómo se cuenta cada problema de una lista, en el idioma elegido. */
import type { List, Problema } from '@dobleuno/shared';

import { describirEntrada, enumerar, nombreDeUnidad, type Ejercito } from './ejercitos.js';
import { nombreVisible } from './codex-api.js';
import { etiqueta } from './etiquetas.js';
import { tx } from './idioma.js';

export function textoDeProblema(p: Problema, list: List, e: Ejercito): string {
  const deLista = p.unidades.map((id) => list.units.find((u) => u.id === id)?.name ?? '');
  const unidad = enumerar([...new Set(deLista.filter(Boolean))], tx('y', 'and'));
  const cat = p.categoria ? etiqueta(p.categoria) : '';
  const hay = p.hay ?? 0;
  const va = p.corresponde ?? 0;
  const regla = p.entrada ? (describirEntrada(e, p.entrada) ?? '') : '';

  switch (p.codigo) {
    case 'sobre-total':
      return tx(`Te pasás por ${hay - va} puntos.`, `You are ${hay - va} points over.`);
    case 'categoria-min':
      return tx(
        `${cat}: faltan ${va - hay} puntos (mínimo ${va}).`,
        `${cat}: ${va - hay} points short (minimum ${va}).`,
      );
    case 'categoria-max':
      return tx(
        `${cat}: sobran ${hay - va} puntos (máximo ${va}).`,
        `${cat}: ${hay - va} points over (maximum ${va}).`,
      );
    case 'sin-general':
      return tx('Falta un personaje que sea el General.', 'You need a character to be the General.');
    case 'general-liderazgo':
      return tx(
        `${unidad} no puede ser el General: hay un personaje con más Liderazgo.`,
        `${unidad} cannot be the General: another character has higher Leadership.`,
      );
    case 'tres-unidades':
      return tx(
        `Hacen falta 3 unidades además de los personajes, y tenés ${hay}. No cuentan enjambres, bestias ni máquinas de guerra.`,
        `You need 3 units besides characters, and you have ${hay}. Swarms, war beasts and war machines do not count.`,
      );
    case 'entrada-max':
      return tx(
        `${unidad}: tenés ${hay} y van hasta ${va}. ${regla}`,
        `${unidad}: you have ${hay}, the maximum is ${va}. ${regla}`,
      );
    case 'entrada-min': {
      const faltan = enumerar((p.entrada?.unidades ?? []).map((s) => nombreDeUnidad(e, s)));
      return tx(
        `${cat}: hace falta al menos ${va} de ${faltan}.`,
        `${cat}: at least ${va} of ${faltan} required.`,
      );
    }
    case 'condicion':
      return regla
        ? `${unidad}: ${regla}`
        : tx(
            `${unidad} no está en la lista de este ejército.`,
            `${unidad} is not in this army's list.`,
          );
    case 'nombrado-repetido':
      return tx(`${unidad} puede estar una sola vez.`, `${unidad} can only be taken once.`);
    case 'tamano':
      return hay < va
        ? tx(`${unidad}: el mínimo es ${va} miniaturas.`, `${unidad}: the minimum is ${va} models.`)
        : tx(`${unidad}: el máximo es ${va} miniaturas.`, `${unidad}: the maximum is ${va} models.`);
    case 'opcion-obligatoria':
      return tx(
        `${unidad}: falta elegir una opción obligatoria.`,
        `${unidad}: a required option is missing.`,
      );
    case 'opcion-max':
      return tx(
        `${unidad}: ${hay} unidades usan una opción que admite ${va}.`,
        `${unidad}: ${hay} units use an option limited to ${va}.`,
      );
    case 'objeto-repetido': {
      const o = e.objetos.get(p.objeto ?? '');
      const nombre = o ? nombreVisible(o) : (p.objeto ?? '');
      return tx(
        `${nombre} está ${hay} veces, y puede estar una sola.`,
        `${nombre} appears ${hay} times, and can only appear once.`,
      );
    }
    case 'objetos-puntos':
      return tx(
        `${unidad}: ${hay} puntos en objetos, y el máximo es ${va}.`,
        `${unidad}: ${hay} points of items, and the maximum is ${va}.`,
      );
    case 'objetos-cantidad':
      return tx(
        `${unidad}: ${hay} elecciones donde van hasta ${va}.`,
        `${unidad}: ${hay} choices where the maximum is ${va}.`,
      );
  }
}

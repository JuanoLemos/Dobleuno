/**
 * Un ejército para armar listas: su composición, sus unidades y sus objetos.
 *
 * Las cuentas y las reglas están en `@dobleuno/shared` (composicion.ts), que
 * también usa el server. Acá está lo que depende del idioma y de la pantalla.
 */
import {
  categoriaDe,
  costoDePartes,
  ejercitoDe,
  leerOpciones,
  partesDeUnidad,
  puntosDeLista,
  PUNTOS_POR_DEFECTO,
  slugDe,
  type EntradaDeLista,
  type IdDeCategoria,
  type List,
  type ListaDeEjercito,
  type ListUnit,
  type ObjetoDeEjercito,
  type OpcionDeUnidad,
} from '@dobleuno/shared';

import { api } from './api.js';
import { unidadVisible, type CodexUnit } from './codex-units.js';
import { nombreVisible } from './codex-api.js';
import { titulo } from './codex-titulos.js';
import { lang, localeActual, tx } from './idioma.js';

export interface Ejercito {
  army: string;
  list: ListaDeEjercito;
  units: CodexUnit[];
  items: ObjetoDeEjercito[];
  datos: Map<string, CodexUnit>;
  objetos: Map<string, ObjetoDeEjercito>;
}

const pedidos = new Map<string, Promise<Ejercito>>();

export const ejercitosApi = {
  async list(): Promise<string[]> {
    const res = await api<{ armies: Array<{ army: string }> }>('/api/armies');
    return res.armies.map((a) => a.army);
  },

  /** Se guarda mientras la app está abierta: son 130 KB y no cambian. */
  get(faccion: string): Promise<Ejercito> {
    const army = ejercitoDe(faccion);
    const previo = pedidos.get(army);
    if (previo) return previo;
    const pedido = api<Omit<Ejercito, 'datos' | 'objetos'>>(`/api/armies/${army}`).then((e) => ({
      ...e,
      datos: new Map(e.units.map((u) => [u.slug, u])),
      objetos: new Map(e.items.map((i) => [i.slug, i])),
    }));
    pedidos.set(army, pedido);
    // Si falla, la próxima vez se vuelve a pedir.
    pedido.catch(() => pedidos.delete(army));
    return pedido;
  },
};

// ─── Unidades ─────────────────────────────────────────────────────────────

export interface Oferta {
  unidad: CodexUnit;
  entradas: EntradaDeLista[];
}

export const esNombrado = (u: CodexUnit): boolean => u.unitCategory === 'Named Character';

/** Lo que ofrece cada categoría, en orden alfabético. */
export function ofertasDe(e: Ejercito, categoria: IdDeCategoria): Oferta[] {
  const entradas = e.list.categorias.find((c) => c.id === categoria)?.entradas ?? [];
  const porSlug = new Map<string, EntradaDeLista[]>();
  for (const entrada of entradas) {
    // Una montura se elige en las opciones de su personaje.
    if (entrada.montura) continue;
    for (const s of entrada.unidades) porSlug.set(s, [...(porSlug.get(s) ?? []), entrada]);
  }
  if (categoria === 'characters') {
    for (const u of e.units) if (esNombrado(u) && !porSlug.has(u.slug)) porSlug.set(u.slug, []);
  }
  return [...porSlug]
    .flatMap(([slug, suyas]) => {
      const unidad = e.datos.get(slug);
      return unidad ? [{ unidad, entradas: suyas }] : [];
    })
    .sort((a, b) =>
      unidadVisible(a.unidad).name.localeCompare(unidadVisible(b.unidad).name, localeActual()),
    );
}

export function nombreDeUnidad(e: Ejercito, slug: string): string {
  const u = e.datos.get(slug);
  return u ? unidadVisible(u).name : titulo(slug);
}

export function nuevaUnidad(u: CodexUnit, category: IdDeCategoria): ListUnit {
  const partes = partesDeUnidad(u);
  const cantidades = partes.map((p) => p.min);
  return {
    id: `${u.id}-${Math.random().toString(36).slice(2, 9)}`,
    ref: u.id,
    name: unidadVisible(u).name,
    category,
    points: costoDePartes(partes, cantidades),
    models: cantidades.reduce((a, b) => a + b, 0),
    ...(partes.length > 1 && { partes: cantidades }),
    options: [],
    items: [],
    magicItems: [],
  };
}

/** Cambia la cantidad de miniaturas de una parte y rehace los puntos. */
export function conCantidad(
  unidad: ListUnit,
  datos: CodexUnit | undefined,
  parte: number,
  cantidad: number,
): ListUnit {
  const n = Math.max(1, Math.min(500, Math.round(cantidad) || 1));
  if (!datos) {
    // No está en el catálogo: el costo por miniatura sale de lo guardado.
    const costo = unidad.points / (unidad.models || 1);
    return { ...unidad, models: n, points: Math.round(costo * n) };
  }
  const partes = partesDeUnidad(datos);
  const cantidades = partes.map((p, i) => {
    if (i === parte) return n;
    return unidad.partes?.[i] ?? p.min;
  });
  return {
    ...unidad,
    points: costoDePartes(partes, cantidades),
    models: cantidades.reduce((a, b) => a + b, 0),
    ...(partes.length > 1 && { partes: cantidades }),
  };
}

// ─── Opciones ─────────────────────────────────────────────────────────────

const COSTO_AL_FINAL = /\s*\((?:gratis|free|[^()]*\b(?:points?|puntos?)\b[^()]*)\)\.?$/i;

/** El texto de la opción en el idioma elegido, sin el costo. */
export function textoDeOpcion(u: CodexUnit, o: OpcionDeUnidad): string {
  const linea = lang() === 'es' ? u.es?.options.split('\n')[o.linea]?.trim() : undefined;
  return linea ? linea.replace(COSTO_AL_FINAL, '') : o.texto;
}

/** Marca o desmarca una opción. Al marcar, saca las que no van con ella. */
export function alternarOpcion(unidad: ListUnit, datos: CodexUnit, o: OpcionDeUnidad): ListUnit {
  const puesta = unidad.options.some((x) => x.line === o.linea);
  const quitar = new Set<number>([o.linea]);
  if (!puesta && o.excluyente) {
    for (const x of leerOpciones(datos.options)) {
      if (x.grupo === o.grupo && x.excluyente) quitar.add(x.linea);
    }
  }
  const options = unidad.options.filter((x) => x.line === undefined || !quitar.has(x.line));
  if (!puesta) {
    options.push({
      name: textoDeOpcion(datos, o),
      points: o.costo ?? 0,
      line: o.linea,
      ...(o.porModelo && { perModel: true }),
    });
  }
  return { ...unidad, options };
}

// ─── Listas guardadas ─────────────────────────────────────────────────────

/**
 * Una lista guardada, al día: ejército y categorías de ahora, puntos hechos con
 * el costo del catálogo y nombres en el idioma elegido. Lo que el catálogo no
 * conoce queda como estaba.
 */
export function ponerAlDia(list: List, e: Ejercito): List {
  const units = list.units.map((u): ListUnit => {
    const slug = slugDe(u);
    const datos = e.datos.get(slug);
    const guardada = categoriaDe(u.category);
    const ofrecen = e.list.categorias
      .filter((c) => c.entradas.some((x) => x.unidades.includes(slug)))
      .map((c) => c.id);
    const category = ofrecen.length === 0 || ofrecen.includes(guardada) ? guardada : ofrecen[0]!;
    if (!datos) return { ...u, category };

    const opciones = new Map(leerOpciones(datos.options).map((o) => [o.linea, o]));
    const minimo = partesDeUnidad(datos)[0]!.min;
    return {
      ...conCantidad({ ...u, category }, datos, 0, u.partes?.[0] ?? u.models ?? minimo),
      name: unidadVisible(datos).name,
      options: u.options.map((x) => {
        const o = x.line === undefined ? undefined : opciones.get(x.line);
        return o ? { ...x, name: textoDeOpcion(datos, o) } : x;
      }),
      items: (u.items ?? []).map((i) => {
        const objeto = e.objetos.get(i.slug);
        return objeto ? { ...i, name: nombreVisible(objeto), points: objeto.cost } : i;
      }),
    };
  });
  return {
    ...list,
    faction: e.army,
    pointsLimit: list.pointsLimit ?? PUNTOS_POR_DEFECTO,
    units,
    totalPoints: puntosDeLista(units),
  };
}

// ─── Textos ───────────────────────────────────────────────────────────────

export function enumerar(nombres: string[], y = tx('o', 'or')): string {
  if (nombres.length < 2) return nombres[0] ?? '';
  return `${nombres.slice(0, -1).join(', ')} ${y} ${nombres.at(-1)}`;
}

function nombreDeRegla(e: Ejercito, slug: string): string {
  for (const u of e.units) {
    const r = unidadVisible(u).rules?.find((x) => x.slug === slug);
    if (r) return r.nombre;
  }
  return titulo(slug);
}

/** "0-2 por cada 1.000 puntos; sólo si el General es…". null = sin límite. */
export function describirEntrada(e: Ejercito, entrada: EntradaDeLista): string | null {
  const nombres = (slugs: string[], y?: string) =>
    enumerar(slugs.map((s) => nombreDeUnidad(e, s)), y);
  const partes: string[] = [];
  if (entrada.max !== undefined || entrada.min !== undefined) {
    let n =
      entrada.max === undefined
        ? tx(`Como mínimo ${entrada.min}`, `At least ${entrada.min}`)
        : `${entrada.min ?? 0}-${entrada.max}`;
    if (entrada.porMil) n += tx(' por cada 1.000 puntos', ' per 1,000 points');
    if (entrada.porCada) {
      const cada = nombres(entrada.porCada);
      n += tx(` por cada ${cada}`, ` per ${cada}`);
    }
    if (entrada.unidades.length > 1) {
      const todas = nombres(entrada.unidades, tx('y', 'and'));
      n += tx(`, sumando ${todas}`, `, counting ${todas} together`);
    }
    partes.push(n);
  }
  if (entrada.siGeneral) {
    const g = nombres(entrada.siGeneral);
    partes.push(tx(`sólo si el General es ${g}`, `only if the General is ${g}`));
  }
  if (entrada.siGeneralTieneRegla) {
    const r = nombreDeRegla(e, entrada.siGeneralTieneRegla);
    partes.push(tx(`sólo si el General tiene ${r}`, `only if the General has ${r}`));
  }
  if (entrada.siIncluye) {
    const i = nombres(entrada.siIncluye);
    partes.push(tx(`sólo si la lista incluye ${i}`, `only if the list includes ${i}`));
  }
  if (partes.length === 0) return null;
  const texto = partes.join('; ');
  return `${texto[0]!.toUpperCase()}${texto.slice(1)}.`;
}

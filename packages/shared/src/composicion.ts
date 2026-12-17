/**
 * Reglas para armar una lista. La usan la app (mientras se arma) y el server
 * (al guardar), así que una lista se juzga igual en los dos lados.
 *
 * Devuelve códigos con sus datos, no mensajes: el texto lo pone la app, en el
 * idioma elegido.
 */
import type { EntradaDeLista, IdDeCategoria, ListaDeEjercito } from './types/ejercito.js';
import type { List, ListUnit, UnitCategory } from './types/list.js';

export const PUNTOS_POR_DEFECTO = 2000;

export const CATEGORIAS_DE_LISTA: readonly IdDeCategoria[] = [
  'characters',
  'core',
  'special',
  'rare',
  'mercenaries',
];

/** Las listas viejas guardaban sólo dos ejércitos, con otro nombre. */
const FACCIONES_VIEJAS: Record<string, string> = {
  empire: 'empire-of-man',
  bretonnia: 'kingdom-of-bretonnia',
};

export function ejercitoDe(faccion: string): string {
  return FACCIONES_VIEJAS[faccion] ?? faccion;
}

/** "Señores" y "Héroes" son de otra edición: acá son todos personajes. */
export function categoriaDe(c: UnitCategory): IdDeCategoria {
  return c === 'lord' || c === 'hero' ? 'characters' : c;
}

/** `ref` guarda el id de la base ('unit-state-troops'). */
export function slugDe(u: Pick<ListUnit, 'ref'>): string {
  return u.ref.replace(/^unit-/, '');
}

// ─── Puntos ───────────────────────────────────────────────────────────────

export function puntosDeUnidad(u: ListUnit): number {
  const opciones = u.options.reduce(
    (s, o) => s + o.points * (o.perModel ? (u.models ?? 1) : 1),
    0,
  );
  const objetos = (u.items ?? []).reduce((s, i) => s + i.points, 0);
  return u.points + opciones + objetos;
}

export function puntosDeLista(units: ListUnit[]): number {
  return units.reduce((s, u) => s + puntosDeUnidad(u), 0);
}

// ─── Tamaño y costo ───────────────────────────────────────────────────────

/** Lo que forma una unidad. Casi siempre una parte; las jaurías tienen dos. */
export interface ParteDeUnidad {
  /** Vacío si la unidad tiene una sola parte. */
  nombre: string;
  costo: number;
  min: number;
  max: number | null;
}

export interface TamanoDeUnidad {
  unitSize: string;
  cost: number | null;
  costOverride: string;
}

function rango(texto: string): { min: number; max: number | null } {
  const m = /(\d+)\s*(?:-\s*(\d+)|(\+))?/.exec(texto);
  if (!m) return { min: 1, max: null };
  const min = Math.max(1, Number(m[1]));
  if (m[2]) return { min, max: Number(m[2]) };
  return { min, max: m[3] ? null : min };
}

/**
 * "10+" · "5-20" · "1" → una parte.
 * "3+/1+" con "5 points per Handler, 60 points per Beast" → dos.
 */
export function partesDeUnidad(u: TamanoDeUnidad): ParteDeUnidad[] {
  const costos = [...u.costOverride.matchAll(/(\d+) points? (?:per ([^,]+)|\(([^)]+)\))/g)];
  const tamanos = u.unitSize.split('/');
  if (costos.length > 1 && tamanos.length === costos.length) {
    return costos.map((c, i) => ({
      nombre: (c[2] ?? c[3] ?? '').trim(),
      costo: Number(c[1]),
      ...rango(tamanos[i]!),
    }));
  }
  const suelto = /(\d+)/.exec(u.costOverride);
  return [{ nombre: '', costo: u.cost ?? (suelto ? Number(suelto[1]) : 0), ...rango(u.unitSize) }];
}

/** Puntos de las miniaturas, sin opciones ni objetos. */
export function costoDePartes(partes: ParteDeUnidad[], cantidades: number[]): number {
  return partes.reduce((s, p, i) => s + p.costo * (cantidades[i] ?? p.min), 0);
}

// ─── Opciones ─────────────────────────────────────────────────────────────

export interface OpcionDeUnidad {
  /** Posición de la línea: la misma en los dos idiomas. */
  linea: number;
  nivel: number;
  /** Sin el costo del final. */
  texto: string;
  /** null = no se elige: es el título de un grupo o una aclaración. */
  costo: number | null;
  porModelo: boolean;
  /** Línea del título que la agrupa. */
  grupo: number | null;
  /** Se elige una sola de su grupo. */
  excluyente: boolean;
  /** Hay que elegir una de su grupo. */
  obligatoria: boolean;
  /** "0-1 unidad por cada 1.000 puntos puede…" */
  limite?: { max: number; porMil: boolean };
  /** No es una mejora: es permiso para gastar puntos en objetos. */
  objetos?: PermisoDeObjetos;
}

export interface PermisoDeObjetos {
  /** Puntos en total. null = sin tope de puntos. */
  puntos: number | null;
  /** Cuántos. null = los que entren en los puntos. */
  cantidad: number | null;
  /** Lo que nombra la línea: 'magic items', 'forest spites', 'magic standard'. */
  que: string;
}

const COSTO = /\s*(?:\((free|\+?\s*(\d+)\+?\s+points?\b[^()]*)\)|\s\+(\d+)\s+points?\b([^()]*))\.?(?:\s+or:)?$/i;
const CANTIDADES: Record<string, number> = { 'a single': 1, one: 1, two: 2, three: 3 };

function permisoDeObjetos(texto: string): PermisoDeObjetos | undefined {
  const conPuntos = /^(?:.*\b(?:purchase|take)\s+)?(?:an?\s+)?([a-z' ,]+?)\s+(?:worth )?up to (?:a total of )?(\d+) points?$/i.exec(texto);
  if (conPuntos) {
    const que = conPuntos[1]!.trim().toLowerCase();
    return {
      puntos: Number(conPuntos[2]),
      cantidad: /^(?:magic (?:standard|banner)|daemonic icon)$/.test(que) ? 1 : null,
      que,
    };
  }
  const contados = /(?:purchase|take)\s+(a single|up to (one|two|three))\s+([a-z' ]+)$/i.exec(texto);
  if (contados) {
    const clave = (contados[2] ?? contados[1]!).toLowerCase();
    return { puntos: null, cantidad: CANTIDADES[clave] ?? 1, que: contados[3]!.trim().toLowerCase() };
  }
  return undefined;
}

/** Lee el texto de opciones en inglés: es el único que tiene forma fija. */
export function leerOpciones(opciones: string): OpcionDeUnidad[] {
  const salida: OpcionDeUnidad[] = [];
  const titulos: OpcionDeUnidad[] = [];
  opciones.split('\n').forEach((cruda, linea) => {
    if (!cruda.trim()) return;
    const nivel = Math.floor((cruda.length - cruda.trimStart().length) / 2);
    const t = cruda.trim();
    const m = COSTO.exec(t);
    while (titulos.length > 0 && titulos.at(-1)!.nivel >= nivel) titulos.pop();
    const titulo = titulos.at(-1);
    const cabeza = titulo?.texto ?? '';

    const o: OpcionDeUnidad = {
      linea,
      nivel,
      texto: m ? t.slice(0, m.index).trim() : t,
      costo: null,
      porModelo: false,
      grupo: titulo?.linea ?? null,
      excluyente:
        /\bone of the following\b|\bmounted\b|\breplace\b.*\bwith\b|\b(?:may|must) be an?:?$/i.test(cabeza),
      obligatoria: /\bmust\b.*\bone of the following\b/i.test(cabeza),
    };
    const objetos = m ? undefined : permisoDeObjetos(t.replace(/\.$/, ''));
    if (objetos) o.objetos = objetos;
    else if (m) {
      o.costo = Number(m[2] ?? m[3] ?? 0);
      o.porModelo = /\bper mode/i.test(m[1] ?? m[4] ?? '');
    } else if (titulo && !t.endsWith(':') && !/\bmay\b/i.test(t)) {
      // Sin costo escrito, adentro de un grupo: se elige y no suma puntos.
      o.costo = 0;
    }
    const tope = /^(?:\d+-)(\d+)\b.*?\b(?:may|per)\b/i.exec(o.objetos || o.costo !== null ? `${cabeza}|${t}` : t);
    if (tope) o.limite = { max: Number(tope[1]), porMil: /per 1,000 points/i.test(`${cabeza} ${t}`) };
    if (titulo?.limite && !o.limite) o.limite = titulo.limite;

    salida.push(o);
    if (t.endsWith(':')) titulos.push(o);
  });
  return salida;
}

// ─── Objetos ──────────────────────────────────────────────────────────────

/** Las familias que cualquier ejército puede comprar como "magic items". */
export const FAMILIAS_COMUNES: readonly string[] = [
  'magic-weapons-type',
  'magic-armour-type',
  'talismans-type',
  'magic-standards-type',
  'enchanted-items-type',
  'arcane-items-type',
];

export interface ObjetoDeEjercito {
  slug: string;
  name: string;
  nameEs: string | null;
  type: string;
  cost: number;
  itemTypes: string[];
  /** Se puede repetir en la lista. */
  comun: boolean;
}

const esFamiliaDeObjetos = (f: string): boolean =>
  FAMILIAS_COMUNES.includes(f) || f.endsWith('-magic-items-type');

/** ¿Este permiso alcanza para este objeto? (Sin mirar los puntos.) */
export function permite(p: PermisoDeObjetos, o: Pick<ObjetoDeEjercito, 'type' | 'itemTypes'>): boolean {
  const magico = o.itemTypes.some(esFamiliaDeObjetos);
  if (/^magic items?$/.test(p.que)) return magico && o.type !== 'Magic Standard';
  if (/^magic (standard|banner)$/.test(p.que)) return magico && o.type === 'Magic Standard';
  const sinPlural = (f: string): string => f.replace(/s(?=-|$)/g, '');
  const familias = o.itemTypes.map(sinPlural);
  if (/daemonic icon/.test(p.que)) return o.itemTypes.some((f) => f.includes('icons'));
  if (/daemonic gift/.test(p.que)) return o.itemTypes.some((f) => f.startsWith('gifts-of-'));
  // "Weapon, Armour and Talismanic runes" · "Forest Spites" · "Chaos Mutations"
  const runas = /\brunes?\b/.test(p.que);
  const palabras = p.que
    .split(/,|\band\b|\bor\b/)
    .map((s) => sinPlural(s.replace(/\brunes?\b/, '').trim().replace(/[' ]+/g, '-')))
    .filter(Boolean);
  if (runas && palabras.length === 0) return familias.some((f) => f.includes('rune'));
  return familias.some((f) =>
    palabras.some((w) => f.startsWith(w) && (!runas || f.includes('rune'))),
  );
}

// ─── Validación ───────────────────────────────────────────────────────────

/** Lo que hace falta saber de una unidad para juzgar la lista. */
export interface DatosDeUnidad extends TamanoDeUnidad {
  slug: string;
  unitCategory: string;
  troopTypes: string[];
  profile: Array<Record<string, string>>;
  specialRules: string;
  options: string;
}

export type CodigoDeProblema =
  | 'sobre-total'
  | 'categoria-min'
  | 'categoria-max'
  | 'sin-general'
  | 'general-liderazgo'
  | 'tres-unidades'
  | 'entrada-max'
  | 'entrada-min'
  | 'condicion'
  | 'nombrado-repetido'
  | 'tamano'
  | 'opcion-obligatoria'
  | 'opcion-max'
  | 'objeto-repetido'
  | 'objetos-puntos'
  | 'objetos-cantidad';

export interface Problema {
  codigo: CodigoDeProblema;
  /** Ids de unidades de la lista. */
  unidades: string[];
  categoria?: IdDeCategoria;
  entrada?: EntradaDeLista;
  /** Lo que hay y lo que corresponde: puntos, unidades o miniaturas. */
  hay?: number;
  corresponde?: number;
  objeto?: string;
}

export interface ResumenDeCategoria {
  id: IdDeCategoria;
  puntos: number;
  unidades: number;
  limite: 'min' | 'max';
  porcentaje: number;
  tope: number;
}

export interface ResultadoDeLista {
  valida: boolean;
  problemas: Problema[];
  /** Condiciones que la app no puede controlar y alcanzan a esta lista. */
  aRevisar: EntradaDeLista[];
  categorias: ResumenDeCategoria[];
  total: number;
  limite: number;
  /** Id de la unidad de la lista que es el General. */
  general: string | null;
}

const aSlug = (s: string): string =>
  s.toLowerCase().replace(/\([^)]*\)/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function liderazgo(d: DatosDeUnidad | undefined): number {
  const valores = (d?.profile ?? []).map((p) => Number.parseInt(p.Ld ?? '', 10)).filter(Number.isFinite);
  return valores.length > 0 ? Math.max(...valores) : 0;
}

/** El personaje con más Liderazgo; si hay empate, el que se marcó. */
export function generalDe(
  units: ListUnit[],
  datos: ReadonlyMap<string, DatosDeUnidad>,
): { id: string | null; masLiderazgo: string[] } {
  const candidatos = units.filter((u) => {
    if (categoriaDe(u.category) !== 'characters') return false;
    const d = datos.get(slugDe(u));
    return !d || !d.specialRules.split(/,|\n/).some((r) => aSlug(r) === 'loner');
  });
  if (candidatos.length === 0) return { id: null, masLiderazgo: [] };
  const maximo = Math.max(...candidatos.map((u) => liderazgo(datos.get(slugDe(u)))));
  const masLiderazgo = candidatos
    .filter((u) => liderazgo(datos.get(slugDe(u))) === maximo)
    .map((u) => u.id);
  const marcado = candidatos.find((u) => u.general);
  return { id: marcado?.id ?? masLiderazgo[0] ?? null, masLiderazgo };
}

/** ¿Se cumple la condición de la entrada? */
export function entradaActiva(
  e: EntradaDeLista,
  units: ListUnit[],
  general: ListUnit | undefined,
  datos: ReadonlyMap<string, DatosDeUnidad>,
): boolean {
  if (e.siGeneral && !(general && e.siGeneral.includes(slugDe(general)))) return false;
  if (e.siGeneralTieneRegla) {
    const reglas = general ? (datos.get(slugDe(general))?.specialRules ?? '') : '';
    if (!reglas.split(/,|\n/).some((r) => aSlug(r) === e.siGeneralTieneRegla)) return false;
  }
  if (e.siIncluye && !units.some((u) => e.siIncluye!.includes(slugDe(u)))) return false;
  return true;
}

/** Cuántas unidades admite la entrada en esta lista. null = sin tope. */
export function topeDeEntrada(e: EntradaDeLista, units: ListUnit[], puntos: number): number | null {
  if (e.max === undefined) return null;
  let tope = e.max;
  if (e.porMil) tope *= Math.floor(puntos / 1000);
  if (e.porCada) tope *= units.filter((u) => e.porCada!.includes(slugDe(u))).length;
  return tope;
}

const NO_CUENTAN_PARA_TRES = /swarm|war beast|war machine/i;

export function validarLista(
  list: Pick<List, 'units' | 'pointsLimit'>,
  ejercito: ListaDeEjercito,
  datos: ReadonlyMap<string, DatosDeUnidad>,
  objetos: ReadonlyMap<string, Pick<ObjetoDeEjercito, 'comun' | 'itemTypes'>> = new Map(),
): ResultadoDeLista {
  const { units } = list;
  const limite = list.pointsLimit ?? PUNTOS_POR_DEFECTO;
  const total = puntosDeLista(units);
  const problemas: Problema[] = [];
  const aRevisar: EntradaDeLista[] = [];
  const elegido = generalDe(units, datos);
  const general = units.find((u) => u.id === elegido.id);

  if (total > limite) problemas.push({ codigo: 'sobre-total', unidades: [], hay: total, corresponde: limite });
  if (!general) problemas.push({ codigo: 'sin-general', unidades: [] });
  else if (!elegido.masLiderazgo.includes(general.id)) {
    problemas.push({ codigo: 'general-liderazgo', unidades: [general.id] });
  }

  const cuentan = units.filter(
    (u) =>
      categoriaDe(u.category) !== 'characters' &&
      !datos.get(slugDe(u))?.troopTypes.some((t) => NO_CUENTAN_PARA_TRES.test(t)),
  );
  if (cuentan.length < 3) {
    problemas.push({ codigo: 'tres-unidades', unidades: [], hay: cuentan.length, corresponde: 3 });
  }

  // ── Categorías y entradas ──
  const categorias = ejercito.categorias.map((c): ResumenDeCategoria => {
    const propias = units.filter((u) => categoriaDe(u.category) === c.id);
    const puntos = puntosDeLista(propias);
    const tope = Math.floor((limite * c.porcentaje) / 100);
    if (c.limite === 'max' ? puntos > tope : puntos < tope) {
      problemas.push({
        codigo: c.limite === 'max' ? 'categoria-max' : 'categoria-min',
        unidades: [],
        categoria: c.id,
        hay: puntos,
        corresponde: tope,
      });
    }

    for (const e of c.entradas) {
      const suyas = propias.filter((u) => e.unidades.includes(slugDe(u)));
      if (e.aRevisar && (suyas.length > 0 || (e.unidades.length === 0 && propias.length > 0))) {
        aRevisar.push(e);
      }
      if (e.min !== undefined && e.unidades.length > 0) {
        const minimo = e.porMil ? e.min * Math.floor(limite / 1000) : e.min;
        if (suyas.length < minimo) {
          problemas.push({
            codigo: 'entrada-min',
            unidades: [],
            categoria: c.id,
            entrada: e,
            hay: suyas.length,
            corresponde: minimo,
          });
        }
      }
      if (suyas.length === 0 || e.aRevisar || !entradaActiva(e, units, general, datos)) continue;
      const maximo = topeDeEntrada(e, units, limite);
      if (maximo !== null && suyas.length > maximo) {
        problemas.push({
          codigo: 'entrada-max',
          unidades: suyas.map((u) => u.id),
          categoria: c.id,
          entrada: e,
          hay: suyas.length,
          corresponde: maximo,
        });
      }
    }

    for (const u of propias) {
      const slug = slugDe(u);
      if (datos.get(slug)?.unitCategory === 'Named Character') continue;
      const ofrecen = c.entradas.filter((e) => e.unidades.includes(slug));
      if (ofrecen.some((e) => e.aRevisar || entradaActiva(e, units, general, datos))) continue;
      problemas.push({ codigo: 'condicion', unidades: [u.id], categoria: c.id, entrada: ofrecen[0] });
    }
    return {
      id: c.id,
      puntos,
      unidades: propias.length,
      limite: c.limite,
      porcentaje: c.porcentaje,
      tope,
    };
  });

  // ── Cada unidad ──
  const nombrados = new Map<string, string[]>();
  const limitadas = new Map<string, { ids: string[]; max: number }>();
  const vistos = new Map<string, string[]>();

  for (const u of units) {
    const slug = slugDe(u);
    const d = datos.get(slug);
    if (d) {
      if (d.unitCategory === 'Named Character') nombrados.set(slug, [...(nombrados.get(slug) ?? []), u.id]);

      const partes = partesDeUnidad(d);
      const cantidades = u.partes ?? [u.models ?? 1];
      partes.forEach((p, i) => {
        const n = cantidades[i] ?? p.min;
        if (n < p.min || (p.max !== null && n > p.max)) {
          problemas.push({
            codigo: 'tamano',
            unidades: [u.id],
            hay: n,
            corresponde: n < p.min ? p.min : p.max!,
          });
        }
      });

      const opciones = leerOpciones(d.options);
      const elegidas = new Set(u.options.map((o) => o.line).filter((l) => l !== undefined));
      const gruposObligados = new Set(opciones.filter((o) => o.obligatoria).map((o) => o.grupo!));
      for (const g of gruposObligados) {
        // Una opción obligada adentro de otra opcional no se exige.
        if (opciones.find((o) => o.linea === g)?.grupo !== null) continue;
        if (!opciones.some((o) => o.grupo === g && elegidas.has(o.linea))) {
          problemas.push({ codigo: 'opcion-obligatoria', unidades: [u.id] });
        }
      }
      for (const o of opciones) {
        const usada = elegidas.has(o.linea) || u.items?.some((i) => i.line === o.linea);
        if (!usada || !o.limite) continue;
        const clave = `${slug}:${o.grupo ?? o.linea}`;
        const previas = limitadas.get(clave)?.ids ?? [];
        limitadas.set(clave, {
          ids: previas.includes(u.id) ? previas : [...previas, u.id],
          max: o.limite.max * (o.limite.porMil ? Math.floor(limite / 1000) : 1),
        });
      }
      for (const o of opciones) {
        if (!o.objetos) continue;
        const suyos = (u.items ?? []).filter((i) => i.line === o.linea);
        const gasto = suyos.reduce((s, i) => s + i.points, 0);
        if (o.objetos.puntos !== null && gasto > o.objetos.puntos) {
          problemas.push({ codigo: 'objetos-puntos', unidades: [u.id], hay: gasto, corresponde: o.objetos.puntos });
        }
        if (o.objetos.cantidad !== null && suyos.length > o.objetos.cantidad) {
          problemas.push({
            codigo: 'objetos-cantidad',
            unidades: [u.id],
            hay: suyos.length,
            corresponde: o.objetos.cantidad,
          });
        }
      }
    }
    for (const i of u.items ?? []) {
      const o = objetos.get(i.slug);
      // Las runas se combinan con reglas propias; no son objetos únicos.
      if (!o || o.comun || o.itemTypes.some((f) => !esFamiliaDeObjetos(f))) continue;
      vistos.set(i.slug, [...(vistos.get(i.slug) ?? []), u.id]);
    }
  }

  for (const ids of nombrados.values()) {
    if (ids.length > 1) {
      problemas.push({ codigo: 'nombrado-repetido', unidades: ids, hay: ids.length, corresponde: 1 });
    }
  }
  for (const { ids, max } of limitadas.values()) {
    if (ids.length > max) problemas.push({ codigo: 'opcion-max', unidades: ids, hay: ids.length, corresponde: max });
  }
  for (const [objeto, ids] of vistos) {
    if (ids.length > 1) {
      problemas.push({ codigo: 'objeto-repetido', unidades: [...new Set(ids)], objeto, hay: ids.length, corresponde: 1 });
    }
  }

  return { valida: problemas.length === 0, problemas, aRevisar, categorias, total, limite, general: elegido.id };
}

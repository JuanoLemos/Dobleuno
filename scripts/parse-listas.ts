/**
 * Lee las listas de composición de ejército (`*-army-list`) como datos.
 *
 * El origen las publica como prosa con una gramática muy regular, y cada unidad
 * nombrada es un enlace a su ficha. Los enlaces dicen QUÉ unidades; las palabras
 * alrededor dicen CUÁNTAS y bajo qué condición:
 *
 *   "0-1 [King], [Anvil of Doom] or [Runelord] per 1,000 points"
 *   "If your General is a [King], 0-1 unit of [Longbeards] may be taken…"
 *
 * Algunas condiciones nombran un grupo sin enlazarlo ("per Night Goblin Shaman
 * taken"). Esas entradas quedan con `aRevisar`: la app las muestra para que las
 * controle el jugador, y no las da ni por cumplidas ni por violadas.
 */
import type {
  CategoriaDeLista,
  EntradaDeLista,
  IdDeCategoria,
  ListaDeEjercito,
} from '@dobleuno/shared';

interface Nodo {
  nodeType?: string;
  value?: string;
  content?: Nodo[];
  data?: {
    target?: {
      sys?: { contentType?: { sys?: { id?: string } } };
      fields?: { slug?: string; name?: string };
    };
  };
}

interface Enlace {
  desde: number;
  slug: string;
  esUnidad: boolean;
}

interface Linea {
  nivel: number;
  titulo: boolean;
  texto: string;
  enlaces: Enlace[];
}

const CATEGORIAS: Record<string, IdDeCategoria> = {
  characters: 'characters',
  core: 'core',
  special: 'special',
  rare: 'rare',
  mercenaries: 'mercenaries',
};

/** El texto de un bloque, con la posición en la que empieza cada enlace. */
function aLinea(bloque: Nodo, nivel: number): Linea {
  let texto = '';
  const enlaces: Enlace[] = [];
  const recorrer = (n: Nodo): void => {
    if (typeof n.value === 'string') {
      texto += n.value;
      return;
    }
    const destino = n.nodeType === 'entry-hyperlink' ? n.data?.target : undefined;
    if (destino?.fields?.slug) {
      enlaces.push({
        desde: texto.length,
        slug: destino.fields.slug,
        esUnidad: destino.sys?.contentType?.sys?.id === 'armyListEntry',
      });
    }
    for (const h of n.content ?? []) recorrer(h);
  };
  recorrer(bloque);
  return { nivel, titulo: (bloque.nodeType ?? '').startsWith('heading'), texto, enlaces };
}

function aLineas(n: Nodo, nivel = 0): Linea[] {
  const salida: Linea[] = [];
  for (const h of n.content ?? []) {
    if (h.nodeType === 'unordered-list' || h.nodeType === 'ordered-list') {
      salida.push(...aLineas(h, nivel + 1));
    } else if (h.nodeType === 'list-item') {
      salida.push(...aLineas(h, nivel));
    } else {
      const l = aLinea(h, nivel);
      if (l.texto.trim()) salida.push(l);
    }
  }
  return salida;
}

/** Slugs de unidad enlazados en un tramo de la línea. */
function unidadesEn(l: Linea, desde: number, hasta: number): string[] {
  const propias = l.enlaces.filter((e) => e.esUnidad && e.desde >= desde && e.desde < hasta);
  return [...new Set(propias.map((e) => e.slug))];
}

export function leerEntrada(l: Linea): EntradaDeLista {
  const t = l.texto;
  const entrada: EntradaDeLista = { texto: t.replace(/\s+/g, ' ').trim(), unidades: [] };
  let desde = 0;
  let hasta = t.length;
  let aRevisar = false;

  // "If your General is a X or Y, …" · "If your army includes one or more X, …"
  const condicion = /^\s*If\b[^,]*(?:,| may include)/i.exec(t);
  if (condicion) {
    desde = condicion[0].length;
    const unidades = unidadesEn(l, 0, desde);
    if (/^\s*If your General is/i.test(t) && unidades.length > 0) entrada.siGeneral = unidades;
    else if (/includes? one or more/i.test(condicion[0]) && unidades.length > 0) {
      entrada.siIncluye = unidades;
    } else aRevisar = true;
  }

  // La misma condición, escrita al final: "(if list includes one or more units of X)".
  const alFinal = /\(?\s*(?:\bif\b[^)]*\bincludes\b|\bincludes one or more\b)/i.exec(t.slice(desde));
  if (alFinal) {
    const corte = desde + alFinal.index;
    const unidades = unidadesEn(l, corte, t.length);
    if (unidades.length > 0) entrada.siIncluye = unidades;
    else aRevisar = true;
    hasta = corte;
  }

  // "(taken as a mount for a X)": X no es lo que ofrece la línea.
  const montura = /\(taken as a mount for/i.exec(t);
  if (montura) {
    entrada.montura = true;
    entrada.siIncluye = unidadesEn(l, montura.index, t.length);
    hasta = Math.min(hasta, montura.index);
  }

  const porPuntos = /\bper\s+1,000\s+points?/i.test(t);
  const por = /\bper\s+(?!1,000)/i.exec(t.slice(desde));
  if (porPuntos) entrada.porMil = true;
  if (por) {
    const corte = desde + por.index;
    const unidades = unidadesEn(l, corte, t.length);
    if (unidades.length > 0) entrada.porCada = unidades;
    else aRevisar = true;
    hasta = Math.min(hasta, corte);
  }

  // El número vale donde empieza la oferta, después de la condición.
  const rango = /(?:^|\s)(\d+)\s*-\s*(\d+)\b/.exec(t.slice(desde, hasta));
  const minimo = /(?:^|\s)(\d+)\+/.exec(t.slice(desde, hasta));
  if (rango) entrada.max = Number(rango[2]);
  else if (minimo) entrada.min = Number(minimo[1]);

  entrada.unidades = unidadesEn(l, desde, hasta);
  if (aRevisar || entrada.unidades.length === 0) entrada.aRevisar = true;
  return entrada;
}

/** null si la entrada no es una lista de composición. */
export function parseListaDeEjercito(
  slug: string,
  nombre: string,
  ejercito: string,
  cuerpo: unknown,
  /** Unidades por su nombre en inglés, para las pocas que el origen no enlaza. */
  porNombre: ReadonlyMap<string, string> = new Map(),
): ListaDeEjercito | null {
  if (!cuerpo || typeof cuerpo !== 'object') return null;
  const categorias: CategoriaDeLista[] = [];
  let actual: CategoriaDeLista | null = null;
  /** "If your General is a:" sola en su línea: la condición sigue en las de abajo. */
  let generalAbierto = false;

  for (const l of aLineas(cuerpo)) {
    if (l.titulo) {
      const id = CATEGORIAS[l.texto.trim().toLowerCase()];
      actual = id ? { id, limite: 'max', porcentaje: 100, entradas: [] } : null;
      if (actual) categorias.push(actual);
      generalAbierto = false;
      continue;
    }
    if (!actual) continue;

    const tope = /\b(Up to|At least)\s+(\d+)%/i.exec(l.texto);
    if (tope) {
      actual.limite = /least/i.test(tope[0]) ? 'min' : 'max';
      actual.porcentaje = Number(tope[2]);
      continue;
    }
    // Las notas al pie no están en la lista.
    if (l.nivel === 0) continue;

    const previa = actual.entradas.at(-1);
    if (l.nivel > 1) {
      if (generalAbierto) {
        // "Daemon of Khorne, Bloodletters and … may be taken as Core choices":
        // el general se nombra por una regla, no por una unidad.
        const coma = l.texto.indexOf(',');
        const regla = l.enlaces.find((e) => !e.esUnidad && e.desde < coma)?.slug;
        const e = leerEntrada({ ...l, texto: l.texto, enlaces: l.enlaces });
        if (regla) e.siGeneralTieneRegla = regla;
        else e.aRevisar = true;
        e.texto = `If your General is a ${e.texto}`;
        actual.entradas.push(e);
      } else if (previa) {
        // "…chosen from the following list:" — las unidades vienen abajo.
        previa.unidades.push(...unidadesEn(l, 0, l.texto.length).filter((s) => !previa.unidades.includes(s)));
      }
      continue;
    }
    generalAbierto = /^\s*If your General is a:?\s*$/i.test(l.texto);
    if (generalAbierto) continue;
    const entrada = leerEntrada(l);
    // "0-1 Herdstone" y "Terrorgheist or Varghulf" nombran una unidad sin enlazarla.
    for (const tramo of l.texto.replace(/\bper\b.*$/i, '').split(/,|\bor\b|\band\b/)) {
      const slugSuelto = porNombre.get(tramo.replace(/^\s*\d+-\d+\s+/, '').trim().toLowerCase());
      if (!slugSuelto || entrada.unidades.includes(slugSuelto)) continue;
      const enlazada = l.enlaces.some((e) => e.esUnidad && e.slug === slugSuelto);
      if (enlazada) continue;
      entrada.unidades.push(slugSuelto);
      delete entrada.aRevisar;
    }
    actual.entradas.push(entrada);
  }

  if (categorias.length === 0) return null;
  return { slug, nombre, ejercito, categorias };
}

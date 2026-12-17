/**
 * Dobleuno · Parser del mirror de tow.whfb.app
 *
 * Lee los JSON de data/raw/ (que produce mirror-tow.ts) y escribe el corpus
 * normalizado en data/processed/. Valida con Zod.
 *
 * ── Qué cambió respecto de la versión anterior ───────────────────────────
 *
 * La anterior parseaba HTML con selectores CSS (`.rarity`, `.unit-category`)
 * que nunca existieron: el mirror bajaba el shell de carga de Next y el parser
 * terminaba extrayendo el <h1> del header del sitio. Ahora la entrada es el
 * JSON de Contentful que el propio sitio incrusta en la página, así que no hay
 * selectores ni heurística: se leen campos.
 *
 * ── Taxonomía: se guarda la del sitio, no una inventada ──────────────────
 *
 * El esquema viejo asumía 8 categorías de regla, 4 rarezas de item y 2
 * facciones. La realidad son 32 `ruleType`, 70 `magicItemType` y 19 ejércitos.
 * Forzar ese mapeo fue justamente lo que hizo que las 39 reglas cayeran todas
 * en `equipment`. Acá se guardan los slugs reales; si una vista necesita
 * agrupar más grueso, que lo haga con un mapeo explícito y a la vista.
 *
 * Uso:
 *   tsx scripts/parse-tow.ts              # todo lo que haya en data/raw/
 *   tsx scripts/parse-tow.ts --kind=rule  # solo un tipo
 *   tsx scripts/parse-tow.ts --verbose    # muestra las entradas que fallan
 */

import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseListaDeEjercito } from './parse-listas.js';
import { z } from 'zod';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const DATA_RAW = join(ROOT, 'data', 'raw');
const DATA_PROCESSED = join(ROOT, 'data', 'processed');

// ─── Schemas de salida ────────────────────────────────────────────────────

const FuenteSchema = z.object({
  /** Página del reglamento impreso. */
  page: z.string(),
  url: z.string(),
  lastVerified: z.string(),
});

const FiguraSchema = z.object({
  archivo: z.string(),
  url: z.string(),
  titulo: z.string(),
  epigrafe: z.string(),
  ancho: z.number(),
  alto: z.number(),
});

const ParsedRuleSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  /** Sección del reglamento: 'special-rules', 'the-combat-phase', … */
  ruleType: z.string(),
  /** Ejércitos o publicaciones a las que aplica. */
  associations: z.array(z.string()).default([]),
  /** Texto plano de la regla. */
  text: z.string(),
  /** Qué es cada línea de `text`. Ver formatoDeLineas. */
  format: z.array(z.string()).default([]),
  /** Slugs de reglas relacionadas, para navegación cruzada. */
  related: z.array(z.string()).default([]),
  /** Reglas que el propio texto enlaza, en el orden en que aparecen. */
  links: z.array(z.string()).default([]),
  /** Lugar del capítulo en el libro, y de la regla en el capítulo. */
  sectionOrder: z.number().nullable().default(null),
  order: z.number().nullable().default(null),
  figures: z.array(FiguraSchema).default([]),
  source: FuenteSchema,
});

const ParsedItemSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  /** Clasificación del sitio: 'Ability', 'Weapon', … */
  type: z.string().default(''),
  /** Costo en puntos. 0 = sin costo declarado. */
  cost: z.number().int().nonnegative().default(0),
  /** Listas de items por ejército: 'empire-of-man-magic-items-type', … */
  itemTypes: z.array(z.string()).default([]),
  associations: z.array(z.string()).default([]),
  text: z.string(),
  format: z.array(z.string()).default([]),
  source: FuenteSchema,
});

/**
 * Statline. Los valores van como string a propósito: el sitio usa `-`, `(+1)`,
 * `2D6` y otras notaciones que no son números.
 */
const PerfilSchema = z.record(z.string(), z.string());

const ParsedUnitSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  nameSingular: z.string().default(''),
  /** Ejército: 'empire-of-man', 'kingdom-of-bretonnia', … */
  army: z.string().default(''),
  associations: z.array(z.string()).default([]),
  /** 'Character', 'Core', 'Special', 'Rare', … */
  unitCategory: z.string().default(''),
  troopTypes: z.array(z.string()).default([]),
  profile: z.array(PerfilSchema).default([]),
  baseSize: z.string().default(''),
  unitSize: z.string().default(''),
  cost: z.number().int().nonnegative().nullable().default(null),
  costOverride: z.string().default(''),
  armourValue: z.string().default(''),
  equipment: z.string().default(''),
  specialRules: z.string().default(''),
  options: z.string().default(''),
  source: FuenteSchema,
});

export type ParsedRule = z.infer<typeof ParsedRuleSchema>;
export type ParsedItem = z.infer<typeof ParsedItemSchema>;
export type ParsedUnit = z.infer<typeof ParsedUnitSchema>;

// ─── Rich text de Contentful → texto plano ────────────────────────────────

interface RichNode {
  nodeType?: string;
  value?: string;
  content?: RichNode[];
}

/** Contenedores: sus hijos son bloques y van en líneas separadas. */
const NODOS_CONTENEDOR = new Set([
  'document',
  'unordered-list',
  'ordered-list',
  'table',
  'table-row',
  'blockquote',
]);

/**
 * Nodos que forman una línea: sus hijos son inline y se concatenan.
 *
 * Distinguirlos importa: un párrafo con un link en el medio ("durante la
 * <link>fase de Combate</link>, el modelo…") tiene tres hijos inline. Tratarlo
 * como contenedor mete saltos de línea en mitad de la oración.
 */
const NODOS_LINEA = new Set(['paragraph', 'list-item', 'table-cell', 'table-header-cell']);

/**
 * Campos escalares de una entrada embebida que vale la pena mostrar.
 *
 * Las etiquetas van en INGLÉS porque esto escribe `data/processed/`, que es el
 * corpus en inglés. Estaban en castellano —"Alcance", "Fuerza", "Penetración"—
 * y eso metía español adentro del original: 381 entradas quedaban con perfiles
 * mitad y mitad, del tipo
 *
 *     Acidic Vomit (Profile) · Alcance N/A, Fuerza 3, Penetración -1
 *
 * No es cosmético. Ese texto es la columna `description` de la base, la que la
 * app muestra cuando no hay traducción —las reglas que el traductor no pudo
 * procesar— y la que el traductor recibe como fuente. O sea que el "inglés"
 * que ve el jugador no era inglés, y el modelo recibía un original ya
 * contaminado con la lengua de destino.
 *
 * `AP` y no `Armour Piercing`: es la notación del propio reglamento en los
 * perfiles de arma, y aparece 66 veces así en la prosa del corpus.
 */
const CAMPOS_EMBEBIDOS: Array<[string, string]> = [
  ['range', 'Range'],
  ['strength', 'Strength'],
  ['armourPiercing', 'AP'],
  ['cost', 'Cost'],
  ['type', 'Type'],
];

/**
 * Aplana una entrada embebida (`embedded-entry-block` / `-inline`).
 *
 * El caso típico es `weaponProfile`: el perfil del arma con alcance, fuerza y
 * penetración. 523 reglas del corpus embeben una entrada así, y son
 * justamente las armas — el perfil es el contenido principal, no un adorno.
 */
function embebidaAPlano(target: unknown): string {
  if (!target || typeof target !== 'object') return '';
  const fields = (target as { fields?: Record<string, unknown> }).fields;
  if (!fields) return '';

  const partes: string[] = [];
  if (typeof fields.name === 'string') partes.push(fields.name);

  const escalares = CAMPOS_EMBEBIDOS.filter(([k]) => {
    const v = fields[k];
    return typeof v === 'string' || typeof v === 'number';
  }).map(([k, etiqueta]) => `${etiqueta} ${String(fields[k])}`);
  if (escalares.length > 0) partes.push(escalares.join(', '));

  // Sub-documentos (specialRules del perfil, por ejemplo).
  for (const [k, v] of Object.entries(fields)) {
    if (CAMPOS_EMBEBIDOS.some(([campo]) => campo === k) || k === 'name' || k === 'slug') continue;
    if (v && typeof v === 'object' && (v as RichNode).nodeType === 'document') {
      const texto = richTextToPlain(v);
      if (texto) partes.push(texto);
    }
  }

  if (typeof fields.bodyIndex === 'string' && fields.bodyIndex && partes.length <= 1) {
    partes.push(fields.bodyIndex);
  }
  return partes.filter(Boolean).join(' · ');
}

/**
 * Aplana un documento rich-text de Contentful.
 *
 * Para reglas e items casi siempre existe `bodyIndex`, que ya viene en texto
 * plano; esto hace falta para los campos de unidad (equipment, specialRules,
 * options), que solo vienen como documento, y para las entradas embebidas, que
 * `bodyIndex` no incluye.
 */
export function richTextToPlain(node: unknown): string {
  if (!node || typeof node !== 'object') return '';
  const n = node as RichNode;

  if (typeof n.value === 'string') return n.value;

  // Entradas embebidas: el contenido vive en data.target, no en content.
  if (n.nodeType === 'embedded-entry-block' || n.nodeType === 'embedded-entry-inline') {
    return embebidaAPlano((n as { data?: { target?: unknown } }).data?.target);
  }

  if (!Array.isArray(n.content)) return '';

  const partes = n.content.map(richTextToPlain);
  const tipo = n.nodeType ?? '';

  if (NODOS_CONTENEDOR.has(tipo)) return partes.filter((p) => p.trim()).join('\n').trim();
  if (NODOS_LINEA.has(tipo) || tipo.startsWith('heading-')) {
    return unirLinea(n.content, partes).trim();
  }

  // Inline (text, hyperlink, entry-hyperlink…) y nodos sin nodeType, que el
  // sitio usa como envoltorio: se concatenan, con la misma regla de vecindad.
  return unirLinea(n.content, partes);
}

/**
 * Une los hijos de un nodo de línea.
 *
 * Normalmente van pegados: un link en medio de una frase es parte de la frase,
 * y separarlo la corta. Pero dos referencias vecinas, sin una palabra entre
 * ellas, no son una frase: son una lista, y el sitio la marca solo con la
 * adyacencia.
 *
 * El caso concreto es `specialRules` de una unidad. Venía
 * "Counter ChargeFirst ChargeSwiftstride" — tres reglas pegadas en algo que no
 * se puede leer ni volver a separar. Son 500 unidades del corpus.
 */
function unirLinea(hijos: RichNode[], partes: string[]): string {
  let salida = '';
  for (let i = 0; i < partes.length; i++) {
    const vecinas = esReferencia(hijos[i - 1]?.nodeType) && esReferencia(hijos[i]?.nodeType);
    if (vecinas && salida && partes[i]) salida += ', ';
    salida += partes[i] ?? '';
  }
  return salida;
}

// ─── Qué es cada línea del texto plano ───────────────────────────────────

/**
 * El formato de cada línea que devuelve `richTextToPlain`, en el mismo orden:
 *
 *   p párrafo · i ambientación (todo en cursiva) · h título · l viñeta · o numerada
 *   w perfil de un arma · e:<formato> entrada embebida ("Nombre · texto…")
 *   t<tabla>.<fila>.<columna>[h] celda, con h si es encabezado
 *
 * Va aparte del texto para no tocarlo: de él salen los hash de la traducción. Y
 * como la traducción respeta los saltos de línea, sirve para los dos idiomas.
 * Si no coincide con el texto, devuelve [] y se muestra como párrafos.
 */
export function formatoDeLineas(node: unknown): string[] {
  let tablas = 0;

  const recorrer = (n: RichNode): Array<{ texto: string; formato: string }> => {
    const tipo = n.nodeType ?? '';
    if (tipo === 'embedded-entry-block') {
      const fields =
        (n as { data?: { target?: { fields?: Record<string, unknown> } } }).data?.target?.fields ?? {};
      const esArma = CAMPOS_EMBEBIDOS.slice(0, 3).some(([k]) => k in fields);
      const interno = Object.values(fields)
        .filter((v): v is RichNode => (v as RichNode | null)?.nodeType === 'document')
        .flatMap(recorrer)
        .map((l) => l.formato);
      return enLineas(richTextToPlain(n), (i) =>
        i > 0 ? (interno[i] ?? 'p') : esArma ? 'w' : `e:${interno[0] ?? 'p'}`,
      );
    }
    const hijos = n.content ?? [];
    if (tipo === 'table') {
      const tabla = tablas++;
      return hijos.flatMap((fila, f) =>
        (fila.content ?? []).flatMap((celda, c) =>
          enLineas(
            richTextToPlain(celda),
            () => `t${tabla}.${f}.${c}${celda.nodeType === 'table-header-cell' ? 'h' : ''}`,
          ),
        ),
      );
    }
    if (NODOS_CONTENEDOR.has(tipo)) {
      const vineta = tipo === 'unordered-list' ? 'l' : tipo === 'ordered-list' ? 'o' : null;
      const lineas = hijos.flatMap(recorrer);
      return vineta ? lineas.map((l) => ({ ...l, formato: vineta })) : lineas;
    }
    const formato = tipo.startsWith('heading-') ? 'h' : todoEnCursiva(n) ? 'i' : 'p';
    return enLineas(richTextToPlain(n), () => formato);
  };

  if (!node || typeof node !== 'object') return [];
  const lineas = recorrer(node);
  const igual = lineas.map((l) => l.texto).join('\n').trim() === richTextToPlain(node);
  return igual ? lineas.map((l) => l.formato) : [];
}

function enLineas(
  texto: string,
  formato: (linea: number) => string,
): Array<{ texto: string; formato: string }> {
  if (!texto.trim()) return [];
  return texto.split('\n').map((t, i) => ({ texto: t, formato: formato(i) }));
}

function todoEnCursiva(n: RichNode): boolean {
  const textos: Array<RichNode & { marks?: Array<{ type: string }> }> = [];
  const juntar = (x: RichNode): void => {
    if (typeof x.value === 'string') {
      if (x.value.trim()) textos.push(x);
    } else (x.content ?? []).forEach(juntar);
  };
  juntar(n);
  return textos.length > 0 && textos.every((t) => t.marks?.some((m) => m.type === 'italic'));
}

const NODOS_LISTA = new Set(['unordered-list', 'ordered-list']);

/**
 * Las opciones de una unidad, conservando la jerarquía de la lista.
 *
 * El sitio las publica como listas anidadas: "Any unit may:" y, adentro, cada
 * mejora con su costo. `richTextToPlain` concatena los hijos de un ítem, así
 * que el encabezado quedaba pegado a la primera opción ("may:Upgrade one…") y
 * no había forma de saber dónde terminaba un grupo y empezaba el otro.
 *
 * Cada ítem va en su línea, con dos espacios por nivel. Es una función aparte
 * y no un cambio en `richTextToPlain` porque esa arma también el texto de
 * reglas e items: tocarla cambia los hash y obliga a retraducir el corpus.
 */
export function opcionesAPlano(node: unknown): string {
  const lineas: string[] = [];

  const recorrer = (n: RichNode, nivel: number): void => {
    const tipo = n.nodeType ?? '';
    const hijos = n.content ?? [];

    if (NODOS_LISTA.has(tipo)) {
      for (const item of hijos) recorrer(item, nivel + 1);
      return;
    }
    if (tipo === 'document' || tipo === 'list-item') {
      for (const hijo of hijos) recorrer(hijo, nivel);
      return;
    }
    const linea = richTextToPlain(n).replace(/\s+/g, ' ').trim();
    if (linea) lineas.push('  '.repeat(Math.max(0, nivel)) + linea);
  };

  if (node && typeof node === 'object') recorrer(node, -1);
  return lineas.join('\n');
}

const NODOS_REFERENCIA = new Set([
  'entry-hyperlink',
  'embedded-entry-inline',
  'embedded-entry-block',
]);

function esReferencia(tipo: string | undefined): boolean {
  return tipo !== undefined && NODOS_REFERENCIA.has(tipo);
}

// ─── Helpers de lectura ───────────────────────────────────────────────────

interface RawFile {
  kind: 'rule' | 'item' | 'unit' | 'spell';
  slug: string;
  url: string;
  fetchedAt: string;
  entry?: { fields?: Record<string, unknown> };
}

interface LinkedEntry {
  fields?: { slug?: string; name?: string };
}

/**
 * Un valor del statline como texto.
 *
 * Los perfiles del sitio vienen con valores string ("4", "-", "2D6"), pero el
 * JSON no lo garantiza. `String(v)` sobre un objeto da "[object Object]", que
 * entraría al statline sin que nada falle — y un perfil con esa cadena adentro
 * es peor que uno vacío, porque parece un dato.
 */
function aTexto(v: unknown): string {
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  return '';
}

/** Slugs de una lista de entradas linkeadas (ruleType, association, …). */
function slugs(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((e) => (e as LinkedEntry)?.fields?.slug)
    .filter((s): s is string => typeof s === 'string');
}

/** Nombres de una lista de entradas linkeadas. */
function nombres(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((e) => (e as LinkedEntry)?.fields?.name)
    .filter((s): s is string => typeof s === 'string');
}

function texto(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

function numero(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

/**
 * Página del reglamento. Algunas entradas traen `pageReferenceOverride` con
 * cosas como "90 & 127", que gana sobre el número.
 */
function pagina(fields: Record<string, unknown>): string {
  const override = texto(fields.pageReferenceOverride);
  if (override) return override;
  const n = numero(fields.pageReference);
  return n === null ? '' : String(n);
}

/** `forces-of-fantasy` y `ravening-hordes` son publicaciones, no ejércitos. */
const NO_ES_EJERCITO = new Set(['forces-of-fantasy', 'ravening-hordes']);

/** El capítulo del libro al que pertenece la regla. */
function primerCapitulo(fields: Record<string, unknown>): Record<string, unknown> | undefined {
  const tipos = fields.ruleType;
  if (!Array.isArray(tipos)) return undefined;
  return (tipos[0] as { fields?: Record<string, unknown> } | undefined)?.fields;
}

interface NodoConDestino extends RichNode {
  content?: NodoConDestino[];
  data?: {
    target?: {
      sys?: { contentType?: { sys?: { id?: string } } };
      fields?: Record<string, unknown>;
    };
  };
}

/**
 * Recorre los nodos del texto sin meterse en lo enlazado: el destino de un link
 * trae su propio texto adentro, con sus propios links y figuras.
 */
function recorrerCuerpo(node: unknown, ver: (n: NodoConDestino) => void): void {
  if (!node || typeof node !== 'object') return;
  const n = node as NodoConDestino;
  ver(n);
  for (const h of n.content ?? []) recorrerCuerpo(h, ver);
}

/**
 * Las reglas que el texto enlaza.
 *
 * `relatedLinks` es otra cosa: son las que el sitio sugiere al pie, y en la
 * mitad del corpus está vacío. "Close Order" es una sola línea que manda a
 * "Close Order Formation", y ese enlace sólo está en el texto.
 */
function reglasEnlazadas(body: unknown, propia: string): string[] {
  const salida = new Set<string>();
  recorrerCuerpo(body, (n) => {
    const destino = n.nodeType === 'entry-hyperlink' ? n.data?.target : undefined;
    const tipo = destino?.sys?.contentType?.sys?.id;
    if (tipo !== 'rule' && tipo !== 'spell') return;
    const suyo = texto(destino?.fields?.slug);
    const slug = tipo === 'spell' ? slugDeHechizo(suyo) : suyo;
    if (slug && slug !== propia) salida.add(slug);
  });
  return [...salida];
}

/**
 * Los hechizos se guardan como reglas del capítulo `spells`. Dos se llaman
 * igual que una regla especial: ésos llevan sufijo para no pisarla.
 */
const HECHIZOS_HOMONIMOS = new Set(['soul-eater', 'storm-call']);

export function slugDeHechizo(slug: string): string {
  return HECHIZOS_HOMONIMOS.has(slug) ? `${slug}-spell` : slug;
}

/** Los saberes cuya lista de hechizos muestra el texto ("Battle Magic Lore"). */
function saberesEmbebidos(body: unknown): string[] {
  const salida: string[] = [];
  recorrerCuerpo(body, (n) => {
    if (n.data?.target?.sys?.contentType?.sys?.id !== 'magicLore') return;
    const slug = texto(n.data.target.fields?.slug);
    if (slug) salida.push(slug);
  });
  return salida;
}

/** Las figuras del texto, en orden. El id de la imagen hace único al archivo. */
function figuras(body: unknown): z.infer<typeof FiguraSchema>[] {
  const salida = new Map<string, z.infer<typeof FiguraSchema>>();
  recorrerCuerpo(body, (n) => {
    if (n.nodeType !== 'embedded-asset-block') return;
    const f = n.data?.target?.fields;
    const file = f?.file as
      | { url?: string; details?: { image?: { width?: number; height?: number } } }
      | undefined;
    if (!f || !file?.url) return;
    const partes = file.url.split('/');
    const archivo = `${partes.at(-3) ?? 'figura'}-${partes.at(-1)}`.replace(/[^\w.-]/g, '_');
    salida.set(archivo, {
      archivo,
      url: file.url.startsWith('//') ? `https:${file.url}` : file.url,
      titulo: texto(f.title),
      epigrafe: texto(f.description),
      ancho: file.details?.image?.width ?? 0,
      alto: file.details?.image?.height ?? 0,
    });
  });
  return [...salida.values()];
}

// ─── Parsers por tipo ─────────────────────────────────────────────────────

function parseRule(raw: RawFile): ParsedRule {
  const f = raw.entry?.fields ?? {};
  return ParsedRuleSchema.parse({
    id: `rule-${raw.slug}`,
    slug: raw.slug,
    name: texto(f.name),
    ruleType: slugs(f.ruleType)[0] ?? '',
    associations: slugs(f.association),
    // El documento completo gana sobre bodyIndex: ese campo omite las entradas
    // embebidas, y con ellas el perfil de las armas. Son 742 reglas del corpus.
    text: richTextToPlain(f.body) || texto(f.bodyIndex) || richTextToPlain(f.description),
    format: formatoDeLineas(f.body),
    related: slugs(f.relatedLinks),
    links: reglasEnlazadas(f.body, raw.slug),
    sectionOrder: numero(primerCapitulo(f)?.order),
    order: numero(f.order),
    figures: figuras(f.body),
    source: { page: pagina(f), url: raw.url, lastVerified: raw.fetchedAt.slice(0, 10) },
  });
}

/**
 * Un hechizo: la ambientación, su ficha (saber, tipo, valor, alcance) y el
 * efecto. La tabla del cuerpo repite la ficha sin etiquetas legibles en texto
 * plano, así que se reescribe en líneas "Campo: valor".
 */
export function parseSpell(raw: RawFile): ParsedRule {
  const f = raw.entry?.fields ?? {};
  const bloques = (f.body as RichNode | undefined)?.content ?? [];
  const ficha = bloques
    .filter((b) => b.nodeType === 'table')
    .flatMap((b) => b.content ?? [])
    .map((fila) => (fila.content ?? []).map((c) => richTextToPlain(c).trim()))
    .filter((celdas) => celdas[0] && celdas[1])
    .map(([campo, ...valor]) => `${campo}: ${valor.join(' ')}`);
  const saberes = nombres(f.magicLore).map((n) => n.replace(/ Lore$/, ''));
  const efecto = { nodeType: 'document', content: bloques.filter((b) => b.nodeType !== 'table') };
  const ambientacion = richTextToPlain(f.description);
  const datos = [...(saberes.length > 0 ? [`Lore: ${saberes.join(', ')}`] : []), ...ficha];
  const slug = slugDeHechizo(raw.slug);

  return ParsedRuleSchema.parse({
    id: `rule-${slug}`,
    slug,
    name: texto(f.name),
    ruleType: 'spells',
    associations: slugs(f.association),
    text: [ambientacion, ...datos, richTextToPlain(efecto)].filter(Boolean).join('\n'),
    format: [
      ...(ambientacion ? ambientacion.split('\n').map(() => 'i') : []),
      ...datos.map(() => 'l'),
      ...formatoDeLineas(efecto),
    ],
    related: [],
    links: reglasEnlazadas(f.body, slug),
    sectionOrder: CAPITULO_HECHIZOS,
    order: numero(f.order),
    figures: figuras(f.body),
    source: { page: pagina(f), url: raw.url, lastVerified: raw.fetchedAt.slice(0, 10) },
  });
}

/** Justo después de "The Lores of Magic", que es el 290. */
const CAPITULO_HECHIZOS = 291;

function parseItem(raw: RawFile): ParsedItem {
  const f = raw.entry?.fields ?? {};
  return ParsedItemSchema.parse({
    id: `item-${raw.slug}`,
    slug: raw.slug,
    name: texto(f.name),
    type: texto(f.type),
    cost: numero(f.cost) ?? 0,
    itemTypes: slugs(f.magicItemType),
    associations: slugs(f.association),
    // El documento completo gana sobre bodyIndex: ese campo omite las entradas
    // embebidas, y con ellas el perfil de las armas. Son 742 reglas del corpus.
    text: richTextToPlain(f.body) || texto(f.bodyIndex) || richTextToPlain(f.description),
    format: formatoDeLineas(f.body),
    source: { page: pagina(f), url: raw.url, lastVerified: raw.fetchedAt.slice(0, 10) },
  });
}

function parseUnit(raw: RawFile): ParsedUnit {
  const f = raw.entry?.fields ?? {};
  const asociaciones = slugs(f.association);

  const perfil = Array.isArray(f.unitProfile)
    ? (f.unitProfile as unknown[])
        .filter((p): p is Record<string, unknown> => !!p && typeof p === 'object')
        .map((p) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, aTexto(v)])))
    : [];

  return ParsedUnitSchema.parse({
    id: `unit-${raw.slug}`,
    slug: raw.slug,
    name: texto(f.name),
    nameSingular: texto(f.nameSingular),
    army: asociaciones.find((a) => !NO_ES_EJERCITO.has(a)) ?? '',
    associations: asociaciones,
    unitCategory: nombres(f.unitCategory)[0] ?? '',
    troopTypes: nombres(f.troopType),
    profile: perfil,
    baseSize: texto(f.baseSize),
    unitSize: texto(f.unitSize),
    cost: numero(f.cost),
    costOverride: texto(f.costOverride),
    armourValue: texto(f.armourValue),
    equipment: richTextToPlain(f.equipment),
    specialRules: richTextToPlain(f.specialRules),
    options: opcionesAPlano(f.options),
    source: { page: pagina(f), url: raw.url, lastVerified: raw.fetchedAt.slice(0, 10) },
  });
}

// ─── Orquestación ─────────────────────────────────────────────────────────

export interface ParseStats {
  rules: number;
  items: number;
  units: number;
  failed: number;
}

interface CliArgs {
  kind: 'rule' | 'item' | 'unit' | 'all';
  verbose: boolean;
}

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = { kind: 'all', verbose: false };
  for (const a of argv) {
    if (a === '--verbose' || a === '-v') args.verbose = true;
    else if (a.startsWith('--kind=')) {
      const v = a.slice('--kind='.length);
      if (v === 'rule' || v === 'item' || v === 'unit' || v === 'all') args.kind = v;
    }
  }
  return args;
}

function leerCrudos(kind: RawFile['kind'], dir: string): RawFile[] {
  const sub = join(dir, kind);
  if (!existsSync(sub)) return [];
  return readdirSync(sub)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(join(sub, f), 'utf-8')) as RawFile);
}

/**
 * El trabajo es sincrónico, pero la firma es async a propósito: `kb-sync.ts` la
 * carga por dynamic import y la tipa como `ParseAllFn`, que devuelve Promise, y
 * `rules-sync.ts` la espera. Que parezca async es el contrato, no un descuido.
 */
// eslint-disable-next-line @typescript-eslint/require-await
export async function parseAll(
  args: CliArgs = { kind: 'all', verbose: false },
  opts: { dataDir?: string; outDir?: string; silent?: boolean } = {},
): Promise<ParseStats> {
  const dataDir = opts.dataDir ?? DATA_RAW;
  const outDir = opts.outDir ?? DATA_PROCESSED;
  const silent = opts.silent ?? false;
  const log = (m: string): void => {
    if (!silent) console.log(m);
  };

  const stats: ParseStats = { rules: 0, items: 0, units: 0, failed: 0 };
  mkdirSync(outDir, { recursive: true });

  const trabajos = [
    { kind: 'rule' as const, parser: parseRule, salida: 'rules.json', campo: 'rules' as const },
    {
      kind: 'item' as const,
      parser: parseItem,
      salida: 'magic-items.json',
      campo: 'items' as const,
    },
    { kind: 'unit' as const, parser: parseUnit, salida: 'units.json', campo: 'units' as const },
  ];

  for (const t of trabajos) {
    if (args.kind !== 'all' && args.kind !== t.kind) continue;
    const crudos = leerCrudos(t.kind, dataDir);
    const salida: Array<{ slug: string }> = [];

    for (const raw of crudos) {
      try {
        salida.push(t.parser(raw));
      } catch (err) {
        stats.failed++;
        if (args.verbose) console.error(`  [fail] ${t.kind}/${raw.slug}: ${(err as Error).message}`);
      }
    }

    if (t.kind === 'rule') {
      const hechizos = leerCrudos('spell', dataDir);
      const porSaber = new Map<string, string[]>();
      for (const h of hechizos) {
        for (const s of slugs(h.entry?.fields?.magicLore)) {
          porSaber.set(s, [...(porSaber.get(s) ?? []), slugDeHechizo(h.slug)]);
        }
      }
      // La regla de cada saber enlaza sus hechizos, que el sitio lista aparte.
      const cuerpos = new Map(crudos.map((r) => [r.slug, r.entry?.fields?.body]));
      for (const regla of salida as ParsedRule[]) {
        const suyos = saberesEmbebidos(cuerpos.get(regla.slug)).flatMap(
          (s) => porSaber.get(s) ?? [],
        );
        if (suyos.length > 0) regla.links = [...new Set([...regla.links, ...suyos])];
      }
      salida.push(...hechizos.map(parseSpell));
    }

    // Orden estable: el diff entre corridas tiene que ser legible.
    salida.sort((a, b) => a.slug.localeCompare(b.slug));
    writeFileSync(join(outDir, t.salida), JSON.stringify(salida, null, 2), 'utf-8');
    stats[t.campo] = salida.length;
    log(`[parse] ${t.salida}: ${salida.length} entradas`);
  }

  if (args.kind === 'all' || args.kind === 'rule') {
    const unidadPorNombre = new Map(
      leerCrudos('unit', dataDir).map((u) => [texto(u.entry?.fields?.name).toLowerCase(), u.slug]),
    );
    const listas = leerCrudos('rule', dataDir)
      .filter((r) => r.slug.endsWith('-army-list'))
      .map((r) => {
        const f = r.entry?.fields ?? {};
        return parseListaDeEjercito(
          r.slug,
          texto(f.name),
          r.slug.replace(/(-legacy)?-army-list$/, ''),
          f.body,
          unidadPorNombre,
        );
      })
      .filter((l) => l !== null);
    writeFileSync(join(outDir, 'army-lists.json'), JSON.stringify(listas, null, 2), 'utf-8');
    log(`[parse] army-lists.json: ${listas.length} entradas`);
  }

  if (stats.failed > 0) log(`[parse] ${stats.failed} entradas fallaron el schema`);
  return stats;
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const stats = await parseAll(args);
  console.log(
    `\n[parse] Listo: ${stats.rules} reglas · ${stats.items} items · ${stats.units} unidades`,
  );
  if (stats.failed > 0) process.exit(1);
}

const isMain = import.meta.url === `file:///${process.argv[1]?.replace(/\\/g, '/')}`;
if (isMain) {
  main().catch((e) => {
    console.error('Error fatal:', e);
    process.exit(1);
  });
}

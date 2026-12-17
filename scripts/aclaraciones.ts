/**
 * Dobleuno · Erratas y preguntas frecuentes oficiales.
 *
 * tow.whfb.app las publica enteras en dos páginas, /faq y /errata. Las fichas
 * sólo traen el título de las suyas: con eso se arma qué regla, objeto o unidad
 * aclara cada una.
 *
 * Uso:
 *   tsx scripts/aclaraciones.ts            # baja las dos páginas y las procesa
 *   tsx scripts/aclaraciones.ts --local    # procesa lo ya bajado
 *
 * Escribe data/processed/aclaraciones.json. La traducción vive aparte, en
 * data/translated/aclaraciones.es.json, y la carga el seed.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

import { extractNextData, parseRobotsTxt } from './mirror-tow.js';
import { richTextToPlain, slugDeHechizo } from './parse-tow.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CRUDO = join(ROOT, 'data', 'raw', 'aclaracion');
const DESTINO = join(ROOT, 'data', 'processed', 'aclaraciones.json');
const BASE = process.env.TOW_BASE_URL ?? 'https://tow.whfb.app';
/** Genérico a propósito: no identifica a quien lo corre. */
const USER_AGENT = process.env.MIRROR_UA ?? 'Mozilla/5.0 (compatible; personal-mirror/1.0)';
const PAUSA_MS = 2000;
const MINIMO = 200;

const PAGINAS = { faq: 'faq', errata: 'errata' } as const;
export type TipoDeAclaracion = keyof typeof PAGINAS;

export interface Aclaracion {
  id: string;
  kind: TipoDeAclaracion;
  /** La pregunta, o qué se corrige ("Page 44 - Alchemist's Mask"). */
  title: string;
  text: string;
  /** Documento oficial y versión. */
  document: string;
  /** Capítulo o publicación: 'combat', 'arcane-journal-…'. */
  section: string;
  order: number;
  /** Ids de las fichas que aclara: 'rule-turn', 'item-…', 'unit-…'. */
  refs: string[];
}

interface EntradaCruda {
  sys?: { id?: string };
  fields?: {
    name?: string;
    question?: string;
    body?: unknown;
    source?: string;
    order?: number;
    ruleType?: { fields?: { slug?: string; order?: number } };
  };
}

/** De id de Contentful a las fichas que lo enlazan. */
export function fichasPorAclaracion(
  fichas: Array<{ kind: string; slug: string; crossReference?: unknown }>,
): Map<string, string[]> {
  const mapa = new Map<string, string[]>();
  for (const f of fichas) {
    const recorrer = (nodo: unknown): void => {
      if (!nodo || typeof nodo !== 'object') return;
      for (const [clave, valor] of Object.entries(nodo)) {
        if ((clave === 'faq' || clave === 'errata') && Array.isArray(valor)) {
          for (const v of valor as EntradaCruda[]) {
            const id = v.sys?.id;
            if (!id) continue;
            const previas = mapa.get(id) ?? [];
            const ref = `${f.kind}-${f.slug}`;
            if (!previas.includes(ref)) mapa.set(id, [...previas, ref]);
          }
        } else recorrer(valor);
      }
    };
    recorrer(f.crossReference);
  }
  return mapa;
}

export function procesar(
  kind: TipoDeAclaracion,
  entradas: EntradaCruda[],
  fichas: Map<string, string[]>,
): Aclaracion[] {
  return entradas.flatMap((e) => {
    const id = e.sys?.id;
    const title = (e.fields?.question ?? e.fields?.name ?? '').trim();
    const text = richTextToPlain(e.fields?.body).trim();
    if (!id || !title || !text) return [];
    const seccion = e.fields?.ruleType?.fields;
    return [
      {
        id: `${kind}-${id}`,
        kind,
        title,
        text,
        document: e.fields?.source ?? '',
        section: seccion?.slug ?? '',
        order: (seccion?.order ?? 999) * 1000 + (e.fields?.order ?? 0),
        refs: fichas.get(id) ?? [],
      },
    ];
  });
}

async function bajar(): Promise<void> {
  const pedir = async (ruta: string): Promise<string> => {
    const res = await fetch(`${BASE}${ruta}`, { headers: { 'User-Agent': USER_AGENT } });
    if (!res.ok) throw new Error(`${ruta}: HTTP ${res.status}`);
    return res.text();
  };
  const robots = parseRobotsTxt(await pedir('/robots.txt'), USER_AGENT);
  mkdirSync(CRUDO, { recursive: true });
  for (const [kind, pagina] of Object.entries(PAGINAS)) {
    if (!robots.isAllowed(`${BASE}/${pagina}`)) throw new Error(`robots.txt no permite /${pagina}`);
    await sleep(PAUSA_MS);
    const entries = extractNextData(await pedir(`/${pagina}`))?.props?.pageProps?.entries;
    // Si el sitio cambia de forma, mejor fallar que pisar lo bueno con nada.
    if (!Array.isArray(entries) || entries.length < MINIMO) {
      throw new Error(`/${pagina} no trajo las entradas esperadas`);
    }
    writeFileSync(join(CRUDO, `${kind}.json`), JSON.stringify(entries), 'utf-8');
    console.log(`[aclaraciones] ${kind}: ${entries.length} bajadas`);
  }
}

interface Ficha {
  kind: string;
  slug: string;
  crossReference?: unknown;
}

function leerFichas(): Ficha[] {
  return ['rule', 'item', 'unit', 'spell'].flatMap((kind) => {
    const dir = join(ROOT, 'data', 'raw', kind);
    if (!existsSync(dir)) return [];
    return readdirSync(dir)
      .filter((f) => f.endsWith('.json'))
      .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf-8')) as Ficha)
      .map((f) => (kind === 'spell' ? { ...f, kind: 'rule', slug: slugDeHechizo(f.slug) } : f));
  });
}

async function main(): Promise<void> {
  if (!process.argv.includes('--local')) await bajar();
  const fichas = fichasPorAclaracion(leerFichas());
  const todas = (Object.keys(PAGINAS) as TipoDeAclaracion[]).flatMap((kind) =>
    procesar(
      kind,
      JSON.parse(readFileSync(join(CRUDO, `${kind}.json`), 'utf-8')) as EntradaCruda[],
      fichas,
    ),
  );
  writeFileSync(DESTINO, JSON.stringify(todas, null, 2), 'utf-8');
  const sueltas = todas.filter((a) => a.refs.length === 0).length;
  console.log(`[aclaraciones] ${todas.length} procesadas, ${sueltas} sin ficha`);
}

const isMain = import.meta.url === `file:///${process.argv[1]?.replace(/\\/g, '/')}`;
if (isMain) {
  main().catch((e) => {
    console.error('Error fatal:', e);
    process.exit(1);
  });
}

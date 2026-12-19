/**
 * El oráculo sin servidor: el mismo camino que apps/server/src/lib/rag.ts
 * (reglas elegidas, selección por nombre con DeepSeek, búsqueda de texto,
 * erratas y preguntas oficiales), sobre el reglamento en memoria.
 */
import { LARGO_DE_REGLA_CORTA, type TurnoPrevio } from '@dobleuno/shared';
import {
  buildUserPrompt,
  citarLasFuentes,
  conCorchetes,
  enIdioma,
  extractCitations,
  INSTRUCCIONES_SELECTOR,
  leerNombres,
  LIMITE_CONTEXTO,
  MAX_REGLAS,
  normalizarNombre,
  separarAnalisis,
  SIN_CONTEXTO,
  type Fragmento,
} from '@dobleuno/shared/oraculo';
import { DOBLEUNO_SYSTEM_PROMPT } from '@dobleuno/shared/prompts/oraculo';
import type { Idioma } from '@dobleuno/shared/texto';

import { lexemas, nombreEnTitulo, puntaje, soloPalabras, vector, type Vector } from './busqueda.js';
import { leerClave, llamarLLM } from './deepseek.js';
import { reglamento, type Reglamento } from './reglamento.js';
import { anunciar, empezarConsulta, medir } from './registro.js';

export type Origen = 'elegidas' | 'seleccion' | 'lexico' | 'none';

export interface Pregunta {
  question: string;
  faction?: string;
  limit?: number;
  lang?: Idioma;
  rules?: string[];
  history?: TurnoPrevio[];
  /**
   * ¿La respuesta final razona antes de contestar? Por defecto no: medido en
   * doc/qa/historial-oraculo.md, razonar más que duplica el tiempo (6,2 s
   * contra 2,7 s, con picos de 18 s) sin mejorar los términos acertados. Se
   * puede prender desde el modo debug para comparar. El selector nunca razona.
   */
  razonar?: boolean;
}

// ─── Índices ─────────────────────────────────────────────────────────────

interface Indice {
  vectores: Map<string, Vector>;
  /** Para "¿qué hace el Talisman of Protection?": el nombre escrito tal cual. */
  nombres: Map<string, { en: string; es: string }>;
}
const indices: Partial<Record<Idioma, Indice>> = {};

/**
 * Se arma la primera vez que se pregunta en cada idioma. En español es la
 * columna `tsv` (título en inglés + cuerpo en español); en inglés, título y
 * cuerpo en inglés, como arma la consulta el servidor.
 */
function indice(rg: Reglamento, lang: Idioma): Indice {
  const previo = indices[lang];
  if (previo) return previo;
  const vectores = new Map<string, Vector>();
  const nombres = new Map<string, { en: string; es: string }>();
  for (const c of rg.chunks) {
    vectores.set(c.id, vector(c.title, lang === 'en' ? (c.textEn ?? c.text) : c.text, lang));
    nombres.set(c.id, { en: nombreEnTitulo(c.title), es: nombreEnTitulo(c.titleEs ?? c.title) });
  }
  const nuevo = { vectores, nombres };
  indices[lang] = nuevo;
  return nuevo;
}

// ─── Búsquedas ───────────────────────────────────────────────────────────

interface Opciones {
  faction?: string;
  limit: number;
  lang: Idioma;
}

export function buscarLexico(
  rg: Reglamento,
  pregunta: string,
  o: Opciones,
): Array<{ chunk: Fragmento; nombrado: boolean }> {
  const consulta = new Set(lexemas(pregunta, o.lang));
  if (consulta.size === 0) return [];
  const { vectores, nombres } = indice(rg, o.lang);
  const texto = ` ${soloPalabras(pregunta)} `;
  const largo = (n: string): number => (n && texto.includes(` ${n} `) ? n.length : 0);
  const encontrados: Array<{ chunk: Fragmento; score: number; nombrado: number }> = [];
  for (const c of rg.chunks) {
    if (c.source === 'faq' || (o.faction && c.faction !== o.faction)) continue;
    const score = puntaje(vectores.get(c.id) ?? new Map<string, number>(), consulta);
    if (score <= 0) continue;
    const n = nombres.get(c.id);
    encontrados.push({ chunk: c, score, nombrado: n ? Math.max(largo(n.en), largo(n.es)) : 0 });
  }
  return encontrados
    .sort((a, b) => b.nombrado - a.nombrado || b.score - a.score || (a.chunk.id < b.chunk.id ? -1 : 1))
    .slice(0, o.limit)
    .map((e) => ({ chunk: e.chunk, nombrado: e.nombrado > 0 }));
}

function porId(rg: Reglamento, ids: string[]): Fragmento[] {
  return ids.map((id) => rg.fragmentoPorId.get(id)).filter((c): c is Fragmento => c !== undefined);
}

const TIMEOUT_SELECTOR_MS = 8_000;
let nombresDeReglas: { lista: string[]; idPorNombre: Map<string, string> } | null = null;

/** Ids de las reglas que DeepSeek elige por nombre. [] ante cualquier problema. */
export async function seleccionarReglas(rg: Reglamento, pregunta: string): Promise<string[]> {
  if (!(await leerClave())) return [];
  if (!nombresDeReglas) {
    // Mismo orden que el servidor: el proveedor reusa su caché si el texto es idéntico.
    const reglas = rg.chunks
      .filter((c) => c.source === 'rule')
      .sort((a, b) => (a.title < b.title ? -1 : a.title > b.title ? 1 : a.id < b.id ? -1 : 1));
    nombresDeReglas = {
      lista: reglas.map((c) => c.title),
      idPorNombre: new Map(reglas.map((c) => [normalizarNombre(c.title), c.id])),
    };
  }
  const { lista, idPorNombre } = nombresDeReglas;
  try {
    const respuesta = await llamarLLM({
      system: INSTRUCCIONES_SELECTOR + lista.join('\n'),
      user: pregunta,
      temperature: 0,
      maxTokens: 300,
      json: true,
      razonar: false,
      timeoutMs: TIMEOUT_SELECTOR_MS,
      maxRetries: 0,
      paso: 'selector',
    });
    const nombres = leerNombres(respuesta);
    const ids = nombres
      .map((n) => idPorNombre.get(normalizarNombre(n)))
      .filter((id): id is string => id !== undefined);
    anunciar({
      etapa: 'selector',
      texto: nombres.join(', ') || '(ninguna)',
      datos: { pedidas: nombres.length, encontradas: ids.length, descartadas: nombres.filter((n) => !idPorNombre.has(normalizarNombre(n))) },
    });
    return [...new Set(ids)].slice(0, MAX_REGLAS);
  } catch {
    return [];
  }
}

async function buscarSeleccion(rg: Reglamento, pregunta: string, limit: number): Promise<Fragmento[]> {
  const ids = await seleccionarReglas(rg, pregunta);
  const lugares = Math.min(MAX_REGLAS, limit - Math.floor(limit / 3));
  return porId(rg, ids.slice(0, lugares));
}

const MAX_DESARROLLO = 2;

function buscarElegidas(rg: Reglamento, slugs: string[]) {
  const nombradas = slugs
    .map((s) => rg.reglaPorSlug.get(s))
    .filter((r) => r !== undefined && r.description.length < LARGO_DE_REGLA_CORTA)
    .flatMap((r) => r!.links.slice(0, MAX_DESARROLLO));
  const unicas = [...new Set(slugs)];
  const extra = [...new Set(nombradas)].filter((s) => !unicas.includes(s));
  const chunkDe = (slug: string): string => `chunk-rule-${slug}`;
  return { elegidas: porId(rg, unicas.map(chunkDe)), desarrollo: porId(rg, extra.map(chunkDe)) };
}

const MAX_CITADAS = 8;

function buscarCitadas(rg: Reglamento, previas: TurnoPrevio[]): Fragmento[] {
  const refs = [...new Set(previas.flatMap((t) => t.refs))].slice(-MAX_CITADAS);
  return porId(rg, refs.flatMap((r) => [`chunk-${r}`, `chunk-${r}-perfil`, `chunk-${r}-reglas`]));
}

const MAX_ACLARACIONES = 5;
const MIN_PUNTAJE = 0.3;

interface IndiceFaq {
  docs: Array<{ c: Fragmento; v: Vector; titulo: Set<string>; refs: string[] }>;
}
const indicesFaq: Partial<Record<Idioma, IndiceFaq>> = {};

function indiceFaq(rg: Reglamento, lang: Idioma): IndiceFaq {
  const previo = indicesFaq[lang];
  if (previo) return previo;
  const aclaraciones = new Map(rg.rulings.map((r) => [r.id, r]));
  const docs = rg.chunks
    .filter((c) => c.source === 'faq' && aclaraciones.has(c.ref))
    .map((c) => ({
      c,
      v:
        lang === 'en'
          ? vector('', `${c.title} ${c.textEn ?? c.text}`, 'en')
          : (indice(rg, 'es').vectores.get(c.id) ?? new Map<string, number>()),
      titulo: new Set(lexemas(lang === 'en' ? c.title : (c.titleEs ?? c.title), lang)),
      refs: aclaraciones.get(c.ref)?.refs ?? [],
    }));
  const nuevo = { docs };
  indicesFaq[lang] = nuevo;
  return nuevo;
}

/** Las erratas y preguntas oficiales que vienen al caso (ver `buscarAclaraciones` en rag.ts). */
export function buscarAclaraciones(rg: Reglamento, pregunta: string, chunks: Fragmento[], lang: Idioma): Fragmento[] {
  const { docs } = indiceFaq(rg, lang);
  const palabras = [...new Set(lexemas(pregunta, lang))];
  const elegidas = new Set(['', ...chunks.map((c) => c.ref)]);
  const pesos = new Map<string, number>();
  for (const p of palabras) {
    const n = docs.filter((d) => d.v.has(p)).length;
    if (n > 0) pesos.set(p, Math.log(docs.length / n));
  }
  const total = Math.max([...pesos.values()].reduce((a, b) => a + b, 0), 1);
  return docs
    .map((d) => {
      let suma = 0;
      let alguna = false;
      for (const [p, peso] of pesos) {
        if (!d.v.has(p)) continue;
        alguna = true;
        suma += peso * (d.titulo.has(p) ? 1 : 0.4);
      }
      const deFicha = d.refs.some((r) => elegidas.has(r));
      return { c: d.c, alguna, score: suma / total + (deFicha ? 0.2 : 0) };
    })
    .filter((d) => d.alguna && d.score >= MIN_PUNTAJE)
    .sort((a, b) => b.score - a.score || (a.c.id < b.c.id ? -1 : 1))
    .slice(0, MAX_ACLARACIONES)
    .map((d) => d.c);
}

const MAX_ENLAZADAS = 4;

function buscarEnlazadas(rg: Reglamento, desde: Fragmento[]): Fragmento[] {
  const slugDe = (c: Fragmento): string => c.id.replace(/^chunk-rule-/, '');
  const vistas = new Set(desde.filter((c) => c.source === 'rule').map(slugDe));
  const menciones = new Map<string, number>();
  let nivel = [...vistas];
  for (let salto = 0; salto < 2 && nivel.length > 0; salto++) {
    const siguiente = new Set<string>();
    for (const slug of nivel) {
      for (const l of rg.reglaPorSlug.get(slug)?.links ?? []) {
        if (vistas.has(l)) continue;
        menciones.set(l, (menciones.get(l) ?? 0) + 1);
        siguiente.add(l);
      }
    }
    for (const s of siguiente) vistas.add(s);
    nivel = [...siguiente];
  }
  const orden = [...menciones].sort((a, b) => b[1] - a[1]).slice(0, MAX_ENLAZADAS);
  return porId(rg, orden.map(([s]) => `chunk-rule-${s}`));
}

const RESERVA_CON_ELEGIDAS = 3;

export interface Recuperacion {
  chunks: Fragmento[];
  via: Origen;
  elegidas?: number;
}

export async function recuperar(
  rg: Reglamento,
  pregunta: string,
  o: Opciones & { reglas?: string[]; seleccionar: boolean },
): Promise<Recuperacion> {
  if (o.reglas?.length) {
    const { elegidas, desarrollo } = buscarElegidas(rg, o.reglas);
    if (elegidas.length > 0) {
      const conNombres = `${pregunta} (${elegidas.map((c) => c.title).join(', ')})`;
      const encontrados = buscarLexico(rg, pregunta, o);
      const deducidas = o.seleccionar ? await buscarSeleccion(rg, conNombres, o.limit) : [];
      const nombrados = encontrados.filter((e) => e.nombrado).map((e) => e.chunk);
      const unicos = new Map([...elegidas, ...desarrollo, ...nombrados, ...deducidas].map((c) => [c.id, c] as const));
      const tope = Math.max(o.limit, elegidas.length + desarrollo.length + RESERVA_CON_ELEGIDAS);
      return { chunks: [...unicos.values()].slice(0, tope), via: 'elegidas', elegidas: elegidas.length };
    }
  }
  const encontrados = buscarLexico(rg, pregunta, o);
  const elegidos = o.seleccionar ? await buscarSeleccion(rg, pregunta, o.limit) : [];
  const lexicos = encontrados.map((e) => e.chunk);
  if (elegidos.length > 0) {
    const nombrados = encontrados
      .filter((e) => e.nombrado)
      .slice(0, Math.max(1, Math.floor(o.limit / 3)))
      .map((e) => e.chunk);
    const unicos = new Map([...nombrados, ...elegidos, ...lexicos].map((c) => [c.id, c] as const));
    const chunks = [...unicos.values()].slice(0, o.limit);
    const enlazadas = buscarEnlazadas(rg, elegidos).filter((e) => !chunks.some((c) => c.id === e.id));
    return { chunks: [...chunks, ...enlazadas], via: 'seleccion' };
  }
  if (lexicos.length > 0) return { chunks: lexicos, via: 'lexico' };
  return { chunks: [], via: 'none' };
}

// ─── La respuesta ────────────────────────────────────────────────────────

export async function preguntar(input: Pregunta) {
  const t0 = performance.now();
  const consulta = empezarConsulta(input.question);
  try {
    return await responder(input, t0);
  } catch (err) {
    anunciar({ consulta, etapa: 'error', texto: (err as Error).message });
    throw err;
  } finally {
    anunciar({ consulta, etapa: 'fin', ms: Math.round(performance.now() - t0) });
  }
}

async function responder(input: Pregunta, t0: number) {
  const rg = await medir('reglamento', reglamento, (r) => ({ fichas: r.chunks.length }));
  const lang = input.lang ?? 'es';
  const limit = input.limit ?? LIMITE_CONTEXTO;
  const previas = input.history ?? [];
  const buscada = [...previas.map((t) => t.question), input.question].join('\n');

  const recuperado = await medir(
    'busqueda',
    () => recuperar(rg, buscada, { faction: input.faction, limit, lang, reglas: input.rules, seleccionar: true }),
    (r) => ({ camino: r.via, fichas: r.chunks.length, elegidasPorElJugador: r.elegidas ?? 0 }),
  );
  const aclaraciones = buscarAclaraciones(rg, buscada, recuperado.chunks, lang);
  const citadas = buscarCitadas(rg, previas);
  const unicos = new Map(
    [...recuperado.chunks, ...citadas, ...aclaraciones].map((c) => [`${c.id}|${c.ref}`, c] as const),
  );
  const chunks = [...unicos.values()].map((c) => enIdioma(c, lang));

  const user = buildUserPrompt(input.question, chunks, lang, recuperado.elegidas, previas);
  anunciar({
    etapa: 'contexto',
    texto: chunks.map((c, i) => `[${i + 1}] ${c.title}`).join(' · '),
    datos: {
      fichas: chunks.length,
      aclaraciones: aclaraciones.length,
      citadasAntes: citadas.length,
      caracteres: user.length,
      msHastaAca: Math.round(performance.now() - t0),
    },
  });

  if (chunks.length === 0) {
    return { answer: SIN_CONTEXTO[lang], citations: [], chunksUsed: 0, provider: 'local', fallback: recuperado.via };
  }

  const respuesta = conCorchetes(
    await llamarLLM({
      system: DOBLEUNO_SYSTEM_PROMPT,
      user,
      temperature: 0.3,
      maxTokens: 8000,
      exigirCompleta: true,
      // El servidor tiene 100 s de presupuesto para todo el pedido.
      timeoutMs: 90_000,
      maxRetries: 0,
      razonar: input.razonar ?? false,
      paso: 'respuesta',
    }),
  );
  const { analisis, respuesta: visible } = separarAnalisis(respuesta);
  anunciar({ etapa: 'respuesta', texto: analisis || '(sin análisis)', datos: { conAnalisis: Boolean(analisis) } });
  const answer = citarLasFuentes(visible, chunks);
  return {
    answer,
    citations: extractCitations(answer, chunks),
    chunksUsed: chunks.length,
    provider: 'local',
    fallback: recuperado.via,
  };
}

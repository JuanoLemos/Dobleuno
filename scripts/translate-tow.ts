/**
 * Dobleuno · Traductor de TOW (inglés → español rioplatense)
 *
 * Lee data/processed/*.json y produce data/translated/*.json: las mismas
 * entradas, con `nameEs` y `textEs` agregados.
 *
 * ── Por qué se reescribió en la Ola 11 ───────────────────────────────────
 *
 * Este script leía `special-rules.json` con campos `description`, `category`,
 * `rarity` y `points`. Ese archivo y esos campos son del corpus viejo, el que
 * el mirror roto producía. El corpus nuevo es `rules.json` / `magic-items.json`
 * con `text`, `ruleType`, `type` y `cost`, así que el traductor habría fallado
 * en el primer archivo del pipeline.
 *
 * Reglas e items comparten la forma que importa acá — id, name, text — así que
 * el traductor los trata igual y solo cambia el prompt.
 *
 * Se traduce en tres pasadas. Primero los nombres, todos juntos y una sola vez
 * cada uno; después los textos, con esos nombres como glosario; y al final las
 * líneas de las unidades, que van en un campo `es` aparte. Sin ese orden cada
 * lote bautizaba a la misma regla por su cuenta, y más de la mitad de las
 * fichas terminaba mezclando castellano con inglés.
 *
 * Características:
 *   - Cache por hash del source (no retraduce lo que no cambió)
 *   - Batch de N entradas por request
 *   - Concurrency limitada, retry con backoff
 *
 * Variables de entorno:
 *   DEEPSEEK_API_KEY  requerida
 *   DEEPSEEK_MODEL    default: deepseek-flash
 *   DEEPSEEK_BASE_URL default: https://api.deepseek.com
 *
 * Uso:
 *   tsx scripts/translate-tow.ts                    # reglas + items
 *   tsx scripts/translate-tow.ts --type=rule
 *   tsx scripts/translate-tow.ts --force            # ignora cache
 *   tsx scripts/translate-tow.ts --dry-run          # no gasta API
 *   tsx scripts/translate-tow.ts --sin-llm          # arma el corpus con lo ya pagado
 */

import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  renameSync,
  rmSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

import { cargarEnvLocal } from './env-local.js';
import {
  TERMINOS,
  conservaNumeros,
  pasarAlGlosario,
  quedoEnIngles,
  sinParametro,
  terminoFijo,
  terminosEn,
} from './glosario.js';
import { traducirCadenas } from './traducir-cadenas.js';
import { separarReglas } from '../apps/server/src/lib/unidades.js';

// Antes de leer nada del entorno: el .env vive en apps/server/ y este script
// está fuera de los workspaces, así que nadie se lo carga.
const envDesde = cargarEnvLocal();

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const DATA_PROCESSED = join(ROOT, 'data', 'processed');
const DATA_TRANSLATED = join(ROOT, 'data', 'translated');
const CACHE_FILE = join(DATA_TRANSLATED, '.cache.json');
const CACHE_CADENAS = join(DATA_TRANSLATED, '.cache-cadenas.json');

/** Staging: acá se escribe la traducción antes de validarla. Ver `promover()`. */
export const DATA_STAGING = join(ROOT, 'data', 'translated.tmp');

const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY ?? '';
if (envDesde) console.log(`[translate] variables de entorno desde ${envDesde}`);
const DEEPSEEK_MODEL = process.env.DEEPSEEK_MODEL ?? 'deepseek-flash';
const DEEPSEEK_BASE_URL = process.env.DEEPSEEK_BASE_URL ?? 'https://api.deepseek.com';

/** Techo por request. Un lote de 8 reglas largas no debería pasar de aquí. */
const TIMEOUT_LOTE_MS = 120_000;

/** Cada cuántos lotes se persiste el cache. */
const LOTES_POR_GUARDADO = 5;

// ─── CLI args ─────────────────────────────────────────────────────────────

export interface CliArgs {
  type: 'rule' | 'item' | 'all';
  force: boolean;
  concurrency: number;
  dryRun: boolean;
  batchSize: number;
  /** No llama al LLM: usa el cache y, si falta, la traducción anterior. */
  sinLlm?: boolean;
}

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = {
    type: 'all',
    force: false,
    concurrency: 2,
    dryRun: false,
    // Bajado de 8: los modelos de razonamiento descuentan los tokens de pensar
    // del mismo max_tokens, así que el margen para el JSON de salida es menor.
    batchSize: 5,
  };
  for (const arg of argv) {
    if (arg === '--force') args.force = true;
    else if (arg === '--dry-run') args.dryRun = true;
    else if (arg === '--sin-llm') args.sinLlm = true;
    else if (arg.startsWith('--type=')) {
      const v = arg.slice('--type='.length);
      args.type = v === 'rule' || v === 'item' ? v : 'all';
    } else if (arg.startsWith('--concurrency=')) {
      args.concurrency = Math.max(1, Number.parseInt(arg.slice('--concurrency='.length), 10));
    } else if (arg.startsWith('--batch=')) {
      args.batchSize = Math.max(1, Number.parseInt(arg.slice('--batch='.length), 10));
    }
  }
  return args;
}

// ─── Cache ────────────────────────────────────────────────────────────────

interface Traduccion {
  nameEs: string;
  textEs: string;
}

type Cache = Record<string, Traduccion>;

function loadCache<T>(archivo: string): Record<string, T> {
  if (!existsSync(archivo)) return {};
  try {
    return JSON.parse(readFileSync(archivo, 'utf-8')) as Record<string, T>;
  } catch {
    return {};
  }
}

/**
 * Guarda el cache de forma atómica.
 *
 * Se escribe a un temporal y se renombra: si el proceso muere a mitad de la
 * escritura, el cache anterior queda intacto en vez de truncado.
 */
function saveCache(cache: Record<string, unknown>, archivo = CACHE_FILE): void {
  mkdirSync(DATA_TRANSLATED, { recursive: true });
  const tmp = `${archivo}.tmp`;
  writeFileSync(tmp, JSON.stringify(cache, null, 2), 'utf-8');
  renameSync(tmp, archivo);
}

function hashKey(s: string): string {
  return createHash('sha256').update(s).digest('hex').slice(0, 16);
}

/**
 * La clave incluye el hash del original: si el sitio corrige, se retraduce.
 * `v2` es la versión del prompt: subirla invalida lo traducido con el anterior.
 */
function claveDe(tipo: Tipo, e: Traducible): string {
  return `v2:${tipo}:${e.id}:${hashKey(`${e.name}|${e.text}`)}`;
}

// ─── LLM ──────────────────────────────────────────────────────────────────

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ChatResponse {
  choices: Array<{ message: { content: string }; finish_reason?: string }>;
}

/**
 * El modelo se quedó sin presupuesto de tokens y cortó el JSON al medio.
 *
 * Tiene su propia clase porque es la única falla del traductor que NO se
 * arregla reintentando: el mismo lote produce el mismo truncado siempre. La
 * única salida es mandar menos entradas por request.
 */
export class ErrorDeTruncado extends Error {
  /**
   * Lo que sí se tradujo antes de fallar.
   *
   * Un lote partido puede salir a medias: tres cuartos traducidos y una
   * entrada que no entra ni sola. Sin esto, el `catch` de arriba descarta el
   * Map entero y esas traducciones —ya pagadas— no llegan al archivo de esta
   * corrida, aunque queden en el cache para la próxima.
   */
  readonly parciales: Map<string, Traduccion>;

  /**
   * Los ids que realmente no se pudieron traducir.
   *
   * Se propaga desde el fondo de la recursión en vez de reconstruirse en cada
   * nivel. Cuando el nivel de arriba anotaba "falló todo este pedazo", el log
   * terminaba acusando a entradas que sí se habían traducido: la corrida del
   * 2026-09-14 nombró seis reglas que estaban perfectas en el corpus final.
   */
  readonly ids: string[];

  constructor(ids: string[] = [], parciales?: Map<string, Traduccion>) {
    super(
      'La respuesta se truncó por max_tokens (el razonamiento consume del ' +
        'mismo presupuesto)' +
        (ids.length > 0 ? `: no entran ni de a una: ${ids.join(', ')}` : '.'),
    );
    this.name = 'ErrorDeTruncado';
    this.parciales = parciales ?? new Map<string, Traduccion>();
    this.ids = ids;
  }
}

/** No se reintenta: hace falta cargar saldo. */
class ErrorSinSaldo extends Error {
  constructor() {
    super('DeepSeek sin saldo (HTTP 402). Lo traducido quedó en el cache.');
    this.name = 'ErrorSinSaldo';
  }
}

const SYSTEM_PROMPT = `Sos un traductor profesional de manuales de Warhammer: The Old World del inglés al español rioplatense argentino. Tu trabajo es producir una traducción precisa, natural y técnica, que un jugador pueda usar en la mesa.

Reglas:
- Traducí todo, también los nombres de armas, reglas, hechizos, objetos y unidades. No dejes palabras en inglés ni las repitas entre paréntesis. La única excepción son los nombres propios inventados de personajes, lugares y dioses (Galrauch, Nuln, Khorne, Waaagh!).
- El glosario que acompaña cada pedido es obligatorio: usá esos términos, adaptando género, número y mayúsculas.
- Abreviaturas de atributos: WS=HA, BS=HP, S=F, T=R, W=H, Ld=L, AP=PA. M, I y A no cambian. En los perfiles de armas, "Range Combat" es "Alcance Combate" y "Strength S" es "Fuerza F".
- Maniobras: "wheel" es "virar" o "viraje"; "turn", cuando una unidad cambia de frente, es "girar" o "giro"; "pivot" es "pivotar".
- No cambies ningún número, signo ni dado (D6, 2D3). Las pulgadas siguen con comillas (8").
- Conservá los saltos de línea del original: separan el perfil del arma de su texto.
- Devolvés únicamente el JSON estructurado, sin comentarios ni markdown.`;

/** Con la cuenta en cero, cada pedido que sigue es una espera inútil. */
let sinSaldo = false;

async function callLlm(messages: ChatMessage[]): Promise<string> {
  if (sinSaldo) throw new Error('DeepSeek sin saldo (HTTP 402)');
  if (!DEEPSEEK_API_KEY) {
    throw new Error(
      'DEEPSEEK_API_KEY no configurada. Exportá la variable o copiá .env.example a .env.',
    );
  }
  const body = {
    model: DEEPSEEK_MODEL,
    messages,
    temperature: 0.2,
    max_tokens: 8000,
    response_format: { type: 'json_object' as const },
  };
  let attempt = 0;
  let lastErr: Error | null = null;
  while (attempt < 3) {
    try {
      const res = await fetch(`${DEEPSEEK_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${DEEPSEEK_API_KEY}`,
        },
        body: JSON.stringify(body),
        // Sin esto, un lote que el proveedor acepta y no contesta bloquea la
        // mitad del paralelismo durante los 5 minutos del headersTimeout de
        // undici — por reintento. Es la misma causa raíz del cuelgue que se
        // diagnosticó en el oráculo con `npm run deepseek:doctor`.
        signal: AbortSignal.timeout(TIMEOUT_LOTE_MS),
      });
      if (!res.ok) {
        const txt = await res.text();
        if (res.status === 402) {
          sinSaldo = true;
          throw new ErrorSinSaldo();
        }
        throw new Error(`HTTP ${res.status}: ${txt.slice(0, 200)}`);
      }
      const data = (await res.json()) as ChatResponse;
      const choice = data.choices[0];

      // `length` significa que el presupuesto se agotó y el JSON quedó
      // truncado: `JSON.parse` va a fallar igual, pero con un error que no
      // dice por qué. Y los modelos de razonamiento de DeepSeek descuentan los
      // tokens de pensar de este mismo `max_tokens`, así que el margen es
      // menor de lo que parece.
      //
      // Se tira con un error propio porque NO se arregla reintentando: el
      // mismo payload da el mismo truncado las tres veces. Lo resuelve
      // `traducirLote` partiendo el lote al medio.
      if (choice?.finish_reason === 'length') throw new ErrorDeTruncado();
      return choice?.message?.content ?? '';
    } catch (err) {
      // Reintentar un truncado es pagar tres veces por la misma falla
      // determinística. La corrida del 2026-09-14 perdió 40 lotes así: 120
      // requests, 320 reglas sin traducir, y el pipeline abortó al validar.
      if (err instanceof ErrorDeTruncado || err instanceof ErrorSinSaldo) throw err;
      lastErr = err as Error;
      attempt++;
      if (attempt < 3) await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
    }
  }
  throw new Error(`LLM call failed after 3 attempts: ${lastErr?.message ?? 'unknown'}`);
}

// ─── Traducción ───────────────────────────────────────────────────────────

type Tipo = 'rule' | 'item';

/** Entradas cuyos números no coinciden con los del original. */
const avisosDeNumeros = new Set<string>();

/** Lo único que el traductor necesita de una entrada del corpus. */
interface Traducible {
  id: string;
  name: string;
  text: string;
  [k: string]: unknown;
}

/**
 * Nombres que dependen de la ficha y no de la palabra: "Turn" es casi siempre el
 * turno, pero esta ficha es la maniobra de girar 90°. Con "Turno" y "Rueda" el
 * oráculo no encontraba la regla y contestaba otra cosa.
 */
const NOMBRE_POR_FICHA: Readonly<Record<string, string>> = {
  'rule-turn': 'Giro',
  'rule-wheel': 'Viraje',
};

const ETIQUETA: Record<Tipo, string> = {
  rule: 'reglas especiales',
  item: 'items mágicos',
};

/**
 * Traduce un lote y devuelve las traducciones indexadas por id.
 *
 * Solo manda al LLM lo que no está en cache. Si la respuesta no matchea el
 * lote, tira: mejor abortar el lote y reintentar que escribir un corpus donde
 * el texto de una regla quedó bajo el nombre de otra.
 */
export async function traducirLote(
  tipo: Tipo,
  lote: Traducible[],
  cache: Cache,
  force: boolean,
  glosario: ReadonlyMap<string, string> = new Map(),
): Promise<Map<string, Traduccion>> {
  const resultado = new Map<string, Traduccion>();
  const faltantes: Traducible[] = [];

  for (const e of lote) {
    const cached = force ? undefined : cache[claveDe(tipo, e)];
    if (cached) resultado.set(e.id, cached);
    else faltantes.push(e);
  }

  if (faltantes.length === 0) return resultado;

  const payload = faltantes.map((e) => ({ id: e.id, name: e.name, text: e.text }));
  const terminos = terminosEn(faltantes.map((e) => `${e.name}\n${e.text}`).join('\n'), glosario);
  const userPrompt = `Traducí al español rioplatense estas ${ETIQUETA[tipo]} de Warhammer: The Old World.

Devolvé un objeto JSON con la clave "entradas": un array con la MISMA cantidad de elementos y los MISMOS id, cada uno con:
  - "id": el id original, sin cambios
  - "nameEs": el nombre traducido (según el glosario, si figura)
  - "textEs": el texto traducido

Glosario:
${terminos.map(([en, es]) => `${en} = ${es}`).join('\n')}

Entradas:
${JSON.stringify(payload, null, 2)}`;

  let content: string;
  try {
    content = await callLlm([
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ]);
  } catch (err) {
    // El lote no entra en el presupuesto de tokens: se parte al medio y se
    // reintenta cada mitad.
    //
    // Bajar `--batch` para toda la corrida sería pagar el caso peor en las
    // 2500 entradas, y además no alcanza: lo que desborda no es la cantidad
    // sino el largo del texto, y hay reglas que ocupan el presupuesto casi
    // solas. Partir baja hasta 1 sólo donde hace falta.
    //
    // Sin esto, una corrida de 104 minutos terminó con 40 lotes fallidos, 384
    // entradas en inglés dentro del corpus "traducido" y el pipeline abortando
    // al validar — habiendo pagado igual las 2163 que sí salieron.
    if (err instanceof ErrorDeTruncado && faltantes.length > 1) {
      const mitad = Math.ceil(faltantes.length / 2);
      const caidas: string[] = [];
      // Cada mitad se intenta aunque la otra falle.
      //
      // Sin el try adentro del loop, una sola entrada que no entra ni sola en
      // el presupuesto se lleva puestas a todas sus hermanas: la excepción
      // sube por la recursión y aborta las mitades que todavía no se
      // procesaron. Medido en la corrida del 2026-09-14: 8 lotes irrecuperables
      // dejaron 21 reglas sin traducir, y la mayoría eran de 70 a 300
      // caracteres — o sea daño colateral, no entradas problemáticas.
      for (const parte of [faltantes.slice(0, mitad), faltantes.slice(mitad)]) {
        try {
          for (const [id, t] of await traducirLote(tipo, parte, cache, force, glosario)) {
            resultado.set(id, t);
          }
        } catch (sub) {
          if (!(sub instanceof ErrorDeTruncado)) throw sub;
          // Lo que la mitad SÍ tradujo antes de fallar se rescata igual.
          for (const [id, t] of sub.parciales) resultado.set(id, t);
          // Y se anota sólo lo que de verdad no entró, no el pedazo entero:
          // si la mitad tenía 3 y falló 1, las otras 2 están traducidas.
          caidas.push(...(sub.ids.length > 0 ? sub.ids : parte.map((e) => e.id)));
        }
      }
      // Lo que sí salió ya quedó en `cache` y en `resultado`. Se avisa igual:
      // un lote a medias que termina en verde es el corpus con agujeros que
      // este pipeline ya produjo una vez.
      if (caidas.length > 0) throw new ErrorDeTruncado(caidas, resultado);
      return resultado;
    }
    // Una sola entrada que no entra: se nombra, que es el único dato útil.
    if (err instanceof ErrorDeTruncado && faltantes[0]) {
      throw new ErrorDeTruncado([faltantes[0].id], resultado);
    }
    throw err;
  }

  let entradas: Array<{ id?: string; nameEs?: string; textEs?: string }>;
  try {
    const parsed = JSON.parse(content) as {
      entradas?: Array<{ id?: string; nameEs?: string; textEs?: string }>;
    };
    entradas = parsed.entradas ?? [];
  } catch (err) {
    throw new Error(
      `Respuesta del LLM ilegible: ${(err as Error).message}. Crudo: ${content.slice(0, 300)}`,
    );
  }
  if (entradas.length !== faltantes.length) {
    throw new Error(
      `El LLM devolvió ${entradas.length} entradas para un lote de ${faltantes.length}`,
    );
  }

  // Se machea por id, no por posición: si el modelo reordena, el texto no se
  // cruza de entrada. Lo que no vuelve queda sin traducir y el validador avisa.
  const porId = new Map(entradas.filter((t) => t.id).map((t) => [t.id as string, t]));
  for (const e of faltantes) {
    const t = porId.get(e.id);
    if (!t?.textEs) continue;
    // Un número cambiado es una regla distinta: se avisa, con el id para revisarla.
    if (!conservaNumeros(e.text, t.textEs)) avisosDeNumeros.add(e.id);
    const traduccion: Traduccion = { nameEs: t.nameEs?.trim() || e.name, textEs: t.textEs };
    resultado.set(e.id, traduccion);
    cache[claveDe(tipo, e)] = traduccion;
  }

  return resultado;
}

// ─── Batching & concurrency ──────────────────────────────────────────────

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

async function processWithConcurrency<T>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<void>,
  onProgress?: (done: number, total: number) => void,
): Promise<void> {
  let idx = 0;
  let done = 0;
  const workers = Array.from({ length: concurrency }, async () => {
    while (idx < items.length) {
      const i = idx++;
      await fn(items[i]!);
      done++;
      onProgress?.(done, items.length);
    }
  });
  await Promise.all(workers);
}

// ─── Stats ────────────────────────────────────────────────────────────────

export interface TranslateStats {
  attempted: number;
  fromCache: number;
  translated: number;
  failed: number;
  errors: Array<{ batch: string; error: string }>;
}

// ─── Main ────────────────────────────────────────────────────────────────

function leer(archivo: string): Traducible[] | null {
  const ruta = join(DATA_PROCESSED, archivo);
  if (!existsSync(ruta)) return null;
  return JSON.parse(readFileSync(ruta, 'utf-8')) as Traducible[];
}

/** Lo que ya está en `data/translated`, por id. */
function traduccionesPrevias(archivo: string): Map<string, { text: string; textEs: string }> {
  const ruta = join(DATA_TRANSLATED, archivo);
  if (!existsSync(ruta)) return new Map();
  const previas = JSON.parse(readFileSync(ruta, 'utf-8')) as Array<{
    id: string;
    text: string;
    textEs?: string;
  }>;
  return new Map(previas.map((p) => [p.id, { text: p.text, textEs: p.textEs ?? p.text }]));
}

async function traducirArchivo(
  tipo: Tipo,
  archivo: string,
  args: CliArgs,
  cache: Cache,
  stats: TranslateStats,
  nombres: ReadonlyMap<string, string>,
  glosario: ReadonlyMap<string, string>,
): Promise<void> {
  const entradas = leer(archivo);
  if (!entradas) {
    console.error(`[translate] No se encuentra ${archivo}. Corré primero el parse.`);
    stats.failed++;
    return;
  }

  const enCache = entradas.filter((e) => !args.force && cache[claveDe(tipo, e)]).length;
  console.log(
    `[translate] ${archivo}: ${entradas.length} entradas ` +
      `(${enCache} en cache, ${entradas.length - enCache} a traducir)`,
  );

  if (args.dryRun) {
    stats.attempted += entradas.length;
    stats.fromCache += enCache;
    return;
  }

  const traducciones = new Map<string, Traduccion>();
  if (args.sinLlm) {
    for (const e of entradas) {
      const t = cache[claveDe(tipo, e)];
      if (t) traducciones.set(e.id, t);
    }
  }
  const lotes = args.sinLlm ? [] : chunk(entradas, args.batchSize);
  let desdeElUltimoGuardado = 0;

  await processWithConcurrency(
    lotes,
    args.concurrency,
    async (lote) => {
      try {
        for (const [id, t] of await traducirLote(tipo, lote, cache, args.force, glosario)) {
          traducciones.set(id, t);
        }
      } catch (e) {
        // Un lote que falló a medias trae adentro lo que sí tradujo: se
        // rescata antes de contarlo como falla, para no volver a pagarlo ni
        // escribirlo en inglés en el archivo de esta corrida.
        if (e instanceof ErrorDeTruncado) {
          for (const [id, t] of e.parciales) traducciones.set(id, t);
        }
        stats.failed++;
        stats.errors.push({ batch: `${tipo}[${lote[0]?.id}…]`, error: (e as Error).message });
      }
      stats.attempted += lote.length;

      // El cache se persistía UNA sola vez, al final de todo. Con ~320 lotes,
      // morirse en el 250 —un 429, un Ctrl-C, un corte de luz— tiraba a la
      // basura todo el trabajo ya pagado. Ahora el re-run arranca donde quedó.
      if (++desdeElUltimoGuardado >= LOTES_POR_GUARDADO) {
        desdeElUltimoGuardado = 0;
        saveCache(cache);
      }
    },
    (done, total) => process.stdout.write(`\r[translate] ${tipo}: ${done}/${total} lotes`),
  );
  saveCache(cache);
  process.stdout.write('\n');

  // Lo que no salió en esta corrida usa la traducción anterior del mismo texto,
  // con los términos que habían quedado en inglés pasados al glosario. Recién
  // si no hay ninguna se escribe en inglés; el validador de rules-sync corta
  // si eso pasa en más del 10% del archivo.
  const previas = traduccionesPrevias(archivo);
  let rescatadas = 0;
  const salida = entradas.map((e) => {
    const t = traducciones.get(e.id);
    const previa = t ? undefined : previas.get(e.id);
    const sirve = previa?.text === e.text && previa.textEs !== e.text && !quedoEnIngles(previa.textEs);
    if (sirve) rescatadas++;
    return {
      ...e,
      nameEs: NOMBRE_POR_FICHA[e.id] ?? nombres.get(e.name) ?? t?.nameEs ?? e.name,
      textEs: t?.textEs ?? (sirve ? pasarAlGlosario(previa.textEs, e.text, glosario) : e.text),
    };
  });
  if (rescatadas > 0) console.log(`[translate] ${tipo}: ${rescatadas} con la traducción anterior`);

  // Se escribe al staging, no al destino final: `rules-sync.ts` valida y recién
  // entonces promueve.
  //
  // El seed prefiere data/translated/ sobre data/processed/ por EXISTIR, no por
  // contenido. Y lo que no se pudo traducir se escribe en inglés. Sin staging,
  // una traducción que falla entera deja un translated/rules.json 100% inglés
  // que el seed va a preferir — habiendo pagado DeepSeek por nada, y sin que
  // nada lo diga.
  mkdirSync(DATA_STAGING, { recursive: true });
  writeFileSync(join(DATA_STAGING, archivo), JSON.stringify(salida, null, 2), 'utf-8');
  console.log(`[translate] → data/translated.tmp/${archivo}`);
  stats.fromCache += enCache;
  stats.translated += traducciones.size;
}

interface UnidadDelCorpus {
  name: string;
  nameSingular: string;
  profile: Array<Record<string, string>>;
  baseSize: string;
  unitSize: string;
  costOverride: string;
  equipment: string;
  specialRules: string;
  options: string;
}

/** Los campos de una unidad que son texto libre, de una línea o varias. */
const CAMPOS_DE_LINEAS = ['equipment', 'options', 'baseSize', 'unitSize', 'costOverride'] as const;

/** Traduce un bloque línea por línea, conservando la sangría de las opciones. */
export function porLineas(bloque: string, traducir: (linea: string) => string): string {
  return bloque
    .split('\n')
    .map((l) => {
      const texto = l.trim();
      return texto ? (/^\s*/.exec(l)?.[0] ?? '') + traducir(texto) : l;
    })
    .join('\n');
}

/** La versión en castellano de una unidad. Lo que no salió queda en inglés. */
export function unidadEnEspanol(
  u: UnidadDelCorpus,
  nombre: (t: string) => string,
  linea: (t: string) => string,
) {
  return {
    name: nombre(u.name),
    nameSingular: nombre(u.nameSingular),
    profileNames: u.profile.map((p) => nombre(p.Name ?? '')),
    rules: Object.fromEntries(separarReglas(u.specialRules).map((r) => [r, nombre(r)])),
    ...(Object.fromEntries(
      CAMPOS_DE_LINEAS.map((c) => [c, porLineas(u[c], linea)]),
    ) as Record<(typeof CAMPOS_DE_LINEAS)[number], string>),
  };
}

export async function translateAll(args: CliArgs): Promise<TranslateStats> {
  mkdirSync(DATA_TRANSLATED, { recursive: true });

  const cache = loadCache<Traduccion>(CACHE_FILE);
  const cadenas = loadCache<string>(CACHE_CADENAS);
  const stats: TranslateStats = {
    attempted: 0,
    fromCache: 0,
    translated: 0,
    failed: 0,
    errors: [],
  };

  if (args.dryRun) console.log('[translate] DRY RUN — no se gastan créditos LLM');

  const unidades = (leer('units.json') ?? []) as unknown as UnidadDelCorpus[];
  const entradas = [...(leer('rules.json') ?? []), ...(leer('magic-items.json') ?? [])];
  const llamar = (system: string, user: string): Promise<string> =>
    callLlm([
      { role: 'system', content: system },
      { role: 'user', content: user },
    ]);
  const pasada = async (
    clase: 'nombre' | 'unidad',
    textos: string[],
    glosario: ReadonlyMap<string, string>,
  ): Promise<void> => {
    if (args.dryRun || args.sinLlm) return;
    const faltan = await traducirCadenas(clase, textos, glosario, cadenas, llamar, {
      paralelo: args.concurrency,
      alAvanzar: () => saveCache(cadenas, CACHE_CADENAS),
    });
    console.log(`[translate] ${clase}: ${new Set(textos).size} cadenas, ${faltan.length} sin traducir`);
    for (const f of faltan.slice(0, 10)) console.warn(`  ${f}`);
  };

  // 1. Nombres: primero los de reglas e items, que después mandan en el resto.
  const terminos = new Map(Object.entries(TERMINOS));
  await pasada('nombre', entradas.map((e) => e.name), terminos);
  const nombre = (t: string): string => terminoFijo(t) ?? cadenas[`nombre:${t}`] ?? t;
  const nombres = new Map(entradas.map((e) => [e.name, nombre(e.name)]));
  const glosario = new Map<string, string>();
  for (const [en, es] of nombres) {
    // Sin el parámetro, para que "Hatred (X)" sirva a "Hatred (Orcs)". Los de
    // una sola palabra en minúscula o muy cortos no son términos, son ruido.
    const base = sinParametro(en);
    if (base.length > 3) glosario.set(base, sinParametro(es));
  }
  for (const [en, es] of terminos) glosario.set(en, es);
  await pasada(
    'nombre',
    unidades.flatMap((u) => [
      u.name,
      u.nameSingular,
      ...u.profile.map((p) => p.Name ?? ''),
      ...separarReglas(u.specialRules),
    ]),
    glosario,
  );
  for (const u of unidades) {
    for (const n of [u.name, u.nameSingular]) if (n && !glosario.has(n)) glosario.set(n, nombre(n));
  }

  // 2. Textos de reglas e items, con los nombres ya decididos.
  if (args.type === 'rule' || args.type === 'all') {
    await traducirArchivo('rule', 'rules.json', args, cache, stats, nombres, glosario);
  }
  if (args.type === 'item' || args.type === 'all') {
    await traducirArchivo('item', 'magic-items.json', args, cache, stats, nombres, glosario);
  }

  // 3. Unidades, línea por línea.
  const lineas = unidades.flatMap((u) =>
    CAMPOS_DE_LINEAS.flatMap((c) => u[c].split('\n').map((l) => l.trim())),
  );
  await pasada('unidad', lineas.filter(Boolean), glosario);
  if (unidades.length > 0 && !args.dryRun) {
    const linea = (t: string): string => cadenas[`unidad:${t}`] ?? t;
    const salida = unidades.map((u) => ({ ...u, es: unidadEnEspanol(u, nombre, linea) }));
    mkdirSync(DATA_STAGING, { recursive: true });
    writeFileSync(join(DATA_STAGING, 'units.json'), JSON.stringify(salida, null, 2), 'utf-8');
  }

  if (avisosDeNumeros.size > 0) {
    console.warn(`[translate] ${avisosDeNumeros.size} textos con números distintos al original:`);
    console.warn(`  ${[...avisosDeNumeros].slice(0, 40).join(', ')}`);
  }

  saveCache(cache);
  console.log(
    `\n[translate] Listo. ${stats.translated} traducidas, ` +
      `${stats.fromCache} de cache, ${stats.failed} lotes fallidos.`,
  );
  for (const e of stats.errors.slice(0, 5)) console.error(`  ${e.batch}: ${e.error}`);
  if (stats.failed > 0) {
    console.error('[translate] Cache guardado. Re-ejecutá para reintentar los lotes fallidos.');
  }
  return stats;
}

/**
 * Mueve el staging al destino final. La llama `rules-sync.ts` DESPUÉS de
 * validar, nunca antes.
 *
 * Antes el traductor escribía directo a `data/translated/`, y el validador
 * corría después con `process.exit(1)` si el corpus estaba mal — pero dejaba
 * los archivos malos en disco, donde el seed los prefiere por existir. O sea
 * que el pipeline "fallaba" y el corpus roto quedaba igual listo para sembrar.
 */
export function promover(): void {
  if (!existsSync(DATA_STAGING)) return;
  mkdirSync(DATA_TRANSLATED, { recursive: true });
  for (const archivo of ['rules.json', 'magic-items.json', 'units.json']) {
    const origen = join(DATA_STAGING, archivo);
    if (existsSync(origen)) renameSync(origen, join(DATA_TRANSLATED, archivo));
  }
  rmSync(DATA_STAGING, { recursive: true, force: true });
  console.log('[translate] staging promovido a data/translated/');
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const stats = await translateAll(args);
  if (stats.failed > 0) process.exit(1);
}

const isMain = import.meta.url === `file:///${process.argv[1]?.replace(/\\/g, '/')}`;
if (isMain) {
  main().catch((err) => {
    console.error('Error fatal:', err);
    process.exit(1);
  });
}

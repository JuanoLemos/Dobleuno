/**
 * Dobleuno · Medidor de calidad del retrieval del oráculo
 *
 * ── Por qué existe ───────────────────────────────────────────────────────
 *
 * El oráculo contesta siempre. Con los chunks equivocados contesta igual: el
 * LLM recibe cinco unidades Tomb Kings, no encuentra nada sobre Killing Blow,
 * y responde con educación que no tiene información suficiente. HTTP 200,
 * citas válidas, cero errores en el log. La única forma de ver que está roto
 * es leer la respuesta y saber la respuesta correcta de antemano.
 *
 * Este script hace eso a escala y devuelve un número. Sin número, cualquier
 * cambio al retrieval es una opinión: no se puede decir si mejoró, ni cuánto,
 * ni si algo que andaba dejó de andar.
 *
 * ── Qué mide ─────────────────────────────────────────────────────────────
 *
 * Sólo la recuperación, no la respuesta. Usa el mismo camino que `ask`, que
 * incluye la selección de reglas por LLM: una llamada corta por pregunta. Con
 * `--sin-llm` mide la búsqueda de respaldo, sin gastar API. Si el chunk correcto no entra en el top-5, el
 * mejor modelo del mundo no puede contestar bien: el retrieval es el techo de
 * todo lo que venga después.
 *
 *   recall@1   la respuesta correcta salió primera
 *   recall@5   entró en los 5 primeros (comparable con las mediciones viejas)
 *   recall@8   entró en lo que lee el LLM (es el límite real de `ask`)
 *   MRR        1/posición, promediado: premia estar arriba, no sólo entrar
 *
 * ── El set de preguntas ──────────────────────────────────────────────────
 *
 * Están escritas como las escribiría un jugador en la mesa, en castellano
 * rioplatense, no como una consulta de base de datos. Mezclan tres formas
 * deliberadamente: el nombre exacto de la regla, el nombre adentro de una
 * pregunta, y la descripción del efecto sin nombrarla. Esa última columna es
 * la que separa entender la pregunta de una coincidencia de palabras.
 *
 * Las de `objeto` piden un item o una unidad. El selector sólo conoce reglas:
 * están para detectar que no les saque el lugar.
 *
 * Uso:
 *   tsx src/eval-retrieval.ts          # tabla + métricas
 *   tsx src/eval-retrieval.ts --fallos # sólo lo que falla, con qué trajo
 *   tsx src/eval-retrieval.ts --sin-llm # sólo la búsqueda de respaldo
 */
import 'dotenv/config';

import { getEmbeddingProvider } from './lib/embeddings.js';
import { LIMITE_CONTEXTO, retrieveChunks } from './lib/rag.js';
import { pool } from './db/client.js';

import { CASOS, type Caso } from './eval-casos.js';

const SIN_LLM = process.argv.includes('--sin-llm');

interface Resultado {
  caso: Caso;
  /** Posición 1-based del chunk esperado, o 0 si no entró. */
  posicion: number;
  trajo: string[];
}

/** Cuántas preguntas resolvió cada camino: delata un LLM que no contesta. */
const vias = new Map<string, number>();

async function medir(): Promise<Resultado[]> {
  const provider = getEmbeddingProvider();
  const salida: Resultado[] = [];

  for (const caso of CASOS) {
    const vec = await provider.embed(caso.pregunta);
    const { chunks, via } = await retrieveChunks({
      questionVec: vec,
      pregunta: caso.pregunta,
      limit: LIMITE_CONTEXTO,
      expectedDims: provider.dims,
      providerSemantico: provider.name !== 'deterministic',
      seleccionar: !SIN_LLM,
    });
    vias.set(via, (vias.get(via) ?? 0) + 1);
    const ids = chunks.map((c) => c.id);
    salida.push({ caso, posicion: ids.indexOf(caso.esperado) + 1, trajo: ids });
  }
  return salida;
}

function porcentaje(n: number, total: number): string {
  return `${((n / total) * 100).toFixed(0)}%`.padStart(4);
}

async function main(): Promise<void> {
  const soloFallos = process.argv.includes('--fallos');
  const provider = getEmbeddingProvider();
  console.log(`[eval] provider: ${provider.name} (${provider.dims} dims) · top-${LIMITE_CONTEXTO}${SIN_LLM ? ' · sin LLM' : ''}\n`);

  const resultados = await medir();

  for (const r of resultados) {
    const ok = r.posicion === 1 ? '✓' : r.posicion > 0 ? `${r.posicion}º` : '✗';
    if (soloFallos && r.posicion === 1) continue;
    console.log(`  ${ok.padEnd(3)} [${r.caso.forma.padEnd(8)}] ${r.caso.pregunta}`);
    if (r.posicion !== 1) {
      console.log(`        esperaba: ${r.caso.esperado}`);
      console.log(`        trajo:    ${r.trajo.join(', ') || '(nada)'}`);
    }
  }

  const total = resultados.length;
  const r1 = resultados.filter((r) => r.posicion === 1).length;
  const r5 = resultados.filter((r) => r.posicion > 0 && r.posicion <= 5).length;
  const rTotal = resultados.filter((r) => r.posicion > 0).length;
  const mrr = resultados.reduce((s, r) => s + (r.posicion > 0 ? 1 / r.posicion : 0), 0) / total;

  console.log(`\n  recall@1  ${porcentaje(r1, total)}  (${r1}/${total})`);
  console.log(`  recall@5  ${porcentaje(r5, total)}  (${r5}/${total})`);
  console.log(`  recall@${LIMITE_CONTEXTO}  ${porcentaje(rTotal, total)}  (${rTotal}/${total})`);
  console.log(`  MRR       ${mrr.toFixed(3)}`);

  // Por forma de pregunta: el desglose dice DÓNDE falla, que es lo que
  // orienta el arreglo. Un retrieval léxico acierta las exactas y falla las
  // de efecto; uno semántico roto falla las tres por igual.
  console.log('\n  por forma de pregunta:');
  for (const forma of ['exacta', 'pregunta', 'efecto', 'objeto', 'foro'] as const) {
    const grupo = resultados.filter((r) => r.caso.forma === forma);
    const aciertos = grupo.filter((r) => r.posicion > 0 && r.posicion <= 5).length;
    console.log(
      `    ${forma.padEnd(9)} recall@5 ${porcentaje(aciertos, grupo.length)}  (${aciertos}/${grupo.length})`,
    );
  }

  console.log(`\n  caminos: ${[...vias].map(([v, n]) => `${v} ${n}`).join(' · ')}`);

  await pool.end();
}

await main();

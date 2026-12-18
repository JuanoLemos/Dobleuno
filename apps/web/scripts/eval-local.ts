/**
 * Mide la búsqueda del oráculo del modo local con las mismas preguntas que
 * `apps/server/src/eval-retrieval.ts`, para comparar los dos números.
 *
 *   npx tsx scripts/eval-local.ts --sin-llm      # sólo la búsqueda de texto, gratis
 *   npx tsx scripts/eval-local.ts                # con la selección por DeepSeek (gasta)
 *
 * Con LLM toma la clave de DEEPSEEK_API_KEY del entorno.
 */
import { readFileSync } from 'node:fs';

import { CASOS } from '../../server/src/eval-casos.js';
import { recuperar } from '../src/local/oraculo.js';
import { indexar, type Paquete } from '../src/local/reglamento.js';

const SIN_LLM = process.argv.includes('--sin-llm');
const SOLO_FALLOS = process.argv.includes('--fallos');
if (!SIN_LLM && process.env.DEEPSEEK_API_KEY) {
  // El cliente local lee la clave de localStorage cuando no está en el teléfono.
  const memoria = new Map<string, string>([['deepseek-api-key', process.env.DEEPSEEK_API_KEY]]);
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => memoria.get(k) ?? null,
    setItem: (k: string, v: string) => memoria.set(k, v),
    removeItem: (k: string) => memoria.delete(k),
  };
}

const rg = indexar(JSON.parse(readFileSync('public/datos/reglamento.json', 'utf8')) as Paquete);
const LIMITE = 8;
const t0 = performance.now();
const resultados: Array<{ forma: string; posicion: number }> = [];
const vias = new Map<string, number>();
for (const caso of CASOS) {
  const { chunks, via } = await recuperar(rg, caso.pregunta, { limit: LIMITE, lang: 'es', seleccionar: !SIN_LLM });
  vias.set(via, (vias.get(via) ?? 0) + 1);
  const ids = chunks.map((c) => c.id);
  const posicion = ids.indexOf(caso.esperado) + 1;
  resultados.push({ forma: caso.forma, posicion });
  if (!SOLO_FALLOS || posicion !== 1) {
    console.log(`  ${(posicion === 1 ? '✓' : posicion > 0 ? `${posicion}º` : '✗').padEnd(3)} [${caso.forma.padEnd(8)}] ${caso.pregunta}`);
    if (posicion !== 1) console.log(`        esperaba: ${caso.esperado}\n        trajo:    ${ids.join(', ') || '(nada)'}`);
  }
}
const ms = performance.now() - t0;
const total = resultados.length;
const en = (n: number) => resultados.filter((r) => r.posicion > 0 && r.posicion <= n).length;
const mrr = resultados.reduce((s, r) => s + (r.posicion > 0 ? 1 / r.posicion : 0), 0) / total;
console.log(`\n  recall@1  (${en(1)}/${total})\n  recall@5  (${en(5)}/${total})\n  recall@${LIMITE}  (${en(LIMITE)}/${total})\n  MRR       ${mrr.toFixed(3)}`);
for (const forma of ['exacta', 'pregunta', 'efecto', 'objeto', 'foro']) {
  const g = resultados.filter((r) => r.forma === forma);
  console.log(`    ${forma.padEnd(9)} recall@5 (${g.filter((r) => r.posicion > 0 && r.posicion <= 5).length}/${g.length})`);
}
console.log(`\n  caminos: ${[...vias].map(([v, n]) => `${v} ${n}`).join(' · ')} · ${(ms / total).toFixed(0)} ms por pregunta (incluye armar el índice)`);

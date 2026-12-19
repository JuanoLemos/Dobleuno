/**
 * Mide las respuestas del oráculo del modo local, con y sin razonamiento, y
 * deja el resultado en el historial.
 *
 *   npx tsx scripts/eval-respuestas.ts                  # las dos variantes, 2 vueltas
 *   npx tsx scripts/eval-respuestas.ts --vueltas=1      # más barato
 *   npx tsx scripts/eval-respuestas.ts --solo=sin       # una sola variante (con | sin)
 *
 * Corre el mismo camino que el teléfono (`preguntar` de src/local/oraculo.ts),
 * selector incluido, así que gasta saldo de DeepSeek: unas 2 llamadas por
 * pregunta y variante. La clave sale de DEEPSEEK_API_KEY o de apps/server/.env.
 *
 * Escribe:
 *   doc/qa/corridas/<fecha>_<hora>.md   el detalle, con cada respuesta entera
 *   doc/qa/historial-oraculo.md         una fila por variante y corrida (se agrega al final)
 *
 * La calidad se aproxima con términos que la respuesta tiene que nombrar: no
 * reemplaza leerlas, por eso el detalle las guarda enteras.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { PROMPT_VERSION_ORACULO } from '@dobleuno/shared/prompts/oraculo';

import { MODELO } from '../src/local/deepseek.js';
import { preguntar } from '../src/local/oraculo.js';
import { escuchar, type Evento } from '../src/local/registro.js';
import { usarReglamento, type Paquete } from '../src/local/reglamento.js';

const RAIZ = join(import.meta.dirname, '..', '..', '..');
const arg = (n: string): string | undefined => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];
const VUELTAS = Number(arg('vueltas') ?? 2);
const SOLO = arg('solo');

function clave(): string {
  if (process.env.DEEPSEEK_API_KEY) return process.env.DEEPSEEK_API_KEY;
  const env = readFileSync(join(RAIZ, 'apps/server/.env'), 'utf8');
  const linea = env.split('\n').find((l) => l.startsWith('DEEPSEEK_API_KEY='));
  if (!linea) throw new Error('Falta DEEPSEEK_API_KEY');
  return linea.slice('DEEPSEEK_API_KEY='.length).trim();
}

// El cliente local lee la clave de localStorage cuando no está en el teléfono.
const memoria = new Map<string, string>([['deepseek-api-key', clave()]]);
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => memoria.get(k) ?? null,
  setItem: (k: string, v: string) => memoria.set(k, v),
  removeItem: (k: string) => memoria.delete(k),
};

usarReglamento(JSON.parse(readFileSync(join(RAIZ, 'apps/web/public/datos/reglamento.json'), 'utf8')) as Paquete);

interface Caso {
  pregunta: string;
  /** Lo que una respuesta correcta tiene que nombrar (sin distinguir mayúsculas). */
  debeNombrar: string[];
}

/** Verificadas contra data/processed/rules.json el 2026-12-19. */
const CASOS: Caso[] = [
  {
    pregunta: 'Mis Espadones del Imperio con arma a dos manos cargan a unos caballeros con salvación especial 5+. ¿Les bajo la salvación especial?',
    debeNombrar: ['5+', 'salvaci'],
  },
  {
    pregunta: 'Un hechicero enemigo de nivel 4 lanzó un hechizo con un 11. Mi hechicero es de nivel 1 y está a 20 pulgadas. ¿Lo puedo disipar?',
    debeNombrar: ['18'],
  },
  { pregunta: '¿En qué fase se lanzan los Proyectiles Mágicos?', debeNombrar: ['Disparo'] },
  {
    pregunta: 'Mi arma tiene Ruina de Armaduras (1) y me lanzaron un hechizo que da Ruina de Armaduras (2). ¿Cómo queda?',
    debeNombrar: ['(3)'],
  },
  {
    pregunta: 'Saqué un 6 para herir con mi personaje y el rival dice que su campeón muere sin tirar armadura. ¿Es así?',
    debeNombrar: ['Golpe Letal'],
  },
  {
    pregunta: 'Mi unidad ganó el combate y la unidad enemiga cedió terreno. ¿Qué puedo hacer?',
    debeNombrar: ['Seguir Adelante'],
  },
  {
    pregunta: 'Mi unidad es tozuda y perdió el combate por 3. ¿Con qué Liderazgo hago el chequeo?',
    debeNombrar: ['Tozud', 'Ruptura'],
  },
  { pregunta: '¿Un Tanque de Vapor se puede unir a una unidad de infantería?', debeNombrar: [] },
];

interface Medida {
  caso: number;
  vuelta: number;
  razona: boolean;
  ok: boolean;
  error?: string;
  msTotal: number;
  msSelector: number;
  msRespuesta: number;
  tokensRazonando: number;
  tokensSalida: number;
  tokensEntrada: number;
  fichas: number;
  citas: number;
  terminos: number;
  respuesta: string;
}

const eventos: Evento[] = [];
escuchar((e) => eventos.push(e));

async function correr(caso: number, vuelta: number, razona: boolean): Promise<Medida> {
  const desde = eventos.length;
  const c = CASOS[caso]!;
  let respuesta = '';
  let citas = 0;
  let error: string | undefined;
  try {
    const r = await preguntar({ question: c.pregunta, lang: 'es', razonar: razona });
    respuesta = r.answer;
    citas = r.citations.length;
  } catch (err) {
    error = (err as Error).message;
  }
  const mios = eventos.slice(desde);
  const llm = (paso: string) => mios.find((e) => e.etapa === 'llm' && e.datos?.paso === paso);
  const num = (e: Evento | undefined, k: string): number => Number(e?.datos?.[k] ?? 0);
  const sel = llm('selector');
  const res = llm('respuesta');
  const bajo = respuesta.toLowerCase();
  return {
    caso,
    vuelta,
    razona,
    ok: !error,
    error,
    msTotal: mios.find((e) => e.etapa === 'fin')?.ms ?? 0,
    msSelector: sel?.ms ?? 0,
    msRespuesta: res?.ms ?? 0,
    tokensRazonando: num(res, 'tokensRazonando'),
    tokensSalida: num(res, 'tokensSalida'),
    tokensEntrada: num(res, 'tokensEntrada'),
    fichas: num(mios.find((e) => e.etapa === 'contexto'), 'fichas'),
    citas,
    terminos: c.debeNombrar.filter((t) => bajo.includes(t.toLowerCase())).length,
    respuesta: error ? `ERROR: ${error}` : respuesta,
  };
}

const variantes = [true, false].filter((r) => !SOLO || (SOLO === 'con') === r);
const medidas: Medida[] = [];
for (let v = 1; v <= VUELTAS; v++) {
  for (let i = 0; i < CASOS.length; i++) {
    // Se alternan para que un mal momento de la API no castigue a una sola variante.
    for (const razona of v % 2 ? variantes : [...variantes].reverse()) {
      const m = await correr(i, v, razona);
      medidas.push(m);
      console.log(
        `${m.razona ? 'con' : 'sin'} v${v} #${i + 1} ${(m.msTotal / 1000).toFixed(1)} s ` +
          `(respuesta ${(m.msRespuesta / 1000).toFixed(1)} s, ${m.tokensRazonando} razonando) ` +
          `términos ${m.terminos}/${CASOS[i]!.debeNombrar.length}${m.error ? ` ERROR ${m.error}` : ''}`,
      );
    }
  }
}

// ─── Resumen ─────────────────────────────────────────────────────────────

const prom = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const mediana = (xs: number[]): number => {
  const o = [...xs].sort((a, b) => a - b);
  return o.length ? (o[Math.floor((o.length - 1) / 2)]! + o[Math.ceil((o.length - 1) / 2)]!) / 2 : 0;
};
const seg = (ms: number): string => `${(ms / 1000).toFixed(1)} s`;
const posibles = CASOS.reduce((s, c) => s + c.debeNombrar.length, 0) * VUELTAS;

const ahora = new Date();
const fecha = ahora.toISOString().slice(0, 10);
const hora = ahora.toTimeString().slice(0, 5).replace(':', '');
const nombre = `${fecha}_${hora}`;

const filas = variantes.map((razona) => {
  const ms = medidas.filter((m) => m.razona === razona);
  const ok = ms.filter((m) => m.ok);
  return {
    variante: razona ? 'con razonamiento' : 'sin razonamiento',
    total: `${seg(prom(ok.map((m) => m.msTotal)))} (mediana ${seg(mediana(ok.map((m) => m.msTotal)))}, máx ${seg(Math.max(0, ...ok.map((m) => m.msTotal)))})`,
    respuesta: seg(prom(ok.map((m) => m.msRespuesta))),
    selector: seg(prom(ok.map((m) => m.msSelector))),
    razonando: Math.round(prom(ok.map((m) => m.tokensRazonando))),
    terminos: `${ms.reduce((s, m) => s + m.terminos, 0)}/${posibles}`,
    errores: ms.length - ok.length,
  };
});

const encabezado = `| Fecha | Corrida | Prompt | Modelo | Variante | Tiempo total (prom.) | Respuesta | Selector | Tokens razonando | Términos | Errores |\n|---|---|---|---|---|---|---|---|---|---|---|\n`;
const historial = join(RAIZ, 'doc/qa/historial-oraculo.md');
if (!existsSync(historial)) {
  writeFileSync(
    historial,
    `# Historial del oráculo\n\nUna fila por variante y corrida de \`apps/web/scripts/eval-respuestas.ts\`. Append-only: no se editan filas viejas.\nEl detalle de cada corrida, con las respuestas enteras, está en \`doc/qa/corridas/\`.\n\n${encabezado}`,
  );
}
for (const f of filas) {
  appendFileSync(
    historial,
    `| ${fecha} | [${nombre}](corridas/${nombre}.md) | v${PROMPT_VERSION_ORACULO} | ${MODELO} | ${f.variante} | ${f.total} | ${f.respuesta} | ${f.selector} | ${f.razonando} | ${f.terminos} | ${f.errores} |\n`,
  );
}

mkdirSync(join(RAIZ, 'doc/qa/corridas'), { recursive: true });
let detalle = `# Corrida ${nombre}\n\nPrompt v${PROMPT_VERSION_ORACULO} · modelo ${MODELO} · ${VUELTAS} vuelta(s) · ${CASOS.length} preguntas · camino del modo local (selector incluido).\n\n${encabezado.replace('| Fecha | Corrida | Prompt | Modelo ', '').replace('|---|---|---|---|', '|')}`;
for (const f of filas) detalle += `| ${f.variante} | ${f.total} | ${f.respuesta} | ${f.selector} | ${f.razonando} | ${f.terminos} | ${f.errores} |\n`;
CASOS.forEach((c, i) => {
  detalle += `\n## ${i + 1}. ${c.pregunta}\n\nTiene que nombrar: ${c.debeNombrar.map((t) => `\`${t}\``).join(', ') || '(nada fijo: leer)'}\n`;
  for (const m of medidas.filter((x) => x.caso === i)) {
    detalle += `\n### ${m.razona ? 'Con' : 'Sin'} razonamiento · vuelta ${m.vuelta} · ${seg(m.msTotal)} (respuesta ${seg(m.msRespuesta)}, ${m.tokensRazonando} tokens razonando, ${m.fichas} fichas, ${m.citas} citas, términos ${m.terminos}/${c.debeNombrar.length})\n\n${m.respuesta.replace(/^/gm, '> ')}\n`;
  }
});
writeFileSync(join(RAIZ, `doc/qa/corridas/${nombre}.md`), detalle);

console.log('\n' + filas.map((f) => `${f.variante}: ${f.total} · razonando ${f.razonando} · términos ${f.terminos} · errores ${f.errores}`).join('\n'));
console.log(`\nDetalle: doc/qa/corridas/${nombre}.md · historial: doc/qa/historial-oraculo.md`);

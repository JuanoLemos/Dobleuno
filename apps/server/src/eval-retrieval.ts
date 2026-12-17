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
import { DUDAS_DE_FOROS } from './dudas-de-foros.js';
import { LIMITE_CONTEXTO, retrieveChunks } from './lib/rag.js';
import { pool } from './db/client.js';

interface Caso {
  pregunta: string;
  /** El chunk que tendría que salir primero. */
  esperado: string;
  /**
   * `exacta`   el nombre de la regla, tal cual
   * `pregunta` el nombre adentro de una frase
   * `efecto`   describe qué hace, sin nombrarla — acá se ve si entiende
   * `objeto`   un item o una unidad, que el selector de reglas no conoce
   * `foro`     una duda real de un foro (dudas-de-foros.ts)
   */
  forma: 'exacta' | 'pregunta' | 'efecto' | 'objeto' | 'foro';
}

const CASOS: Caso[] = [
  // ── El nombre exacto ──
  { pregunta: 'Killing Blow', esperado: 'chunk-rule-killing-blow', forma: 'exacta' },
  { pregunta: 'Flaming Attacks', esperado: 'chunk-rule-flaming-attacks', forma: 'exacta' },
  { pregunta: 'Poisoned Attacks', esperado: 'chunk-rule-poisoned-attacks', forma: 'exacta' },
  { pregunta: 'Stubborn', esperado: 'chunk-rule-stubborn', forma: 'exacta' },
  { pregunta: 'Swiftstride', esperado: 'chunk-rule-swiftstride', forma: 'exacta' },
  { pregunta: 'Frenzy', esperado: 'chunk-rule-frenzy', forma: 'exacta' },

  // ── El nombre en español, que es el que muestra la app ──
  { pregunta: 'Golpe Letal', esperado: 'chunk-rule-killing-blow', forma: 'exacta' },
  { pregunta: 'Impactos por Carga', esperado: 'chunk-rule-impact-hits', forma: 'exacta' },
  { pregunta: 'Furia', esperado: 'chunk-rule-frenzy', forma: 'exacta' },
  {
    pregunta: '¿qué reglas tienen los Caballeros de la Búsqueda?',
    esperado: 'chunk-unit-questing-knights-reglas',
    forma: 'objeto',
  },

  // ── El nombre adentro de una pregunta ──
  {
    pregunta: '¿cómo funciona Killing Blow?',
    esperado: 'chunk-rule-killing-blow',
    forma: 'pregunta',
  },
  {
    pregunta: '¿qué pasa cuando una unidad falla el Break Test?',
    esperado: 'chunk-rule-break-test',
    forma: 'pregunta',
  },
  {
    pregunta: 'una unidad con Stubborn, ¿cómo chequea la moral?',
    esperado: 'chunk-rule-stubborn',
    forma: 'pregunta',
  },
  {
    pregunta: '¿los Flaming Attacks afectan a las bestias de guerra?',
    esperado: 'chunk-rule-flaming-attacks',
    forma: 'pregunta',
  },
  {
    pregunta: '¿Frenzy me obliga a cargar?',
    esperado: 'chunk-rule-frenzy',
    forma: 'pregunta',
  },

  // ── El efecto, sin nombrar la regla ──
  {
    pregunta: 'saqué un 6 para herir y el modelo muere sin tirar salvación de armadura',
    esperado: 'chunk-rule-killing-blow',
    forma: 'efecto',
  },
  {
    pregunta: 'mi unidad tiene que hacer un chequeo de moral y no puede huir',
    esperado: 'chunk-rule-stubborn',
    forma: 'efecto',
  },
  {
    pregunta: 'ataques que prenden fuego y asustan a las bestias',
    esperado: 'chunk-rule-flaming-attacks',
    forma: 'efecto',
  },
  {
    pregunta: 'tirar 3D6 y descartar el dado más bajo al cargar o huir',
    esperado: 'chunk-rule-swiftstride',
    forma: 'efecto',
  },
  // Escritas antes de medir ninguna alternativa a lo léxico, para no elegir
  // preguntas que le convinieran a una.
  {
    pregunta: 'mi regimiento quiere cargar a un bicho enorme que asusta, ¿tengo que tirar algo antes?',
    esperado: 'chunk-rule-fear',
    forma: 'efecto',
  },
  {
    pregunta: 'el bicho me carga y tengo que chequear liderazgo o salgo corriendo',
    esperado: 'chunk-rule-terror',
    forma: 'efecto',
  },
  {
    pregunta: 'criatura que atraviesa paredes y solo la lastiman armas mágicas',
    esperado: 'chunk-rule-ethereal',
    forma: 'efecto',
  },
  {
    pregunta: 'dejar una unidad fuera de la mesa y que aparezca más tarde por un borde',
    esperado: 'chunk-rule-ambushers',
    forma: 'efecto',
  },
  {
    pregunta: 'desplegar último, después de que el rival ya puso todo, cerca de sus tropas',
    esperado: 'chunk-rule-scouts',
    forma: 'efecto',
  },
  {
    pregunta: 'perdí el combate pero mi unidad nunca se escapa, solo la empujan',
    esperado: 'chunk-rule-unbreakable',
    forma: 'efecto',
  },
  {
    pregunta: 'pegar antes que todos en el cuerpo a cuerpo aunque el otro sea más rápido',
    esperado: 'chunk-rule-strike-first',
    forma: 'efecto',
  },
  {
    pregunta: 'mis tropas lentas pegan al final de todo en la pelea',
    esperado: 'chunk-rule-strike-last',
    forma: 'efecto',
  },
  {
    pregunta: 'moverme gratis antes de que arranque el primer turno',
    esperado: 'chunk-rule-vanguard',
    forma: 'efecto',
  },
  {
    pregunta: 'volver a tirar un chequeo de liderazgo que me salió mal',
    esperado: 'chunk-rule-veteran',
    forma: 'efecto',
  },
  {
    pregunta: 'no-muertos que se desmoronan y pierden más heridas cuando pierden la pelea',
    esperado: 'chunk-rule-unstable',
    forma: 'efecto',
  },
  {
    pregunta: 'mis arqueros tiran y después se escapan cuando los cargan',
    esperado: 'chunk-rule-fire-and-flee',
    forma: 'efecto',
  },
  {
    pregunta: 'disparar a los que me vienen cargando antes de que lleguen',
    esperado: 'chunk-rule-stand-and-shoot',
    forma: 'efecto',
  },
  {
    pregunta: 'un ataque extra por venir corriendo de lejos en la carga',
    esperado: 'chunk-rule-furious-charge',
    forma: 'efecto',
  },
  {
    pregunta: 'el bicho tonto se queda babeando y no hace lo que le digo',
    esperado: 'chunk-rule-stupidity',
    forma: 'efecto',
  },
  {
    pregunta: 'el mago sacó dos unos al lanzar el hechizo, ¿qué le pasa?',
    esperado: 'chunk-rule-miscast',
    forma: 'efecto',
  },
  {
    pregunta: 'maté a toda la unidad enemiga y quiero seguir de largo hacia adelante',
    esperado: 'chunk-rule-overrun',
    forma: 'efecto',
  },
  {
    pregunta: 'sumar puntos por tener muchas líneas de soldados atrás',
    esperado: 'chunk-rule-rank-bonus',
    forma: 'efecto',
  },
  {
    pregunta: 'caminar por bosques y pantanos sin perder velocidad',
    esperado: 'chunk-rule-move-through-cover',
    forma: 'efecto',
  },
  {
    pregunta: 'golpe que liquida a un dragón de una si sale un seis',
    esperado: 'chunk-rule-monster-slayer',
    forma: 'efecto',
  },

  // ── Items y unidades ──
  { pregunta: '¿cuánto cuesta la Ogre Blade?', esperado: 'chunk-item-ogre-blade', forma: 'objeto' },
  {
    pregunta: '¿qué hace el Talisman of Protection?',
    esperado: 'chunk-item-talisman-of-protection',
    forma: 'objeto',
  },
  {
    pregunta: '¿qué perfil tienen los Grail Knights?',
    esperado: 'chunk-unit-grail-knights-perfil',
    forma: 'objeto',
  },
  {
    pregunta: '¿qué reglas especiales tiene un Black Orc Mob?',
    esperado: 'chunk-unit-black-orc-mob-reglas',
    forma: 'objeto',
  },
  {
    pregunta: '¿sirve la Dragonhide Cloak contra ataques de fuego?',
    esperado: 'chunk-item-dragonhide-cloak',
    forma: 'objeto',
  },
  {
    pregunta: '¿con qué armas vienen los Greatswords del Imperio?',
    esperado: 'chunk-unit-empire-greatswords-reglas',
    forma: 'objeto',
  },

  ...DUDAS_DE_FOROS.map(({ pregunta, esperado }) => ({ pregunta, esperado, forma: 'foro' as const })),
];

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

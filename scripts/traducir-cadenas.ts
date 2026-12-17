/**
 * Traduce textos cortos —nombres y líneas de unidades— una sola vez cada uno.
 *
 * Las 577 unidades repiten mucho: "Hand weapon" está en cientos. Acá la unidad
 * de trabajo es la cadena, no la entrada, así que cada una se paga y se decide
 * una vez, y queda igual en todos lados.
 */
import { conservaNumeros, terminosEn } from './glosario.js';

/** Manda un prompt y devuelve el JSON crudo. Inyectable para los tests. */
export type LlamarLlm = (system: string, user: string) => Promise<string>;

export type Clase = 'nombre' | 'unidad';

const SYSTEM = `Traducís Warhammer: The Old World del inglés al castellano rioplatense, para un jugador.
- Traducí todo. No dejes palabras en inglés. La única excepción son los nombres propios inventados de personajes, lugares y dioses (Galrauch, Nuln, Khorne, Waaagh!).
- Usá los términos tradicionales de Warhammer en español. El glosario que acompaña cada pedido es obligatorio; adaptá género, número y mayúsculas.
- Los nombres de unidades, armas, reglas y objetos se traducen: "Grail Knights" es "Caballeros del Grial", "Black Orcs" es "Orcos Negros".
- Abreviaturas de atributos: WS=HA, BS=HP, S=F, T=R, W=H, Ld=L, AP=PA. M, I y A no cambian.
- No cambies ningún número, signo ni dado (D6, 2D3).
- Respondé sólo el JSON pedido.`;

const PEDIDO: Record<Clase, string> = {
  nombre:
    'Son nombres de reglas, objetos mágicos, unidades y perfiles. Traducí cada uno como título, sin artículos de más ni el original entre paréntesis. Conservá los parámetros como "(X)" o "(x2)".',
  unidad:
    'Son líneas de la ficha de una unidad: equipo, opciones, tamaños y bases. Conservá los dos puntos del final si los hay, y el costo entre paréntesis al final: "(+7 points per unit)" es "(+7 puntos por unidad)", "(Free)" es "(gratis)".',
};

function tandas<T>(lista: T[], n: number): T[][] {
  const salida: T[][] = [];
  for (let i = 0; i < lista.length; i += n) salida.push(lista.slice(i, i + n));
  return salida;
}

async function traducirTanda(
  clase: Clase,
  textos: string[],
  glosario: ReadonlyMap<string, string>,
  llamar: LlamarLlm,
): Promise<Map<string, string>> {
  const terminos = terminosEn(textos.join('\n'), glosario);
  const user = `${PEDIDO[clase]}

Glosario:
${terminos.map(([en, es]) => `${en} = ${es}`).join('\n')}

Devolvé {"entradas":[{"i":<índice>,"es":"<traducción>"}]}, una por cada texto:
${JSON.stringify(textos.map((en, i) => ({ i, en })))}`;

  const { entradas = [] } = JSON.parse(await llamar(SYSTEM, user)) as {
    entradas?: Array<{ i?: number; es?: string }>;
  };
  const salida = new Map<string, string>();
  for (const { i, es } of entradas) {
    const original = i === undefined ? undefined : textos[i];
    const traduccion = es?.trim();
    if (!original || !traduccion) continue;
    if (!conservaNumeros(original, traduccion)) continue;
    if (original.endsWith(':') !== traduccion.endsWith(':')) continue;
    salida.set(original, traduccion);
  }
  return salida;
}

/**
 * Traduce las cadenas que no estén en `cache`, y la completa.
 *
 * Lo que el modelo devuelve mal —un número cambiado, un índice que no está— se
 * reintenta en tandas cada vez más chicas. Devuelve lo que no salió.
 */
export async function traducirCadenas(
  clase: Clase,
  textos: Iterable<string>,
  glosario: ReadonlyMap<string, string>,
  cache: Record<string, string>,
  llamar: LlamarLlm,
  opciones: { paralelo?: number; alAvanzar?: () => void } = {},
): Promise<string[]> {
  const clave = (t: string): string => `${clase}:${t}`;
  let pendientes = [...new Set(textos)].filter((t) => /\p{L}/u.test(t) && !cache[clave(t)]);

  for (const tamano of [40, 10, 1]) {
    if (pendientes.length === 0) break;
    const cola = tandas(pendientes, tamano);
    await Promise.all(
      Array.from({ length: opciones.paralelo ?? 8 }, async () => {
        for (let tanda = cola.shift(); tanda; tanda = cola.shift()) {
          try {
            for (const [en, es] of await traducirTanda(clase, tanda, glosario, llamar)) {
              cache[clave(en)] = es;
            }
          } catch (err) {
            console.warn(`\n[traducir] tanda de ${tanda.length}: ${(err as Error).message}`);
          }
          opciones.alAvanzar?.();
        }
      }),
    );
    pendientes = pendientes.filter((t) => !cache[clave(t)]);
  }
  return pendientes;
}

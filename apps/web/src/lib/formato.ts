/**
 * Del texto plano de una ficha a bloques para leer: títulos, listas, tablas,
 * perfiles de armas y ambientación.
 *
 * El formato de cada línea lo arma scripts/parse-tow.ts (`formatoDeLineas`) desde
 * el original. Si no coincide con la cantidad de líneas, todo va como párrafos.
 */
export type Bloque =
  | { tipo: 'parrafo' | 'ambientacion' | 'aclaracion' | 'ejemplo' | 'titulo' | 'nota'; texto: string }
  | { tipo: 'lista'; numerada: boolean; items: string[] }
  | { tipo: 'tabla'; encabezado: string[]; filas: string[][] }
  | { tipo: 'perfil'; nombre: string; valores: Array<[string, string]>; reglas: string[] };

const CELDA = /^t(\d+)\.(\d+)\.(\d+)(h?)$/;

/**
 * El original pone en cursiva tanto la ambientación como las aclaraciones de
 * una regla ("Tené en cuenta que…", "Notas: …") y los ejemplos. Las dos últimas
 * se juegan: se separan por cómo empiezan, en los dos idiomas.
 */
const ACLARACION =
  /^\*?\s*(?:ten[eé]?r? en cuenta|not[aá] que|notas?\b|cabe se[nñ]alar|record[aá]|importante|aclaraci[oó]n|observ[aá]|note\b|notes\b|remember|it is worth noting|bear in mind)/i;
const EJEMPLO = /^(?:por ejemplo|for example|ejemplo|example|en este [\p{L} ]*de ejemplo|in this example)/iu;

/** Una línea en cursiva: aclaración, ejemplo o ambientación. */
export function clasificarCursiva(linea: string): 'aclaracion' | 'ejemplo' | 'ambientacion' {
  if (ACLARACION.test(linea)) return 'aclaracion';
  if (EJEMPLO.test(linea)) return 'ejemplo';
  return 'ambientacion';
}

export function armarBloques(texto: string, formato: string[] = []): Bloque[] {
  const lineas = texto.split('\n');
  const formatos = formato.length === lineas.length ? formato : lineas.map(() => 'p');
  const bloques: Bloque[] = [];
  let tabla: { id: string; filas: Map<number, { celdas: string[]; titulo: boolean }> } | null = null;

  const cerrarTabla = (): void => {
    if (!tabla) return;
    const filas = [...tabla.filas.values()];
    const conTitulo = filas.length > 1 && filas[0]?.titulo;
    bloques.push({
      tipo: 'tabla',
      encabezado: conTitulo ? (filas[0]?.celdas ?? []) : [],
      filas: (conTitulo ? filas.slice(1) : filas).map((f) => Array.from(f.celdas, (c) => c ?? '')),
    });
    tabla = null;
  };

  lineas.forEach((cruda, i) => {
    let linea = cruda.trim();
    let clase = formatos[i] ?? 'p';
    if (!linea) return;

    // "Nombre · texto…": el nombre es el título de lo que sigue.
    if (clase.startsWith('e:')) {
      cerrarTabla();
      const [nombre, ...resto] = linea.split(' · ');
      clase = clase.slice(2);
      bloques.push({ tipo: 'titulo', texto: sinAclaracion(nombre ?? '') });
      linea = resto.join(' · ');
      if (!linea) return;
    }

    const celda = CELDA.exec(clase);
    if (celda) {
      const [, id = '', fila, columna, titulo] = celda;
      if (tabla?.id !== id) {
        cerrarTabla();
        tabla = { id, filas: new Map() };
      }
      const f = tabla.filas.get(Number(fila)) ?? { celdas: [], titulo: titulo === 'h' };
      const c = Number(columna);
      f.celdas[c] = f.celdas[c] ? `${f.celdas[c]}\n${linea}` : linea;
      tabla.filas.set(Number(fila), f);
      return;
    }
    cerrarTabla();

    const ultimo = bloques.at(-1);
    if (clase === 'w') bloques.push(perfil(linea));
    else if (/^\*+\s*\S/.test(linea)) {
      // "*Tené en cuenta…" es una aclaración; "*Extremadamente común", una nota del libro.
      const sin = linea.replace(/^\*+\s*/, '');
      bloques.push(ACLARACION.test(sin) ? { tipo: 'aclaracion', texto: sin } : { tipo: 'nota', texto: linea });
    }
    else if (clase === 'l' || clase === 'o') {
      const numerada = clase === 'o';
      if (ultimo?.tipo === 'lista' && ultimo.numerada === numerada) ultimo.items.push(linea);
      else bloques.push({ tipo: 'lista', numerada, items: [linea] });
    } else if (clase === 'h') bloques.push({ tipo: 'titulo', texto: linea });
    else bloques.push({ tipo: clase === 'i' ? clasificarCursiva(linea) : 'parrafo', texto: linea });
  });
  cerrarTabla();
  return bloques;
}

/** "Hacha de Dargo (Perfil)" y "Perfil de…": que es un perfil ya se ve. */
function sinAclaracion(nombre: string): string {
  return nombre
    .replace(/\s*\((?:Perfil|Profile|Tabla|Cuadro|Table|Chart)\)/i, '')
    .replace(/^Perfil (?:del?|de las?|de los) /, '')
    .trim();
}

/** "Hacha (Perfil) · Alcance Combate, Fuerza F+2, PA -3 · Matamonstruos". */
function perfil(linea: string): Bloque {
  const [nombre = '', valores = '', ...reglas] = linea.split(' · ');
  return {
    tipo: 'perfil',
    nombre: sinAclaracion(nombre),
    valores: valores.split(', ').map((v) => {
      const [, etiqueta = v, valor = ''] = /^(\S+)\s+(.*)$/.exec(v) ?? [];
      return [etiqueta, valor];
    }),
    reglas: separar(reglas.join(' · ')),
  };
}

/** Por comas, sin partir "Odio (elfos, enanos)". "-" es que no tiene. */
function separar(reglas: string): string[] {
  return reglas
    .split(/,\s*(?![^(]*\))/)
    .map((r) => r.trim())
    .filter((r) => r && r !== '-');
}

/**
 * Lo que decide una jugada: límites, obligaciones, excepciones y números.
 *
 * Es por palabras y no por regla: son 2.700 fichas en dos idiomas. Mejor
 * quedarse corto, porque si todo está resaltado no se destaca nada.
 */
const IMPORTANTE = new RegExp(
  [
    // Límites
    'no (?:se )?(?:puede[ns]?|podés|podrán?|pueden)',
    'nunca',
    '(?:solo|sólo|únicamente) (?:se )?(?:puede[ns]?|podés)',
    'una (?:sola )?vez por \\p{L}+',
    '(?:hasta )?un (?:máximo|mínimo) de [\\d.+-]+',
    'cannot',
    'may not',
    'can only',
    'may only',
    'never',
    'once per \\p{L}+',
    'to a (?:maximum|minimum) of [\\d.+-]+',
    // Obligaciones
    'deben? ',
    'debés',
    'must',
    // Excepciones
    'a menos que',
    'salvo que',
    'excepto',
    'unless',
    'except(?: for)?',
    // Números: "8\"", "4+", "2D6", "D3+1"
    '\\d*D[36](?:\\+\\d+)?"?',
    '\\d+(?:["”″]|\\+)',
  ].join('|'),
  'giu',
);

/** El texto partido en tramos: los impares van resaltados. */
export function partirImportante(texto: string): string[] {
  const partes: string[] = [];
  let desde = 0;
  for (const m of texto.matchAll(IMPORTANTE)) {
    const antes = texto[m.index - 1] ?? ' ';
    const despues = texto[m.index + m[0].length] ?? ' ';
    // Palabra entera: "deben" sí, "indeben" no.
    const pegada = /[\p{L}\d]/u;
    if (pegada.test(antes) || (pegada.test(m[0].slice(-1)) && pegada.test(despues))) continue;
    const palabra = m[0].trimEnd();
    partes.push(texto.slice(desde, m.index), palabra);
    desde = m.index + palabra.length;
  }
  partes.push(texto.slice(desde));
  return partes;
}

/** "Notas: …" o "Regla de Tres: …": lo de antes de los dos puntos y lo que sigue. */
export function partirEncabezado(texto: string): [string, string] {
  const m = /^([^.:\n]{2,45}:)(?=\s)(.*)$/su.exec(texto);
  return m && m[2]?.trim() ? [m[1] ?? '', m[2]] : ['', texto];
}

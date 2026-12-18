/**
 * Buscador del reglamento por palabras, tolerante a errores de tipeo.
 *
 * Lo usan el servidor (`GET /api/buscar`) y la app instalada, con el mismo
 * resultado. Cada palabra buscada encuentra, en este orden de peso:
 *   - la palabra exacta,
 *   - una que empieza igual ("carg" → "carga", "cargar"), desde 3 letras,
 *   - una parecida, con 1 letra de diferencia (2 si es larga): "hostigdores",
 *     "golpe letla".
 * Pesa más lo que aparece en el nombre que en el texto. Tienen que aparecer
 * todas las palabras; si ninguna ficha las tiene todas, se muestran las que
 * tienen más.
 */
import { sinAcentos } from './texto.js';

export type TipoDeFicha = 'regla' | 'objeto' | 'unidad';

export interface FichaBuscable {
  tipo: TipoDeFicha;
  slug: string;
  nombre: string;
  nombreEs: string | null;
  /** Nombre y cuerpo en los dos idiomas (`searchText`). */
  texto: string;
  /** El capítulo de una regla, para llevar al libro. */
  capitulo?: string;
}

export interface Encontrada {
  tipo: TipoDeFicha;
  slug: string;
  nombre: string;
  nombreEs: string | null;
  capitulo?: string;
  puntaje: number;
}

/** Palabras que no ayudan a encontrar nada, en los dos idiomas. */
const VACIAS = new Set(
  (
    'de la el los las un una unos unas y o a en con por para del al se que su sus es lo le les como mas ' +
    'the of and or to in on at by for with an is are be as it its this that from'
  ).split(' '),
);

export function palabras(texto: string): string[] {
  return (sinAcentos(texto).match(/[a-z0-9]+/g) ?? []).filter((p) => p.length > 1 && !VACIAS.has(p));
}

/** Distancia de edición con trasposición, cortando apenas pasa el máximo. */
export function distancia(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let antes2: number[] = [];
  let antes = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const fila = [i];
    let menor = i;
    for (let j = 1; j <= b.length; j++) {
      const costo = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(antes[j]! + 1, fila[j - 1]! + 1, antes[j - 1]! + costo);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, antes2[j - 2]! + 1);
      fila[j] = v;
      if (v < menor) menor = v;
    }
    if (menor > max) return max + 1;
    antes2 = antes;
    antes = fila;
  }
  return antes[b.length]!;
}

function tolerancia(p: string): number {
  if (p.length < 4) return 0;
  return p.length < 8 ? 1 : 2;
}

const PESO = { exacta: 1, empieza: 0.7, parecida: 0.5 } as const;
const EN_NOMBRE = 3;

export interface Indice {
  fichas: FichaBuscable[];
  /** palabra → fichas (posición en `fichas`) y si está en el nombre. */
  palabras: Map<string, Map<number, boolean>>;
  vocabulario: string[];
}

export function indexar(fichas: FichaBuscable[]): Indice {
  const mapa = new Map<string, Map<number, boolean>>();
  fichas.forEach((f, i) => {
    const enNombre = new Set(palabras(`${f.nombre} ${f.nombreEs ?? ''}`));
    for (const p of new Set([...enNombre, ...palabras(f.texto)])) {
      let m = mapa.get(p);
      if (!m) mapa.set(p, (m = new Map<number, boolean>()));
      m.set(i, enNombre.has(p));
    }
  });
  return { fichas, palabras: mapa, vocabulario: [...mapa.keys()] };
}

/** Las palabras del índice que cuentan como cada una de las buscadas, con su peso. */
function equivalentes(ix: Indice, buscada: string): Map<string, number> {
  const r = new Map<string, number>();
  const max = tolerancia(buscada);
  for (const p of ix.vocabulario) {
    if (p === buscada) r.set(p, PESO.exacta);
    else if (buscada.length >= 3 && p.startsWith(buscada)) r.set(p, PESO.empieza);
    else if (max > 0 && distancia(buscada, p, max) <= max) r.set(p, PESO.parecida);
  }
  return r;
}

export function buscar(ix: Indice, consulta: string, limite = 30): Encontrada[] {
  const buscadas = [...new Set(palabras(consulta))].slice(0, 8);
  if (buscadas.length === 0) return [];
  const frase = sinAcentos(consulta.trim());

  // Por ficha: el mejor puntaje de cada palabra buscada.
  const porFicha = new Map<number, number[]>();
  buscadas.forEach((b, k) => {
    for (const [p, peso] of equivalentes(ix, b)) {
      for (const [i, enNombre] of ix.palabras.get(p) ?? []) {
        const v = peso * (enNombre ? EN_NOMBRE : 1);
        let notas = porFicha.get(i);
        if (!notas) porFicha.set(i, (notas = buscadas.map(() => 0)));
        if (v > notas[k]!) notas[k] = v;
      }
    }
  });

  const filas = [...porFicha].map(([i, notas]) => {
    const f = ix.fichas[i]!;
    const nombres = [f.nombre, f.nombreEs ?? ''].map(sinAcentos);
    let puntaje = notas.reduce((a, b) => a + b, 0);
    const tol = tolerancia(frase);
    if (nombres.includes(frase)) puntaje += 10;
    else if (tol > 0 && nombres.some((n) => distancia(frase, n, tol) <= tol)) puntaje += 8;
    else if (nombres.some((n) => n.startsWith(frase))) puntaje += 5;
    return { f, puntaje, todas: notas.every((n) => n > 0), cuantas: notas.filter((n) => n > 0).length };
  });

  const conTodas = filas.filter((x) => x.todas);
  const elegidas = conTodas.length > 0 ? conTodas : filas.filter((x) => x.cuantas === Math.max(...filas.map((y) => y.cuantas)));
  return elegidas
    // A igual puntaje, el nombre más corto: es el que más se parece a lo buscado.
    .sort(
      (a, b) =>
        b.puntaje - a.puntaje ||
        (a.f.nombreEs ?? a.f.nombre).length - (b.f.nombreEs ?? b.f.nombre).length ||
        a.f.slug.localeCompare(b.f.slug),
    )
    .slice(0, limite)
    .map(({ f, puntaje }) => ({
      tipo: f.tipo,
      slug: f.slug,
      nombre: f.nombre,
      nombreEs: f.nombreEs,
      ...(f.capitulo ? { capitulo: f.capitulo } : {}),
      puntaje: Math.round(puntaje * 100) / 100,
    }));
}

interface ConNombre {
  slug: string;
  name: string;
  nameEs: string | null;
  searchText: string | null;
}

/** Las fichas del reglamento, como las guardan la base y el paquete de la app. */
export function fichasBuscables(datos: {
  reglas: Array<ConNombre & { ruleType: string }>;
  objetos: ConNombre[];
  unidades: Array<Omit<ConNombre, 'nameEs'> & { es: { name?: string } | null }>;
}): FichaBuscable[] {
  return [
    ...datos.reglas.map((r) => ({
      tipo: 'regla' as const,
      slug: r.slug,
      nombre: r.name,
      nombreEs: r.nameEs,
      texto: r.searchText ?? '',
      capitulo: r.ruleType,
    })),
    ...datos.objetos.map((o) => ({
      tipo: 'objeto' as const,
      slug: o.slug,
      nombre: o.name,
      nombreEs: o.nameEs,
      texto: o.searchText ?? '',
    })),
    ...datos.unidades.map((u) => ({
      tipo: 'unidad' as const,
      slug: u.slug,
      nombre: u.name,
      nombreEs: u.es?.name ?? null,
      texto: u.searchText ?? '',
    })),
  ];
}

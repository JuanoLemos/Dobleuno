/**
 * La búsqueda de texto de Postgres, rehecha para el teléfono.
 *
 * El servidor busca con `to_tsvector('spanish'|'english')` y ordena con
 * `ts_rank_cd`. Acá se hace lo mismo a mano: las mismas palabras vacías, el
 * mismo stemmer (Snowball) y, para una consulta con OR entre palabras, el mismo
 * puntaje — `ts_rank_cd` suma el peso de cada aparición: 1 en el título (A),
 * 0,4 en el cuerpo (B). La calidad se mide con `npm run eval:local`, contra el
 * mismo set de preguntas que el servidor.
 */
import { newStemmer } from 'snowball-stemmers';

import { VACIAS_EN, VACIAS_ES } from './vacias.js';

export type IdiomaDeBusqueda = 'es' | 'en';

const stemmers = {
  es: newStemmer('spanish'),
  en: newStemmer('english'),
};
const cache = { es: new Map<string, string | null>(), en: new Map<string, string | null>() };

/** Palabras sueltas y compuestas con guion, como el parser de Postgres. */
const PALABRA = /[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*/gu;

function lexema(token: string, idioma: IdiomaDeBusqueda): string | null {
  const memo = cache[idioma];
  const previo = memo.get(token);
  if (previo !== undefined) return previo;
  let r: string | null;
  if (/\d/.test(token)) {
    // Números y palabras con números ("2d6") van sin stemmer ni palabras vacías.
    r = token;
  } else if ((idioma === 'es' ? VACIAS_ES : VACIAS_EN).has(token)) {
    r = null;
  } else {
    r = stemmers[idioma].stem(token);
  }
  memo.set(token, r);
  return r;
}

/** Los lexemas de un texto, en orden y con repeticiones. */
export function lexemas(texto: string, idioma: IdiomaDeBusqueda): string[] {
  const salida: string[] = [];
  for (const m of texto.toLowerCase().matchAll(PALABRA)) {
    const token = m[0];
    const partes = token.includes('-') ? [token, ...token.split('-')] : [token];
    for (const p of partes) {
      const l = lexema(p, idioma);
      if (l) salida.push(l);
    }
  }
  return salida;
}

/** Peso de cada lexema en un documento: título con peso A (1), cuerpo con B (0,4). */
export type Vector = Map<string, number>;

export function vector(titulo: string, cuerpo: string, idioma: IdiomaDeBusqueda): Vector {
  const v: Vector = new Map();
  for (const l of lexemas(titulo, idioma)) v.set(l, (v.get(l) ?? 0) + 1);
  for (const l of lexemas(cuerpo, idioma)) v.set(l, (v.get(l) ?? 0) + 0.4);
  return v;
}

/** `ts_rank_cd` con una consulta OR: la suma de los pesos de lo que aparece. */
export function puntaje(v: Vector, consulta: Iterable<string>): number {
  let total = 0;
  for (const l of consulta) total += v.get(l) ?? 0;
  return total;
}

/** En minúsculas, sin acentos y con un solo espacio entre palabras (como `soloPalabras` en rag.ts). */
export function soloPalabras(texto: string): string {
  const de = 'áéíóúüñ';
  const a = 'aeiouun';
  let r = '';
  for (const ch of texto.toLowerCase()) {
    const i = de.indexOf(ch);
    r += i >= 0 ? a[i] : ch;
  }
  return r.replace(/[^a-z0-9]+/g, ' ');
}

/** El nombre como lo escribiría un jugador: sin "— Perfil" ni el "(X)" de las reglas con valor. */
export function nombreEnTitulo(titulo: string): string {
  return soloPalabras((titulo.split(' — ')[0] ?? '').replace(/\(X[^)]*\)/g, '')).trim();
}

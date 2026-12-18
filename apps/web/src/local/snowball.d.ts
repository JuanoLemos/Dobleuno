declare module 'snowball-stemmers' {
  interface Stemmer {
    stem(palabra: string): string;
  }
  export function newStemmer(idioma: string): Stemmer;
  export function algorithms(): string[];
}

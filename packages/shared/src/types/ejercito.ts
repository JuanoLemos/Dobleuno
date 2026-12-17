/** Las categorías de una lista de composición de The Old World. */
export type IdDeCategoria = 'characters' | 'core' | 'special' | 'rare' | 'mercenaries';

/** Una línea de la lista: qué unidades ofrece, cuántas y con qué condición. */
export interface EntradaDeLista {
  /** La línea original, en inglés. */
  texto: string;
  /** Slugs de las unidades que ofrece. El límite es entre todas juntas. */
  unidades: string[];
  min?: number;
  max?: number;
  /** El límite es por cada 1.000 puntos completos de la partida. */
  porMil?: boolean;
  /** El límite es por cada una de estas unidades que haya en la lista. */
  porCada?: string[];
  /** Sólo si el General es una de estas. */
  siGeneral?: string[];
  /** Sólo si el General tiene esta regla especial ('daemon-of-khorne'). */
  siGeneralTieneRegla?: string;
  /** Sólo si la lista incluye alguna de estas. */
  siIncluye?: string[];
  /** Se toma como montura de un personaje. */
  montura?: boolean;
  /** Tiene una condición que no se pudo leer: la controla el jugador. */
  aRevisar?: boolean;
}

export interface CategoriaDeLista {
  id: IdDeCategoria;
  limite: 'min' | 'max';
  porcentaje: number;
  entradas: EntradaDeLista[];
}

export interface ListaDeEjercito {
  /** Slug de la regla de la que sale: 'empire-of-man-army-list'. */
  slug: string;
  nombre: string;
  /** 'empire-of-man': el mismo valor que las asociaciones de unidades y objetos. */
  ejercito: string;
  categorias: CategoriaDeLista[];
}

/** Una figura del reglamento. El archivo vive en `data/`, nunca en el repo. */
export interface Figura {
  /** Nombre del archivo local, único. */
  archivo: string;
  url: string;
  titulo: string;
  epigrafe: string;
  /** null o ausente = sin traducir. */
  epigrafeEs?: string | null;
  ancho: number;
  alto: number;
}

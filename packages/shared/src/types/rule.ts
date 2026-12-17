export interface WeaponProfile {
  name: string;
  range: string;
  strength: number;
  armorPenetration: number;
  rules: string[];
}

export interface UnitStats {
  M: number;
  WS: number;
  BS: number;
  S: number;
  T: number;
  W: number;
  I: number;
  A: number;
  Ld: number;
  Sv: string; // e.g. "3+"
}

export interface SpecialRule {
  name: string;
  description: string;
  category: 'combat' | 'shooting' | 'magic' | 'movement' | 'leadership' | 'equipment';
}

export interface KnowledgeBaseChunk {
  id: string;
  content: string;
  source: 'regulation' | 'faq' | 'errata' | 'tow_whfb';
  reference: string;
  category: 'rule' | 'special-rule' | 'unit' | 'weapon' | 'magic-item' | 'scenario' | 'phase';
  embedding?: number[];
}

export interface KBFAQ {
  id: string;
  question: string;
  answer: string;
  citation: string;
  category: 'movement' | 'combat' | 'magic' | 'psychology' | 'list' | 'rules';
  tags: string[];
}

/**
 * Citation — chunk de KB referenciado en una respuesta del oracle RAG.
 * Lo que el LLM "citó" en su respuesta con el formato [cita:N].
 */
export interface Citation {
  /** El número con que el texto de la respuesta la cita: `[cita:N]`. */
  n?: number;
  ref: string;
  title: string;
  /** El texto entero de la ficha que leyó el modelo. */
  text: string;
  source: 'unit' | 'rule' | 'item' | 'scenario' | 'faq';
}

/** Cuántas preguntas anteriores se le mandan al oráculo al seguir una consulta. */
export const MAX_TURNOS_PREVIOS = 4;
/** Lo más largo que puede ser una pregunta. */
export const LARGO_DE_PREGUNTA = 500;

/** Una pregunta ya contestada, para que la siguiente la tenga en cuenta. */
export interface TurnoPrevio {
  question: string;
  answer: string;
  /** Las fichas que citó esa respuesta. */
  refs: string[];
}

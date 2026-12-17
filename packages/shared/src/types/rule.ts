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
  text: string; // preview (200 chars máx)
  source: 'unit' | 'rule' | 'item' | 'scenario' | 'faq';
}

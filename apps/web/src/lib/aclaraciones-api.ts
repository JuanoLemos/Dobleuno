/** Cliente de las erratas y preguntas frecuentes oficiales. */
import { api } from './api.js';
import { lang } from './idioma.js';

export interface Aclaracion {
  id: string;
  kind: 'faq' | 'errata';
  title: string;
  body: string;
  titleEs: string | null;
  bodyEs: string | null;
  document: string;
  section: string;
}

/** En el idioma elegido. Sin traducción, queda el inglés. */
export function aclaracionVisible(a: Aclaracion): { titulo: string; texto: string } {
  const es = lang() === 'es';
  return {
    titulo: (es && a.titleEs) || a.title,
    texto: (es && a.bodyEs) || a.body,
  };
}

export async function listarAclaraciones(consulta: {
  q?: string;
  kind?: string;
  page: number;
  limit: number;
}): Promise<{ total: number; rulings: Aclaracion[] }> {
  return api('/api/rulings', { query: consulta });
}

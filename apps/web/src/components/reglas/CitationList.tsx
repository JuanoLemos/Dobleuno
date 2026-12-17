/** Las fichas que citó el oráculo. Al tocar una se abre entera. */
import { BookOpen, HelpCircle, Map, Package, Sword } from 'lucide-react';
import type { Citation } from '@dobleuno/shared';

import { tx } from '../../lib/idioma.js';

const ICONOS = {
  unit: Sword,
  rule: BookOpen,
  item: Package,
  scenario: Map,
  faq: HelpCircle,
} as const;

function etiquetaDeFuente(source: Citation['source']): string {
  return {
    unit: tx('Unidad', 'Unit'),
    rule: tx('Regla', 'Rule'),
    item: tx('Objeto', 'Item'),
    scenario: tx('Escenario', 'Scenario'),
    faq: tx('Aclaración oficial', 'Official clarification'),
  }[source];
}

interface CitationListProps {
  citations: Citation[];
  onCita: (indice: number) => void;
}

export function CitationList({ citations, onCita }: CitationListProps) {
  if (citations.length === 0) return null;
  return (
    <ul className="codex-citas" aria-label={tx('Citas', 'Citations')}>
      {citations.map((c, i) => {
        const Icono = ICONOS[c.source];
        return (
          <li key={`${c.ref}-${i}`}>
            <button type="button" onClick={() => onCita(i)}>
              <span className="codex-accent">[{i + 1}]</span>
              <span className="min-w-0 flex-1">
                {c.title}
                <small>{etiquetaDeFuente(c.source)}</small>
              </span>
              <Icono size={18} className="codex-muted shrink-0" aria-hidden />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

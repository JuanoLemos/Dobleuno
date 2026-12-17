/**
 * Paginador — anterior / siguiente sobre una lista paginada server-side.
 *
 * Deliberadamente sin números de página: con 1796 reglas en 60 páginas, una
 * fila de 60 botones no ayuda a nadie. La navegación real del Codex es el
 * buscador y las secciones.
 */
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { tx } from '../../lib/idioma.js';

interface PaginadorProps {
  page: number;
  limit: number;
  total: number;
  onChange: (page: number) => void;
}

export function Paginador({ page, limit, total, onChange }: PaginadorProps) {
  const ultima = Math.max(1, Math.ceil(total / limit));
  if (total <= limit) return null;

  // Los botones están al pie: sin esto la página nueva se abre por el final.
  function ir(destino: number): void {
    onChange(destino);
    window.scrollTo(0, 0);
  }

  const desde = (page - 1) * limit + 1;
  const hasta = Math.min(page * limit, total);

  return (
    <div className="codex-no-print mt-8 flex items-center justify-between gap-4">
      <button
        type="button"
        className="codex-cta-ghost disabled:opacity-40"
        disabled={page <= 1}
        onClick={() => ir(page - 1)}
      >
        <ChevronLeft size={14} className="mr-1 inline" />
        {tx('Anterior', 'Previous')}
      </button>

      <p className="font-mono text-xs codex-muted">
        {desde}–{hasta} {tx('de', 'of')} {total}
      </p>

      <button
        type="button"
        className="codex-cta-ghost disabled:opacity-40"
        disabled={page >= ultima}
        onClick={() => ir(page + 1)}
      >
        {tx('Siguiente', 'Next')}
        <ChevronRight size={14} className="ml-1 inline" />
      </button>
    </div>
  );
}

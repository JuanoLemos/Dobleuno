import { tx } from '../../lib/idioma.js';
import { cn } from '../../lib/cn.js';

/**
 * Lo que se ve mientras algo carga: los dos puntos carmín del doble uno, que se
 * encienden uno después del otro. Reemplaza al «Cargando…» (doc/marca/brief.md).
 */
export function Espera({ className }: { className?: string }) {
  return (
    <span role="status" aria-label={tx('Cargando', 'Loading')} className={cn('espera-puntos', className)}>
      <i />
      <i />
    </span>
  );
}

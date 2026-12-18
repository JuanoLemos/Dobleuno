/** La segunda fila del encabezado en el reglamento: dónde estás y el índice de títulos. */
import type { ReactNode } from 'react';

import { Migas, type Miga } from './Migas.js';

export function BarraDelLibro({ ruta, actual, indice }: { ruta: Miga[]; actual: string; indice?: ReactNode }) {
  return (
    <div className="codex-wide codex-barra-libro">
      <Migas ruta={ruta} actual={actual} />
      {indice}
    </div>
  );
}

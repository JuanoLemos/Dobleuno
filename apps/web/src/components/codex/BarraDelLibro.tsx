/**
 * Lo fijo del encabezado en el reglamento: dónde estás y el índice de títulos,
 * y debajo el buscador.
 */
import type { ReactNode } from 'react';

import { BotonAmbientacion } from './BotonAmbientacion.js';
import { BotonEnlaces } from './BotonEnlaces.js';
import { BuscadorDelLibro } from './BuscadorDelLibro.js';
import { Migas, type Miga } from './Migas.js';

export function BarraDelLibro({ ruta, actual, indice }: { ruta: Miga[]; actual: string; indice?: ReactNode }) {
  return (
    <>
      <div className="codex-wide codex-barra-libro">
        <Migas ruta={ruta} actual={actual} />
        <BotonEnlaces />
        <BotonAmbientacion />
        {indice}
      </div>
      <div className="codex-wide">
        <BuscadorDelLibro />
      </div>
    </>
  );
}

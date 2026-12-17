/**
 * Figuras — los diagramas de una regla, con su epígrafe.
 *
 * Los archivos están sólo en la máquina que sirve la app (data/images). Si falta
 * uno, queda el epígrafe, que suele alcanzar para entender el ejemplo.
 */
import { useState } from 'react';
import type { Figura } from '@dobleuno/shared';

import { lang } from '../../lib/idioma.js';

export function Figuras({ figuras }: { figuras?: Figura[] }) {
  if (!figuras?.length) return null;
  return (
    <div className="codex-figuras">
      {figuras.map((f) => (
        <UnaFigura key={f.archivo} figura={f} />
      ))}
    </div>
  );
}

function UnaFigura({ figura: f }: { figura: Figura }) {
  const [falta, setFalta] = useState(false);
  const epigrafe = lang() === 'es' ? (f.epigrafeEs ?? f.epigrafe) : f.epigrafe;
  if (falta && !epigrafe) return null;
  return (
    <figure>
      {!falta && (
        <img
          src={`/api/media/libro/${encodeURIComponent(f.archivo)}`}
          alt={epigrafe}
          width={f.ancho || undefined}
          height={f.alto || undefined}
          loading="lazy"
          onError={() => setFalta(true)}
        />
      )}
      {epigrafe && <figcaption>{epigrafe}</figcaption>}
    </figure>
  );
}

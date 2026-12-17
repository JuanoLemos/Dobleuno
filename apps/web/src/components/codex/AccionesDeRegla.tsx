/**
 * Guardar una regla en favoritas y sumarla a la consulta del oráculo.
 *
 * En la lista van sólo los íconos; en la ficha, con su texto.
 */
import { Star } from 'lucide-react';
import { MAX_REGLAS_CONSULTA } from '@dobleuno/shared';

import { BolaDeCristal } from '../BolaDeCristal.js';
import { nombreVisible } from '../../lib/codex-api.js';
import { tx } from '../../lib/idioma.js';
import { useReglasGuardadas, type ReglaGuardada } from '../../lib/reglas-guardadas.js';

export function AccionesDeRegla({ regla, conTexto = false }: { regla: ReglaGuardada; conTexto?: boolean }) {
  const { favoritas, consulta, alternarFavorita, alternarConsulta } = useReglasGuardadas();
  const favorita = favoritas.some((r) => r.slug === regla.slug);
  const elegida = consulta.some((r) => r.slug === regla.slug);
  const llena = !elegida && consulta.length >= MAX_REGLAS_CONSULTA;
  const nombre = nombreVisible(regla);

  return (
    <div className="codex-acciones codex-no-print" data-con-texto={conTexto || undefined}>
      <button
        type="button"
        aria-pressed={favorita}
        aria-label={tx(`Favorita: ${nombre}`, `Favourite: ${nombre}`)}
        onClick={() => alternarFavorita(regla)}
      >
        <Star size={20} fill={favorita ? 'currentColor' : 'none'} aria-hidden />
        {conTexto && (favorita ? tx('En favoritas', 'In favourites') : tx('Guardar en favoritas', 'Add to favourites'))}
      </button>
      <button
        type="button"
        aria-pressed={elegida}
        aria-label={tx(`Consultar sobre ${nombre}`, `Ask about ${nombre}`)}
        disabled={llena}
        onClick={() => alternarConsulta(regla)}
      >
        <BolaDeCristal size={20} />
        {conTexto &&
          (elegida
            ? tx('En la consulta', 'In the question')
            : llena
              ? tx(`Ya elegiste ${MAX_REGLAS_CONSULTA}`, `${MAX_REGLAS_CONSULTA} already chosen`)
              : tx('Sumar a la consulta', 'Add to the question'))}
      </button>
    </div>
  );
}

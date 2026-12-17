/**
 * La ficha que citó el oráculo, entera.
 *
 * Reglas y objetos se abren como en el resto de la app. Las unidades y las
 * aclaraciones, con el texto que leyó el modelo, que viene en la cita.
 */
import type { Citation } from '@dobleuno/shared';

import { FichaEnVentana } from '../codex/FichaEnVentana.js';
import { Ventana } from '../codex/Ventana.js';
import { tx } from '../../lib/idioma.js';

export function CitaEnVentana({ cita, onClose }: { cita: Citation; onClose: () => void }) {
  const slug = cita.ref.replace(/^(rule|item|unit)-/, '');
  if (cita.source === 'rule' || cita.source === 'item') {
    return (
      <FichaEnVentana
        ficha={{
          tipo: cita.source === 'rule' ? 'regla' : 'objeto',
          slug,
          nombre: cita.title,
          respaldo: cita.text,
        }}
        onClose={onClose}
      />
    );
  }
  return (
    <Ventana titulo={cita.title} onClose={onClose}>
      <p className="whitespace-pre-line leading-relaxed">
        {cita.source === 'faq' ? cita.text.split('\n').slice(1).join('\n') : cita.text}
      </p>
      {cita.source === 'unit' && (
        <a href={`/unidades/${slug}`} target="_blank" rel="noopener" className="codex-volver mt-4">
          {tx('Abrir la ficha completa', 'Open the full entry')}
        </a>
      )}
    </Ventana>
  );
}

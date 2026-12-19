/** Crema (el principal) u oscuro, como fila del menú. */
import { Moon, Sun } from 'lucide-react';

import { tx } from '../lib/idioma.js';
import { useTema, type Tema } from '../lib/tema.js';

export function SelectorDeTema() {
  const { tema, elegir } = useTema();
  const Icono = tema === 'claro' ? Sun : Moon;
  return (
    <label className="codex-menu-fila mb-2">
      <Icono size={20} aria-hidden="true" />
      {tx('Colores', 'Colours')}
      <select
        aria-label={tx('Colores', 'Colours')}
        value={tema}
        onChange={(e) => elegir(e.target.value as Tema)}
        className="codex-select ml-auto !w-auto"
      >
        <option value="claro">{tx('Crema', 'Cream')}</option>
        <option value="oscuro">{tx('Oscuros', 'Dark')}</option>
      </select>
    </label>
  );
}

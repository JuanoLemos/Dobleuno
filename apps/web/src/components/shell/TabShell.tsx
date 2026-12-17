/** Marco de las pantallas de la app: encabezado, contenido y pie. */
import { Outlet } from 'react-router-dom';

import { Encabezado } from './Encabezado.js';
import { Footer } from '../layout/Footer.js';
import { usePielCodex } from '../../lib/piel-codex.js';

export function TabShell() {
  usePielCodex();
  return (
    <div className="codex-surface flex flex-col">
      <Encabezado />
      <main className="codex-wide w-full flex-1 py-4">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

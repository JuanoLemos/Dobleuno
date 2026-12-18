/**
 * CodexLayout — marco de las páginas del reglamento: encabezado, contenido y
 * pie con la fuente. La piel la pone `usePielCodex`.
 */
import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

import { Encabezado } from '../shell/Encabezado.js';
import { BarraDeConsulta } from './BarraDeConsulta.js';
import { MetaCodex } from './MetaCodex.js';
import { usePielCodex } from '../../lib/piel-codex.js';
import { tx } from '../../lib/idioma.js';

interface CodexLayoutProps {
  titulo: string;
  descripcion: string;
  children: ReactNode;
  /** Segunda fila del encabezado, fija al bajar. */
  barra?: ReactNode;
}

export function CodexLayout({ titulo, descripcion, children, barra }: CodexLayoutProps) {
  usePielCodex();
  const { pathname } = useLocation();

  return (
    <div className="codex-surface">
      <MetaCodex titulo={titulo} descripcion={descripcion} />
      <Encabezado barra={barra} />

      <main>{children}</main>

      <footer
        className="codex-no-print mt-16 border-t py-8"
        style={{ borderColor: 'var(--codex-line)' }}
      >
        <div className="codex-wide text-xs codex-muted">
          <p>
            {tx('Contenido derivado de', 'Content from')}{' '}
            <a href="https://tow.whfb.app" rel="noopener noreferrer" target="_blank">
              tow.whfb.app
            </a>
            {tx('. dobleUno no está afiliado ni respaldado por Games Workshop. Warhammer: The Old World es marca registrada de Games Workshop Limited.', '. dobleUno is not affiliated with or endorsed by Games Workshop. Warhammer: The Old World is a registered trademark of Games Workshop Limited.')}
          </p>
        </div>
      </footer>
      {/^\/(reglas|libro)(\/|$)/.test(pathname) && <BarraDeConsulta />}
    </div>
  );
}

/**
 * CodexLayout — la piel del Codex, con scope por ruta.
 *
 * Pone `data-skin="codex"` en el body al montar y lo saca al desmontar. Es
 * deliberado que el atributo viva en el body y no en `:root`: el resto de la
 * app es dark forge y no se tiene que mover cuando el usuario entra al Codex y
 * vuelve a /listas. Todas las reglas de codex.css cuelgan de ese atributo.
 */
import { useEffect, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';

import { Sigil } from '../Sigil.js';
import { MetaCodex } from './MetaCodex.js';
import '../../styles/codex.css';
import { SelectorDeIdioma } from '../SelectorDeIdioma.js';
import { tx } from '../../lib/idioma.js';

interface CodexLayoutProps {
  titulo: string;
  descripcion: string;
  children: ReactNode;
}

function secciones(): Array<{ to: string; label: string }> {
  return [
    { to: '/unidades', label: tx('Unidades', 'Units') },
    { to: '/reglas', label: tx('Reglas', 'Rules') },
    { to: '/items', label: tx('Objetos', 'Items') },
    { to: '/sobre', label: tx('Sobre', 'About') },
  ];
}

export function CodexLayout({ titulo, descripcion, children }: CodexLayoutProps) {
  useEffect(() => {
    const previo = document.body.dataset.skin;
    document.body.dataset.skin = 'codex';
    return () => {
      if (previo) document.body.dataset.skin = previo;
      else delete document.body.dataset.skin;
    };
  }, []);

  return (
    <div className="codex-surface">
      <MetaCodex titulo={titulo} descripcion={descripcion} />
      <header className="codex-no-print border-b" style={{ borderColor: 'var(--codex-line)' }}>
        <div className="codex-wide flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2" aria-label={tx('Dobleuno, inicio', 'Dobleuno, home')}>
            <Sigil size="mini" />
            <span className="hidden font-serif text-lg sm:inline">Dobleuno</span>
          </Link>
          <nav className="codex-nav">
            {secciones().map((s) => (
              <NavLink
                key={s.to}
                to={s.to}
                className={({ isActive }) => (isActive ? 'codex-accent' : 'codex-muted')}
              >
                {s.label}
              </NavLink>
            ))}
            <SelectorDeIdioma className="codex-muted ml-1.5" />
          </nav>
        </div>
      </header>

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
            {tx('. Dobleuno no está afiliado ni respaldado por Games Workshop. Warhammer: The Old World es marca registrada de Games Workshop Limited.', '. Dobleuno is not affiliated with or endorsed by Games Workshop. Warhammer: The Old World is a registered trademark of Games Workshop Limited.')}
          </p>
        </div>
      </footer>
    </div>
  );
}

/**
 * Encabezado — el mismo en toda la app: escudo, oráculo y menú.
 *
 * El menú de tres líneas junta lo que antes eran dos barras de pestañas: las
 * secciones, el club y el idioma. No hay cuentas: la app es de una sola persona.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { FormattedMessage } from 'react-intl';
import { KeyRound, LayoutGrid, MapPin, WifiOff } from 'lucide-react';

import { InfoDelClub } from './InfoDelClub.js';
import { SaldoDeDeepSeek } from './SaldoDeDeepSeek.js';
import { BolaDeCristal } from '../BolaDeCristal.js';
import { SelectorDeIdioma } from '../SelectorDeIdioma.js';
import { SelectorDeTema } from '../SelectorDeTema.js';
import { MODO_LOCAL } from '../../local/modo.js';
import { Sigil } from '../Sigil.js';
import { Ventana } from '../codex/Ventana.js';
import { terminarArranque } from '../../lib/arranque.js';
import { tx } from '../../lib/idioma.js';
import { CON_CLUB, MENU } from '../../lib/modules.js';
import { useUIStore } from '../../lib/store.js';

/** `barra`: una segunda fila fija, debajo (la ruta del reglamento). */
export function Encabezado({ barra }: { barra?: ReactNode } = {}) {
  const [menu, setMenu] = useState(false);
  const [club, setClub] = useState(false);
  const online = useUIStore((s) => s.online);
  const { pathname } = useLocation();

  const inicio = useRef<HTMLAnchorElement>(null);

  // Al cambiar de pantalla el menú se cierra solo.
  useEffect(() => setMenu(false), [pathname]);

  // La primera vez que se pinta, el sello de arranque viaja hasta este logo.
  useEffect(() => terminarArranque(inicio.current?.querySelector('.sigil-mark') ?? null), []);

  return (
    <header className="codex-encabezado codex-no-print pt-safe">
      <div className="codex-wide flex items-center gap-1">
        <Link ref={inicio} to="/" className="mr-auto flex items-center gap-2" aria-label={tx('dobleUno, inicio', 'dobleUno, home')}>
          <Sigil size="mini" />
          <span className="font-serif text-lg">dobleUno</span>
        </Link>
        {!online && (
          <span className="codex-mal flex items-center gap-1.5 text-sm">
            <WifiOff size={16} />
            <FormattedMessage id="common.offline" />
          </span>
        )}
        <Link to="/oraculo" className="codex-icono" aria-label={tx('Oráculo', 'Oracle')}>
          <BolaDeCristal size={22} />
        </Link>
        <button
          type="button"
          className="codex-icono -mr-3"
          aria-haspopup="dialog"
          aria-expanded={menu}
          aria-label={tx('Abrir el menú', 'Open the menu')}
          onClick={() => setMenu(true)}
        >
          <LayoutGrid size={22} />
        </button>
      </div>
      {menu && (
        <MenuPrincipal
          onClose={() => setMenu(false)}
          onClub={() => {
            setMenu(false);
            setClub(true);
          }}
        />
      )}
      {club && <InfoDelClub onClose={() => setClub(false)} />}
      {barra}
    </header>
  );
}

function MenuPrincipal({ onClose, onClub }: { onClose: () => void; onClub: () => void }) {
  return (
    <Ventana titulo={tx('Menú', 'Menu')} onClose={onClose} lateral>
      <nav className="codex-menu" aria-label={tx('Secciones', 'Sections')}>
        {MENU.map((g) => (
          <section key={g.titulo()}>
            <h3>{g.titulo()}</h3>
            {g.secciones.map(({ route, label, icon: Icono }) => (
              <NavLink key={route} to={route} onClick={onClose}>
                <Icono size={20} />
                {label()}
              </NavLink>
            ))}
            {CON_CLUB && g === MENU[1] && (
              <button type="button" onClick={onClub}>
                <MapPin size={20} />
                {tx('Información del club', 'Club information')}
              </button>
            )}
          </section>
        ))}
        <section>
          <h3>{tx('Configuración', 'Settings')}</h3>
          <SelectorDeTema />
          <SelectorDeIdioma enMenu />
          {MODO_LOCAL && (
            <NavLink to="/ajustes" onClick={onClose}>
              <KeyRound size={20} />
              <span className="min-w-0">
                {tx('Clave de DeepSeek y respaldo', 'DeepSeek key and backup')}
                <SaldoDeDeepSeek />
              </span>
            </NavLink>
          )}
        </section>
      </nav>
    </Ventana>
  );
}

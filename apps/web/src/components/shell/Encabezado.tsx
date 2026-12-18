/**
 * Encabezado — el mismo en toda la app: escudo, oráculo y menú.
 *
 * El menú de tres líneas junta lo que antes eran dos barras de pestañas: las
 * secciones, el club, el idioma y la cuenta.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { FormattedMessage } from 'react-intl';
import { KeyRound, LayoutGrid, Lock, LogIn, LogOut, MapPin, WifiOff } from 'lucide-react';

import { InfoDelClub } from './InfoDelClub.js';
import { BolaDeCristal } from '../BolaDeCristal.js';
import { SelectorDeIdioma } from '../SelectorDeIdioma.js';
import { SelectorDeTema } from '../SelectorDeTema.js';
import { MODO_LOCAL } from '../../local/modo.js';
import { Sigil } from '../Sigil.js';
import { Ventana } from '../codex/Ventana.js';
import { authClient } from '../../lib/auth-client.js';
import { tx } from '../../lib/idioma.js';
import { CON_CLUB, MENU } from '../../lib/modules.js';
import { useUIStore } from '../../lib/store.js';

/** `barra`: una segunda fila fija, debajo (la ruta del reglamento). */
export function Encabezado({ barra }: { barra?: ReactNode } = {}) {
  const [menu, setMenu] = useState(false);
  const [club, setClub] = useState(false);
  const online = useUIStore((s) => s.online);
  const { pathname } = useLocation();

  // Al cambiar de pantalla el menú se cierra solo.
  useEffect(() => setMenu(false), [pathname]);

  return (
    <header className="codex-encabezado codex-no-print pt-safe">
      <div className="codex-wide flex items-center gap-1">
        <Link to="/" className="mr-auto flex items-center gap-2" aria-label={tx('dobleUno, inicio', 'dobleUno, home')}>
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
  const usuario = authClient.useSession().data?.user as
    | { email: string; sinIngreso?: boolean }
    | undefined;
  const navigate = useNavigate();

  async function salir(): Promise<void> {
    await authClient.signOut();
    onClose();
    navigate('/');
  }

  return (
    <Ventana titulo={tx('Menú', 'Menu')} onClose={onClose} lateral>
      <nav className="codex-menu" aria-label={tx('Secciones', 'Sections')}>
        {MENU.map((g) => (
          <section key={g.titulo()}>
            <h3>{g.titulo()}</h3>
            {g.secciones.map(({ route, label, icon: Icono, requiresAuth }) => (
              <NavLink key={route} to={requiresAuth && !usuario ? '/login' : route} onClick={onClose}>
                <Icono size={20} />
                {label()}
                {requiresAuth && !usuario && (
                  <Lock size={16} className="codex-muted ml-auto" aria-label={tx('Pide cuenta', 'Needs an account')} />
                )}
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
              {tx('Clave de DeepSeek y respaldo', 'DeepSeek key and backup')}
            </NavLink>
          )}
          {/* Entra sin contraseña: no hay sesión que cerrar. */}
          {usuario?.sinIngreso ? null : usuario ? (
            <>
              <p className="codex-muted truncate px-1 pt-2 text-sm">{usuario.email}</p>
              <button type="button" onClick={() => void salir()}>
                <LogOut size={20} />
                <FormattedMessage id="auth.logout" />
              </button>
            </>
          ) : (
            <NavLink to="/login" onClick={onClose}>
              <LogIn size={20} />
              {tx('Ingresar o crear cuenta', 'Sign in or create an account')}
            </NavLink>
          )}
        </section>
      </nav>
    </Ventana>
  );
}

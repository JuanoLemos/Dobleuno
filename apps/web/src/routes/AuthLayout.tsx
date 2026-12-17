import { Link, Outlet } from 'react-router-dom';
import { SelectorDeIdioma } from '../components/SelectorDeIdioma.js';
import { Sigil } from '../components/Sigil.js';
import { tx } from '../lib/idioma.js';
import { usePielCodex } from '../lib/piel-codex.js';

/** Marco de ingreso y registro: el mapa de fondo, el escudo y el formulario. */
export function AuthLayout() {
  usePielCodex();
  return (
    <div className="auth-bg relative flex min-h-[100dvh] flex-col items-center justify-center px-6 py-12 text-parchment-50">
      <div className="auth-overlay absolute inset-0" aria-hidden="true" />
      <SelectorDeIdioma className="absolute right-4 top-3 z-20 px-2" />
      <div className="relative z-10 w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3">
          <Link to="/" aria-label={tx('Volver al inicio', 'Back to home')}>
            <Sigil className="h-28 w-auto" />
          </Link>
          <h1 className="font-serif text-3xl">Dobleuno</h1>
          <p className="text-sm text-parchment-300">{tx('El compañero de mesa para The Old World', 'The tabletop companion for The Old World')}</p>
        </div>
        <Outlet />
      </div>
      <style>{`
        .auth-bg {
          background-image: url('/brand/hero-armybuilder-dark.png');
          background-size: cover;
          background-position: center;
          background-repeat: no-repeat;
          background-color: #100c08;
        }
        .auth-overlay {
          background: linear-gradient(
            to bottom,
            rgba(16, 12, 8, 0.55) 0%,
            rgba(16, 12, 8, 0.4) 40%,
            rgba(16, 12, 8, 0.75) 100%
          );
        }
      `}</style>
    </div>
  );
}
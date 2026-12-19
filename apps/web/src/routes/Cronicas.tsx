/**
 * Cliente: galería de crónicas — Ola 10.
 *
 * Muestra las propias y las que el club publicó, con un filtro entre las dos.
 * El detalle de cada una vive en /cronicas/:id.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FormattedMessage } from 'react-intl';
import { Images } from 'lucide-react';

import { Card } from '../components/ui/Card.js';
import { CronicaCard } from '../components/cronicas/CronicaCard.js';
import { cronicasApi } from '../lib/cronicas-api.js';
import { authClient } from '../lib/auth-client.js';
import { useUIStore } from '../lib/store.js';
import type { Cronica } from '@dobleuno/shared';
import { mensajeDeError } from '../lib/errores.js';
import { tx } from '../lib/idioma.js';
import { Espera } from '../components/ui/Espera.js';

type Filtro = 'mias' | 'club';

export function Cronicas() {
  const [cronicas, setCronicas] = useState<Cronica[]>([]);
  const [filtro, setFiltro] = useState<Filtro>('mias');
  const [loading, setLoading] = useState(true);
  const showToast = useUIStore((s) => s.showToast);
  const session = authClient.useSession();
  // Sin cuentas: si no hay usuario, todas las crónicas son propias.
  const userId = session.data?.user?.id;
  const esMia = (c: Cronica): boolean => !userId || c.userId === userId;

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const data = await cronicasApi.list();
        if (!cancelled) setCronicas(data);
      } catch (err) {
        if (!cancelled) {
          setCronicas([]);
          showToast(mensajeDeError(err), 'error');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const mias = cronicas.filter(esMia);
  const delClub = cronicas.filter((c) => !esMia(c));
  const visibles = filtro === 'mias' ? mias : delClub;

  return (
    <div className="flex flex-col gap-4 animate-fade-in">
      <header className="flex items-center gap-2">
        <Images size={22} className="text-bronze-400" />
        <h1 className="font-serif text-2xl">
          <FormattedMessage id="cronicas.title" defaultMessage="Crónicas" />
        </h1>
      </header>

      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <p className="text-parchment-300"><Espera /></p>
        </div>
      ) : (
        <>
          <div className="flex gap-4 border-b border-parchment-300/20 text-sm">
            <FiltroTab activo={filtro === 'mias'} onClick={() => setFiltro('mias')}>
              {tx('Mías', 'Mine')} ({mias.length})
            </FiltroTab>
            <FiltroTab activo={filtro === 'club'} onClick={() => setFiltro('club')}>
              {tx('Del club', 'From the club')} ({delClub.length})
            </FiltroTab>
          </div>

          {visibles.length === 0 ? (
            <Card>
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <Images size={32} className="text-parchment-300/40" />
                <p className="text-sm text-parchment-300">
                  {filtro === 'mias' ? (
                    <FormattedMessage
                      id="cronicas.empty"
                      defaultMessage="Todavía no escribiste ninguna crónica. Terminá una batalla y generala desde ahí."
                    />
                  ) : (
                    <FormattedMessage
                      id="cronicas.empty.club"
                      defaultMessage="Nadie publicó una crónica todavía."
                    />
                  )}
                </p>
                {filtro === 'mias' ? (
                  <Link to="/batalla" className="text-sm text-bronze-400 underline-offset-4 hover:underline">
                    {tx('Ver mis batallas', 'See my battles')}
                  </Link>
                ) : null}
              </div>
            </Card>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {visibles.map((c) => (
                <li key={c.id}>
                  <CronicaCard cronica={c} esMia={esMia(c)} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function FiltroTab({
  activo,
  onClick,
  children,
}: {
  activo: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`touch-target rounded-none border-b-2 px-1 pb-2 transition-colors ${
        activo
          ? 'border-bronze-400 text-bronze-400'
          : 'border-transparent text-parchment-300 hover:text-parchment-100'
      }`}
    >
      {children}
    </button>
  );
}

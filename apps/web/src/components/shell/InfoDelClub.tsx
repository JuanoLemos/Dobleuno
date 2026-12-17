/** InfoDelClub — los datos del club, y su edición para quien administra. */
import { useEffect, useState } from 'react';
import { FormattedMessage } from 'react-intl';

import { Ventana } from '../codex/Ventana.js';
import { authClient } from '../../lib/auth-client.js';
import { clubApi, type ClubInfo } from '../../lib/club-api.js';
import { mensajeDeError } from '../../lib/errores.js';
import { tx } from '../../lib/idioma.js';

export function InfoDelClub({ onClose }: { onClose: () => void }) {
  const [info, setInfo] = useState<ClubInfo | null>(null);
  const [aviso, setAviso] = useState<string | null>(tx('Cargando…', 'Loading…'));
  const [editando, setEditando] = useState(false);
  // better-auth no declara isAdmin en el tipo del usuario.
  const usuario = authClient.useSession().data?.user as { isAdmin?: boolean } | undefined;

  useEffect(() => {
    let cancelado = false;
    void clubApi
      .get()
      .then((i) => {
        if (cancelado) return;
        setInfo(i);
        setAviso(null);
      })
      .catch((err: unknown) => {
        if (!cancelado) setAviso(mensajeDeError(err));
      });
    return () => {
      cancelado = true;
    };
  }, []);

  if (info && editando) {
    return (
      <Ventana titulo={tx('Editar la información del club', 'Edit club information')} onClose={onClose}>
        <Formulario
          info={info}
          onCancel={() => setEditando(false)}
          onSaved={(i) => {
            setInfo(i);
            setEditando(false);
          }}
        />
      </Ventana>
    );
  }

  const filas: Array<[string, string | null | undefined, string?]> = info
    ? [
        [tx('Dirección', 'Address'), info.direccion],
        [tx('Horarios', 'Opening hours'), info.horarios],
        ['Email', info.contactoEmail, `mailto:${info.contactoEmail}`],
        ['WhatsApp', info.contactoWhatsapp, `https://wa.me/${info.contactoWhatsapp?.replace(/\D/g, '')}`],
        ['Discord', info.discord, info.discord ?? undefined],
        ...Object.entries(info.redes ?? {}).map(([k, v]): [string, string, string] => [k, v, v]),
      ]
    : [];

  return (
    <Ventana titulo={info?.nombre ?? tx('El club', 'The club')} onClose={onClose}>
      {aviso && <p className="codex-muted">{aviso}</p>}
      {info?.descripcion && <p className="mb-3 leading-relaxed">{info.descripcion}</p>}
      <dl className="codex-datos">
        {filas
          .filter(([, v]) => v)
          .map(([k, v, url]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd className="min-w-0 break-words">
                {url ? (
                  <a href={url} target="_blank" rel="noopener">
                    {v}
                  </a>
                ) : (
                  v
                )}
              </dd>
            </div>
          ))}
      </dl>
      {info && usuario?.isAdmin && (
        <button type="button" className="codex-boton mt-5 w-full" onClick={() => setEditando(true)}>
          <FormattedMessage id="club.edit" />
        </button>
      )}
    </Ventana>
  );
}

interface FormularioProps {
  info: ClubInfo;
  onCancel: () => void;
  onSaved: (i: ClubInfo) => void;
}

type Campo = 'nombre' | 'descripcion' | 'direccion' | 'horarios' | 'contactoEmail' | 'discord';

function Formulario({ info, onCancel, onSaved }: FormularioProps) {
  const [datos, setDatos] = useState<Record<Campo, string>>({
    nombre: info.nombre,
    descripcion: info.descripcion ?? '',
    direccion: info.direccion ?? '',
    horarios: info.horarios ?? '',
    contactoEmail: info.contactoEmail ?? '',
    discord: info.discord ?? '',
  });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const campos: Array<{ campo: Campo; label: string; max: number; type?: string }> = [
    { campo: 'nombre', label: tx('Nombre', 'Name'), max: 100 },
    { campo: 'descripcion', label: tx('Descripción', 'Description'), max: 500 },
    { campo: 'direccion', label: tx('Dirección', 'Address'), max: 200 },
    { campo: 'horarios', label: tx('Horarios', 'Opening hours'), max: 300 },
    { campo: 'contactoEmail', label: 'Email', max: 200, type: 'email' },
    { campo: 'discord', label: 'Discord', max: 200, type: 'url' },
  ];

  async function guardar(ev: React.FormEvent): Promise<void> {
    ev.preventDefault();
    setGuardando(true);
    setError(null);
    try {
      onSaved(
        await clubApi.update({
          nombre: datos.nombre,
          descripcion: datos.descripcion || null,
          direccion: datos.direccion || null,
          horarios: datos.horarios || null,
          contactoEmail: datos.contactoEmail || null,
          discord: datos.discord || null,
        }),
      );
    } catch (err) {
      setError(mensajeDeError(err));
      setGuardando(false);
    }
  }

  return (
    <form onSubmit={(ev) => void guardar(ev)}>
      <div className="codex-lista-datos !grid-cols-1">
        {campos.map((c) => (
          <label key={c.campo}>
            <span>{c.label}</span>
            <input
              type={c.type ?? 'text'}
              maxLength={c.max}
              required={c.campo === 'nombre'}
              value={datos[c.campo]}
              onChange={(ev) => setDatos((d) => ({ ...d, [c.campo]: ev.target.value }))}
            />
          </label>
        ))}
      </div>
      {error && <p className="codex-mal mt-3">{error}</p>}
      <div className="mt-5 flex gap-2">
        <button type="button" className="codex-boton flex-1" onClick={onCancel} disabled={guardando}>
          {tx('Cancelar', 'Cancel')}
        </button>
        <button type="submit" className="codex-boton flex-1" data-principal disabled={guardando}>
          {guardando ? tx('Guardando…', 'Saving…') : tx('Guardar', 'Save')}
        </button>
      </div>
    </form>
  );
}

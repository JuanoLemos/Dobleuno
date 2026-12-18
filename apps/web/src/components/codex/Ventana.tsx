/**
 * Ventana — un panel sobre la pantalla: hoja desde abajo en el celular,
 * centrada en pantallas grandes. Se cierra con la cruz, tocando afuera o Escape.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

import { tx } from '../../lib/idioma.js';

interface VentanaProps {
  titulo: string;
  onClose: () => void;
  children: ReactNode;
  /** Ocupa toda la pantalla en el celular. */
  completa?: boolean;
  /** Alto fijo, más chico que la pantalla: no salta al filtrar (el índice de títulos). */
  media?: boolean;
  /** Entra desde la derecha, de arriba a abajo: el menú. */
  lateral?: boolean;
}

/** Las abiertas, de abajo a arriba: Escape cierra sólo la última. */
const abiertas: symbol[] = [];

export function Ventana({ titulo, onClose, children, completa, media, lateral }: VentanaProps) {
  const panel = useRef<HTMLDivElement>(null);
  const cerrar = useRef(onClose);
  cerrar.current = onClose;

  useEffect(() => {
    const yo = Symbol('ventana');
    abiertas.push(yo);
    const antes = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    document.body.style.overflow = 'hidden';
    const tecla = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && abiertas.at(-1) === yo) cerrar.current();
    };
    document.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('keydown', tecla);
      abiertas.splice(abiertas.indexOf(yo), 1);
      if (abiertas.length === 0) document.body.style.overflow = '';
      antes?.focus();
    };
  }, []);

  return createPortal(
    <div
      className="codex-ventana-fondo"
      data-lateral={lateral || undefined}
      onClick={(ev) => {
        // El evento sube por el árbol de React, no por el DOM: sin esto, tocar
        // afuera de una regla también cerraría la ventana de abajo.
        ev.stopPropagation();
        if (ev.target === ev.currentTarget) onClose();
      }}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        tabIndex={-1}
        className="codex-ventana"
        data-completa={completa || undefined}
        data-media={media || undefined}
      >
        <header>
          <h2>{titulo}</h2>
          <button type="button" onClick={onClose} aria-label={tx('Cerrar', 'Close')}>
            <X size={22} />
          </button>
        </header>
        <div className="codex-ventana-cuerpo">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

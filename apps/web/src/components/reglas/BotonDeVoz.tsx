/** Micrófono del oráculo: lo que se dice aparece escrito, para revisarlo antes de preguntar. */
import { Mic, Square } from 'lucide-react';
import { Capacitor } from '@capacitor/core';

import { tx } from '../../lib/idioma.js';
import { hayDictado, useDictado, type FalloDeVoz } from '../../lib/voz.js';

function mensaje(f: FalloDeVoz): string {
  switch (f) {
    case 'sin-permiso':
      if (!Capacitor.isNativePlatform())
        return tx(
          'Sin permiso para el micrófono. Permitilo desde el candado de la barra de direcciones.',
          'No microphone permission. Allow it from the padlock in the address bar.',
        );
      return tx(
        'Sin permiso para el micrófono. Activalo en los ajustes del teléfono, en Aplicaciones → dobleUno → Permisos.',
        'No microphone permission. Turn it on in the phone settings, under Apps → dobleUno → Permissions.',
      );
    case 'no-disponible':
      return tx(
        'Este dispositivo no tiene reconocimiento de voz. En Android, instalá o activá "Google" o "Reconocimiento de voz".',
        'This device has no speech recognition. On Android, install or enable "Google" or "Speech recognition".',
      );
    case 'sin-voz':
      return tx('No se escuchó nada. Tocá el micrófono y hablá.', 'Nothing was heard. Tap the microphone and speak.');
    default:
      return tx('No se pudo usar el micrófono. Probá de nuevo.', 'The microphone could not be used. Try again.');
  }
}

export function BotonDeVoz({
  alOir,
  alEmpezar,
  desactivado,
}: {
  alOir: (texto: string) => void;
  /** Antes de abrir el micrófono: para sumar lo dicho a lo ya escrito. */
  alEmpezar?: () => void;
  desactivado?: boolean;
}) {
  const { escuchando, fallo, empezar, parar } = useDictado(alOir);
  if (!hayDictado()) return null;
  return (
    <>
      <button
        type="button"
        className={`codex-icono codex-voz${escuchando ? ' codex-voz-activa' : ''}`}
        disabled={desactivado && !escuchando}
        aria-pressed={escuchando}
        aria-label={escuchando ? tx('Dejar de escuchar', 'Stop listening') : tx('Preguntar con la voz', 'Ask by voice')}
        title={escuchando ? tx('Dejar de escuchar', 'Stop listening') : tx('Preguntar con la voz', 'Ask by voice')}
        onClick={() => {
          if (escuchando) return parar();
          alEmpezar?.();
          void empezar();
        }}
      >
        {escuchando ? <Square size={18} /> : <Mic size={20} />}
      </button>
      <span className="sr-only" aria-live="polite">
        {escuchando ? tx('Escuchando…', 'Listening…') : ''}
      </span>
      {fallo && (
        <p role="alert" className="order-first basis-full text-xs text-blood-400">
          {mensaje(fallo)}
        </p>
      )}
    </>
  );
}

/**
 * Modo local: la app sin servidor, con el reglamento y los datos adentro.
 *
 * Es el modo del .apk. En la computadora se prueba con `VITE_LOCAL=1`
 * (`npm run dev:local -w @dobleuno/web`). Fuera de él, todo sigue yendo al
 * servidor como siempre.
 */
import { Capacitor } from '@capacitor/core';

export const MODO_LOCAL: boolean =
  import.meta.env?.VITE_LOCAL === '1' || Capacitor.isNativePlatform();

/** El único usuario del teléfono. Las filas lo llevan para tener la forma del servidor. */
export const USUARIO_LOCAL = { id: 'local', name: 'Yo', email: '' } as const;

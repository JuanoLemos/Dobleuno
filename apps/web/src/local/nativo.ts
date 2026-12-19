/**
 * Lo propio del teléfono: el botón atrás de Android vuelve una pantalla y, en
 * la primera, cierra la app (sin esto, cierra la app desde cualquier pantalla).
 *
 * La pantalla de arranque nativa queda hasta que corre esto: para entonces
 * index.html ya pintó el mismo sello en el mismo lugar, y el relevo no se nota.
 */
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';

import { cuidarPreferencias } from './preferencias.js';

export function prepararNativo(): void {
  if (!Capacitor.isNativePlatform()) return;
  void SplashScreen.hide({ fadeOutDuration: 0 });
  void cuidarPreferencias();
  void App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) window.history.back();
    else void App.exitApp();
  });
}

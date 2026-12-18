/**
 * Lo propio del teléfono: el botón atrás de Android vuelve una pantalla y, en
 * la primera, cierra la app (sin esto, cierra la app desde cualquier pantalla).
 */
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

export function prepararNativo(): void {
  if (!Capacitor.isNativePlatform()) return;
  void App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) window.history.back();
    else void App.exitApp();
  });
}

/**
 * Lo propio del teléfono: el botón atrás de Android vuelve una pantalla y, en
 * la primera, cierra la app (sin esto, cierra la app desde cualquier pantalla).
 */
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

import { cuidarPreferencias } from './preferencias.js';

export function prepararNativo(): void {
  if (!Capacitor.isNativePlatform()) return;
  void cuidarPreferencias();
  void App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) window.history.back();
    else void App.exitApp();
  });
}

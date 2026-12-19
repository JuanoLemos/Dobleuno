/**
 * La app instalada (.apk). Arma con `npm run build:apk -w @dobleuno/web`, que
 * compila en modo local (sin servidor) y copia todo al proyecto android/.
 * Guía: doc/guias/APK.md.
 */
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.dobleuno',
  appName: 'dobleUno',
  webDir: 'dist',
  backgroundColor: '#e4e2d5',
  plugins: {
    // La pantalla nativa no se va sola: la saca prepararNativo() (src/local/nativo.ts)
    // cuando index.html ya dibujó el sello de arranque.
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: '#e4e2d5',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
  },
  android: {
    // Nada de tráfico sin cifrar: lo único que sale es DeepSeek, por HTTPS.
    allowMixedContent: false,
  },
};

export default config;

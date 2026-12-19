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
  backgroundColor: '#151e22',
  android: {
    // Nada de tráfico sin cifrar: lo único que sale es DeepSeek, por HTTPS.
    allowMixedContent: false,
  },
};

export default config;

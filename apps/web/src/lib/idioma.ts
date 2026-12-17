/**
 * El idioma de la app: español rioplatense o inglés.
 *
 * Es una elección de quien usa la app, guardada en el dispositivo, y manda
 * sobre todo: la interfaz, el contenido del Codex, el oráculo y las crónicas.
 *
 * ── Por qué `tx()` y no un hook ──────────────────────────────────────────
 *
 * Hay textos en componentes, en librerías (errores, validación de listas) y en
 * avisos que se arman dentro de un `catch`, donde un hook no se puede usar. Los
 * dos idiomas van juntos en el lugar donde se usan, así que no puede faltar uno
 * sin que TypeScript se queje.
 *
 * El precio es que `tx()` no se entera solo de un cambio: `ProveedorDeIdioma`
 * vuelve a montar el árbol cuando cambia la elección. Por lo mismo, no hay que
 * llamarlo al cargar un módulo sino al renderizar.
 */
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

import { env } from './env.js';
import type { Locale } from './i18n.js';

/** Cómo lo nombra la API: `?lang=es`. */
export type Lang = 'es' | 'en';

interface EstadoDeIdioma {
  locale: Locale;
  elegir: (locale: Locale) => void;
}

export const useIdioma = create<EstadoDeIdioma>()(
  persist(
    (set) => ({
      locale: env.VITE_DEFAULT_LOCALE,
      elegir: (locale) => set({ locale }),
    }),
    {
      name: 'dobleuno-idioma',
      storage: createJSONStorage(() => localStorage),
      partialize: ({ locale }) => ({ locale }),
      // Lo guardado puede ser de otra versión o estar tocado a mano.
      merge: (guardado, actual) => {
        const locale = (guardado as Partial<EstadoDeIdioma> | undefined)?.locale;
        return locale === 'es-AR' || locale === 'en' ? { ...actual, locale } : actual;
      },
    },
  ),
);

/** El locale actual, para fechas y números: `toLocaleString(localeActual())`. */
export function localeActual(): Locale {
  return useIdioma.getState().locale;
}

export function lang(): Lang {
  return localeActual() === 'en' ? 'en' : 'es';
}

/** El texto que corresponde al idioma elegido. */
export function tx<T>(es: T, en: T): T {
  return lang() === 'es' ? es : en;
}

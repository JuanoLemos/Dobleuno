/**
 * SelectorDeIdioma — español o inglés, en la barra de arriba de cada pantalla.
 *
 * Un `<select>` nativo: en el celular abre la lista del sistema, y cerrado
 * ocupa lo que dos letras. Las opciones van cada una en su idioma, para que
 * quien cayó en el que no entiende pueda volver.
 */
import { Languages } from 'lucide-react';

import { cn } from '../lib/cn.js';
import { lang, tx, useIdioma } from '../lib/idioma.js';
import type { Locale } from '../lib/i18n.js';

const IDIOMAS: Array<{ locale: Locale; nombre: string }> = [
  { locale: 'es-AR', nombre: 'Español' },
  { locale: 'en', nombre: 'English' },
];

export function SelectorDeIdioma({ className }: { className?: string }) {
  const { locale, elegir } = useIdioma();

  return (
    <label
      className={cn(
        'relative inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1 text-xs',
        'focus-within:outline focus-within:outline-2 focus-within:outline-offset-2',
        className,
      )}
    >
      <Languages size={16} aria-hidden="true" />
      <span aria-hidden="true">{lang().toUpperCase()}</span>
      <select
        aria-label={tx('Idioma', 'Language')}
        value={locale}
        onChange={(e) => elegir(e.target.value as Locale)}
        className="absolute inset-0 h-full w-full cursor-pointer text-base opacity-0"
      >
        {IDIOMAS.map((i) => (
          <option key={i.locale} value={i.locale} className="bg-white text-black">
            {i.nombre}
          </option>
        ))}
      </select>
    </label>
  );
}

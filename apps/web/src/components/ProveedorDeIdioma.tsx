/**
 * ProveedorDeIdioma — aplica el idioma elegido a todo lo que cuelga de él.
 *
 * La `key` vuelve a montar el árbol al cambiar de idioma: así se rearman los
 * textos de `tx()` y se vuelve a pedir el contenido, que el server devuelve
 * buscado y ordenado según el idioma. El router va por afuera, para que el
 * cambio no mueva a nadie de la pantalla en la que está.
 */
import { Fragment, useEffect, type ReactNode } from 'react';
import { IntlProvider } from 'react-intl';

import { locales } from '../lib/i18n.js';
import { useIdioma } from '../lib/idioma.js';

export function ProveedorDeIdioma({ children }: { children: ReactNode }) {
  const locale = useIdioma((s) => s.locale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <IntlProvider locale={locale} messages={locales[locale]} defaultLocale="es-AR">
      <Fragment key={locale}>{children}</Fragment>
    </IntlProvider>
  );
}

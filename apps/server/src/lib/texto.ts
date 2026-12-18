/** Normalización de texto e idioma. La lógica vive en @dobleuno/shared/texto. */
import { z } from 'zod';

export { sinAcentos } from '@dobleuno/shared/texto';

/** Idioma en el que la app pide el contenido. La app arranca en español. */
export const IdiomaSchema = z.enum(['es', 'en']).default('es');
export type Idioma = z.infer<typeof IdiomaSchema>;

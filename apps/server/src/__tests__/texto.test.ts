import { describe, expect, it } from 'vitest';

import { IdiomaSchema, sinAcentos } from '../lib/texto.js';

describe('texto', () => {
  it('encuentra lo mismo con o sin acentos', () => {
    expect(sinAcentos('Mágico Ñandú')).toBe(sinAcentos('magico nandu'));
  });

  it('sin idioma pedido contesta en español', () => {
    expect(IdiomaSchema.parse(undefined)).toBe('es');
    expect(IdiomaSchema.safeParse('fr').success).toBe(false);
  });
});

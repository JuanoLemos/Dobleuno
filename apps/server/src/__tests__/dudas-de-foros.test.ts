/** Cada duda de foro tiene origen y respuesta, y apunta a una regla. */
import { describe, expect, it } from 'vitest';

import { DUDAS_DE_FOROS } from '../dudas-de-foros.js';

describe('Dudas de foros', () => {
  it('tienen enlace de origen, regla y respuesta, sin repetirse', () => {
    for (const d of DUDAS_DE_FOROS) {
      expect(d.origen).toMatch(/^https:\/\//);
      expect(d.esperado).toMatch(/^chunk-rule-[a-z0-9-]+$/);
      expect(d.respuesta.length).toBeGreaterThan(5);
    }
    expect(new Set(DUDAS_DE_FOROS.map((d) => d.pregunta)).size).toBe(DUDAS_DE_FOROS.length);
  });
});

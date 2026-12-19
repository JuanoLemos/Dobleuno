/** El análisis que el oráculo escribe antes de contestar no le llega al jugador. */
import { describe, expect, it } from 'vitest';

import { buildUserPrompt, separarAnalisis } from '@dobleuno/shared/oraculo';

describe('separarAnalisis', () => {
  it('saca el análisis y deja la respuesta', () => {
    const r = separarAnalisis('<analisis>\nNivel 1: alcance 18". Está a 20".\n</analisis>\n\nNo: no llega [cita:1].');
    expect(r.analisis).toBe('Nivel 1: alcance 18". Está a 20".');
    expect(r.respuesta).toBe('No: no llega [cita:1].');
  });

  it('sin análisis, devuelve la respuesta tal cual', () => {
    expect(separarAnalisis('Sí [cita:2].')).toEqual({ analisis: '', respuesta: 'Sí [cita:2].' });
  });

  it('con la etiqueta sin cerrar, no pierde el texto: sólo saca la etiqueta', () => {
    const r = separarAnalisis('<analisis>Pienso. No llega [cita:1].');
    expect(r.analisis).toBe('');
    expect(r.respuesta).toBe('Pienso. No llega [cita:1].');
  });

  it('no distingue mayúsculas en la etiqueta', () => {
    expect(separarAnalisis('<Analisis>x</ANALISIS>Sí.').respuesta).toBe('Sí.');
  });
});

describe('buildUserPrompt', () => {
  it('pide el análisis previo antes de la respuesta', () => {
    const p = buildUserPrompt('¿Llego?', [], 'es');
    expect(p).toContain('<analisis>');
    expect(p).toContain('El jugador no ve el análisis');
  });
});

/** El micrófono del oráculo, con un reconocedor de voz de mentira. */
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BotonDeVoz } from '../components/reglas/BotonDeVoz.js';

class Falso {
  static ultimo: Falso;
  lang = '';
  interimResults = false;
  continuous = false;
  onresult: ((e: { results: Array<Array<{ transcript: string }>> }) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  start = vi.fn();
  stop = vi.fn(() => this.onend?.());
  constructor() {
    Falso.ultimo = this;
  }
}

afterEach(() => {
  delete (window as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
});

describe('BotonDeVoz', () => {
  it('sin reconocimiento de voz no aparece', () => {
    render(<BotonDeVoz alOir={() => undefined} />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('pasa lo dicho a texto y se detiene', () => {
    (window as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition = Falso;
    const alOir = vi.fn();
    const alEmpezar = vi.fn();
    render(<BotonDeVoz alOir={alOir} alEmpezar={alEmpezar} />);
    fireEvent.click(screen.getByRole('button', { name: /voz|voice/i }));
    expect(alEmpezar).toHaveBeenCalled();
    expect(Falso.ultimo.start).toHaveBeenCalled();
    act(() => Falso.ultimo.onresult?.({ results: [[{ transcript: 'qué es ' }], [{ transcript: 'miedo' }]] }));
    expect(alOir).toHaveBeenLastCalledWith('qué es miedo');
    fireEvent.click(screen.getByRole('button', { name: /escuchar|listening/i }));
    expect(Falso.ultimo.stop).toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('avisa si se niega el micrófono', () => {
    (window as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition = Falso;
    render(<BotonDeVoz alOir={() => undefined} />);
    fireEvent.click(screen.getByRole('button'));
    act(() => {
      Falso.ultimo.onerror?.({ error: 'not-allowed' });
      Falso.ultimo.onend?.();
    });
    expect(screen.getByRole('alert').textContent).toMatch(/permiso|permission/i);
  });
});

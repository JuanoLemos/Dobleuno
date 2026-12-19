/** La transición de carga: cuándo se va el sello y cómo. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CORTA_MS, INTRO_MS, VIAJE_MS, reiniciarArranque, terminarArranque } from '../lib/arranque.js';

function ponerCapa(): HTMLElement {
  const capa = document.createElement('div');
  capa.id = 'arranque';
  capa.innerHTML = '<svg></svg>';
  document.body.append(capa);
  return capa;
}

describe('arranque', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    reiniciarArranque();
  });
  afterEach(() => {
    vi.useRealTimers();
    document.getElementById('arranque')?.remove();
  });

  it('sin capa no hace nada', () => {
    expect(() => terminarArranque(null, 0)).not.toThrow();
  });

  it('si la carga fue corta, se saltea la intro', () => {
    const capa = ponerCapa();
    terminarArranque(null, CORTA_MS - 100);
    expect(capa.classList.contains('sin-intro')).toBe(true);
    vi.advanceTimersByTime(0);
    expect(capa.classList.contains('fundido')).toBe(true);
    vi.advanceTimersByTime(300);
    expect(document.getElementById('arranque')).toBeNull();
  });

  it('si la intro no terminó, la espera antes de irse', () => {
    const capa = ponerCapa();
    terminarArranque(null, 700);
    vi.advanceTimersByTime(INTRO_MS - 700 - 1);
    expect(capa.classList.contains('fundido')).toBe(false);
    vi.advanceTimersByTime(1);
    expect(capa.classList.contains('fundido')).toBe(true);
  });

  it('viaja hasta el logo y después lo vuelve a mostrar', () => {
    const capa = ponerCapa();
    const svg = capa.querySelector('svg') as SVGSVGElement & { animate: unknown };
    svg.animate = vi.fn();
    const logo = document.createElement('span');
    document.body.append(logo);
    terminarArranque(logo, INTRO_MS + 200);
    vi.advanceTimersByTime(0);
    expect(svg.animate).toHaveBeenCalledOnce();
    expect(logo.style.visibility).toBe('hidden');
    expect(capa.classList.contains('saliendo')).toBe(true);
    vi.advanceTimersByTime(VIAJE_MS);
    expect(logo.style.visibility).toBe('');
    expect(document.getElementById('arranque')).toBeNull();
    logo.remove();
  });

  it('sólo cuenta la primera llamada', () => {
    ponerCapa();
    const logo = document.createElement('span');
    terminarArranque(null, INTRO_MS + 1);
    terminarArranque(logo, INTRO_MS + 2);
    vi.advanceTimersByTime(0);
    expect(logo.style.visibility).toBe('');
  });
});

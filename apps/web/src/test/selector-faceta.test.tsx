import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { SelectorFaceta } from '../components/codex/SelectorFaceta.js';
import { titulo, tituloDeLista } from '../lib/codex-titulos.js';

const facetas = [{ valor: 'the-combat-phase', count: 86 }];

describe('SelectorFaceta', () => {
  it('muestra el conteo y avisa el valor elegido', () => {
    const onChange = vi.fn();
    render(
      <SelectorFaceta
        label="Sección"
        todos="Todas"
        facetas={facetas}
        value=""
        onChange={onChange}
        formato={titulo}
      />,
    );
    expect(screen.getByRole('option', { name: 'The Combat Phase (86)' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Sección'), { target: { value: 'the-combat-phase' } });
    expect(onChange).toHaveBeenCalledWith('the-combat-phase');
  });

  it('con un filtro en la URL y sin facetas cargadas, muestra el filtro y no "Todas"', () => {
    render(
      <SelectorFaceta
        label="Sección"
        todos="Todas"
        facetas={[]}
        value="magic"
        onChange={vi.fn()}
        formato={titulo}
      />,
    );
    expect(screen.getByLabelText('Sección')).toHaveDisplayValue('Magic');
  });
});

describe('tituloDeLista', () => {
  it('saca el sufijo que se repite en todas las listas', () => {
    expect(tituloDeLista('empire-of-man-magic-items-type')).toBe('Empire of Man');
    expect(tituloDeLista('forest-spites-type')).toBe('Forest Spites');
  });
});

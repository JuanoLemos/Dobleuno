import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Citation } from '@dobleuno/shared';

import { CitationList } from '../components/reglas/CitationList.js';

const citas: Citation[] = [
  { ref: 'unit-greatswords', title: 'Espaderos', text: 'Perfil', source: 'unit' },
  { ref: 'faq-a', title: '¿Vale para hechizos?', text: 'No.', source: 'faq' },
];

describe('CitationList', () => {
  it('no muestra nada cuando no hay citas', () => {
    const { container } = render(<CitationList citations={[]} onCita={vi.fn()} />);
    expect(container.firstChild).toBeNull();
  });

  it('numera cada cita y dice de dónde sale', () => {
    render(<CitationList citations={citas} onCita={vi.fn()} />);
    expect(screen.getByText('[1]')).toBeTruthy();
    expect(screen.getByText('Unidad')).toBeTruthy();
    expect(screen.getByText('Aclaración oficial')).toBeTruthy();
  });

  it('al tocar una avisa cuál', () => {
    const onCita = vi.fn();
    render(<CitationList citations={citas} onCita={onCita} />);
    fireEvent.click(screen.getByRole('button', { name: /hechizos/ }));
    expect(onCita).toHaveBeenCalledWith(1);
  });
});

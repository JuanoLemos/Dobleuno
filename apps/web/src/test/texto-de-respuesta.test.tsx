import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Citation } from '@dobleuno/shared';
import { TextoDeRespuesta } from '../components/reglas/TextoDeRespuesta.js';

const cita = (n: number): Citation => ({ n, ref: `rule-${n}`, title: `R${n}`, text: '', source: 'rule' });

describe('TextoDeRespuesta', () => {
  it('muestra el formato en vez de los asteriscos', () => {
    const { container } = render(<TextoDeRespuesta texto={'**No.** Es *otra* cosa.'} citas={[]} onCita={vi.fn()} />);
    expect(container.textContent).toBe('No. Es otra cosa.');
    expect(container.querySelector('strong')?.textContent).toBe('No.');
    expect(container.querySelector('em')?.textContent).toBe('otra');
  });

  it('numera las citas como la lista de abajo', () => {
    const onCita = vi.fn();
    const { container } = render(
      <TextoDeRespuesta
        texto="Marcha [cita:5] y giro [cita:2]. *Fuente: Marcha [cita:5]*"
        citas={[cita(5), cita(2)]}
        onCita={onCita}
      />,
    );
    expect(container.textContent).toBe('Marcha[1] y giro[2]. Fuente: Marcha[1]');
    fireEvent.click(screen.getByRole('button', { name: 'Ver la cita 2: R2' }));
    expect(onCita).toHaveBeenCalledWith(1);
  });

  it('saca una cita que no está en la lista', () => {
    const { container } = render(<TextoDeRespuesta texto="Algo [cita:9]." citas={[cita(1)]} onCita={vi.fn()} />);
    expect(container.textContent).toBe('Algo.');
  });
});

import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import type { Citation } from '@dobleuno/shared';
import { TextoDeRespuesta } from '../components/reglas/TextoDeRespuesta.js';

const cita = (n: number): Citation => ({ n, ref: `rule-${n}`, title: `R${n}`, text: '', source: 'rule' });

describe('TextoDeRespuesta', () => {
  it('muestra el formato en vez de los asteriscos', () => {
    const { container } = render(<TextoDeRespuesta texto={'**No.** Es *otra* cosa.'} citas={[]} />);
    expect(container.textContent).toBe('No. Es otra cosa.');
    expect(container.querySelector('strong')?.textContent).toBe('No.');
    expect(container.querySelector('em')?.textContent).toBe('otra');
  });

  it('numera las citas como la lista de abajo', () => {
    const { container } = render(
      <TextoDeRespuesta texto="Marcha [cita:5] y giro [cita:2]. *Fuente: Marcha [cita:5]*" citas={[cita(5), cita(2)]} />,
    );
    expect(container.textContent).toBe('Marcha [1] y giro [2]. Fuente: Marcha [1]');
  });

  it('saca una cita que no está en la lista', () => {
    const { container } = render(<TextoDeRespuesta texto="Algo [cita:9]." citas={[cita(1)]} />);
    expect(container.textContent).toBe('Algo.');
  });
});

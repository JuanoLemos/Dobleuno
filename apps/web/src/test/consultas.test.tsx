/** Las consultas guardadas y las repreguntas al oráculo. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import { OraclePanel } from '../components/reglas/OraclePanel.js';
import { askApi, type AskResponse } from '../lib/ask-api.js';
import { MAX_CONSULTAS, useConsultas } from '../lib/consultas.js';

const respuesta = (answer: string): AskResponse => ({
  answer,
  citations: [{ n: 1, ref: 'rule-fear', title: 'Miedo', text: 'Texto de Miedo.', source: 'rule' }],
  chunksUsed: 1,
  provider: 'deterministic',
  fallback: 'seleccion',
});

function preguntar(texto: string): void {
  fireEvent.change(screen.getByRole('textbox'), { target: { value: texto } });
  fireEvent.click(screen.getByRole('button', { name: /Preguntar/ }));
}

beforeEach(() => {
  useConsultas.setState({ consultas: [], abierta: null });
});

describe('Consultas al oráculo', () => {
  it('la repregunta lleva lo anterior, y se puede empezar otra', async () => {
    const question = vi.spyOn(askApi, 'question').mockResolvedValueOnce(respuesta('Huye [cita:1].'));
    render(<OraclePanel />);
    preguntar('¿Mi general huye?');
    await screen.findByText(/^Huye/);

    question.mockResolvedValueOnce(respuesta('Entonces no.'));
    preguntar('¿Y si va montado?');
    await screen.findByText('Entonces no.');
    expect(question).toHaveBeenLastCalledWith(
      expect.objectContaining({
        question: '¿Y si va montado?',
        history: [{ question: '¿Mi general huye?', answer: 'Huye [cita:1].', refs: ['rule-fear'] }],
      }),
    );
    expect(useConsultas.getState().consultas).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'Empezar otra consulta' }));
    await waitFor(() => expect(screen.queryByText('Entonces no.')).toBeNull());
    expect(screen.getByText(/Consultas anteriores/)).toBeTruthy();
    expect(localStorage.getItem('dobleuno-consultas')).toContain('¿Mi general huye?');
  });

  it('una respuesta que llega tarde no cambia la consulta que se está viendo', () => {
    const { agregar, abrir } = useConsultas.getState();
    agregar(null, 'primera', respuesta('a'));
    const id = useConsultas.getState().abierta;
    abrir(null);
    agregar(id, 'sigue', respuesta('b'));
    expect(useConsultas.getState().abierta).toBeNull();
    expect(useConsultas.getState().consultas[0]?.turnos).toHaveLength(2);
  });

  it('guarda un máximo y descarta las más viejas', () => {
    let reloj = 1;
    vi.spyOn(Date, 'now').mockImplementation(() => reloj++);
    for (let i = 0; i <= MAX_CONSULTAS; i++) {
      useConsultas.getState().abrir(null);
      useConsultas.getState().agregar(null, `p${i}`, respuesta('x'));
    }
    const { consultas } = useConsultas.getState();
    expect(consultas).toHaveLength(MAX_CONSULTAS);
    expect(consultas[0]?.turnos[0]?.question).toBe(`p${MAX_CONSULTAS}`);
  });
});

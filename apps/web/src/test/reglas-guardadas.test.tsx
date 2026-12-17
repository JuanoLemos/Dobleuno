/** Favoritas y reglas elegidas para el oráculo. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MAX_REGLAS_CONSULTA } from '@dobleuno/shared';

import { AccionesDeRegla } from '../components/codex/AccionesDeRegla.js';
import { AskBox } from '../components/reglas/AskBox.js';
import { askApi } from '../lib/ask-api.js';
import { useReglasGuardadas } from '../lib/reglas-guardadas.js';

const regla = (slug: string) => ({ slug, name: slug, nameEs: `${slug} es` });

beforeEach(() => {
  useReglasGuardadas.setState({ favoritas: [], consulta: [] });
});

describe('Reglas guardadas', () => {
  it('la estrella guarda y saca, y queda en el dispositivo', () => {
    render(<AccionesDeRegla regla={regla('fear')} />);
    const estrella = screen.getByRole('button', { name: 'Favorita: fear es' });
    fireEvent.click(estrella);
    expect(estrella.getAttribute('aria-pressed')).toBe('true');
    expect(localStorage.getItem('dobleuno-reglas')).toContain('fear');
    fireEvent.click(estrella);
    expect(useReglasGuardadas.getState().favoritas).toEqual([]);
  });

  it('no deja elegir más reglas que las que acepta el oráculo', () => {
    const { alternarConsulta } = useReglasGuardadas.getState();
    for (let i = 0; i <= MAX_REGLAS_CONSULTA; i++) alternarConsulta(regla(`r${i}`));
    expect(useReglasGuardadas.getState().consulta).toHaveLength(MAX_REGLAS_CONSULTA);
  });

  it('el pedido lleva las reglas elegidas', async () => {
    const question = vi.spyOn(askApi, 'question').mockResolvedValue({
      answer: 'ok', citations: [], chunksUsed: 2, provider: 'deterministic', fallback: 'elegidas',
    });
    useReglasGuardadas.setState({ consulta: [regla('fear'), regla('terror')] });
    render(<AskBox />);
    fireEvent.click(screen.getByRole('button', { name: '¿Cómo se combinan?' }));
    fireEvent.click(screen.getByRole('button', { name: /Preguntar/ }));
    await waitFor(() =>
      expect(question).toHaveBeenCalledWith(
        expect.objectContaining({ question: '¿Cómo se combinan?', rules: ['fear', 'terror'] }),
      ),
    );
  });
});

/** El botón de tres líneas del reglamento: lista los títulos, filtra y lleva al elegido. */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { IndiceDeTitulos, type GrupoDeTitulos } from '../components/codex/IndiceDeTitulos.js';

const generales = Array.from({ length: 25 }, (_, i) => ({ id: `regla-${i}`, nombre: `Regla ${i}` }));
const grupos: GrupoDeTitulos[] = [
  { id: 'todos', titulos: [{ id: 'golpe-letal', nombre: 'Golpe Letal' }, ...generales] },
  { id: 'elfos', nombre: 'Elfos Oscuros', titulos: [{ id: 'odio-eterno', nombre: 'Odio Eterno' }] },
];

describe('IndiceDeTitulos', () => {
  it('abre la lista, filtra sin acentos y avisa el elegido', async () => {
    const onElegir = vi.fn();
    render(<IndiceDeTitulos titulo="Reglas especiales" grupos={grupos} onElegir={onElegir} />);

    await userEvent.click(screen.getByRole('button', { name: 'Ir a un título' }));
    expect(screen.getByRole('dialog', { name: 'Reglas especiales' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Golpe Letal' })).toBeTruthy();

    await userEvent.type(screen.getByRole('searchbox'), 'ÓDIO');
    expect(screen.queryByRole('button', { name: 'Golpe Letal' })).toBeNull();
    // El grupo del ejército, plegado de entrada, se abre al filtrar.
    await userEvent.click(screen.getByRole('button', { name: 'Odio Eterno' }));

    expect(onElegir).toHaveBeenCalledWith('odio-eterno');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('sin títulos no muestra el botón', () => {
    render(<IndiceDeTitulos titulo="Vacío" grupos={[]} onElegir={() => undefined} />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});

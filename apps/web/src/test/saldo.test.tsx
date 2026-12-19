/** El saldo de DeepSeek en el menú. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

const leerSaldo = vi.fn();
vi.mock('../local/deepseek.js', async (original) => ({
  ...(await original<object>()),
  leerSaldo: () => leerSaldo() as unknown,
}));

const { ErrorDeDeepSeek } = await import('../local/deepseek.js');
const { SaldoDeDeepSeek, olvidarSaldo } = await import('../components/shell/SaldoDeDeepSeek.js');

describe('SaldoDeDeepSeek', () => {
  beforeEach(() => {
    olvidarSaldo();
    leerSaldo.mockReset();
  });

  it('muestra el saldo', async () => {
    leerSaldo.mockResolvedValue({ disponible: true, total: 3.78, moneda: 'USD' });
    render(<SaldoDeDeepSeek />);
    const t = await screen.findByText(/Saldo: .*3,78/);
    expect(t.dataset.saldoBajo).toBeUndefined();
  });

  it('avisa cuando queda poco', async () => {
    leerSaldo.mockResolvedValue({ disponible: true, total: 0.2, moneda: 'USD' });
    render(<SaldoDeDeepSeek />);
    expect(await screen.findByText(/queda poco/)).toBeTruthy();
  });

  it('sin clave, lo dice', async () => {
    leerSaldo.mockResolvedValue(null);
    render(<SaldoDeDeepSeek />);
    expect(await screen.findByText('Sin clave cargada')).toBeTruthy();
  });

  it('con la clave rechazada, lo dice y no lo guarda', async () => {
    leerSaldo.mockRejectedValue(new ErrorDeDeepSeek(401, 'bad key'));
    render(<SaldoDeDeepSeek />);
    expect(await screen.findByText(/clave rechazada/)).toBeTruthy();
  });

  it('lo guarda un minuto: abrir el menú otra vez no vuelve a preguntar', async () => {
    leerSaldo.mockResolvedValue({ disponible: true, total: 3.78, moneda: 'USD' });
    const { unmount } = render(<SaldoDeDeepSeek />);
    await screen.findByText(/3,78/);
    unmount();
    render(<SaldoDeDeepSeek />);
    expect(screen.getByText(/3,78/)).toBeTruthy();
    expect(leerSaldo).toHaveBeenCalledTimes(1);
  });
});

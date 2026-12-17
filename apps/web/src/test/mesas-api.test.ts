import { afterEach, describe, expect, it, vi } from 'vitest';

import { mesasApi, sesionesApi } from '../lib/mesas-api.js';
import { reservasApi } from '../lib/reservas-api.js';

/**
 * Sin el prefijo `/api`, el servidor de desarrollo contesta la página de la app
 * con un 200: no falla la consulta, falla la pantalla, que queda en blanco.
 */
describe('direcciones de mesas y reservas', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('todas cuelgan de /api', async () => {
    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ count: 0, mesas: [], sesiones: [], reservas: [] }), {
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const sesion = { mesaId: 'm', fecha: '2026-12-20T17:00:00-03:00', formato: '2000' } as const;
    await mesasApi.list();
    await mesasApi.create({ nombre: 'Mesa 1', capacidad: 2 });
    await mesasApi.update('m', { activa: false });
    await mesasApi.remove('m');
    await sesionesApi.list();
    await sesionesApi.get('s');
    await sesionesApi.create(sesion);
    await sesionesApi.update('s', sesion);
    await sesionesApi.remove('s');
    await reservasApi.list('s');
    await reservasApi.create('s');
    await reservasApi.cancel('s', 'r');
    await reservasApi.misReservas();

    const rutas = fetchMock.mock.calls.map(([url]) => new URL(String(url)).pathname);
    expect(rutas).toHaveLength(13);
    expect(rutas.filter((r) => !/^\/api\/(mesas|sesiones|mis-reservas)/.test(r))).toEqual([]);
  });
});

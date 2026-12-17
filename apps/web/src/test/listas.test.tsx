import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { ProveedorDeIdioma } from '../components/ProveedorDeIdioma.js';
import { ListaEdit } from '../routes/ListaEdit.js';
import * as apiReal from '../lib/api.js';
import { useIdioma } from '../lib/idioma.js';

vi.mock('../lib/api.js', async (original) => ({
  ...(await original<typeof apiReal>()),
  api: vi.fn(),
}));

const GUARDADA = {
  id: 'abc',
  userId: 'u',
  name: 'Mi lista',
  faction: 'empire',
  totalPoints: 80,
  units: [
    { id: 'x1', ref: 'u-kn', name: 'Caballeros del Imperio', category: 'core', points: 80, models: 4, options: [], magicItems: [] },
  ],
};
const CATALOGO = {
  units: [
    {
      id: 'u-kn',
      name: 'Empire Knights',
      es: { name: 'Caballeros del Imperio' },
      unitCategory: 'Cavalry',
      profile: [],
      unitSize: '4+',
      specialRules: '',
      cost: 20,
    },
  ],
};

function abrir(ruta: string) {
  render(
    <ProveedorDeIdioma>
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/listas" element={<p>todas</p>} />
        <Route path="/listas/nueva" element={<ListaEdit />} />
        <Route path="/listas/:id" element={<ListaEdit />} />
      </Routes>
    </MemoryRouter>
    </ProveedorDeIdioma>,
  );
}

describe('editar una lista', () => {
  const pedido = vi.mocked(apiReal.api);

  beforeEach(() => {
    useIdioma.setState({ locale: 'es-AR' });
    pedido.mockReset();
    pedido.mockImplementation((ruta, opciones) => {
      if (opciones?.method === 'POST') {
        return Promise.resolve({ list: { id: 'abc' }, validation: { valid: true, errors: [] } });
      }
      if (ruta === '/api/units') return Promise.resolve(CATALOGO);
      if (ruta === '/api/lists/abc') return Promise.resolve({ id: 'abc', data: GUARDADA });
      return Promise.reject(new Error('no está'));
    });
  });

  it('abre la lista guardada, con las unidades en el idioma elegido', async () => {
    useIdioma.setState({ locale: 'en' });
    abrir('/listas/abc');
    expect(await screen.findByText('Empire Knights')).toBeInTheDocument();
  });

  it('crea sin mandar un id, para que cada lista nueva tenga el suyo', async () => {
    abrir('/listas/nueva');
    fireEvent.change(screen.getByDisplayValue('Nueva lista'), { target: { value: 'Mi lista' } });
    fireEvent.click(screen.getByRole('button', { name: /Guardar/ }));
    expect(await screen.findByText('Caballeros del Imperio')).toBeInTheDocument();
    const creacion = pedido.mock.calls.find(([, o]) => o?.method === 'POST');
    expect(creacion?.[1]?.body).not.toHaveProperty('id');
  });

  it('si no carga, vuelve a las listas en vez de mostrar una vacía', async () => {
    abrir('/listas/perdida');
    await waitFor(() => expect(screen.getByText('todas')).toBeInTheDocument());
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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
const unidad = (slug: string, name: string, es: string, unitSize: string) => ({
  id: `u-${slug}`,
  slug,
  name,
  es: {
    name: es,
    nameSingular: es,
    profileNames: [],
    rules: {},
    equipment: '',
    options: 'La unidad puede:\n  Escudos (+1 punto por miniatura)',
    baseSize: '',
    unitSize,
    costOverride: '',
  },
  associations: ['empire-of-man'],
  unitCategory: 'Cavalry',
  troopTypes: ['Heavy Cavalry'],
  profile: [],
  unitSize,
  specialRules: 'Swiftstride',
  rules: [{ nombre: 'Swiftstride', slug: 'swiftstride' }],
  equipment: '',
  options: 'Any unit may:\n  Shields (+1 point per model)',
  cost: 20,
  costOverride: '',
  armourValue: '',
  baseSize: '',
});
const EJERCITO = {
  army: 'empire-of-man',
  list: {
    slug: 'empire-of-man-army-list',
    nombre: 'X',
    ejercito: 'empire-of-man',
    categorias: [
      { id: 'core', limite: 'min', porcentaje: 25, entradas: [{ texto: '', unidades: ['u-kn'] }] },
      { id: 'special', limite: 'max', porcentaje: 50, entradas: [{ texto: '', unidades: ['u-dg'], max: 1 }] },
    ],
  },
  units: [
    { ...unidad('u-kn', 'Empire Knights', 'Caballeros del Imperio', '4+'), id: 'u-kn' },
    { ...unidad('u-dg', 'Demigryphs', 'Semigrifos', '3+'), id: 'u-dg' },
  ],
  items: [],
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
        return Promise.resolve({ list: { id: 'abc' } });
      }
      if (ruta === '/api/armies') return Promise.resolve({ armies: [{ army: 'empire-of-man' }] });
      if (ruta === '/api/armies/empire-of-man') return Promise.resolve(EJERCITO);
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

  it('al sumar miniaturas cambian los puntos', async () => {
    abrir('/listas/abc');
    expect(await screen.findByText('80 pts')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Sumar a Miniaturas' }));
    expect(screen.getByText('100 pts')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Caballeros del Imperio'));
    fireEvent.click(screen.getByRole('checkbox', { name: /Escudos/ }));
    expect(screen.getByText('105 pts')).toBeInTheDocument();
  });

  it('elige unidades agrupadas por categoría y abre una regla en ventana', async () => {
    abrir('/listas/abc');
    fireEvent.click(await screen.findByRole('button', { name: 'Sumar a Especiales' }));
    const ventana = within(screen.getByRole('dialog'));
    expect(ventana.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Básicas', 'Especiales']);
    fireEvent.click(ventana.getByText('Semigrifos'));
    fireEvent.click(ventana.getByRole('button', { name: 'Swiftstride' }));
    expect(screen.getByRole('dialog', { name: 'Swiftstride' })).toBeInTheDocument();
    fireEvent.click(ventana.getByRole('button', { name: 'Sumar Semigrifos' }));
    // Los Caballeros ya estaban; los Semigrifos se acaban de sumar.
    expect(ventana.getAllByText('1 en la lista')).toHaveLength(2);
  });

  it('si no carga, vuelve a las listas en vez de mostrar una vacía', async () => {
    abrir('/listas/perdida');
    await waitFor(() => expect(screen.getByText('todas')).toBeInTheDocument());
  });
});

import { render, screen, within } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../lib/api.js';
import type * as apiModulo from '../lib/api.js';
import { costoDeUnidad, ejercitosDeUnidad, type CodexUnit } from '../lib/codex-units.js';
import { CodexUnidad } from '../routes/CodexUnidad.js';
import { CodexUnidades } from '../routes/CodexUnidades.js';

const { api, guardadas } = vi.hoisted(() => ({
  api: vi.fn(),
  guardadas: new Map<string, unknown>(),
}));

vi.mock('../lib/api.js', async (original) => ({ ...(await original<typeof apiModulo>()), api }));

// JSDOM no trae IndexedDB: alcanza con una tabla en memoria.
vi.mock('../lib/dexie-kb.js', () => ({
  estaFresco: () => true,
  db: {
    units: {
      toArray: () => Promise.resolve([...guardadas.values()]),
      bulkPut: (filas: Array<{ id: string }>) => {
        for (const f of filas) guardadas.set(f.id, f);
        return Promise.resolve();
      },
    },
  },
}));

const caballeros: CodexUnit = {
  id: 'unit-grail-knights',
  slug: 'grail-knights',
  name: 'Grail Knights',
  nameSingular: 'Grail Knight',
  army: 'kingdom-of-bretonnia',
  associations: ['forces-of-fantasy', 'kingdom-of-bretonnia'],
  unitCategory: 'Cavalry',
  troopTypes: ['Heavy Cavalry'],
  profile: [
    { Name: 'Grail Knight', M: '-', WS: '6', BS: '2', S: '4', T: '4', W: '1', I: '5', A: '2', Ld: '9' },
    { Name: 'Warhorse', M: '8', WS: '3', BS: '-', S: '3', T: '-', W: '-', I: '3', A: '1', Ld: '-' },
  ],
  baseSize: '30 x 60 mm',
  unitSize: '3+',
  cost: 38,
  costOverride: '',
  armourValue: '',
  equipment: 'Hand weapons, lances',
  specialRules: 'Swiftstride, Daemons of Khorne',
  rules: [
    { nombre: 'Swiftstride', slug: 'swiftstride' },
    { nombre: 'Daemons of Khorne', slug: null },
  ],
  armyList: 'kingdom-of-bretonnia-army-list',
  options: 'Any unit may:\n  Upgrade one model to a musician (+7 points per unit)',
  sourcePage: '97',
  sourceUrl: 'https://tow.whfb.app/unit/grail-knights',
};

function abrir(ruta: string) {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[ruta]}>
        <Routes>
          <Route path="/unidades" element={<CodexUnidades />} />
          <Route path="/unidades/:slug" element={<CodexUnidad />} />
        </Routes>
      </MemoryRouter>
    </HelmetProvider>,
  );
}

beforeEach(() => {
  api.mockReset();
  guardadas.clear();
  window.scrollTo = vi.fn();
});

describe('costoDeUnidad', () => {
  it('distingue por modelo, montura y sin costo', () => {
    expect(costoDeUnidad(caballeros)).toEqual({ valor: '38 pts', porModelo: true });
    expect(costoDeUnidad({ cost: 235, costOverride: '', unitSize: '1' })).toEqual({
      valor: '235 pts',
      porModelo: false,
    });
    expect(costoDeUnidad({ cost: null, costOverride: '+16 points', unitSize: '1' })).toEqual({
      valor: '+16 pts',
      porModelo: false,
    });
    expect(costoDeUnidad({ cost: null, costOverride: '', unitSize: '1' })).toBeNull();
  });
});

describe('ejercitosDeUnidad', () => {
  it('deja afuera las publicaciones', () => {
    expect(
      ejercitosDeUnidad({ associations: ['arcane-journal-skaven', 'ravening-hordes', 'skaven'] }),
    ).toEqual(['skaven']);
  });
});

describe('Ficha de unidad', () => {
  it('muestra todos los perfiles, y enlaza sólo las reglas que existen', async () => {
    api.mockResolvedValue(caballeros);
    abrir('/unidades/grail-knights');

    const tabla = await screen.findByRole('table');
    expect(within(tabla).getByText('Grail Knight')).toBeInTheDocument();
    expect(within(tabla).getByText('Warhorse')).toBeInTheDocument();
    expect(within(tabla).getAllByRole('cell')).toHaveLength(18);

    expect(screen.getByRole('link', { name: 'Swiftstride' })).toHaveAttribute(
      'href',
      '/reglas/swiftstride',
    );
    expect(screen.getByText('Daemons of Khorne').closest('a')).toBeNull();
    expect(screen.getByText('+7 pts per unit')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Composición del ejército' })).toHaveAttribute(
      'href',
      '/reglas/kingdom-of-bretonnia-army-list',
    );
  });

  it('dice que falta el costo o el perfil, en vez de inventarlos', async () => {
    api.mockResolvedValue({
      ...caballeros,
      cost: null,
      profile: [{ Name: 'Herdstone', M: '-', WS: '-' }],
    });
    abrir('/unidades/grail-knights');
    expect(await screen.findByText('Sin costo publicado')).toBeInTheDocument();
    expect(screen.getByText('Esta unidad no tiene perfil de atributos.')).toBeInTheDocument();
  });

  it('sin red abre una unidad que ya se vio', async () => {
    guardadas.set(caballeros.id, caballeros);
    api.mockRejectedValue(new TypeError('Failed to fetch'));
    abrir('/unidades/grail-knights');
    expect(await screen.findByRole('heading', { name: 'Grail Knights' })).toBeInTheDocument();
  });

  it('un error del server se muestra, no se disfraza de "no existe"', async () => {
    api.mockRejectedValue(new ApiError(500, null, 'Failed to fetch unit'));
    abrir('/unidades/grail-knights');
    expect(await screen.findByText('No se pudo traer la unidad.')).toBeInTheDocument();
  });
});

describe('Lista de unidades', () => {
  it('filtra por asociación, para incluir los Arcane Journal', async () => {
    api.mockImplementation((ruta: string) =>
      Promise.resolve(
        ruta === '/api/units/facets'
          ? { total: 1, armies: [{ value: 'kingdom-of-bretonnia', count: 1 }], categories: [] }
          : { total: 1, page: 1, limit: 30, units: [caballeros] },
      ),
    );
    abrir('/unidades?ejercito=kingdom-of-bretonnia');

    expect(await screen.findByText('1 unidad')).toBeInTheDocument();
    expect(screen.getByText('3+ miniaturas')).toBeInTheDocument();
    const consulta = api.mock.calls.find(([ruta]) => ruta === '/api/units')?.[1] as {
      query: Record<string, unknown>;
    };
    expect(consulta.query.association).toBe('kingdom-of-bretonnia');
  });

  it('sin resultados ofrece quitar los filtros', async () => {
    api.mockResolvedValue({ total: 0, page: 1, limit: 30, units: [], armies: [], categories: [] });
    abrir('/unidades?q=zzz');
    expect(await screen.findByRole('button', { name: 'Quitar filtros' })).toBeInTheDocument();
  });
});

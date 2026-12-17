import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import { PerfilUnidad } from '../components/codex/PerfilUnidad.js';
import { OpcionesUnidad } from '../components/codex/OpcionesUnidad.js';
import { ProveedorDeIdioma } from '../components/ProveedorDeIdioma.js';
import { SelectorDeIdioma } from '../components/SelectorDeIdioma.js';
import en from '../i18n/en.json';
import esAR from '../i18n/es-AR.json';
import { ApiError } from '../lib/api.js';
import { coincide, nombreVisible, textoOriginal } from '../lib/codex-api.js';
import { unidadVisible, type CodexUnit } from '../lib/codex-units.js';
import { mensajeDeError } from '../lib/errores.js';
import { etiqueta, ordenarPorEtiqueta } from '../lib/etiquetas.js';
import { tx, useIdioma } from '../lib/idioma.js';

const UNIDAD: CodexUnit = {
  id: 'u1',
  slug: 'halberdiers',
  name: 'Halberdiers',
  nameSingular: 'Halberdier',
  army: 'empire-of-man',
  associations: ['empire-of-man'],
  unitCategory: 'Infantry',
  troopTypes: ['Regular Infantry'],
  profile: [{ Name: 'Halberdier', M: '4', Ld: '7' }, { Name: 'Sergeant', M: '4', Ld: '7' }],
  baseSize: '25 x 25 mm',
  unitSize: '10+',
  cost: 5,
  costOverride: '',
  armourValue: '6+',
  equipment: 'Hand weapon and halberd',
  specialRules: 'Close Order, Veteran',
  rules: [
    { nombre: 'Close Order', slug: 'close-order' },
    { nombre: 'Veteran', slug: null },
  ],
  armyList: null,
  options: 'May take shields (+1 point per model)',
  es: {
    name: 'Alabarderos',
    nameSingular: 'Alabardero',
    profileNames: ['Alabardero'],
    rules: { 'Close Order': 'Orden Cerrado' },
    equipment: 'Arma de mano y alabarda',
    options: 'Puede llevar escudos (+1 punto por miniatura)',
    baseSize: '25 x 25 mm',
    unitSize: '10+',
    costOverride: '',
  },
  sourcePage: '',
  sourceUrl: '',
};

beforeEach(() => useIdioma.setState({ locale: 'es-AR' }));

describe('elegir el idioma', () => {
  it('cambia los textos ya dibujados, lo recuerda y avisa al navegador', () => {
    function Saludo() {
      return <p>{tx('Reglas', 'Rules')}</p>;
    }
    render(
      <ProveedorDeIdioma>
        <SelectorDeIdioma />
        <Saludo />
      </ProveedorDeIdioma>,
    );
    expect(screen.getByText('Reglas')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Idioma'), { target: { value: 'en' } });

    expect(screen.getByText('Rules')).toBeInTheDocument();
    expect(screen.getByLabelText('Language')).toHaveValue('en');
    expect(document.documentElement.lang).toBe('en');
    expect(localStorage.getItem('dobleuno-idioma')).toContain('"en"');
  });

  it('los dos archivos de textos tienen las mismas claves', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(esAR).sort());
  });
});

describe('contenido del Codex', () => {
  const regla = { name: 'Frenzy', nameEs: 'Furia', description: 'Text', descriptionEs: 'Texto' };

  it('da el nombre y el original según el idioma', () => {
    expect(nombreVisible(regla)).toBe('Furia');
    expect(textoOriginal(regla)).toBe('Text');
    useIdioma.setState({ locale: 'en' });
    expect(nombreVisible(regla)).toBe('Frenzy');
    expect(textoOriginal(regla)).toBeNull();
  });

  it('busca en los dos idiomas y sin acentos', () => {
    expect(coincide(['Magic Weapon', 'Arma Mágica'], 'magica')).toBe(true);
    expect(coincide(['Magic Weapon', null], 'weapon')).toBe(true);
    expect(coincide(['Magic Weapon', null], 'escudo')).toBe(false);
  });

  it('muestra la unidad en español y deja el inglés si falta una parte', () => {
    const u = unidadVisible(UNIDAD);
    expect(u.name).toBe('Alabarderos');
    expect(u.profile.map((p) => p.Name)).toEqual(['Alabardero', 'Sergeant']);
    expect(u.rules.map((r) => r.nombre)).toEqual(['Orden Cerrado', 'Veteran']);
    useIdioma.setState({ locale: 'en' });
    expect(unidadVisible(UNIDAD)).toBe(UNIDAD);
  });

  it('usa las siglas de cada idioma en el perfil', () => {
    const { unmount } = render(<PerfilUnidad perfiles={UNIDAD.profile} />);
    expect(screen.getByTitle('Liderazgo')).toHaveTextContent('L');
    unmount();
    useIdioma.setState({ locale: 'en' });
    render(<PerfilUnidad perfiles={UNIDAD.profile} />);
    expect(screen.getByTitle('Leadership')).toHaveTextContent('Ld');
  });

  it('separa el costo de una opción en los dos idiomas', () => {
    render(<OpcionesUnidad opciones={`${UNIDAD.options}\n${UNIDAD.es!.options}`} />);
    expect(screen.getByText('+1 pt per model')).toBeInTheDocument();
    expect(screen.getByText('+1 pt por miniatura')).toBeInTheDocument();
  });
});

describe('etiquetas', () => {
  it('traduce secciones, tropas y listas, y ordena por lo que se lee', () => {
    expect(etiqueta('Heavy Cavalry')).toBe('Caballería Pesada');
    expect(etiqueta('empire-of-man-magic-items-type')).toBe('Imperio de los Hombres');
    const facetas = ['Swarm', 'Infantry', 'Monster'].map((valor) => ({ valor, count: 1 }));
    expect(ordenarPorEtiqueta(facetas).map((f) => etiqueta(f.valor))).toEqual([
      'Enjambre',
      'Infantería',
      'Monstruo',
    ]);
    useIdioma.setState({ locale: 'en' });
    expect(etiqueta('Heavy Cavalry')).toBe('Heavy Cavalry');
    expect(etiqueta('empire-of-man-magic-items-type')).toBe('Empire of Man');
    expect(etiqueta('core')).toBe('Core');
  });
});

describe('mensajeDeError', () => {
  it('no muestra el código en inglés del server', () => {
    const lleno = new ApiError(409, { error: 'Session is full' }, 'Session is full');
    expect(mensajeDeError(lleno)).toBe('La sesión ya está completa.');
    expect(mensajeDeError(new ApiError(500, 'oops', 'oops'))).toMatch(/Falló el servidor/);
    expect(mensajeDeError(new TypeError('Failed to fetch'))).toMatch(/No se pudo contactar/);
    useIdioma.setState({ locale: 'en' });
    expect(mensajeDeError(lleno)).toBe('The session is full.');
  });
});

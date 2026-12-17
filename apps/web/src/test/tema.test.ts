/** Los colores de los dos temas, con el contraste que pide leer en un celular. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { porEjercito } from '../routes/Listas.js';
import { useTema } from '../lib/tema.js';

const css = readFileSync(`${process.cwd()}/src/styles/tema.css`, 'utf8');
const [oscuro = '', claro = ''] = css.split(":root[data-tema='claro']");

function luminancia(tema: string, color: string): number {
  const m = new RegExp(`--c-${color}: (\\d+) (\\d+) (\\d+);`).exec(tema);
  if (!m) throw new Error(`Falta ${color}`);
  const [r = 0, g = 0, b = 0] = m.slice(1).map((v) => {
    const c = Number(v) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(tema: string, a: string, b: string): number {
  const [x = 0, y = 0] = [luminancia(tema, a), luminancia(tema, b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

describe('temas', () => {
  it.each([['oscuro', oscuro], ['claro', claro]])('en %s, el texto llega a 4,5:1', (_, tema) => {
    for (const texto of ['parchment-50', 'parchment-200', 'parchment-300', 'parchment-400', 'bronze-200', 'bronze-400', 'blood-400']) {
      for (const fondo of ['forge-0', 'forge-1']) {
        expect(contraste(tema, texto, fondo), `${texto} sobre ${fondo}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('elegir el tema lo aplica y lo guarda', () => {
    useTema.getState().elegir('claro');
    expect(document.documentElement.dataset.tema).toBe('claro');
    expect(localStorage.getItem('dobleuno-tema')).toBe('claro');
  });
});

describe('Ejércitos', () => {
  it('junta las listas del mismo ejército, también las que usan el nombre viejo', () => {
    const lista = (id: string, faction: string) => ({ id, name: id, faction, totalPoints: 0, updatedAt: '' });
    const grupos = porEjercito([lista('a', 'orc-and-goblin-tribes'), lista('b', 'empire'), lista('c', 'empire-of-man')]);
    expect(grupos.map(([e, l]) => [e, l.map((x) => x.id)])).toEqual([
      ['empire-of-man', ['b', 'c']],
      ['orc-and-goblin-tribes', ['a']],
    ]);
  });
});

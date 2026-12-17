import { describe, expect, it, vi } from 'vitest';

import { traducirCadenas, type LlamarLlm } from '../traducir-cadenas.js';

describe('traducirCadenas', () => {
  it('no vuelve a pedir lo que ya está traducido', async () => {
    const llamar = vi.fn<LlamarLlm>();
    const cache = { 'nombre:Halberdiers': 'Alabarderos' };
    expect(await traducirCadenas('nombre', ['Halberdiers'], new Map(), cache, llamar)).toEqual([]);
    expect(llamar).not.toHaveBeenCalled();
  });

  it('devuelve lo que no se pudo traducir en vez de inventarlo', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const llamar = vi.fn<LlamarLlm>().mockRejectedValue(new Error('sin saldo'));
    const cache: Record<string, string> = {};
    const faltan = await traducirCadenas('nombre', ['Halberdiers'], new Map(), cache, llamar);
    expect(faltan).toEqual(['Halberdiers']);
    expect(cache).toEqual({});
  });
});

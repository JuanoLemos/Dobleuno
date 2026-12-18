/**
 * Listas y batallas del modo local: lo mismo que routes/lists.ts y
 * routes/battles.ts del servidor, guardado en el teléfono.
 */
import type { BattleState, List } from '@dobleuno/shared';

import { juzgarLista } from './codex.js';
import { Coleccion } from './coleccion.js';
import { ErrorLocal, NoEncontrado } from './errores.js';
import { USUARIO_LOCAL } from './modo.js';

export interface FilaLista {
  id: string;
  userId: string;
  name: string;
  faction: string;
  totalPoints: number;
  data: List;
  createdAt: string;
  updatedAt: string;
}

export interface FilaBatalla {
  id: string;
  userId: string;
  name: string;
  status: string;
  data: BattleState;
  createdAt: string;
  updatedAt: string;
}

export const listas = new Coleccion<FilaLista>('listas');
export const batallas = new Coleccion<FilaBatalla>('batallas');

const ahora = (): string => new Date().toISOString();
const masNuevasPrimero = <T extends { updatedAt: string }>(a: T, b: T): number =>
  b.updatedAt.localeCompare(a.updatedAt);

// ─── Listas ──────────────────────────────────────────────────────────────

export async function verListas() {
  const filas = (await listas.todas()).sort(masNuevasPrimero);
  return { count: filas.length, lists: filas };
}

export async function verLista(id: string) {
  const fila = await listas.una(id);
  if (!fila) throw new NoEncontrado('List not found');
  return fila;
}

export async function crearLista(cuerpo: Partial<List>) {
  if (!cuerpo.name || !cuerpo.faction) throw new ErrorLocal(400, 'Bad request');
  const id = cuerpo.id ?? crypto.randomUUID();
  const list = {
    totalPoints: 0,
    units: [],
    ...cuerpo,
    id,
    userId: USUARIO_LOCAL.id,
  } as List;
  const validation = await juzgarLista(list);
  const t = ahora();
  const fila = await listas.poner({
    id,
    userId: USUARIO_LOCAL.id,
    name: list.name,
    faction: list.faction,
    totalPoints: list.totalPoints,
    data: list,
    createdAt: t,
    updatedAt: t,
  });
  return { status: 201, cuerpo: { list: fila, validation } };
}

export async function cambiarLista(id: string, cambios: Partial<List>) {
  const actual = await verLista(id);
  const merged: List = {
    ...actual.data,
    ...cambios,
    id: actual.id,
    userId: actual.userId,
    faction: cambios.faction ?? actual.data.faction,
    totalPoints: cambios.totalPoints ?? actual.data.totalPoints,
    units: cambios.units ?? actual.data.units,
  };
  const validation = await juzgarLista(merged);
  const fila = await listas.poner({
    ...actual,
    name: merged.name,
    faction: merged.faction,
    totalPoints: merged.totalPoints,
    data: merged,
    updatedAt: ahora(),
  });
  return { list: fila, validation };
}

export async function borrarLista(id: string) {
  await listas.sacar(id);
}

// ─── Batallas ────────────────────────────────────────────────────────────

export async function verBatallas() {
  const filas = (await batallas.todas()).sort(masNuevasPrimero).slice(0, 50);
  return {
    count: filas.length,
    battles: filas.map((r) => ({
      id: r.id,
      name: r.name,
      status: r.status,
      turn: r.data.turn,
      phase: r.data.phase,
      updatedAt: r.updatedAt,
    })),
  };
}

export async function verBatalla(id: string) {
  const fila = await batallas.una(id);
  if (!fila) throw new NoEncontrado('Battle not found');
  return fila;
}

async function unidadesDeLista(listId: string, faction: 'player' | 'opponent'): Promise<BattleState['units']> {
  const fila = await listas.una(listId);
  if (!fila) return [];
  return fila.data.units.map((u) => ({
    id: `${faction}-${u.id}`,
    ref: u.ref,
    name: u.name,
    faction,
    modelsCurrent: u.models ?? 1,
    modelsStart: u.models ?? 1,
    ranks: 1,
    status: 'idle' as const,
    woundsTaken: 0,
    activeEffects: [],
  }));
}

interface NuevaBatalla {
  name?: string;
  scenario?: string;
  playerListId?: string;
  opponentListId?: string;
  opponentArmySummary?: string;
  terrain?: string[];
}

export async function crearBatalla(cuerpo: NuevaBatalla) {
  if (!cuerpo.name || !cuerpo.playerListId) throw new ErrorLocal(400, 'Bad request');
  const id = crypto.randomUUID();
  const t = ahora();
  const units = [
    ...(await unidadesDeLista(cuerpo.playerListId, 'player')),
    ...(cuerpo.opponentListId ? await unidadesDeLista(cuerpo.opponentListId, 'opponent') : []),
  ];
  const battle: BattleState = {
    id,
    userId: USUARIO_LOCAL.id,
    name: cuerpo.name,
    scenario: cuerpo.scenario ?? 'Pitched Battle',
    playerListId: cuerpo.playerListId,
    opponentListId: cuerpo.opponentListId,
    opponentArmySummary: cuerpo.opponentArmySummary,
    terrain: cuerpo.terrain ?? [],
    turn: 0,
    phase: 'start',
    activePlayer: 'player',
    units,
    log: [
      {
        id: crypto.randomUUID(),
        turn: 0,
        phase: 'start',
        timestamp: t,
        text: `Batalla "${cuerpo.name}" creada.`,
        category: 'system',
      },
    ],
    status: units.length > 0 ? 'in-progress' : 'setup',
    startedAt: t,
    updatedAt: t,
  };
  const fila = await batallas.poner({
    id,
    userId: USUARIO_LOCAL.id,
    name: battle.name,
    status: battle.status,
    data: battle,
    createdAt: t,
    updatedAt: t,
  });
  return { status: 201, cuerpo: { battle: fila } };
}

export async function cambiarBatalla(id: string, cambios: Partial<BattleState>) {
  const actual = await verBatalla(id);
  const merged: BattleState = {
    ...actual.data,
    ...cambios,
    id: actual.id,
    userId: actual.userId,
    updatedAt: ahora(),
  };
  const fila = await batallas.poner({
    ...actual,
    name: merged.name,
    status: merged.status,
    data: merged,
    updatedAt: merged.updatedAt,
  });
  return { battle: fila };
}

export async function borrarBatalla(id: string) {
  await batallas.sacar(id);
  // En el servidor la crónica se borra en cascada con su batalla.
  const { borrarCronicaDeBatalla } = await import('./cronicas.js');
  await borrarCronicaDeBatalla(id);
}

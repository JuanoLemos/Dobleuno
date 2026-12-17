/**
 * Cliente: motor de batalla (state machine + helpers de phase).
 * Ola 4.
 */
import type { BattleState, GamePhase, UnitStatus } from '@dobleuno/shared';
import { tx } from './idioma.js';

export const PHASES: GamePhase[] = ['start', 'movement', 'magic', 'shooting', 'combat', 'end'];

export function nombreDeFase(phase: GamePhase): string {
  return {
    start: tx('Inicio', 'Start'),
    movement: tx('Movimiento', 'Movement'),
    magic: tx('Magia', 'Magic'),
    shooting: tx('Disparo', 'Shooting'),
    combat: tx('Combate', 'Combat'),
    end: tx('Fin', 'End'),
  }[phase];
}

export function descripcionDeFase(phase: GamePhase): string {
  return {
    start: tx(
      'Revisar los efectos de inicio de turno y los hechizos que siguen en juego.',
      'Check start of turn effects and spells that remain in play.',
    ),
    movement: tx('Declarar cargas y mover unidades.', 'Declare charges and move units.'),
    magic: tx('Lanzar hechizos y dispersar los del rival.', 'Cast spells and dispel enemy ones.'),
    shooting: tx('Disparan las unidades con armas de proyectiles.', 'Units with missile weapons shoot.'),
    combat: tx('Resolver los combates, de a uno.', 'Resolve combats, one at a time.'),
    end: tx(
      'Chequeos de psicología y limpieza de los efectos que terminan.',
      'Psychology tests, and clear effects that end.',
    ),
  }[phase];
}

export function nombreDeEstado(status: UnitStatus): string {
  return {
    idle: tx('Sin actuar', 'Idle'),
    moving: tx('Moviendo', 'Moving'),
    charging: tx('Cargando', 'Charging'),
    engaged: tx('En combate', 'Engaged'),
    fleeing: tx('Huyendo', 'Fleeing'),
    pursuing: tx('Persiguiendo', 'Pursuing'),
    reforming: tx('Reformando', 'Reforming'),
    rallied: tx('Reagrupada', 'Rallied'),
    destroyed: tx('Destruida', 'Destroyed'),
  }[status];
}

export function nombreDeEstadoDeBatalla(status: BattleState['status']): string {
  return {
    setup: tx('Preparación', 'Setup'),
    deployment: tx('Despliegue', 'Deployment'),
    'in-progress': tx('En curso', 'In progress'),
    finished: tx('Terminada', 'Finished'),
  }[status];
}

export function nombreDeResultado(winner: BattleState['winner']): string {
  if (winner === 'player') return tx('Victoria', 'Victory');
  if (winner === 'opponent') return tx('Derrota', 'Defeat');
  return tx('Empate', 'Draw');
}

/** El escenario por defecto lo pone el server, en inglés. */
export function nombreDeEscenario(scenario: string): string {
  return scenario === 'Pitched Battle' ? tx('Batalla Campal', 'Pitched Battle') : scenario;
}

export function nextPhase(phase: GamePhase): GamePhase {
  const i = PHASES.indexOf(phase);
  return PHASES[(i + 1) % PHASES.length] ?? 'start';
}

export function isLastPhaseOfTurn(phase: GamePhase): boolean {
  return phase === 'end';
}

export function isFirstPhaseOfTurn(phase: GamePhase): boolean {
  return phase === 'start';
}

/** Log entry helper. */
export function makeLog(
  turn: number,
  phase: GamePhase,
  text: string,
  category: 'movement' | 'magic' | 'shooting' | 'combat' | 'psychology' | 'command' | 'system'
): BattleState['log'][number] {
  return {
    // `crypto.randomUUID` no existe sin https, y por wifi la app se abre por http.
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
    turn,
    phase,
    timestamp: new Date().toISOString(),
    text,
    category,
  };
}

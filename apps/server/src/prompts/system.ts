/**
 * dobleUno — System Prompt del Asistente de Mesa
 * Versión: 0.2 · 2026-12-18
 *
 * Este prompt define el comportamiento del AI que se invoca desde la mesa de juego.
 * Cambios se versionan y revisan antes de pasar a producción.
 * Tests de regresión en ./__tests__/system.test.ts.
 */

import type { PromptContext } from './types.js';

import { PROMPT_VERSION_ORACULO } from '@dobleuno/shared/prompts/oraculo';

export const PROMPT_VERSION = PROMPT_VERSION_ORACULO;
export const PROMPT_LAST_UPDATED = '2026-12-18';

/**
 * Prompt base. Se concatena con contexto opcional (fase, unidades, listas)
 * en `buildPrompt()` antes de enviarse a la API.
 */
export { DOBLEUNO_SYSTEM_PROMPT } from '@dobleuno/shared/prompts/oraculo';
import { DOBLEUNO_SYSTEM_PROMPT } from '@dobleuno/shared/prompts/oraculo';

/**
 * Construye el prompt completo concatenando el system prompt base con
 * el contexto opcional del juego. El contexto se serializa como JSON legible.
 */
export function buildPrompt(context: PromptContext = {}): string {
  const lines: string[] = [DOBLEUNO_SYSTEM_PROMPT];

  const hasContext =
    context.playerName ||
    context.phase ||
    context.turnNumber !== undefined ||
    context.gameState ||
    context.playerArmy ||
    context.opponentArmy ||
    (context.houseRules && context.houseRules.length > 0) ||
    (context.turnLog && context.turnLog.length > 0);

  if (!hasContext) {
    return lines.join('\n\n');
  }

  lines.push('\n---\n');
  lines.push('# Contexto actual de la partida\n');

  if (context.playerName) {
    lines.push(`- **Jugador**: ${context.playerName}`);
  }
  if (context.turnNumber !== undefined) {
    lines.push(`- **Turno**: ${context.turnNumber}`);
  }
  if (context.phase) {
    lines.push(`- **Fase**: ${context.phase}`);
  }
  if (context.gameState) {
    lines.push(`- **Estado del juego** (JSON):\n\`\`\`json\n${JSON.stringify(context.gameState, null, 2)}\n\`\`\``);
  }
  if (context.playerArmy) {
    lines.push(`- **Mi ejército** (resumen):\n\`\`\`json\n${JSON.stringify(context.playerArmy, null, 2)}\n\`\`\``);
  }
  if (context.opponentArmy) {
    lines.push(`- **Ejército rival** (resumen):\n\`\`\`json\n${JSON.stringify(context.opponentArmy, null, 2)}\n\`\`\``);
  }
  if (context.houseRules && context.houseRules.length > 0) {
    lines.push(`- **Reglas de la casa**:\n${context.houseRules.map((r, i) => `  ${i + 1}. ${r}`).join('\n')}`);
  }
  if (context.turnLog && context.turnLog.length > 0) {
    lines.push(`- **Log de la partida**:\n${context.turnLog.map((l, i) => `  ${i + 1}. ${l}`).join('\n')}`);
  }

  return lines.join('\n');
}

/**
 * Regex que matchea una cita con el formato esperado.
 * Usado en los tests para validar que toda respuesta tiene al menos una.
 * IMPORTANTE: tiene flag `g` para ser compatible con `String.prototype.matchAll`.
 */
export const CITATION_REGEX = /\*?Fuente:\s*([^*\n]+)\*?/gi;

/**
 * Regex que matchea la línea completa de cita (formato recomendado).
 */
export const CITATION_LINE_REGEX = /\*Fuente:[^\n]+\*/i;

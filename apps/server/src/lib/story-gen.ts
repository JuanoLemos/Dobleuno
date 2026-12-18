/**
 * Genera el relato de una crónica con DeepSeek. Lo que no llama al modelo
 * (contexto, anclas, validación) está en @dobleuno/shared/cronica-gen, que
 * también usa el modo local.
 */
import { callLLM } from './llm-helper.js';
import { CRONICA_SYSTEM_PROMPT, CRONICA_PROMPT_VERSION, buildCronicaPrompt } from '../prompts/cronica.js';
import { getModel } from '../prompts/llm-client.js';
import { log } from './logger.js';
import {
  buildCronicaContext,
  nombresInventados,
  validarCronica,
  type CronicaGenerada,
  type GenerarCronicaInput,
} from '@dobleuno/shared/cronica-gen';

export * from '@dobleuno/shared/cronica-gen';

/**
 * Genera el relato. Reintenta una vez si el modelo alucinó nombres, pasándole
 * los warnings; si vuelve a fallar, devuelve el mejor intento con los avisos
 * puestos — el autor ya esperó y los tokens ya se gastaron.
 */
export async function generarCronica(input: GenerarCronicaInput): Promise<CronicaGenerada> {
  const ctx = buildCronicaContext(
    input.battle,
    input.tono,
    input.promptUsuario,
    input.lang,
  );
  const modelo = process.env.DEEPSEEK_API_KEY ? getModel() : 'mock';

  const crudo = await callLLM({
    system: CRONICA_SYSTEM_PROMPT,
    user: buildCronicaPrompt(ctx),
    temperature: 0.8, // más alta que el oráculo: acá queremos prosa, no precisión literal
    maxTokens: 3000,
    mockKind: 'cronica',
  });

  let resultado = validarCronica(crudo, ctx);

  const alucinaciones = nombresInventados(resultado.texto, ctx);
  if (alucinaciones.length > 2) {
    log.warn('Cronica con alucinaciones, reintentando', {
      battleId: input.battle.id,
      nombres: alucinaciones.slice(0, 5),
    });
    const reintento = await callLLM({
      system: CRONICA_SYSTEM_PROMPT,
      user: `${buildCronicaPrompt(ctx)}

---

IMPORTANTE: en un intento anterior mencionaste nombres que NO están en esta partida: ${alucinaciones.join(', ')}. Usá únicamente los nombres de unidad que aparecen en el bloque "Unidades".`,
      temperature: 0.6,
      maxTokens: 3000,
      mockKind: 'cronica',
    });
    const segundo = validarCronica(reintento, ctx);
    // Nos quedamos con el que tenga menos warnings.
    if (segundo.warnings.length <= resultado.warnings.length) resultado = segundo;
  }

  return {
    texto: resultado.texto,
    anclas: resultado.anclas,
    warnings: resultado.warnings,
    modelo,
    promptVersion: CRONICA_PROMPT_VERSION,
  };
}

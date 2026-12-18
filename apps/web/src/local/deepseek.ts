/**
 * DeepSeek desde el teléfono, sin servidor en el medio.
 *
 * La clave la carga el usuario en Configuración y queda en el almacenamiento
 * privado de la app (en la computadora, en localStorage, sólo para probar).
 * Nunca va dentro del .apk: de un .apk se puede sacar cualquier texto.
 *
 * En el teléfono el pedido sale por el HTTP nativo de Capacitor, que no pasa
 * por las reglas de CORS del navegador.
 */
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

const CLAVE = 'deepseek-api-key';
const URL_BASE = 'https://api.deepseek.com';
export const MODELO = 'deepseek-flash';
const TIMEOUT_MS = 45_000;
const REINTENTOS = 2;
/** Por defecto; ver MAX_TOKENS_DEFAULT en el servidor. */
const MAX_TOKENS = 2000;

export async function leerClave(): Promise<string | null> {
  if (Capacitor.isNativePlatform()) return (await Preferences.get({ key: CLAVE })).value;
  return localStorage.getItem(CLAVE);
}

export async function guardarClave(valor: string | null): Promise<void> {
  const limpia = valor?.trim() || null;
  if (Capacitor.isNativePlatform()) {
    if (limpia) await Preferences.set({ key: CLAVE, value: limpia });
    else await Preferences.remove({ key: CLAVE });
    return;
  }
  if (limpia) localStorage.setItem(CLAVE, limpia);
  else localStorage.removeItem(CLAVE);
}

/** Sin clave, el oráculo y las crónicas no andan: se avisa en vez de inventar. */
export class SinClave extends Error {
  constructor() {
    super('Falta la clave de DeepSeek. Cargala en Configuración.');
    this.name = 'SinClave';
  }
}

export class ErrorDeDeepSeek extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ErrorDeDeepSeek';
  }
}

export interface PedidoLLM {
  system: string;
  user: string;
  temperature?: number;
  maxTokens?: number;
  json?: boolean;
  razonar?: boolean;
  exigirCompleta?: boolean;
  timeoutMs?: number;
  maxRetries?: number;
}

interface Respuesta {
  choices?: Array<{ message?: { content?: string | null }; finish_reason?: string }>;
  error?: { message?: string };
}

async function enviar(clave: string, cuerpo: unknown, timeoutMs: number): Promise<{ status: number; data: Respuesta }> {
  const url = `${URL_BASE}/chat/completions`;
  const headers = { Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json' };
  if (Capacitor.isNativePlatform()) {
    const r = await CapacitorHttp.post({ url, headers, data: cuerpo, connectTimeout: 15_000, readTimeout: timeoutMs });
    const data = (typeof r.data === 'string' ? JSON.parse(r.data || '{}') : r.data) as Respuesta;
    return { status: r.status, data };
  }
  const control = new AbortController();
  const reloj = setTimeout(() => control.abort(), timeoutMs);
  try {
    const r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(cuerpo), signal: control.signal });
    return { status: r.status, data: (await r.json().catch(() => ({}))) as Respuesta };
  } finally {
    clearTimeout(reloj);
  }
}

/** Lo mismo que `callLLM` del servidor: falla en vez de devolver una respuesta vacía o cortada. */
export async function llamarLLM(p: PedidoLLM): Promise<string> {
  const clave = await leerClave();
  if (!clave) throw new SinClave();
  const cuerpo = {
    model: MODELO,
    messages: [
      { role: 'system', content: p.system },
      { role: 'user', content: p.user },
    ],
    temperature: p.temperature ?? 0.3,
    max_tokens: p.maxTokens ?? MAX_TOKENS,
    ...(p.json ? { response_format: { type: 'json_object' } } : {}),
    ...(p.razonar === false ? { thinking: { type: 'disabled' } } : {}),
  };
  const intentos = (p.maxRetries ?? REINTENTOS) + 1;
  let ultimo: unknown;
  for (let i = 0; i < intentos; i++) {
    try {
      const { status, data } = await enviar(clave, cuerpo, p.timeoutMs ?? TIMEOUT_MS);
      if (status >= 400) {
        const error = new ErrorDeDeepSeek(status, data.error?.message ?? `HTTP ${status}`);
        // 401: clave mala; 402: sin saldo. Reintentar no cambia nada.
        if (status < 500 && status !== 429) throw error;
        ultimo = error;
        continue;
      }
      const choice = data.choices?.[0];
      const texto = choice?.message?.content ?? '';
      if (!texto.trim()) {
        throw new Error(`El modelo devolvió una respuesta vacía (finish_reason: ${choice?.finish_reason ?? 'desconocido'}).`);
      }
      if (p.exigirCompleta && choice?.finish_reason === 'length') {
        throw new Error('La respuesta se cortó por el presupuesto de tokens.');
      }
      return texto;
    } catch (err) {
      if (err instanceof ErrorDeDeepSeek && err.status < 500 && err.status !== 429) throw err;
      ultimo = err;
    }
  }
  throw ultimo instanceof Error ? ultimo : new Error('DeepSeek no respondió');
}

/** Para la pantalla de Configuración: una llamada mínima que prueba la clave. */
export async function probarClave(): Promise<void> {
  await llamarLLM({ system: 'Respondé sólo "ok".', user: 'ok', maxTokens: 20, razonar: false, maxRetries: 0, timeoutMs: 20_000 });
}

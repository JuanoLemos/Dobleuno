/**
 * HTTP client minimalista con credentials (cookies) para sessions.
 * Lanza ApiError con status + body parseado.
 */
import { apiBase } from './env.js';
import { MODO_LOCAL } from '../local/modo.js';

export class ApiError extends Error {
  constructor(
    public status: number,
    public body: unknown,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
}

export async function api<T = unknown>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  // En la app instalada no hay servidor: contesta el modo local.
  if (MODO_LOCAL) {
    const { pedirLocal } = await import('../local/rutas.js');
    return pedirLocal<T>(path, options);
  }

  const { body, query, headers, ...rest } = options;

  // Build URL with query. La base sale de apiBase(): con VITE_API_URL vacío
  // es el origen de la página, y `new URL(path)` sin base tiraría TypeError.
  const url = new URL(path, apiBase());
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined) url.searchParams.set(k, String(v));
    }
  }

  const response = await fetch(url.toString(), {
    ...rest,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const contentType = response.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');
  const data: unknown = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const errorBody = data as { error?: string; message?: string } | string;
    const message = typeof errorBody === 'string'
      ? errorBody
      : errorBody?.error ?? errorBody?.message ?? `HTTP ${response.status}`;
    throw new ApiError(response.status, data, message);
  }

  return data as T;
}

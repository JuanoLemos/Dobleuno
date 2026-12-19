/**
 * La puerta del modo local: recibe lo que `api()` le mandaría al servidor y lo
 * contesta acá. Las pantallas no se enteran de que no hay servidor.
 */
import { ApiError, type RequestOptions } from '../lib/api.js';
import { useDebug } from '../lib/debug.js';
import * as codex from './codex.js';
import * as cronicas from './cronicas.js';
import { SinClave, ErrorDeDeepSeek } from './deepseek.js';
import { ErrorLocal, type Consulta } from './errores.js';
import { preguntar, type Pregunta } from './oraculo.js';
import * as propios from './propios.js';

// El cuerpo lo arma la misma app con los tipos de lib/, igual que lo recibe el server: llega sin tipo.
type Manejador = (p: { params: string[]; query: Consulta; body: never }) => Promise<unknown>;

/** Con `status` distinto de 200 (201 al crear), igual que el servidor. */
interface ConEstado {
  status: number;
  cuerpo: unknown;
}

const RUTAS: Array<[string, RegExp, Manejador]> = [
  ['GET', /^\/api\/rules\/sections$/, () => codex.secciones()],
  ['GET', /^\/api\/rules$/, ({ query }) => codex.reglas(query)],
  ['GET', /^\/api\/rules\/([^/]+)$/, ({ params }) => codex.regla(params[0]!)],
  ['GET', /^\/api\/book\/([^/]+)$/, ({ params }) => codex.capitulo(params[0]!)],
  ['GET', /^\/api\/items\/types$/, () => codex.tiposDeObjeto()],
  ['GET', /^\/api\/items$/, ({ query }) => codex.objetos(query)],
  ['GET', /^\/api\/items\/([^/]+)$/, ({ params }) => codex.objeto(params[0]!)],
  ['GET', /^\/api\/armies$/, () => codex.ejercitos()],
  ['GET', /^\/api\/armies\/([^/]+)$/, ({ params }) => codex.ejercito(params[0]!)],
  ['GET', /^\/api\/units\/facets$/, () => codex.facetasDeUnidades()],
  ['GET', /^\/api\/units$/, ({ query }) => codex.unidades(query)],
  ['GET', /^\/api\/units\/([^/]+)$/, ({ params }) => codex.unidad(params[0]!)],
  ['GET', /^\/api\/rulings$/, ({ query }) => codex.aclaraciones(query)],
  ['GET', /^\/api\/kb\/stats$/, () => codex.estadisticas()],
  ['GET', /^\/api\/buscar$/, ({ query }) => codex.buscarFichas(query)],

  ['POST', /^\/api\/ask$/, ({ body }) => preguntar({ ...(body as Pregunta), razonar: useDebug.getState().razonar })],

  ['GET', /^\/api\/lists$/, () => propios.verListas()],
  ['POST', /^\/api\/lists$/, ({ body }) => propios.crearLista(body)],
  ['GET', /^\/api\/lists\/([^/]+)$/, ({ params }) => propios.verLista(params[0]!)],
  ['PATCH', /^\/api\/lists\/([^/]+)$/, ({ params, body }) => propios.cambiarLista(params[0]!, body)],
  ['DELETE', /^\/api\/lists\/([^/]+)$/, ({ params }) => propios.borrarLista(params[0]!)],

  ['GET', /^\/api\/battles$/, () => propios.verBatallas()],
  ['POST', /^\/api\/battles$/, ({ body }) => propios.crearBatalla(body)],
  ['GET', /^\/api\/battles\/([^/]+)$/, ({ params }) => propios.verBatalla(params[0]!)],
  ['PATCH', /^\/api\/battles\/([^/]+)$/, ({ params, body }) => propios.cambiarBatalla(params[0]!, body)],
  ['DELETE', /^\/api\/battles\/([^/]+)$/, ({ params }) => propios.borrarBatalla(params[0]!)],

  ['GET', /^\/api\/cronicas$/, () => cronicas.verCronicas()],
  ['GET', /^\/api\/cronicas\/batalla\/([^/]+)$/, ({ params }) => cronicas.cronicaDeBatalla(params[0]!)],
  ['GET', /^\/api\/cronicas\/([^/]+)$/, ({ params }) => cronicas.verCronica(params[0]!)],
  ['POST', /^\/api\/cronicas$/, ({ body }) => cronicas.crearCronica(body)],
  ['PATCH', /^\/api\/cronicas\/([^/]+)$/, ({ params, body }) => cronicas.cambiarCronica(params[0]!, body)],
  ['DELETE', /^\/api\/cronicas\/([^/]+)$/, ({ params }) => cronicas.borrarCronica(params[0]!)],
  ['POST', /^\/api\/cronicas\/([^/]+)\/generar$/, ({ params, body }) => cronicas.generarCronica(params[0]!, body)],
  [
    'DELETE',
    /^\/api\/cronicas\/([^/]+)\/fotos\/([^/]+)$/,
    ({ params }) => cronicas.borrarFoto(params[0]!, params[1]!),
  ],
];

/** Convierte cualquier error al ApiError que esperan las pantallas. */
export function comoApiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  if (err instanceof ErrorLocal) return new ApiError(err.status, { error: err.message, ...err.cuerpo }, err.message);
  if (err instanceof SinClave) return new ApiError(503, { error: 'Missing DeepSeek key', detail: err.message }, err.message);
  if (err instanceof ErrorDeDeepSeek) {
    if (err.status === 402) return new ApiError(503, { error: 'Oracle has no credit' }, 'Oracle has no credit');
    if (err.status === 401) {
      const m = 'La clave de DeepSeek no es válida. Revisala en Configuración.';
      return new ApiError(503, { error: 'Invalid DeepSeek key', detail: m }, m);
    }
  }
  const m = (err as Error)?.message ?? String(err);
  return new ApiError(500, { error: m, detail: m }, m);
}

export async function pedirLocal<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const url = new URL(path, 'http://local');
  const metodo = (options.method ?? 'GET').toUpperCase();
  const query: Consulta = {};
  url.searchParams.forEach((v, k) => (query[k] = v));
  for (const [k, v] of Object.entries(options.query ?? {})) if (v !== undefined) query[k] = String(v);
  for (const [m, patron, manejar] of RUTAS) {
    if (m !== metodo) continue;
    const match = patron.exec(url.pathname);
    if (!match) continue;
    try {
      const r = await manejar({
        params: match.slice(1).map(decodeURIComponent),
        query,
        // Copia: el servidor recibe JSON, no el objeto de la pantalla.
        body: (options.body === undefined ? {} : structuredClone(options.body)) as never,
      });
      const conEstado = r as ConEstado | undefined;
      const cuerpo = conEstado && typeof conEstado === 'object' && 'status' in conEstado && 'cuerpo' in conEstado ? conEstado.cuerpo : r;
      // Que la pantalla no pueda modificar lo que quedó en memoria.
      return (cuerpo === undefined ? '' : structuredClone(cuerpo)) as T;
    } catch (err) {
      throw comoApiError(err);
    }
  }
  // Mesas, reservas, club, cuentas: no existen en el modo local.
  throw new ApiError(404, { error: 'Not available offline' }, 'No disponible en la app instalada');
}

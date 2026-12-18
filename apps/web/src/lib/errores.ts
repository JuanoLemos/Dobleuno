/**
 * Mensajes de error para quien usa la app, en su idioma.
 *
 * El server contesta con un código en inglés pensado para el log ("Session is
 * full"). Mostrarlo tal cual mezcla idiomas, así que acá se traduce lo que el
 * usuario puede resolver y lo demás se explica por el tipo de falla.
 */
import { ApiError } from './api.js';
import { tx } from './idioma.js';

function porCodigo(codigo: string): string | null {
  switch (codigo) {
    case 'Session is full':
      return tx('La sesión ya está completa.', 'The session is full.');
    case 'User already has a reserva for this session':
      return tx('Ya tenés una reserva en esta sesión.', 'You already have a spot in this session.');
    case 'Mesa is inactive':
      return tx('Esa mesa está desactivada.', 'That table is disabled.');
    case 'Unsupported image type':
      return tx('Ese tipo de imagen no se puede subir.', 'That image type is not supported.');
    case 'Too many photos':
      return tx('La crónica ya tiene todas las fotos que admite.', 'The chronicle already has the maximum number of photos.');
    case 'Generation limit reached':
      return tx('Esta crónica ya se generó el máximo de veces.', 'This chronicle has already been generated the maximum number of times.');
    case 'Not enough context':
      return tx('La batalla todavía no tiene datos para contar.', 'The battle does not have enough recorded yet.');
    // Sólo en la app instalada, que le habla a DeepSeek con la clave del usuario.
    case 'Missing DeepSeek key':
      return tx(
        'Falta la clave de DeepSeek. Cargala en Menú → Clave de DeepSeek y respaldo.',
        'The DeepSeek key is missing. Add it in Menu → DeepSeek key and backup.',
      );
    case 'Invalid DeepSeek key':
      return tx(
        'DeepSeek rechazó la clave. Revisala en Menú → Clave de DeepSeek y respaldo.',
        'DeepSeek rejected the key. Check it in Menu → DeepSeek key and backup.',
      );
    case 'Not available offline':
      return tx('Esto no está en la app instalada.', 'This is not available in the installed app.');
    case 'Oracle has no credit':
      return tx('El oráculo se quedó sin saldo en DeepSeek.', 'The oracle has run out of DeepSeek credit.');
    default:
      return null;
  }
}

function porEstado(status: number): string {
  if (status === 401) return tx('Tenés que ingresar para hacer eso.', 'You need to sign in to do that.');
  if (status === 403) return tx('No tenés permiso para hacer eso.', 'You are not allowed to do that.');
  if (status === 404) return tx('Eso ya no existe.', 'That no longer exists.');
  if (status === 409) return tx('Otro cambio lo impide. Actualizá la pantalla.', 'It conflicts with another change. Refresh the page.');
  if (status === 413) return tx('El archivo es demasiado grande.', 'The file is too large.');
  if (status === 429) return tx('Demasiados intentos. Esperá un momento.', 'Too many attempts. Wait a moment.');
  if (status === 503) return tx('El servidor no tiene la base disponible.', 'The server has no database available.');
  if (status >= 500) return tx('Falló el servidor. Probá de nuevo en un rato.', 'The server failed. Try again in a while.');
  return tx('El servidor rechazó los datos.', 'The server rejected the data.');
}

export function mensajeDeError(err: unknown): string {
  if (err instanceof ApiError) {
    const codigo = (err.body as { error?: unknown } | null)?.error;
    return (typeof codigo === 'string' && porCodigo(codigo)) || porEstado(err.status);
  }
  // `fetch` tira TypeError cuando no llega a tener respuesta, con un texto que
  // depende del navegador.
  if (err instanceof TypeError) {
    return tx('No se pudo contactar al servidor.', 'Could not reach the server.');
  }
  return err instanceof Error && err.message ? err.message : tx('Algo salió mal.', 'Something went wrong.');
}

/** Lo que devuelve better-auth cuando rechaza un ingreso o un registro. */
export function mensajeDeAcceso(error: { code?: string; status?: number }): string {
  const codigo = error.code ?? '';
  if (codigo.startsWith('USER_ALREADY_EXISTS')) {
    return tx('Ya existe una cuenta con ese email.', 'An account with that email already exists.');
  }
  if (codigo === 'PASSWORD_TOO_SHORT') {
    return tx('La contraseña tiene que tener al menos 8 caracteres.', 'The password must be at least 8 characters long.');
  }
  if (codigo === 'INVALID_EMAIL') return tx('Ese email no es válido.', 'That email is not valid.');
  if (codigo === 'INVALID_EMAIL_OR_PASSWORD') {
    return tx('Email o contraseña incorrectos.', 'Wrong email or password.');
  }
  return porEstado(error.status ?? 400);
}

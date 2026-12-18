/**
 * Cliente better-auth para el frontend.
 * Maneja signup, signin, signout, session, etc.
 * Documentación: https://www.better-auth.com/docs
 */
import { createAuthClient } from 'better-auth/react';
import { apiBase } from './env.js';
import { MODO_LOCAL, USUARIO_LOCAL } from '../local/modo.js';

const cliente = createAuthClient({
  baseURL: apiBase(),
});

/**
 * En la app instalada no hay cuentas: el teléfono es de una sola persona. La
 * sesión es fija y no hay nada que cerrar (`sinIngreso`, igual que con
 * USUARIO_UNICO en el servidor).
 */
const sesionLocal = {
  data: { user: { ...USUARIO_LOCAL, sinIngreso: true }, session: { id: 'local', userId: USUARIO_LOCAL.id } },
  isPending: false,
  error: null,
  refetch: () => Promise.resolve(),
};

export const authClient: typeof cliente = MODO_LOCAL
  ? ({
      ...cliente,
      useSession: () => sesionLocal,
      signOut: () => Promise.resolve({ data: null, error: null }),
    } as unknown as typeof cliente)
  : cliente;

export const { useSession, signIn, signUp, signOut } = authClient;

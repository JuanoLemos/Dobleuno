/**
 * Entrar sin contraseña, con la cuenta de USUARIO_UNICO.
 *
 * La app la usa una sola persona. Quien no tiene sesión entra como esa cuenta,
 * salvo que el pedido venga de otro sitio web: sin una cookie de por medio, una
 * página cualquiera abierta en el mismo navegador podría escribir en la app.
 *
 * Va sin permisos de administración. Para eso, o para borrar la cuenta, hay que
 * ingresar con la contraseña, que sigue funcionando.
 */
import type { Request } from 'express';
import { eq, sql } from 'drizzle-orm';

import { db } from '../db/client.js';
import { user } from '../db/schema/users.js';
import { env } from '../env.js';
import { origenesConfiables } from './auth.js';

export async function usuarioUnico(req: Request) {
  if (!env.USUARIO_UNICO) return null;
  const origen = req.get('origin');
  if (origen && !origenesConfiables.includes(origen)) return null;
  if (req.get('sec-fetch-site') === 'cross-site') return null;
  const [cuenta] = await db
    .select()
    .from(user)
    .where(eq(sql`lower(${user.email})`, env.USUARIO_UNICO.toLowerCase()))
    .limit(1);
  return cuenta ? { ...cuenta, isAdmin: false, sinIngreso: true } : null;
}

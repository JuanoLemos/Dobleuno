/** Entrar sin contraseña: quién entra, con qué permisos y desde dónde. */
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';

const EMAIL = 'unica@example.com';
const CUENTA = { id: 'u1', email: EMAIL, name: 'Única', isAdmin: true };

vi.mock('../env.js', async (original) => {
  const real = await original<{ env: Record<string, unknown> }>();
  return { env: { ...real.env, USUARIO_UNICO: EMAIL } };
});
vi.mock('../db/client.js', async (original) => ({
  ...(await original<object>()),
  db: { select: () => ({ from: () => ({ where: () => ({ limit: () => Promise.resolve([CUENTA]) }) }) }) },
}));

let server: Server;
let base = '';
beforeAll(async () => {
  const { default: express } = await import('express');
  const { requireAuth } = await import('../middleware/auth.js');
  const { authRouter } = await import('../routes/auth.js');
  const { accountRouter } = await import('../routes/account.js');
  const app = express();
  app.use('/api/auth', authRouter);
  app.use('/api', accountRouter);
  app.all('/quien', requireAuth, (req, res) => res.json(req.authUser));
  server = app.listen(0);
  base = `http://localhost:${(server.address() as AddressInfo).port}`;
});
afterAll(() => server.close());

it('sin sesión entra con la cuenta, sin permisos de administración', async () => {
  const quien: unknown = await (await fetch(`${base}/quien`)).json();
  expect(quien).toEqual({ id: 'u1', email: EMAIL, name: 'Única', isAdmin: false, sinIngreso: true });
  const sesion = (await (await fetch(`${base}/api/auth/get-session`)).json()) as { user: object };
  expect(sesion.user).toMatchObject({ id: 'u1', sinIngreso: true });
});

it('otro sitio web no puede usarla', async () => {
  const desde = (headers: Record<string, string>) => fetch(`${base}/quien`, { method: 'POST', headers });
  expect((await desde({ origin: 'https://otro.example' })).status).toBe(401);
  expect((await desde({ 'sec-fetch-site': 'cross-site' })).status).toBe(401);
  expect((await desde({ origin: 'http://localhost:5173' })).status).toBe(200);
});

it('borrar la cuenta sigue pidiendo la contraseña', async () => {
  expect((await fetch(`${base}/api/account`, { method: 'DELETE' })).status).toBe(403);
});

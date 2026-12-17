import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: false,
    environment: 'node',
    // El .env de esta máquina puede entrar sin contraseña: los tests, no.
    env: { USUARIO_UNICO: '' },
    include: ['src/**/__tests__/**/*.test.ts', 'src/**/*.test.ts'],
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});

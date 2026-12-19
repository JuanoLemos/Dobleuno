# ADR-015 — Lógica de lectura compartida entre teléfono y servidor

| Campo | Valor |
|---|---|
| **Decisión** | La lógica que decide qué se muestra del reglamento (búsqueda, palabras enlazadas, armado del libro, composición) vive en `@dobleuno/shared` y la usan igual el servidor y el modo local. |
| **Estado** | Aceptado |
| **Fecha** | 2026-12-18 |
| **Olas** | 29 a 31 |
| **Impacto** | `packages/shared/src/buscador.ts`, `enlaces.ts`, `reglas.ts`, `composicion.ts`; `apps/server/src/routes/rules.ts`; `apps/web/src/local/` |

## Contexto

Con dos implementaciones de la API (ADR-013), cada función nueva corría el riesgo de dar distinto en el
teléfono y en el servidor. El buscador del reglamento (ola 29) y las palabras enlazadas (ola 31) son
lógica pura sobre los textos: no necesitan base ni red.

## Decisión

1. **Lógica pura en `packages/shared`**, importable por subruta (`@dobleuno/shared/buscador`,
   `@dobleuno/shared/enlaces`) para no arrastrar el resto al bundle.
2. **Los transportes sólo juntan datos:** el servidor lee de Postgres y el modo local del paquete; los dos
   llaman a la misma función. Ejemplos: `GET /api/buscar` y `local/codex.ts → buscarFichas` usan
   `indexar` + `buscar`; el libro y la ficha mandan los destinos de cada regla y el cliente los enlaza con
   `enlazar`.
3. **Se testea una vez**, en `apps/web/src/test` (buscador, enlaces), y se verifica el servidor contra la
   base real antes de commitear.

*Alternativa descartada:* resolverlo en SQL (LIKE, `pg_trgm`) en el servidor y aparte en el teléfono:
dos algoritmos que divergen y el doble de casos a probar.

## Consecuencias

- ✅ El mismo resultado en el teléfono y en la web; un solo lugar para corregir.
- ✅ El buscador tolera errores de tipeo sin depender de extensiones de Postgres.
- ⚠️ El índice del buscador se arma en memoria (~450 ms la primera búsqueda), en el teléfono y en cada
  proceso del servidor.
- ⚠️ `packages/shared` no puede importar nada de Node ni del navegador.

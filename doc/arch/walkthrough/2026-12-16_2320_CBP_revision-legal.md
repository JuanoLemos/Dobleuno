# Walkthrough — Revisión legal y v2.1.0

**Fecha:** 2026-12-16 23:20 · **Comando:** `/CBP` · **Modelo:** Claude Opus 5.5

---

## Qué se hizo

El análisis legal era de julio y subestimaba el riesgo: decía que la app parafrasea, cuando desde la
v1.2.0 muestra el texto completo de las reglas. Se revisó contra el código, se corrigieron los textos
públicos que repetían esa afirmación y el autor decidió dejar la app para uso privado. La v2.1.0
también libera el trabajo del 14 al 19 de septiembre, que estaba sin versionar.

## Cambios aplicados

| Archivo | Cambio |
|---|---|
| `doc/legal/ANALISIS-LICENCIAS-COMPLIANCE.md` | Reescrito contra el código actual, con 15 acciones priorizadas |
| `LICENSE.md` | Dice que la app muestra el texto completo y que CC BY 4.0 no lo cubre |
| `apps/web/src/i18n/{es-AR,en}.json` | Lo mismo en los términos, con fecha propia |
| `apps/web/src/routes/Legal.tsx` | Los términos y la privacidad muestran fechas separadas |

## Decisiones

| Decisión | Fundamento |
|---|---|
| Uso privado, sin publicar | Se descartó publicar como está: no hay permiso de Games Workshop. Para un club, la alternativa es resúmenes propios y links a la fuente |
| v2.1.0 y no v2.0.1 | Hay un `feat` (normalizador de glosario) desde la v2.0.0. Sin cambios incompatibles |

## Evidencia (R16)

- `apps/server/src/routes/ask.ts` no usa `requireAuth`, y el server no tiene límite de uso.
- `apps/server/src/routes/account.ts` borra las filas, pero no llama a `deleteUpload()`.
- Tests antes del release: 183 del server (11 live salteados) y 33 del cliente. Lint y typecheck en 0.

## Pendientes

- [ ] Acciones 1 y 3 a 15 del análisis legal (§9), en pausa mientras el uso sea privado.
- [ ] El footer y `/sobre` siguen mencionando "fair use".
- [ ] El oráculo no entiende preguntas que describen el efecto sin nombrar la regla (0/4).

## Commits

| Hash | Mensaje |
|---|---|
| `520a2ae` | docs(legal): decir que la app muestra el texto completo de las reglas |
